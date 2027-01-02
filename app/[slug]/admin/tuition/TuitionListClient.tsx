'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { INVOICE_STATE_LABEL, periodLabel, shiftPeriod, type InvoiceState } from '@/lib/tuition/rules';
import { STATE_STYLE, won, card, btn, btnPrimary } from '@/lib/tuition/ui';
import { PaymentForm } from './PaymentForm';

export type TuitionRow = { id: string; studentName: string; grade: string | null; className: string | null; left: boolean; total: number; paid: number; dueDate: string; state: InvoiceState };
type Props = { slug: string; period: string; today: string; rows: TuitionRow[]; missing: number; isOwner: boolean; hasGuide: boolean; billingDay: number; dueDays: number; initialFilter?: string };

type Filter = 'all' | 'unpaid' | 'overdue' | 'paid' | 'review';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'unpaid', label: '받을 것' },
  { key: 'overdue', label: '미납' },
  { key: 'paid', label: '완납' },
  { key: 'review', label: '교습비 확인 필요' },
];
const match = (f: Filter, s: InvoiceState) =>
  f === 'all' || (f === 'unpaid' ? s === 'issued' || s === 'partial' || s === 'overdue' : s === f);

export function TuitionListClient({ slug, period, today, rows, missing, isOwner, hasGuide, billingDay, dueDays, initialFilter }: Props) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(FILTERS.find((f) => f.key === initialFilter)?.key ?? 'all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const go = (p: string) => router.push(`/${slug}/admin/tuition?period=${p}`);

  const live = rows.filter((r) => r.state !== 'waived');
  const billed = live.reduce((s, r) => s + r.total, 0);
  const received = rows.reduce((s, r) => s + r.paid, 0);
  const overdue = rows.filter((r) => r.state === 'overdue');
  const review = rows.filter((r) => r.state === 'review').length;
  const shown = rows.filter((r) => match(filter, r.state));

  async function generate() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/${slug}/admin/tuition`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ period }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMsg({ ok: true, text: `청구서 ${data.created}건을 만들었습니다.${data.needReview ? ` 그중 ${data.needReview}건은 반 교습비가 하나로 정해지지 않아 금액을 직접 골라야 합니다.` : ''}` });
        router.refresh();
      } else setMsg({ ok: false, text: data.error ?? '만들지 못했습니다.' });
    } catch {
      setMsg({ ok: false, text: '만들지 못했습니다.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" onClick={() => go(shiftPeriod(period, -1))} style={{ ...btn, padding: '0 12px' }} aria-label="이전 달">‹</button>
        <div style={{ fontSize: 18, fontWeight: 700, minWidth: 110, textAlign: 'center' }}>{periodLabel(period)}</div>
        <button type="button" onClick={() => go(shiftPeriod(period, 1))} style={{ ...btn, padding: '0 12px' }} aria-label="다음 달">›</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <Stat label="청구 합계" value={won(billed)} sub={`${live.length}명`} />
        <Stat label="받은 금액" value={won(received)} sub={billed ? `${Math.round((received / billed) * 100)}%` : ''} />
        <Stat label="미납" value={`${overdue.length}건`} sub={overdue.length ? won(overdue.reduce((s, r) => s + r.total - r.paid, 0)) : '기한 지난 것'} warn={overdue.length > 0} />
        {review > 0 && <Stat label="교습비 확인 필요" value={`${review}건`} sub="금액을 골라 주세요" warn />}
      </div>

      {(missing > 0 || rows.length === 0) && (
        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>
            {rows.length === 0 ? `${periodLabel(period)} 청구서가 아직 없습니다.` : `청구서가 없는 재원생이 ${missing}명 있습니다.`}
          </div>
          <div style={{ fontSize: 13, color: '#5A6270' }}>
            학생의 반 교습비로 청구서를 만듭니다. 납부 기한은 매월 {billingDay}일 청구, {dueDays}일 뒤입니다{isOwner ? ' (설정 › 수납에서 바꿀 수 있습니다)' : ''}. 이미 있는 청구서는 건드리지 않습니다.
          </div>
          {isOwner ? (
            <div><button type="button" onClick={generate} disabled={busy} style={btnPrimary}>{busy ? '만드는 중…' : `${periodLabel(period)} 청구서 만들기`}</button></div>
          ) : (
            <div style={{ fontSize: 13, color: '#5A6270' }}>청구서는 원장님이 만듭니다.</div>
          )}
        </div>
      )}
      {isOwner && !hasGuide && rows.length > 0 && (
        <div style={{ fontSize: 13, color: '#5A6270' }}>
          납부 안내 문자에 넣을 학원 계좌·결제 링크를 <Link href={`/${slug}/admin/settings#tuition`} style={{ color: '#1E5645' }}>설정 › 수납</Link>에 적어 두세요.
        </div>
      )}
      {msg && <div role={msg.ok ? 'status' : 'alert'} style={{ fontSize: 14, color: msg.ok ? '#1E5645' : '#B42318' }}>{msg.text}</div>}

      {rows.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {FILTERS.map((f) => (
            <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
              style={{ ...btn, height: 34, padding: '0 12px', fontSize: 13, ...(filter === f.key ? { background: '#1B2430', color: '#FFFFFF', borderColor: '#1B2430' } : {}) }}>
              {f.label} {rows.filter((r) => match(f.key, r.state)).length}
            </button>
          ))}
        </div>
      )}

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {shown.map((r) => {
          const remaining = Math.max(0, r.total - r.paid);
          const canRecord = r.state === 'issued' || r.state === 'partial' || r.state === 'overdue';
          return (
            <li key={r.id} style={{ ...card, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>
                    {r.studentName} {r.grade && <span style={{ fontWeight: 400, color: '#5A6270', fontSize: 13 }}>{r.grade}</span>}
                    {r.left && <span style={{ fontWeight: 400, color: '#B42318', fontSize: 12 }}> · 퇴원</span>}
                  </div>
                  <div style={{ fontSize: 13, color: '#5A6270' }}>{r.className ?? '반 없음'} · 기한 {r.dueDate.slice(5).replace('-', '/')}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{won(r.total)}</div>
                  {r.paid !== 0 && r.state !== 'paid' && <div style={{ fontSize: 12, color: '#5A6270' }}>받음 {won(r.paid)}</div>}
                </div>
                <span style={{ ...STATE_STYLE[r.state], fontSize: 12, fontWeight: 600, padding: '4px 8px', borderRadius: 999, whiteSpace: 'nowrap' }}>{INVOICE_STATE_LABEL[r.state]}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {canRecord && openId !== r.id && <button type="button" onClick={() => setOpenId(r.id)} style={{ ...btn, height: 36 }}>받음 기록</button>}
                <Link href={`/${slug}/admin/tuition/${r.id}`} style={{ ...btn, height: 36, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>자세히</Link>
              </div>
              {openId === r.id && (
                <PaymentForm slug={slug} invoiceId={r.id} defaultAmount={remaining} today={today}
                  onDone={() => { setOpenId(null); setMsg({ ok: true, text: `${r.studentName} 학생 납부를 기록했습니다.` }); router.refresh(); }}
                  onCancel={() => setOpenId(null)} />
              )}
            </li>
          );
        })}
      </ul>
      {rows.length > 0 && shown.length === 0 && <div style={{ fontSize: 14, color: '#5A6270' }}>해당하는 청구서가 없습니다.</div>}
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div style={{ ...card, padding: 14 }}>
      <div style={{ fontSize: 13, color: '#5A6270' }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: warn ? '#B42318' : '#1B2430', marginTop: 2 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#5A6270', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}
