-- 학원 홈페이지 검색 결과 제목 (비우면 동네 + 과목 + 학원 이름으로 자동). 여러 번 실행해도 안전하다.
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "seoTitle" TEXT;
