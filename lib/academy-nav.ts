import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { DEFAULT_SECTION_ORDER, isThemeKey, type ThemeKey } from '@/lib/sections';
import { isPublicClass } from '@/lib/classes/visibility';

/**
 * 학원 홈페이지 위쪽 메뉴 ↔ 홈페이지 섹션 연결 (2026-12).
 * 원장이 홈페이지 구성에서 메뉴에 해당하는 섹션을 모두 끄면 그 메뉴도 숨긴다.
 * - 교습비(fee)는 끌 수 없는 섹션(학원법 제15조 제3항)이라 메뉴도 늘 있다. 자료실은 공개 자료가 있을 때만(따로 처리).
 * - 테마에 원래 없는 섹션, 기본으로 꺼진 선택 섹션(OPTIONAL_SECTIONS)은 따지지 않는다 — 원장이 끈 것이 아니므로.
 * - 켜짐/꺼짐은 홈페이지 구성 화면·홈 화면과 같은 기준으로 본다: 설정 줄이 하나라도 있으면 줄이 없는 섹션은 꺼진 것
 *   (테마를 바꾼 학원은 새 테마 섹션 줄이 없을 수 있다). 설정 줄이 아예 없으면 모두 켜진 것(기본값).
 * - 섹션이 켜져 있어도 보여 줄 내용이 없으면(원장 소개·후기·소식·반이 하나도 없음) 메뉴를 숨긴다 —
 *   홈 화면이 빈 섹션을 숨기는 기준(app/[slug]/page.tsx)과 같게 (2026-12).
 */
export const NAV_SECTIONS: Record<ThemeKey, Record<string, string[]>> = {
  // A: 메뉴가 따로 페이지 — 그 페이지 내용에 해당하는 섹션
  warm: {
    about: ['director', 'principles'],
    classes: ['classes', 'timetable'],
    reviews: ['reviews'],
    news: ['news'],
    location: ['location'],
  },
  // B·C: 메뉴가 홈 화면 섹션으로 가는 바로가기(#id) — 그 섹션을 끄면 갈 곳이 없다
  result: {
    results: ['results_stats'],
    system: ['exam_system'],
    curriculum: ['curriculum'],
    teachers: ['teachers'],
    location: ['location'],
  },
  bright: {
    day: ['day_flow'],
    classes: ['classes'],
    gallery: ['gallery'],
    safe: ['safety'],
    location: ['location'],
  },
  // D~H: A와 같은 머리말(메뉴가 따로 페이지)을 쓴다
  note: {
    about: ['director'],
    classes: ['classes', 'timetable'],
    reviews: ['reviews'],
    news: ['news'],
    location: ['location'],
  },
  passage: {
    about: ['director'],
    classes: ['classes', 'timetable'],
    reviews: ['score_cases', 'reviews'],
    news: ['news'],
    location: ['location'],
  },
  essay: {
    about: ['director', 'principles'],
    classes: ['classes', 'timetable'],
    reviews: ['reviews'],
    news: ['news'],
    location: ['location'],
  },
  music: {
    about: ['director', 'principles'],
    classes: ['classes', 'timetable'],
    reviews: ['reviews'],
    news: ['news', 'gallery'],
    location: ['location'],
  },
  atelier: {
    about: ['director', 'principles'],
    classes: ['classes', 'timetable', 'day_flow'],
    reviews: ['reviews'],
    news: ['gallery', 'news'],
    location: ['location'],
  },
};

export function hiddenNavKeys(theme: ThemeKey, rows: { sectionKey: string; enabled: boolean }[]): string[] {
  const base = new Set(DEFAULT_SECTION_ORDER[theme]);
  if (rows.length === 0) return [];
  const on = new Set(rows.filter((r) => r.enabled).map((r) => r.sectionKey));
  return Object.entries(NAV_SECTIONS[theme])
    .filter(([, keys]) => {
      const mine = keys.filter((k) => base.has(k));
      return mine.length > 0 && mine.every((k) => !on.has(k));
    })
    .map(([nav]) => nav);
}

/** 메뉴가 가리키는 내용이 있는지 — 공개되는 것만 센다 */
export type NavContent = {
  director: boolean;
  principles: number;
  facilities: number;
  classes: number;
  reviews: number;
  resultStats: number;
  posts: number;
  staff: number;
};

/** 내용이 없어 갈 곳이 빈 메뉴 */
export function emptyNavKeys(theme: ThemeKey, c: NavContent): string[] {
  // A·D~H는 같은 머리말(학원 소개·수업 안내·성과·후기·소식 페이지)
  const pages = {
    about: !c.director && c.principles === 0 && c.facilities === 0,
    classes: c.classes === 0,
    reviews: c.reviews === 0 && c.resultStats === 0,
    news: c.posts === 0,
  };
  const empty: Record<ThemeKey, Record<string, boolean>> = {
    warm: pages,
    result: { results: c.resultStats === 0, teachers: c.staff === 0, curriculum: c.classes === 0 },
    bright: { classes: c.classes === 0, gallery: c.posts === 0 },
    note: pages,
    passage: pages,
    essay: pages,
    music: pages,
    atelier: pages,
  };
  return Object.entries(empty[theme]).filter(([, v]) => v).map(([k]) => k);
}

/** 한 요청 안에서 여러 번 불려도 한 번만 읽는다. 학원이 없거나 DB 오류면 아무 메뉴도 숨기지 않는다 */
export const navHiddenFor = cache(async (slug: string): Promise<string[]> => {
  try {
    const t = await prisma.tenant.findUnique({
      where: { slug },
      select: {
        theme: true,
        sections: { select: { sectionKey: true, enabled: true } },
        directorProfile: { select: { headline: true, philosophy: true, career: true, education: true, photo: true } },
        classes: { select: { name: true, days: true, startTime: true, gradeBand: true, description: true } },
        _count: {
          select: {
            teachingPrinciples: true,
            facilities: true,
            staffProfiles: true,
            reviews: { where: { visible: true, consentConfirmed: true } },
            resultStats: { where: { published: true } },
            posts: { where: { status: 'published' } },
          },
        },
      },
    });
    if (!t || !isThemeKey(t.theme)) return [];
    // 데모 학원 DB가 비어 있으면 홈페이지는 코드의 고정 샘플을 보여 준다(lib/academy-data getAcademyPageData) — 메뉴도 숨기지 않는다
    if (slug.startsWith('demo-') && t.classes.length === 0 && !t.directorProfile) return [];
    const d = t.directorProfile;
    const content: NavContent = {
      director: !!d && [d.headline, d.philosophy, d.career, d.education, d.photo].some((v) => !!v?.trim()),
      principles: t._count.teachingPrinciples,
      facilities: t._count.facilities,
      classes: t.classes.filter(isPublicClass).length,
      reviews: t._count.reviews,
      resultStats: t._count.resultStats,
      posts: t._count.posts,
      staff: t._count.staffProfiles,
    };
    return [...new Set([...hiddenNavKeys(t.theme, t.sections), ...emptyNavKeys(t.theme, content)])];
  } catch {
    return [];
  }
});
