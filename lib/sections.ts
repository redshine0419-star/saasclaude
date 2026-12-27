export type ThemeKey = 'warm' | 'result' | 'bright' | 'note' | 'passage' | 'essay' | 'music' | 'atelier';

export const THEME_KEYS: ThemeKey[] = ['warm', 'result', 'bright', 'note', 'passage', 'essay', 'music', 'atelier'];

export const DEFAULT_SECTION_ORDER: Record<ThemeKey, string[]> = {
  warm: ['hero', 'quick_info', 'director', 'principles', 'classes', 'timetable', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
  result: ['hero', 'results_stats', 'exam_system', 'curriculum', 'score_cases', 'teachers', 'fees', 'faq', 'consult_form', 'location'],
  bright: ['hero', 'day_flow', 'classes', 'gallery', 'safety', 'fees', 'reviews', 'faq', 'consult_form', 'location'],
  // 테마 D 오답 노트형 (2026-12): 새 섹션 없이 기존 섹션을 쓴다
  note: ['hero', 'director', 'classes', 'timetable', 'fees', 'reviews', 'faq', 'consult_form', 'location'],
  // 테마 E 지문 분석형 (2026-12, 중고등 영어 내신·수능)
  passage: ['hero', 'director', 'exam_system', 'classes', 'timetable', 'fees', 'score_cases', 'faq', 'consult_form', 'location'],
  // 테마 F 원고지형 (2026-12, 논술·독서)
  essay: ['hero', 'director', 'principles', 'classes', 'timetable', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
  // 테마 G 오선지형 (2026-12, 피아노·음악)
  music: ['hero', 'director', 'principles', 'classes', 'timetable', 'gallery', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
  // 테마 H 스케치북형 (2026-12, 미술)
  atelier: ['hero', 'director', 'classes', 'gallery', 'day_flow', 'timetable', 'fees', 'reviews', 'faq', 'consult_form', 'location'],
};

/**
 * 기본으로는 꺼져 있지만 원장이 켤 수 있는 섹션 (2026-11-23).
 * B·C 테마도 원장이 직접 운영하는 동네 학원이 많아 원장 소개를 켤 수 있게 한다.
 */
export const OPTIONAL_SECTIONS: Record<ThemeKey, string[]> = {
  warm: [],
  result: ['director'],
  bright: ['director'],
  note: [],
  passage: ['reviews'],
  essay: [],
  music: [],
  atelier: ['principles', 'news', 'safety'],
};

/** 이 테마에서 쓸 수 있는 섹션 전부 (기본 순서 + 선택 섹션) */
export function themeSections(theme: ThemeKey): string[] {
  return [...DEFAULT_SECTION_ORDER[theme], ...OPTIONAL_SECTIONS[theme]];
}

/** 섹션 머리 작은 라벨 — 테마마다 말투가 다르다 (A·D~H 한글, B·C 영문) */
const EYEBROW: Record<ThemeKey, Record<string, string>> = {
  warm: {
    director: '원장 소개', principles: '수업 원칙', classes: '수업 안내', timetable: '주간 시간표', fees: '교습비',
    reviews: '성과·후기', news: '학원 소식', faq: '자주 묻는 질문', consult_form: '레벨 테스트', location: '오시는 길',
  },
  result: {
    results_stats: 'PROVEN RESULTS', exam_system: 'EXAM STRATEGY', curriculum: 'CURRICULUM', score_cases: 'STUDENT STORIES',
    teachers: 'OUR TEACHERS', director: 'DIRECTOR', fees: 'TUITION GUIDE', faq: 'FAQ', consult_form: 'LEVEL TEST', location: 'LOCATION',
  },
  bright: {
    day_flow: 'A HAPPY DAY', director: "DIRECTOR'S NOTE", classes: 'OUR CLASSES', gallery: 'CLASS GALLERY', safety: 'SAFE & CARE', reviews: "PARENTS' VOICE",
    fees: 'TUITION', faq: 'FAQ', consult_form: 'TRIAL CLASS', location: 'COME VISIT',
  },
  note: {
    director: '가르치는 사람', classes: '반 안내', timetable: '시간표', fees: '교습비', reviews: '학부모 후기',
    faq: '자주 묻는 질문', consult_form: '레벨테스트', location: '오시는 길',
  },
  passage: {
    director: '원장 소개', exam_system: '시험 대비', classes: '반 안내', timetable: '시간표', fees: '교습비',
    score_cases: '성적 변화', reviews: '학부모 후기', faq: '자주 묻는 질문', consult_form: '레벨테스트', location: '오시는 길',
  },
  essay: {
    director: '가르치는 사람', principles: '수업 원칙', classes: '반 안내', timetable: '시간표', fees: '교습비',
    reviews: '학부모 후기', news: '첨삭 이야기', faq: '자주 묻는 질문', consult_form: '체험 수업', location: '오시는 길',
  },
  music: {
    director: '가르치는 사람', principles: '레슨 원칙', classes: '레슨 안내', timetable: '시간표', gallery: '연주회',
    fees: '교습비', reviews: '학부모 후기', news: '학원 소식', faq: '자주 묻는 질문', consult_form: '체험 레슨', location: '오시는 길',
  },
  atelier: {
    director: '가르치는 사람', principles: '수업 원칙', classes: '반 안내', gallery: '아이들 작품', day_flow: '수업 흐름',
    timetable: '시간표', fees: '교습비', reviews: '학부모 후기', news: '학원 소식', safety: '안전', faq: '자주 묻는 질문',
    consult_form: '체험 수업', location: '오시는 길',
  },
};
export function sectionEyebrow(theme: ThemeKey, key: string): string | undefined {
  return EYEBROW[theme][key];
}

// 원장이 끌 수 없는 섹션. hero는 항상 맨 위에 고정된다.
// fees: 학원 홈페이지는 학습자 모집 광고라 교습비·반환 기준을 공개해야 한다(학원법 제15조 제3항) — 끌 수 없다
export const LOCKED_SECTIONS = new Set(['hero', 'fees', 'consult_form']);

export const SECTION_LABELS: Record<string, string> = {
  hero: '메인 히어로',
  quick_info: '학원 한눈에 보기',
  director: '원장 소개',
  principles: '교육 원칙',
  classes: '수업·강좌',
  timetable: '시간표',
  fees: '교습비',
  reviews: '학부모 후기',
  news: '소식',
  faq: '자주 묻는 질문',
  consult_form: '상담 신청 폼',
  location: '오시는 길',
  results_stats: '입시 실적',
  exam_system: '시험 체계',
  curriculum: '커리큘럼',
  score_cases: '성적 사례',
  teachers: '강사진',
  day_flow: '하루 일과',
  gallery: '갤러리',
  safety: '안심 등하원',
};

export function isThemeKey(v: unknown): v is ThemeKey {
  return typeof v === 'string' && (THEME_KEYS as string[]).includes(v);
}

export type SectionInput = { key: string; enabled: boolean };

/**
 * 원장이 보낸 섹션 배열을 테마 규칙에 맞게 정규화한다.
 * - 테마에 없는 키는 버린다
 * - 빠진 키는 꺼진 상태로 뒤에 붙인다
 * - 잠금 섹션은 항상 켜고, hero는 0번으로 올린다
 */
export function normalizeSections(theme: ThemeKey, input: SectionInput[]) {
  const allowed = themeSections(theme);
  const seen = new Set<string>();
  const ordered: SectionInput[] = [];

  for (const s of input) {
    if (!allowed.includes(s.key) || seen.has(s.key)) continue;
    seen.add(s.key);
    ordered.push({ key: s.key, enabled: LOCKED_SECTIONS.has(s.key) ? true : !!s.enabled });
  }
  for (const key of allowed) {
    if (!seen.has(key)) ordered.push({ key, enabled: LOCKED_SECTIONS.has(key) });
  }

  const heroIdx = ordered.findIndex((s) => s.key === 'hero');
  if (heroIdx > 0) ordered.unshift(...ordered.splice(heroIdx, 1));

  return ordered.map((s, i) => ({ ...s, sortOrder: i }));
}
