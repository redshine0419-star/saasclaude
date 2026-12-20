#!/usr/bin/env node
/**
 * 샘플 학원에 "실제로 운영 중인 학원"처럼 보이는 데이터를 한 번 채운다 (빌드 때 실행).
 * 대상: test2(직접 만든 테스트 학원), demo-warm·demo-result·demo-bright(더클 데모).
 *
 * - 대상 학원만 건드린다. 없으면 건너뛴다.
 * - 학원마다 platform_settings 표시가 있으면 다시 실행하지 않는다.
 * - 이미 입력된 값은 덮어쓰지 않는다 (비어 있는 칸·비어 있는 표만 채운다). 학생은 빠진 이름만 더 넣는다.
 * - 학부모·학생 번호는 모두 010-0000-xxxx(미할당 국번) — lib/messaging/send.ts가 실제 발송을 막는다.
 * - 자동 발송을 타지 않게: 테스트 예약 상담은 시간대(slot) 없이, 미등록 상담은 마케팅 동의 없이 만든다.
 * - 글·목록은 scripts/sample-content.mjs. 실패해도 빌드는 계속한다.
 */
import { randomBytes, createHmac } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { kidsContent, middleContent } from './sample-content.mjs';

const TARGETS = [
  // test2 v1: 학생 10명 / v2: 20명
  { slug: 'test2', marker: 'seed:test2:v2', kids: false },
  { slug: 'demo-warm', marker: 'seed:sample:demo-warm:v1', kids: false },
  { slug: 'demo-result', marker: 'seed:sample:demo-result:v1', kids: false },
  { slug: 'demo-bright', marker: 'seed:sample:demo-bright:v1', kids: true },
];

if (!process.env.DATABASE_URL) {
  console.log('[seed-sample] DATABASE_URL 없음 — 건너뜀');
  process.exit(0);
}
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) });

// ── 날짜 도우미 (KST 기준) ────────────────────────────────────
const KST = 9 * 3600 * 1000;
const NOW = new Date();
/** n일 전 KST hh:mm */
function at(daysAgo, hh = 15, mm = 0) {
  const k = new Date(NOW.getTime() + KST);
  const d = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - daysAgo, hh, mm) - KST;
  return new Date(d);
}
/** n일 전 날짜(UTC 자정, DB date 칼럼용) */
function day(daysAgo) {
  const k = new Date(NOW.getTime() + KST);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - daysAgo));
}
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const token = () => randomBytes(24).toString('base64url');
const phone = (n) => `010-0000-${String(n).padStart(4, '0')}`;
function hashPhone(p) {
  const secret = process.env.MESSAGING_SECRET;
  return secret ? createHmac('sha256', secret).update(p.replace(/\D/g, '')).digest('hex') : `seed-${p.replace(/\D/g, '')}`;
}
// 결정적 의사난수 (실행마다 같은 모양)
let seed = 20261027;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

