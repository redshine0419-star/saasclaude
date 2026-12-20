import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';
import { checkSeoTitle } from '@/lib/seo/academy-title';
import { parseExtraCosts } from '@/lib/extra-costs';

type Params = Promise<{ slug: string }>;

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { slug } = await params;

  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' } });
  if (!tenant) return NextResponse.json({ error: '학원을 찾을 수 없습니다.' }, { status: 404 });

  const membership = await getAdminMembership(tenant.id, session.user.email!);
  if (!membership) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (membership.role !== 'owner') return NextResponse.json({ error: '원장만 학원 정보를 수정할 수 있습니다.' }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });

  const updates: Array<Promise<unknown>> = [];

  // 검색 결과 제목: 학원 이름 포함·40자·과장 표현 금지를 서버에서 검사한다 (비우면 자동)
  let seoTitle: string | null | undefined;
  if (body.info && 'seoTitle' in body.info) {
    const c = checkSeoTitle(body.info.seoTitle, (typeof body.info.name === 'string' && body.info.name.trim()) || tenant.name);
    if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
    seoTitle = c.value;
  }

  if (body.info) {
    updates.push(
      prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          name: body.info.name ?? tenant.name,
          regNo: body.info.regNo ?? undefined,
          phone: body.info.phone ?? undefined,
          hours: body.info.hours ?? undefined,
          address: body.info.address ?? undefined,
          subjects: body.info.subjects ?? undefined,
          targetGrades: body.info.targetGrades ?? undefined,
          kakaoChannelUrl: body.info.kakaoChannelUrl ?? undefined,
          naverPlaceUrl: body.info.naverPlaceUrl ?? undefined,
          naverMapEmbedUrl: body.info.naverMapEmbedUrl ?? undefined,
          locationHeadline: body.info.locationHeadline ?? undefined,
          transitInfo: body.info.transitInfo ?? undefined,
          parkingInfo: body.info.parkingInfo ?? undefined,
          naverSiteVerification: body.info.naverSiteVerification ?? undefined,
          ...(seoTitle !== undefined && { seoTitle }),
        },
      }),
    );
  }

  if (body.director) {
    updates.push(
      prisma.directorProfile.upsert({
        where: { tenantId: tenant.id },
        update: {
          photo: body.director.photo ?? null,
          headline: body.director.headline ?? null,
          career: body.director.career ?? null,
          philosophy: body.director.philosophy ?? null,
          education: body.director.education ?? null,
        },
        create: {
          tenantId: tenant.id,
          photo: body.director.photo ?? null,
          headline: body.director.headline ?? null,
          career: body.director.career ?? null,
          philosophy: body.director.philosophy ?? null,
          education: body.director.education ?? null,
        },
      }),
    );
  }

  let feeChanging = false;

  if (Array.isArray(body.fees)) {
    // 변경 전 스냅샷 저장 (변경 이력, SPEC line 162)
    const prevFees = await prisma.fee.findMany({ where: { tenantId: tenant.id } });
    const prevExtras = await prisma.extraCost.findMany({ where: { tenantId: tenant.id } });
    feeChanging = true;

    updates.push(
      prisma.feeChangeLog.create({
        data: {
          tenantId: tenant.id,
          actorEmail: session.user.email,
          snapshot: { fees: prevFees, extraCosts: prevExtras },
        },
      }),
    );

    // 화면에서 지운 교습비 행은 DB에서도 지운다 (예전엔 남아 있었다)
    const keepIds = (body.fees as { id?: string }[]).map((f) => f.id).filter((id): id is string => !!id && !id.startsWith('new-'));
    updates.push(prisma.fee.deleteMany({ where: { tenantId: tenant.id, id: { notIn: keepIds } } }));

    for (const fee of body.fees as { id: string; label?: string; amount: number }[]) {
      if (!fee.id || typeof fee.amount !== 'number') continue;
      if (fee.id.startsWith('new-')) {
        updates.push(
          prisma.fee.create({
            data: { tenantId: tenant.id, label: fee.label ?? '과정', amount: fee.amount },
          }),
        );
      } else {
        updates.push(
          prisma.fee.updateMany({
            where: { id: fee.id, tenantId: tenant.id },
            data: { amount: fee.amount, label: fee.label },
          }),
        );
      }
    }
  }

  // 기타경비(교재비 등) — 목록 전체를 받아 맞춘다: 없는 행 삭제, 새 행 추가, 있는 행 수정
  if (body.extraCosts !== undefined) {
    const ec = parseExtraCosts(body.extraCosts);
    if (!ec.ok) return NextResponse.json({ error: ec.error }, { status: 400 });
    const prev = await prisma.extraCost.findMany({ where: { tenantId: tenant.id }, select: { id: true } });
    const keep = new Set(ec.value.map((x) => x.id).filter(Boolean));
    updates.push(prisma.extraCost.deleteMany({ where: { tenantId: tenant.id, id: { in: prev.map((p) => p.id).filter((id) => !keep.has(id)) } } }));
    for (const x of ec.value) {
      const data = { label: x.label, amount: x.amount, note: x.note };
      if (x.id && prev.some((p) => p.id === x.id)) updates.push(prisma.extraCost.updateMany({ where: { id: x.id, tenantId: tenant.id }, data }));
      else updates.push(prisma.extraCost.create({ data: { ...data, tenantId: tenant.id } }));
    }
  }

  if (body.naverPlaceMirror !== undefined) {
    updates.push(
      prisma.tenant.update({
        where: { id: tenant.id },
        data: { naverPlaceMirror: body.naverPlaceMirror },
      }),
    );
  }

  if (body.refundPolicyText !== undefined) {
    const text = String(body.refundPolicyText ?? '').trim();
    if (text) {
      updates.push(
        prisma.refundPolicyText.upsert({
          where: { tenantId: tenant.id },
          update: { body: text },
          create: { tenantId: tenant.id, body: text },
        }),
      );
    } else {
      updates.push(
        prisma.refundPolicyText.deleteMany({ where: { tenantId: tenant.id } }),
      );
    }
  }

  await Promise.all(updates);

  return NextResponse.json({ ok: true, feeChangeLogged: feeChanging });
}
