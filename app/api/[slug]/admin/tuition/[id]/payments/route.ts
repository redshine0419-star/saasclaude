import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { tuitionAccess } from '@/lib/tuition/access';
import { parsePayment } from '@/lib/tuition/server';
import { logAccess } from '@/lib/security/access-log';

type Params = Promise<{ slug: string; id: string }>;

// POST /api/[slug]/admin/tuition/[id]/payments — 납부(또는 환불) 기록 추가 (원장·직원)
export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { slug, id } = await params;
  const a = await tuitionAccess(slug);
  if (a instanceof NextResponse) return a;
  const inv = await prisma.tuitionInvoice.findFirst({ where: { id, tenantId: a.tenantId }, select: { id: true } });
  if (!inv) return NextResponse.json({ error: '청구서를 찾을 수 없습니다.' }, { status: 404 });
  const p = parsePayment((await req.json().catch(() => null)) ?? {});
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  if (p.data.method === 'refund' && !a.isOwner) return NextResponse.json({ error: '환불 기록은 원장만 할 수 있습니다.' }, { status: 403 });
  const row = await prisma.tuitionPayment.create({ data: { tenantId: a.tenantId, invoiceId: id, ...p.data, recordedBy: a.name ?? a.email } });
  await logAccess(a.tenantId, a.email, 'update_tuition', { type: 'tuition_payment', id: row.id }, req);
  return NextResponse.json({ ok: true, id: row.id });
}
