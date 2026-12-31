import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { AdminSide } from '@/components/admin/AdminSide';
import { studentPageAuth } from '@/lib/students/page-auth';
import { kstToday, dateOnlyString } from '@/lib/format-date';
import { logAccess } from '@/lib/security/access-log';
import { invoiceState, periodLabel, type ItemKind, type PayMethod } from '@/lib/tuition/rules';
import { loadRefs } from '@/lib/tuition/server';
import { InvoiceClient } from './InvoiceClient';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string; id: string }> };

export default async function InvoicePage({ params }: Props) {
  const { slug, id } = await params;
  const { tenant, isOwner, email } = await studentPageAuth(slug);
  const inv = await prisma.tuitionInvoice.findFirst({
    where: { id, tenantId: tenant.id },
    include: {
      student: { select: { id: true, name: true, grade: true, class: { select: { name: true } } } },
      items: { where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' } },
      payments: { where: { tenantId: tenant.id }, orderBy: [{ paidAt: 'asc' }, { createdAt: 'asc' }] },
    },
  });
  if (!inv) notFound();
  await logAccess(tenant.id, email, 'view_tuition', { type: 'tuition_invoice', id });
  const refs = await loadRefs(tenant.id);
  const today = kstToday();
  const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
  const dueDate = dateOnlyString(inv.dueDate);
  const state = invoiceState({ status: inv.status, total: inv.total, dueDate, itemCount: inv.items.length }, paid, today);

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: '100vh', background: '#F4F2EE', color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif" }}>
      <AdminSide slug={slug} tenantName={tenant.name} active="tuition" />
      <main style={{ flex: 1, minWidth: 0, padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760 }}>
        <Link href={`/${slug}/admin/tuition?period=${inv.period}`} style={{ fontSize: 14, color: '#1E5645', textDecoration: 'none' }}>← {periodLabel(inv.period)} 수납</Link>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>
            {inv.student.name} <span style={{ fontSize: 16, fontWeight: 500, color: '#5A6270' }}>{periodLabel(inv.period)} 교습비</span>
          </h1>
          <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4 }}>
            {[inv.student.grade, inv.student.class?.name ?? '반 없음'].filter(Boolean).join(' · ')} · 납부 기한 {dueDate} ·{' '}
            <Link href={`/${slug}/admin/students/${inv.student.id}`} style={{ color: '#1E5645' }}>학생부 보기</Link>
          </div>
        </div>
        <InvoiceClient
          slug={slug}
          invoiceId={inv.id}
          today={today}
          isOwner={isOwner}
          state={state}
          waived={inv.status === 'waived'}
          total={inv.total}
          paid={paid}
          note={inv.note ?? ''}
          items={inv.items.map((i) => ({ kind: i.kind as ItemKind, feeId: i.feeId, extraCostId: i.extraCostId, label: i.label, amount: i.amount }))}
          payments={inv.payments.map((p) => ({ id: p.id, amount: p.amount, method: p.method as PayMethod, paidAt: dateOnlyString(p.paidAt), cashReceipt: p.cashReceipt, memo: p.memo, recordedBy: p.recordedBy }))}
          fees={refs.fees.map((f) => ({ id: f.id, label: f.label, amount: f.amount }))}
          extras={refs.extras}
        />
      </main>
    </div>
  );
}
