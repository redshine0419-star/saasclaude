'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { INVOICE_STATE_LABEL, periodLabel, refundAmount, type InvoiceState } from '@/lib/tuition/rules';
import { STATE_STYLE, won, btn, btnPrimary, input } from '@/lib/tuition/ui';

export type TuitionHistoryRow = { id: string; period: string; total: number; paid: number; state: InvoiceState; totalSessions: number | null; usedSessions: number };
type Props = { slug: string; isOwner: boolean; today: string; rows: TuitionHistoryRow[] };

/** 학생 상세 › 수납: 월별 청구·납부 이력, 퇴원 전 환불 계산 (학원법 시행령 제18조 기준, 1개월 이내 교습기간) */
export function TuitionPanel({ slug, isOwner, today, rows }: Props) {
  const router = useRouter();
  const target = rows.find((r) => r.paid > 0 && r.state !== 'waived') ?? null; // 가장 최근에 낸 달
  const [open, setOpen] = useState(false);
  const [total, setTotal] = useState(String(target?.totalSessions ?? ''));
  const [used, setUsed] = useState(String(target?.usedSessions ?? 0));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const calc = target ? refundAmount(target.paid, Number(total) || 0, Number(used) || 0) : null;

  async function record() {
    if (!target || !calc || calc.amount <= 0) return;
    if (!confirm(`${periodLabel(target.period)} 교습비 중 ${won(calc.amount)}을 환불한 것으로 기록할까요?\n(실제 송금은 학원에서 직접 해 주세요)`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/${slug}/admin/tuition/${target.id}/payments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'refund', amount: calc.amount, paidAt: today, memo: `환불 계산: ${calc.rule} (총 ${total}회 중 ${used}회 수업)` }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { setMsg({ ok: true, text: '환불을 기록했습니다.' }); setOpen(false); router.refresh(); }
      else setMsg({ ok: false, text: j.error ?? '기록하지 못했습니다.' });
    } catch {
      setMsg({ ok: false, text: '기록하지 못했습니다.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{ background: '#FFFFFF', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 18, flex: 1 }}>수납</h2>
        <Link href={`/${slug}/admin/tuition`} style={{ fontSize: 13, color: '#1E5645' }}>수납 전체 보기 →</Link>
      </div>
      {rows.length === 0 ? (
        <div style={{ fontSize: 14, color: '#5A6270' }}>아직 청구서가 없습니다.</div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {rows.map((r) => (
            <li key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #EEEAE3', fontSize: 14 }}>
              <Link href={`/${slug}/admin/tuition/${r.id}`} style={{ flex: 1, color: '#1B2430' }}>{periodLabel(r.period)}</Link>
              <span>{won(r.total)}</span>
              <span style={{ ...STATE_STYLE[r.state], fontSize: 12, fontWeight: 600, padding: '3px 8px', borderRadius: 999 }}>{INVOICE_STATE_LABEL[r.state]}</span>
            </li>
          ))}
        </ul>
      )}
      {isOwner && target && (
        !open ? (
          <div><button type="button" onClick={() => setOpen(true)} style={btn}>중도 퇴원 환불 계산</button></div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, background: '#FAF9F6', borderRadius: 10, border: '1px solid #E2DED6' }}>
            <div style={{ fontSize: 13, color: '#5A6270' }}>
              {periodLabel(target.period)}에 낸 {won(target.paid)} 기준입니다. 교습기간이 1개월 이내일 때의 법정 기준(학원법 시행령 제18조)입니다. 학원이 따로 정한 반환 기준이 있으면 함께 확인해 주세요. 이미 지난 수업 횟수는 출결 기록(출석·지각)으로 채웠습니다.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 14, alignItems: 'center' }}>
              <label>이 달 총 수업 <input inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value.replace(/[^\d]/g, ''))} style={{ ...input, width: 60, textAlign: 'right' }} />회</label>
              <label>이미 한 수업 <input inputMode="numeric" value={used} onChange={(e) => setUsed(e.target.value.replace(/[^\d]/g, ''))} style={{ ...input, width: 60, textAlign: 'right' }} />회</label>
            </div>
            {calc && (
              <div style={{ fontSize: 15 }}>
                <b>환불 금액 {won(calc.amount)}</b> <span style={{ fontSize: 13, color: '#5A6270' }}>· {calc.rule}</span>
                <div style={{ fontSize: 12, color: '#5A6270', marginTop: 2 }}>반환 사유가 생긴 날부터 5일 안에 돌려주어야 합니다.</div>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={record} disabled={busy || !calc || calc.amount <= 0 || !(Number(total) > 0)} style={btnPrimary}>환불로 기록</button>
              <button type="button" onClick={() => setOpen(false)} style={btn}>닫기</button>
            </div>
          </div>
        )
      )}
      {msg && <div role={msg.ok ? 'status' : 'alert'} style={{ fontSize: 14, color: msg.ok ? '#1E5645' : '#B42318' }}>{msg.text}</div>}
    </section>
  );
}
