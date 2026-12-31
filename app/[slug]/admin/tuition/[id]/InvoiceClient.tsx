'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { INVOICE_STATE_LABEL, ITEM_KIND_LABEL, PAY_METHOD_LABEL, type InvoiceState, type ItemKind, type PayMethod } from '@/lib/tuition/rules';
import { STATE_STYLE, won, card, btn, btnPrimary, input } from '@/lib/tuition/ui';
import { PaymentForm } from '../PaymentForm';

type Item = { kind: ItemKind; feeId: string | null; extraCostId: string | null; label: string; amount: number };
type Payment = { id: string; amount: number; method: PayMethod; paidAt: string; cashReceipt: boolean; memo: string | null; recordedBy: string | null };
type Ref = { id: string; label: string; amount: number };
type Props = {
  slug: string; invoiceId: string; today: string; isOwner: boolean; state: InvoiceState; waived: boolean;
  total: number; paid: number; note: string; items: Item[]; payments: Payment[]; fees: Ref[]; extras: Ref[];
};

export function InvoiceClient(p: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(p.isOwner && p.items.length === 0);
  const [items, setItems] = useState<Item[]>(p.items);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const base = `/api/${p.slug}/admin/tuition/${p.invoiceId}`;

  async function call(url: string, method: string, body?: unknown, ok?: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ ok: false, text: data.error ?? '처리하지 못했습니다.' }); return false; }
      if (ok) setMsg({ ok: true, text: ok });
      router.refresh();
      return true;
    } catch {
      setMsg({ ok: false, text: '처리하지 못했습니다.' });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const draftTotal = items.reduce((s, i) => s + (Number.isFinite(i.amount) ? i.amount : 0), 0);
  const set = (idx: number, patch: Partial<Item>) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const add = (kind: ItemKind) => {
    if (kind === 'tuition' && p.fees[0]) setItems((x) => [...x, { kind, feeId: p.fees[0].id, extraCostId: null, label: p.fees[0].label, amount: p.fees[0].amount }]);
    if (kind === 'extra' && p.extras[0]) setItems((x) => [...x, { kind, feeId: null, extraCostId: p.extras[0].id, label: p.extras[0].label, amount: p.extras[0].amount }]);
    if (kind === 'discount') setItems((x) => [...x, { kind, feeId: null, extraCostId: null, label: '할인', amount: -10000 }]);
  };

  async function saveItems() {
    if (await call(base, 'PATCH', { items }, '청구 금액을 저장했습니다.')) setEditing(false);
  }

  const remaining = Math.max(0, p.total - p.paid);
  const canRecord = !p.waived && p.items.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, flex: 1 }}>청구 항목</h2>
          <span style={{ ...STATE_STYLE[p.state], fontSize: 12, fontWeight: 600, padding: '4px 8px', borderRadius: 999 }}>{INVOICE_STATE_LABEL[p.state]}</span>
        </div>

        {!editing ? (
          <>
            {p.items.length === 0 ? (
              <div style={{ fontSize: 14, color: '#8A5A00' }}>반 교습비가 하나로 정해지지 않아 금액이 비어 있습니다. 원장님이 교습비를 골라 주세요.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <tbody>
                  {p.items.map((i, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #EEEAE3' }}>
                      <td style={{ padding: '8px 8px 8px 0', color: '#5A6270', width: 72, whiteSpace: 'nowrap' }}>{ITEM_KIND_LABEL[i.kind]}</td>
                      <td style={{ padding: '8px 0' }}>{i.label}</td>
                      <td style={{ padding: '8px 0 8px 12px', textAlign: 'right', whiteSpace: 'nowrap', color: i.amount < 0 ? '#B42318' : undefined }}>{won(i.amount)}</td>
                    </tr>
                  ))}
                  <tr><td colSpan={2} style={{ padding: '10px 0', fontWeight: 700 }}>합계</td><td style={{ padding: '10px 0', textAlign: 'right', fontWeight: 700 }}>{won(p.total)}</td></tr>
                </tbody>
              </table>
            )}
            {p.isOwner && !p.waived && <div><button type="button" onClick={() => { setItems(p.items); setEditing(true); }} style={btn}>청구 금액 고치기</button></div>}
          </>
        ) : (
          <>
            <div style={{ fontSize: 13, color: '#5A6270' }}>교습비는 등록한 금액 이하로만 청구할 수 있습니다(학원법 제15조). 달 중간 입학 등으로 금액을 낮출 때는 금액을 직접 고치거나 할인을 넣어 주세요.</div>
            {items.map((it, idx) => (
              <div key={idx} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#5A6270', width: 64 }}>{ITEM_KIND_LABEL[it.kind]}</span>
                {it.kind === 'tuition' && (
                  <select value={it.feeId ?? ''} style={{ ...input, flex: '1 1 180px' }} aria-label="교습비"
                    onChange={(e) => { const f = p.fees.find((x) => x.id === e.target.value); if (f) set(idx, { feeId: f.id, label: f.label, amount: f.amount }); }}>
                    {p.fees.map((f) => <option key={f.id} value={f.id}>{f.label} (등록 {won(f.amount)})</option>)}
                  </select>
                )}
                {it.kind === 'extra' && (
                  <select value={it.extraCostId ?? ''} style={{ ...input, flex: '1 1 180px' }} aria-label="추가 비용"
                    onChange={(e) => { const x = p.extras.find((y) => y.id === e.target.value); if (x) set(idx, { extraCostId: x.id, label: x.label, amount: x.amount }); }}>
                    {p.extras.map((x) => <option key={x.id} value={x.id}>{x.label} ({won(x.amount)})</option>)}
                  </select>
                )}
                {it.kind === 'discount' && (
                  <input value={it.label} onChange={(e) => set(idx, { label: e.target.value })} maxLength={40} style={{ ...input, flex: '1 1 180px' }} aria-label="할인 이름" />
                )}
                <input inputMode="numeric" value={String(Math.abs(it.amount))} aria-label="금액(원)" style={{ ...input, width: 120, textAlign: 'right' }}
                  onChange={(e) => { const n = Number(e.target.value.replace(/[^\d]/g, '')) || 0; set(idx, { amount: it.kind === 'discount' ? -n : n }); }} />
                <button type="button" onClick={() => setItems((x) => x.filter((_, i) => i !== idx))} style={{ ...btn, height: 36, padding: '0 10px' }} aria-label="항목 빼기">✕</button>
              </div>
            ))}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button type="button" onClick={() => add('tuition')} disabled={!p.fees.length} style={{ ...btn, height: 34, fontSize: 13 }}>+ 교습비</button>
              <button type="button" onClick={() => add('extra')} disabled={!p.extras.length} style={{ ...btn, height: 34, fontSize: 13 }}>+ 추가 비용</button>
              <button type="button" onClick={() => add('discount')} style={{ ...btn, height: 34, fontSize: 13 }}>+ 할인</button>
            </div>
            {!p.fees.length && <div style={{ fontSize: 13, color: '#8A5A00' }}>등록된 교습비가 없습니다. 먼저 학원 정보·교습비에서 교습비를 등록해 주세요.</div>}
            <div style={{ fontSize: 15, fontWeight: 700 }}>합계 {won(draftTotal)}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={saveItems} disabled={busy} style={btnPrimary}>저장</button>
              {p.items.length > 0 && <button type="button" onClick={() => setEditing(false)} style={btn}>취소</button>}
            </div>
          </>
        )}
      </section>

      <section style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, flex: 1 }}>납부 기록</h2>
          <span style={{ fontSize: 14 }}>받음 {won(p.paid)}{remaining > 0 && !p.waived ? ` · 남은 금액 ${won(remaining)}` : ''}</span>
        </div>
        {p.payments.length === 0 ? (
          <div style={{ fontSize: 14, color: '#5A6270' }}>아직 기록이 없습니다.</div>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {p.payments.map((x) => (
              <li key={x.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', fontSize: 14, padding: '8px 0', borderBottom: '1px solid #EEEAE3' }}>
                <span style={{ width: 88, color: '#5A6270' }}>{x.paidAt}</span>
                <span style={{ width: 72 }}>{PAY_METHOD_LABEL[x.method] ?? x.method}</span>
                <span style={{ flex: 1, textAlign: 'right', fontWeight: 600, color: x.amount < 0 ? '#B42318' : undefined }}>{won(x.amount)}</span>
                <span style={{ width: '100%', fontSize: 12, color: '#5A6270' }}>
                  {[x.cashReceipt && '현금영수증 발행', x.memo, x.recordedBy && `기록 ${x.recordedBy}`].filter(Boolean).join(' · ')}
                  {p.isOwner && (
                    <button type="button" disabled={busy} onClick={() => { if (confirm('이 기록을 지울까요?')) void call(`${base}/payments/${x.id}`, 'DELETE', undefined, '기록을 지웠습니다.'); }}
                      style={{ marginLeft: 8, border: 'none', background: 'none', color: '#B42318', font: 'inherit', fontSize: 12, cursor: 'pointer', padding: 0 }}>지우기</button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {canRecord && <PaymentForm slug={p.slug} invoiceId={p.invoiceId} defaultAmount={remaining} today={p.today} allowRefund={p.isOwner} onDone={() => { setMsg({ ok: true, text: '기록했습니다.' }); router.refresh(); }} />}
        {!p.isOwner && <div style={{ fontSize: 12, color: '#5A6270' }}>잘못 적은 기록은 원장님이 지울 수 있습니다. 환불 기록도 원장님만 합니다.</div>}
      </section>

      {msg && <div role={msg.ok ? 'status' : 'alert'} style={{ fontSize: 14, color: msg.ok ? '#1E5645' : '#B42318' }}>{msg.text}</div>}

      {p.isOwner && (
        <section style={{ ...card, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 14, flex: '1 1 200px', color: '#5A6270' }}>
            {p.waived ? '이 달은 면제로 처리되어 있습니다.' : '이 달 교습비를 받지 않는다면 면제로 바꿉니다 (휴원·장학 등).'}
          </span>
          <button type="button" disabled={busy} onClick={() => void call(base, 'PATCH', { waived: !p.waived }, p.waived ? '면제를 취소했습니다.' : '면제로 바꿨습니다.')} style={btn}>
            {p.waived ? '면제 취소' : '면제로 바꾸기'}
          </button>
          {p.payments.length === 0 && (
            <button type="button" disabled={busy}
              onClick={async () => { if (confirm('이 청구서를 지울까요?') && (await call(base, 'DELETE'))) router.push(`/${p.slug}/admin/tuition`); }}
              style={{ ...btn, color: '#B42318', borderColor: '#F3C3BC' }}>청구서 지우기</button>
          )}
        </section>
      )}
    </div>
  );
}
