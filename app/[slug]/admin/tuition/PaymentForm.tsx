'use client';

import { useState } from 'react';
import { PAY_METHOD_LABEL, type PayMethod } from '@/lib/tuition/rules';
import { btn, btnPrimary, input } from '@/lib/tuition/ui';

const METHODS: PayMethod[] = ['card', 'transfer', 'cash', 'link', 'other'];

type Props = { slug: string; invoiceId: string; defaultAmount: number; today: string; allowRefund?: boolean; onDone: () => void; onCancel?: () => void };

/** 받은 교습비 기록 (원장·직원). 환불은 원장만 */
export function PaymentForm({ slug, invoiceId, defaultAmount, today, allowRefund, onDone, onCancel }: Props) {
  const [method, setMethod] = useState<PayMethod>('card');
  const [amount, setAmount] = useState(defaultAmount > 0 ? String(defaultAmount) : '');
  const [paidAt, setPaidAt] = useState(today);
  const [cashReceipt, setCashReceipt] = useState(false);
  const [memo, setMemo] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch(`/api/${slug}/admin/tuition/${invoiceId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method, amount: Number(amount.replace(/[^\d]/g, '')), paidAt, cashReceipt, memo }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) onDone();
      else setErr(data.error ?? '기록하지 못했습니다.');
    } catch {
      setErr('기록하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  const methods = allowRefund ? [...METHODS, 'refund' as const] : METHODS;
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, background: '#FAF9F6', borderRadius: 10, border: '1px solid #E2DED6' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} role="radiogroup" aria-label="받은 방식">
        {methods.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={method === m} onClick={() => setMethod(m)}
            style={{ ...btn, height: 36, padding: '0 12px', ...(method === m ? { background: m === 'refund' ? '#B42318' : '#1B2430', color: '#FFFFFF', borderColor: 'transparent' } : {}) }}>
            {PAY_METHOD_LABEL[m]}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          {method === 'refund' ? '돌려준 금액' : '받은 금액'}
          <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} required style={{ ...input, width: 130, textAlign: 'right' }} aria-label="금액(원)" />원
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          날짜
          <input type="date" value={paidAt} max={today} onChange={(e) => setPaidAt(e.target.value)} required style={input} />
        </label>
      </div>
      {(method === 'cash' || method === 'transfer') && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          <input type="checkbox" checked={cashReceipt} onChange={(e) => setCashReceipt(e.target.checked)} /> 현금영수증 발행함 (발행은 학원에서 직접)
        </label>
      )}
      <input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="메모 (선택)" maxLength={200} style={input} />
      {err && <div role="alert" style={{ fontSize: 13, color: '#B42318' }}>{err}</div>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" disabled={busy} style={btnPrimary}>{busy ? '기록 중…' : '기록하기'}</button>
        {onCancel && <button type="button" onClick={onCancel} style={btn}>취소</button>}
      </div>
    </form>
  );
}
