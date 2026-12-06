import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { guardAdmin } from '@/lib/level-test/guard';
import { parseQuestionInput } from '@/lib/level-test/question-input';
import { BULK_MAX } from '@/lib/level-test/bulk-import';

type Params = Promise<{ slug: string }>;

/**
 * POST /api/[slug]/admin/questions/bulk { questions: [...] } — 문제은행 일괄 등록 (글 붙여넣기·엑셀).
 * 화면에서 미리 본 문항을 한 번에 저장한다. 하나라도 올바르지 않으면 아무것도 저장하지 않는다.
 */
export async function POST(req: NextRequest, { params }: { params: Params }) {
  const g = await guardAdmin((await params).slug);
  if ('error' in g) return g.error;

  const body = (await req.json().catch(() => null)) as { questions?: unknown } | null;
  const list = Array.isArray(body?.questions) ? body.questions : [];
  if (list.length === 0) return NextResponse.json({ error: '등록할 문항이 없습니다.' }, { status: 400 });
  if (list.length > BULK_MAX) return NextResponse.json({ error: `한 번에 ${BULK_MAX}문항까지 등록할 수 있습니다.` }, { status: 400 });

  const values = [];
  for (let i = 0; i < list.length; i++) {
    const r = parseQuestionInput(list[i]);
    if (!r.ok) return NextResponse.json({ error: `${i + 1}번째 문항: ${r.error}` }, { status: 400 });
    values.push(r.value);
  }

  const created = await prisma.$transaction(
    values.map((v) => prisma.question.create({ data: { ...v, choices: (v.choices ?? undefined) as Prisma.InputJsonValue | undefined, tenantId: g.tenant.id } })),
  );
  return NextResponse.json({ ok: true, questions: created });
}