async function seedAcademy({ slug, marker, kids }) {
  const tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) return console.log(`[seed-sample] ${slug} 학원 없음 — 건너뜀`);
  if (await prisma.platformSetting.findUnique({ where: { key: marker } })) return console.log(`[seed-sample] ${slug} 이미 채움 — 건너뜀`);
  seed = 20261027; // 학원마다 같은 모양

  const T = tenant.id;
  const subjects = tenant.subjects || '수학';
  const english = /영어/.test(subjects) && !/수학/.test(subjects);
  const S = kids || english ? '영어' : '수학';
  const C = kids ? kidsContent() : middleContent(S, english);
  const owner = await prisma.membership.findFirst({ where: { tenantId: T, role: 'owner' }, include: { user: true } });
  const ownerEmail = owner?.user.email ?? 'owner@growweb.me';
  const ownerName = owner?.user.name ?? '원장';
  const count = async (model) => prisma[model].count({ where: { tenantId: T } });

  // ── 1. 학원 기본 정보 (빈 칸만) ──────────────────────────────
  const fill = {};
  if (!tenant.targetGrades) fill.targetGrades = C.targetGrades;
  if (!tenant.hours) fill.hours = '평일 14:00~22:00 / 토 10:00~17:00 (일·공휴일 휴무)';
  if (!tenant.locationHeadline) fill.locationHeadline = '역에서 걸어서 5분, 상가 3층';
  if (!tenant.transitInfo) fill.transitInfo = '지하철 2호선 3번 출구 도보 5분 · 마을버스 07번 정류장 앞';
  if (!tenant.parkingInfo) fill.parkingInfo = '건물 지하 주차장 30분 무료 (상담·픽업 시)';
  if (Object.keys(fill).length) await prisma.tenant.update({ where: { id: T }, data: fill });

  // ── 2. 홈페이지 섹션: 테마의 모든 섹션 켜기 ─────────────────
  const ORDER = {
    warm: ['hero', 'quick_info', 'director', 'principles', 'classes', 'timetable', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
    result: ['hero', 'results_stats', 'exam_system', 'curriculum', 'score_cases', 'teachers', 'fees', 'faq', 'consult_form'],
    bright: ['hero', 'day_flow', 'classes', 'gallery', 'safety', 'reviews', 'faq', 'consult_form'],
  }[tenant.theme] ?? [];
  for (const [i, key] of ORDER.entries()) {
    await prisma.tenantSection.upsert({
      where: { tenantId_sectionKey: { tenantId: T, sectionKey: key } },
      create: { tenantId: T, sectionKey: key, enabled: true, sortOrder: i },
      update: { enabled: true },
    });
  }

  // 데모(가상 학원)에서만: 안심 항목 예시 — 실제 학원은 원장이 입력한 항목만 보인다 (lib/section-copy.ts)
  if (slug.startsWith('demo-') && tenant.theme === 'bright' && !tenant.sectionCopy) {
    await prisma.tenant.update({ where: { id: T }, data: { sectionCopy: { safety: { items: [
      { title: '셔틀 동승 선생님', body: '모든 노선 동승' },
      { title: '교실 CCTV', body: '녹화 운영' },
      { title: '선생님 자격', body: '성범죄 경력 조회 완료' },
    ] } } } });
  }

  // ── 3. 원장·원칙·시설·강사 ──────────────────────────────────
  if (!(await prisma.directorProfile.findUnique({ where: { tenantId: T } }))) {
    await prisma.directorProfile.create({
      data: { tenantId: T, ...C.director },
    });
  }
  if ((await count('teachingPrinciple')) === 0) {
    const ps = C.principles;
    await prisma.teachingPrinciple.createMany({ data: ps.map(([number, title, description], i) => ({ tenantId: T, number, title, description, sortOrder: i })) });
  }
  if ((await count('facility')) === 0) {
    await prisma.facility.createMany({ data: C.facilities.map((label, i) => ({ tenantId: T, label, sortOrder: i })) });
  }
  if ((await count('staffProfile')) === 0) {
    await prisma.staffProfile.createMany({
      data: C.staff.map((s, i) => ({ ...s, tenantId: T, sortOrder: i })),
    });
  }

  // ── 4. 수업·교습비·추가 비용·환불 규정 ────────────────────────
  let classes = await prisma.classItem.findMany({ where: { tenantId: T }, orderBy: { sortOrder: 'asc' } });
  if (classes.length === 0) {
    const CL = C.classes;
    for (const [i, c] of CL.entries()) await prisma.classItem.create({ data: { ...c, tenantId: T, sortOrder: i } });
    classes = await prisma.classItem.findMany({ where: { tenantId: T }, orderBy: { sortOrder: 'asc' } });
  }
  if ((await count('fee')) === 0) {
    const amounts = C.feeAmounts;
    await prisma.fee.createMany({
      data: classes.slice(0, 4).map((c, i) => ({ tenantId: T, classId: c.id, label: c.name, sessionsPerWeek: c.days.length, monthlyHours: c.days.length * 7, amount: amounts[i] ?? 320000, note: '교재비 별도' })),
    });
  }
  if ((await count('extraCost')) === 0) {
    await prisma.extraCost.createMany({ data: C.extraCosts.map((x) => ({ ...x, tenantId: T })) });
  }
  if (!(await prisma.refundPolicyText.findUnique({ where: { tenantId: T } }))) {
    await prisma.refundPolicyText.create({ data: { tenantId: T, body: '수업 시작 전: 이미 낸 교습비 전액\n총 교습시간 1/3 지나기 전: 2/3 환불\n총 교습시간 1/2 지나기 전: 1/2 환불\n총 교습시간 1/2 지난 후: 환불 없음' } });
  }

  // ── 5. 레벨테스트 시간·셔틀·FAQ ─────────────────────────────
  if ((await prisma.levelTestSlot.count({ where: { tenantId: T } })) === 0) {
    await prisma.levelTestSlot.createMany({ data: [
      { tenantId: T, weekday: 2, time: '15:00', capacity: 3 },
      { tenantId: T, weekday: 4, time: '15:00', capacity: 3 },
      { tenantId: T, weekday: 6, time: '11:00', capacity: 4 },
    ] });
  }
  if ((await count('shuttleStop')) === 0) {
    await prisma.shuttleStop.createMany({ data: C.shuttle.map(([stop, pickup, dropoff], i) => ({ tenantId: T, stop, pickup, dropoff, sortOrder: i })) });
  }
  if ((await count('faqItem')) === 0) {
    const fq = C.faq;
    await prisma.faqItem.createMany({ data: fq.map(([question, answer], i) => ({ tenantId: T, question, answer, sortOrder: i })) });
  }

  // ── 6. 소식·후기·성과 ───────────────────────────────────────
  if ((await count('post')) === 0) {
    const posts = C.posts(at);
    for (const p of posts) await prisma.post.create({ data: { tenantId: T, status: p.status ?? 'published', images: [], ...p } });
  }
  if ((await count('review')) === 0) {
    const rv = C.reviews;
    await prisma.review.createMany({ data: rv.map((r, i) => ({ tenantId: T, consentConfirmed: true, visible: true, createdAt: at(60 - i * 7), ...r })) });
  }
  if ((await count('resultStat')) === 0) {
    await prisma.resultStat.create({ data: { tenantId: T, published: true, ...C.resultStat } });
  }

  // ── 7. 문제은행·시험지 ─────────────────────────────────────
  let test = await prisma.test.findFirst({ where: { tenantId: T } });
  let qs = await prisma.question.findMany({ where: { tenantId: T } });
  if (qs.length === 0) {
    const grade = C.questionGrade;
    for (const q of C.questions) {
      await prisma.question.create({ data: { tenantId: T, subject: S, grade, points: q.points ?? (q.difficulty >= 4 ? 3 : 2), choices: q.choices ?? undefined, explanation: q.explanation ?? null, type: q.type, unit: q.unit, difficulty: q.difficulty, body: q.body, answers: q.answers } });
    }
    qs = await prisma.question.findMany({ where: { tenantId: T }, orderBy: { createdAt: 'asc' } });
  }
  if (!test && qs.length) {
    test = await prisma.test.create({ data: {
      tenantId: T, ...C.test,
      items: { create: qs.map((q, i) => ({ questionId: q.id, sortOrder: i, points: q.points })) },
    } });
  }
  const items = test ? await prisma.testItem.findMany({ where: { testId: test.id }, include: { question: true }, orderBy: { sortOrder: 'asc' } }) : [];

  // ── 8. 상담(리드)·상담 이력·동의·응시 ────────────────────────
  const LEADS = C.leads;
  const leadByName = {};
  if ((await count('lead')) === 0) {
    for (const [i, [parentName, studentGrade, school, consultType, status, ago, message, marketing, source]] of LEADS.entries()) {
      const createdAt = at(ago, 10 + (i % 8), (i * 7) % 60);
      const changed = at(Math.max(0, ago - 2), 18);
      const lead = await prisma.lead.create({ data: {
        tenantId: T, parentName, phone: phone(1001 + i), studentGrade, school, consultType, status, createdAt,
        statusChangedAt: status === 'new' ? createdAt : changed, message: message || null, source, utm: { source, medium: source === 'naver' ? 'organic' : 'social' },
        notEnrolledReason: status === 'not_enrolled' ? '시간' : null,
        testAt: status === 'test_booked' ? at(-3, 11) : null, // slot 없이 — 전날 알림 대상 아님
      } });
      leadByName[parentName] = lead;
      const ev = [{ leadId: lead.id, type: 'created', createdAt, payload: { consultType } }];
      if (status !== 'new') ev.push({ leadId: lead.id, type: 'call', createdAt: at(Math.max(0, ago - 1), 16), payload: { note: '첫 통화 — 아이 상황·희망 시간 확인' } });
      if (status !== 'new' && status !== 'contacted') ev.push({ leadId: lead.id, type: 'status_changed', createdAt: changed, payload: { from: 'contacted', to: status } });
      await prisma.leadEvent.createMany({ data: ev });
      await prisma.consent.create({ data: { tenantId: T, leadId: lead.id, type: 'privacy', grantedAt: createdAt, channel: 'web' } });
      // 미등록 상담은 마케팅 동의 없이 — 후속 메시지 자동 발송 대상이 되지 않게
      if (marketing && status !== 'not_enrolled') await prisma.consent.create({ data: { tenantId: T, leadId: lead.id, type: 'marketing', grantedAt: createdAt, channel: 'web' } });
      // 접수 안내 발송 기록 (이미 보낸 것으로만 — 대기 중인 발송은 만들지 않는다)
      await prisma.message.create({ data: { tenantId: T, leadId: lead.id, scenario: 'receipt', kind: 'info', channel: 'alimtalk', recipientHash: hashPhone(phone(1001 + i)), status: 'sent', sentAt: new Date(createdAt.getTime() + 60000), cost: 9, createdAt } });
    }
  } else {
    for (const l of await prisma.lead.findMany({ where: { tenantId: T } })) leadByName[l.parentName] = l;
  }

  // 레벨테스트 응시 (제출·채점 완료)
  const ATTEMPTS = C.attempts;
  if (test && items.length && (await prisma.testAttempt.count({ where: { tenantId: T } })) === 0) {
    for (const [name, skill, ago] of ATTEMPTS) {
      const lead = leadByName[name];
      if (!lead) continue;
      let score = 0;
      const max = items.reduce((t, it) => t + it.points, 0);
      const responses = items.map((it) => {
        const q = it.question;
        const ok = rand() < skill + (3 - q.difficulty) * 0.08;
        if (q.type === 'essay') {
          const pts = ok ? it.points : Math.max(1, Math.round(it.points * 0.5));
          score += pts;
          return { questionId: q.id, answer: C.essay.answer, correct: pts === it.points, points: pts, feedback: ok ? C.essay.good : C.essay.bad, errorType: ok ? null : C.essay.errorType, gradedBy: ownerEmail };
        }
        if (ok) score += it.points;
        const answer = q.type === 'choice' ? (ok ? q.answers[0] : String(((Number(q.answers[0]) % 5) + 1))) : ok ? q.answers[0] : kids ? 'apel' : '7';
        return { questionId: q.id, answer, correct: ok, points: ok ? it.points : 0 };
      });
      const started = at(ago, 15, 0);
      await prisma.testAttempt.create({ data: {
        tenantId: T, testId: test.id, leadId: lead.id, token: token(), status: 'submitted', startedAt: started, submittedAt: new Date(started.getTime() + 34 * 60000),
        score, maxScore: max, needsGrading: false, gradedAt: new Date(started.getTime() + 3 * 3600000), issuedBy: ownerEmail, createdAt: new Date(started.getTime() - 3600000),
        responses: { create: responses.map((r) => ({ ...r, tenantId: T })) },
      } });
    }
  }

  // ── 9. 학생부·성적·메모·출결 ────────────────────────────────
  {
    const existing = await prisma.student.findMany({ where: { tenantId: T }, select: { name: true, leadId: true } });
    const existingNames = new Set(existing.map((x) => x.name));
    const linkedLeads = new Set(existing.map((x) => x.leadId).filter(Boolean));
    const cls = (grade) => classes.find((c) => c.gradeBand === C.classFor(grade)) ?? null;
    const STU = C.students;
    const SUBJECTS_SCORE = C.scoreSubjects;
    for (const [k, [name, grade, school, parentName, leadName, skill, traits, summary, enrolledAgo]] of STU.entries()) {
      if (existingNames.has(name)) continue;
      const found = leadName ? leadByName[leadName] : null;
      const lead = found && !linkedLeads.has(found.id) ? found : null;
      const c = cls(grade);
      const st = await prisma.student.create({ data: {
        tenantId: T, name, grade, school, classId: c?.id ?? null, status: 'active', enrolledAt: day(enrolledAgo),
        parentName, parentPhone: lead?.phone ?? phone(2001 + k), studentPhone: k % 3 === 0 ? phone(3001 + k) : null,
        traits, summary, leadId: lead?.id ?? null, createdBy: ownerEmail,
        consentAt: day(enrolledAgo), consentMethod: k % 4 === 3 ? 'electronic' : 'written',
      } });
      // 성적: 학교 내신(1학기 중간·기말, 2학기 중간) + 학원 단원평가(매달)
      const scores = [];
      const sp = (base) => Math.max(35, Math.min(100, Math.round(base * 100 + (rand() - 0.5) * 14)));
      if (C.hasSchoolExams(grade)) {
        const exams = [['1학기 중간고사', 182], ['1학기 기말고사', 118], ['2학기 중간고사', 12]];
        for (const [label, ago] of exams) {
          if (ago > enrolledAgo + 200) continue;
          for (const sub of SUBJECTS_SCORE) {
            const growth = ago < enrolledAgo ? (enrolledAgo - ago) / 400 : 0;
            const score = sp(skill + growth - (sub === S ? 0 : -0.03));
            scores.push({ kind: 'school', examDate: day(ago), label, subject: sub, score, maxScore: 100, rankGrade: score >= 90 ? 1 : score >= 80 ? 2 : score >= 70 ? 3 : 4 });
          }
        }
      }
      for (const [m, ago] of [[0, Math.min(enrolledAgo - 7, 150)], [1, Math.min(enrolledAgo - 7, 90)], [2, Math.min(enrolledAgo - 7, 60)], [3, 32], [4, 4]]) {
        if (ago < 0 || ago > enrolledAgo) continue;
        scores.push({ kind: 'academy', examDate: day(ago), label: C.academyTestLabel(m), subject: S, score: sp(skill + m * 0.02), maxScore: 100, rankGrade: null, memo: m === 4 && skill < 0.65 ? C.academyMemo : null });
      }
      const mock = C.mockFor(grade);
      if (mock) scores.push({ kind: 'mock', examDate: day(20), label: mock, subject: S, score: sp(skill - 0.05), maxScore: 100, rankGrade: skill > 0.78 ? 2 : 3, percentile: Math.round(skill * 100) });
      if (scores.length) await prisma.studentScore.createMany({ data: scores.map((x) => ({ ...x, tenantId: T, studentId: st.id, createdBy: ownerEmail })) });

      // 관찰 메모
      const NOTES = C.notes(traits);
      const n = 1 + (k % 4);
      await prisma.studentNote.createMany({ data: NOTES.slice(0, n).map(([kind, body, ago]) => ({ tenantId: T, studentId: st.id, kind, body, authorEmail: ownerEmail, authorName: ownerName, createdAt: at(ago + (k * 3) % 9, 21) })) });

      // 최근 6주 출결 (반 수업 요일만)
      if (c) {
        const att = [];
        for (let ago = 41; ago >= 0; ago--) {
          const d = day(ago);
          if (!c.days.includes(WEEKDAY[d.getUTCDay()]) || ago > enrolledAgo) continue;
          const r = rand();
          const status = r < 0.86 ? 'present' : r < 0.93 ? 'late' : r < 0.97 ? 'absent' : 'excused';
          att.push({ tenantId: T, studentId: st.id, date: d, status, note: status === 'late' ? pick(C.lateNotes) : status === 'absent' ? '병결' : status === 'excused' ? '가족 행사' : null, checkedBy: ownerEmail });
        }
        if (att.length) await prisma.attendance.createMany({ data: att, skipDuplicates: true });
      }

      // 첫 학생에게는 지난달 학부모 리포트 1건
      if (k === 0) {
        const start = day(35), end = day(5);
        const scs = await prisma.studentScore.findMany({ where: { studentId: st.id, examDate: { gte: start, lte: end } }, orderBy: { examDate: 'asc' } });
        const ats = await prisma.attendance.findMany({ where: { studentId: st.id, date: { gte: start, lte: end } } });
        const counts = { present: 0, late: 0, absent: 0, excused: 0 };
        for (const a of ats) counts[a.status]++;
        const comment = C.reportComment(name.slice(1));
        await prisma.studentReport.create({ data: {
          tenantId: T, studentId: st.id, token: token(), periodStart: start, periodEnd: end, comment, createdBy: ownerEmail,
          expiresAt: new Date(NOW.getTime() + 25 * 86400000), viewCount: 3, lastViewedAt: at(2, 21), createdAt: at(5, 20),
          snapshot: {
            v: 1,
            academy: { name: tenant.name, slug: tenant.slug, phone: tenant.phone, kakaoChannelUrl: tenant.kakaoChannelUrl },
            student: { name, grade, className: c?.name ?? null },
            period: { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) },
            scores: scs.map((s) => ({ examDate: s.examDate.toISOString().slice(0, 10), kind: s.kind, label: s.label, subject: s.subject, score: s.score, maxScore: s.maxScore, rankGrade: s.rankGrade })),
            attendance: { total: ats.length, counts, rate: ats.length ? Math.round(((counts.present + counts.late) / ats.length) * 100) : null },
            comment,
          },
        } });
      }
    }
  }

  await prisma.platformSetting.create({ data: { key: marker, value: NOW.toISOString() } });
  console.log(`[seed-sample] ${slug} 샘플 데이터 채움 완료`);
}

