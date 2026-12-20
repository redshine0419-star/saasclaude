import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));
import { emptyNavKeys, hiddenNavKeys, type NavContent } from '../academy-nav';
import { DEFAULT_SECTION_ORDER, type ThemeKey } from '../sections';

/** 실제 학원처럼 테마 기본 섹션 줄이 모두 있고, off만 꺼진 상태 (extra: 선택 섹션 줄) */
const full = (theme: ThemeKey, off: string[] = [], extra: { sectionKey: string; enabled: boolean }[] = []) => [
  ...DEFAULT_SECTION_ORDER[theme].map((k) => ({ sectionKey: k, enabled: !off.includes(k) })),
  ...extra,
];

describe('섹션을 끄면 메뉴도 숨긴다', () => {
  it('오시는 길·소식을 끄면 그 메뉴가 빠진다', () => {
    expect(hiddenNavKeys('warm', full('warm', ['location', 'news']))).toEqual(['news', 'location']);
    expect(hiddenNavKeys('warm', full('warm'))).toEqual([]);
  });

  it('메뉴에 걸린 섹션이 여러 개면 모두 꺼야 숨긴다', () => {
    expect(hiddenNavKeys('warm', full('warm', ['classes']))).toEqual([]);
    expect(hiddenNavKeys('warm', full('warm', ['classes', 'timetable']))).toEqual(['classes']);
    expect(hiddenNavKeys('warm', full('warm', ['director']))).toEqual([]);
    expect(hiddenNavKeys('warm', full('warm', ['director', 'principles']))).toEqual(['about']);
  });

  it('B·C 테마는 홈 섹션 바로가기 메뉴를 그 섹션과 함께 숨긴다', () => {
    expect(hiddenNavKeys('result', full('result', ['results_stats', 'teachers']))).toEqual(['results', 'teachers']);
    expect(hiddenNavKeys('bright', full('bright', ['gallery', 'safety', 'location']))).toEqual(['gallery', 'safe', 'location']);
    expect(hiddenNavKeys('bright', full('bright', ['reviews']))).toEqual([]);
  });

  it('기본으로 꺼진 선택 섹션(B·C 원장 소개) 때문에 메뉴가 사라지지 않는다', () => {
    expect(hiddenNavKeys('result', full('result', [], [{ sectionKey: 'director', enabled: false }]))).toEqual([]);
    expect(hiddenNavKeys('bright', full('bright'))).toEqual([]);
  });

  it('테마를 바꿔 새 테마 섹션 줄이 없으면 꺼진 것으로 본다 (홈페이지 구성 화면·홈 화면과 같게)', () => {
    // 밝은 테마 → 성과 중심형으로 바꾼 학원: teachers 줄이 없다
    const rows = full('result').filter((r) => r.sectionKey !== 'teachers');
    expect(hiddenNavKeys('result', rows)).toEqual(['teachers']);
  });

  it('설정 줄이 아예 없으면 숨기지 않는다, 교습비는 늘 있다', () => {
    expect(hiddenNavKeys('warm', [])).toEqual([]);
    expect(hiddenNavKeys('warm', full('warm', ['fees']))).toEqual([]);
  });
});


describe('내용이 없는 페이지는 메뉴에서 숨긴다', () => {
  const none: NavContent = { director: false, principles: 0, facilities: 0, classes: 0, reviews: 0, resultStats: 0, posts: 0, staff: 0 };
  it('A 테마: 학원 소개·수업 안내·성과·후기·소식', () => {
    expect(emptyNavKeys('warm', none)).toEqual(['about', 'classes', 'reviews', 'news']);
    expect(emptyNavKeys('warm', { ...none, director: true, classes: 2, resultStats: 1, posts: 3 })).toEqual([]);
    // 후기가 없어도 입시 실적이 공개돼 있으면 성과·후기 메뉴는 남는다
    expect(emptyNavKeys('warm', { ...none, resultStats: 1 })).not.toContain('reviews');
  });
  it('B·C 테마: 홈 섹션 바로가기 대상이 비면 숨긴다', () => {
    expect(emptyNavKeys('result', none)).toEqual(['results', 'teachers', 'curriculum']);
    expect(emptyNavKeys('bright', { ...none, posts: 1 })).toEqual(['classes']);
  });
});
