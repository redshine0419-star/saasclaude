#!/usr/bin/env node
/**
 * 더클 블로그 첫 글 초안을 한 번 넣는다 (빌드 때 실행, 실패해도 빌드는 계속).
 * - 모두 "숨김"(draft) — 운영자가 /platform/blog 에서 검토 후 공개한다
 * - platform_settings 표시가 있으면 다시 넣지 않는다 (지운 초안이 되살아나지 않게)
 * - 같은 글 주소가 이미 있으면 그 글은 건너뛴다
 */
import { createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { BLOG_DRAFTS } from './blog-drafts.mjs';

const MARKER = 'seed:blog-drafts:v1';
// 이미 들어간 초안을 새 원고로 바꾼다 — 아직 숨김이고, 본문이 처음 넣은 원고 그대로일 때만(운영자가 고친 글은 지킨다)
// v3: 5번 글(student-privacy-consent)을 운영자가 준 원고로 교체. (v2는 '저장한 적 없는 글'만 바꿔서, 고치지 않고 저장만 한 글이 빠졌다)
const UPDATES = [
  { marker: 'seed:blog-drafts:v3', slug: 'student-privacy-consent', oldBodySha256: ['34753521ef1683d2a2e823ced07882c58dfa8843b50c80157d761b47cafdecd8'] },
  // v4: 4번 글(academy-website-checklist)을 운영자가 준 원고로 교체
  { marker: 'seed:blog-drafts:v4', slug: 'academy-website-checklist', oldBodySha256: ['1bb807dcf219ece2ad8e5ce8446afbe4ed6debca64a1c4d0c065a85daee76107'] },
  // v5: 3번 글(consult-to-enrollment-5-tips)을 운영자가 준 원고로 교체 — 이 글은 처음부터 공개할 수 있는 초안이라, 본문이 처음 원고 그대로면 공개 중이어도 바꾼다
  { marker: 'seed:blog-drafts:v5', slug: 'consult-to-enrollment-5-tips', oldBodySha256: ['2fca926e6d3bc3b205223cc4fff4e484e444c689b01951e6293ced3f18ae7d73'], evenIfPublished: true },
  // v6: 1번 글(tuition-change-guide)을 운영자가 준 원고로 교체
  { marker: 'seed:blog-drafts:v6', slug: 'tuition-change-guide', oldBodySha256: ['1faeef5b8c83614a7727e353f8ac794766d4f9ddc0b9861034674ed6d7ebbfba'], evenIfPublished: true },
  // v7: 2번 글(academy-ad-message-rules)을 운영자가 준 원고로 교체
  { marker: 'seed:blog-drafts:v7', slug: 'academy-ad-message-rules', oldBodySha256: ['2f8a27baa5feaa4ab4bb1b7cfa00ecace4119930aa3a16107fde88c24b0c346b'], evenIfPublished: true },
  // v8: 2026-11-16 추가 글 중 naver-place-guide를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v8', slug: 'naver-place-guide', oldBodySha256: ['3a715f709cfe9dca6e43ac2e161e2464e3933cdd7b5cbf1d75ffebf9e291950b'] },
  // v9: level-test-result-guide를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v9', slug: 'level-test-result-guide', oldBodySha256: ['55b9ee1bbe0fed82a1d72f71a3be42dcc6ff038bdfd7ad97cf5b7cd2de6930f1'] },
  // v10: 같은 글 FAQ 출처 표기(교육부 → 교육청) 수정 — v9가 이미 돌았으면 이걸로 바꾼다
  { marker: 'seed:blog-drafts:v10', slug: 'level-test-result-guide', oldBodySha256: ['815827fea924c12ac9acc9e05b16e68a7417dbe0a2df78f230c5fb81343e0aab', '55b9ee1bbe0fed82a1d72f71a3be42dcc6ff038bdfd7ad97cf5b7cd2de6930f1'] },
  // v11: tuition-refund-rules를 운영자가 준 원고로 교체 (【확인 필요】 표시 없는 확정 원고, 아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v11', slug: 'tuition-refund-rules', oldBodySha256: ['4a1a05aeab98acec934f6f680b388032a993f177c14a4803a85fc6a005810c63'] },
  // v12: parent-sms-examples를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v12', slug: 'parent-sms-examples', oldBodySha256: ['61341504b7717deb8b68590de852f070bc21c1c146f375f303a517b9d46a80ca'] },
  // v13: 같은 글 '더클에서는' 부분을 실제 동작에 맞게 수정 — v12가 이미 돌았으면 이걸로 바꾼다
  { marker: 'seed:blog-drafts:v13', slug: 'parent-sms-examples', oldBodySha256: ['fbed7ae128a6237488e13983bfb3c0debbc6206c361247292c2832ae9da7edd8', '61341504b7717deb8b68590de852f070bc21c1c146f375f303a517b9d46a80ca'] },
  // v14: homepage-blog-instagram을 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v14', slug: 'homepage-blog-instagram', oldBodySha256: ['fb1d7afbcb0ffe0a144074a3fbd7ac56a918ae919be7f851c8b2c57e866e5ab3'] },
  // v15: monthly-parent-report를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v15', slug: 'monthly-parent-report', oldBodySha256: ['5f3838582e97b5d327c1733d16fa48df85d59f101b649af5893cf58e74e6bcc0'] },
  // v16·v17: 더클에 없는 기능 설명 수정 (광고 발송·차단 → 동의 기록만, 퇴원 시 법정 보관 → 학원이 따로 보관). 공개 중이어도 원고 그대로면 바꾼다
  { marker: 'seed:blog-drafts:v16', slug: 'academy-ad-message-rules', oldBodySha256: ['9111a9f066d6215225a72ec3844e90618792c6c27d7565bd7b6cc27dc551a150'], evenIfPublished: true },
  { marker: 'seed:blog-drafts:v17', slug: 'student-privacy-consent', oldBodySha256: ['b7886ea911760b2f93339b714ed5b7fa0da99e3ca824241c5cecf06802ed5a38'], evenIfPublished: true },
  // v18: academy-review-result-ads를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v18', slug: 'academy-review-result-ads', oldBodySha256: ['48fd6db2d944d22b7b4d7df0e6ae82f69f4a5620b9d84f651e503ccea21e6bf5'] },
  // v19: 홍보 채널 글 — 배너 위에 첫 파트너 학원 모집 안내 한 줄 (v14가 이미 돌았으면 이걸로 바꾼다)
  { marker: 'seed:blog-drafts:v19', slug: 'homepage-blog-instagram', oldBodySha256: ['d44ae95b9ec5665393a6198720feb3cce2b3785e20f4822b12eed2273550d549', 'fb1d7afbcb0ffe0a144074a3fbd7ac56a918ae919be7f851c8b2c57e866e5ab3'] },
  // v20: class-capacity-waitlist를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v20', slug: 'class-capacity-waitlist', oldBodySha256: ['fe1f2cffc61e9e24275597aae80ba2dc8cb4eb0a8866f44c72b5a014c8b2e930'] },
  // v21: attendance-makeup-class를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v21', slug: 'attendance-makeup-class', oldBodySha256: ['c362b9ceab8c9db4c49820a6893e587529c9391d1574fab5ef2edaca7b8384eb'] },
  // v22: staff-account-management를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v22', slug: 'staff-account-management', oldBodySha256: ['35f4f9f1d319ac5e39ea97c65d0fdb6ad51668b3c86ca297d7fc9ce42d659a7d'] },
  // v23: vacation-special-class를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v23', slug: 'vacation-special-class', oldBodySha256: ['cf8e9c2bb46b99c5ff9c6ffb6970c1ae4266ffc3d54f9d060d90a61f8d03f0a6'] },
  // v24: kakao-channel-academy-guide를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v24', slug: 'kakao-channel-academy-guide', oldBodySha256: ['5f944a79127e09c7d2e6cf8cda1ae41e4fd8ea18d07958ca903602776d57e05e'] },
  // v25: academy-homepage-make-guide를 운영자가 준 원고로 교체 (아직 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v25', slug: 'academy-homepage-make-guide', oldBodySha256: ['605bfab77cff9f569eacaccf34f0ffe8c3cb099d597ffc8cf9ac47145a29f0a4'] },
  // v26: academy-homepage-make-guide 원고를 블로그 문체로 다듬음 (v25 전·후 어느 원고든, 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v26', slug: 'academy-homepage-make-guide', oldBodySha256: ['9782efe4ad4f290bdc02359d380fb3d3fe09a85e2a5757d72cad3789ab85b6ea', '605bfab77cff9f569eacaccf34f0ffe8c3cb099d597ffc8cf9ac47145a29f0a4'] },
  // v27: academy-homepage-mobile를 운영자가 준 원고로 교체 (블로그 문체로 정리, 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v27', slug: 'academy-homepage-mobile', oldBodySha256: ['9874e92f417474ef4fdeb34ffa5e146e63e8f585c02d4a60db3f31e5f41d4d72'] },
  // v28: academy-homepage-search를 운영자가 준 원고로 교체 (블로그 문체로 정리, 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v28', slug: 'academy-homepage-search', oldBodySha256: ['c0604267eee741a433bb4c70935e8c7fe50a84ab12e4ff4ca0ff6b637fc0a20b'] },
  // v29: academy-homepage-main-copy를 운영자가 준 원고로 교체 (블로그 문체, 변경 이력 설명 바로잡음, 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v29', slug: 'academy-homepage-main-copy', oldBodySha256: ['e661f48c9e5f8ff38bbf94038c3d9a07c443f983a7e47dab9a606e8b8b082173'] },
  // v30: academy-homepage-photos를 운영자가 준 원고로 교체 (블로그 문체, 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v30', slug: 'academy-homepage-photos', oldBodySha256: ['f71bdeca7c8b5b7f8ab9c33c4bf597268c698418a053d85bfbee26769d693cdc'] },
  // v31·v32: 교습소 글 【확인 필요】 항목을 교육지원청·법제처 자료로 확인해 고침 (숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v31', slug: 'gyoseupso-startup-guide', oldBodySha256: ['0740d60a5b759adcae44837d56b3a3b893fba300e3df0e7cd0a67d2d4cfdc71c'] },
  { marker: 'seed:blog-drafts:v32', slug: 'gyoseupso-vs-academy', oldBodySha256: ['00fb25f879ca842c6de272d30e518136626257af7e2314a13a12fe2d7111b4f2'] },
  // v33: gyoseupso-startup-guide를 운영자가 준 원고로 교체 (블로그 문체, 숨김 초안일 때만)
  { marker: 'seed:blog-drafts:v33', slug: 'gyoseupso-startup-guide', oldBodySha256: ['735950041e7db600a94cf8034e407d4c4fe05f4c467a6e498b80ea48926c9ab8'] },
  // v34: 교습소 창업 글 사실 검토 — 처리 기한 8일 근거(교육지원청 안내), 면세사업자 등록(소득세법 제168조), 교습자 자격 표현 바로잡음
  { marker: 'seed:blog-drafts:v34', slug: 'gyoseupso-startup-guide', oldBodySha256: ['c74fc376f454aaeb4a8199d30644206f9d81fcb36d16d7f5620dfb27c909188b'] },
  // v35: 교습소와 학원 차이 글 사실 검토 — 개인과외 인원·장소·대학생 면제, 학원 정의 '같은 시간', 폐소 신고, 범죄 경력 조회
  { marker: 'seed:blog-drafts:v35', slug: 'gyoseupso-vs-academy', oldBodySha256: ['6ddd2634e997df2a16d95db37d157ee29c5ad578736eb56597e504b783e0ef35'] },
  // v36: 첫 3개월 글 사실 검토 — 할인·초과 징수, 알림 방식, 선행학습 근거
  { marker: 'seed:blog-drafts:v36', slug: 'new-academy-first-3-months', oldBodySha256: ['eb8fcf107d655312df776ca32fd10ddfea73ef266b96679a723ff1d0b87fb3cc'] },
  // v37: 학원·교습소·공부방 차이 — 운영자 원고로 교체하고 공개 (publish: 바꾼 뒤 공개 상태로)
  { marker: 'seed:blog-drafts:v37', slug: 'gyoseupso-vs-academy', oldBodySha256: ['1a122f5edb51323ed30d80d85068b0a8da1127687630799c0f6c35f6de9391bb'], publish: true },
  // v38: 신규 학원 첫 3개월 글을 운영자 원고로 교체 (공개 중인 글 — 본문이 v36 원고 그대로일 때만)
  { marker: 'seed:blog-drafts:v38', slug: 'new-academy-first-3-months', oldBodySha256: ['67851fcca9b6b8a259135dc7622d70cbb5f96422c9b3594b668d4bafa08872e0'], evenIfPublished: true },
  // v39: 신학기 모집 체크리스트 글을 운영자 원고로 교체하고 공개 (publish)
  { marker: 'seed:blog-drafts:v39', slug: 'spring-enrollment-checklist', oldBodySha256: ['95b4908d9e66b7ab02b792eb7d67ba8851acba00040ca34ba7a56290f7c370a2'], publish: true },
];
const sha = (t) => createHash('sha256').update(t.replace(/\r\n?/g, '\n').trim()).digest('hex');

if (!process.env.DATABASE_URL) {
  console.log('[seed-blog] DATABASE_URL 없음 — 건너뜀');
  process.exit(0);
}
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) });

