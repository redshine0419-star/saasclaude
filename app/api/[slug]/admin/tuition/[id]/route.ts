import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { tuitionAccess } from '@/lib/tuition/access';
import { replaceItems } from '@/lib/tuition/server';
import { createBillTasks } from '@/lib/tuition/notices';
import { logAccess } from '@/lib/security/access-log';

type Params = Promise<{ slug: string; id: string }>;

// PATCH /api/[slug]/admin/tuition/[id] — { items?, note?, waived? } 청구 금액 수정·면제 (원장만)
export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { slug, id } = await params;
  const a = await tuitionAccess(slug, { ownerOnly: true });
  if (a instanceof NextResponse) return a;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: '요청이 올바르지 않습니다.' }, { status: 400 });

  const inv = await prisma.tuitionInvoice.findFirst({ where: { id, tenantId: a.tenantId }, select: { id: true, period: true, tenant: { select: { tuitionBillingDay: true } } } });
  if (!inv) return NextResponse.json({ error: '청구서를 찾을 수 없습니다.' }, { status: 404 });

  if (Array.isArray(body.items)) {
    const r = await replaceItems(a.tenantId, id, body.items);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    await createBillTasks(a.tenantId, inv.period, inv.tenant.tuitionBillingDay); // 금액이 비어 있던 청구서도 안내가 생기게
  }
  const data: { note?: string | null; status?: string; waivedAt?: Date | null; waivedBy?: string | null } = {};
  if (typeof body.note === 'string') data.note = body.note.trim().slice(0, 300) || null;
  if (body.waived === true) Object.assign(data, { status: 'waived', waivedAt: new Date(), waivedBy: a.email });
  if (body.waived === false) Object.assign(data, { status: 'issued', waivedAt: null, waivedBy: null });
  if (Object.keys(data).length) await prisma.tuitionInvoice.updateMany({ where: { id, tenantId: a.tenantId }, data });

  await logAccess(a.tenantId, a.email, 'update_tuition', { type: 'tuition_invoice', id }, req);
  return NextResponse.json({ ok: true });
}

// DELETE — 잘못 만든 청구서 지우기 (원장만, 납부 기록이 없을 때만)
export async function DELETE(req: NextRequest, { params }: { params: Params }) {
  const { slug, id } = await params;
  const a = await tuitionAccess(slug, { ownerOnly: true });
  if (a instanceof NextResponse) return a;
  const inv = await prisma.tuitionInvoice.findFirst({ where: { id, tenantId: a.tenantId }, select: { id: true, _count: { select: { payments: true } } } });
  if (!inv) return NextResponse.json({ error: '청구서를 찾을 수 없습니다.' }, { status: 404 });
  if (inv._count.payments > 0) return NextResponse.json({ error: '납부 기록이 있는 청구서는 지울 수 없습니다. 면제로 바꿔 주세요.' }, { status: 400 });
  await prisma.tuitionInvoice.deleteMany({ where: { id, tenantId: a.tenantId } });
  await logAccess(a.tenantId, a.email, 'update_tuition', { type: 'tuition_invoice', id }, req);
  return NextResponse.json({ ok: true });
}