// ── 데모 화면 시안(2026-11) — 사진·메인 문구·섹션 순서 ─────────────────────
// 사진은 Unsplash 무료 이미지 주소. 학원 데이터가 아니라 데모 연출용이다.
// 새 학원 기본 사진(lib/sample-photos.ts)과 같은 사진이다 — 바꿀 때 함께 바꾼다.
// 메인 사진 배열: 0번은 첫 화면, 1번부터는 섹션 옆 사진(마지막 장은 오시는 길)로 쓰인다.
const U = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;
const LOOKS = [
  {
    slug: 'demo-warm',
    marker: 'seed:look:demo-warm:v1',
    tenant: {
      heroBadge: '수학의 기본부터 단단하게',
      heroTitle: '소수 정예로,\n원장이 직접 가르칩니다',
      heroSubtitle: '수학 내신 대비부터 기초까지. 레벨테스트로 아이 수준을 먼저 확인하고, 맞는 반을 정해 드립니다.',
      heroPhotos: [U('photo-1434030216411-0b793f4b4173', 1400), U('photo-1509062522246-3755977927d7'), U('photo-1503676260728-1c00da094a0b', 900), U('photo-1562774053-701939374585')],
    },
    classPhotos: [U('photo-1497633762265-9d179a990aa6', 700), U('photo-1453738773917-9c3eff1db985', 700), U('photo-1509228468518-180dd4864904', 700), U('photo-1503676260728-1c00da094a0b', 700)],
    postPhotos: [U('photo-1509062522246-3755977927d7', 1000), U('photo-1434030216411-0b793f4b4173', 900), U('photo-1497633762265-9d179a990aa6', 900)],
    sections: ['hero', 'quick_info', 'director', 'principles', 'classes', 'timetable', 'fees', 'reviews', 'news', 'faq', 'consult_form', 'location'],
  },
  {
    slug: 'demo-result',
    marker: 'seed:look:demo-result:v1',
    tenant: {
      accentColor: '#3159D9',
      heroBadge: 'MIDDLE & HIGH SCHOOL MATH · SEOCHO',
      heroTitle: '지난 학기 성과를\n숫자로 보여드립니다.',
      heroSubtitle: '학교별 기출과 출제 경향을 시험 전부터 반복합니다. 공부한 시간보다 달라진 결과로 수업을 증명합니다.',
      heroPhotos: [U('photo-1434030216411-0b793f4b4173'), U('photo-1509062522246-3755977927d7'), U('photo-1453738773917-9c3eff1db985', 500), U('photo-1434648957308-5e6a859697e8', 500), U('photo-1562774053-701939374585')],
    },
    staffPhotos: [U('photo-1551836022-d5d88e9218df', 700), U('photo-1509062522246-3755977927d7', 700), U('photo-1521737711867-e3b97375f902', 700)],
    sections: ['hero', 'director', 'results_stats', 'exam_system', 'curriculum', 'score_cases', 'teachers', 'fees', 'faq', 'consult_form', 'location'],
  },
  {
    slug: 'demo-bright',
    marker: 'seed:look:demo-bright:v1',
    tenant: {
      heroBadge: '작은 성공이 쌓이는 시간',
      heroTitle: '영어가 재밌어지는\n우리 동네 첫 학원',
      heroSubtitle: '말하기로 시작하는 수업. 아이가 먼저 “오늘 학원 가?” 하고 묻는 곳이 되고 싶습니다.',
      heroPhotos: [U('photo-1509062522246-3755977927d7', 1000), U('photo-1503676260728-1c00da094a0b', 700), U('photo-1503454537195-1dcabb73ffb9', 700), U('photo-1562774053-701939374585')],
    },
    gallery: [
      { title: '함께 배우는 교실', image: U('photo-1509062522246-3755977927d7', 1000) },
      { title: '집중하는 시간', image: U('photo-1427504494785-3a9ca7044f45', 700) },
      { title: '즐거운 영어 활동', image: U('photo-1503454537195-1dcabb73ffb9', 700) },
    ],
    sections: ['hero', 'director', 'day_flow', 'classes', 'gallery', 'safety', 'reviews', 'faq', 'consult_form', 'location'],
  },
];

