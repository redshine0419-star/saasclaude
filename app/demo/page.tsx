import Link from 'next/link';
import { FdHeader } from '@/components/fd/FdHeader';
import { FdFooter } from '@/components/fd/FdFooter';

import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_URL, abs, breadcrumb, webPage } from '@/lib/seo/jsonld';

const TITLE = '학원 홈페이지 디자인 예시 8가지 (테마 데모) — 더클';
const DESC = '원장 직강형·성과 중심형·밝은 친근형·오답 노트형·지문 분석형·원고지형·오선지형·스케치북형, 8가지 학원 홈페이지 디자인 예시와 원장님 관리 화면을 데모로 직접 둘러보세요. 수학·영어·논술·피아노·미술 학원 예시가 있습니다.';

export const metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: `${SITE_URL}/demo` },
  openGraph: { type: 'website', url: `${SITE_URL}/demo`, title: TITLE, description: DESC, siteName: '더클', locale: 'ko_KR' },
};

const demos = [
  {
    slug: 'demo-warm',
    theme: 'warm',
    label: '테마 A',
    sub: '원장 직강형',
    name: '따뜻한수학학원',
    desc: '원장 직강 · 소수 정예 · 신뢰감 있는 디자인',
    color: '#1E5645',
    bg: '#E4EEE9',
    fontLabel: 'Noto Serif KR (명조)',
    target: '중소형 학원 · 원장 브랜딩',
  },
  {
    slug: 'demo-result',
    theme: 'result',
    label: '테마 B',
    sub: '성과 중심형',
    name: '결과수학학원',
    desc: '입시·성적 결과 강조 · 남색 다크 히어로 · 성과 수치 중심',
    color: '#1D3FA8',
    bg: '#E6EBF8',
    fontLabel: 'Noto Sans KR (굵은 고딕)',
    target: '입시 전문관 · 상위권 중심',
  },
  {
    slug: 'demo-bright',
    theme: 'bright',
    label: '테마 C',
    sub: '밝은 친근형',
    name: '해피영어학원',
    desc: '유아·초등 대상 · 파스텔 색상 · 둥근 폰트',
    color: '#0F766E',
    bg: '#DCFCE7',
    fontLabel: 'Gowun Dodum (둥근 제목)',
    target: '유아·초등 학원 · 친근함 강조',
  },
  {
    slug: 'demo-note',
    theme: 'note',
    label: '테마 D',
    sub: '오답 노트형',
    name: '바른수학학원',
    desc: '흰 모눈 바탕 · 큰 고딕 제목 · 학생 연필과 선생님 펜 그래프',
    color: '#18223A',
    bg: '#EEF2FA',
    fontLabel: 'IBM Plex Sans KR (고딕)',
    target: '중등 내신 학원 · 깔끔함 강조',
  },
  {
    slug: 'demo-passage',
    theme: 'passage',
    label: '테마 E',
    sub: '지문 분석형',
    name: '한결영어학원',
    desc: '흰 시험지 바탕 · 형광펜 노랑 · 영어 지문 끊어 읽기 그림',
    color: '#1E4A8C',
    bg: '#E9F0FA',
    fontLabel: 'IBM Plex Sans KR (굵은 고딕)',
    target: '중고등 영어 학원 · 내신·수능',
  },
  {
    slug: 'demo-essay',
    theme: 'essay',
    label: '테마 F',
    sub: '원고지형',
    name: '글담논술학원',
    desc: '원고지 칸 · 명조 제목 · 첨삭 표시 그림',
    color: '#9B3B26',
    bg: '#F7EBE6',
    fontLabel: 'Gowun Batang (명조)',
    target: '논술·독서 학원 · 초등~중등',
  },
  {
    slug: 'demo-music',
    theme: 'music',
    label: '테마 G',
    sub: '오선지형',
    name: '소리결피아노학원',
    desc: '상아색 바탕 · 오선과 건반 그림 · 연주회 갤러리',
    color: '#1F4D3A',
    bg: '#E8F0EB',
    fontLabel: 'Noto Serif KR (명조)',
    target: '피아노·음악 학원 · 유아~초등',
  },
  {
    slug: 'demo-atelier',
    theme: 'atelier',
    label: '테마 H',
    sub: '스케치북형',
    name: '그린결미술학원',
    desc: '스케치북 종이 · 크레파스 색 · 아이들 작품 갤러리',
    color: '#C8402A',
    bg: '#FBE9E4',
    fontLabel: 'Jua (둥근 제목)',
    target: '미술 학원 · 유아~중등',
  },
];

