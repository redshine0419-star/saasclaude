import { NextResponse } from 'next/server';
import { runRetention } from '@/lib/retention';
import { BACKUP_LABEL, staleBackupsToAlert } from '@/lib/backup/status';
import { notifyOperator } from '@/lib/mail/operator';
import { pushToOperators } from '@/lib/push';

// Vercel Cron: 매일 18:00 UTC (KST 03:00) — 만료된 직원 초대·5년 지난 결제 보관 기록 삭제 (학원은 자동 삭제하지 않음)
// 함께: 백업이 너무 오래 성공하지 못했으면 운영자에게 알린다 (하루 한 번, docs/BACKUP.md)
export const maxDuration = 300;

export async function GET(req: Request) {
  const auth = req.headers.get('authorization');
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const result = await runRetention();
  console.log('[retention]', result);

  const stale = await staleBackupsToAlert().catch((e) => {
    console.error('[backup-check] 실패', e instanceof Error ? e.message : e);
    return [];
  });
  if (stale.length) {
    const rows: [string, string][] = stale.map((s) => [BACKUP_LABEL[s.kind], s.last ? `마지막 성공 ${new Date(s.last.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}` : '아직 한 번도 성공하지 않음']);
    await notifyOperator({ subject: '[더클] 백업이 멈췄습니다', heading: '백업 작업이 제때 성공하지 못했습니다', rows: [...rows, ['확인할 곳', 'GitHub › Actions의 백업 작업 기록']], linkPath: '/platform/settings', linkLabel: '백업 상태 보기' });
    await pushToOperators({ title: '백업이 멈췄습니다', body: stale.map((s) => BACKUP_LABEL[s.kind]).join(', ') + ' — GitHub Actions 기록을 확인해 주세요', url: '/platform/settings', tag: 'backup' }).catch(() => 0);
  }
  return NextResponse.json({ ok: true, ...result, staleBackups: stale.map((s) => s.kind) });
}
