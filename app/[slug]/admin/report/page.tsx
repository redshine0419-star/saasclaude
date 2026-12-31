import { notFound, redirect } from 'next/navigation';
import { adminSession } from '@/lib/demo-viewer';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';
import { AdminSide } from '@/components/admin/AdminSide';
import { ReportClient } from './ReportClient';
import Link from 'next/link';
import { invoiceState } from '@/lib/tuition/rules';
import { paidByInvoice } from '@/lib/tuition/server';
import { kstToday, dateOnlyString } from '@/lib/format-date';

type Props = { params: Promise<{ slug: string }> };

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  return `${year}년 ${parseInt(month)}월`;
}

function prevMonths(currentYm: string, count: number): string[] {
  const [y, m] = currentYm.split('-').map(Number);
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    let mo = m - i;
    let yr = y;
    while (mo <= 0) { mo += 12; yr -= 1; }
    months.push(`${yr}-${String(mo).padStart(2, '0')}`);
  }
  return months;
}

export default async function AdminReportPage({ params }: Props) {
  const { slug } = await params;

  const session = await adminSession(slug);
  if (!session?.user?.email) redirect('/auth/signin');

  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' } });
  if (!tenant) notFound();

  const membership = await getAdminMembership(tenant.id, session.user.email!);
  if (!membership) redirect('/auth/signin');

  // Current month
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const months = prevMonths(month, 6);

  // 6-month lead counts
  const allLeads = await prisma.lead.findMany({
    where: {
      tenantId: tenant.id,
      createdAt: { gte: new Date(`${months[0]}-01`) },
    },
    select: { createdAt: true, status: true, source: true },
  });

  const history = months.map((ym) => {
    const [y, m] = ym.split('-').map(Number);
    const monthLeads = allLeads.filter((l) => {
      const d = new Date(l.createdAt);
      return d.getFullYear() === y && d.getMonth() + 1 === m;
    });
    return {
      month: ym,
      label: `${parseInt(m.toString())}월`,
      leads: monthLeads.length,
      enrolled: monthLeads.filter((l) => l.status === 'enrolled').length,
    };
  });

  // Keywords from source field
  const sourceMap: Record<string, number> = {};
  allLeads.forEach((l) => {
    if (l.source) {
      const key = l.source.trim();
      sourceMap[key] = (sourceMap[key] ?? 0) + 1;
    }
  });
  const keywords = Object.entries(sourceMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([keyword, count]) => ({ keyword, count }));

  // Message sent count for current month
  const monthStart = new Date(`${month}-01`);
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
  // 학부모에게 보낸 안내 문자 수 (보낼 문자에서 '보냄'으로 처리한 것) + 예전 카톡 발송 기록
  const [smsSent, kakaoSent] = await Promise.all([
    prisma.smsTask.count({ where: { tenantId: tenant.id, status: 'sent', doneAt: { gte: monthStart, lt: monthEnd } } }),
    prisma.message.count({ where: { tenantId: tenant.id, createdAt: { gte: monthStart, lt: monthEnd } } }),
  ]);
  const messageSentCount = smsSent + kakaoSent;

  // MonthlyReport for current month
  const report = await prisma.monthlyReport.findUnique({
    where: { tenantId_month: { tenantId: tenant.id, month } },
  });

  // AI 검색 유입 (상담 신청의 유입 경로로 자동 집계 — app/api/[slug]/consult)
  const AI_SOURCES: [string, string][] = [['ai_chatgpt', 'ChatGPT'], ['ai_perplexity', 'Perplexity'], ['ai_gemini', 'Gemini']];
  const aiLeads = allLeads.filter((l) => l.source?.startsWith('ai_'));
  const thisMonth = aiLeads.filter((l) => {
    const d = new Date(l.createdAt);
    return d >= monthStart && d < monthEnd;
  });
  const aiInflow = {
    month: AI_SOURCES.map(([key, name]) => ({ name, count: thisMonth.filter((l) => l.source === key).length })),
    sixMonths: aiLeads.length,
    sixMonthsEnrolled: aiLeads.filter((l) => l.status === 'enrolled').length,
  };

  // 수납 요약 (이번 달) — 청구서가 있을 때만 보인다
  const tInvs = await prisma.tuitionInvoice.findMany({ where: { tenantId: tenant.id, period: month }, select: { id: true, status: true, total: true, dueDate: true, _count: { select: { items: true } } } });
  const tPaid = await paidByInvoice(tenant.id, tInvs.map((i) => i.id));
  const tToday = kstToday();
  const tuition = tInvs.length
    ? {
        billed: tInvs.filter((i) => i.status !== 'waived').reduce((a, i) => a + i.total, 0),
        received: tInvs.reduce((a, i) => a + (tPaid.get(i.id) ?? 0), 0),
        overdue: tInvs.filter((i) => invoiceState({ status: i.status, total: i.total, dueDate: dateOnlyString(i.dueDate), itemCount: i._count.items }, tPaid.get(i.id) ?? 0, tToday) === 'overdue').length,
      }
    : null;
  const wonFmt = (n: number) => `${n.toLocaleString('ko-KR')}원`;

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: '100vh', background: '#F4F2EE', color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif" }}>
      <div data-print-hide><AdminSide slug={slug} tenantName={tenant.name} active="report" /></div>
      <main data-print-root style={{ flex: 1, padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ReportClient
          slug={slug}
          month={month}
          monthLabel={formatMonthLabel(month)}
          history={history}
          keywords={keywords}
          aiInflow={aiInflow}
          managerNote={report?.managerNote ?? null}
          messageSentCount={messageSentCount}
        />
        {tuition && (
          <section style={{ background: '#FFFFFF', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18, flex: 1 }}>수납 요약</h2>
              <Link href={`/${slug}/admin/tuition?period=${month}`} data-print-hide style={{ fontSize: 13, color: '#1E5645' }}>수납 보기 →</Link>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, fontSize: 15 }}>
              <span>청구 <b>{wonFmt(tuition.billed)}</b></span>
              <span>받은 금액 <b>{wonFmt(tuition.received)}</b></span>
              <span>미납 <b style={{ color: tuition.overdue ? '#B42318' : undefined }}>{tuition.overdue}건</b></span>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
