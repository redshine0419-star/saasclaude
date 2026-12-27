import { describe, expect, it } from 'vitest';
import { DEFAULT_SECTION_ORDER, LOCKED_SECTIONS, THEME_KEYS, isThemeKey, normalizeSections, sectionEyebrow, themeSections, type ThemeKey } from '../sections';
import { ctaLabels, heroArtFor, heroDefaults, titleLines } from '../hero';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { sampleHeroPhotos, SAMPLE_HERO_PHOTOS } from '../sample-photos';
import { hiddenNavKeys, emptyNavKeys } from '../academy-nav';
import { DEMO_DATA_NOTE, DEMO_DATA_PASSAGE, DEMO_DATA_ESSAY, DEMO_DATA_MUSIC, DEMO_DATA_ATELIER } from '../academy-data';

const STUDY: ThemeKey[] = ['note', 'passage', 'essay', 'music', 'atelier'];
const ORIGINAL = new Set([...DEFAULT_SECTION_ORDER.warm, ...DEFAULT_SECTION_ORDER.result, ...DEFAULT_SECTION_ORDER.bright]);

describe('테마 D~H (오답 노트형·지문 분석형·원고지형·오선지형·스케치북형)', () => {
  it.each(STUDY)('%s: 테마 목록에 있고, 기존 섹션만 쓰며 잠금 섹션을 모두 포함한다', (t) => {
    expect(THEME_KEYS).toContain(t);
    expect(isThemeKey(t)).toBe(true);
    const order = DEFAULT_SECTION_ORDER[t];
    expect(order[0]).toBe('hero');
    for (const k of LOCKED_SECTIONS) expect(order).toContain(k);
    for (const k of themeSections(t)) expect(ORIGINAL.has(k)).toBe(true);
  });

  it.each(STUDY)('%s: 섹션 정규화 — 다른 테마 섹션은 버리고 교습비는 끌 수 없다', (t) => {
    const out = normalizeSections(t, [
      { key: 'fees', enabled: false },
      { key: 'results_stats', enabled: true },
      { key: 'hero', enabled: true },
    ]);
    expect(out[0].key).toBe('hero');
    expect(out.find((s) => s.key === 'results_stats')).toBeUndefined();
    expect(out.find((s) => s.key === 'fees')?.enabled).toBe(true);
  });

  it.each(STUDY)('%s: 섹션 라벨은 한글, 기본 제목은 두 줄이고 과목 이름이 소개에 들어간다', (t) => {
    expect(sectionEyebrow(t, 'fees')).toBe('교습비');
    const d = heroDefaults(t, '과학');
    expect(titleLines(d.title)).toHaveLength(2);
    expect(d.subtitle).toContain('과학');
  });

  it('첫 화면 그림은 테마와 과목이 맞을 때만', () => {
    expect(heroArtFor('note', '수학')).toBe('graph');
    expect(heroArtFor('note', '영어')).toBeNull();
    expect(heroArtFor('passage', '영어')).toBe('passage');
    expect(heroArtFor('passage', '수학')).toBeNull();
    expect(heroArtFor('essay', '논술·독서')).toBe('manuscript');
    expect(heroArtFor('essay', '국어')).toBe('manuscript');
    expect(heroArtFor('essay', '영어')).toBeNull();
    expect(heroArtFor('warm', '수학')).toBeNull();
    expect(heroArtFor('passage', null)).toBeNull();
    expect(heroArtFor('music', '피아노')).toBe('score');
    expect(heroArtFor('music', '수학')).toBeNull();
    expect(heroArtFor('atelier', '미술')).toBe('palette');
    expect(heroArtFor('atelier', '영어')).toBeNull();
  });

  it('새 학원 첫 사진: 그림이 있는 과목이면 비워서 그림으로 시작, 아니면 기본 사진', () => {
    expect(sampleHeroPhotos('note', '수학')).toEqual([]);
    expect(sampleHeroPhotos('passage', '영어')).toEqual([]);
    expect(sampleHeroPhotos('essay', '논술')).toEqual([]);
    expect(sampleHeroPhotos('note', '영어')).toEqual(SAMPLE_HERO_PHOTOS.note);
    expect(sampleHeroPhotos('warm', '수학')).toEqual(SAMPLE_HERO_PHOTOS.warm);
  });

  it('머리말 메뉴 숨김은 테마 A와 같은 페이지 기준', () => {
    const rows = DEFAULT_SECTION_ORDER.note.map((k) => ({ sectionKey: k, enabled: k !== 'reviews' }));
    expect(hiddenNavKeys('note', rows)).toEqual(['reviews']);
    // E: 후기 메뉴는 성적 사례가 켜져 있으면 남는다
    const rowsE = DEFAULT_SECTION_ORDER.passage.map((k) => ({ sectionKey: k, enabled: true }));
    expect(hiddenNavKeys('passage', rowsE)).toEqual([]);
    const empty = { director: false, principles: 0, facilities: 0, classes: 0, reviews: 0, resultStats: 0, posts: 0, staff: 0 };
    for (const t of STUDY) expect(emptyNavKeys(t, empty)).toEqual(expect.arrayContaining(['about', 'classes', 'reviews', 'news']));
  });

  it.each([
    ['demo-note', 'note', DEMO_DATA_NOTE],
    ['demo-passage', 'passage', DEMO_DATA_PASSAGE],
    ['demo-essay', 'essay', DEMO_DATA_ESSAY],
    ['demo-music', 'music', DEMO_DATA_MUSIC],
    ['demo-atelier', 'atelier', DEMO_DATA_ATELIER],
  ] as const)('데모 %s: 테마가 맞고 섹션이 테마 규칙 안에 있다', (slug, theme, data) => {
    expect(data.tenant.slug).toBe(slug);
    expect(data.tenant.theme).toBe(theme);
    for (const k of data.sections) expect(themeSections(theme)).toContain(k);
    for (const c of data.fees) expect(data.classes.some((x) => x.id === c.classId)).toBe(true);
  });

  it('새 데모(E~H)는 지어낸 성적 사례가 없고 예시 연락처를 쓴다', () => {
    for (const d of [DEMO_DATA_PASSAGE, DEMO_DATA_ESSAY, DEMO_DATA_MUSIC, DEMO_DATA_ATELIER]) {
      expect(d.reviews.filter((r) => r.kind === 'score_case')).toHaveLength(0);
      expect(d.resultStats).toHaveLength(0);
      expect(d.tenant.phone).toMatch(/^02-0000-/);
    }
  });

  it('상담 버튼 문구: 피아노는 체험 레슨, 논술·미술은 체험 수업, 나머지는 레벨테스트', () => {
    expect(ctaLabels('music').short).toBe('체험 레슨 신청');
    expect(ctaLabels('atelier').short).toBe('체험 수업 신청');
    expect(ctaLabels('essay').long).toBe('체험 수업 신청하기');
    expect(ctaLabels('warm').short).toBe('레벨테스트 신청');
    expect(ctaLabels('note').slot).toBe('레벨테스트');
  });

  it('데모 갤러리(G·H)는 예시 그림임을 밝히고, 그림 파일이 있다', () => {
    for (const d of [DEMO_DATA_MUSIC, DEMO_DATA_ATELIER]) {
      const g = d.posts.filter((p) => p.category === 'gallery');
      expect(g.length).toBeGreaterThanOrEqual(3);
      for (const p of g) {
        expect(p.title).toContain('예시 이미지');
        expect(existsSync(join(process.cwd(), 'public', p.imageUrl!))).toBe(true);
      }
    }
  });
});
