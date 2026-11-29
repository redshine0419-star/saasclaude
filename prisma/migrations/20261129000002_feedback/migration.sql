-- 학원 의견함 (2026-11-29): 원장·직원이 관리자에서 언제든 보내는 개선 의견. 여러 번 실행해도 안전하다.
CREATE TABLE IF NOT EXISTS "feedbacks" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenantId" TEXT NOT NULL,
    "authorEmail" TEXT NOT NULL,
    "authorRole" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "pagePath" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "operatorNote" TEXT,
    "statusChangedAt" TIMESTAMP(3),
    "eventClaimId" TEXT,
    CONSTRAINT "feedbacks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "feedbacks_tenantId_createdAt_idx" ON "feedbacks"("tenantId", "createdAt");
CREATE INDEX IF NOT EXISTS "feedbacks_status_createdAt_idx" ON "feedbacks"("status", "createdAt");
DO $$ BEGIN
  ALTER TABLE "feedbacks" ADD CONSTRAINT "feedbacks_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
