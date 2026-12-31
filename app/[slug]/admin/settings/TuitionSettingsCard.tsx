'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Props = { slug: string; isOwner: boolean; billingDay: number; dueDays: number; guide: string };

const card: React.CSSProperties = { background: '#FFFFFF', borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column', gap: 14, scrollMarginTop: 80 };
const input: React.CSSProperties = { height: 40, padding: '0 10px', borderRadius: 8, border: '1px solid #D5D0C6', font: 'inherit', fontSize: 14, background: '#FFFFFF', color: '#1B2430' };

/** 설정 › 수납 — 청구일·납부 기한·납부 안내 문구 (원장만 고친다) */
export function TuitionSettingsCard({ slug, isOwner, billingDay, dueDays, guide }: Props) {
  const router = useRouter();
  const [day, setDay] = useState(String(billingDay));
  const [due, setDue] = useState(String(dueDays));
  const [text, setText] = useState(guide);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/${slug}/admin/tuition/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ billingDay: Number(day), dueDays: Number(due), guide: text }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { setMsg({ ok: true, text: '저장했습니다. 새로 만드는 청구서부터 적용됩니다.' }); router.refresh(); }
      else setMsg({ ok: false, text: j.error ?? '저장하지 못했습니다.' });
    } catch {
      setMsg({ ok: false, text: '저장하지 못했습니다.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="tuition" style={card}>
      <div>
        <h2 style={{ margin: 0, fontSize: 18 }}>수납</h2>
        <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4 }}>
          교습비 청구서를 만들 때 쓰는 청구일과 납부 기한, 학부모 안내 문자에 붙일 문구입니다. 교습비는 학원이 직접 받습니다. 더클은 돈을 받지 않습니다.
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          매월
          <select value={day} onChange={(e) => setDay(e.target.value)} disabled={!isOwner} style={input} aria-label="청구일">
            {Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}일</option>)}
          </select>
          청구
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          청구일로부터
          <input inputMode="numeric" value={due} onChange={(e) => setDue(e.target.value.replace(/[^\d]/g, ''))} disabled={!isOwner} style={{ ...input, width: 64, textAlign: 'right' }} aria-label="납부 기한(일)" />
          일 안에 납부
        </label>
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
        납부 안내 문구
        <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={!isOwner} maxLength={300} rows={3}
          placeholder={'예) 계좌: [은행] [계좌번호] (예금주 [이름])\n카드 결제는 학원 방문 시 가능합니다. 문의 [학원 전화]'}
          style={{ ...input, height: 'auto', padding: 10, resize: 'vertical', lineHeight: 1.5 }} />
        <span style={{ fontSize: 12, color: '#5A6270' }}>교습비 안내·미납 안내 문자 끝에 붙습니다. 학원 계좌, 학원이 쓰는 결제 링크, 문의 전화를 적어 주세요. 300자까지.</span>
      </label>
      {msg && <div role={msg.ok ? 'status' : 'alert'} style={{ fontSize: 14, color: msg.ok ? '#1E5645' : '#B42318' }}>{msg.text}</div>}
      {isOwner ? (
        <div><button type="button" onClick={save} disabled={busy} style={{ height: 40, padding: '0 16px', borderRadius: 8, border: 'none', background: '#1E5645', color: '#FFFFFF', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>{busy ? '저장 중…' : '저장'}</button></div>
      ) : (
        <div style={{ fontSize: 13, color: '#5A6270' }}>원장님만 바꿀 수 있습니다.</div>
      )}
    </section>
  );
}
