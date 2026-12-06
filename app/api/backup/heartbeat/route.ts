import { NextRequest, NextResponse } from 'next/server';
import { checkHeartbeatSecret, recordBackup } from '@/lib/backup/status';

/**
 * POST /api/backup/heartbeat { kind: 'db' | 'blob', bytes, object } — GitHub Actions 백업 작업이 성공하면 부른다.
 * Authorization: Bearer BACKUP_HEARTBEAT_SECRET. 성공 시각만 남긴다 (docs/BACKUP.md).
 */
export async function POST(req: NextRequest) {
  if (!checkHeartbeatSecret(req.headers.get('authorization'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { kind?: unknown; bytes?: unknown; object?: unknown } | null;
  const kind = body?.kind === 'db' || body?.kind === 'blob' ? body.kind : null;
  if (!kind) return NextResponse.json({ error: 'kind must be db or blob' }, { status: 400 });
  await recordBackup(kind, { bytes: body?.bytes, object: body?.object });
  return NextResponse.json({ ok: true });
}
