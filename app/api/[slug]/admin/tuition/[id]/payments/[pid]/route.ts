import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { tuitionAccess } from '@/lib/tuition/access';
import { logAccess } from '@/lib/security/access-log';

type Params = Promise<{ slug: string; id: string; pid: string }>;

// DELETE — 잘못 적은 납부 기록 지우기 (원장만)
export async function DELETE(req: NextRequest, { params }: { params: Params }) {
  const { slug, id, pid } = await params;
  const a = await tuitionAccess(slug, { ownerOnly: true });
  if (a instanceof NextResponse) return a;
  const r = await prisma.tuitionPayment.deleteMany({ where: { id: pid, invoiceId: id, tenantId: a.tenantId } });
  if (r.count === 0) return NextResponse.json({ error: '기록을 찾을 수 없습니다.' }, { status: 404 });
  await logAccess(a.tenantId, a.email, 'update_tuition', { type: 'tuition_payment', id: pid }, req);
  return NextResponse.json({ ok: true });
}