async function seedLook(look) {
  const tenant = await prisma.tenant.findUnique({ where: { slug: look.slug }, select: { id: true } });
  if (!tenant) return;
  if (await prisma.platformSetting.findUnique({ where: { key: look.marker } })) return console.log(`[seed-sample] ${look.slug} 화면 시안 이미 적용 — 건너뜀`);
  const T = tenant.id;
  await prisma.tenant.update({ where: { id: T }, data: look.tenant });
  if (look.classPhotos) {
    const classes = await prisma.classItem.findMany({ where: { tenantId: T }, orderBy: { sortOrder: 'asc' }, select: { id: true, photo: true } });
    for (const [i, c] of classes.entries()) {
      if (!c.photo && look.classPhotos[i]) await prisma.classItem.update({ where: { id: c.id }, data: { photo: look.classPhotos[i] } });
    }
  }
  if (look.postPhotos) {
    const posts = await prisma.post.findMany({ where: { tenantId: T, status: 'published' }, orderBy: { publishedAt: 'desc' }, take: look.postPhotos.length, select: { id: true, images: true } });
    for (const [i, p] of posts.entries()) {
      if (p.images.length === 0) await prisma.post.update({ where: { id: p.id }, data: { images: [look.postPhotos[i]] } });
    }
  }
  if (look.staffPhotos) {
    const staff = await prisma.staffProfile.findMany({ where: { tenantId: T }, orderBy: { sortOrder: 'asc' }, select: { id: true, photo: true } });
    for (const [i, st] of staff.entries()) {
      if (!st.photo && look.staffPhotos[i]) await prisma.staffProfile.update({ where: { id: st.id }, data: { photo: look.staffPhotos[i] } });
    }
  }
  if (look.gallery) {
    // 갤러리 글이 모자라면 채우고, 사진 없는 갤러리 글에 사진을 붙인다
    const gallery = await prisma.post.findMany({ where: { tenantId: T, category: 'gallery', status: 'published' }, orderBy: { publishedAt: 'desc' }, select: { id: true, images: true } });
    for (const [i, g] of look.gallery.entries()) {
      const existing = gallery[i];
      if (existing) {
        if (existing.images.length === 0) await prisma.post.update({ where: { id: existing.id }, data: { images: [g.image] } });
      } else {
        await prisma.post.create({ data: { tenantId: T, category: 'gallery', status: 'published', title: g.title, body: `${g.title} — 수업 사진`, images: [g.image], publishedAt: at(20 + i * 5, 18) } });
      }
    }
  }
  await prisma.tenantSection.deleteMany({ where: { tenantId: T } });
  await prisma.tenantSection.createMany({ data: look.sections.map((k, i) => ({ tenantId: T, sectionKey: k, enabled: true, sortOrder: i })) });
  await prisma.platformSetting.create({ data: { key: look.marker, value: NOW.toISOString() } });
  console.log(`[seed-sample] ${look.slug} 화면 시안 적용`);
}

