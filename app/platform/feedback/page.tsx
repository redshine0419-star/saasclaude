import { prisma } from '@/lib/prisma';
import { PlatformSide } from '@/components/platform/PlatformSide';
import { FeedbackAdminClient } from './FeedbackAdminClient';

export const dynamic = 'force-dynamic';

// 플랫폼 관리자 — 학원 의견함 (권한은 platform/layout.tsx에서 확인)
export default async function PlatformFeedbackPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const [rows, partners] = await Promise.all([
    prisma.feedback.findMany({
      where: s && s !== 'all' ? { status: s } : {},
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: { tenant: { select: { name: true, slug: true } } },
    }),
    prisma.eventClaim.findMany({ where: { kind: 'partner', status: 'approved' }, select: { tenantId: true } }),
  ]);
  const partnerSet = new Set(partners.map((p) => p.tenantId));
  const counts = await prisma.feedback.groupBy({ by: ['status'], _count: { _all: true } });

  return (
    <div style={{ display: 'flex', flex: 1 }}>
      <PlatformSide active="feedback" />
      <main style={{ flex: 1, minWidth: 0, padding: '32px 40px', color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif", background: '#F4F2EE', minHeight: '100vh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 980 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>의견함</h1>
            <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4, lineHeight: 1.7 }}>
              학원 관리자의 &lsquo;의견 보내기&rsquo;로 들어온 의견입니다. 상태를 바꾸거나 답변을 적으면 그 학원 알림함·앱 알림으로 알려 드립니다. ⭐는 첫 파트너 학원입니다.
            </div>
          </div>
          <FeedbackAdminClient
            filter={s ?? 'all'}
            counts={Object.fromEntries(counts.map((c) => [c.status, c._count._all]))}
            rows={rows.map((r) => ({
              id: r.id,
              createdAt: r.createdAt.toISOString(),
              category: r.category,
              content: r.content,
              status: r.status,
              operatorNote: r.operatorNote,
              authorRole: r.authorRole,
              pagePath: r.pagePath,
              eventApplied: !!r.eventClaimId,
              tenant: { name: r.tenant.name, slug: r.tenant.slug },
              partner: partnerSet.has(r.tenantId),
            }))}
          />
        </div>
      </main>
    </div>
  );
}
