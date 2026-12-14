import { prisma } from '@/lib/prisma';

/**
 * 블로그 조회수 (2026-12). 날짜별로 센다(blog_post_views).
 * 글 화면은 캐시(5분)라 서버 렌더링에서 세지 않고, 브라우저가 하루 한 번 보내는 신호(ViewBeacon)로 센다.
 */

/** 검색엔진·미리보기 로봇 — 세지 않는다 */
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|kakaotalk-scrap|daum|yeti|headless|lighthouse|pagespeed|python|curl|wget|axios|node-fetch/i;
export function isBotUserAgent(ua: string | null | undefined): boolean {
  return !ua || BOT_RE.test(ua);
}

/** KST 기준 오늘 날짜 (DB date 칼럼용 UTC 자정) */
export function kstDay(now = new Date()): Date {
  const k = new Date(now.getTime() + 9 * 3600 * 1000);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()));
}

export async function addBlogView(postId: string, now = new Date()): Promise<void> {
  const day = kstDay(now);
  await prisma.$executeRaw`
    INSERT INTO "blog_post_views" ("postId", "day", "count") VALUES (${postId}, ${day}, 1)
    ON CONFLICT ("postId", "day") DO UPDATE SET "count" = "blog_post_views"."count" + 1`;
}

/** 글별 전체·최근 7일(오늘 포함) 조회수 */
export async function blogViewStats(now = new Date()): Promise<Map<string, { total: number; week: number }>> {
  const since = new Date(kstDay(now).getTime() - 6 * 86400_000);
  const [all, week] = await Promise.all([
    prisma.blogPostView.groupBy({ by: ['postId'], _sum: { count: true } }),
    prisma.blogPostView.groupBy({ by: ['postId'], where: { day: { gte: since } }, _sum: { count: true } }),
  ]);
  const m = new Map<string, { total: number; week: number }>();
  for (const r of all) m.set(r.postId, { total: r._sum.count ?? 0, week: 0 });
  for (const r of week) m.set(r.postId, { total: m.get(r.postId)?.total ?? 0, week: r._sum.count ?? 0 });
  return m;
}
