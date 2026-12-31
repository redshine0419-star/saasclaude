import { prisma } from '@/lib/prisma';
import { paidByInvoice } from './server';

/**
 * 교습비 안내·미납 안내를 '보낼 문자' 할 일로 만든다 — 자동 발송하지 않는다(원장이 휴대폰 문자로 보낸다).
 * 같은 청구서·종류로는 한 번만 만든다(refKey = 청구서 id). 할 일은 낮 10시(KST)부터 보이게 한다.
 */
const KST10 = 1; // 10:00 KST = 01:00 UTC
const DAY = 24 * 3600 * 1000;
export const OVERDUE_AFTER_DAYS = 3;

function at10(dateStr: string, plusDays = 0): Date {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return new Date(d.getTime() + plusDays * DAY + KST10 * 3600 * 1000);
}

async function exists(tenantId: string, kind: string, invoiceId: string) {
  return !!(await prisma.smsTask.findFirst({ where: { tenantId, kind, refKey: invoiceId }, select: { id: true } }));
}

/** 청구서 만들 때: 금액이 정해진 청구서마다 '교습비 안내' */
export async function createBillTasks(tenantId: string, period: string, billingDay: number, now = new Date()) {
  const invoices = await prisma.tuitionInvoice.findMany({
    where: { tenantId, period, status: 'issued', total: { gt: 0 } },
    select: { id: true, studentId: true },
  });
  const billAt = at10(`${period}-${String(Math.min(28, Math.max(1, billingDay))).padStart(2, '0')}`);
  const dueAt = billAt > now ? billAt : now;
  let n = 0;
  for (const i of invoices) {
    if (await exists(tenantId, 'tuition_bill', i.id)) continue;
    await prisma.smsTask.create({ data: { tenantId, studentId: i.studentId, kind: 'tuition_bill', refKey: i.id, dueAt } });
    n++;
  }
  return n;
}

/** 기한 지나고 3일 뒤: 아직 다 내지 않은 청구서마다 '미납 안내' (최근 3개월 청구서만) */
export async function createOverdueTasks(tenantId: string, now = new Date()) {
  const cutoff = new Date(now.getTime() - OVERDUE_AFTER_DAYS * DAY);
  const invoices = await prisma.tuitionInvoice.findMany({
    where: { tenantId, status: 'issued', total: { gt: 0 }, dueDate: { lte: cutoff, gte: new Date(now.getTime() - 92 * DAY) }, student: { status: 'active' } },
    select: { id: true, studentId: true, total: true, dueDate: true },
    take: 500,
  });
  const paid = await paidByInvoice(tenantId, invoices.map((i) => i.id));
  let n = 0;
  for (const i of invoices) {
    if ((paid.get(i.id) ?? 0) >= i.total) continue;
    if (await exists(tenantId, 'tuition_overdue', i.id)) continue;
    const due = at10(i.dueDate.toISOString().slice(0, 10), OVERDUE_AFTER_DAYS);
    await prisma.smsTask.create({ data: { tenantId, studentId: i.studentId, kind: 'tuition_overdue', refKey: i.id, dueAt: due > now ? due : now } });
    n++;
  }
  return n;
}

/** 다 냈거나 면제·삭제된 청구서의 남은 할 일은 건너뛴다 ('보낼 문자' 화면을 열 때) */
export async function skipSettledTuitionTasks(tenantId: string, now = new Date()) {
  const tasks = await prisma.smsTask.findMany({ where: { tenantId, status: 'todo', kind: { in: ['tuition_bill', 'tuition_overdue'] } }, select: { id: true, kind: true, refKey: true } });
  if (!tasks.length) return;
  const ids = [...new Set(tasks.map((t) => t.refKey))];
  const invs = await prisma.tuitionInvoice.findMany({ where: { tenantId, id: { in: ids } }, select: { id: true, status: true, total: true } });
  const paid = await paidByInvoice(tenantId, invs.map((i) => i.id));
  const byId = new Map(invs.map((i) => [i.id, i]));
  const overdueFor = new Set((await prisma.smsTask.findMany({ where: { tenantId, kind: 'tuition_overdue', refKey: { in: ids } }, select: { refKey: true } })).map((t) => t.refKey));
  const skip = tasks.filter((t) => {
    if (t.kind === 'tuition_bill' && overdueFor.has(t.refKey)) return true; // 미납 안내가 생겼으면 처음 안내는 건너뜀
    const inv = byId.get(t.refKey);
    if (!inv || inv.status === 'waived') return true;
    const p = paid.get(inv.id) ?? 0;
    return t.kind === 'tuition_overdue' ? p >= inv.total : p > 0; // 안내 전에 이미 일부라도 냈으면 안내는 건너뜀
  }).map((t) => t.id);
  if (skip.length) await prisma.smsTask.updateMany({ where: { tenantId, id: { in: skip } }, data: { status: 'skipped', doneAt: now, doneBy: 'system' } });
}
