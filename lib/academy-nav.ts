import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { DEFAULT_SECTION_ORDER, isThemeKey, type ThemeKey } from '@/lib/sections';

/**
 * 학원 홈페이지 위쪽 메뉴 ↔ 홈페이지 섹션 연결 (2026-12).
 * 원장이 홈페이지 구성에서 메뉴에 해당하는 섹션을 모두 끄면 그 메뉴도 숨긴다.
 * - 교습비(fee)는 끌 수 없는 섹션(학원법 제15조 제3항)이라 메뉴도 늘 있다. 자료실은 공개 자료가 있을 때만(따로 처리).
 * - 테마에 원래 없는 섹션, 기본으로 꺼진 선택 섹션(OPTIONAL_SECTIONS)은 따지지 않는다 — 원장이 끈 것이 아니므로.
 * - 켜짐/꺼짐은 홈페이지 구성 화면·홈 화면과 같은 기준으로 본다: 설정 줄이 하나라도 있으면 줄이 없는 섹션은 꺼진 것
 *   (테마를 바꾼 학원은 새 테마 섹션 줄이 없을 수 있다). 설정 줄이 아예 없으면 모두 켜진 것(기본값).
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

/** 한 요청 안에서 여러 번 불려도 한 번만 읽는다. 학원이 없거나 DB 오류면 아무 메뉴도 숨기지 않는다 */
export const navHiddenFor = cache(async (slug: string): Promise<string[]> => {
  try {
    const t = await prisma.tenant.findUnique({ where: { slug }, select: { theme: true, sections: { select: { sectionKey: true, enabled: true } } } });
    if (!t || !isThemeKey(t.theme)) return [];
    return hiddenNavKeys(t.theme, t.sections);
  } catch {
    return [];
  }
});
