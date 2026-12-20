import { notFound, redirect } from 'next/navigation';
import { adminSession } from '@/lib/demo-viewer';
import { prisma } from '@/lib/prisma';
import { getAdminMembership } from '@/lib/admin-auth';
import { AdminSide } from '@/components/admin/AdminSide';
import { InfoClient } from './InfoClient';
import { aiDraftAvailable } from '@/lib/ai/drafts';

export default async function AdminInfoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const session = await adminSession(slug);
  if (!session?.user?.email) redirect('/auth/signin');

  const tenant = await prisma.tenant.findUnique({ where: { slug, status: 'active' } });
  if (!tenant) notFound();

  const membership = await getAdminMembership(tenant.id, session.user.email!);
  if (!membership) redirect('/auth/signin');

  const [director, fees, feeChangeLogs, principles, facilities, refundPolicyText, shuttleStops, extraCosts] = await Promise.all([
    prisma.directorProfile.findUnique({ where: { tenantId: tenant.id } }),
    prisma.fee.findMany({ where: { tenantId: tenant.id }, orderBy: { id: 'asc' } }),
    prisma.feeChangeLog.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.teachingPrinciple.findMany({ where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' } }),
    prisma.facility.findMany({ where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' } }),
    prisma.refundPolicyText.findUnique({ where: { tenantId: tenant.id } }),
    prisma.shuttleStop.findMany({ where: { tenantId: tenant.id }, orderBy: { sortOrder: 'asc' } }),
    prisma.extraCost.findMany({ where: { tenantId: tenant.id }, orderBy: { id: 'asc' } }),
  ]);

  return (
    <div
      style={{
        display: 'flex',
        flex: 1,
        minHeight: '100vh',
        background: '#F4F2EE',
        color: '#1B2430',
        fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif",
      }}
    >
      <AdminSide slug={slug} tenantName={tenant.name} active="info" />
      <main
        style={{ flex: 1, padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>학원 정보·교습비</h1>
        <div style={{ fontSize: 14, color: '#5A6270', marginTop: -8 }}>주소·원장 소개·교습비·환불 정책 등 홈페이지에 나가는 학원의 공식 정보를 입력합니다.</div>

        {/* Naver Place mismatch warning — shown only when naverPlaceUrl is set */}
        {tenant.naverPlaceUrl && (
          <div
            style={{
              padding: '16px 20px',
              background: '#FBF1CF',
              borderRadius: 12,
              display: 'flex',
              gap: 16,
              alignItems: 'center',
            }}
          >
            <div style={{ flex: 1, fontSize: 14, lineHeight: 1.6, color: '#5A4A12' }}>
              <b>네이버 플레이스 정보 확인 필요</b> — 플레이스에 등록된 학원명·주소·전화번호가 아래 정보와 일치하는지 직접 확인해 주세요. 불일치 시 검색 신뢰도가 낮아질 수 있습니다.
            </div>
            <a
              href={tenant.naverPlaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                height: 40,
                padding: '0 14px',
                border: '1px solid #8A6A10',
                borderRadius: 8,
                background: '#FFFFFF',
                color: '#5A4A12',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              플레이스 확인하기
            </a>
          </div>
        )}

        <InfoClient
          aiDraftEnabled={membership.role === 'owner' && aiDraftAvailable()}
          slug={slug}
          tenant={{
            name: tenant.name,
            regNo: tenant.regNo,
            phone: tenant.phone,
            hours: tenant.hours,
            address: tenant.address,
            subjects: tenant.subjects,
            targetGrades: tenant.targetGrades,
            kakaoChannelUrl: tenant.kakaoChannelUrl,
            naverPlaceUrl: tenant.naverPlaceUrl,
            naverMapEmbedUrl: tenant.naverMapEmbedUrl,
            locationHeadline: tenant.locationHeadline,
            transitInfo: tenant.transitInfo,
            parkingInfo: tenant.parkingInfo,
            naverSiteVerification: tenant.naverSiteVerification,
            seoTitle: tenant.seoTitle,
          }}
          naverPlaceMirror={(tenant.naverPlaceMirror as { phone?: string; hours?: string; address?: string } | null)
            ? {
                phone: (tenant.naverPlaceMirror as { phone?: string }).phone ?? '',
                hours: (tenant.naverPlaceMirror as { hours?: string }).hours ?? '',
                address: (tenant.naverPlaceMirror as { address?: string }).address ?? '',
              }
            : null}
          director={
            director
              ? { photo: director.photo, headline: director.headline, career: director.career, philosophy: director.philosophy, education: director.education }
              : null
          }
          fees={fees.map((f) => ({ id: f.id, label: f.label, amount: f.amount }))}
          extraCosts={extraCosts.map((x) => ({ id: x.id, label: x.label, amount: x.amount, note: x.note }))}
          feeChangeLogs={feeChangeLogs.map((l) => ({ id: l.id, createdAt: l.createdAt.toISOString(), actorEmail: l.actorEmail }))}
          principles={principles.map((p) => ({ id: p.id, number: p.number, title: p.title, description: p.description, sortOrder: p.sortOrder }))}
          facilities={facilities.map((f) => ({ id: f.id, label: f.label, photo: f.photo, sortOrder: f.sortOrder }))}
          refundPolicyText={refundPolicyText?.body ?? null}
          shuttleStops={shuttleStops.map((s) => ({ id: s.id, stop: s.stop, pickup: s.pickup, dropoff: s.dropoff, sortOrder: s.sortOrder }))}
        />
      </main>
    </div>
  );
}
