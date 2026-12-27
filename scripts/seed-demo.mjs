#!/usr/bin/env node
/**
 * Inserts demo tenants (demo-warm, demo-result, demo-bright, demo-note, demo-passage, demo-essay, demo-music, demo-atelier) and their
 * default sections if they don't already exist. Runs as part of the build
 * after prisma migrate deploy.
 */
import { neon } from '@neondatabase/serverless';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

const DEMOS = [
  {
    slug: 'demo-warm',
    name: '따뜻한수학학원',
    theme: 'warm',
    accentColor: '#1E5645',
    subjects: '수학',
    targetGrades: '중1~고3',
    address: '서울시 강남구 역삼동 123, 역삼빌딩 3층',
    phone: '02-1234-5678',
    hours: '평일 14:00~22:00 / 토 10:00~18:00',
    regNo: '제2024-서울강남-0001호',
    sections: ['hero', 'quick_info', 'director', 'classes', 'fees', 'reviews', 'news', 'consult_form'],
  },
  {
    slug: 'demo-result',
    name: '결과수학학원',
    theme: 'result',
    accentColor: '#1D3FA8',
    subjects: '수학',
    targetGrades: '중1~고3',
    address: '서울시 서초구 서초동 456, 서초빌딩 5층',
    phone: '02-2345-6789',
    hours: '평일 15:00~22:00 / 토 10:00~16:00',
    regNo: '제2024-서울서초-0002호',
    sections: ['hero', 'director', 'results_stats', 'exam_system', 'curriculum', 'score_cases', 'teachers', 'fees', 'consult_form'],
  },
  {
    slug: 'demo-bright',
    name: '해피영어학원',
    theme: 'bright',
    accentColor: '#0F766E',
    subjects: '영어',
    targetGrades: '7세~초6',
    address: '서울시 마포구 동교로 150, 홍대빌딩 2층',
    phone: '02-3456-7890',
    hours: '평일 14:00~20:00 / 토 10:00~14:00',
    regNo: '제2024-서울마포-0003호',
    sections: ['hero', 'director', 'day_flow', 'classes', 'gallery', 'safety', 'reviews', 'consult_form'],
  },
  {
    // 테마 D 오답 노트형 (2026-12). 수업·원장 정보가 비어 있으면 코드의 고정 샘플(DEMO_DATA_NOTE)을 보여 준다
    slug: 'demo-note',
    name: '바른수학학원',
    theme: 'note',
    accentColor: '#18223A',
    subjects: '수학',
    targetGrades: '중1~중3',
    address: '서울시 노원구 상계로 123, 상계빌딩 3층',
    phone: '02-1234-5678',
    hours: '평일 14:00~22:00 / 토 10:00~18:00',
    regNo: '제2024-서울노원-0004호',
    sections: ['hero', 'director', 'classes', 'timetable', 'fees', 'reviews', 'faq', 'consult_form', 'location'],
  },
  {
    // 테마 E 지문 분석형 (2026-12). 내용이 비어 있으면 코드의 고정 샘플(DEMO_DATA_PASSAGE)을 보여 준다
    slug: 'demo-passage',
    name: '한결영어학원',
    theme: 'passage',
    accentColor: '#1E4A8C',
    subjects: '영어',
    targetGrades: '중1~고3',
    address: '서울시 노원구 상계로 125, 한결빌딩 4층',
    phone: '02-0000-0005',
    hours: '평일 15:00~22:00 / 토 10:00~18:00',
    regNo: '0000-노원-2026',
    sections: ['hero', 'director', 'exam_system', 'classes', 'timetable', 'fees', 'score_cases', 'faq', 'consult_form', 'location'],
  },
  {
    // 테마 F 원고지형 (2026-12). 내용이 비어 있으면 코드의 고정 샘플(DEMO_DATA_ESSAY)을 보여 준다
    slug: 'demo-essay',
    name: '글담논술학원',
    theme: 'essay',
    accentColor: '#9B3B26',
    subjects: '논술·독서',
    targetGrades: '초4~중3',
    address: '서울시 노원구 상계로 127, 글담빌딩 2층',
    phone: '02-0000-0006',
    hours: '평일 14:00~20:00 / 토 10:00~14:00',
    regNo: '0000-노원-2026',
    sections: ['hero', 'director', 'principles', 'classes', 'timetable', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
  },
  {
    // 테마 G 오선지형 (2026-12). 내용이 비어 있으면 코드의 고정 샘플(DEMO_DATA_MUSIC)을 보여 준다
    slug: 'demo-music',
    name: '소리결피아노학원',
    theme: 'music',
    accentColor: '#1F4D3A',
    subjects: '피아노',
    targetGrades: '6세~초6',
    address: '서울시 노원구 상계로 131, 소리결빌딩 3층',
    phone: '02-0000-0007',
    hours: '평일 13:00~20:00 / 토 10:00~15:00',
    regNo: '0000-노원-2026',
    sections: ['hero', 'director', 'principles', 'classes', 'timetable', 'gallery', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
  },
  {
    // 테마 H 스케치북형 (2026-12). 내용이 비어 있으면 코드의 고정 샘플(DEMO_DATA_ATELIER)을 보여 준다
    slug: 'demo-atelier',
    name: '그린결미술학원',
    theme: 'atelier',
    accentColor: '#C8402A',
    subjects: '미술',
    targetGrades: '6세~중3',
    address: '서울시 노원구 상계로 133, 그린결빌딩 2층',
    phone: '02-0000-0008',
    hours: '평일 13:00~19:00 / 토 10:00~15:00',
    regNo: '0000-노원-2026',
    sections: ['hero', 'director', 'classes', 'gallery', 'day_flow', 'timetable', 'fees', 'reviews', 'faq', 'consult_form', 'location'],
  },
];

async function main() {
  // Check tenants table exists
  const tableExists = await sql`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'tenants'
    ) AS exists
  `;
  if (!tableExists[0].exists) {
    console.log('tenants table not found — skipping demo seed');
    return;
  }

  for (const demo of DEMOS) {
    // Check if already exists
    const existing = await sql`SELECT id FROM tenants WHERE slug = ${demo.slug}`;
    if (existing.length > 0) {
      console.log(`${demo.slug} already exists, skipping`);
      continue;
    }

    // Insert tenant
    const [tenant] = await sql`
      INSERT INTO tenants (
        id, slug, name, theme, "accentColor", subjects, "targetGrades",
        address, phone, hours, "regNo", status,
        "planStatus", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid()::text,
        ${demo.slug}, ${demo.name}, ${demo.theme}::"Theme",
        ${demo.accentColor}, ${demo.subjects}, ${demo.targetGrades},
        ${demo.address}, ${demo.phone}, ${demo.hours}, ${demo.regNo},
        'active', 'beta', now(), now()
      )
      RETURNING id
    `;

    // Insert sections
    for (let i = 0; i < demo.sections.length; i++) {
      await sql`
        INSERT INTO tenant_sections ("tenantId", "sectionKey", enabled, "sortOrder")
        VALUES (${tenant.id}, ${demo.sections[i]}, true, ${i})
      `;
    }

    console.log(`Created demo tenant: ${demo.slug} (id: ${tenant.id})`);
  }

  console.log('Demo seed complete.');
}

main().catch(e => {
  console.error('seed-demo error:', e.message);
  // Don't exit with error — demo seed failure shouldn't break the build
});
