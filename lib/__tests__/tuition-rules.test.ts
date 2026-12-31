import { describe, it, expect } from 'vitest';
import { dueAfterEnroll, validateItems, defaultItems, invoiceState, dueDateFor, shiftPeriod, isPeriod, refundAmount } from '@/lib/tuition/rules';

const fees = [
  { id: 'f1', label: '중등 주 3회', amount: 300000, classId: 'c1' },
  { id: 'f2', label: '중등 주 5회', amount: 450000, classId: 'c2' },
  { id: 'f3', label: '고등 주 5회', amount: 500000, classId: 'c2' },
];
const extras = [{ id: 'e1', label: '교재비', amount: 20000 }];

describe('청구 항목 검증', () => {
  it('등록된 교습비 이하만 허용 (학원법 제15조)', () => {
    expect(validateItems([{ kind: 'tuition', feeId: 'f1', label: 'x', amount: 300000 }], fees, extras)).toMatchObject({ ok: true, total: 300000 });
    const r = validateItems([{ kind: 'tuition', feeId: 'f1', label: 'x', amount: 300001 }], fees, extras);
    expect(r.ok).toBe(false);
  });
  it('이름은 등록된 교습비 이름으로 고정', () => {
    const r = validateItems([{ kind: 'tuition', feeId: 'f1', label: '다른 이름', amount: 250000 }], fees, extras);
    expect(r.ok && r.items[0].label).toBe('중등 주 3회');
  });
  it('등록되지 않은 교습비·추가 비용은 거절', () => {
    expect(validateItems([{ kind: 'tuition', feeId: 'zz', label: 'x', amount: 1000 }], fees, extras).ok).toBe(false);
    expect(validateItems([{ kind: 'extra', extraCostId: 'zz', label: 'x', amount: 1000 }], fees, extras).ok).toBe(false);
    expect(validateItems([{ kind: 'extra', extraCostId: 'e1', label: 'x', amount: 20001 }], fees, extras).ok).toBe(false);
  });
  it('할인은 음수만, 합계는 0 이상', () => {
    expect(validateItems([{ kind: 'tuition', feeId: 'f1', label: '', amount: 300000 }, { kind: 'discount', label: '형제 할인', amount: -30000 }], fees, extras)).toMatchObject({ ok: true, total: 270000 });
    expect(validateItems([{ kind: 'discount', label: '', amount: 30000 }], fees, extras).ok).toBe(false);
    expect(validateItems([{ kind: 'tuition', feeId: 'f1', label: '', amount: 300000 }, { kind: 'discount', label: '', amount: -300001 }], fees, extras).ok).toBe(false);
  });
  it('소수·잘못된 종류는 거절', () => {
    expect(validateItems([{ kind: 'tuition', feeId: 'f1', label: '', amount: 1000.5 }], fees, extras).ok).toBe(false);
    expect(validateItems([{ kind: 'other' as never, label: '', amount: 1000 }], fees, extras).ok).toBe(false);
  });
});

describe('기본 항목', () => {
  it('반 교습비가 하나면 자동, 여러 개거나 반이 없으면 비움', () => {
    expect(defaultItems('c1', fees)).toHaveLength(1);
    expect(defaultItems('c2', fees)).toHaveLength(0);
    expect(defaultItems(null, fees)).toHaveLength(0);
  });
});

describe('청구서 상태', () => {
  const inv = { status: 'issued', total: 300000, dueDate: '2027-03-08', itemCount: 1 };
  it('납부 합계와 기한으로 계산', () => {
    expect(invoiceState(inv, 0, '2027-03-05')).toBe('issued');
    expect(invoiceState(inv, 100000, '2027-03-05')).toBe('partial');
    expect(invoiceState(inv, 300000, '2027-03-20')).toBe('paid');
    expect(invoiceState(inv, 100000, '2027-03-09')).toBe('overdue');
    expect(invoiceState({ ...inv, status: 'waived' }, 0, '2027-04-01')).toBe('waived');
    expect(invoiceState({ ...inv, itemCount: 0, total: 0 }, 0, '2027-03-01')).toBe('review');
  });
});

