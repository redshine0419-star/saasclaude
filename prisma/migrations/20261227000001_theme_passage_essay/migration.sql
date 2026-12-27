-- 테마 E 지문 분석형(영어), 테마 F 원고지형(논술). 여러 번 실행해도 안전하다.
ALTER TYPE "Theme" ADD VALUE IF NOT EXISTS 'passage';
ALTER TYPE "Theme" ADD VALUE IF NOT EXISTS 'essay';
