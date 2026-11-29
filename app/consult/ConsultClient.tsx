'use client';

import { trackEvent } from '@/lib/analytics';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FdHeader } from '@/components/fd/FdHeader';
import { FdFooter } from '@/components/fd/FdFooter';
import { ConsentList } from '@/components/legal/ConsentList';
import { DIAGNOSIS_CONSENTS, requiredAgreed } from '@/lib/legal/consents';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ConsultClient({ partnerSlotsLeft = 0 }: { partnerSlotsLeft?: number }) {
  const [form, setForm] = useState({
    academyName: '',
    area: '',
    subject: '',
    email: '',
    currentUrl: '',
  });
  const [consents, setConsents] = useState<Record<string, boolean>>({ privacy: false, ad: false });
  const agreed = requiredAgreed(DIAGNOSIS_CONSENTS, consents);
  const [loading, setLoading] = useState(false);
  const [partner, setPartner] = useState(false);
  // /partners 에서 들어오면 (?partner=1) 파트너 신청을 미리 체크
  useEffect(() => {
    if (partnerSlotsLeft > 0 && new URLSearchParams(window.location.search).get('partner') === '1') {
      const t = window.setTimeout(() => setPartner(true), 0);
      return () => window.clearTimeout(t);
    }
  }, [partnerSlotsLeft]);
  const [error, setError] = useState('');

  const set = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const canSubmit = form.academyName && form.area && form.subject && EMAIL_RE.test(form.email.trim()) && agreed;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, agreed, agreePrivacy: consents.privacy, agreeAd: consents.ad, partnerApply: partner && partnerSlotsLeft > 0 }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? '오류가 발생했습니다.'); return; }
      trackEvent('generate_lead', { lead_type: 'free_diagnosis', transport_type: 'beacon' });
      window.location.href = data.id ? `/consult/result/${data.id}` : '/consult/done';
    } catch {
      setError('네트워크 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  }

  const subjects = ['수학', '영어', '국어', '과학', '논술·글쓰기', '음악', '미술', '기타'];

  return (
    <div data-theme="fd" style={{ fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif", background: '#FFFFFF', color: '#14213D' }}>
      <FdHeader active="consult" />

      <section style={{ padding: 'clamp(56px, 7vw, 96px) clamp(20px, 4vw, 56px)' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#8A6400', marginBottom: 8 }}>무료 진단</div>
            <h1 style={{ margin: 0, fontSize: 'clamp(28px, 3.5vw, 42px)', fontWeight: 700, letterSpacing: '-1px', lineHeight: 1.3 }}>우리 학원에 맞는 방향을<br />무료로 확인하세요</h1>
            <p style={{ margin: '16px 0 0', fontSize: 16, lineHeight: 1.75, color: '#4A5568' }}>
              지금 쓰는 홈페이지·블로그 주소를 넣으면 모바일·검색·상담 신청 구조를 바로 점검해 드립니다. 결과는 화면에 바로 보여 드리고 이메일로도 보내 드립니다. 주소가 없어도 괜찮습니다.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 32, borderRadius: 20, background: '#F3F5F8' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>학원(교습소) 이름 <span style={{ color: '#8A3A1C' }}>*</span></span>
                <input
                  type="text" required value={form.academyName}
                  onChange={(e) => set('academyName', e.target.value)}
                  placeholder="OO수학학원"
                  style={{ height: 48, padding: '0 14px', borderRadius: 10, border: '1px solid #CDD3DD', fontSize: 15, outline: 'none', fontFamily: 'inherit', background: '#FFFFFF' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>지역 <span style={{ color: '#8A3A1C' }}>*</span></span>
                <input
                  type="text" required value={form.area}
                  onChange={(e) => set('area', e.target.value)}
                  placeholder="서울 강남구"
                  style={{ height: 48, padding: '0 14px', borderRadius: 10, border: '1px solid #CDD3DD', fontSize: 15, outline: 'none', fontFamily: 'inherit', background: '#FFFFFF' }}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>주요 과목 <span style={{ color: '#8A3A1C' }}>*</span></span>
                <select
                  required value={form.subject}
                  onChange={(e) => set('subject', e.target.value)}
                  style={{ height: 48, padding: '0 14px', borderRadius: 10, border: '1px solid #CDD3DD', fontSize: 15, outline: 'none', fontFamily: 'inherit', background: '#FFFFFF' }}
                >
                  <option value="">선택하세요</option>
                  {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>이메일 <span style={{ color: '#8A3A1C' }}>*</span></span>
                <input
                  type="email" required value={form.email} autoComplete="email" inputMode="email" autoCapitalize="none"
                  onChange={(e) => set('email', e.target.value)}
                  placeholder="결과를 받을 이메일"
                  style={{ height: 48, padding: '0 14px', borderRadius: 10, border: '1px solid #CDD3DD', fontSize: 15, outline: 'none', fontFamily: 'inherit', background: '#FFFFFF' }}
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>현재 홈페이지 <span style={{ fontSize: 13, color: '#8A93A8', fontWeight: 400 }}>(있으면)</span></span>
              <input
                type="text" inputMode="url" autoCapitalize="none" value={form.currentUrl}
                onChange={(e) => set('currentUrl', e.target.value)}
                placeholder="예: hanul-math.com 또는 blog.naver.com/hanul"
                style={{ height: 48, padding: '0 14px', borderRadius: 10, border: '1px solid #CDD3DD', fontSize: 15, outline: 'none', fontFamily: 'inherit', background: '#FFFFFF' }}
              />
            </label>

            {partnerSlotsLeft > 0 && (
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '14px 16px', borderRadius: 12, background: partner ? '#FFF3CC' : '#FFFFFF', border: `1px solid ${partner ? '#F5B700' : '#CDD3DD'}`, cursor: 'pointer' }}>
                <input type="checkbox" checked={partner} onChange={(e) => setPartner(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>첫 파트너 학원으로도 신청합니다</span>
                  <span style={{ fontSize: 13, color: '#4A5568', lineHeight: 1.6 }}>오픈일부터 12개월 무료 + 홈페이지 세팅을 함께 도와드립니다. 10곳 중 {partnerSlotsLeft}곳 남음. <a href="/partners" target="_blank" rel="noopener noreferrer" style={{ color: '#14213D' }}>자세히</a></span>
                </span>
              </label>
            )}

            <ConsentList items={DIAGNOSIS_CONSENTS} values={consents} onChange={setConsents} idPrefix="diag" />

            {error && <p style={{ margin: 0, color: '#8A3A1C', fontSize: 14 }}>{error}</p>}

            <button
              type="submit"
              disabled={!canSubmit || loading}
              style={{ height: 52, borderRadius: 12, border: 'none', background: canSubmit ? '#14213D' : '#C9CFDA', color: '#FFFFFF', fontSize: 16, fontWeight: 700, cursor: canSubmit ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}
            >
              {loading ? '점검 중… (최대 10초)' : '무료 진단 받기'}
            </button>
          </form>
        </div>
      </section>

      <FdFooter />
    </div>
  );
}
