import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAcademyPageData } from '@/lib/academy-data';
import ThemeHeader from '@/components/academy/ThemeHeader';
import { RefundNotice } from '@/components/academy/RefundNotice';
import SiteFooter from '@/components/academy/SiteFooter';
import { academyPageTitle } from '@/lib/seo/academy-title';
import { extraCostAmountText, extraCostNoteText } from '@/lib/extra-costs';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getAcademyPageData(slug);
  if (!data) return {};
  return { title: academyPageTitle('교습비', data.tenant) };
}

function formatKRW(n: number) {
  return n.toLocaleString('ko-KR') + '원';
}

export default async function FeePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getAcademyPageData(slug);
  if (!data) notFound();

  const { tenant, fees, extraCosts, refundPolicyText } = data;

  return (
    <>
      <ThemeHeader
        theme={data.tenant.theme ?? 'warm'}
        name={tenant.name} hasResources={tenant.hasResources}
        slug={slug}
        activePage="fee"
        phone={tenant.phone}
        kakaoChannelUrl={tenant.kakaoChannelUrl}
        address={tenant.address}
        hours={tenant.hours}
        accentColor={data.tenant.accentColor}
      />
      <main className="bg-bg min-h-screen">
        {/* 페이지 헤더 */}
        <section className="px-5 md:px-20 pt-[72px] pb-10">
          <p className="text-[15px] font-bold text-accent mb-[14px]">교습비</p>
          <h1 className="font-serif text-[36px] md:text-[52px] leading-snug m-0">
            투명하게 공개합니다
          </h1>
        </section>

        {/* 교습비 테이블 */}
        {fees.length > 0 && (
          <section className="px-5 md:px-20 pb-12">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse bg-white rounded-[16px] overflow-hidden text-[15px]">
                <thead>
                  <tr style={{ background: '#1B2430', color: '#FFFFFF' }}>
                    <th className="p-4 text-left font-semibold">수업</th>
                    {/* 휴대폰에서는 횟수·시간을 수업 칸 아래 줄로 합친다 (좁은 칸에서 글자가 끊기지 않게) */}
                    <th className="p-4 text-center font-semibold whitespace-nowrap hidden md:table-cell">주 횟수</th>
                    <th className="p-4 text-center font-semibold whitespace-nowrap hidden md:table-cell">월 수업 시간</th>
                    <th className="p-4 text-right font-semibold whitespace-nowrap">교습비</th>
                  </tr>
                </thead>
                <tbody>
                  {fees.map((fee, i) => (
                    <tr key={fee.id} className={i % 2 === 0 ? '' : 'bg-bg'}>
                      <td className="p-4 border-t border-line">
                        <div className="font-medium break-keep">{fee.label}</div>
                        {(fee.sessionsPerWeek || fee.monthlyHours) && (
                          <div className="md:hidden text-[13px] text-body mt-0.5">
                            {[fee.sessionsPerWeek && `주 ${fee.sessionsPerWeek}회`, fee.monthlyHours && `월 ${fee.monthlyHours}시간`].filter(Boolean).join(' · ')}
                          </div>
                        )}
                        {fee.note && <div className="text-[13px] text-body mt-0.5 break-keep">{fee.note}</div>}
                      </td>
                      <td className="p-4 border-t border-line text-center text-body whitespace-nowrap hidden md:table-cell">
                        {fee.sessionsPerWeek ? `주 ${fee.sessionsPerWeek}회` : '—'}
                      </td>
                      <td className="p-4 border-t border-line text-center text-body whitespace-nowrap hidden md:table-cell">
                        {fee.monthlyHours ? `월 ${fee.monthlyHours}시간` : '—'}
                      </td>
                      <td className="p-4 border-t border-line text-right font-bold text-ink whitespace-nowrap align-top md:align-middle">
                        {formatKRW(fee.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[13px] text-body">
              * 교재비·재료비는 별도입니다. 문의: {tenant.phone ?? '원장에게 문의'}
            </p>
          </section>
        )}

        {/* 기타 비용 + 환불 규정 */}
        <section className="px-5 md:px-20 pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {extraCosts.length > 0 && (
              <div className="p-8 bg-white rounded-[16px] flex flex-col gap-4">
                <h2 className="text-[20px] font-bold m-0">기타 비용</h2>
                <div className="flex flex-col gap-3">
                  {extraCosts.map((ec) => (
                    <div key={ec.id} className="flex justify-between items-start text-[15px]">
                      <div>
                        <span className="font-medium">{ec.label}</span>
                        {extraCostNoteText(ec) && <div className="text-[13px] text-body mt-0.5">{extraCostNoteText(ec)}</div>}
                      </div>
                      <span className="font-bold ml-4 flex-shrink-0">{extraCostAmountText(ec, formatKRW)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <RefundNotice text={refundPolicyText} className="!p-8" />
          </div>
        </section>

        {/* 흰색 CTA 카드 */}
        <section className="px-5 md:px-20 pb-20">
          <div className="rounded-[24px] bg-white p-10 md:p-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-line">
            <div>
              <p className="text-[15px] text-body mb-2">궁금한 점이 있으신가요?</p>
              <h2 className="font-serif text-[28px] md:text-[34px] m-0">교습비와 수업을 자세히 안내해 드립니다</h2>
            </div>
            <a
              href={`/${slug}/consult`}
              className="flex-shrink-0 h-[56px] px-8 rounded-[12px] bg-accent text-on-accent font-bold text-[17px] flex items-center no-underline hover:opacity-90 transition-opacity"
            >
              상담 신청
            </a>
          </div>
        </section>
      </main>
      <SiteFooter tenant={tenant} slug={slug} />
    </>
  );
}
