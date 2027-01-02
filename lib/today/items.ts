// 관리자 첫 화면 '오늘 할 일' — 이미 쌓이는 데이터를 건수로 모아, 원장·직원이 오늘 처리할 일만 급한 순서로 보여 준다.
// 순수 함수: 건수(TodayCounts)를 받아 보여 줄 줄(TodayItem)을 만든다. 조회는 lib/today/server.ts
// 같은 결과를 아침 알림(owner-digest)에도 쓴다 — 첫 화면 숫자와 알림 숫자가 어긋나지 않게

export type Aged = { n: number; oldest: Date | null };

export type TodayCounts = {
  newLeads: Aged; // 연락 안 한 상담 (최근 7일)
  testsToday: number; // 오늘(KST) 확정된 레벨테스트
  sms: Aged; // 보낼 때가 된 '보낼 문자'
  grading: Aged; // 제출됐지만 서술형 채점이 남은 시험
  overdue: { n: number; amount: number; period: string | null }; // 기한 지난 미납 청구서 (가장 오래된 달)
  billMissing: { period: string; n: number } | null; // 청구일이 지났는데 청구서가 없는 재원생 (수납을 쓰는 학원만)
  registrations: Aged; // 학부모 등록 링크로 들어온 승인 대기
  noConsent: number; // 개인정보 동의 기록이 없는 재원생
};

export type TodayKey = keyof TodayCounts;

export type TodayItem = {
  key: TodayKey;
  title: string;
  count: number;
  unit: string;
  detail: string | null;
  href: string;
  action: string;
  urgent: boolean;
};

const DAY = 86_400_000;

/** 가장 오래된 건이 며칠 됐는지 — 오늘 것은 굳이 말하지 않는다 */
export function ageText(oldest: Date | null, now: Date): string | null {
  if (!oldest) return null;
  const days = Math.floor((now.getTime() - oldest.getTime()) / DAY);
  if (days < 1) return null;
  return `가장 오래된 건 ${days}일 전`;
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const monthOf = (period: string) => `${Number(period.slice(5, 7))}월`;

export function buildTodayItems(c: TodayCounts, opts: { slug: string; isOwner: boolean; now: Date }): TodayItem[] {
  const base = `/${opts.slug}/admin`;
  const items: TodayItem[] = [];

  if (c.newLeads.n > 0) {
    items.push({ key: 'newLeads', title: '새 상담 연락하기', count: c.newLeads.n, unit: '건', detail: ageText(c.newLeads.oldest, opts.now), href: `${base}/leads`, action: '상담 보기', urgent: true });
  }
  if (c.testsToday > 0) {
    items.push({ key: 'testsToday', title: '오늘 레벨테스트', count: c.testsToday, unit: '명', detail: null, href: `${base}/leads`, action: '일정 보기', urgent: true });
  }
  if (c.sms.n > 0) {
    items.push({ key: 'sms', title: '학부모에게 보낼 문자', count: c.sms.n, unit: '건', detail: ageText(c.sms.oldest, opts.now), href: `${base}/sms`, action: '문자 보내기', urgent: true });
  }
  if (c.grading.n > 0) {
    items.push({ key: 'grading', title: '채점할 시험', count: c.grading.n, unit: '건', detail: ageText(c.grading.oldest, opts.now), href: `${base}/grading`, action: '채점하기', urgent: false });
  }
  if (c.overdue.n > 0) {
    const q = c.overdue.period ? `?period=${c.overdue.period}&filter=overdue` : '?filter=overdue';
    items.push({ key: 'overdue', title: '미납 교습비', count: c.overdue.n, unit: '건', detail: `합계 ${won(c.overdue.amount)}`, href: `${base}/tuition${q}`, action: '미납 보기', urgent: false });
  }
  // 청구서 만들기는 원장만 할 수 있다 — 직원에게는 보이지 않는다
  if (opts.isOwner && c.billMissing && c.billMissing.n > 0) {
    items.push({ key: 'billMissing', title: `${monthOf(c.billMissing.period)} 청구서 만들기`, count: c.billMissing.n, unit: '명', detail: '청구일이 지났습니다', href: `${base}/tuition?period=${c.billMissing.period}`, action: '청구서 만들기', urgent: false });
  }
  if (c.registrations.n > 0) {
    items.push({ key: 'registrations', title: '학부모 등록 승인', count: c.registrations.n, unit: '건', detail: ageText(c.registrations.oldest, opts.now), href: `${base}/students`, action: '승인하기', urgent: false });
  }
  if (c.noConsent > 0) {
    items.push({ key: 'noConsent', title: '동의 기록 없는 학생', count: c.noConsent, unit: '명', detail: '개인정보 동의를 받았다면 기록해 주세요', href: `${base}/students?consent=missing`, action: '기록하기', urgent: false });
  }
  return items;
}

/** 아침 알림 한 줄 요약 — "새 상담 2 · 보낼 문자 3 · 미납 1" (건·명이 섞여 있어 합계 대신 가짓수) */
const SHORT: Record<TodayKey, string> = {
  newLeads: '새 상담',
  testsToday: '오늘 테스트',
  sms: '보낼 문자',
  grading: '채점',
  overdue: '미납',
  billMissing: '청구서',
  registrations: '등록 승인',
  noConsent: '동의 기록',
};

export function todaySummary(items: TodayItem[]): { kinds: number; line: string } {
  return { kinds: items.length, line: items.map((i) => `${SHORT[i.key]} ${i.count}`).join(' · ') };
}
