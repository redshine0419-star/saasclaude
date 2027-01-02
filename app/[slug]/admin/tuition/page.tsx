import { prisma } from '@/lib/prisma';
import { AdminSide } from '@/components/admin/AdminSide';
import { studentPageAuth } from '@/lib/students/page-auth';
import { kstToday, dateOnlyString } from '@/lib/format-date';
import { logAccess } from '@/lib/security/access-log';
import { invoiceState, isPeriod, periodOf } from '@/lib/tuition/rules';
import { paidByInvoice } from '@/lib/tuition/server';
import { TuitionListClient, type TuitionRow } from './TuitionListClient';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ period?: string; filter?: string }> };

/** 수납 — 학원이 직접 받은 교습비를 월별로 기록한다. 더클은 돈을 받지 않는다 */
export default async function TuitionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const { tenant, isOwner, email } = await studentPageAuth(slug);
  await logAccess(tenant.id, email, 'view_tuition', { type: 'tuition', id: null });

  const today = kstToday();
  const period = isPeriod(sp.period) ? sp.period : periodOf(today);
  const [y, m] = [Number(period.slice(0, 4)), Number(period.slice(5, 7))];

  const [invoices, activeCount, settings] = await Promise.all([
    prisma.tuitionInvoice.findMany({
      where: { tenantId: tenant.id, period },
      orderBy: [{ student: { grade: 'asc' } }, { student: { name: 'asc' } }],
      select: { id: true, status: true, total: true, dueDate: true, student: { select: { id: true, name: true, grade: true, status: true, class: { select: { name: true } } } }, _count: { select: { items: true } } },
    }),
    prisma.student.count({ where: { tenantId: tenant.id, status: 'active', enrolledAt: { lt: new Date(Date.UTC(y, m, 1)) } } }),
    prisma.tenant.findUnique({ where: { id: tenant.id }, select: { tuitionBillingDay: true, tuitionDueDays: true, tuitionGuide: true } }),
  ]);
  const paid = await paidByInvoice(tenant.id, invoices.map((i) => i.id));

  const rows: TuitionRow[] = invoices.map((i) => {
    const p = paid.get(i.id) ?? 0;
    const dueDate = dateOnlyString(i.dueDate);
    return {
      id: i.id,
      studentName: i.student.name,
      grade: i.student.grade,
      className: i.student.class?.name ?? null,
      left: i.student.status !== 'active',
      total: i.total,
      paid: p,
      dueDate,
      state: invoiceState({ status: i.status, total: i.total, dueDate, itemCount: i._count.items }, p, today),
    };
  });
  const missing = Math.max(0, activeCount - rows.filter((r) => !r.left).length);

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: '100vh', background: '#F4F2EE', color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif" }}>
      <AdminSide slug={slug} tenantName={tenant.name} active="tuition" />
      <main style={{ flex: 1, minWidth: 0, padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 900 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>수납</h1>
          <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4 }}>
            학부모님이 학원에 직접 낸 교습비를 기록합니다. 더클은 돈을 받거나 결제하지 않습니다. 청구 금액은 등록한 교습비를 넘을 수 없습니다(학원법 제15조).
          </div>
        </div>
        <TuitionListClient
          key={period}
          slug={slug}
          period={period}
          initialFilter={sp.filter}
          today={today}
          rows={rows}
          missing={missing}
          isOwner={isOwner}
          hasGuide={!!settings?.tuitionGuide?.trim()}
          billingDay={settings?.tuitionBillingDay ?? 1}
          dueDays={settings?.tuitionDueDays ?? 7}
        />
      </main>
    </div>
  );
}
