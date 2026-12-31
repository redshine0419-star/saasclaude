import { NextRequest, NextResponse } from 'next/server';
import { tuitionAccess } from '@/lib/tuition/access';
import { generateMonth } from '@/lib/tuition/server';
import { createBillTasks } from '@/lib/tuition/notices';
import { prisma } from '@/lib/prisma';
import { isPeriod } from '@/lib/tuition/rules';
import { logAccess } from '@/lib/security/access-log';

type Params = Promise<{ slug: string }>;

// POST /api/[slug]/admin/tuition — { period: "2027-03" } 그 달 청구서 일괄 만들기 (원장만)
export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { slug } = await params;
  const a = await tuitionAccess(slug, { ownerOnly: true });
  if (a instanceof NextResponse) return a;
  const body = await req.json().catch(() => null);
  if (!isPeriod(body?.period)) return NextResponse.json({ error: '청구 월을 확인해 주세요.' }, { status: 400 });
  const r = await generateMonth(a.tenantId, body.period, a.email);
  const t = await prisma.tenant.findUnique({ where: { id: a.tenantId }, select: { tuitionBillingDay: true } });
  const notices = await createBillTasks(a.tenantId, body.period, t?.tuitionBillingDay ?? 1);
  await logAccess(a.tenantId, a.email, 'update_tuition', { type: 'tuition_month', id: body.period }, req);
  return NextResponse.json({ ok: true, ...r, notices });
}