// ── 데모 자료실 (홈페이지 공개 자료) — 파일은 public/demo-files ──────────
const F = (file, name, size) => ({ url: `/demo-files/${file}`, name, size, type: file.endsWith('.png') ? 'image/png' : 'application/pdf' });
const RESOURCES = [
  {
    slug: 'demo-warm',
    marker: 'seed:resources:demo-warm:v1',
    items: [
      { title: '겨울방학 특강 안내문', pinned: true, daysAgo: 1, body: '겨울방학 특강 일정과 반 구성 안내입니다.\n신청서를 내려받아 작성한 뒤 사진으로 보내 주시거나, 홈페이지 상담 신청으로 남겨 주세요.', files: [F('warm-winter.pdf', '겨울방학_특강_안내문.pdf', 110601), F('warm-form.pdf', '겨울방학_특강_신청서.pdf', 116016)] },
      { title: '11월 수업 시간표', daysAgo: 6, body: '11월 반별 수업 시간표입니다. 보강·클리닉은 금요일 17시에 진행합니다.', files: [F('warm-timetable.png', '11월_수업_시간표.png', 21651)] },
      { title: '중2 2학기 기말 대비 핵심 유형 프린트', daysAgo: 12, body: '기말고사 전 꼭 풀어 볼 핵심 유형 6문항입니다. 풀이는 수업 시간에 함께 봅니다.', files: [F('warm-print.pdf', '중2_기말대비_핵심유형.pdf', 238234)] },
    ],
  },
  {
    slug: 'demo-result',
    marker: 'seed:resources:demo-result:v1',
    items: [
      { title: '겨울 내신 대비 5주 일정', pinned: true, daysAgo: 2, body: '12월 22일부터 시작하는 겨울 내신 대비 일정입니다.', files: [F('result-schedule.png', '겨울_내신대비_일정.png', 25221)] },
      { title: '겨울 학부모 설명회 자료', daysAgo: 5, body: '설명회에 오지 못하신 학부모님을 위해 자료를 올려 드립니다.', files: [F('result-briefing.pdf', '겨울_학부모설명회_자료.pdf', 131481)] },
      { title: '모의고사 오답 분석 양식', daysAgo: 14, body: '모의고사가 끝나면 이 양식으로 오답을 정리해 오세요. 다음 수업 클리닉에서 함께 봅니다.', files: [F('result-wrongnote.pdf', '모의고사_오답분석_양식.pdf', 182170)] },
    ],
  },
  {
    slug: 'demo-bright',
    marker: 'seed:resources:demo-bright:v1',
    items: [
      { title: '겨울 영어캠프 안내', pinned: true, daysAgo: 1, body: '1월 5일부터 3주 동안 열리는 겨울 영어캠프 안내입니다. 하루 일정과 준비물을 확인해 주세요.', files: [F('bright-camp.pdf', '겨울_영어캠프_안내.pdf', 109959)] },
      { title: '셔틀 운행 시간표', daysAgo: 4, body: '12월부터 바뀐 셔틀 운행 시간입니다.', files: [F('bright-shuttle.png', '셔틀_운행_시간표.png', 24272)] },
      { title: '12월 파닉스 활동지', daysAgo: 9, body: '집에서 아이와 함께 소리 내어 읽고 따라 써 보세요.', files: [F('bright-phonics.pdf', '12월_파닉스_활동지.pdf', 148169)] },
    ],
  },
];

