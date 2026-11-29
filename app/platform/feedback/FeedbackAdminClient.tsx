'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatKstDate } from '@/lib/format-date';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, type FeedbackStatus } from '@/lib/feedback';

type Row = {
  id: string; createdAt: string; category: string; content: string; status: string; operatorNote: string | null;
  authorRole: string; pagePath: string | null; eventApplied: boolean; tenant: { name: string; slug: string }; partner: boolean;
};

const BTN: React.CSSProperties = { height: 36, padding: '0 14px', border: 'none', borderRadius: 8, background: '#1E5645', color: '#FFFFFF', font: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' };

function Item({ r }: { r: Row }) {
  const router = useRouter();
  const [status, setStatus] = useState(r.status as FeedbackStatus);
  const [note, setNote] = useState(r.operatorNote ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const dirty = status !== r.status || note.trim() !== (r.operatorNote ?? '');

  async function save() {
    setBusy(true);
    setMsg('');
    const res = await fetch(`/api/platform/feedback/${r.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, note }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) return setMsg(d?.error ?? '저장하지 못했습니다.');
    setMsg(status === 'new' ? '저장했습니다' : '저장하고 학원에 알렸습니다');
    router.refresh();
  }

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 13 }}>
        <b style={{ fontSize: 15 }}>{r.partner ? '⭐ ' : ''}{r.tenant.name}</b>
        <a href={`/${r.tenant.slug}`} target="_blank" rel="noopener noreferrer" style={{ color: '#1D3FA8' }}>growweb.me/{r.tenant.slug}</a>
        <span style={{ color: '#5A6270' }}>
          · {FEEDBACK_CATEGORIES[r.category as keyof typeof FEEDBACK_CATEGORIES] ?? r.category} · {r.authorRole === 'owner' ? '원장' : '직원'} · {formatKstDate(r.createdAt)}
          {r.eventApplied && <> · <Link href="/platform/events" style={{ color: '#8A6400', fontWeight: 700 }}>이벤트 신청 포함</Link></>}
        </span>
      </div>
      <div style={{ padding: 12, borderRadius: 8, background: '#FAF9F6', fontSize: 14, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{r.content}</div>
      {r.pagePath && <div style={{ fontSize: 12.5, color: '#8A93A0' }}>보던 화면: {r.pagePath}</div>}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(Object.keys(FEEDBACK_STATUSES) as FeedbackStatus[]).map((k) => (
          <button key={k} type="button" onClick={() => setStatus(k)} style={{ height: 32, padding: '0 12px', borderRadius: 999, border: status === k ? '2px solid #1E5645' : '1px solid #D5D0C6', background: status === k ? '#E4EEE9' : '#FFFFFF', font: 'inherit', fontSize: 13, fontWeight: status === k ? 700 : 500, cursor: 'pointer' }}>
            {FEEDBACK_STATUSES[k]}
          </button>
        ))}
      </div>
      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="학원에 보일 답변 (선택) — 예: 다음 주 업데이트에 반영할 예정입니다." style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, lineHeight: 1.6, resize: 'vertical' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button type="button" style={{ ...BTN, opacity: dirty && !busy ? 1 : 0.5 }} disabled={!dirty || busy} onClick={save}>{busy ? '저장 중…' : '저장하고 알리기'}</button>
        {msg && <span style={{ fontSize: 13, color: msg.includes('못') ? '#B42318' : '#1E5645', fontWeight: 600 }}>{msg}</span>}
      </div>
    </div>
  );
}

export function FeedbackAdminClient({ filter, counts, rows }: { filter: string; counts: Record<string, number>; rows: Row[] }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs: [string, string, number][] = [['all', '전체', total], ...(Object.keys(FEEDBACK_STATUSES) as FeedbackStatus[]).map((k): [string, string, number] => [k, FEEDBACK_STATUSES[k], counts[k] ?? 0])];
  return (
    <>
      <nav aria-label="상태" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tabs.map(([k, label, n]) => (
          <Link key={k} href={k === 'all' ? '/platform/feedback' : `/platform/feedback?s=${k}`} style={{ height: 34, padding: '0 14px', borderRadius: 999, display: 'inline-flex', alignItems: 'center', textDecoration: 'none', fontSize: 13, fontWeight: 600, background: filter === k ? '#1B2430' : '#FFFFFF', color: filter === k ? '#FFFFFF' : '#3E4652', border: '1px solid #D5D0C6' }}>
            {label} {n}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <div style={{ padding: 40, borderRadius: 12, background: '#FFFFFF', textAlign: 'center', color: '#9AA3AF' }}>의견이 없습니다.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{rows.map((r) => <Item key={r.id} r={r} />)}</div>
      )}
    </>
  );
}
