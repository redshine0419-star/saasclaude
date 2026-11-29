/**
 * 학원 의견함 (2026-11-29) — 관리자 어디서나 '의견 보내기'로 보내고, 운영자는 플랫폼 › 의견함에서 상태를 바꾼다.
 * 상태가 바뀌면 그 학원 알림함으로 결과가 간다(파트너 페이지의 '반영 여부와 진행 상황 안내' 약속).
 */
export const FEEDBACK_CATEGORIES = {
  inconvenience: '불편한 점',
  feature: '바라는 기능',
  bug: '오류 신고',
} as const;
export type FeedbackCategory = keyof typeof FEEDBACK_CATEGORIES;

export const FEEDBACK_STATUSES = {
  new: '접수',
  reviewing: '검토 중',
  planned: '반영 예정',
  done: '반영 완료',
  onhold: '보류',
} as const;
export type FeedbackStatus = keyof typeof FEEDBACK_STATUSES;

export const FEEDBACK_MIN_LEN = 5;
export const FEEDBACK_MAX_LEN = 3000;

export const isFeedbackCategory = (v: unknown): v is FeedbackCategory => typeof v === 'string' && v in FEEDBACK_CATEGORIES;
export const isFeedbackStatus = (v: unknown): v is FeedbackStatus => typeof v === 'string' && v in FEEDBACK_STATUSES;

export type FeedbackInput = { category: FeedbackCategory; content: string; pagePath: string | null; asEvent: boolean };

export function parseFeedbackInput(raw: unknown, slug: string): { ok: true; data: FeedbackInput } | { ok: false; error: string } {
  const r = (raw ?? {}) as Record<string, unknown>;
  if (!isFeedbackCategory(r.category)) return { ok: false, error: '의견 종류를 골라 주세요.' };
  const content = typeof r.content === 'string' ? r.content.trim() : '';
  if (content.length < FEEDBACK_MIN_LEN) return { ok: false, error: '내용을 조금 더 적어 주세요.' };
  // 보던 화면 주소는 그 학원 관리자 안의 경로만 받는다
  const p = typeof r.pagePath === 'string' ? r.pagePath.trim() : '';
  const pagePath = p.startsWith(`/${slug}/admin`) && p.length <= 200 && !/[\s<>"']/.test(p) ? p : null;
  return { ok: true, data: { category: r.category, content: content.slice(0, FEEDBACK_MAX_LEN), pagePath, asEvent: r.asEvent === true } };
}
