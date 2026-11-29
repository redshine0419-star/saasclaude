import { prisma } from '@/lib/prisma';

/**
 * 첫 파트너 학원 모집 (2026-11-29) — 홈페이지 오픈일부터 12개월 무료, 10곳.
 * 파트너 선정은 플랫폼 › 학원 상세에서 운영자가 한다(event_claims kind='partner').
 * 남은 자리는 실제 선정 수로만 계산한다 — 부풀려 보이게 하지 않는다(표시광고법).
 */
export const PARTNER_SLOTS = 10;
export const PARTNER_FREE_MONTHS = 12;

export async function partnerCount(): Promise<number> {
  const rows = await prisma.eventClaim
    .findMany({ where: { kind: 'partner', status: 'approved' }, select: { tenantId: true }, distinct: ['tenantId'] })
    .catch(() => []);
  return rows.length;
}

export async function partnerSlotsLeft(): Promise<number> {
  return Math.max(0, PARTNER_SLOTS - (await partnerCount()));
}
