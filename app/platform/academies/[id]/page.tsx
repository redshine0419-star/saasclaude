import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { PlatformSide } from '@/components/platform/PlatformSide';
import { AcademyEditClient } from './AcademyEditClient';
import { partnerSlotsLeft } from '@/lib/partners';

type Props = { params: Promise<{ id: string }> };

const ALL_SECTIONS = [
  { key: 'hero', label: '히어로', themes: ['warm', 'result', 'bright', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'quick_info', label: '빠른 안내 (주소·전화)', themes: ['warm'] },
  { key: 'director', label: '원장 소개', themes: ['warm', 'result', 'bright', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'principles', label: '수업 원칙', themes: ['warm', 'essay', 'music', 'atelier'] },
  { key: 'classes', label: '반·수업 정보', themes: ['warm', 'bright', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'timetable', label: '주간 시간표', themes: ['warm', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'fees', label: '교습비', themes: ['warm', 'result', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'reviews', label: '학부모 후기', themes: ['warm', 'bright', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'news', label: '최신 소식', themes: ['warm', 'essay', 'music', 'atelier'] },
  { key: 'results_stats', label: '성과 통계', themes: ['result'] },
  { key: 'exam_system', label: '시험 대비 시스템', themes: ['result', 'passage'] },
  { key: 'curriculum', label: '커리큘럼', themes: ['result'] },
  { key: 'score_cases', label: '성적 사례', themes: ['result', 'passage'] },
  { key: 'teachers', label: '강사 소개', themes: ['result'] },
  { key: 'day_flow', label: '하루 일과', themes: ['bright', 'atelier'] },
  { key: 'gallery', label: '갤러리', themes: ['bright', 'music', 'atelier'] },
  { key: 'safety', label: '안전·후기', themes: ['bright', 'atelier'] },
  { key: 'location', label: '오시는 길', themes: ['warm', 'note', 'passage', 'essay', 'music', 'atelier'] },
  { key: 'consult_form', label: '상담 신청 폼', themes: ['warm', 'result', 'bright', 'note', 'passage', 'essay', 'music', 'atelier'] },
];

export default async function AcademyEditPage({ params }: Props) {
  const { id } = await params;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: { sections: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!tenant) notFound();

  // 같은 지역·과목 경고: 동일 subjects + address(시/구 기준) 다른 활성 학원
  const [overlaps, contactLogs, sub, grants] = await Promise.all([
    tenant.subjects && tenant.address
      ? prisma.tenant.findMany({
          where: {
            id: { not: tenant.id },
            status: 'active',
            subjects: tenant.subjects,
            address: { contains: tenant.address.split(' ').slice(0, 2).join(' ') },
          },
          select: { id: true, name: true, slug: true, address: true },
          take: 5,
        })
      : Promise.resolve([]),
    prisma.tenantContactLog.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.subscription.findUnique({ where: { tenantId: tenant.id }, select: { status: true, nextBillingAt: true } }),
    prisma.eventClaim.findMany({ where: { tenantId: tenant.id, status: 'approved' }, orderBy: { reviewedAt: 'desc' }, take: 20 }),
  ]);

  const sections = tenant.sections.map((s) => ({ key: s.sectionKey, enabled: s.enabled, sortOrder: s.sortOrder }));

  return (
    <div style={{ display: 'flex', flex: 1 }}>
      <PlatformSide active="academies" />
      <AcademyEditClient
        id={tenant.id}
        name={tenant.name}
        slug={tenant.slug}
        theme={tenant.theme}
        accentColor={tenant.accentColor ?? ''}
        subjects={tenant.subjects ?? ''}
        address={tenant.address ?? ''}
        phone={tenant.phone ?? ''}
        hours={tenant.hours ?? ''}
        kakaoChannelUrl={tenant.kakaoChannelUrl ?? ''}
        status={tenant.status}
        betaEndsAt={tenant.betaEndsAt?.toISOString() ?? null}
        sections={sections}
        allSections={ALL_SECTIONS}
        overlaps={overlaps}
        freePeriod={{
          tenantId: tenant.id,
          partnerSlotsLeft: await partnerSlotsLeft(),
          planStatus: tenant.planStatus,
          betaEndsAt: tenant.betaEndsAt?.toISOString() ?? null,
          nextBillingAt: sub && sub.status !== 'canceled' ? sub.nextBillingAt.toISOString() : null,
          history: grants.map((g) => ({ id: g.id, kind: g.kind, months: g.months, content: g.content, reviewedAt: g.reviewedAt?.toISOString() ?? null, reviewedBy: g.reviewedBy, freeUntil: g.freeUntil?.toISOString() ?? null, appliedTo: g.appliedTo })),
        }}
        contactLogs={contactLogs.map((l) => ({
          id: l.id,
          createdAt: l.createdAt.toISOString(),
          authorEmail: l.authorEmail,
          channel: l.channel,
          note: l.note,
        }))}
      />
    </div>
  );
}
