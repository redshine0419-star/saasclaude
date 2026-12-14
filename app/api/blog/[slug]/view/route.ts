import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { publishedWhere } from '@/lib/blog';
import { addBlogView, isBotUserAgent } from '@/lib/blog/views';
import { isPlatformAdmin } from '@/lib/platform-admin';
import { rateLimit } from '@/lib/security/rate-limit';

type Params = Promise<{ slug: string }>;

/**
 * POST /api/blog/[slug]/view — 공개 블로그 글 조회 1회 (브라우저가 하루 한 번 보낸다, components/blog/ViewBeacon).
 * 로봇·운영자는 세지 않고, 한 IP가 한 시간에 60번 넘게 보내면 무시한다. 결과는 늘 204 (조회수를 알려 주지 않는다).
 */
export async function POST(req: NextRequest, { params }: { params: Params }) {
  const done = new NextResponse(null, { status: 204 });
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug) || isBotUserAgent(req.headers.get('user-agent'))) return done;
  if (await rateLimit(req, 'blog-view', { limit: 60, windowSec: 3600 })) return done;
  try {
    const session = await auth().catch(() => null);
    if (session?.user?.email && (await isPlatformAdmin(session.user.email))) return done;
    const post = await prisma.blogPost.findFirst({ where: { slug, ...publishedWhere() }, select: { id: true } });
    if (post) await addBlogView(post.id);
  } catch (e) {
    console.error('[blog-view] 실패', e instanceof Error ? e.message : e);
  }
  return done;
}
