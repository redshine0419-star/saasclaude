/**
 * 학원 홈페이지 검색 결과 제목 (2026-12).
 * - 비워 두면 주소의 동네 이름 + 과목 + 학원 이름으로 자동으로 만든다: "대치동 수학·영어학원 | ○○수학학원"
 * - 원장이 직접 쓸 수 있다(Tenant.seoTitle). 학원 이름 포함, 40자 이내, 과장 표현 금지는 서버에서 막는다
 *   (검색 결과 제목도 학습자 모집 광고에 해당한다 — 근거 없는 최상급·보장 표현 금지).
 * - 공유 미리보기(og:title)·구조화 데이터의 학원 이름은 이 제목이 아니라 공식 학원명을 그대로 쓴다.
 * 브라우저(관리자 미리보기)와 서버가 함께 쓰므로 순수 함수만 둔다.
 */

export const SEO_TITLE_MAX = 40;

type TitleSource = { name: string; address?: string | null; subjects?: string | null; seoTitle?: string | null };

const squash = (s: string) => s.replace(/\s+/g, '');

/** 주소에서 동네 이름: 괄호 속 법정동 "(대치동)" → 동·읍·면·가 → 없으면 구·군 → 시 */
export function regionFromAddress(address: string | null | undefined): string | null {
  if (!address) return null;
  const a = address.replace(/\s+/g, ' ').trim();
  const paren = a.match(/\(([가-힣0-9]+(?:동|가|읍|면))(?:[,\s][^)]*)?\)/);
  if (paren) return paren[1].replace(/\d+가$/, '').replace(/(\D)\d+동$/, '$1동') || null;
  const tokens = a.split(/[\s,]+/);
  const dong = tokens.find((t) => /^[가-힣]+[0-9]*(?:동|읍|면)$/.test(t));
  if (dong) return dong.replace(/(\D)\d+동$/, '$1동');
  const gu = tokens.find((t) => /^[가-힣]+(?:구|군)$/.test(t));
  if (gu) return gu;
  const si = tokens.find((t) => /^[가-힣]+시$/.test(t) && t.length > 2);
  return si ?? null;
}

/** 과목 두 개까지: "수학, 영어, 국어" → ["수학", "영어"] */
export function mainSubjects(subjects: string | null | undefined): string[] {
  if (!subjects) return [];
  return subjects.split(/[,·/|\n]+|\s{2,}/).map((s) => s.trim()).filter(Boolean).slice(0, 2);
}

/** 자동 제목. 학원 이름에 이미 들어 있는 동네는 겹쳐 쓰지 않는다 (과목은 "대치동 수학학원"처럼 검색어 모양을 지키려고 남긴다) */
export function autoSeoTitle(t: TitleSource): string {
  const name = t.name.trim();
  const kind = /교습소/.test(name) ? '교습소' : /공부방/.test(name) ? '공부방' : '학원';
  const region = regionFromAddress(t.address);
  const subjects = mainSubjects(t.subjects);
  const parts: string[] = [];
  if (region && !squash(name).includes(squash(region))) parts.push(region);
  if (subjects.length) parts.push(`${subjects.join('·')}${kind}`);
  else if (parts.length) parts.push(kind);
  if (parts.length === 0) return name;
  const full = `${parts.join(' ')} | ${name}`;
  if (full.length <= SEO_TITLE_MAX) return full;
  // 길면 과목을 하나로, 그래도 길면 학원 이름만
  const short = [region && !squash(name).includes(squash(region)) ? region : null, subjects[0] ? `${subjects[0]}${kind}` : null].filter(Boolean).join(' ');
  const s2 = short ? `${short} | ${name}` : name;
  return s2.length <= SEO_TITLE_MAX ? s2 : name;
}

/** 홈 화면 제목: 원장이 쓴 제목이 있으면 그것, 없으면 자동 */
export function academySeoTitle(t: TitleSource): string {
  return t.seoTitle?.trim() || autoSeoTitle(t);
}

/** 다른 화면 제목: "수업 안내 — 대치동 수학학원 | ○○학원" */
export function academyPageTitle(label: string, t: TitleSource): string {
  return `${label} — ${academySeoTitle(t)}`;
}

/** 근거 없이 쓰면 부당 광고가 될 수 있는 표현 */
const EXAGGERATION = [/1\s*위/, /1\s*등/, /일등/, /넘버\s*원/i, /no\.?\s*1/i, /최고/, /최초/, /최상/, /100\s*%/, /보장/, /무조건/, /전원\s*합격/, /합격\s*보장/];

export type SeoTitleCheck = { ok: true; value: string | null } | { ok: false; error: string };

/** 원장이 쓴 검색 제목 검사. 빈 값은 '자동으로 만들기'(null) */
export function checkSeoTitle(input: unknown, academyName: string): SeoTitleCheck {
  if (input == null) return { ok: true, value: null };
  if (typeof input !== 'string') return { ok: false, error: '검색 결과 제목이 올바르지 않습니다.' };
  const v = input.replace(/\s+/g, ' ').trim();
  if (!v) return { ok: true, value: null };
  if (v.length > SEO_TITLE_MAX) return { ok: false, error: `검색 결과 제목은 ${SEO_TITLE_MAX}자 이내로 써 주세요. 길면 검색 결과에서 잘립니다.` };
  if (!squash(v).includes(squash(academyName))) return { ok: false, error: `검색 결과 제목에 학원 이름("${academyName}")을 넣어 주세요.` };
  const bad = EXAGGERATION.find((re) => re.test(v));
  if (bad) return { ok: false, error: `'${v.match(bad)?.[0]}' 같은 최상급·보장 표현은 검색 제목에 쓸 수 없습니다 (근거 없는 과장 광고).` };
  const words = v.split(/[\s|·,\-]+/).filter((w) => w.length >= 2);
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  const dup = [...counts].find(([, n]) => n >= 3);
  if (dup) return { ok: false, error: `'${dup[0]}'를 여러 번 반복하지 말아 주세요. 같은 말을 반복하면 검색에 오히려 불리합니다.` };
  return { ok: true, value: v };
}
