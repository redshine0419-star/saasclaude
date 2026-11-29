import Link from 'next/link';
import { PARTNER_FREE_MONTHS, PARTNER_SLOTS, partnerSlotsLeft } from '@/lib/partners';

/** 서비스 사이트 위쪽 띠 — 첫 파트너 학원 모집 (자리가 남아 있을 때만) */
export async function PartnerBanner() {
  const left = await partnerSlotsLeft();
  if (left <= 0) return null;
  return (
    <Link href="/partners" style={{ display: 'block', background: '#F5B700', color: '#14213D', textDecoration: 'none', padding: '10px clamp(16px, 4vw, 56px)', fontSize: 15, fontWeight: 700, textAlign: 'center', lineHeight: 1.5, wordBreak: 'keep-all' }}>
      🎁 첫 파트너 학원 {PARTNER_SLOTS}곳 모집 — {PARTNER_FREE_MONTHS}개월 무료 + 홈페이지 세팅 지원 <span style={{ whiteSpace: 'nowrap' }}>· {left}곳 남음 →</span>
    </Link>
  );
}