describe('기간·기한', () => {
  it('월 이동과 형식', () => {
    expect(shiftPeriod('2027-01', -1)).toBe('2026-12');
    expect(shiftPeriod('2026-12', 1)).toBe('2027-01');
    expect(isPeriod('2027-13')).toBe(false);
    expect(isPeriod('2027-03')).toBe(true);
  });
  it('청구일 + 기한 일수, 청구일은 28일까지', () => {
    expect(dueDateFor('2027-03', 1, 7)).toBe('2027-03-08');
    expect(dueDateFor('2027-02', 31, 0)).toBe('2027-02-28');
    expect(dueDateFor('2027-12', 25, 10)).toBe('2028-01-04');
  });
});

describe('환불 계산 (시행령 제18조 별표 4, 1개월 이내)', () => {
  it('구간별', () => {
    expect(refundAmount(300000, 12, 0).amount).toBe(300000);
    expect(refundAmount(300000, 12, 3).amount).toBe(200000);
    expect(refundAmount(300000, 12, 4).amount).toBe(150000); // 1/3 지난 후
    expect(refundAmount(300000, 12, 6).amount).toBe(0); // 1/2 지난 후
    expect(refundAmount(0, 12, 0).amount).toBe(0);
  });
});

import { parsePayment } from '@/lib/tuition/rules';
describe('납부 기록 입력', () => {
  it('환불은 음수로, 현금영수증은 현금·이체만', () => {
    expect(parsePayment({ method: 'refund', amount: 10000, paidAt: '2027-03-02' })).toMatchObject({ ok: true, data: { amount: -10000 } });
    expect(parsePayment({ method: 'card', amount: 10000, paidAt: '2027-03-02', cashReceipt: true })).toMatchObject({ ok: true, data: { cashReceipt: false } });
    expect(parsePayment({ method: 'cash', amount: 10000, paidAt: '2027-03-02', cashReceipt: true })).toMatchObject({ ok: true, data: { cashReceipt: true } });
  });
  it('잘못된 값 거절', () => {
    expect(parsePayment({ method: 'bitcoin', amount: 1, paidAt: '2027-03-02' }).ok).toBe(false);
    expect(parsePayment({ method: 'card', amount: 0, paidAt: '2027-03-02' }).ok).toBe(false);
    expect(parsePayment({ method: 'card', amount: 100, paidAt: '2027-02-30' }).ok).toBe(false);
  });
});

describe('중간 입학 납부 기한', () => {
  it('입학일 + 기한 일수가 더 늦으면 그 날', () => {
    expect(dueAfterEnroll('2026-12-08', '2026-12-10', 7)).toBe('2026-12-17');
    expect(dueAfterEnroll('2026-12-08', '2026-09-01', 7)).toBe('2026-12-08');
  });
});

import { parseTuitionSettings } from '@/lib/tuition/rules';
import { tuitionBillSms, tuitionOverdueSms, isSmsKind } from '@/lib/sms/constants';
describe('수납 설정·안내 문자', () => {
  it('설정 범위', () => {
    expect(parseTuitionSettings({ billingDay: 29, dueDays: 7 }).ok).toBe(false);
    expect(parseTuitionSettings({ billingDay: 5, dueDays: 61 }).ok).toBe(false);
    expect(parseTuitionSettings({ billingDay: 5, dueDays: 7, guide: '  ' })).toMatchObject({ ok: true, data: { tuitionGuide: null } });
  });
  it('안내 문자 문구', () => {
    const b = tuitionBillSms({ academy: '바른수학', student: '김하늘', period: '2027-03', amount: 300000, dueDate: '2027-03-08', guide: '계좌 OO은행' });
    expect(b).toBe('[바른수학] 김하늘 학생 3월 교습비 300,000원 안내드립니다. 3월 8일까지 내 주시면 됩니다.\n계좌 OO은행');
    expect(tuitionOverdueSms({ academy: 'A', student: 'B', period: '2027-03', remaining: 200000, guide: null })).not.toContain('\n');
    expect(isSmsKind('tuition_overdue')).toBe(true);
    expect(isSmsKind('toString')).toBe(false);
  });
});
