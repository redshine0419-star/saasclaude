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

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });

  const newCapacity = body.capacity != null ? Number(body.capacity) : existing.capacity;
  const newSeatsLeft = body.seatsLeft != null ? Number(body.seatsLeft) : existing.seatsLeft;
  if (newCapacity !== null && newSeatsLeft !== null && newSeatsLeft > newCapacity) {
    return NextResponse.json({ error: '잔여석은 정원을 초과할 수 없습니다.' }, { status: 400 });
  }

  const cls = await prisma.classItem.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      gradeBand: body.gradeBand ?? existing.gradeBand,
      days: Array.isArray(body.days) ? body.days : existing.days,
      startTime: body.startTime ?? existing.startTime,
      endTime: body.endTime ?? existing.endTime,
      capacity: newCapacity,
      seatsLeft: newSeatsLeft,
      textbook: body.textbook ?? existing.textbook,
      description: body.description ?? existing.description,
      // 사진: 우리가 올린 주소(https 또는 /)만 받는다. 빈 값이면 사진을 뺀다
      photo: body.photo === undefined ? existing.photo
        : typeof body.photo === 'string' && /^(https:\/\/|\/)[^\s"'<>]{1,1000}$/.test(body.photo) ? body.photo : null,
    },
  });

  return NextResponse.json({ class: cls });
}

/**
 * DELETE — 반 지우기 (원장·직원). 그 반의 학생은 '반 없음'으로, 그 반에 묶인 교습비 항목은 반 연결만 풀린다(교습비 자체는 남는다).
 * 다른 반·수업 내용에는 영향이 없다.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { slug, id } = await params;

  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' } });
  if (!tenant) return NextResponse.json({ error: '학원을 찾을 수 없습니다.' }, { status: 404 });

  const membership = await getAdminMembership(tenant.id, session.user.email);
  if (!membership) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const existing = await prisma.classItem.findFirst({ where: { id, tenantId: tenant.id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: '반을 찾을 수 없습니다.' }, { status: 404 });

  await prisma.$transaction([
    prisma.student.updateMany({ where: { tenantId: tenant.id, classId: id }, data: { classId: null } }),
    prisma.fee.updateMany({ where: { tenantId: tenant.id, classId: id }, data: { classId: null } }),
    prisma.classItem.delete({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
}
