import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

type Sub = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
const okEndpoint = (e: unknown): e is string => typeof e === 'string' && e.length <= 1000 && /^https:\/\/[a-z0-9.-]+\//i.test(e);

/**
 * POST /api/push/renew { oldEndpoint, subscription } — 브라우저가 알림 구독을 새로 바꿨을 때(서비스 워커 pushsubscriptionchange)
 * 학원·운영 알림 기기 목록의 예전 주소를 새 주소로 옮긴다. 그대로 두면 다음 알림이 410으로 실패해 기기가 목록에서 지워진다.
 * 로그인 없이 부른다: 예전 구독 주소는 그 브라우저만 아는 값이라, 이를 아는 것으로 같은 기기임을 확인한다.
 * 새로 기기를 추가하지는 않고, 이미 있던 줄만 바꾼다.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { oldEndpoint?: unknown; subscription?: Sub } | null;
  const oldEndpoint = body?.oldEndpoint;
  const s = body?.subscription;
  const endpoint = s?.endpoint;
  const p256dh = typeof s?.keys?.p256dh === 'string' ? s.keys.p256dh : '';
  const auth = typeof s?.keys?.auth === 'string' ? s.keys.auth : '';
  if (!okEndpoint(oldEndpoint) || !okEndpoint(endpoint) || !p256dh || !auth || p256dh.length > 200 || auth.length > 100) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  if (oldEndpoint === endpoint) {
    await prisma.pushDevice.updateMany({ where: { endpoint }, data: { p256dh, auth } });
    await prisma.operatorPushDevice.updateMany({ where: { endpoint }, data: { p256dh, auth } });
    return NextResponse.json({ ok: true });
  }

  let moved = 0;
  const rows = await prisma.pushDevice.findMany({ where: { endpoint: oldEndpoint } });
  for (const r of rows) {
    const dup = await prisma.pushDevice.findUnique({ where: { tenantId_endpoint: { tenantId: r.tenantId, endpoint } } });
    if (dup) await prisma.pushDevice.delete({ where: { id: r.id } });
    else await prisma.pushDevice.update({ where: { id: r.id }, data: { endpoint, p256dh, auth } });
    moved++;
  }
  const op = await prisma.operatorPushDevice.findUnique({ where: { endpoint: oldEndpoint } });
  if (op) {
    const dup = await prisma.operatorPushDevice.findUnique({ where: { endpoint } });
    if (dup) await prisma.operatorPushDevice.delete({ where: { id: op.id } });
    else await prisma.operatorPushDevice.update({ where: { id: op.id }, data: { endpoint, p256dh, auth } });
    moved++;
  }
  return NextResponse.json({ ok: true, moved });
}
