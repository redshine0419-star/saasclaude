import { timingSafeEqual } from 'node:crypto';
import { prisma } from '@/lib/prisma';

/**
 * 백업 감시 (docs/BACKUP.md).
 * GitHub Actions 백업 작업이 끝나면 /api/backup/heartbeat 로 성공을 알리고, 여기서 마지막 성공 시각을 platform_settings에 남긴다.
 * 매일 크론이 너무 오래 성공 소식이 없으면 운영자에게 알린다.
 * 백업 파일 자체는 이 앱이 만들지도 읽지도 않는다 — 암호화된 채 Cloudflare R2에만 있다.
 */

export type BackupKind = 'db' | 'blob';
export const BACKUP_KINDS: BackupKind[] = ['db', 'blob'];
export const BACKUP_LABEL: Record<BackupKind, string> = { db: 'DB (매일)', blob: '사진·파일 (매주)' };
/** 이 시간(시간 단위)보다 오래 성공 소식이 없으면 경고 */
export const BACKUP_MAX_AGE_HOURS: Record<BackupKind, number> = { db: 36, blob: 8 * 24 + 12 };
/** 백업 보관 기간 — R2 수명 주기 규칙·작업의 정리 단계와 같아야 한다 */
export const BACKUP_RETENTION_DAYS = 30;

const key = (k: BackupKind) => `backup:last:${k}`;
const alertKey = (k: BackupKind) => `backup:alerted:${k}`;

export type BackupRecord = { at: string; bytes: number | null; object: string | null };
export type BackupState = { kind: BackupKind; last: BackupRecord | null; stale: boolean; ageHours: number | null };

/** 하트비트 비밀값이 있어야 백업이 설정된 것으로 본다 */
export function backupConfigured(): boolean {
  return !!process.env.BACKUP_HEARTBEAT_SECRET;
}

export function checkHeartbeatSecret(header: string | null): boolean {
  const secret = process.env.BACKUP_HEARTBEAT_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parseRecord(v: string | null | undefined): BackupRecord | null {
  if (!v) return null;
  try {
    const o = JSON.parse(v) as Partial<BackupRecord>;
    return typeof o.at === 'string' && !Number.isNaN(Date.parse(o.at)) ? { at: o.at, bytes: typeof o.bytes === 'number' ? o.bytes : null, object: typeof o.object === 'string' ? o.object : null } : null;
  } catch {
    return null;
  }
}

export function evaluate(kind: BackupKind, last: BackupRecord | null, now = new Date()): BackupState {
  if (!last) return { kind, last, stale: true, ageHours: null };
  const ageHours = (now.getTime() - Date.parse(last.at)) / 3_600_000;
  return { kind, last, stale: ageHours > BACKUP_MAX_AGE_HOURS[kind], ageHours };
}

export async function recordBackup(kind: BackupKind, info: { bytes?: unknown; object?: unknown }): Promise<void> {
  const rec: BackupRecord = {
    at: new Date().toISOString(),
    bytes: typeof info.bytes === 'number' && Number.isFinite(info.bytes) ? Math.round(info.bytes) : null,
    // 파일 경로만 남긴다 (예: db/2026/12/06/...). 이상한 값은 버린다
    object: typeof info.object === 'string' && /^[\w./-]{1,200}$/.test(info.object) ? info.object : null,
  };
  const value = JSON.stringify(rec);
  await prisma.platformSetting.upsert({ where: { key: key(kind) }, update: { value }, create: { key: key(kind), value } });
  // 다시 성공했으니 다음 실패 때 또 알릴 수 있게 한다
  await prisma.platformSetting.deleteMany({ where: { key: alertKey(kind) } });
}

export async function backupStatus(now = new Date()): Promise<BackupState[]> {
  const rows = await prisma.platformSetting.findMany({ where: { key: { in: BACKUP_KINDS.map(key) } } });
  return BACKUP_KINDS.map((k) => evaluate(k, parseRecord(rows.find((r) => r.key === key(k))?.value), now));
}

/** 오래된 백업이 있으면 하루 한 번만 알릴 목록을 돌려주고, 알린 날을 기록한다 */
export async function staleBackupsToAlert(now = new Date()): Promise<BackupState[]> {
  if (!backupConfigured()) return [];
  const today = now.toISOString().slice(0, 10);
  const out: BackupState[] = [];
  for (const s of await backupStatus(now)) {
    if (!s.stale) continue;
    const prev = await prisma.platformSetting.findUnique({ where: { key: alertKey(s.kind) } });
    if (prev?.value === today) continue;
    await prisma.platformSetting.upsert({ where: { key: alertKey(s.kind) }, update: { value: today }, create: { key: alertKey(s.kind), value: today } });
    out.push(s);
  }
  return out;
}