export default function DemoPage() {
  return (
    <div data-theme="fd" style={{ fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", background: '#FFFFFF', color: '#14213D' }}>
      <JsonLd nodes={[
        webPage({
          path: '/demo', name: TITLE, description: DESC, type: 'CollectionPage',
          extra: { mainEntity: { '@type': 'ItemList', itemListElement: demos.map((d, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'WebSite', name: `${d.name} (${d.label} ${d.sub} 데모)`, url: abs(`/${d.slug}`), description: d.desc } })) } },
        }),
        breadcrumb([{ name: '데모', path: '/demo' }]),
      ]} />
      <FdHeader active="demo" />

      {/* Hero */}
      <section style={{ padding: 'clamp(56px, 7vw, 96px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 48 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 640 }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(32px, 4vw, 52px)', fontWeight: 700, letterSpacing: '-1px', lineHeight: 1.25 }}>
              8가지 테마로<br />우리 학원에 맞게
            </h1>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.75, color: '#4A5568' }}>
              각 테마는 학원의 특성에 맞게 설계되었습니다.<br />
              내용은 같고, 분위기가 다릅니다.
            </p>
          </div>

          {/* Theme cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            {demos.map((d) => (
              <div key={d.slug} style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid #E3E7EE', display: 'flex', flexDirection: 'column' }}>
                {/* Color swatch */}
                <div style={{ height: 140, background: d.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
                  <div style={{ width: 72, height: 72, borderRadius: 16, background: d.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5" aria-hidden="true">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: d.color, letterSpacing: 1, textTransform: 'uppercase' }}>{d.label}</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#14213D' }}>{d.sub}</div>
                    <div style={{ fontSize: 12, color: '#4A5568', marginTop: 2 }}>{d.fontLabel}</div>
                  </div>
                </div>
                <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>{d.name}</div>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: '#4A5568' }}>{d.desc}</p>
                  <div style={{ fontSize: 13, color: '#4A5568' }}>
                    <b style={{ color: '#14213D' }}>대상:</b> {d.target}
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Link
                      href={`/${d.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ height: 48, borderRadius: 10, background: d.color, color: '#FFFFFF', textDecoration: 'none', fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                    >
                      학원 홈 보기 →
                    </Link>
                    <Link
                      href={`/${d.slug}/admin`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ height: 44, borderRadius: 10, border: `1.5px solid ${d.color}`, color: d.color, background: '#FFFFFF', textDecoration: 'none', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                    >
                      관리자 데모 보기 →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: 'clamp(40px, 5vw, 64px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>마음에 드는 테마가 있으신가요?</h2>
          <p style={{ margin: 0, fontSize: 16, color: '#4A5568' }}>학원 정보를 입력하고 테마를 고르면 바로 홈페이지가 열립니다. 오픈일부터 3개월 무료입니다.</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link href="/start" style={{ height: 52, padding: '0 28px', borderRadius: 12, background: '#14213D', color: '#FFFFFF', textDecoration: 'none', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center' }}>
              무료로 바로 만들기
            </Link>
            <Link href="/consult" style={{ height: 52, padding: '0 28px', borderRadius: 12, border: '1px solid #D1D5DB', color: '#14213D', textDecoration: 'none', fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center' }}>
              무료 진단 받기
            </Link>
          </div>
        </div>
      </section>

      <FdFooter />
    </div>
  );
}
