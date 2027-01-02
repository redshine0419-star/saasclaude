import { prisma } from '@/lib/prisma';
import { createOverdueTasks, skipSettledTuitionTasks } from '@/lib/tuition/notices';

/**
 * '보낼 문자' 정리 — 이미 의미가 없어진 할 일은 건너뛰고, 기한 지난 미납 안내는 만든다.
 * '보낼 문자' 화면과 첫 화면 '오늘 할 일'이 같은 기준으로 세도록 둘 다 먼저 부른다
 */
export async function tidySmsTasks(tenantId: string, now = new Date()) {
  // 결정이 끝난 상담의 후속 안내
  await prisma.smsTask.updateMany({
    where: { tenantId, status: 'todo', kind: 'followup', lead: { status: { in: ['enrolled', 'not_enrolled'] } } },
    data: { status: 'skipped', doneAt: now, doneBy: 'system' },
  });
  // 지난 테스트의 전날 안내
  const staleReminders = await prisma.smsTask.findMany({ where: { tenantId, status: 'todo', kind: 'reminder' }, select: { id: true, refKey: true } });
  const past = staleReminders.filter((r) => r.refKey && new Date(r.refKey) < now).map((r) => r.id);
  if (past.length) await prisma.smsTask.updateMany({ where: { tenantId, id: { in: past } }, data: { status: 'skipped', doneAt: now, doneBy: 'system' } });
  // 이미 제출한 시험의 링크 안내
  await prisma.smsTask.updateMany({
    where: { tenantId, status: 'todo', kind: 'test_link', attempt: { status: 'submitted' } },
    data: { status: 'skipped', doneAt: now, doneBy: 'system' },
  });
  // 교습비: 기한 지난 미납 안내를 만들고, 다 냈거나 면제된 청구서의 안내는 건너뛴다
  await createOverdueTasks(tenantId, now).catch(() => 0);
  await skipSettledTuitionTasks(tenantId, now).catch(() => undefined);
}
