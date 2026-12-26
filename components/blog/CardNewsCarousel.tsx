'use client';

import { useRef, useState } from 'react';
import type { CardNews } from '@/lib/blog/card-news';

// 블로그 글 상단 카드뉴스 — 옆으로 밀어 넘기고(스크롤 스냅), 큰 화면에서는 이전·다음 버튼
export function CardNewsCarousel({ cards }: { cards: CardNews }) {
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const n = cards.images.length;

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const to = Math.max(0, Math.min(n - 1, i));
    el.scrollTo({ left: to * el.clientWidth, behavior: 'smooth' });
  };
  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };

  const btn = (dir: -1 | 1) => {
    const disabled = dir < 0 ? idx === 0 : idx === n - 1;
    return (
      <button
        type="button"
        onClick={() => go(idx + dir)}
        disabled={disabled}
        aria-label={dir < 0 ? '이전 카드' : '다음 카드'}
        style={{
          position: 'absolute', top: '50%', [dir < 0 ? 'left' : 'right']: 10, transform: 'translateY(-50%)',
          width: 36, height: 36, borderRadius: 999, border: '1px solid #E3E7EE', boxShadow: '0 2px 8px rgba(20,33,61,.18)', cursor: disabled ? 'default' : 'pointer',
          background: 'rgba(255,255,255,.94)', color: '#14213D', fontSize: 20, lineHeight: 1,
          opacity: disabled ? 0 : 1, transition: 'opacity .2s', pointerEvents: disabled ? 'none' : 'auto',
        }}
      >
        {dir < 0 ? '‹' : '›'}
      </button>
    );
  };

  return (
    <section aria-roledescription="carousel" aria-label="카드뉴스로 먼저 보기" style={{ marginTop: 6 }}>
      <div style={{ position: 'relative', maxWidth: 480, margin: '0 auto' }}>
        <div
          ref={track}
          onScroll={onScroll}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
          }}
          style={{
            display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none',
            borderRadius: 16, border: '1px solid #E3E7EE', background: '#F7F8FB',
          }}
        >
          {cards.images.map((img, i) => (
            <div key={img.src} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${n}`} style={{ flex: '0 0 100%', scrollSnapAlign: 'start' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.src} alt={img.alt} width={1080} height={1350} loading={i === 0 ? 'eager' : 'lazy'} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '1080 / 1350' }} />
            </div>
          ))}
        </div>
        {btn(-1)}
        {btn(1)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 12 }}>
        {cards.images.map((img, i) => (
          <button
            key={img.src}
            type="button"
            onClick={() => go(i)}
            aria-label={`${i + 1}번째 카드 보기`}
            aria-current={i === idx ? 'true' : undefined}
            style={{ width: i === idx ? 20 : 8, height: 8, borderRadius: 999, border: 'none', padding: 0, cursor: 'pointer', background: i === idx ? '#14213D' : '#CBD2DD', transition: 'width .2s' }}
          />
        ))}
      </div>
      <p style={{ margin: '8px 0 0', textAlign: 'center', fontSize: 13, color: '#8A93A0' }}>옆으로 넘겨 보세요 · 아래에 전체 글이 이어집니다</p>
    </section>
  );
}
