import Link from 'next/link';
import { OPERATOR } from '@/lib/legal/documents';
import { BRAND_NAME } from '@/lib/brand';

export function FdFooter() {
  return (
    <footer
      style={{
        width: '100%',
        boxSizing: 'border-box',
        padding: 'clamp(40px, 5vw, 64px) clamp(20px, 4vw, 56px)',
        background: '#0E1730',
        color: '#B8C0CF',
        fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif",
        fontSize: 14,
        lineHeight: 1.9,
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 32,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="9" fill="#F5B700" />
              <circle cx="11" cy="11" r="3.5" fill="#0E1730" />
            </svg>
            <span style={{ fontSize: 20, fontWeight: 700, color: '#FFFFFF' }}>{BRAND_NAME}</span>
          </div>
          <div>동네 학원·교습소 전용 홈페이지와 상담 관리</div>
          {/* 사업자 정보(상호·대표·사업자등록번호·주소)는 2026-12 운영자 요청으로 하단에서 뺐다.
              TODO(확인 필요): 유료 결제(통신판매)를 시작하면 전자상거래법상 하단 표시가 다시 필요할 수 있다 */}
          <div style={{ marginTop: 12, color: '#8A93A8', fontSize: 12, lineHeight: 1.8 }}>
            <div>
              이메일 {OPERATOR.privacyEmail}
              {OPERATOR.mailOrderNo && <> · 통신판매업 신고 {OPERATOR.mailOrderNo}</>}
            </div>
          </div>
          <div style={{ marginTop: 8, color: '#8A93A8', fontSize: 13 }}>
            © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <Link href="/privacy" style={{ color: '#FFFFFF', textDecoration: 'none' }}>개인정보처리방침</Link>
          <Link href="/terms" style={{ color: '#B8C0CF', textDecoration: 'none' }}>이용약관</Link>
        </div>
      </div>
    </footer>
  );
}
