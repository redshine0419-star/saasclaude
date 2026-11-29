import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { isPlatformAdmin } from '@/lib/platform-admin';
import { notifyOwner } from '@/lib/notify/owner';
import { FEEDBACK_STATUSES, isFeedbackStatus } from '@/lib/feedback';

type Params = Promise<{ id: string }>;

// PATCH /api/platform/feedback/[id] — 운영자가 상태·답변을 바꾸면 그 학원 알림함으로 알린다 { status, note, notify }
export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!(await isPlatformAdmin(email))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { status?: unknown; note?: unknown; notify?: unknown } | null;
  if (!isFeedbackStatus(body?.status)) return NextResponse.json({ error: '상태를 골라 주세요.' }, { status: 400 });
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 1000) : '';

  const fb = await prisma.feedback.findUnique({ where: { id }, include: { tenant: { select: { id: true, slug: true } } } });
  if (!fb) return NextResponse.json({ error: '의견을 찾을 수 없습니다.' }, { status: 404 });
  const changed = fb.status !== body.status || (note && note !== fb.operatorNote);
  await prisma.feedback.update({
    where: { id },
    data: { status: body.status, operatorNote: note || null, ...(fb.status !== body.status && { statusChangedAt: new Date() }) },
  });

  if (changed && body?.notify !== false && body.status !== 'new') {
    await notifyOwner(fb.tenant.id, {
      kind: 'feedback',
      title: `보내 주신 의견: ${FEEDBACK_STATUSES[body.status]}`,
      body: `"${fb.content.slice(0, 60)}${fb.content.length > 60 ? '…' : ''}"${note ? `\n더클: ${note}` : ''}`,
      url: `/${fb.tenant.slug}/admin/feedback`,
      tag: 'feedback',
    }).catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
