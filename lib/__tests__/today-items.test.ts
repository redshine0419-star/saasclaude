import { describe, expect, it } from 'vitest';
import { ageText, buildTodayItems, todaySummary, type TodayCounts } from '../today/items';

const now = new Date('2027-01-05T03:00:00Z');
const empty: TodayCounts = {
  newLeads: { n: 0, oldest: null },
  testsToday: 0,
  sms: { n: 0, oldest: null },
  grading: { n: 0, oldest: null },
  overdue: { n: 0, amount: 0, period: null },
  billMissing: null,
  registrations: { n: 0, oldest: null },
  noConsent: 0,
};
const full: TodayCounts = {
  newLeads: { n: 2, oldest: new Date('2027-01-02T03:00:00Z') },
  testsToday: 1,
  sms: { n: 3, oldest: now },
  grading: { n: 1, oldest: null },
  overdue: { n: 4, amount: 1_200_000, period: '2026-12' },
  billMissing: { period: '2027-01', n: 9 },
  registrations: { n: 1, oldest: null },
  noConsent: 2,
};

describe('buildTodayItems', () => {
  it('할 일이 없으면 빈 목록', () => {
    expect(buildTodayItems(empty, { slug: 'a', isOwner: true, now })).toEqual([]);
  });

  it('급한 순서로 고정', () => {
    const keys = buildTodayItems(full, { slug: 'a', isOwner: true, now }).map((i) => i.key);
    expect(keys).toEqual(['newLeads', 'testsToday', 'sms', 'grading', 'overdue', 'billMissing', 'registrations', 'noConsent']);
  });

  it('직원에게는 청구서 만들기가 보이지 않는다', () => {
    const keys = buildTodayItems(full, { slug: 'a', isOwner: false, now }).map((i) => i.key);
    expect(keys).not.toContain('billMissing');
    expect(keys).toHaveLength(7);
  });

  it('0건인 줄은 감춘다', () => {
    const items = buildTodayItems({ ...empty, sms: { n: 1, oldest: null }, billMissing: { period: '2027-01', n: 0 } }, { slug: 'a', isOwner: true, now });
    expect(items.map((i) => i.key)).toEqual(['sms']);
  });

  it('링크는 그 학원 관리자 안으로', () => {
    const items = buildTodayItems(full, { slug: 'test-barun', isOwner: true, now });
    for (const i of items) expect(i.href.startsWith('/test-barun/admin/')).toBe(true);
    expect(items.find((i) => i.key === 'overdue')?.href).toBe('/test-barun/admin/tuition?period=2026-12&filter=overdue');
    expect(items.find((i) => i.key === 'billMissing')?.title).toBe('1월 청구서 만들기');
  });

  it('미납 합계 금액 표시', () => {
    expect(buildTodayItems(full, { slug: 'a', isOwner: true, now }).find((i) => i.key === 'overdue')?.detail).toBe('합계 1,200,000원');
  });
});

describe('ageText', () => {
  it('하루 안 된 것은 말하지 않는다', () => {
    expect(ageText(now, now)).toBeNull();
    expect(ageText(null, now)).toBeNull();
  });
  it('며칠 전', () => {
    expect(ageText(new Date('2027-01-02T03:00:00Z'), now)).toBe('가장 오래된 건 3일 전');
  });
});

describe('todaySummary', () => {
  it('가짓수와 한 줄 요약', () => {
    const s = todaySummary(buildTodayItems({ ...empty, newLeads: { n: 2, oldest: null }, sms: { n: 3, oldest: null }, overdue: { n: 1, amount: 300000, period: null } }, { slug: 'a', isOwner: true, now }));
    expect(s).toEqual({ kinds: 3, line: '새 상담 2 · 보낼 문자 3 · 미납 1' });
  });
});