// 나중에 추가한 초안 — 표시가 없으면 아직 없는 글 주소만 숨김으로 넣는다
const ADDITIONS = [
  { marker: 'seed:blog-drafts:add-2026-11-16', slugs: ['naver-place-guide', 'level-test-result-guide', 'tuition-refund-rules', 'parent-sms-examples', 'homepage-blog-instagram', 'monthly-parent-report'] },
  { marker: 'seed:blog-drafts:add-2026-11-25', slugs: ['academy-review-result-ads', 'class-capacity-waitlist', 'attendance-makeup-class', 'staff-account-management', 'vacation-special-class'] },
  { marker: 'seed:blog-drafts:add-2026-12-01', slugs: ['kakao-channel-academy-guide'] },
  { marker: 'seed:blog-drafts:add-2026-12-07', slugs: ['academy-homepage-make-guide', 'academy-homepage-mobile', 'academy-homepage-search', 'academy-homepage-main-copy', 'academy-homepage-photos'] },
  { marker: 'seed:blog-drafts:add-2026-12-15', slugs: ['gyoseupso-startup-guide', 'gyoseupso-vs-academy', 'new-academy-first-3-months', 'spring-enrollment-checklist', 'parent-briefing-session'] },
  { marker: 'seed:blog-drafts:add-2026-12-28', slugs: ['why-academy-homepage'] },
];

