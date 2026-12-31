import { logAccess } from '@/lib/security/access-log';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { AdminSide } from '@/components/admin/AdminSide';
import { studentPageAuth } from '@/lib/students/page-auth';
import { dateOnlyString, daysAgo, kstToday } from '@/lib/format-date';
import { StudentProfile } from './StudentProfile';
import { StudentTestsPanel, type StudentAttemptRow } from './StudentTestsPanel';
import { reportStatus } from '@/lib/students/report';
import { TuitionPanel, type TuitionHistoryRow } from './TuitionPanel';
import { invoiceState } from '@/lib/tuition/rules';
import { paidByInvoice } from '@/lib/tuition/server';

type Props = { params: Promise<{ slug: string; id: string }> };

export default async function StudentPage({ params }: Props) {
  const { slug, id } = await params;
  const { tenant, email, isOwner } = await studentPageAuth(slug);
  await logAccess(tenant.id, email, 'view_student', { type: 'student', id: id });

  const since = daysAgo(120);
  const [student, classes] = await Promise.all([
    prisma.student.findFirst({
      where: { id, tenantId: tenant.id },
      include: {
        class: { select: { id: true, name: true, days: true, startTime: true, endTime: true } },
        notes: { where: { tenantId: tenant.id }, orderBy: { createdAt: 'desc' }, take: 300 },
        scores: { where: { tenantId: tenant.id }, orderBy: [{ examDate: 'asc' }, { createdAt: 'asc' }] },
        attendances: { where: { tenantId: tenant.id, date: { gte: since } }, orderBy: { date: 'desc' } },
        reports: {
          where: { tenantId: tenant.id },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { id: true, token: true, periodStart: true, periodEnd: true, createdAt: true, expiresAt: true, revokedAt: true, viewCount: true, lastViewedAt: true },
        },
        lead: {
          select: {
            createdAt: true,
            consultType: true,
            message: true,
            events: { orderBy: { createdAt: 'asc' }, select: { id: true, type: true, createdAt: true, payload: true } },
            testAttempts: {
              where: { tenantId: tenant.id, status: 'submitted' },
              orderBy: { submittedAt: 'desc' },
              select: { id: true, token: true, score: true, maxScore: true, needsGrading: true, submittedAt: true, test: { select: { title: true } } },
            },
          },
        },
      },
    }),
    prisma.classItem.findMany({ where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
  ]);
  if (!student) notFound();

  const data = {
    id: student.id,
    name: student.name,
    grade: student.grade ?? '',
    school: student.school ?? '',
    classId: student.classId ?? '',
    className: student.class?.name ?? null,
    classSchedule: student.class ? [student.class.days.join('·'), [student.class.startTime, student.class.endTime].filter(Boolean).join('~')].filter(Boolean).join(' ') : null,
    status: student.status,
    enrolledAt: dateOnlyString(student.enrolledAt),
    consentAt: student.consentAt ? dateOnlyString(student.consentAt) : null,
    consentMethod: student.consentMethod,
    parentName: student.parentName ?? '',
    parentPhone: student.parentPhone ?? '',
    studentPhone: student.studentPhone ?? '',
    traits: student.traits,
    summary: student.summary ?? '',
    notes: student.notes.map((n) => ({ id: n.id, createdAt: n.createdAt.toISOString(), kind: n.kind, body: n.body, authorEmail: n.authorEmail, authorName: n.authorName })),
    scores: student.scores.map((s) => ({
      id: s.id, kind: s.kind, examDate: dateOnlyString(s.examDate), label: s.label, subject: s.subject,
      score: s.score, maxScore: s.maxScore, rankGrade: s.rankGrade, percentile: s.percentile, memo: s.memo, createdBy: s.createdBy,
    })),
    attendances: student.attendances.map((a) => ({ date: dateOnlyString(a.date), status: a.status, note: a.note })),
    lead: student.lead
      ? {
          createdAt: student.lead.createdAt.toISOString(),
          message: student.lead.message,
          events: student.lead.events.map((e) => {
            const p = e.payload as { note?: string; channel?: string } | null;
            return { id: e.id, type: e.type === 'message_sent' && p?.channel === 'sms_manual' ? 'sms_manual' : e.type, createdAt: e.createdAt.toISOString(), note: p?.note ?? null };
          }),
          attempts: student.lead.testAttempts.map((a) => ({
            id: a.id, title: a.test.title, score: a.score, maxScore: a.maxScore, needsGrading: a.needsGrading,
            submittedAt: a.submittedAt?.toISOString() ?? null, resultUrl: `/${slug}/test/${a.token}/result`,
          })),
        }
      : null,
  };

  const base = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://growweb.me';
  const reports = student.reports.map((r) => ({
    id: r.id,
    url: `${base}/r/${r.token}`,
    periodStart: dateOnlyString(r.periodStart),
    periodEnd: dateOnlyString(r.periodEnd),
    createdAt: r.createdAt.toISOString(),
    expiresAt: r.expiresAt.toISOString(),
    status: reportStatus(r),
    viewCount: r.viewCount,
    lastViewedAt: r.lastViewedAt?.toISOString() ?? null,
  }));

  // 수납 이력 (최근 12개월) — 환불 계산용 수업 횟수: 교습비의 주 횟수 × 4, 지난 수업은 그 달 출석·지각
  const invoices = await prisma.tuitionInvoice.findMany({
    where: { tenantId: tenant.id, studentId: id },
    orderBy: { period: 'desc' },
    take: 12,
    select: { id: true, period: true, status: true, total: true, dueDate: true, items: { where: { tenantId: tenant.id }, select: { kind: true, fee: { select: { sessionsPerWeek: true } } } } },
  });
  const invPaid = await paidByInvoice(tenant.id, invoices.map((i) => i.id));
  const todayStr = kstToday();
  const tuitionRows: TuitionHistoryRow[] = invoices.map((i) => {
    const paid = invPaid.get(i.id) ?? 0;
    const spw = i.items.find((x) => x.kind === 'tuition')?.fee?.sessionsPerWeek ?? null;
    const usedSessions = student.attendances.filter((a) => dateOnlyString(a.date).startsWith(i.period) && (a.status === 'present' || a.status === 'late')).length;
    return { id: i.id, period: i.period, total: i.total, paid, state: invoiceState({ status: i.status, total: i.total, dueDate: dateOnlyString(i.dueDate), itemCount: i.items.length }, paid, todayStr), totalSessions: spw ? spw * 4 : null, usedSessions };
  });

  // 온라인 시험 (재원생에게 보낸 시험)
  const [tests, attempts] = await Promise.all([
    prisma.test.findMany({ where: { tenantId: tenant.id, archived: false, items: { some: {} } }, orderBy: { updatedAt: 'desc' }, select: { id: true, title: true } }),
    prisma.testAttempt.findMany({ where: { tenantId: tenant.id, studentId: id }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, token: true, status: true, score: true, maxScore: true, needsGrading: true, createdAt: true, test: { select: { title: true } } } }),
  ]);
  const attemptRows: StudentAttemptRow[] = attempts.map((a) => ({
    id: a.id, title: a.test.title, url: `${base}/${slug}/test/${a.token}`, createdAt: a.createdAt.toISOString(),
    state: a.status === 'submitted' ? (a.needsGrading ? '서술형 채점 대기' : `${a.score}/${a.maxScore}점`) : a.status === 'in_progress' ? '푸는 중' : '안 열어 봄',
    submitted: a.status === 'submitted', needsGrading: a.needsGrading,
  }));

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: '100vh', background: '#F4F2EE', color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif" }}>
      <AdminSide slug={slug} tenantName={tenant.name} active="students" />
      <main style={{ flex: 1, minWidth: 0, padding: '32px 40px', maxWidth: 1180 }}>
        <StudentProfile slug={slug} student={data} classes={classes} me={email} isOwner={isOwner} today={kstToday()} reports={reports} />
        <TuitionPanel slug={slug} isOwner={isOwner} today={todayStr} rows={tuitionRows} />
        {student.status === 'active' && <StudentTestsPanel slug={slug} studentId={id} studentName={student.name} tests={tests} attempts={attemptRows} />}
      </main>
    </div>
  );
}
