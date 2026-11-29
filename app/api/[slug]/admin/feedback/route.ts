import { after, NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';
import { rateLimit } from '@/lib/security/rate-limit';
import { notifyOperator } from '@/lib/mail/operator';
import { pushToOperators } from '@/lib/push';
import { EVENTS, FEEDBACK_MIN, canSubmit } from '@/lib/events';
import { FEEDBACK_CATEGORIES, parseFeedbackInput } from '@/lib/feedback';

type Params = Promise<{ slug: string }>;

// POST /api/[slug]/admin/feedback — 원장·직원 의견 보내기 (횟수 제한 없음). 원장은 '개선 제안 이벤트' 신청으로도 쓸 수 있다
export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' }, select: { id: true, name: true, slug: true } });
  if (!tenant) return NextResponse.json({ error: '학원을 찾을 수 없습니다.' }, { status: 404 });
  if (/^demo(-|$)/.test(tenant.slug)) return NextResponse.json({ error: '데모 학원에서는 보낼 수 없습니다.' }, { status: 403 });
  const membership = await getAdminMembership(tenant.id, session.user.email);
  if (!membership || (membership.role !== 'owner' && membership.role !== 'staff')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const limited = await rateLimit(req, 'feedback', { limit: 20, windowSec: 3600, key: tenant.id });
  if (limited) return limited;

  const parsed = parseFeedbackInput(await req.json().catch(() => null), tenant.slug);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const input = parsed.data;

  // 이벤트 신청으로도 쓰기 (원장만, 조건이 맞을 때만 — 안 맞아도 의견은 저장한다)
  let eventClaimId: string | null = null;
  let eventNote: string | null = null;
  if (input.asEvent) {
    if (membership.role !== 'owner') eventNote = '이벤트 신청은 원장님만 할 수 있어 의견만 보냈습니다.';
    else if (input.content.length < FEEDBACK_MIN) eventNote = `이벤트 신청은 ${FEEDBACK_MIN}자 이상이어야 해서 의견만 보냈습니다.`;
    else {
      const existing = await prisma.eventClaim.findMany({ where: { tenantId: tenant.id, kind: 'feedback' }, select: { kind: true, status: true } });
      const ok = canSubmit(existing, 'feedback');
      if (!ok.ok) eventNote = `${ok.error} 의견은 보냈습니다.`;
      else {
        const claim = await prisma.eventClaim.create({
          data: { tenantId: tenant.id, kind: 'feedback', months: EVENTS.feedback.months, content: input.content, submittedBy: session.user.email },
          select: { id: true },
        });
        eventClaimId = claim.id;
      }
    }
  }

  const fb = await prisma.feedback.create({
    data: { tenantId: tenant.id, authorEmail: session.user.email, authorRole: membership.role, category: input.category, content: input.content, pagePath: input.pagePath, eventClaimId },
    select: { id: true },
  });

  const partner = !!(await prisma.eventClaim.findFirst({ where: { tenantId: tenant.id, kind: 'partner', status: 'approved' }, select: { id: true } }));
  const label = FEEDBACK_CATEGORIES[input.category];
  after(() =>
    notifyOperator({
      subject: `[더클] ${partner ? '⭐ 파트너 ' : ''}의견 — ${label} (${tenant.name})${eventClaimId ? ' · 이벤트 신청 포함' : ''}`,
      heading: `${tenant.name}에서 의견을 보냈습니다`,
      rows: [
        ['학원', `${tenant.name} (growweb.me/${tenant.slug})${partner ? ' · 첫 파트너 학원' : ''}`],
        ['종류', label],
        ['보낸 사람', membership.role === 'owner' ? '원장' : '직원'],
        ...(input.pagePath ? [['보던 화면', input.pagePath] as [string, string]] : []),
        ['내용', input.content.slice(0, 1500)],
        ...(eventClaimId ? [['이벤트', `개선 제안 ${EVENTS.feedback.months}개월 무료 신청도 함께 (플랫폼 › 이벤트에서 승인)`] as [string, string]] : []),
      ],
      linkPath: '/platform/feedback',
      linkLabel: '의견함에서 보기',
    }),
  );
  after(() => pushToOperators({ title: `${partner ? '⭐ ' : ''}의견 — ${tenant.name}`, body: `${label}: ${input.content.slice(0, 80)}`, url: '/platform/feedback', tag: 'op-feedback' }).catch(() => 0));

  return NextResponse.json({ ok: true, id: fb.id, eventApplied: !!eventClaimId, eventNote });
}
