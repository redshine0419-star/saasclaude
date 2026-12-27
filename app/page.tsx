import Link from 'next/link';
import { FdHeader } from '@/components/fd/FdHeader';
import { FdFooter } from '@/components/fd/FdFooter';
import { SampleSlider } from '@/components/fd/SampleSlider';
import { PartnerBanner } from '@/components/fd/PartnerBanner';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_URL, faqPage, homeFaq, organization, softwareApp, webPage, website } from '@/lib/seo/jsonld';
import { getPlanPrices } from '@/lib/seo/prices';

const HOME_TITLE = '학원 홈페이지 제작·상담 관리 프로그램 — 더클 (3개월 무료)';
const HOME_DESC = '학원 홈페이지 제작부터 상담 신청 관리, 온라인 레벨테스트, 학생부·출결, 학부모 안내 문자까지. 동네 학원·교습소 원장님이 휴대폰으로 직접 관리하는 더클, 3개월 무료로 시작하세요.';

export const metadata = {
  // 루트 레이아웃의 제목 틀을 쓰지 않고 그대로
  title: { absolute: HOME_TITLE },
  description: HOME_DESC,
  alternates: { canonical: SITE_URL },
  openGraph: { type: 'website', url: SITE_URL, title: HOME_TITLE, description: HOME_DESC, siteName: '더클', locale: 'ko_KR' },
};

// 요금(플랫폼 설정)이 FAQ·구조화 데이터에 들어가므로 10분마다 다시 만든다
export const revalidate = 600;

