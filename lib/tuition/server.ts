import { prisma } from '@/lib/prisma';
import { defaultItems, dueAfterEnroll, dueDateFor, validateItems, type ItemInput, type FeeRef, type ExtraRef } from './rules';
export { parsePayment } from './rules';

/**
 * 수납 관리 DB 처리 — 모든 쿼리에 tenantId 조건 (CLAUDE.md 원칙 1).
 * 학부모 연락처는 여기서 다루지 않는다.
 */

export async function loadRefs(tenantId: string): Promise<{ fees: FeeRef[]; extras: ExtraRef[] }> {
  const [fees, extras] = await Promise.all([
    prisma.fee.findMany({ where: { tenantId }, select: { id: true, label: true, amount: true, classId: true } }),
    prisma.extraCost.findMany({ where: { tenantId }, select: { id: true, label: true, amount: true } }),
  ]);
  return { fees, extras };
}

/** 한 달 청구서 일괄 만들기 — 그 달 말일까지 입학한 재원생 중 청구서가 없는 학생만. 여러 번 눌러도 안전 */
export async function generateMonth(tenantId: string, period: string, by: string) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { tuitionBillingDay: true, tuitionDueDays: true } });
  if (!tenant) return { created: 0, needReview: 0 };
  const [y, m] = [Number(period.slice(0, 4)), Number(period.slice(5, 7))];
  const monthEnd = new Date(Date.UTC(y, m, 1)); // 다음 달 1일 (UTC) — 한국 시간 차이는 하루 안쪽이라 무시
  const [students, existing, refs] = await Promise.all([
    prisma.student.findMany({ where: { tenantId, status: 'active', enrolledAt: { lt: monthEnd } }, select: { id: true, classId: true, enrolledAt: true } }),
    prisma.tuitionInvoice.findMany({ where: { tenantId, period }, select: { studentId: true } }),
    loadRefs(tenantId),
  ]);
  const have = new Set(existing.map((e) => e.studentId));
  const baseDue = dueDateFor(period, tenant.tuitionBillingDay, tenant.tuitionDueDays);
  let created = 0;
  let needReview = 0;
  for (const s of students) {
    if (have.has(s.id)) continue;
    const items = defaultItems(s.classId, refs.fees);
    const total = items.reduce((a, i) => a + i.amount, 0);
    const dueDate = new Date(`${dueAfterEnroll(baseDue, s.enrolledAt.toISOString().slice(0, 10), tenant.tuitionDueDays)}T00:00:00.000Z`);
    try {
      await prisma.tuitionInvoice.create({
        data: {
          tenantId, studentId: s.id, period, dueDate, total, createdBy: by,
          items: { create: items.map((i, idx) => ({ tenantId, kind: i.kind, feeId: i.feeId ?? null, extraCostId: i.extraCostId ?? null, label: i.label, amount: i.amount, sortOrder: idx })) },
        },
      });
      created++;
      if (items.length === 0) needReview++;
    } catch (e) {
      if ((e as { code?: string }).code !== 'P2002') throw e; // 동시에 눌러 이미 생긴 경우
    }
  }
  return { created, needReview };
}

/** 청구 항목 바꾸기 (원장만 — 권한은 API에서 확인) */
export async function replaceItems(tenantId: string, invoiceId: string, items: ItemInput[]) {
  const inv = await prisma.tuitionInvoice.findFirst({ where: { id: invoiceId, tenantId }, select: { id: true } });
  if (!inv) return { ok: false as const, error: '청구서를 찾을 수 없습니다.', status: 404 };
  const refs = await loadRefs(tenantId);
  const v = validateItems(items, refs.fees, refs.extras);
  if (!v.ok) return { ok: false as const, error: v.error, status: 400 };
  await prisma.$transaction([
    prisma.tuitionInvoiceItem.deleteMany({ where: { tenantId, invoiceId } }),
    prisma.tuitionInvoiceItem.createMany({ data: v.items.map((i, idx) => ({ tenantId, invoiceId, kind: i.kind, feeId: i.feeId ?? null, extraCostId: i.extraCostId ?? null, label: i.label, amount: i.amount, sortOrder: idx })) }),
    prisma.tuitionInvoice.update({ where: { id: invoiceId }, data: { total: v.total } }),
  ]);
  return { ok: true as const, total: v.total };
}

/** 납부 합계 (청구서별) */
export async function paidByInvoice(tenantId: string, invoiceIds: string[]): Promise<Map<string, number>> {
  if (invoiceIds.length === 0) return new Map();
  const rows = await prisma.tuitionPayment.groupBy({ by: ['invoiceId'], where: { tenantId, invoiceId: { in: invoiceIds } }, _sum: { amount: true } });
  return new Map(rows.map((r) => [r.invoiceId, r._sum.amount ?? 0]));
}
