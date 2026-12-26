import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cardNewsFor } from '../card-news';
import { DECKS, slideAlt } from '../card-news-data';

const dir = (slug: string) => path.join(process.cwd(), 'public', 'blog', 'cards', slug);

describe('블로그 카드뉴스', () => {
  it('원고마다 이미지가 장 수만큼 있다 (원고를 고쳤으면 render.mjs로 다시 만들기)', () => {
    for (const d of DECKS) {
      const files = fs.readdirSync(dir(d.slug)).filter((f) => f.endsWith('.webp')).sort();
      expect(files.length, d.slug).toBe(d.slides.length + 1);
    }
  });

  it('글마다 카드뉴스를 찾고, 대체 텍스트가 비어 있지 않다', () => {
    for (const slug of ['gyoseupso-vs-academy', ...DECKS.map((d) => d.slug)]) {
      const c = cardNewsFor(slug);
      expect(c, slug).not.toBeNull();
      for (const img of c!.images) {
        expect(img.alt.trim().length, img.src).toBeGreaterThan(5);
        expect(fs.existsSync(path.join(process.cwd(), 'public', img.src)), img.src).toBe(true);
      }
    }
    expect(cardNewsFor('없는-글')).toBeNull();
  });

  it('대체 텍스트에는 강조 표시 기호가 남지 않는다', () => {
    for (const d of DECKS) for (const s of d.slides) expect(slideAlt(s)).not.toMatch(/\*\*|==/);
  });

  it('slug가 겹치지 않는다', () => {
    const slugs = DECKS.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
