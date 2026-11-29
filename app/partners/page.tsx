import Link from 'next/link';
import { FdHeader } from '@/components/fd/FdHeader';
import { FdFooter } from '@/components/fd/FdFooter';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_URL, breadcrumb, faqPage, webPage } from '@/lib/seo/jsonld';
import { PARTNER_FREE_MONTHS, PARTNER_SLOTS, partnerSlotsLeft } from '@/lib/partners';

const TITLE = '더클 첫 파트너 학원 모집 — 12개월 무료 + 홈페이지 세팅 지원';
const DESC = `동네 학원·교습소 ${PARTNER_SLOTS}곳을 첫 파트너로 모십니다. 홈페이지 오픈일부터 ${PARTNER_FREE_MONTHS}개월 무료, 학원 정보·사진·교습비 세팅을 함께 도와드립니다. 써 보시고 불편한 점만 알려 주세요.`;

export const metadata = {
  title: { absolute: TITLE },
  description: DESC,
  alternates: { canonical: `${SITE_URL}/partners` },
  openGraph: { type: 'website', url: `${SITE_URL}/partners`, title: TITLE, description: DESC, siteName: '더클', locale: 'ko_KR' },
};

// 남은 자리는 실제 선정 수로 계산한다 — 5분마다 다시 만든다
export const revalidate = 300;

const FAQ = [
  { q: '12개월이 지나면 어떻게 되나요?', a: '무료 기간이 끝나기 2주 전·3일 전·당일에 안내드립니다. 계속 쓰실지는 그때 정하시면 되고, 자동으로 결제되지 않습니다. 이후 요금은 요금 안내 페이지와 같습니다.' },
  { q: '중간에 그만둘 수 있나요?', a: '네, 언제든 그만두실 수 있고 위약금이나 비용은 없습니다. 홈페이지를 비공개로 돌리거나 학원 삭제를 요청하시면 됩니다.' },
  { q: '이미 더클로 홈페이지를 만든 학원도 신청할 수 있나요?', a: '네. 이미 만드신 학원도 신청하실 수 있고, 선정되면 처음 홈페이지를 연 날부터 12개월까지 무료로 바뀝니다.' },
  { q: '어떤 학원을 선정하나요?', a: '과목과 대상(초등·중고등·예체능), 지역이 한쪽에 몰리지 않게 고릅니다. 신청해 주신 모든 학원에 결과를 이메일로 알려 드립니다.' },
  { q: '후기나 홍보 글을 꼭 써야 하나요?', a: '아니요, 의무가 아닙니다. 원하셔서 블로그나 SNS에 더클 이야기를 쓰신다면, 무료 혜택을 받았다는 사실을 글에 함께 밝혀 주셔야 합니다(표시광고법).' },
];