async function seedResources({ slug, marker, items }) {
  const tenant = await prisma.tenant.findUnique({ where: { slug }, select: { id: true } });
  if (!tenant) return;
  if (await prisma.platformSetting.findUnique({ where: { key: marker } })) return console.log(`[seed-sample] ${slug} 자료실 이미 채움 — 건너뜀`);
  // 관리자에서 이미 자료를 올렸으면 건드리지 않는다
  if ((await prisma.resource.count({ where: { tenantId: tenant.id } })) === 0) {
    for (const r of items) {
      const created = at(r.daysAgo, 17);
      await prisma.resource.create({
        data: { tenantId: tenant.id, title: r.title, body: r.body, files: r.files, visibility: 'public', pinned: !!r.pinned, shareToken: randomBytes(18).toString('base64url'), authorEmail: 'demo@growweb.me', createdAt: created },
      });
    }
    console.log(`[seed-sample] ${slug} 자료실 ${items.length}건 채움`);
  }
  await prisma.platformSetting.create({ data: { key: marker, value: NOW.toISOString() } });
}

// ── 데모 3곳 메인에 원장 소개 켜기 (2026-11-23) — 이미 화면 시안을 적용한 DB에도 한 번만 ──
const DEMO_DIRECTOR = { marker: 'seed:demo-director:v1', demos: [
  { slug: 'demo-warm', after: 'quick_info' },
  { slug: 'demo-result', after: 'hero' },
  { slug: 'demo-bright', after: 'hero' },
] };

