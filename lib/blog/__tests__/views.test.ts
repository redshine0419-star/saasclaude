import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));
import { isBotUserAgent, kstDay } from '../views';

describe('블로그 조회수', () => {
  it('로봇은 세지 않는다', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)')).toBe(true);
    expect(isBotUserAgent('facebookexternalhit/1.1')).toBe(true);
    expect(isBotUserAgent('curl/8.0')).toBe(true);
    expect(isBotUserAgent(null)).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1')).toBe(false);
    expect(isBotUserAgent('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 SamsungBrowser/27.0')).toBe(false);
  });
  it('날짜는 한국 시간 기준', () => {
    expect(kstDay(new Date('2026-12-14T15:30:00Z')).toISOString()).toBe('2026-12-15T00:00:00.000Z');
    expect(kstDay(new Date('2026-12-14T14:59:00Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
  });
});
