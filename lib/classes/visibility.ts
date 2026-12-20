/**
 * 학부모 홈페이지에 보일 반인지 (2026-12). '반 추가'로 막 만든 빈 반이 홈페이지에 그대로 공개되지 않게 한다.
 * - 이름이 비었거나 기본 이름 '새 반' 그대로면 숨긴다
 * - 요일·시간·대상 학년·설명이 모두 비어 있으면 숨긴다 (반 정보가 아무것도 없는 상태)
 * 관리자 화면에는 그대로 보이고 '홈페이지에 안 보임'으로 표시한다. 순수 함수 — 서버·브라우저가 함께 쓴다.
 */
export const DEFAULT_CLASS_NAME = '새 반';

type ClassLike = { name: string; days?: string[] | null; startTime?: string | null; gradeBand?: string | null; description?: string | null };

/** 숨기는 이유 (보이는 반이면 null) */
export function hiddenClassReason(c: ClassLike): string | null {
  const name = c.name?.trim() ?? '';
  if (!name || name === DEFAULT_CLASS_NAME) return '반 이름을 바꾸면 홈페이지에 보입니다';
  const empty = !(c.days?.length) && !c.startTime?.trim() && !c.gradeBand?.trim() && !c.description?.trim();
  if (empty) return '요일·시간이나 대상·설명을 넣으면 홈페이지에 보입니다';
  return null;
}

export function isPublicClass(c: ClassLike): boolean {
  return hiddenClassReason(c) === null;
}
