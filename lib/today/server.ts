import { prisma } from '@/lib/prisma';
import { kstToday } from '@/lib/format-date';
import { tidySmsTasks } from '@/lib/sms/tidy';
import { registrationCutoff } from '@/lib/students/registration';
import { paidByInvoice } from '@/lib/tuition/server';
import { periodOf } from '@/lib/tuition/rules';
import type { TodayCounts } from './items';

const DAY = 86_400_000;

/**
 * '오늘 할 일' 건수 — 학원 하나 기준(tenantId), 목록 전체를 불러오지 않고 건수와 가장 오래된 시각만 센다.
 * '보낼 문자'는 그 화면과 같은 정리(tidySmsTasks)를 먼저 해서 숫자가 어긋나지 않게 한다
 */
export async function loadTodayCounts(tenantId: string, now = new Date()): Promise<TodayCounts> {
  await tidySmsTasks(tenantId, now).catch(() => undefined);

  const today = kstToday(now);
  const dayStart = new Date(`${today}T00:00:00+09:00`);
  const dayEnd = new Date(dayStart.getTime() + DAY);
  const todayDate = new Date(`${today}T00:00:00Z`); // DB date 칼럼 비교용 (UTC 자정)

  const [newLeads, newOldest, testsToday, sms, smsOldest, grading, gradingOldest, regs, regOldest, noConsent, tenant, anyInvoice, overdueInvs] = await Promise.all([
    prisma.lead.count({ where: { tenantId, status: 'new', createdAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
    prisma.lead.findFirst({ where: { tenantId, status: 'new', createdAt: { gte: new Date(now.getTime() - 7 * DAY) } }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
    prisma.lead.count({ where: { tenantId, status: 'test_booked', testAt: { gte: dayStart, lt: dayEnd } } }),
    prisma.smsTask.count({ where: { tenantId, status: 'todo', dueAt: { lte: now } } }),
    prisma.smsTask.findFirst({ where: { tenantId, status: 'todo', dueAt: { lte: now } }, orderBy: { dueAt: 'asc' }, select: { dueAt: true } }),
    prisma.testAttempt.count({ where: { tenantId, status: 'submitted', needsGrading: true } }),
    prisma.testAttempt.findFirst({ where: { tenantId, status: 'submitted', needsGrading: true }, orderBy: { submittedAt: 'asc' }, select: { submittedAt: true } }),
    prisma.studentRegistration.count({ where: { tenantId, createdAt: { gte: registrationCutoff(now) } } }),
    prisma.studentRegistration.findFirst({ where: { tenantId, createdAt: { gte: registrationCutoff(now) } }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
    prisma.student.count({ where: { tenantId, status: 'active', consentAt: null } }),
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { tuitionBillingDay: true } }),
    prisma.tuitionInvoice.findFirst({ where: { tenantId }, select: { id: true } }),
    // 미납: 기한이 지났고 다 내지 않은 청구서 (최근 92일, 재원생만 — 미납 안내 문자와 같은 범위)
    prisma.tuitionInvoice.findMany({
      where: { tenantId, status: 'issued', total: { gt: 0 }, dueDate: { lt: todayDate, gte: new Date(now.getTime() - 92 * DAY) }, student: { status: 'active' } },
      orderBy: { dueDate: 'asc' },
      select: { id: true, total: true, period: true },
      take: 500,
    }),
  ]);

  const paid = await paidByInvoice(tenantId, overdueInvs.map((i) => i.id));
  const unpaid = overdueInvs.filter((i) => (paid.get(i.id) ?? 0) < i.total);
  const overdue = {
    n: unpaid.length,
    amount: unpaid.reduce((s, i) => s + i.total - (paid.get(i.id) ?? 0), 0),
    period: unpaid[0]?.period ?? null,
  };

  // 청구서 만들기: 수납을 한 번이라도 쓴 학원에서, 이번 달 청구일이 지났는데 청구서가 없는 재원생
  let billMissing: TodayCounts['billMissing'] = null;
  const period = periodOf(today);
  if (anyInvoice && tenant && Number(today.slice(8, 10)) >= tenant.tuitionBillingDay) {
    const [y, m] = [Number(period.slice(0, 4)), Number(period.slice(5, 7))];
    const n = await prisma.student.count({
      where: { tenantId, status: 'active', enrolledAt: { lt: new Date(Date.UTC(y, m, 1)) }, tuitionInvoices: { none: { period } } },
    });
    billMissing = { period, n };
  }

  return {
    newLeads: { n: newLeads, oldest: newOldest?.createdAt ?? null },
    testsToday,
    sms: { n: sms, oldest: smsOldest?.dueAt ?? null },
    grading: { n: grading, oldest: gradingOldest?.submittedAt ?? null },
    overdue,
    billMissing,
    registrations: { n: regs, oldest: regOldest?.createdAt ?? null },
    noConsent,
  };
}
