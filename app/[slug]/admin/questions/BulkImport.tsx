'use client';

import { useMemo, useState } from 'react';
import { MathText } from '@/components/level-test/MathText';
import { BULK_MAX, csvTemplate, decodeCsv, parseCsvQuestions, parsePastedQuestions, type BulkDefaults, type BulkItem } from '@/lib/level-test/bulk-import';

type Saved = Record<string, unknown> & { id: string; choices: unknown };
type Props = { slug: string; defaultSubject: string; onSaved: (rows: Saved[]) => void; onClose: () => void };

const GRADES = ['초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3'];
const TYPE_LABEL = { choice: '객관식', short: '단답형', essay: '서술형' } as const;
const TYPE_BG = { choice: '#E6EBF8', short: '#FBF1CF', essay: '#F3E8FF' } as const;
const input: React.CSSProperties = { height: 38, padding: '0 10px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box', background: '#FFFFFF' };
const label: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: '#5A6270', display: 'flex', flexDirection: 'column', gap: 4 };
const btn: React.CSSProperties = { height: 40, padding: '0 16px', borderRadius: 8, border: '1px solid #D5D0C6', background: '#FFFFFF', color: '#1B2430', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' };
const primary: React.CSSProperties = { ...btn, border: 'none', background: '#1E5645', color: '#FFFFFF', fontWeight: 700 };

const PASTE_EXAMPLE = `1. 일차함수 $y=2x-3$ 의 $y$절편은?
① -3 ② -2 ③ 0 ④ 2 ⑤ 3
정답: ①
해설: $x=0$ 을 대입하면 $y=-3$

2. 방정식 $2x+5=3(x-1)$ 의 해를 구하시오.
정답: 8

3. [서술형] 연립방정식을 세워 풀이 과정을 쓰시오.
모범답안: 사탕 300원 (식 2점, 풀이 2점, 답 1점)`;

export function BulkImport({ slug, defaultSubject, onSaved, onClose }: Props) {
  const [tab, setTab] = useState<'paste' | 'csv'>('paste');
  const [defaults, setDefaults] = useState<BulkDefaults>({ subject: defaultSubject, grade: '', unit: '', difficulty: 3, points: 1 });
  const [text, setText] = useState('');
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [items, setItems] = useState<BulkItem[] | null>(null);
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const setD = <K extends keyof BulkDefaults>(k: K, v: BulkDefaults[K]) => { setDefaults((d) => ({ ...d, [k]: v })); setItems(null); };
  const ready = useMemo(() => (items ?? []).filter((it, i) => it.value && !skip.has(i)), [items, skip]);
  const bad = (items ?? []).filter((it) => !it.value).length;

  function preview() {
    setErr('');
    const src = tab === 'paste' ? text : csvText;
    if (!src.trim()) return setErr(tab === 'paste' ? '시험지 글을 붙여 넣어 주세요.' : '엑셀 파일을 고르거나 표를 붙여 넣어 주세요.');
    const list = tab === 'paste' ? parsePastedQuestions(src, defaults) : parseCsvQuestions(src, defaults);
    if (list.length === 0) return setErr('문항을 찾지 못했습니다. 아래 "작성 방법"을 확인해 주세요.');
    setItems(list);
    setSkip(new Set());
  }

  async function pickFile(f: File | undefined) {
    if (!f) return;
    setErr('');
    if (/\.xlsx?$/i.test(f.name)) return setErr('엑셀 파일(.xlsx)은 바로 읽을 수 없습니다. 엑셀에서 "다른 이름으로 저장 → CSV"로 저장하거나, 표를 복사해 아래 칸에 붙여 넣어 주세요.');
    if (f.size > 2 * 1024 * 1024) return setErr('파일이 너무 큽니다 (2MB까지).');
    setFileName(f.name);
    setCsvText(decodeCsv(await f.arrayBuffer()));
    setItems(null);
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([csvTemplate()], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = '문제은행_양식.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function save() {
    if (ready.length === 0) return;
    setBusy(true);
    setErr('');
    try {
      const res = await fetch(`/api/${slug}/admin/questions/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: ready.map((it) => it.value) }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return setErr(d.error ?? '저장하지 못했습니다.');
      onSaved(d.questions as Saved[]);
    } catch {
      setErr('저장하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="bulk-h" style={{ background: '#FFFFFF', borderRadius: 12, padding: 20, border: '2px solid #1E5645', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h2 id="bulk-h" style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>여러 문항 한꺼번에 등록</h2>
        <button type="button" onClick={onClose} aria-label="닫기" style={{ border: 'none', background: 'none', fontSize: 20, cursor: 'pointer', color: '#9AA3AF' }}>×</button>
      </div>

      <div role="tablist" style={{ display: 'flex', gap: 8 }}>
        {([['paste', '시험지 글 붙여넣기'], ['csv', '엑셀(CSV) 올리기']] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setItems(null); setErr(''); }} style={{ flex: 1, height: 40, borderRadius: 8, border: tab === k ? '2px solid #1E5645' : '1px solid #D5D0C6', background: tab === k ? '#E4EEE9' : '#FFFFFF', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>
            {l}
          </button>
        ))}
      </div>

      {/* 공통값 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8, padding: 12, borderRadius: 10, background: '#FAF9F6' }}>
        <div style={{ gridColumn: '1 / -1', fontSize: 12, color: '#5A6270' }}>모든 문항에 넣을 값입니다. 글·표에 단원·난이도·배점이 적혀 있으면 그 값이 우선합니다.</div>
        <label style={label}>과목<input value={defaults.subject} onChange={(e) => setD('subject', e.target.value)} style={input} /></label>
        <label style={label}>학년
          <select value={defaults.grade} onChange={(e) => setD('grade', e.target.value)} style={input}>
            <option value="">선택 안 함</option>
            {GRADES.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label style={label}>단원<input value={defaults.unit} onChange={(e) => setD('unit', e.target.value)} placeholder="예: 일차함수" style={input} /></label>
        <label style={label}>난이도
          <select value={defaults.difficulty} onChange={(e) => setD('difficulty', Number(e.target.value))} style={input}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label style={label}>배점<input type="number" min={1} max={100} value={defaults.points} onChange={(e) => setD('points', Number(e.target.value) || 1)} style={input} /></label>
      </div>

      {tab === 'paste' ? (
        <>
          <label style={{ ...label, fontSize: 13 }}>
            한글·워드·PDF에서 문제를 복사해 붙여 넣으세요
            <textarea value={text} onChange={(e) => { setText(e.target.value); setItems(null); }} rows={12} placeholder={PASTE_EXAMPLE} style={{ ...input, height: 'auto', padding: 10, lineHeight: 1.6, resize: 'vertical', fontWeight: 400 }} />
          </label>
          <button type="button" onClick={() => setShowHelp((v) => !v)} aria-expanded={showHelp} style={{ ...btn, height: 32, fontSize: 13, alignSelf: 'flex-start' }}>{showHelp ? '작성 방법 닫기' : '작성 방법 보기'}</button>
          {showHelp && (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#3E4652', lineHeight: 1.8 }}>
              <li>문항은 <b>1. 2. 3.</b> 또는 <b>1) 1번 문제 1</b>처럼 번호로 시작합니다. 번호가 차례대로 늘어날 때만 새 문항으로 봅니다.</li>
              <li>보기는 <b>①②③④⑤</b> 또는 <b>(1) (2) (3)</b>. 한 줄에 여러 보기가 있어도 됩니다.</li>
              <li><b>정답:</b> 뒤에 보기 번호(③ 또는 3)나 답을 적습니다. 단답형 정답이 여러 개면 &ldquo;또는&rdquo;이나 &ldquo;|&rdquo;로 나눕니다.</li>
              <li><b>해설:</b> 이나 <b>풀이:</b> 아래 줄은 해설로 들어갑니다 (학생에게는 보이지 않습니다).</li>
              <li>보기가 있으면 객관식, 정답만 있으면 단답형, 정답이 없거나 <b>[서술형]</b>이라고 쓰면 서술형입니다.</li>
              <li>필요하면 <b>단원:</b> <b>난이도:</b> <b>배점:</b> 줄을 문항마다 넣을 수 있습니다. 수식은 $x^2$처럼 $로 감쌉니다.</li>
              <li>그림이 있는 문항은 등록한 뒤 문항을 눌러 그림을 따로 올려 주세요.</li>
            </ul>
          )}
        </>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" onClick={downloadTemplate} style={btn}>양식 내려받기</button>
            <label style={{ ...btn, display: 'inline-flex', alignItems: 'center' }}>
              CSV 파일 고르기
              <input type="file" accept=".csv,text/csv,.txt" onChange={(e) => pickFile(e.target.files?.[0])} style={{ display: 'none' }} />
            </label>
            {fileName && <span style={{ fontSize: 13, color: '#5A6270' }}>{fileName}</span>}
          </div>
          <div style={{ fontSize: 13, color: '#3E4652', lineHeight: 1.7 }}>
            양식의 첫 줄(유형·학년·단원·난이도·배점·문제·보기1~5·정답·해설)은 그대로 두고 둘째 줄부터 채우세요. 객관식 정답은 보기 번호(1~5)로 씁니다.
            엑셀에서 <b>CSV로 저장</b>해 올리거나, 엑셀 표를 첫 줄까지 <b>복사해 아래에 붙여 넣어도</b> 됩니다.
          </div>
          <textarea value={csvText} onChange={(e) => { setCsvText(e.target.value); setFileName(''); setItems(null); }} rows={6} placeholder="엑셀 표를 첫 줄(머리줄)까지 복사해 붙여 넣으세요" style={{ ...input, height: 'auto', padding: 10, lineHeight: 1.5, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }} />
        </>
      )}

      {err && <div role="alert" style={{ fontSize: 13, color: '#B42318' }}>{err}</div>}

      {!items && <button type="button" onClick={preview} style={{ ...primary, alignSelf: 'flex-start' }}>미리보기</button>}

      {items && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>
            {items.length}문항을 찾았습니다{bad > 0 && <span style={{ color: '#B42318' }}> · 저장할 수 없는 문항 {bad}개</span>}
            {items.length >= BULK_MAX && <span style={{ color: '#7A4B00', fontWeight: 400 }}> (한 번에 {BULK_MAX}문항까지)</span>}
          </div>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 560, overflowY: 'auto' }}>
            {items.map((it, i) => {
              const v = it.value;
              const off = !v || skip.has(i);
              const type = (v?.type ?? it.raw.type) as keyof typeof TYPE_LABEL | undefined;
              return (
                <li key={i} style={{ padding: 12, borderRadius: 10, border: `1px solid ${v ? '#E2DDD2' : '#F5C2BC'}`, background: v ? '#FFFFFF' : '#FDF3F2', opacity: off && v ? 0.5 : 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: '#5A6270', flexWrap: 'wrap' }}>
                    {v && (
                      <input type="checkbox" checked={!skip.has(i)} aria-label={`${it.no}번 등록`} onChange={(e) => setSkip((s) => { const n = new Set(s); if (e.target.checked) n.delete(i); else n.add(i); return n; })} style={{ width: 16, height: 16 }} />
                    )}
                    <b style={{ color: '#1B2430' }}>{tab === 'csv' ? `${it.no}번째 줄` : `${it.no}번`}</b>
                    {type && TYPE_LABEL[type] && <span style={{ padding: '2px 8px', borderRadius: 6, background: TYPE_BG[type], color: '#1B2430', fontWeight: 600 }}>{TYPE_LABEL[type]}</span>}
                    {v && <span>{[v.subject, v.grade, v.unit, `난이도 ${v.difficulty}`, `${v.points}점`].filter(Boolean).join(' · ')}</span>}
                  </div>
                  <MathText text={String((v?.body ?? it.raw.body) || '(본문 없음)')} style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }} />
                  {v?.choices && (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: 13, lineHeight: 1.7, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {v.choices.map((c, ci) => {
                        const right = v.answers[0] === String(ci + 1);
                        return (
                          <li key={ci} style={{ display: 'flex', gap: 6, alignItems: 'baseline', fontWeight: right ? 700 : 400, color: right ? '#1E5645' : '#3E4652' }}>
                            <span style={{ flexShrink: 0 }}>{'①②③④⑤⑥⑦⑧'[ci]}</span>
                            <MathText as="span" text={c} />
                            {right && <span style={{ flexShrink: 0, fontSize: 12 }}>✓ 정답</span>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {v?.type === 'short' && <div style={{ fontSize: 13, color: '#1E5645', fontWeight: 600 }}>정답: {v.answers.join(' / ')}</div>}
                  {v?.explanation && <div style={{ fontSize: 12, color: '#5A6270', whiteSpace: 'pre-wrap' }}>해설: {v.explanation.length > 120 ? `${v.explanation.slice(0, 120)}…` : v.explanation}</div>}
                  {it.error && <div style={{ fontSize: 13, color: '#B42318', fontWeight: 600 }}>저장할 수 없음: {it.error}</div>}
                  {it.warnings.map((w) => <div key={w} style={{ fontSize: 12, color: '#7A4B00' }}>확인: {w}</div>)}
                </li>
              );
            })}
          </ol>
          {bad > 0 && <div style={{ fontSize: 13, color: '#5A6270' }}>저장할 수 없는 문항은 빼고 등록합니다. 글을 고쳐 다시 미리보기 하거나, 등록 뒤 &ldquo;+ 새 문항&rdquo;으로 따로 넣어 주세요.</div>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={save} disabled={busy || ready.length === 0} style={{ ...primary, opacity: busy || ready.length === 0 ? 0.5 : 1, cursor: busy || ready.length === 0 ? 'not-allowed' : 'pointer' }}>
              {busy ? '등록하는 중…' : `${ready.length}문항 등록`}
            </button>
            <button type="button" onClick={() => setItems(null)} style={btn}>글 고치기</button>
          </div>
        </div>
      )}
    </section>
  );
}
