import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { PlatformSide } from '@/components/platform/PlatformSide';
import { tierFor } from '@/lib/plan-tier';

function betaDaysLeft(betaEndsAt: Date | null): number | null {
  if (!betaEndsAt) return null;
  const diff = betaEndsAt.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function themeBadge(theme: string) {
  const map: Record<string, { label: string; bg: string; color: string }> = {
    warm: { label: '테마 A', bg: '#E4EEE9', color: '#1E5645' },
    result: { label: '테마 B', bg: '#E6EBF8', color: '#1D3FA8' },
    bright: { label: '테마 C', bg: '#DCFCE7', color: '#0F766E' },
    note: { label: '테마 D', bg: '#EEF2FA', color: '#18223A' },
    passage: { label: '테마 E', bg: '#E9F0FA', color: '#1E4A8C' },
    essay: { label: '테마 F', bg: '#F7EBE6', color: '#9B3B26' },
    music: { label: '테마 G', bg: '#E8F0EB', color: '#1F4D3A' },
    atelier: { label: '테마 H', bg: '#FBE9E4', color: '#C8402A' },
  };
  return map[theme] ?? { label: theme, bg: '#F0F1F3', color: '#3C4659' };
}

function statusBadge(status: string) {
  return status === 'active'
    ? { label: '운영 중', bg: '#D8E8E0', color: '#1E5645' }
    : { label: '운영 중지', bg: '#F3E3DC', color: '#8A3A1C' };
}

export default async function PlatformAcademiesPage() {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [tenants, kakaoLimitSetting, recentPostCounts, monthlyMessageCounts, activeStudentCounts, subscriptions] = await Promise.all([
    prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { leads: true, memberships: true } } },
    }),
    prisma.platformSetting.findUnique({ where: { key: 'kakao_monthly_limit' } }),
    prisma.post.groupBy({
      by: ['tenantId'],
      where: { createdAt: { gte: twoWeeksAgo }, status: 'published' },
      _count: { id: true },
    }),
    prisma.message.groupBy({
      by: ['tenantId'],
      where: { createdAt: { gte: monthStart }, status: 'sent' },
      _count: { id: true },
    }),
    // 정식 요금 구간 기준: 학생부 재원생 수
    prisma.student.groupBy({ by: ['tenantId'], where: { status: 'active' }, _count: { id: true } }),
    prisma.subscription.findMany({ select: { tenantId: true, status: true } }),
  ]);
  const SUB_LABEL: Record<string, [string, string]> = { active: ['카드 등록', '#1E5645'], past_due: ['결제 실패', '#B42318'], canceled: ['해지', '#9AA3AF'] };
  const subMap = new Map(subscriptions.map((x) => [x.tenantId, x.status]));

  const kakaoLimit = parseInt(kakaoLimitSetting?.value ?? '300', 10);
  const recentPostMap = new Map(recentPostCounts.map((r) => [r.tenantId, r._count.id]));
  const monthlyMsgMap = new Map(monthlyMessageCounts.map((r) => [r.tenantId, r._count.id]));
  const activeStudentMap = new Map(activeStudentCounts.map((r) => [r.tenantId, r._count.id]));

  const totalActive = tenants.filter((t) => t.status === 'active').length;
  const totalBeta = tenants.filter((t) => t.planStatus === 'beta').length;
  const expiringCount = tenants.filter((t) => {
    const days = betaDaysLeft(t.betaEndsAt);
    return days !== null && days <= 14 && days >= 0;
  }).length;

  return (
    <div style={{ display: 'flex', flex: 1 }}>
      <PlatformSide active="academies" />
      <main style={{ flex: 1, padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: 24, color: '#1B2430', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif", minHeight: '100vh', background: '#F4F2EE' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>학원 목록</h1>
            <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4 }}>운영 중인 모든 학원을 관리합니다.</div>
          </div>
          <Link
            href="/platform/academies/new"
            style={{ height: 44, padding: '0 18px', borderRadius: 10, background: '#1E5645', color: '#FFFFFF', textDecoration: 'none', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14" /></svg>
            새 학원 추가
          </Link>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
          {[
            { label: '전체 학원', value: tenants.length },
            { label: '운영 중', value: totalActive },
            { label: '베타 진행 중', value: totalBeta },
            { label: '만료 임박 (14일 이내)', value: expiringCount, warn: expiringCount > 0 },
          ].map((s) => (
            <div key={s.label} style={{ padding: '20px 24px', borderRadius: 12, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 13, color: '#5A6270' }}>{s.label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: s.warn ? '#8A3A1C' : '#1B2430' }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div style={{ borderRadius: 12, background: '#FFFFFF', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E2DDD2', background: '#F9F8F5' }}>
                <th style={{ padding: '12px 20px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>학원명</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>슬러그</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>테마</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>상태</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>베타 남은 일수</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>상담 수</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>카톡 (이번달)</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}>재원생 · 요금 구간</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#5A6270' }}></th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => {
                const theme = themeBadge(t.theme);
                const st = statusBadge(t.status);
                const daysLeft = betaDaysLeft(t.betaEndsAt);
                const isExpiring = daysLeft !== null && daysLeft <= 14 && daysLeft >= 0;
                const msgCount = monthlyMsgMap.get(t.id) ?? 0;
                const kakaoOverload = msgCount >= kakaoLimit * 0.9;
                const noRecentPost = t.status === 'active' && (recentPostMap.get(t.id) ?? 0) === 0;
                const alerts: string[] = [];
                if (isExpiring) alerts.push('베타 만료 임박');
                if (noRecentPost) alerts.push('자료 2주 미제출');
                if (kakaoOverload) alerts.push('카톡 90%↑');
                const life = (t.lifecycleNotices ?? {}) as Record<string, unknown>;
                const tags: string[] = [];
                if (life.continueRequestedAt && t.planStatus === 'beta') tags.push('계속 이용 신청');
                if (t.onboardedVia === 'self_serve') tags.push('셀프 개설');
                return (
                  <tr key={t.id} style={{ borderBottom: '1px solid #F0EDE7' }}>
                    <td style={{ padding: '14px 20px', fontWeight: 600 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <Link href={`/${t.slug}`} target="_blank" rel="noopener noreferrer" style={{ color: '#1B2430', textDecoration: 'none' }}>{t.name}</Link>
                        {tags.length > 0 && (
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {tags.map((a) => (
                              <span key={a} style={{ fontSize: 11, padding: '1px 6px', borderRadius: 4, background: '#D8E8E0', color: '#1E5645', fontWeight: 600 }}>{a}</span>
                            ))}
                          </div>
                        )}
                        {alerts.length > 0 && (
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {alerts.map((a) => (
                              <span key={a} style={{ fontSize: 11, padding: '1px 6px', borderRadius: 4, background: '#FDECEA', color: '#8A3A1C', fontWeight: 600 }}>{a}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#5A6270', fontFamily: 'monospace' }}>{t.slug}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700, background: theme.bg, color: theme.color }}>{theme.label}</span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ padding: '14px 16px', color: isExpiring ? '#8A3A1C' : '#5A6270', fontWeight: isExpiring ? 700 : 400 }}>
                      {daysLeft === null ? '—' : daysLeft < 0 ? '만료됨' : `${daysLeft}일`}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#5A6270' }}>{t._count.leads}</td>
                    <td style={{ padding: '14px 16px', color: kakaoOverload ? '#8A3A1C' : '#5A6270', fontWeight: kakaoOverload ? 700 : 400 }}>
                      {msgCount} / {kakaoLimit}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#5A6270', whiteSpace: 'nowrap' }}>
                      {activeStudentMap.get(t.id) ?? 0}명 · <b style={{ color: '#1B2430' }}>{tierFor(activeStudentMap.get(t.id) ?? 0).label}</b>
                      <div style={{ fontSize: 12, color: SUB_LABEL[subMap.get(t.id) ?? '']?.[1] ?? '#9AA3AF' }}>{SUB_LABEL[subMap.get(t.id) ?? '']?.[0] ?? '카드 미등록'}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <Link href={`/platform/academies/${t.id}`} style={{ color: '#1E5645', fontWeight: 600, textDecoration: 'none', fontSize: 13 }}>편집</Link>
                        <Link href={`/${t.slug}/admin`} target="_blank" rel="noopener noreferrer" style={{ color: '#1D3FA8', fontWeight: 600, textDecoration: 'none', fontSize: 13 }}>대행 접속 ↗</Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {tenants.length === 0 && (
                <tr><td colSpan={9} style={{ padding: '40px 20px', textAlign: 'center', color: '#9AA3AF' }}>등록된 학원이 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
