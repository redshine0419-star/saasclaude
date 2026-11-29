import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { isPlatformAdmin } from '@/lib/platform-admin';
import { grantPartner } from '@/lib/events/apply';

type Params = Promise<{ id: string }>;

// POST /api/platform/academies/[id]/partner — 첫 파트너 학원으로 선정 (오픈일부터 12개월 무료) { note }
export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!(await isPlatformAdmin(email))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { note?: unknown } | null;
  const r = await grantPartner(id, email, typeof body?.note === 'string' ? body.note : '');
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 409 });
  return NextResponse.json({ ok: true, target: r.target, until: r.until.toISOString() });
}
