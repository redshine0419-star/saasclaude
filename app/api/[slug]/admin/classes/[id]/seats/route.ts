import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';

type Params = Promise<{ slug: string; id: string }>;

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { slug, id } = await params;

  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' } });
  if (!tenant) return NextResponse.json({ error: '학원을 찾을 수 없습니다.' }, { status: 404 });

  const membership = await getAdminMembership(tenant.id, session.user.email!);
  if (!membership) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const existing = await prisma.classItem.findFirst({ where: { id, tenantId: tenant.id } });
  if (!existing) return NextResponse.json({ error: '반을 찾을 수 없습니다.' }, { status: 404 });

  // { value } = 잔여석을 그 숫자로 (칸에 직접 입력), { delta: ±1 } = 한 칸씩 (±버튼)
  const body = await req.json().catch(() => null);
  let next: number;
  if (body && body.value !== undefined) {
    const v = Number(body.value);
    if (!Number.isInteger(v) || v < 0 || v > 999) return NextResponse.json({ error: '잔여석은 0~999 사이 숫자로 넣어 주세요.' }, { status: 400 });
    next = v;
  } else {
    const delta = Number(body?.delta ?? 0);
    if (![-1, 1].includes(delta)) return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });
    next = Math.max(0, (existing.seatsLeft ?? 0) + delta);
  }
  if (existing.capacity !== null && next > existing.capacity) {
    return NextResponse.json({ error: `잔여석은 정원(${existing.capacity}명)보다 많을 수 없습니다.` }, { status: 400 });
  }

  const cls = await prisma.classItem.update({
    where: { id },
    data: { seatsLeft: next },
  });

  return NextResponse.json({ seatsLeft: cls.seatsLeft });
}
