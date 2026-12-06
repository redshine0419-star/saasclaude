import { BACKUP_LABEL, BACKUP_MAX_AGE_HOURS, BACKUP_RETENTION_DAYS, backupConfigured, backupStatus } from '@/lib/backup/status';

const fmt = (iso: string) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const size = (b: number | null) => (b == null ? '' : b > 1e9 ? `${(b / 1e9).toFixed(2)}GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)}MB` : `${Math.max(1, Math.round(b / 1e3))}KB`);

/** 백업 상태 — GitHub Actions 백업 작업이 보낸 마지막 성공 시각 (docs/BACKUP.md) */
export async function BackupStatusCard() {
  const configured = backupConfigured();
  const states = configured ? await backupStatus() : [];
  const bad = states.some((s) => s.stale);
  const badge = !configured ? { bg: '#FBF1CF', fg: '#7A4B00', text: '설정 전' } : bad ? { bg: '#FDECEC', fg: '#B91C1C', text: '확인 필요' } : { bg: '#E3F1EA', fg: '#1E5645', text: '정상' };
  return (
    <section style={{ background: '#FFFFFF', borderRadius: 12, padding: 20, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>백업</div>
        <span style={{ padding: '2px 10px', borderRadius: 999, background: badge.bg, color: badge.fg, fontSize: 12, fontWeight: 700 }}>{badge.text}</span>
      </div>
      {!configured ? (
        <div style={{ fontSize: 14, color: '#3A4556', lineHeight: 1.6 }}>
          별도 백업이 아직 설정되지 않았습니다. 저장소의 <code>docs/BACKUP.md</code> &lsquo;처음 설정&rsquo;대로 Cloudflare R2·GitHub 비밀값·Vercel 환경변수(<code>BACKUP_HEARTBEAT_SECRET</code>)를 넣어 주세요. 그 전까지는 Neon 시점 복구만 있습니다.
        </div>
      ) : (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
          {states.map((s) => (
            <li key={s.kind} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <b style={{ minWidth: 120 }}>{BACKUP_LABEL[s.kind]}</b>
              {s.last ? (
                <span style={{ color: s.stale ? '#B91C1C' : '#3A4556' }}>
                  마지막 성공 {fmt(s.last.at)} {size(s.last.bytes) && `· ${size(s.last.bytes)}`}
                  {s.stale && ` — ${BACKUP_MAX_AGE_HOURS[s.kind]}시간 넘게 성공하지 못했습니다`}
                </span>
              ) : (
                <span style={{ color: '#B91C1C' }}>아직 성공 기록이 없습니다. GitHub › Actions에서 이 작업을 한 번 직접 실행해 주세요.</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#5A6270', lineHeight: 1.7 }}>
        <li>DB는 매일 새벽 2시, 사진·파일은 매주 일요일 새벽에 암호화해 Cloudflare R2에 보관하고 {BACKUP_RETENTION_DAYS}일 뒤 자동 삭제합니다.</li>
        <li>복구용 비밀키는 이 서비스 어디에도 없습니다. 원장님이 따로 보관한 키로만 풀 수 있습니다.</li>
        <li>멈추면 하루 한 번 이메일·앱 알림으로 알려 드립니다. 복구 방법은 <code>docs/BACKUP.md</code>.</li>
      </ul>
    </section>
  );
}
