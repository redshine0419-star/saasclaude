import Link from 'next/link';
import type { ReactNode } from 'react';
import { parseMarkdown, type Block, type Inline } from '@/lib/blog/markdown';

/** 블로그 본문 — 마크다운을 React 요소로 그린다 (HTML을 넣지 않는다) */
/** partnerLeft: 첫 파트너 학원 남은 자리 — 있으면 본문 [[진단]] 자리도 파트너 모집 배너로 보인다 */
export function Markdown({ source, blocks, partnerLeft = 0 }: { source?: string; blocks?: Block[]; partnerLeft?: number }) {
  const list = blocks ?? parseMarkdown(source ?? '');
  return <div className="blog-prose">{list.map((b, i) => <BlockView key={i} b={b} partnerLeft={partnerLeft} />)}</div>;
}

function inl(c: Inline[]): ReactNode {
  return c.map((x, i) => {
    switch (x.t) {
      case 'text': return x.v;
      case 'br': return <br key={i} />;
      case 'bold': return <strong key={i}>{inl(x.c)}</strong>;
      case 'code': return <code key={i}>{x.v}</code>;
      case 'link': {
        const external = /^https?:/i.test(x.href) && !/^https:\/\/growweb\.me(\/|$)/i.test(x.href);
        return external
          ? <a key={i} href={x.href} target="_blank" rel="noopener noreferrer nofollow">{inl(x.c)}</a>
          : <a key={i} href={x.href}>{inl(x.c)}</a>;
      }
    }
  });
}

function BlockView({ b, partnerLeft }: { b: Block; partnerLeft: number }) {
  switch (b.t) {
    case 'h2': return <h2 id={b.id}>{inl(b.c)}</h2>;
    case 'h3': return <h3>{inl(b.c)}</h3>;
    case 'p': return <p>{inl(b.c)}</p>;
    case 'ul': {
      const isCheck = b.check.some((c) => c !== null);
      return (
        <ul className={isCheck ? 'blog-check' : undefined}>
          {b.items.map((it, i) => (
            <li key={i}>
              {isCheck && <span className="blog-box" aria-hidden="true">{b.check[i] ? '✓' : ''}</span>}
              {inl(it)}
            </li>
          ))}
        </ul>
      );
    }
    case 'ol': return <ol start={b.start}>{b.items.map((it, i) => <li key={i}>{inl(it)}</li>)}</ol>;
    case 'quote': return <blockquote>{inl(b.c)}</blockquote>;
    case 'hr': return <hr />;
    case 'img':
      return (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.src} alt={b.alt} loading="lazy" />
          {b.alt && <figcaption>{b.alt}</figcaption>}
        </figure>
      );
    case 'table':
      return (
        <div className="blog-table">
          <table>
            <thead><tr>{b.head.map((h, i) => <th key={i}>{inl(h)}</th>)}</tr></thead>
            <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{inl(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'cta': return <BlogBottomCta partnerLeft={partnerLeft} />;
  }
}

/** 무료 진단 안내 — 본문의 [[진단]] 자리와 글 끝에 쓴다 */
/**
 * 블로그 공통 배너 (글 끝·목록 아래) — 첫 파트너 학원 자리가 남아 있으면 파트너 모집, 다 차면 무료 진단.
 * 남은 자리는 서버 페이지에서 계산해 넘긴다. 본문 안의 [[진단]] 버튼은 그대로 무료 진단이다.
 */
export function BlogBottomCta({ partnerLeft }: { partnerLeft: number }) {
  if (partnerLeft <= 0) return <BlogCta />;
  return (
    <aside className="blog-cta">
      <div>
        <b>더클 첫 파트너 학원을 모집합니다 — 12개월 무료</b>
        <span>홈페이지 세팅을 함께 도와드리고, 써 보시며 불편한 점만 알려 주시면 됩니다. 10곳 중 {partnerLeft}곳 남음.</span>
      </div>
      <Link href="/partners">파트너 신청하기 →</Link>
    </aside>
  );
}

export function BlogCta() {
  return (
    <aside className="blog-cta">
      <div>
        <b>우리 학원 홈페이지, 상담으로 잘 이어지고 있을까요?</b>
        <span>학원 주소만 넣으면 1분 안에 무료로 진단해 드립니다.</span>
      </div>
      <Link href="/consult">무료 진단 받기 →</Link>
    </aside>
  );
}