async function seedDemoDirector() {
  if (await prisma.platformSetting.findUnique({ where: { key: DEMO_DIRECTOR.marker } })) return console.log('[seed-sample] 데모 원장 소개 이미 켬 — 건너뜀');
  for (const d of DEMO_DIRECTOR.demos) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: d.slug }, select: { id: true } });
    if (!tenant) continue;
    const T = tenant.id;
    if (!(await prisma.directorProfile.findUnique({ where: { tenantId: T } }))) continue; // 원장 정보가 없으면 켜도 안 보인다
    const rows = await prisma.tenantSection.findMany({ where: { tenantId: T }, orderBy: { sortOrder: 'asc' } });
    if (rows.some((r) => r.sectionKey === 'director' && r.enabled)) continue;
    const keys = rows.filter((r) => r.sectionKey !== 'director').map((r) => ({ key: r.sectionKey, enabled: r.enabled }));
    const at = keys.findIndex((r) => r.key === d.after);
    keys.splice(at >= 0 ? at + 1 : 1, 0, { key: 'director', enabled: true });
    await prisma.$transaction(keys.map((r, i) => prisma.tenantSection.upsert({
      where: { tenantId_sectionKey: { tenantId: T, sectionKey: r.key } },
      update: { enabled: r.enabled, sortOrder: i },
      create: { tenantId: T, sectionKey: r.key, enabled: r.enabled, sortOrder: i },
    })));
    console.log(`[seed-sample] ${d.slug} 메인에 원장 소개 켬`);
  }
  await prisma.platformSetting.create({ data: { key: DEMO_DIRECTOR.marker, value: NOW.toISOString() } });
}

