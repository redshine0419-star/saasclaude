'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { formatKstDate } from '@/lib/format-date';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, type FeedbackCategory } from '@/lib/feedback';
import { FEEDBACK_MIN } from '@/lib/events';

type Row = { id: string; createdAt: string; category: string; content: string; status: string; operatorNote: string | null; mine: boolean; eventApplied: boolean };
type Props = { slug: string; readOnly: boolean; eventOpen: boolean; eventMonths: number; rows: Row[] };

const card: React.CSSProperties = { background: '#FFFFFF', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 };
const STATUS_STYLE: Record<string, [string, string]> = {
  new: ['#EEEAE2', '#5A6270'],
  reviewing: ['#E6EBF8', '#1D3FA8'],
  planned: ['#FBF1CF', '#5A4A12'],
  done: ['#E4EEE9', '#1E5645'],
  onhold: ['#F3E3DC', '#8A3A1C'],
};

export function FeedbackClient({ slug, readOnly, eventOpen, eventMonths, rows }: Props) {
  const router = useRouter();
  const [category, setCategory] = useState<FeedbackCategory>('inconvenience');
  const [content, setContent] = useState('');
  const [asEvent, setAsEvent] = useState(false);
  const [from, setFrom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // 사용법 도우미 등에서 '보던 화면'을 ?from= 으로 넘겨 준다
  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get('from');
    if (f && f.startsWith(`/${slug}/admin`)) {
      const t = window.setTimeout(() => setFrom(f), 0);
      return () => window.clearTimeout(t);
    }
  }, [slug]);

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/${slug}/admin/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category, content, pagePath: from, asEvent: eventOpen && asEvent }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ ok: false, text: d.error ?? '보내지 못했습니다.' });
      setContent('');
      setAsEvent(false);
      setMsg({ ok: true, text: d.eventApplied ? `보냈습니다. '개선 제안 ${eventMonths}개월 무료' 이벤트 신청도 함께 접수되었습니다.` : d.eventNote ?? '보냈습니다. 확인 후 진행 상황을 알려 드리겠습니다. 고맙습니다!' });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: '보내지 못했습니다. 다시 시도해 주세요.' });
    } finally {
      setBusy(false);
    }
  }

  const ready = content.trim().length >= 5 && !busy && !readOnly;
  const eventLenOk = content.trim().length >= FEEDBACK_MIN;

  return (
    <>
      <section style={card} aria-labelledby="fb-new">
        <h2 id="fb-new" style={{ margin: 0, fontSize: 17 }}>새 의견</h2>
        <div role="radiogroup" aria-label="의견 종류" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(Object.keys(FEEDBACK_CATEGORIES) as FeedbackCategory[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={category === k} onClick={() => setCategory(k)} style={{ height: 38, padding: '0 14px', borderRadius: 999, border: category === k ? '2px solid #1E5645' : '1px solid #D5D0C6', background: category === k ? '#E4EEE9' : '#FFFFFF', color: '#1B2430', font: 'inherit', fontSize: 14, fontWeight: category === k ? 700 : 500, cursor: 'pointer' }}>
              {FEEDBACK_CATEGORIES[k]}
            </button>
          ))}
        </div>
        <textarea
          rows={6}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={3000}
          aria-label="의견 내용"
          placeholder={category === 'bug' ? '예: 상담 관리에서 저장을 누르면 화면이 멈춥니다. (언제, 어느 화면에서, 무엇을 눌렀는지 적어 주시면 빨리 고칠 수 있어요)' : category === 'feature' ? '예: 출결을 학부모에게 한 달에 한 번 자동으로 보내 주면 좋겠어요.' : '예: 휴대폰에서 반 시간표를 고칠 때 칸이 작아 누르기 어려워요.'}
          style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 15, lineHeight: 1.7, resize: 'vertical' }}
        />
        {from && <div style={{ fontSize: 12.5, color: '#8A93A0' }}>보던 화면도 함께 보냅니다: {from.replace(`/${slug}/admin`, '관리자') || '관리자'}</div>}
        {eventOpen && (
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: 12, borderRadius: 10, background: '#FFF7E0', fontSize: 14, lineHeight: 1.6, cursor: 'pointer' }}>
            <input type="checkbox" checked={asEvent} onChange={(e) => setAsEvent(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0 }} />
            <span>
              이 의견으로 <b>&lsquo;개선 제안 {eventMonths}개월 무료&rsquo; 이벤트</b>도 신청합니다 (여러 번 참여 가능, {FEEDBACK_MIN}자 이상)
              {asEvent && !eventLenOk && <span style={{ display: 'block', color: '#8A3A1C', fontSize: 13 }}>{FEEDBACK_MIN}자 이상 적어 주세요 ({content.trim().length}자)</span>}
            </span>
          </label>
        )}
        {msg && <div role="status" style={{ padding: '10px 12px', borderRadius: 8, fontSize: 14, fontWeight: 600, background: msg.ok ? '#E4EEE9' : '#FDECEA', color: msg.ok ? '#1E5645' : '#B42318' }}>{msg.ok ? '✓ ' : ''}{msg.text}</div>}
        <button type="button" onClick={submit} disabled={!ready} style={{ height: 46, border: 'none', borderRadius: 10, background: ready ? '#1E5645' : '#B9C4BE', color: '#FFFFFF', font: 'inherit', fontSize: 15, fontWeight: 700, cursor: ready ? 'pointer' : 'not-allowed' }}>
          {busy ? '보내는 중…' : readOnly ? '데모에서는 보낼 수 없습니다' : '의견 보내기'}
        </button>
      </section>

      <section style={card} aria-labelledby="fb-list">
        <h2 id="fb-list" style={{ margin: 0, fontSize: 17 }}>보낸 의견 ({rows.length})</h2>
        {rows.length === 0 && <div style={{ fontSize: 14, color: '#8A93A0' }}>아직 보낸 의견이 없습니다.</div>}
        {rows.map((r) => {
          const [bg, fg] = STATUS_STYLE[r.status] ?? STATUS_STYLE.new;
          return (
            <div key={r.id} style={{ padding: 14, borderRadius: 10, border: '1px solid #E2DDD2', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
                <span style={{ padding: '2px 8px', borderRadius: 6, background: bg, color: fg, fontWeight: 700 }}>{FEEDBACK_STATUSES[r.status as keyof typeof FEEDBACK_STATUSES] ?? r.status}</span>
                <span style={{ color: '#5A6270' }}>{FEEDBACK_CATEGORIES[r.category as FeedbackCategory] ?? r.category} · {formatKstDate(r.createdAt)}{r.mine ? '' : ' · 다른 직원'}{r.eventApplied ? ' · 이벤트 신청' : ''}</span>
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{r.content}</div>
              {r.operatorNote && <div style={{ fontSize: 13.5, lineHeight: 1.6, padding: '8px 10px', borderRadius: 8, background: '#F4F2EE', color: '#3E4652' }}><b>더클</b> {r.operatorNote}</div>}
            </div>
          );
        })}
      </section>
    </>
  );
}
