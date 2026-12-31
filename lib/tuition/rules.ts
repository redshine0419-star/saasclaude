import { parseDateOnly } from '@/lib/students/input';

/**
 * 수납 관리 규칙 (2026-12) — DB를 쓰지 않는 순수 함수. 화면과 서버가 같이 쓴다.
 * 더클은 돈을 받지 않는다: 학원이 직접 받은 교습비를 기록만 한다.
 *
 * 서버에서 강제하는 것 (CLAUDE.md 원칙 5):
 * - 교습비 항목은 등록된 교습비(fees.amount)를 넘을 수 없다 — 학원법 제15조(등록·게시한 교습비등 초과 징수 금지)
 * - 추가 비용 항목은 홈페이지에 공개한 추가 비용(extra_costs)만, 그 금액 이하로
 * - 할인은 음수 항목으로만, 청구서 합계는 0원 아래로 내려가지 않는다
 */

export type ItemKind = 'tuition' | 'extra' | 'discount';
export const ITEM_KIND_LABEL: Record<ItemKind, string> = { tuition: '교습비', extra: '추가 비용', discount: '할인' };

export type PayMethod = 'card' | 'transfer' | 'cash' | 'link' | 'other' | 'refund';
export const PAY_METHOD_LABEL: Record<PayMethod, string> = {
  card: '카드', transfer: '계좌이체', cash: '현금', link: '결제 링크', other: '기타', refund: '환불',
};
export const isPayMethod = (m: unknown): m is PayMethod => typeof m === 'string' && Object.hasOwn(PAY_METHOD_LABEL, m);

export type InvoiceState = 'issued' | 'partial' | 'paid' | 'overdue' | 'waived' | 'review';
export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  issued: '청구함', partial: '일부 납부', paid: '완납', overdue: '미납', waived: '면제', review: '교습비 확인 필요',
};

export type ItemInput = { kind: ItemKind; feeId?: string | null; extraCostId?: string | null; label: string; amount: number };
export type FeeRef = { id: string; label: string; amount: number; classId: string | null };
export type ExtraRef = { id: string; label: string; amount: number };

export const MAX_ITEMS = 12;
export const MAX_AMOUNT = 10_000_000; // 한 항목 1천만 원 — 입력 실수 방지

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 청구 항목 검증. 통과하면 정리된 항목과 합계를 돌려준다 */
export function validateItems(
  items: ItemInput[],
  fees: FeeRef[],
  extras: ExtraRef[],
): { ok: true; items: ItemInput[]; total: number } | { ok: false; error: string } {
  if (!Array.isArray(items)) return { ok: false, error: '청구 항목이 올바르지 않습니다.' };
  if (items.length > MAX_ITEMS) return { ok: false, error: `청구 항목은 ${MAX_ITEMS}개까지 넣을 수 있습니다.` };
  const feeMap = new Map(fees.map((f) => [f.id, f]));
  const extraMap = new Map(extras.map((e) => [e.id, e]));
  const out: ItemInput[] = [];
  for (const raw of items) {
    const amount = Number(raw?.amount);
    if (!Number.isInteger(amount) || Math.abs(amount) > MAX_AMOUNT) return { ok: false, error: '금액은 원 단위 정수로 입력해 주세요.' };
    if (raw.kind === 'tuition') {
      const fee = raw.feeId ? feeMap.get(raw.feeId) : undefined;
      if (!fee) return { ok: false, error: '교습비 항목은 등록된 교습비에서 골라 주세요.' };
      if (amount <= 0) return { ok: false, error: '교습비는 0원보다 커야 합니다. 빼실 금액은 할인 항목으로 넣어 주세요.' };
      if (amount > fee.amount) return { ok: false, error: `'${fee.label}' 교습비는 등록된 금액(${won(fee.amount)})을 넘을 수 없습니다.` };
      out.push({ kind: 'tuition', feeId: fee.id, extraCostId: null, label: fee.label, amount });
    } else if (raw.kind === 'extra') {
      const ex = raw.extraCostId ? extraMap.get(raw.extraCostId) : undefined;
      if (!ex) return { ok: false, error: '추가 비용은 홈페이지에 공개한 항목에서 골라 주세요.' };
      if (amount <= 0) return { ok: false, error: '추가 비용은 0원보다 커야 합니다.' };
      if (ex.amount > 0 && amount > ex.amount) return { ok: false, error: `'${ex.label}'은(는) 공개한 금액(${won(ex.amount)})을 넘을 수 없습니다.` };
      out.push({ kind: 'extra', feeId: null, extraCostId: ex.id, label: ex.label, amount });
    } else if (raw.kind === 'discount') {
      if (amount >= 0) return { ok: false, error: '할인은 빼는 금액이라 0원보다 작아야 합니다.' };
      const label = String(raw.label ?? '').trim().slice(0, 40) || '할인';
      out.push({ kind: 'discount', feeId: null, extraCostId: null, label, amount });
    } else {
      return { ok: false, error: '청구 항목 종류가 올바르지 않습니다.' };
    }
  }
  const total = out.reduce((s, i) => s + i.amount, 0);
  if (total < 0) return { ok: false, error: '할인이 청구 금액보다 클 수 없습니다.' };
  return { ok: true, items: out, total };
}