// 레벨테스트 문제 10개 + 시험지 1개만 넣는다 (운영자 요청, 2026-12). 학원 과목·대상 학년을 보고 고른다.
// 이미 만든 문제·시험지는 건드리지 않고 새로 더한다. 표시가 있으면 다시 넣지 않는다.
const LEVEL_TESTS = [{ slug: 'test01', marker: 'seed:leveltest:test01:v1' }];

async function seedLevelTest({ slug, marker }) {
  const tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) return console.log(`[seed-sample] ${slug} 학원 없음 — 레벨테스트 건너뜀`);
  if (await prisma.platformSetting.findUnique({ where: { key: marker } })) return;
  const T = tenant.id;
  const subjects = tenant.subjects || '수학';
  const grades = tenant.targetGrades || '';
  const english = /영어/.test(subjects) && !/수학/.test(subjects);
  const kids = english && /초|유|세/.test(grades) && !/중|고/.test(grades);
  const S = english ? '영어' : '수학';
  const C = kids ? kidsContent() : middleContent(S, english);
  const ids = [];
  for (const q of C.questions) {
    const row = await prisma.question.create({ data: { tenantId: T, subject: S, grade: C.questionGrade, points: q.points ?? (q.difficulty >= 4 ? 3 : 2), choices: q.choices ?? undefined, explanation: q.explanation ?? null, type: q.type, unit: q.unit, difficulty: q.difficulty, body: q.body, answers: q.answers } });
    ids.push(row);
  }
  await prisma.test.create({ data: { tenantId: T, ...C.test, items: { create: ids.map((q, i) => ({ questionId: q.id, sortOrder: i, points: q.points })) } } });
  await prisma.platformSetting.create({ data: { key: marker, value: new Date().toISOString() } });
  console.log(`[seed-sample] ${slug} 레벨테스트 문제 ${ids.length}개·시험지 1개 추가 (${S} ${C.questionGrade})`);
}

// 요금 변경(2026-12-20): 플랫폼 설정에 예전 금액이 들어 있어도 새 금액으로 한 번만 맞춘다. 그 뒤 운영자가 바꾼 값은 건드리지 않는다
async function seedPriceChange() {
  const marker = 'seed:price:2026-12-20';
  if (await prisma.platformSetting.findUnique({ where: { key: marker } })) return;
  for (const [key, value] of [['price_tier_standard', '12000'], ['price_tier_plus', '30000']]) {
    await prisma.platformSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await prisma.platformSetting.create({ data: { key: marker, value: new Date().toISOString() } });
  console.log('[seed-sample] 요금 설정: 스탠다드 12,000원 · 플러스 30,000원');
}

async function main() {
  try {
    await seedPriceChange();
  } catch (e) {
    console.error('[seed-sample] 요금 설정 실패 (빌드는 계속):', e instanceof Error ? e.message : e);
  }
  for (const t of TARGETS) {
    try {
      await seedAcademy(t);
    } catch (e) {
      console.error(`[seed-sample] ${t.slug} 실패 (빌드는 계속):`, e instanceof Error ? e.message : e);
    }
  }
  for (const look of LOOKS) {
    try {
      await seedLook(look);
    } catch (e) {
      console.error(`[seed-sample] ${look.slug} 화면 시안 실패 (빌드는 계속):`, e instanceof Error ? e.message : e);
    }
  }
  try {
    await seedDemoDirector();
  } catch (e) {
    console.error('[seed-sample] 데모 원장 소개 실패 (빌드는 계속):', e instanceof Error ? e.message : e);
  }
  for (const l of LEVEL_TESTS) {
    try {
      await seedLevelTest(l);
    } catch (e) {
      console.error(`[seed-sample] ${l.slug} 레벨테스트 실패 (빌드는 계속):`, e instanceof Error ? e.message : e);
    }
  }
  for (const r of RESOURCES) {
    try {
      await seedResources(r);
    } catch (e) {
      console.error(`[seed-sample] ${r.slug} 자료실 실패 (빌드는 계속):`, e instanceof Error ? e.message : e);
    }
  }
}

main().finally(() => prisma.$disconnect());
