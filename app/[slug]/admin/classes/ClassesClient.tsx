'use client';

import { useEffect, useRef, useState } from 'react';
import { AiDraftPanel } from '@/components/admin/AiDraftPanel';
import { PhotoPicker } from '@/components/admin/PhotoPicker';
import { hiddenClassReason } from '@/lib/classes/visibility';

interface ClassItem {
  id: string;
  name: string;
  gradeBand: string | null;
  days: string[];
  startTime: string | null;
  endTime: string | null;
  capacity: number | null;
  seatsLeft: number | null;
  waitlistCount: number;
  textbook: string | null;
  description: string | null;
  photo: string | null;
  /** 이 반에 배정된 학생 수 (지울 때 안내용) */
  studentCount?: number;
}

interface LevelTestSlot {
  id: string;
  weekday: number | null;
  time: string | null;
  active: boolean;
}

interface Props {
  slug: string;
  classes: ClassItem[];
  levelTestSlots: LevelTestSlot[];
  aiDraftEnabled: boolean;
}

const WEEKDAYS = ['월', '화', '수', '목', '금', '토'];

function formatTime(start: string | null, end: string | null) {
  if (!start) return '–';
  if (!end) return start;
  return `${start}–${end}`;
}

export function ClassesClient({ slug, classes: initialClasses, levelTestSlots: initialSlots, aiDraftEnabled }: Props) {
  const [classes, setClasses] = useState(initialClasses);
  const [slots, setSlots] = useState(initialSlots.filter((s) => s.active));
  const [selectedId, setSelectedId] = useState<string | null>(initialClasses[0]?.id ?? null);
  const [form, setForm] = useState<Partial<ClassItem>>({});
  const panelRef = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  // 좁은 화면에서는 편집 칸이 목록 아래에 있으므로, 반을 고르면 편집 칸으로 내려간다
  useEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    const el = panelRef.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedId]);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string; id?: string } | null>(null);
  const [slotMsg, setSlotMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [seatsLoading, setSeatsLoading] = useState<string | null>(null);
  const [seatsMsg, setSeatsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // 저장에 실패하면 칸을 저장된 값으로 되돌리려고 key를 바꾼다
  const [seatsNonce, setSeatsNonce] = useState(0);
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [newSlot, setNewSlot] = useState({ weekday: 0, time: '' });

  const selected = classes.find((c) => c.id === selectedId) ?? null;

  function fieldVal<K extends keyof ClassItem>(key: K): ClassItem[K] {
    return (form[key] as ClassItem[K]) ?? (selected?.[key] as ClassItem[K]);
  }

  // 잔여석 저장 — 실패하면 이유를 보여 주고 칸을 저장된 값으로 되돌린다 (예전엔 직접 입력한 값이 조용히 버려졌다)
  async function saveSeats(classId: string, body: { delta: number } | { value: number }) {
    setSeatsLoading(classId);
    setSeatsMsg(null);
    try {
      const res = await fetch(`/api/${slug}/admin/classes/${classId}/seats`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      if (res?.ok) {
        setClasses((prev) => prev.map((c) => (c.id === classId ? { ...c, seatsLeft: data.seatsLeft } : c)));
        setSeatsMsg({ ok: true, text: `잔여석 ${data.seatsLeft}석으로 저장했습니다. 홈페이지에 바로 반영됩니다.` });
      } else {
        setSeatsMsg({ ok: false, text: data?.error ?? '잔여석을 저장하지 못했습니다. 다시 시도해 주세요.' });
        setSeatsNonce((n) => n + 1);
      }
    } finally {
      setSeatsLoading(null);
    }
  }

  function adjustSeats(classId: string, delta: number) {
    return saveSeats(classId, { delta });
  }

  async function setSeatsAbsolute(classId: string, value: number) {
    const cls = classes.find((c) => c.id === classId);
    if (!cls || !Number.isFinite(value)) return;
    if (cls.seatsLeft !== null && value === cls.seatsLeft) return;
    await saveSeats(classId, { value: Math.max(0, Math.round(value)) });
  }

  async function saveClass() {
    if (!selectedId) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      const payload = {
        name: fieldVal('name'),
        gradeBand: fieldVal('gradeBand'),
        days: fieldVal('days'),
        startTime: fieldVal('startTime'),
        endTime: fieldVal('endTime'),
        capacity: fieldVal('capacity'),
        textbook: fieldVal('textbook'),
        description: fieldVal('description'),
        photo: fieldVal('photo') ?? '',
      };
      const res = await fetch(`/api/${slug}/admin/classes/${selectedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setClasses((prev) => prev.map((c) => (c.id === selectedId ? { ...c, ...data.class } : c)));
        setForm({});
        setSaveMsg({ ok: true, text: '저장했습니다. 홈페이지에 바로 반영되었습니다.', id: selectedId });
        window.setTimeout(() => setSaveMsg((m) => (m?.ok ? null : m)), 4000);
      } else {
        setSaveMsg({ ok: false, text: data.error ?? '저장하지 못했습니다. 다시 눌러 주세요.', id: selectedId });
      }
    } catch {
      setSaveMsg({ ok: false, text: '저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.', id: selectedId });
    } finally {
      setSaving(false);
    }
  }

  async function addClass() {
    const res = await fetch(`/api/${slug}/admin/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '새 반', days: [], startTime: null, endTime: null }),
    });
    if (res.ok) {
      const data = await res.json();
      setClasses((prev) => [...prev, data.class]);
      setSelectedId(data.class.id);
      setForm({});
    }
  }

  async function deleteClass() {
    if (!selected) return;
    const students = selected.studentCount ?? 0;
    const warn = students > 0 ? `\n이 반의 학생 ${students}명은 '반 없음'으로 바뀝니다 (학생 기록은 남습니다).` : '';
    if (!window.confirm(`'${selected.name}' 반을 지울까요? 홈페이지에서도 바로 사라집니다.${warn}\n다른 반에는 영향이 없습니다.`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/${slug}/admin/classes/${selected.id}`, { method: 'DELETE' }).catch(() => null);
      if (!res?.ok) {
        const d = await res?.json().catch(() => ({}));
        setSaveMsg({ ok: false, text: d?.error ?? '지우지 못했습니다. 다시 시도해 주세요.', id: selected.id });
        return;
      }
      const rest = classes.filter((c) => c.id !== selected.id);
      setClasses(rest);
      setSelectedId(rest[0]?.id ?? null);
      setForm({});
      setSaveMsg(null);
    } finally {
      setSaving(false);
    }
  }

  async function removeSlot(id: string, label: string) {
    if (!window.confirm(`${label} 시간을 지울까요?`)) return;
    setSlotMsg(null);
    const res = await fetch(`/api/${slug}/admin/classes/slots/${id}`, { method: 'DELETE' }).catch(() => null);
    if (!res?.ok) return setSlotMsg({ ok: false, text: '지우지 못했습니다. 다시 시도해 주세요.' });
    setSlots((prev) => prev.filter((s) => s.id !== id));
    setSlotMsg({ ok: true, text: `${label} 시간을 지웠습니다.` });
  }

  async function addSlot() {
    setSlotMsg(null);
    if (!newSlot.time) return setSlotMsg({ ok: false, text: '시간을 골라 주세요.' });
    const res = await fetch(`/api/${slug}/admin/classes/slots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSlot),
    });
    if (res.ok) {
      const data = await res.json();
      setSlots((prev) => [...prev, data.slot]);
      setShowAddSlot(false);
      setNewSlot({ weekday: 0, time: '' });
      setSlotMsg({ ok: true, text: `${WEEKDAY_LABELS[data.slot.weekday] ?? ''} ${data.slot.time} 시간을 추가했습니다. 홈페이지에 바로 보입니다.` });
    } else {
      const d = await res.json().catch(() => ({}));
      setSlotMsg({ ok: false, text: d.error ?? '추가하지 못했습니다.' });
    }
  }

  const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

  const waitlistClasses = classes.filter((c) => c.waitlistCount > 0 && (c.seatsLeft ?? 1) <= 0);

  return (
    <div style={{ display: 'flex', gap: 20, flex: 1, minHeight: 0, minWidth: 0, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      {/* Left — 편집 칸이 옆에 들어갈 폭이 없으면 편집 칸이 아래로 내려간다 */}
      <div style={{ flex: '1 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {waitlistClasses.length > 0 && (
          <div style={{ padding: '14px 18px', background: '#FEF3E2', borderRadius: 10, border: '1px solid #F5C67B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#7A4E0A' }}>
                마감 반 대기자 있음
              </span>
              <span style={{ fontSize: 13, color: '#7A4E0A', marginLeft: 8 }}>
                {waitlistClasses.map((c) => `${c.name} (${c.waitlistCount}명)`).join(', ')}
              </span>
            </div>
            <a
              href={`/${slug}/admin/leads`}
              style={{ fontSize: 13, fontWeight: 600, color: '#7A4E0A', textDecoration: 'underline', flexShrink: 0 }}
            >
              상담 관리에서 확인 →
            </a>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>수업·시간표</h1>
            <div style={{ fontSize: 14, color: '#5A6270', marginTop: 4 }}>반 정보·잔여석과 레벨테스트 가능 시간을 관리합니다. 저장하면 홈페이지에 바로 반영되고, 매주 월요일 오전 9시에 잔여석이 맞는지 확인하라는 알림이 갑니다.</div>
          </div>
          <button
            type="button"
            onClick={addClass}
            style={{
              height: 44,
              padding: '0 18px',
              border: 'none',
              borderRadius: 8,
              background: '#1E5645',
              color: '#FFFFFF',
              font: 'inherit',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            반 추가
          </button>
        </div>

        {/* Class table */}
        <div id="classes-list" style={{ background: '#FFFFFF', borderRadius: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#5A6270', background: '#FAF9F6' }}>
                <th style={{ padding: '14px 16px', fontWeight: 600 }}>반</th>
                <th style={{ padding: '14px 16px', fontWeight: 600 }}>요일·시간</th>
                <th style={{ padding: '14px 16px', fontWeight: 600 }}>잔여석</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((cls) => {
                const isFull = (cls.seatsLeft ?? 1) <= 0;
                const isSelected = cls.id === selectedId;
                const hidden = hiddenClassReason(cls);
                return (
                  <tr
                    key={cls.id}
                    onClick={() => { picked.current = true; setSelectedId(cls.id); setForm({}); }}
                    style={{
                      borderTop: '1px solid #EEEAE2',
                      background: isSelected ? '#EEF5F1' : 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <td style={{ padding: '14px 16px', fontWeight: 600, minWidth: 96, wordBreak: 'keep-all' }}>
                      {cls.name}
                      {hidden && <div title={hidden} style={{ marginTop: 4, display: 'inline-block', padding: '1px 6px', borderRadius: 4, background: '#EEF0F3', color: '#5A6270', fontSize: 11, fontWeight: 700 }}>홈페이지에 안 보임</div>}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {cls.days.join('·') || '–'} {cls.startTime ?? ''}{cls.endTime ? `~${cls.endTime}` : ''}
                    </td>
                    <td style={{ padding: '8px 16px' }}>
                      {isFull ? (
                        <span style={{ color: '#8A3A1C', fontWeight: 600 }}>
                          마감{cls.waitlistCount > 0 ? ` · 대기 ${cls.waitlistCount}명` : ''}
                        </span>
                      ) : (
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            aria-label="잔여석 줄이기"
                            disabled={seatsLoading === cls.id}
                            onClick={() => adjustSeats(cls.id, -1)}
                            style={{ width: 36, height: 36, border: '1px solid #D5D0C6', borderRadius: 8, background: '#FFFFFF', font: 'inherit', cursor: 'pointer' }}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            disabled={seatsLoading === cls.id}
                            defaultValue={cls.seatsLeft ?? ''}
                            placeholder="–"
                            aria-label={`${cls.name} 잔여석`}
                            key={`${cls.id}-${cls.seatsLeft}-${seatsNonce}`}
                            onBlur={(e) => setSeatsAbsolute(cls.id, Number(e.target.value))}
                            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                            onClick={(e) => e.stopPropagation()}
                            style={{ width: 44, height: 36, textAlign: 'center', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14 }}
                          />
                          <button
                            type="button"
                            aria-label="잔여석 늘리기"
                            disabled={seatsLoading === cls.id}
                            onClick={() => adjustSeats(cls.id, +1)}
                            style={{ width: 36, height: 36, border: '1px solid #D5D0C6', borderRadius: 8, background: '#FFFFFF', font: 'inherit', cursor: 'pointer' }}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {seatsMsg && <div role="status" style={{ padding: '10px 16px', fontSize: 13, fontWeight: 600, color: seatsMsg.ok ? '#1E5645' : '#B42318' }}>{seatsMsg.ok ? '✓ ' : ''}{seatsMsg.text}</div>}
        </div>

        {/* Level test slots */}
        <div
          id="slots"
          style={{
            padding: 24,
            background: '#FFFFFF',
            borderRadius: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>레벨테스트 가능 시간</div>
          </div>
          <div style={{ fontSize: 13, color: '#5A6270', lineHeight: 1.7 }}>
            학부모가 홈페이지 상담 신청에서 <b>&lsquo;레벨테스트 예약&rsquo;</b>을 고르면 이 시간 중 하나를 희망 시간으로 고릅니다(맞는 시간이 없으면 &lsquo;다른 시간&rsquo;). 홈페이지 반 안내 화면에도 &lsquo;레벨테스트 가능 시간&rsquo;으로 보입니다. 매주 반복되는 요일·시간으로 넣어 주세요. 실제 테스트 날짜는 상담 관리에서 학부모와 정합니다.
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {slots.map((slot) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => removeSlot(slot.id, `${slot.weekday !== null ? WEEKDAY_LABELS[slot.weekday] : ''} ${slot.time ?? ''}`.trim())}
                aria-label={`${slot.weekday !== null ? WEEKDAY_LABELS[slot.weekday] : ''} ${slot.time ?? ''} 지우기`}
                style={{
                  height: 40,
                  padding: '0 14px',
                  border: '1px solid #1E5645',
                  borderRadius: 8,
                  background: '#E4EEE9',
                  color: '#1E5645',
                  font: 'inherit',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {slot.weekday !== null ? WEEKDAY_LABELS[slot.weekday] : ''} {slot.time} ✕
              </button>
            ))}
            {showAddSlot ? (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <select
                  value={newSlot.weekday}
                  onChange={(e) => setNewSlot((p) => ({ ...p, weekday: Number(e.target.value) }))}
                  style={{ height: 40, padding: '0 8px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14 }}
                >
                  {WEEKDAY_LABELS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
                <input
                  type="time"
                  step={600}
                  value={newSlot.time}
                  onChange={(e) => setNewSlot((p) => ({ ...p, time: e.target.value }))}
                  aria-label="시간"
                  style={{ width: 120, height: 40, padding: '0 10px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14 }}
                />
                <button type="button" onClick={addSlot} style={{ height: 40, padding: '0 12px', border: 'none', borderRadius: 8, background: '#1E5645', color: '#FFFFFF', font: 'inherit', fontSize: 14, cursor: 'pointer' }}>추가</button>
                <button type="button" onClick={() => setShowAddSlot(false)} style={{ height: 40, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, background: '#FFFFFF', font: 'inherit', fontSize: 14, cursor: 'pointer' }}>취소</button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddSlot(true)}
                style={{ height: 40, padding: '0 14px', border: '1px dashed #B7B0A2', borderRadius: 8, background: '#FFFFFF', font: 'inherit', fontSize: 14, cursor: 'pointer' }}
              >
                + 시간 추가
              </button>
            )}
          </div>
          {slots.length === 0 && !showAddSlot && <div style={{ fontSize: 13, color: '#8A5A00' }}>아직 시간이 없어 학부모가 희망 시간을 고를 수 없습니다. &lsquo;+ 시간 추가&rsquo;로 넣어 주세요.</div>}
          {slotMsg && <div role="status" style={{ fontSize: 13, fontWeight: 600, color: slotMsg.ok ? '#1E5645' : '#B42318' }}>{slotMsg.ok ? '✓ ' : ''}{slotMsg.text}</div>}
        </div>
      </div>

      {/* Right: edit panel */}
      {selected && (
        <div
          ref={panelRef}
          style={{
            flex: '0 1 420px',
            minWidth: 0,
            maxWidth: '100%',
            padding: 24,
            boxSizing: 'border-box',
            background: '#FFFFFF',
            borderRadius: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            alignSelf: 'flex-start',
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 700 }}>{selected.name} 편집</div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>반 이름</label>
            <input
              type="text"
              value={(fieldVal('name') as string) ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              style={{ height: 44, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%', minWidth: 0, boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>요일</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
              {WEEKDAYS.map((d) => {
                const days = (fieldVal('days') as string[]) ?? [];
                const active = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        days: active ? days.filter((x) => x !== d) : [...days, d],
                      }))
                    }
                    style={{
                      height: 40,
                      border: active ? 'none' : '1px solid #D5D0C6',
                      borderRadius: 8,
                      background: active ? '#1E5645' : '#FFFFFF',
                      color: active ? '#FFFFFF' : '#1B2430',
                      font: 'inherit',
                      fontWeight: active ? 600 : 400,
                      cursor: 'pointer',
                    }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>시작 시간</label>
              <input
                type="text"
                value={(fieldVal('startTime') as string) ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                placeholder="17:00"
                style={{ height: 44, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%', minWidth: 0, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>종료 시간</label>
              <input
                type="text"
                value={(fieldVal('endTime') as string) ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                placeholder="19:00"
                style={{ height: 44, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%', minWidth: 0, boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>정원</label>
              <input
                type="number"
                value={(fieldVal('capacity') as number) ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, capacity: Number(e.target.value) }))}
                placeholder="8"
                style={{ height: 44, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%', minWidth: 0, boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>학년 구분</label>
            <select
              value={(fieldVal('gradeBand') as string) ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, gradeBand: e.target.value || null }))}
              style={{ height: 44, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, background: '#FFFFFF' }}
            >
              <option value="">선택 안 함</option>
              {['초등', '중등', '중1', '중2', '중3', '고등', '고1', '고2', '고3', '수능'].map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>교재</label>
            <input
              type="text"
              value={(fieldVal('textbook') as string) ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, textbook: e.target.value }))}
              placeholder="교재명"
              style={{ height: 44, padding: '0 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, width: '100%', minWidth: 0, boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>반 사진 <span style={{ fontWeight: 400 }}>(선택 · 홈페이지 반 카드에 보입니다)</span></span>
            <PhotoPicker slug={slug} value={(fieldVal('photo') as string) ?? ''} onChange={(url) => setForm((p) => ({ ...p, photo: url }))} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#5A6270' }}>소개 (한두 문장)</label>
            <textarea
              value={(fieldVal('description') as string) ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              style={{ padding: '10px 12px', border: '1px solid #D5D0C6', borderRadius: 8, font: 'inherit', fontSize: 14, resize: 'none' }}
            />
            {aiDraftEnabled && (
              <AiDraftPanel
                slug={slug}
                kind="class"
                label="메모로 AI 소개 초안 만들기"
                intro="이 반에서 하는 수업을 메모하듯 적어 주세요 (진도, 수업 방식, 숙제·테스트 등)."
                placeholder="예) 중2 내신반. 개념 설명 30분 후 문제풀이. 매주 금요일 단원 테스트, 오답노트 검사."
                fields={[{ key: 'description', label: '소개' }]}
                context={{
                  name: (fieldVal('name') as string) ?? '',
                  gradeBand: (fieldVal('gradeBand') as string | null) ?? '',
                  textbook: (fieldVal('textbook') as string | null) ?? '',
                  days: ((fieldVal('days') as string[]) ?? []).join(','),
                }}
                onApply={(d) => setForm((p) => ({ ...p, description: d.description || ((fieldVal('description') as string) ?? '') }))}
              />
            )}
          </div>

          {selected && hiddenClassReason(selected) && (
            <div role="note" style={{ marginTop: 'auto', padding: '10px 12px', borderRadius: 8, background: '#F4F2EE', fontSize: 13, color: '#3E4652', lineHeight: 1.6 }}>
              이 반은 아직 <b>홈페이지에 보이지 않습니다.</b> {hiddenClassReason(selected)}.
            </div>
          )}
          {Object.keys(form).length > 0 && !saving && (
            <div style={{ marginTop: 'auto', fontSize: 13, color: '#8A5A00', fontWeight: 600 }}>● 저장하지 않은 변경이 있습니다</div>
          )}
          <button
            type="button"
            onClick={saveClass}
            disabled={saving}
            style={{ marginTop: Object.keys(form).length > 0 ? 0 : 'auto', height: 48, border: 'none', borderRadius: 10, background: saving ? '#6E8F82' : '#1E5645', color: '#FFFFFF', font: 'inherit', fontSize: 15, fontWeight: 700, cursor: saving ? 'wait' : 'pointer' }}
          >
            {saving ? '저장 중…' : saveMsg?.ok && saveMsg.id === selectedId && Object.keys(form).length === 0 ? '✓ 저장했습니다' : '저장 (홈페이지에 바로 반영)'}
          </button>
          <button
            type="button"
            onClick={deleteClass}
            disabled={saving}
            style={{ height: 40, border: '1px solid #F3C4C4', borderRadius: 10, background: '#FFFFFF', color: '#B42318', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: saving ? 'wait' : 'pointer' }}
          >
            이 반 지우기
          </button>
          {saveMsg && saveMsg.id === selectedId && (
            <div role="status" style={{ padding: '10px 12px', borderRadius: 8, fontSize: 14, fontWeight: 600, background: saveMsg.ok ? '#E4EEE9' : '#FDECEA', color: saveMsg.ok ? '#1E5645' : '#B42318' }}>
              {saveMsg.ok ? '✓ ' : ''}{saveMsg.text}
              {saveMsg.ok && <> <a href={`/${slug}/classes`} target="_blank" rel="noopener noreferrer" style={{ color: '#1E5645' }}>홈페이지에서 보기</a></>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