async function applyAdditions() {
  for (const a of ADDITIONS) {
    if (await prisma.platformSetting.findUnique({ where: { key: a.marker } })) continue;
    let n = 0;
    for (const slug of a.slugs) {
      const d = BLOG_DRAFTS.find((x) => x.slug === slug);
      if (!d || (await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } }))) continue;
      await prisma.blogPost.create({ data: { ...d, status: 'draft', authorEmail: 'seed@growweb.me' } });
      n++;
    }
    await prisma.platformSetting.create({ data: { key: a.marker, value: new Date().toISOString() } });
    console.log(`[seed-blog] 초안 ${n}편 추가 (숨김)`);
  }
}

async function applyUpdates() {
  for (const u of UPDATES) {
    if (await prisma.platformSetting.findUnique({ where: { key: u.marker } })) continue;
    const d = BLOG_DRAFTS.find((x) => x.slug === u.slug);
    const cur = await prisma.blogPost.findUnique({ where: { slug: u.slug }, select: { id: true, status: true, body: true, publishedAt: true } });
    if (d && cur) {
      const curSha = sha(cur.body);
      // publish: 새 원고가 들어간 글을 공개한다 (이미 공개된 글은 공개일을 그대로 둔다)
      const pub = u.publish ? { status: 'published', publishedAt: cur.publishedAt ?? new Date() } : {};
      if (curSha === sha(d.body)) {
        if (u.publish && cur.status !== 'published') await prisma.blogPost.update({ where: { id: cur.id }, data: pub });
        console.log(`[seed-blog] ${u.slug} 이미 새 원고${u.publish ? ' — 공개' : ''}`);
      }
      // 이름 변경 마이그레이션(첫등원→더클)이 먼저 돌았어도 처음 원고로 알아보게 이전 이름으로 되돌려 비교한다
      else if ((cur.status === 'draft' || u.evenIfPublished) && (u.oldBodySha256.includes(curSha) || u.oldBodySha256.includes(sha(cur.body.replace(/더클로/g, '첫등원으로').replace(/더클/g, '첫등원'))))) {
        await prisma.blogPost.update({ where: { id: cur.id }, data: { title: d.title, summary: d.summary, body: d.body, category: d.category, ...pub } });
        console.log(`[seed-blog] ${u.slug} 새 원고로 교체${u.publish ? ' — 공개' : ''}`);
      } else console.log(`[seed-blog] ${u.slug} 운영자가 고쳤거나 공개한 글 — 교체하지 않음`);
    }
    await prisma.platformSetting.create({ data: { key: u.marker, value: new Date().toISOString() } });
  }
}

async function main() {
  if (await prisma.platformSetting.findUnique({ where: { key: MARKER } })) {
    console.log('[seed-blog] 초안 이미 넣음 — 건너뜀');
    await applyUpdates();
    return applyAdditions();
  }
  let n = 0;
  for (const d of BLOG_DRAFTS) {
    if (await prisma.blogPost.findUnique({ where: { slug: d.slug }, select: { id: true } })) continue;
    await prisma.blogPost.create({ data: { ...d, status: 'draft', authorEmail: 'seed@growweb.me' } });
    n++;
  }
  await prisma.platformSetting.create({ data: { key: MARKER, value: new Date().toISOString() } });
  console.log(`[seed-blog] 초안 ${n}편 넣음 (숨김)`);
  // 처음 넣을 때는 이미 최신 원고이므로 교체 표시만 남긴다
  for (const u of [...UPDATES, ...ADDITIONS]) await prisma.platformSetting.upsert({ where: { key: u.marker }, update: {}, create: { key: u.marker, value: new Date().toISOString() } });
}

main()
  .catch((e) => console.error('[seed-blog] 실패 (빌드는 계속):', e instanceof Error ? e.message : e))
  .finally(() => prisma.$disconnect());
