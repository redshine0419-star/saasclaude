'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { signIn } from 'next-auth/react';

/**
 * 로그인·회원가입 공통 카드 (2026-12). Google 로그인 하나지만, 처음 오는 원장님이 막히지 않게
 * - 들어온 경로에 맞는 제목·안내 (페이지에서 넘겨준다)
 * - 카카오톡·네이버 등 앱 안 브라우저 경고: Google이 앱 안 브라우저 로그인을 막는다(disallowed_useragent)
 * - 안심 문구, 자주 막히는 질문, 문의처
 */

export type AuthIntro = {
  /** 작은 머리말 (예: 학원 이름) */
  eyebrow?: string;
  title: string;
  lead: string;
  /** 제목 아래 짧은 장점·안내 (선택) */
  points?: string[];
  buttonLabel: string;
};

type Props = { intro: AuthIntro; callbackUrl: string; showInviteHelp?: boolean };

const CONTACT = 'theclhelp@gmail.com';

type InApp = { app: string; openUrl: string | null; how: string } | null;

/** 앱 안 브라우저 알아보기. 밖으로 여는 주소가 있으면 버튼으로, 없으면 메뉴 안내 */
function detectInApp(ua: string, href: string): InApp {
  const android = /Android/i.test(ua);
  const chromeIntent = `intent://${href.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`;
  if (/KAKAOTALK/i.test(ua)) {
    return { app: '카카오톡', openUrl: `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`, how: '오른쪽 아래(또는 위) ⋮ 메뉴 → "다른 브라우저로 열기"' };
  }
  const apps: [RegExp, string][] = [
    [/NAVER\(inapp|NAVER\//i, '네이버 앱'],
    [/Instagram/i, '인스타그램'],
    [/FBAN|FBAV|FB_IAB/i, '페이스북'],
    [/Line\//i, '라인'],
    [/DaumApps/i, '다음 앱'],
    [/BAND\//i, '밴드'],
    [/everytimeApp/i, '에브리타임'],
  ];
  const hit = apps.find(([re]) => re.test(ua));
  if (hit) {
    return { app: hit[1], openUrl: android ? chromeIntent : null, how: android ? '오른쪽 위 ⋮ 메뉴 → "다른 브라우저로 열기"' : '오른쪽 아래(또는 위) 메뉴 → "Safari로 열기"' };
  }
  // 그 밖의 안드로이드 앱 안 화면(WebView)
  if (android && /; wv\)/.test(ua)) return { app: '지금 앱', openUrl: chromeIntent, how: '메뉴에서 "다른 브라우저로 열기"' };
  return null;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const FAQ_STYLE: React.CSSProperties = { borderTop: '1px solid #E3E7EE', padding: '12px 0' };
const Q_STYLE: React.CSSProperties = { cursor: 'pointer', fontSize: 14, fontWeight: 700, color: '#14213D', listStylePosition: 'outside' };
const A_STYLE: React.CSSProperties = { margin: '8px 0 0', fontSize: 14, lineHeight: 1.7, color: '#4A5568', wordBreak: 'keep-all' };

export function GoogleAuthCard({ intro, callbackUrl, showInviteHelp }: Props) {
  const [inApp, setInApp] = useState<InApp>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // 브라우저 정보는 화면이 뜬 뒤에만 알 수 있다
    const t = setTimeout(() => setInApp(detectInApp(navigator.userAgent, window.location.href)), 0);
    return () => clearTimeout(t);
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('주소를 길게 눌러 복사해 주세요', window.location.href);
    }
  }

  function go() {
    setBusy(true);
    // 계정이 여러 개면 고를 수 있게 늘 계정 선택 화면을 띄운다
    signIn('google', { callbackUrl }, { prompt: 'select_account' }).catch(() => setBusy(false));
  }

  return (
    <main data-theme="fd" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 16px', background: '#F3F5F8', fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif", color: '#14213D' }}>
      <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Link href="/" style={{ alignSelf: 'center', display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: '#14213D', fontWeight: 800, fontSize: 20 }}>
          <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 999, background: '#F5B700', display: 'inline-block', boxShadow: 'inset 0 0 0 5px #F5B700, inset 0 0 0 11px #14213D' }} />
          더클
        </Link>

        <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: 18, boxShadow: '0 1px 2px rgba(20,33,61,0.06)' }}>
          <div>
            {intro.eyebrow && <div style={{ fontSize: 13, fontWeight: 700, color: '#8A6400' }}>{intro.eyebrow}</div>}
            <h1 style={{ margin: intro.eyebrow ? '6px 0 0' : 0, fontSize: 24, lineHeight: 1.35, wordBreak: 'keep-all' }}>{intro.title}</h1>
            <p style={{ margin: '8px 0 0', fontSize: 15, color: '#4A5568', lineHeight: 1.7, wordBreak: 'keep-all' }}>{intro.lead}</p>
            {intro.points && intro.points.length > 0 && (
              <ul style={{ margin: '12px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {intro.points.map((p) => (
                  <li key={p} style={{ display: 'flex', gap: 8, fontSize: 14, color: '#3C4659', lineHeight: 1.6 }}>
                    <span aria-hidden="true" style={{ color: '#1E7A4F', fontWeight: 800 }}>✓</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {inApp && (
            <div role="alert" style={{ padding: 14, borderRadius: 12, background: '#FFF3CC', border: '1px solid #F5B700', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.5 }}>{inApp.app} 안에서는 Google 로그인이 되지 않아요</div>
              <div style={{ fontSize: 14, color: '#3C4659', lineHeight: 1.6 }}>
                Google이 앱 안의 화면에서는 로그인을 막고 있습니다. 크롬이나 사파리 같은 브라우저로 열어 주세요.
                <br />
                {inApp.how}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {inApp.openUrl && (
                  <a href={inApp.openUrl} style={{ flex: '1 1 160px', height: 44, borderRadius: 10, background: '#14213D', color: '#FFFFFF', textDecoration: 'none', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    브라우저로 열기
                  </a>
                )}
                <button type="button" onClick={copyLink} style={{ flex: '1 1 120px', height: 44, borderRadius: 10, border: '1px solid #CDD3DD', background: '#FFFFFF', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', color: '#14213D' }}>
                  {copied ? '✓ 복사했습니다' : '주소 복사'}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={go}
            disabled={busy}
            style={{ height: 54, borderRadius: 12, border: '1px solid #CDD3DD', background: '#FFFFFF', font: 'inherit', fontSize: 16, fontWeight: 700, color: '#14213D', cursor: busy ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
          >
            <GoogleIcon />
            {busy ? 'Google로 이동하는 중…' : intro.buttonLabel}
          </button>

          <p style={{ margin: 0, padding: '12px 14px', borderRadius: 12, background: '#F3F5F8', fontSize: 13, color: '#4A5568', lineHeight: 1.7, wordBreak: 'keep-all' }}>
            🔒 비밀번호를 따로 만들 필요가 없습니다. 더클은 Google에서 <b>이름과 이메일 주소(프로필 사진)</b>만 받고, Gmail·드라이브 같은 다른 정보에는 접근하지 않습니다.
          </p>

          <div>
            <details style={FAQ_STYLE}>
              <summary style={Q_STYLE}>Google 계정이 없어요</summary>
              <p style={A_STYLE}>
                무료로 만들 수 있습니다. <a href="https://accounts.google.com/signup" target="_blank" rel="noopener noreferrer" style={{ color: '#14213D', fontWeight: 700 }}>Google 계정 만들기</a>에서 이름을 넣은 뒤 &lsquo;<b>대신 현재 이메일 주소 사용</b>&rsquo;을 고르면 지금 쓰는 네이버·다음 메일 주소로도 만들 수 있습니다.
              </p>
            </details>
            {showInviteHelp !== false && (
              <details style={FAQ_STYLE}>
                <summary style={Q_STYLE}>직원인데 로그인이 안 돼요</summary>
                <p style={A_STYLE}>
                  원장님이 초대한 <b>이메일과 같은 Google 계정</b>으로 로그인해야 합니다. 초대 메일의 링크는 7일 동안 쓸 수 있으니, 지났다면 원장님께 다시 초대를 요청해 주세요.
                </p>
              </details>
            )}
            <details style={FAQ_STYLE}>
              <summary style={Q_STYLE}>다른 Google 계정으로 들어가졌어요</summary>
              <p style={A_STYLE}>버튼을 누르면 계정 선택 화면이 나옵니다. 쓰려는 계정이 없으면 &lsquo;다른 계정 사용&rsquo;을 눌러 로그인해 주세요.</p>
            </details>
            <details style={{ ...FAQ_STYLE, borderBottom: '1px solid #E3E7EE' }}>
              <summary style={Q_STYLE}>버튼을 눌러도 오류가 나요</summary>
              <p style={A_STYLE}>
                카카오톡·네이버 앱 안에서 열었다면 크롬이나 사파리로 다시 열어 주세요. 그래도 안 되면 <a href={`mailto:${CONTACT}`} style={{ color: '#14213D', fontWeight: 700 }}>{CONTACT}</a>로 화면을 캡처해 보내 주시면 도와드리겠습니다.
              </p>
            </details>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: 13, color: '#4A5568', lineHeight: 1.8 }}>
          문의 <a href={`mailto:${CONTACT}`} style={{ color: '#14213D' }}>{CONTACT}</a>
          <br />
          <Link href="/terms" style={{ color: '#4A5568' }}>이용약관</Link> · <Link href="/privacy" style={{ color: '#4A5568' }}>개인정보처리방침</Link> · <Link href="/" style={{ color: '#4A5568' }}>더클 홈</Link>
        </div>
      </div>
    </main>
  );
}