/**
 * 새 청구서의 기본 항목: 학생 반의 교습비가 하나뿐이면 그것으로, 없거나 여러 개(주 3회/5회 등)면 비워 두고 원장이 고른다.
 * 달 중간 입학·여러 반 수강은 원장이 직접 고친다 (2026-12 결정).
 */
export function defaultItems(classId: string | null, fees: FeeRef[]): ItemInput[] {
  if (!classId) return [];
  const mine = fees.filter((f) => f.classId === classId);
  if (mine.length !== 1) return [];
  return [{ kind: 'tuition', feeId: mine[0].id, extraCostId: null, label: mine[0].label, amount: mine[0].amount }];
}

/** 청구서 상태 — 저장된 status(issued/waived)와 납부 합계, 기한으로 계산한다 */
export function invoiceState(inv: { status: string; total: number; dueDate: string; itemCount: number }, paid: number, today: string): InvoiceState {
  if (inv.status === 'waived') return 'waived';
  if (inv.itemCount === 0) return 'review';
  if (paid >= inv.total) return 'paid';
  if (today > inv.dueDate) return 'overdue';
  return paid > 0 ? 'partial' : 'issued';
}

/** "2027-03" 형식 검사 */
export function isPeriod(p: unknown): p is string {
  return typeof p === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(p);
}
export function periodOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}
export function periodLabel(p: string): string {
  return `${Number(p.slice(0, 4))}년 ${Number(p.slice(5, 7))}월`;
}
export function shiftPeriod(p: string, months: number): string {
  const y = Number(p.slice(0, 4));
  const m = Number(p.slice(5, 7)) - 1 + months;
  const yy = y + Math.floor(m / 12);
  const mm = ((m % 12) + 12) % 12;
  return `${yy}-${String(mm + 1).padStart(2, '0')}`;
}

/** 청구일(1~28)과 납부 기한(일)으로 그 달의 납부 기한 날짜 "YYYY-MM-DD" */
export function dueDateFor(period: string, billingDay: number, dueDays: number): string {
  const day = Math.min(28, Math.max(1, Math.round(billingDay || 1)));
  const d = new Date(Date.UTC(Number(period.slice(0, 4)), Number(period.slice(5, 7)) - 1, day));
  d.setUTCDate(d.getUTCDate() + Math.min(60, Math.max(0, Math.round(dueDays ?? 7))));
  return d.toISOString().slice(0, 10);
}