export default async function MarketingHome() {
  const prices = await getPlanPrices();
  const faq = homeFaq(prices);
  const painPoints = [
    {
      n: '01',
      title: '신규 상담은 맘카페와 입소문에만 기대고 있다',
      body: '학부모가 학원 이름을 검색했을 때 보여줄 곳이 네이버 플레이스 한 칸뿐입니다.',
    },
    {
      n: '02',
      title: '상담하고 연락이 끊긴 학부모가 많다',
      body: '수업하느라 다시 연락할 타이밍을 놓치고, 그 사이 다른 학원으로 갑니다.',
    },
    {
      n: '03',
      title: '홈페이지를 만들어도 몇 달 지나면 방치된다',
      body: '수정하려면 업체에 연락해야 하고, 결국 작년 공지가 그대로 걸려 있습니다.',
    },
  ];

  const steps = [
    {
      n: '1',
      title: '찾고',
      body: '"우리 동네 수학학원" 검색과 AI 검색에 학원이 보이도록 관리합니다.',
      dark: false,
    },
    {
      n: '2',
      title: '신청하고',
      body: '휴대폰에서 1분 만에 끝나는 상담 신청, 그리고 그 자리에서 푸는 온라인 레벨테스트와 결과지.',
      dark: false,
    },
    {
      n: '3',
      title: '안내받고',
      body: '새 상담·미응대 상담은 원장님 휴대폰 앱 알림으로, 학부모에게 보낼 접수 확인·테스트 전날 안내·상담 후 안내 문자는 미리 준비됩니다. 원장님은 눌러서 보내기만 하면 됩니다.',
      dark: false,
    },
    {
      n: '4',
      title: '등원합니다',
      body: '원장님은 관리 화면에서 상담부터 등록까지 한눈에 보고, 매달 숫자로 확인합니다.',
      dark: true,
    },
  ];

  // 첫 화면 카드 — 더클이 하는 일 5가지
  const heroDoes = [
    { icon: '🏫', title: '학원 홈페이지 제작 및 관리 시스템', desc: '8가지 테마로 바로 공개, 휴대폰에서 직접 수정' },
    { icon: '📋', title: '상담 신청 및 관리 시스템', desc: '상담 신청·레벨테스트 예약, 새 상담 알림, 등록까지 단계별 관리' },
    { icon: '🎒', title: '학생 및 출석 관리 시스템', desc: '학생부·출결·성적, 학부모 리포트 공유' },
    { icon: '✏️', title: '문제 및 답변관리, 첨삭 관리', desc: '문제은행·시험지, 자동 채점, 서술형 첨삭과 결과지' },
    { icon: '📈', title: '학원 성과 및 홍보 관리', desc: '월간 리포트, 유입 검색어, 소식·후기·성적 사례' },
  ];

  // 아래 비교 블록 — 첫 화면 카드에 없는 기능
  const fdDoes = [
    '자주 묻는 질문(FAQ) 섹션 — AI·검색 노출 최적화',
    '정원이 찬 반은 대기 신청으로 자동 전환',
    '학생부·출결·성적, 학부모 리포트 링크 공유',
    '학부모 등록 링크로 학생 정보 받기',
    '수업 자료·안내문 자료실',
    '실장님 등 직원 초대',
    '설치형 관리자 앱',
    'AI 검색(ChatGPT 등)으로 들어온 상담 자동 집계',
  ];

  return (
    <div data-theme="fd" style={{ fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", background: '#FFFFFF', color: '#14213D' }}>
      <JsonLd nodes={[organization(), website(), softwareApp(prices), webPage({ path: '/', name: HOME_TITLE, description: HOME_DESC, extra: { about: { '@id': `${SITE_URL}/#software` } } }), faqPage(faq, '/')]} />
      <FdHeader active="home" />
      <PartnerBanner />

      {/* Hero */}
      <section style={{ padding: 'clamp(48px, 7vw, 96px) clamp(20px, 4vw, 56px) clamp(56px, 7vw, 104px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 'clamp(40px, 5vw, 72px)', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ padding: '6px 12px', borderRadius: 6, background: '#FFF3CC', color: '#5C4300', fontSize: 14, fontWeight: 700 }}>학원 홈페이지 제작·상담 관리 프로그램</span>
              <Link href="/pricing" style={{ padding: '6px 12px', borderRadius: 6, background: '#14213D', color: '#FFFFFF', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>지금 베타 · 3개월 무료</Link>
            </div>
            <h1 style={{ margin: 0, fontSize: 'clamp(38px, 5.2vw, 68px)', lineHeight: 1.2, fontWeight: 700, letterSpacing: '-1.5px' }}>
              홈페이지가 아니라<br />
              <span style={{ boxShadow: 'inset 0 -0.32em 0 #F5B700' }}>시스템</span>을 만듭니다
            </h1>
            <p style={{ margin: 0, fontSize: 'clamp(17px, 1.5vw, 20px)', lineHeight: 1.75, color: '#3C4659', maxWidth: 540 }}>
              학부모가 찾고, 상담을 신청하고, 등록까지 이어지는 흐름. 홈페이지와 상담 관리, 학부모 안내, 원장님 알림을 하나로 묶어 드립니다.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link href="/consult" style={{ height: 56, padding: '0 26px', borderRadius: 12, background: '#14213D', color: '#FFFFFF', textDecoration: 'none', fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center' }}>우리 학원 무료 진단</Link>
              <Link href="/demo" style={{ height: 56, padding: '0 24px', borderRadius: 12, border: '1px solid #14213D', color: '#14213D', textDecoration: 'none', fontSize: 17, fontWeight: 600, display: 'flex', alignItems: 'center' }}>데모 먼저 보기</Link>
            </div>
          </div>

          {/* 더클이 하는 일 — 첫 화면에서 핵심만 */}
          <div style={{ padding: 'clamp(22px, 3vw, 36px)', borderRadius: 24, background: '#F3F5F8', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ fontSize: 20, fontWeight: 700 }}>더클이 하는 일</div>
              <div style={{ fontSize: 13, color: '#5A6478', fontWeight: 600 }}>학원 운영을 한곳에서</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {heroDoes.map((d) => (
                <div key={d.title} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 16px', borderRadius: 14, background: '#FFFFFF' }}>
                  <span aria-hidden="true" style={{ fontSize: 22, width: 28, textAlign: 'center', flexShrink: 0 }}>{d.icon}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{d.title}</div>
                    <div style={{ fontSize: 14, color: '#4A5568', lineHeight: 1.5, wordBreak: 'keep-all' }}>{d.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 샘플 화면 슬라이드 */}
      <SampleSlider />

      {/* Pain points */}
      <section style={{ padding: 'clamp(56px, 7vw, 104px) clamp(20px, 4vw, 56px)', background: '#F3F5F8' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 40 }}>
          <h2 style={{ margin: 0, fontSize: 'clamp(28px, 3.2vw, 42px)', lineHeight: 1.35, letterSpacing: '-0.8px' }}>원장님, 이런 상황 익숙하시죠?</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
            {painPoints.map((p) => (
              <div key={p.n} style={{ padding: 32, borderRadius: 16, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 40, fontWeight: 700, color: '#C9CFDA' }}>{p.n}</div>
                <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.45 }}>{p.title}</div>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.75, color: '#4A5568' }}>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-step flow */}
      <section style={{ padding: 'clamp(56px, 7vw, 104px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#8A6400' }}>더클이 만드는 흐름</div>
            <h2 style={{ margin: 0, fontSize: 'clamp(28px, 3.2vw, 42px)', lineHeight: 1.35, letterSpacing: '-0.8px' }}>찾고, 신청하고, 안내받고, 등원합니다</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 16 }}>
            {steps.map((s) => (
              <div key={s.n} style={{ padding: 28, borderRadius: 16, border: s.dark ? 'none' : '1px solid #E3E7EE', background: s.dark ? '#14213D' : '#FFFFFF', color: s.dark ? '#FFFFFF' : '#14213D', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 18, background: s.dark ? '#FFFFFF' : '#F5B700', color: s.dark ? '#14213D' : '#14213D', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.n}</div>
                <div style={{ fontSize: 19, fontWeight: 700 }}>{s.title}</div>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: s.dark ? '#B8C0CF' : '#4A5568' }}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What you do vs what we do */}
      <section style={{ padding: '0 clamp(20px, 4vw, 56px) clamp(56px, 7vw, 104px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          <div style={{ padding: 'clamp(28px, 3vw, 44px)', borderRadius: 20, background: '#F3F5F8', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: 22, fontWeight: 700 }}>원장님이 하실 일</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 16, lineHeight: 1.6 }}>
              <div>· 처음 한 번, 학원 정보 입력하고 테마 고르기</div>
              <div>· 상담 알림이 오면 전화하기</div>
              <div>· 생각날 때 폰으로 소식 올리기</div>
            </div>
          </div>
          <div style={{ padding: 'clamp(28px, 3vw, 44px)', borderRadius: 20, background: '#14213D', color: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: 22, fontWeight: 700 }}>이것도 더클이 합니다</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: 16, lineHeight: 1.6, color: '#E4E8EF' }}>
              {fdDoes.map((item) => (
                <div key={item}>· {item}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8-theme preview */}
      <section style={{ padding: 'clamp(56px, 7vw, 104px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#8A6400' }}>8가지 테마</div>
            <h2 style={{ margin: 0, fontSize: 'clamp(28px, 3.2vw, 42px)', lineHeight: 1.35, letterSpacing: '-0.8px' }}>학원 분위기에 맞게 고릅니다</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
            {[
              {
                badge: '테마 A',
                name: '원장 직강형',
                desc: '따뜻한 종이색 바탕, 명조 제목. "원장이 직접 가르칩니다"를 강조할 때.',
                accent: '#1E5645',
                bg: '#F9F7F2',
                preview: { heading: '원장이 직접 가르칩니다', btn: '무료 레벨테스트 신청', btnBg: '#1E5645' },
              },
              {
                badge: '테마 B',
                name: '성과 중심형',
                desc: '남색·흰색, 굵은 고딕. 합격 실적과 성적 향상 사례를 앞에 내세울 때.',
                accent: '#1D3FA8',
                bg: '#F0F3FA',
                preview: { heading: '합격 실적으로 증명합니다', btn: '성적 사례 보기', btnBg: '#1D3FA8' },
              },
              {
                badge: '테마 C',
                name: '밝은 친근형',
                desc: '흰 바탕 파스텔 카드, 둥근 제목. 어린 학생·학부모에게 친근한 분위기.',
                accent: '#0F766E',
                bg: '#F0FDF8',
                preview: { heading: '안심하고 보내세요', btn: '상담 신청하기', btnBg: '#0F766E' },
              },
              {
                badge: '테마 D',
                name: '오답 노트형',
                desc: '흰 모눈 바탕, 큰 고딕 제목. 틀린 문제를 끝까지 챙기는 내신 학원에.',
                accent: '#18223A',
                bg: '#F3F6FB',
                preview: { heading: '틀린 문제를 끝까지 봅니다', btn: '레벨테스트 예약하기', btnBg: '#18223A' },
              },
              {
                badge: '테마 E',
                name: '지문 분석형',
                desc: '흰 시험지 바탕, 형광펜 노랑. 독해 순서를 잡아 주는 중고등 영어 학원에.',
                accent: '#1E4A8C',
                bg: '#F5F7FB',
                preview: { heading: '지문을 읽는 순서부터 다시 잡습니다', btn: '레벨테스트 예약하기', btnBg: '#1E4A8C' },
              },
              {
                badge: '테마 F',
                name: '원고지형',
                desc: '원고지 칸, 명조 제목. 쓰고 고쳐 쓰는 논술·독서 학원에.',
                accent: '#9B3B26',
                bg: '#FAF6F2',
                preview: { heading: '생각이 글이 되도록 한 줄씩 고칩니다', btn: '체험 수업 신청하기', btnBg: '#9B3B26' },
              },
              {
                badge: '테마 G',
                name: '오선지형',
                desc: '상아색 바탕, 오선과 건반. 한 곡을 끝까지 치게 하는 피아노·음악 학원에.',
                accent: '#1F4D3A',
                bg: '#F6F2E9',
                preview: { heading: '한 곡을 끝까지 칩니다', btn: '체험 레슨 신청하기', btnBg: '#1F4D3A' },
              },
              {
                badge: '테마 H',
                name: '스케치북형',
                desc: '스케치북 종이, 크레파스 색. 아이들 작품이 주인공인 미술 학원에.',
                accent: '#C8402A',
                bg: '#FBF4E6',
                preview: { heading: '잘 그린 그림보다 오래 본 그림', btn: '체험 수업 신청하기', btnBg: '#C8402A' },
              },
            ].map((t) => (
              <div key={t.badge} style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid #E3E7EE' }}>
                <div style={{ padding: 'clamp(20px, 2.5vw, 32px)', background: t.bg, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ padding: '3px 10px', borderRadius: 6, background: t.accent, color: '#FFFFFF', fontSize: 12, fontWeight: 700 }}>{t.badge}</span>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{t.name}</span>
                  </div>
                  <div style={{ padding: 20, borderRadius: 14, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.4 }}>{t.preview.heading}</div>
                    <div style={{ height: 38, borderRadius: 8, background: t.preview.btnBg, color: '#FFFFFF', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t.preview.btn}</div>
                  </div>
                </div>
                <div style={{ padding: '16px 24px', background: '#FFFFFF', fontSize: 14, lineHeight: 1.7, color: '#4A5568' }}>{t.desc}</div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center' }}>
            <Link href="/demo" style={{ height: 48, padding: '0 24px', borderRadius: 10, border: '1px solid #14213D', color: '#14213D', textDecoration: 'none', fontSize: 15, fontWeight: 600, display: 'inline-flex', alignItems: 'center' }}>8가지 테마 데모 보기</Link>
          </div>
        </div>
      </section>

      {/* 자주 묻는 질문 — 화면 글과 FAQPage 구조화 데이터가 같다 (AI 검색이 그대로 인용하기 좋게) */}
      <section aria-labelledby="home-faq-h" style={{ padding: 'clamp(56px, 7vw, 96px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 840, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#8A6400' }}>자주 묻는 질문</div>
            <h2 id="home-faq-h" style={{ margin: 0, fontSize: 'clamp(28px, 3.2vw, 42px)', lineHeight: 1.35, letterSpacing: '-0.8px' }}>더클, 이것부터 궁금하시죠</h2>
          </div>
          <style>{`.home-faq-q::-webkit-details-marker{display:none} .home-faq-mark::before{content:'+'} details[open] .home-faq-mark::before{content:'−'}`}</style>
          <div style={{ borderTop: '1px solid #E3E7EE' }}>
            {faq.map((f, i) => (
              <details key={f.q} open={i === 0} style={{ borderBottom: '1px solid #E3E7EE', padding: '18px 4px' }}>
                <summary className="home-faq-q" style={{ cursor: 'pointer', fontSize: 17, fontWeight: 700, lineHeight: 1.5, listStyle: 'none', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span>Q. {f.q}</span>
                  <span aria-hidden="true" className="home-faq-mark" style={{ color: '#8A93A8', fontWeight: 400, flexShrink: 0 }} />
                </summary>
                <p style={{ margin: '12px 0 0', fontSize: 16, lineHeight: 1.8, color: '#4A5568', wordBreak: 'keep-all' }}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: 'clamp(56px, 7vw, 104px) clamp(20px, 4vw, 56px)', background: '#F3F5F8' }}>
        <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, textAlign: 'center' }}>
          <span style={{ padding: '6px 14px', borderRadius: 6, background: '#FFF3CC', color: '#5C4300', fontSize: 14, fontWeight: 700 }}>베타 기간 3개월 무료</span>
          <h2 style={{ margin: 0, fontSize: 'clamp(30px, 4vw, 48px)', fontWeight: 700, lineHeight: 1.3, letterSpacing: '-1px' }}>지금 만들면<br />몇 분 안에 홈페이지가 열립니다</h2>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.75, color: '#4A5568' }}>학원 정보를 입력하고 테마를 고르면 바로 공개됩니다. 원장 소개·수업·교습비는 관리 화면에서 이어서 채우면 되고, 오픈일부터 3개월 무료입니다.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <Link href="/start" style={{ height: 56, padding: '0 32px', borderRadius: 12, background: '#14213D', color: '#FFFFFF', textDecoration: 'none', fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center' }}>무료로 바로 만들기</Link>
            <Link href="/consult" style={{ height: 56, padding: '0 28px', borderRadius: 12, border: '1px solid #14213D', color: '#14213D', textDecoration: 'none', fontSize: 17, fontWeight: 600, display: 'flex', alignItems: 'center' }}>무료 진단 먼저</Link>
          </div>
        </div>
      </section>

      <FdFooter />
    </div>
  );
}
