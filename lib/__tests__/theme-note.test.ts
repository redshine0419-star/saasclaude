import { describe, expect, it } from 'vitest';
import { DEFAULT_SECTION_ORDER, LOCKED_SECTIONS, THEME_KEYS, isThemeKey, normalizeSections, sectionEyebrow, themeSections } from '../sections';
import { heroDefaults, titleLines } from '../hero';
import { sampleHeroPhotos, SAMPLE_HERO_PHOTOS } from '../sample-photos';
import { hiddenNavKeys, emptyNavKeys } from '../academy-nav';
import { showsMathArt } from '@/components/academy/sections/HeroSectionNote';
import { DEMO_DATA_NOTE } from '../academy-data';

describe('테마 D 오답 노트형 (note)', () => {
  it('테마 목록에 있다', () => {
    expect(THEME_KEYS).toContain('note');
    expect(isThemeKey('note')).toBe(true);
  });

  it('기본 섹션은 이미 있는 섹션만 쓰고, 잠금 섹션(히어로·교습비·상담)을 모두 포함한다', () => {
    const order = DEFAULT_SECTION_ORDER.note;
    expect(order[0]).toBe('hero');
    for (const k of LOCKED_SECTIONS) expect(order).toContain(k);
    const others = new Set([...DEFAULT_SECTION_ORDER.warm, ...DEFAULT_SECTION_ORDER.result, ...DEFAULT_SECTION_ORDER.bright]);
    for (const k of themeSections('note')) expect(others.has(k)).toBe(true);
  });

  it('섹션 정규화: 다른 테마 섹션은 버리고 교습비는 끌 수 없다', () => {
    const out = normalizeSections('note', [
      { key: 'fees', enabled: false },
      { key: 'gallery', enabled: true },
      { key: 'hero', enabled: true },
    ]);
    expect(out[0].key).toBe('hero');
    expect(out.find((s) => s.key === 'gallery')).toBeUndefined();
    expect(out.find((s) => s.key === 'fees')?.enabled).toBe(true);
  });

  it('섹션 라벨은 한글이다', () => {
    expect(sectionEyebrow('note', 'fees')).toBe('교습비');
    expect(sectionEyebrow('note', 'consult_form')).toBe('레벨테스트');
  });

  it('기본 제목은 두 줄이고 과목 이름이 소개에 들어간다', () => {
    const d = heroDefaults('note', '영어');
    expect(titleLines(d.title)).toHaveLength(2);
    expect(d.subtitle).toContain('영어');
  });

  it('그래프 그림은 사진이 없는 수학 학원에서만', () => {
    expect(showsMathArt('수학', null)).toBe(true);
    expect(showsMathArt('수학·과학', null)).toBe(true);
    expect(showsMathArt('수학', 'https://x/1.jpg')).toBe(false);
    expect(showsMathArt('영어', null)).toBe(false);
    expect(showsMathArt(null, null)).toBe(false);
  });

  it('새 학원 첫 사진: 수학이면 비워서 그래프로 시작, 다른 과목은 기본 사진', () => {
    expect(sampleHeroPhotos('note', '수학')).toEqual([]);
    expect(sampleHeroPhotos('note', '영어')).toEqual(SAMPLE_HERO_PHOTOS.note);
    expect(sampleHeroPhotos('warm', '수학')).toEqual(SAMPLE_HERO_PHOTOS.warm);
  });

  it('머리말 메뉴 숨김은 테마 A와 같은 기준', () => {
    const rows = DEFAULT_SECTION_ORDER.note.map((k) => ({ sectionKey: k, enabled: k !== 'reviews' }));
    expect(hiddenNavKeys('note', rows)).toEqual(['reviews']);
    const empty = emptyNavKeys('note', { director: false, principles: 0, facilities: 0, classes: 0, reviews: 0, resultStats: 0, posts: 0, staff: 0 });
    expect(empty).toEqual(expect.arrayContaining(['about', 'classes', 'reviews', 'news']));
  });

  it('데모 학원(demo-note)은 테마 D이고 섹션이 테마 규칙 안에 있다', () => {
    expect(DEMO_DATA_NOTE.tenant.slug).toBe('demo-note');
    expect(DEMO_DATA_NOTE.tenant.theme).toBe('note');
    for (const k of DEMO_DATA_NOTE.sections) expect(themeSections('note')).toContain(k);
  });
});
