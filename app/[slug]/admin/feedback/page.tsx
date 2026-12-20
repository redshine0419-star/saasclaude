import { notFound, redirect } from 'next/navigation';
import { adminSession, isDemoViewer } from '@/lib/demo-viewer';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';
import { AdminSide } from '@/components/admin/AdminSide';
import { EVENTS } from '@/lib/events';
import { FeedbackClient } from './FeedbackClient';

type Props = { params: Promise<{ slug: string }> };

export default async function FeedbackPage({ params }: Props) {
  const { slug } = await params;
  const session = await adminSession(slug);
  if (!session?.user?.email) redirect('/auth/signin');
  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' }, select: { id: true, name: true } });
  if (!tenant) notFound();
  const membership = await getAdminMembership(tenant.id, session.user.email);
  if (!membership) redirect('/auth/signin');

  const [rows, eventClaims] = await Promise.all([
    prisma.feedback.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.eventClaim.findMany({ where: { tenantId: tenant.id, kind: 'feedback' }, select: { status: true } }),
  ]);
  // 개선 제안 이벤트를 아직 받지 않았고(반려만 있거나 없음) 확인 중인 것도 없으면 이벤트로도 신청할 수 있다
  // 이벤트는 여러 번 참여할 수 있다 — 확인 중인 개선 제안 신청이 있을 때만 숨긴다
  const eventOpen = membership.role === 'owner' && !eventClaims.some((c) => c.status === 'pending');

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: '100vh', background: '#F4F2EE', color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif" }}>
      <AdminSide slug={slug} tenantName={tenant.name} active="feedback" />
      <main style={{ flex: 1, minWidth: 0, padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>의견 보내기</h1>
          <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4, lineHeight: 1.7 }}>
            써 보시면서 불편했던 점, 있었으면 하는 기능, 오류를 언제든 보내 주세요. 횟수 제한은 없고, 더클 운영자가 확인한 뒤 진행 상황을 알림으로 알려 드립니다.
          </div>
        </div>
        <FeedbackClient
          slug={slug}
          readOnly={isDemoViewer(session.user.email)}
          eventOpen={eventOpen}
          eventMonths={EVENTS.feedback.months}
          rows={rows.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), category: r.category, content: r.content, status: r.status, operatorNote: r.operatorNote, mine: r.authorEmail === session.user.email, eventApplied: !!r.eventClaimId }))}
        />
      </main>
    </div>
  );
}
