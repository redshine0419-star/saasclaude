import { tableOfContents, type Block } from '@/lib/blog/markdown';

/** 블로그 목차 — 소제목(##)이 3개 이상이면 본문 위에 보인다. 공개 글 화면과 글쓰기 미리보기가 함께 쓴다 */
export function BlogToc({ blocks }: { blocks: Block[] }) {
  const toc = tableOfContents(blocks);
  if (toc.length < 3) return null;
  return (
    <nav aria-label="목차" style={{ marginTop: 6, padding: '16px 20px', background: '#F7F8FA', border: '1px solid #E3E7EE', borderRadius: 14 }}>
      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>목차</div>
      <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 15, lineHeight: 1.55 }}>
        {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} style={{ color: '#23345C', textDecoration: 'none' }}>{t.text}</a></li>)}
      </ol>
    </nav>
  );
}
