import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));
import { hiddenNavKeys } from '../academy-nav';

const rows = (off: string[], on: string[] = []) => [...off.map((k) => ({ sectionKey: k, enabled: false })), ...on.map((k) => ({ sectionKey: k, enabled: true }))];

describe('섹션을 끄면 메뉴도 숨긴다', () => {
  it('오시는 길·소식을 끄면 그 메뉴가 빠진다', () => {
    expect(hiddenNavKeys('warm', rows(['location', 'news']))).toEqual(['news', 'location']);
  });

  it('메뉴에 걸린 섹션이 여러 개면 모두 꺼야 숨긴다', () => {
    expect(hiddenNavKeys('warm', rows(['classes'], ['timetable']))).toEqual([]);
    expect(hiddenNavKeys('warm', rows(['classes', 'timetable']))).toEqual(['classes']);
  });

  it('B·C 테마는 홈 섹션 바로가기 메뉴를 그 섹션과 함께 숨긴다', () => {
    expect(hiddenNavKeys('result', rows(['results_stats', 'teachers']))).toEqual(['results', 'teachers']);
    expect(hiddenNavKeys('bright', rows(['gallery', 'safety', 'location']))).toEqual(['gallery', 'safe', 'location']);
    expect(hiddenNavKeys('bright', rows(['reviews']))).toEqual([]);
  });

  it('테마에 없는 섹션이나 기본으로 꺼진 선택 섹션 때문에 메뉴가 사라지지 않는다', () => {
    // B·C 테마의 원장 소개는 기본으로 꺼진 선택 섹션 — 학원 소개 메뉴는 그대로
    expect(hiddenNavKeys('result', rows(['director']))).toEqual([]);
    expect(hiddenNavKeys('bright', rows(['director']))).toEqual([]);
    // 소식 섹션이 없는 테마는 소식 메뉴를 건드리지 않는다
    expect(hiddenNavKeys('bright', rows(['news']))).toEqual([]);
  });

  it('설정 줄이 없으면 숨기지 않는다, 교습비는 늘 있다', () => {
    expect(hiddenNavKeys('warm', [])).toEqual([]);
    expect(hiddenNavKeys('warm', rows(['fees']))).toEqual([]);
  });
});
