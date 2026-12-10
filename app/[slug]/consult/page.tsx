import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getAcademyPageData } from '@/lib/academy-data';
import ThemeHeader from '@/components/academy/ThemeHeader';
import SiteFooter from '@/components/academy/SiteFooter';
import ConsultForm from '@/components/academy/ConsultForm';
import { academyPageTitle } from '@/lib/seo/academy-title';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getAcademyPageData(slug);
  if (!data) return {};
  return { title: academyPageTitle('상담 신청', data.tenant) };
}

export default async function ConsultPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getAcademyPageData(slug);
  if (!data) notFound();

  const { tenant, levelTestSlots } = data;

  return (
    <>
      <ThemeHeader
        theme={data.tenant.theme ?? 'warm'}
        name={tenant.name} hasResources={tenant.hasResources}
        slug={slug}
        activePage="consult"
        phone={tenant.phone}
        kakaoChannelUrl={tenant.kakaoChannelUrl}
        address={tenant.address}
        hours={tenant.hours}
        accentColor={data.tenant.accentColor}
      />
      <main className="bg-bg min-h-screen">
        <section className="px-5 md:px-20 py-[72px] flex flex-col md:flex-row gap-10 md:gap-16">
          {/* 왼쪽: 소개 + 4단계 */}
          <div className="w-full md:w-[440px] flex-shrink-0 flex flex-col gap-8">
            <div className="flex flex-col gap-[14px]">
              <p className="text-[15px] font-bold text-accent m-0">상담 신청</p>
              <h1 className="font-serif text-[32px] md:text-[46px] leading-snug m-0">
                상담을 신청해 주세요<br />아이에게 맞는 수업을<br />함께 찾겠습니다
              </h1>
            </div>

            <div className="flex flex-col gap-0">
              {/* 학원마다 다른 약속(무료·연락 시점·시험 시간·상담하는 사람)은 넣지 않는다 — CLAUDE.md 4 */}
              {[
                { n: '1', title: '신청', desc: '신청 내용이 학원에 바로 전달됩니다', filled: true },
                { n: '2', title: '학원 연락', desc: '신청 내용을 확인한 뒤 전화로 연락드립니다', filled: false },
                { n: '3', title: '레벨테스트', desc: '필요하면 레벨테스트로 지금 실력을 확인합니다', filled: false },
                { n: '4', title: '결과 상담·반 추천', desc: '등록은 충분히 생각해보고 정하셔도 됩니다', filled: false },
              ].map((step, i) => (
                <div key={step.n} className={['flex gap-4', i < 3 ? 'pb-6' : ''].join(' ')}>
                  <div
                    className="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center font-bold text-[15px]"
                    style={step.filled
                      ? { background: 'var(--accent)', color: 'var(--on-accent)' }
                      : { background: '#FFFFFF', border: '2px solid var(--accent)', color: 'var(--accent)', boxSizing: 'border-box' }}
                  >
                    {step.n}
                  </div>
                  <div>
                    <div className="text-[17px] font-bold">{step.title}</div>
                    <div className="text-[15px] text-body mt-1">{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 오른쪽: 폼 */}
          <div className="flex-1">
            <Suspense fallback={<div className="p-6 bg-white rounded-[24px] text-body text-[15px]">로딩 중...</div>}>
              <ConsultForm slug={slug} slots={levelTestSlots} academyName={tenant.name} />
            </Suspense>
          </div>
        </section>
      </main>
      <SiteFooter tenant={tenant} slug={slug} />
    </>
  );
}