/** 달 중간 입학생은 납부 기한을 입학일 + 기한 일수로 (기본 기한보다 늦을 때만) */
export function dueAfterEnroll(baseDue: string, enrolledOn: string, dueDays: number): string {
  const d = new Date(`${enrolledOn}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + Math.min(60, Math.max(0, Math.round(dueDays ?? 7))));
  const own = d.toISOString().slice(0, 10);
  return own > baseDue ? own : baseDue;
}

/**
 * 교습비 반환 금액 (교습기간 1개월 이내 기준) — 학원법 시행령 제18조 [별표 4], lib/refund.ts 문구와 같은 기준.
 * 학습자가 수강을 포기한 경우. 1개월을 넘는 기간은 반환 사유가 생긴 달만 이 기준, 나머지 달은 전액 반환이라 따로 더한다.
 * 계산 결과는 참고용 — 원장이 확인하고 기록한다. 원 단위 미만은 버린다.
 */
export function refundAmount(paid: number, totalUnits: number, usedUnits: number): { amount: number; rule: string } {
  if (paid <= 0) return { amount: 0, rule: '낸 금액이 없습니다' };
  if (!(totalUnits > 0) || usedUnits <= 0) return { amount: paid, rule: '교습 시작 전: 전액 반환' };
  const r = usedUnits / totalUnits;
  if (r < 1 / 3) return { amount: Math.floor((paid * 2) / 3), rule: '총 교습시간의 1/3이 지나기 전: 2/3 반환' };
  if (r < 1 / 2) return { amount: Math.floor(paid / 2), rule: '총 교습시간의 1/3이 지난 후 1/2이 지나기 전: 1/2 반환' };
  return { amount: 0, rule: '총 교습시간의 1/2이 지난 후: 반환하지 않음' };
}

export type PaymentInput = { amount?: unknown; method?: unknown; paidAt?: unknown; cashReceipt?: unknown; memo?: unknown };

/** 납부 기록 입력 검사. 환불(method=refund)은 음수로 저장한다 */
export function parsePayment(b: PaymentInput): { ok: true; data: { amount: number; method: string; paidAt: Date; cashReceipt: boolean; memo: string | null } } | { ok: false; error: string } {
  const method = b.method;
  if (!isPayMethod(method)) return { ok: false, error: '받은 방식을 골라 주세요.' };
  const n = Number(b.amount);
  if (!Number.isInteger(n) || n <= 0 || n > MAX_AMOUNT) return { ok: false, error: '금액은 0원보다 큰 원 단위 정수로 입력해 주세요.' };
  const paidAt = parseDateOnly(b.paidAt);
  if (!paidAt) return { ok: false, error: '날짜를 확인해 주세요.' };
  const memo = typeof b.memo === 'string' ? b.memo.trim().slice(0, 200) || null : null;
  return { ok: true, data: { amount: method === 'refund' ? -n : n, method, paidAt, cashReceipt: method === 'cash' || method === 'transfer' ? b.cashReceipt === true : false, memo } };
}


/** 설정 › 수납 입력 검사. 기존 청구서의 기한은 바꾸지 않는다(새로 만드는 청구서부터) */
export function parseTuitionSettings(b: { billingDay?: unknown; dueDays?: unknown; guide?: unknown }):
  { ok: true; data: { tuitionBillingDay: number; tuitionDueDays: number; tuitionGuide: string | null } } | { ok: false; error: string } {
  const day = Number(b.billingDay);
  const due = Number(b.dueDays);
  if (!Number.isInteger(day) || day < 1 || day > 28) return { ok: false, error: '청구일은 1일부터 28일 사이로 골라 주세요.' };
  if (!Number.isInteger(due) || due < 0 || due > 60) return { ok: false, error: '납부 기한은 0일부터 60일 사이로 입력해 주세요.' };
  const guide = typeof b.guide === 'string' ? b.guide.replace(/\r\n/g, '\n').trim().slice(0, 300) : '';
  return { ok: true, data: { tuitionBillingDay: day, tuitionDueDays: due, tuitionGuide: guide || null } };
}
