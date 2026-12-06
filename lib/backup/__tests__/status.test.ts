import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));
import { checkHeartbeatSecret, evaluate, parseRecord } from '../status';

describe('백업 감시', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('하트비트 비밀값이 정확히 같을 때만 받는다', () => {
    vi.stubEnv('BACKUP_HEARTBEAT_SECRET', 's3cret-value');
    expect(checkHeartbeatSecret('Bearer s3cret-value')).toBe(true);
    expect(checkHeartbeatSecret('Bearer s3cret-valuX')).toBe(false);
    expect(checkHeartbeatSecret('s3cret-value')).toBe(false);
    expect(checkHeartbeatSecret(null)).toBe(false);
  });

  it('비밀값이 설정되지 않았으면 아무것도 받지 않는다', () => {
    vi.stubEnv('BACKUP_HEARTBEAT_SECRET', '');
    expect(checkHeartbeatSecret('Bearer ')).toBe(false);
  });

  it('DB는 36시간, 사진은 8일 반 넘게 소식이 없으면 경고', () => {
    const now = new Date('2026-12-06T12:00:00Z');
    const rec = (h: number) => ({ at: new Date(now.getTime() - h * 3_600_000).toISOString(), bytes: 1, object: null });
    expect(evaluate('db', rec(30), now).stale).toBe(false);
    expect(evaluate('db', rec(40), now).stale).toBe(true);
    expect(evaluate('blob', rec(7 * 24), now).stale).toBe(false);
    expect(evaluate('blob', rec(9 * 24), now).stale).toBe(true);
    expect(evaluate('db', null, now)).toMatchObject({ stale: true, ageHours: null });
  });

  it('저장된 값이 깨져 있으면 기록 없음으로 본다', () => {
    expect(parseRecord('{"at":"2026-12-06T00:00:00Z","bytes":10,"object":"db/x.age"}')).toEqual({ at: '2026-12-06T00:00:00Z', bytes: 10, object: 'db/x.age' });
    expect(parseRecord('nope')).toBeNull();
    expect(parseRecord('{"at":"어제"}')).toBeNull();
    expect(parseRecord(null)).toBeNull();
  });
});
