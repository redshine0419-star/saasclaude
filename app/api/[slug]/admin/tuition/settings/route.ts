import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { tuitionAccess } from '@/lib/tuition/access';
import { parseTuitionSettings } from '@/lib/tuition/rules';

type Params = Promise<{ slug: string }>;

// PUT /api/[slug]/admin/tuition/settings — 청구일·납부 기한·납부 안내 문구 (원장만)
export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const { slug } = await params;
  const a = await tuitionAccess(slug, { ownerOnly: true });
  if (a instanceof NextResponse) return a;
  const p = parseTuitionSettings((await req.json().catch(() => null)) ?? {});
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  await prisma.tenant.update({ where: { id: a.tenantId }, data: p.data });
  return NextResponse.json({ ok: true });
}
