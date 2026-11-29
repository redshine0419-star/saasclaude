-- 첫 파트너 학원 모집 (2026-11-29): 무료 진단 신청서에서 파트너로 신청했는지
ALTER TABLE "diagnostic_requests" ADD COLUMN IF NOT EXISTS "partnerApply" BOOLEAN NOT NULL DEFAULT false;
