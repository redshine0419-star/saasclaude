import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FdHeader } from '@/components/fd/FdHeader';
import { FdFooter } from '@/components/fd/FdFooter';
import { Markdown, BlogBottomCta } from '@/components/blog/Markdown';
import { partnerSlotsLeft } from '@/lib/partners';
import { BlogCard, blogDate } from '@/components/blog/BlogCard';
import { categoryLabel, excerpt } from '@/lib/blog';
import { parseMarkdown, readingMinutes } from '@/lib/blog/markdown';
import { BlogToc } from '@/components/blog/BlogToc';
import { ViewBeacon } from '@/components/blog/ViewBeacon';
import { CardNewsCarousel } from '@/components/blog/CardNewsCarousel';
import { cardNewsFor } from '@/lib/blog/card-news';
import { getPublishedPost, relatedPosts, BLOG_BASE_URL } from '@/lib/blog/queries';
import { blogPostGraph } from '@/lib/blog/jsonld';
import { JsonLd } from '@/components/seo/JsonLd';

// 공개 날짜가 된 예약 글도 늦어도 5분 안에 보이게
export const revalidate = 300;

// 빈 목록을 돌려주면 글 페이지를 처음 방문할 때 만들어 캐시해 둔다 (런타임 ISR).
// 이게 없으면 revalidate가 있어도 방문마다 서버에서 다시 그린다. 글을 고치면 플랫폼 블로그 API가 revalidatePath로 바로 갱신한다
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const abs = (u: string) => (u.startsWith('/') ? `${BLOG_BASE_URL}${u}` : u);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: '글을 찾을 수 없습니다 — 더클 블로그' };
  const title = `${post.seoTitle || post.title} — 더클 블로그`;
  const description = excerpt(post.summary, post.body, 150);
  const url = `${BLOG_BASE_URL}/blog/${post.slug}`;
  // 커버가 없으면 카드뉴스 첫 장을 공유 미리보기로 쓴다
  const card = !post.coverImage ? cardNewsFor(post.slug)?.images[0] : undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article', url, title: post.seoTitle || post.title, description, siteName: '더클', locale: 'ko_KR',
      publishedTime: post.publishedAt?.toISOString(), modifiedTime: post.updatedAt.toISOString(),
      ...(post.coverImage && { images: [{ url: abs(post.coverImage), width: 1200, height: 630 }] }),
      ...(card && { images: [{ url: abs(card.src), width: 1080, height: 1350, alt: card.alt }] }),
    },
    twitter: { card: post.coverImage || card ? 'summary_large_image' : 'summary', title: post.seoTitle || post.title, description },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();
  const blocks = parseMarkdown(post.body);
  const partnerLeft = await partnerSlotsLeft();
  const related = await relatedPosts(post);
  const cards = cardNewsFor(post.slug);

  // 구조화 데이터 — 글 내용에서 자동 생성 (lib/blog/jsonld.ts)
  const graph = blogPostGraph(post);

  return (
    <div data-theme="fd" style={{ fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", background: '#FFFFFF', color: '#14213D', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <JsonLd nodes={graph} />
      <FdHeader active="blog" />
      <main style={{ flex: 1 }}>
        <article style={{ maxWidth: 760, margin: '0 auto', padding: 'clamp(32px, 5vw, 64px) 20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <nav aria-label="위치" style={{ fontSize: 14, display: 'flex', gap: 6, color: '#6B7482', flexWrap: 'wrap' }}>
            <Link href="/blog" style={{ color: '#6B7482', textDecoration: 'none' }}>블로그</Link>
            <span aria-hidden="true">›</span>
            <Link href={`/blog?c=${post.category}`} style={{ color: '#8A6400', fontWeight: 700, textDecoration: 'none' }}>{categoryLabel(post.category)}</Link>
          </nav>
          <h1 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', lineHeight: 1.3, letterSpacing: '-0.6px', fontWeight: 700, wordBreak: 'keep-all' }}>{post.title}</h1>
          {post.summary && <p style={{ margin: 0, fontSize: 18, lineHeight: 1.7, color: '#4A5568', wordBreak: 'keep-all' }}>{post.summary}</p>}
          <div style={{ fontSize: 14, color: '#8A93A0', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <time dateTime={post.publishedAt?.toISOString()}>{blogDate(post.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span>읽는 시간 약 {readingMinutes(post.body)}분</span>
            <span aria-hidden="true">·</span>
            <span>더클</span>
          </div>
          {/* 카드뉴스가 있으면 커버 대신 위에 보여 준다 */}
          {cards && <CardNewsCarousel cards={cards} />}
          {!cards && post.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.coverImage} alt="" style={{ width: '100%', aspectRatio: '1200 / 630', objectFit: 'cover', borderRadius: 16, border: '1px solid #E3E7EE', marginTop: 6 }} />
          )}
          <BlogToc blocks={blocks} />
          <ViewBeacon slug={post.slug} />
          <div style={{ marginTop: 8 }}>
            <Markdown blocks={blocks} partnerLeft={partnerLeft} />
          </div>
          {/* 본문에 배너 자리([[진단]])가 있으면 끝 배너는 겹치지 않게 뺀다 */}
          {!blocks.some((b) => b.t === 'cta') && <BlogBottomCta partnerLeft={partnerLeft} />}
        </article>

        {related.length > 0 && (
          <section style={{ background: '#F7F8FA', padding: '48px 20px 64px', marginTop: 40 }}>
            <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>함께 읽으면 좋은 글</h2>
                <Link href="/blog" style={{ fontSize: 14, color: '#4A5568', textDecoration: 'none', whiteSpace: 'nowrap' }}>전체 글 →</Link>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 20 }}>
                {related.map((r) => <BlogCard key={r.id} post={r} />)}
              </div>
            </div>
          </section>
        )}
      </main>
      <FdFooter />
    </div>
  );
}