export default async function PartnersPage() {
  const left = await partnerSlotsLeft();
  const open = left > 0;
  const cta = { height: 56, padding: '0 30px', borderRadius: 12, background: open ? '#14213D' : '#C9CFDA', color: '#FFFFFF', textDecoration: 'none', fontSize: 17, fontWeight: 700, display: 'inline-flex', alignItems: 'center', pointerEvents: open ? 'auto' : 'none' } as const;

  return (
    <div data-theme="fd" style={{ fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", background: '#FFFFFF', color: '#14213D' }}>
      <JsonLd nodes={[webPage({ path: '/partners', name: TITLE, description: DESC }), faqPage(FAQ, '/partners'), breadcrumb([{ name: '첫 파트너 학원 모집', path: '/partners' }])]} />
      <FdHeader />

      {/* Hero */}
      <section style={{ padding: 'clamp(48px, 7vw, 96px) clamp(20px, 4vw, 56px)', background: '#14213D', color: '#FFFFFF' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'flex-start' }}>
          <span style={{ padding: '6px 14px', borderRadius: 6, background: '#F5B700', color: '#14213D', fontSize: 14, fontWeight: 700 }}>
            {open ? `${PARTNER_SLOTS}곳 한정 · ${left}곳 남음` : `${PARTNER_SLOTS}곳 모집 마감`}
          </span>
          <h1 style={{ margin: 0, fontSize: 'clamp(32px, 4.6vw, 56px)', lineHeight: 1.25, letterSpacing: '-1px', wordBreak: 'keep-all' }}>
            더클과 함께 만들어 갈<br />첫 파트너 학원을 모십니다
          </h1>
          <p style={{ margin: 0, fontSize: 'clamp(16px, 1.6vw, 19px)', lineHeight: 1.75, color: '#D5DBE6', maxWidth: 640, wordBreak: 'keep-all' }}>
            동네 학원·교습소를 위한 홈페이지와 상담 관리를 만들고 있습니다. 직접 써 보시고 불편한 점을 알려 주실 학원 {PARTNER_SLOTS}곳께 <b style={{ color: '#FFFFFF' }}>{PARTNER_FREE_MONTHS}개월 무료</b>와 <b style={{ color: '#FFFFFF' }}>세팅 지원</b>을 드립니다.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/consult?partner=1" style={{ ...cta, background: open ? '#F5B700' : '#5A6478', color: '#14213D' }}>{open ? '파트너 신청하기' : '모집이 마감되었습니다'}</Link>
            <Link href="/demo" style={{ height: 56, padding: '0 24px', borderRadius: 12, border: '1px solid #FFFFFF', color: '#FFFFFF', textDecoration: 'none', fontSize: 17, fontWeight: 600, display: 'inline-flex', alignItems: 'center' }}>데모 먼저 보기</Link>
          </div>
        </div>
      </section>

      {/* 혜택 */}
      <section style={{ padding: 'clamp(56px, 7vw, 96px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <h2 style={{ margin: 0, fontSize: 'clamp(26px, 3vw, 38px)', letterSpacing: '-0.6px' }}>파트너 학원께 드리는 것</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {[
              { icon: '🎁', t: `${PARTNER_FREE_MONTHS}개월 무료`, d: `홈페이지를 연 날부터 ${PARTNER_FREE_MONTHS}개월 동안 모든 기능을 무료로 쓰십니다. 학생 수 제한도, 자동 결제도 없습니다.` },
              { icon: '🛠️', t: '홈페이지 세팅을 함께', d: '원장님과 통화하며 학원 정보, 사진, 교습비, 반 안내를 같이 채워 드립니다. 처음 한 번만 함께하면 이후에는 휴대폰으로 직접 고치실 수 있습니다.' },
              { icon: '💬', t: '의견을 먼저 살핍니다', d: '파트너 학원이 알려 주신 불편한 점과 바라는 기능을 가장 먼저 검토하고, 반영 여부와 진행 상황을 알려 드립니다.' },
            ].map((b) => (
              <div key={b.t} style={{ padding: 28, borderRadius: 16, border: '1px solid #E3E7EE', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span aria-hidden="true" style={{ fontSize: 30 }}>{b.icon}</span>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{b.t}</div>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.75, color: '#4A5568', wordBreak: 'keep-all' }}>{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 부탁드리는 것 + 진행 순서 */}
      <section style={{ padding: 'clamp(56px, 7vw, 96px) clamp(20px, 4vw, 56px)', background: '#F3F5F8' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
          <div style={{ padding: 'clamp(24px, 3vw, 36px)', borderRadius: 20, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 24 }}>부탁드리는 것은 두 가지뿐입니다</h2>
            <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 16, lineHeight: 1.7, color: '#3C4659' }}>
              <li><b>실제로 써 주세요.</b> 홈페이지로 상담 신청을 받고, 학생부나 출결처럼 필요한 기능을 평소처럼 써 보시면 됩니다.</li>
              <li><b>불편한 점을 알려 주세요.</b> 한 달에 한 번 정도 짧은 통화나 관리자 화면의 &lsquo;의견 보내기&rsquo;로 충분합니다.</li>
            </ol>
            <div style={{ fontSize: 14, color: '#5A6478', lineHeight: 1.7 }}>후기 작성이나 홍보는 의무가 아닙니다.</div>
          </div>
          <div style={{ padding: 'clamp(24px, 3vw, 36px)', borderRadius: 20, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 24 }}>진행 순서</h2>
            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                ['신청', '무료 진단 신청서에서 ‘첫 파트너 학원으로도 신청’을 체크합니다. 지금 홈페이지 점검 결과도 바로 보실 수 있습니다.'],
                ['연락', '더클 운영자가 이메일로 연락드리고, 선정 결과를 알려 드립니다.'],
                ['세팅', '홈페이지를 만들고 원장님과 함께 학원 정보를 채웁니다.'],
                ['시작', `파트너로 등록되면 오픈일부터 ${PARTNER_FREE_MONTHS}개월 무료가 적용되고 알림을 드립니다.`],
              ].map(([t, d], i) => (
                <li key={t} style={{ display: 'flex', gap: 12 }}>
                  <span style={{ width: 30, height: 30, borderRadius: 15, background: '#F5B700', color: '#14213D', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                  <span style={{ fontSize: 15, lineHeight: 1.7, color: '#3C4659' }}><b style={{ color: '#14213D' }}>{t}</b> — {d}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ padding: 'clamp(56px, 7vw, 96px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h2 style={{ margin: 0, fontSize: 28 }}>자주 묻는 질문</h2>
          <div style={{ borderTop: '1px solid #E3E7EE' }}>
            {FAQ.map((f) => (
              <div key={f.q} style={{ padding: '20px 0', borderBottom: '1px solid #E3E7EE' }}>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Q. {f.q}</div>
                <div style={{ fontSize: 15, lineHeight: 1.75, color: '#4A5568' }}>{f.a}</div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <Link href="/consult?partner=1" style={cta}>{open ? `파트너 신청하기 (${left}곳 남음)` : '모집이 마감되었습니다'}</Link>
          </div>
        </div>
      </section>

      <FdFooter />
    </div>
  );
}
