/**
 * 기타경비(교재비·차량비 등) 표시 — 금액이 정해지지 않은 항목은 '실비'처럼 글로 적는다 (2026-12).
 * amount가 0이면 비고(note)를 금액 자리에 보여 주고, 비고도 없으면 '실비'로 보인다.
 */
export function extraCostAmountText(ec: { amount: number; note: string | null }, money: (n: number) => string): string {
  if (ec.amount > 0) return money(ec.amount);
  return ec.note?.trim() || '실비';
}

/** 금액 자리에 이미 비고를 썼으면 비고 줄은 따로 보이지 않는다 */
export function extraCostNoteText(ec: { amount: number; note: string | null }): string | null {
  return ec.amount > 0 ? ec.note?.trim() || null : null;
}

export type ExtraCostInput = { id: string; label: string; amount: number; note: string | null };

/** 관리자 입력 검사 — 항목 이름 필수, 금액은 0 이상 정수(0 = 금액 대신 비고 표시), 비고 40자 */
export function parseExtraCosts(raw: unknown): { ok: true; value: ExtraCostInput[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) return { ok: false, error: '기타경비 형식이 올바르지 않습니다.' };
  const out: ExtraCostInput[] = [];
  for (const r of raw.slice(0, 30)) {
    const o = (r ?? {}) as Record<string, unknown>;
    const label = typeof o.label === 'string' ? o.label.trim().slice(0, 40) : '';
    if (!label) return { ok: false, error: '기타경비 항목 이름을 넣어 주세요 (예: 교재비).' };
    const amount = Math.round(Number(o.amount ?? 0));
    if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return { ok: false, error: `'${label}' 금액이 올바르지 않습니다.` };
    const note = typeof o.note === 'string' && o.note.trim() ? o.note.trim().slice(0, 40) : null;
    out.push({ id: typeof o.id === 'string' ? o.id : '', label, amount, note });
  }
  return { ok: true, value: out };
}
