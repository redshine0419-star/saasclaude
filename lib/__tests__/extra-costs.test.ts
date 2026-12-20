import { describe, expect, it } from 'vitest';
import { extraCostAmountText, extraCostNoteText, parseExtraCosts } from '../extra-costs';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

describe('기타경비 실비 표시', () => {
  it('금액이 없으면 비고(실비)를 금액 자리에', () => {
    expect(extraCostAmountText({ amount: 0, note: '실비' }, won)).toBe('실비');
    expect(extraCostAmountText({ amount: 0, note: null }, won)).toBe('실비');
    expect(extraCostAmountText({ amount: 0, note: '학기별 별도 안내' }, won)).toBe('학기별 별도 안내');
    expect(extraCostNoteText({ amount: 0, note: '실비' })).toBeNull();
  });
  it('금액이 있으면 금액, 비고는 따로', () => {
    expect(extraCostAmountText({ amount: 30000, note: '월 1회' }, won)).toBe('30,000원');
    expect(extraCostNoteText({ amount: 30000, note: '월 1회' })).toBe('월 1회');
  });
  it('입력 검사', () => {
    expect(parseExtraCosts([{ label: '교재비', amount: 0, note: '실비' }])).toEqual({ ok: true, value: [{ id: '', label: '교재비', amount: 0, note: '실비' }] });
    expect(parseExtraCosts([{ label: '', amount: 0 }]).ok).toBe(false);
    expect(parseExtraCosts([{ label: '차량비', amount: -1 }]).ok).toBe(false);
    expect(parseExtraCosts('x').ok).toBe(false);
  });
});
