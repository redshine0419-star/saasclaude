import { logAccess } from '@/lib/security/access-log';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';

type Params = Promise<{ slug: string }>;

// 종합 데이터 내보내기 — 베타 종료 시 상담 기록·콘텐츠 내보내기 (SPEC 10장)
export async function GET(req: NextRequest, { params }: { params: Params }) {
  const { slug } = await params;

  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) return NextResponse.json({ error: '학원을 찾을 수 없습니다.' }, { status: 404 });

  const membership = await getAdminMembership(tenant.id, session.user.email!);
  if (!membership || membership.role !== 'owner') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  await logAccess(tenant.id, session.user.email!, 'export_data', { type: 'data' }, req);

  const [leads, reviews, posts, classes, staff, messages, students] = await Promise.all([
    prisma.lead.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      include: {
        events: { orderBy: { createdAt: 'asc' }, select: { type: true, createdAt: true, payload: true } },
      },
    }),
    prisma.review.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.post.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.classItem.findMany({
      where: { tenantId: tenant.id },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.staffProfile.findMany({
      where: { tenantId: tenant.id },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.message.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      take: 5000,
      select: { scenario: true, kind: true, channel: true, status: true, sentAt: true, createdAt: true },
    }),
    prisma.student.findMany({
      where: { tenantId: tenant.id },
      orderBy: { name: 'asc' },
      include: {
        class: { select: { name: true } },
        notes: { where: { tenantId: tenant.id }, orderBy: { createdAt: 'asc' }, select: { createdAt: true, kind: true, body: true, authorEmail: true } },
        scores: { where: { tenantId: tenant.id }, orderBy: { examDate: 'asc' }, select: { kind: true, examDate: true, label: true, subject: true, score: true, maxScore: true, rankGrade: true, percentile: true, memo: true } },
        attendances: { where: { tenantId: tenant.id }, orderBy: { date: 'asc' }, select: { date: true, status: true, note: true } },
        tuitionInvoices: {
          where: { tenantId: tenant.id },
          orderBy: { period: 'asc' },
          select: {
            period: true, dueDate: true, status: true, total: true, note: true,
            items: { where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' }, select: { kind: true, label: true, amount: true } },
            payments: { where: { tenantId: tenant.id }, orderBy: { paidAt: 'asc' }, select: { paidAt: true, amount: true, method: true, cashReceipt: true, memo: true, recordedBy: true } },
          },
        },
      },
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    academy: {
      name: tenant.name,
      slug: tenant.slug,
      phone: tenant.phone,
      address: tenant.address,
      hours: tenant.hours,
      betaEndsAt: tenant.betaEndsAt,
    },
    leads: leads.map((l) => ({
      createdAt: l.createdAt,
      parentName: l.parentName,
      phone: l.phone,
      studentGrade: l.studentGrade,
      consultType: l.consultType,
      source: l.source,
      status: l.status,
      statusChangedAt: l.statusChangedAt,
      message: l.message,
      events: l.events,
    })),
    students: students.map((st) => ({
      name: st.name,
      grade: st.grade,
      school: st.school,
      className: st.class?.name ?? null,
      status: st.status,
      enrolledAt: st.enrolledAt,
      consentAt: st.consentAt,
      consentMethod: st.consentMethod,
      parentName: st.parentName,
      parentPhone: st.parentPhone,
      studentPhone: st.studentPhone,
      traits: st.traits,
      summary: st.summary,
      notes: st.notes,
      scores: st.scores,
      attendances: st.attendances,
      tuition: st.tuitionInvoices,
    })),
    reviews: reviews.map((r) => ({
      kind: r.kind,
      body: r.body,
      authorLabel: r.authorLabel,
      source: r.source,
      beforeValue: r.beforeValue,
      afterValue: r.afterValue,
      periodLabel: r.periodLabel,
      comment: r.comment,
      gradeBand: r.gradeBand,
      visible: r.visible,
      consentConfirmed: r.consentConfirmed,
      createdAt: r.createdAt,
    })),
    posts: posts.map((p) => ({
      title: p.title,
      body: p.body,
      summaryFields: p.summaryFields,
      images: p.images,
      publishedAt: p.publishedAt,
      createdAt: p.createdAt,
    })),
    classes: classes.map((c) => ({
      name: c.name,
      gradeBand: c.gradeBand,
      days: c.days,
      startTime: c.startTime,
      endTime: c.endTime,
      seatsLeft: c.seatsLeft,
      description: c.description,
    })),
    staff: staff.map((s) => ({
      name: s.name,
      roleLabel: s.roleLabel,
      summary: s.summary,
    })),
    messageSummary: {
      total: messages.length,
      sent: messages.filter((m) => m.status === 'sent').length,
      failed: messages.filter((m) => m.status === 'failed').length,
    },
  };

  const filename = `export_${slug}_${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
