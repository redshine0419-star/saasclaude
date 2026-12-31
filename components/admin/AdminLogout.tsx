'use client';

import { signOut } from 'next-auth/react';

/** 관리자 로그아웃 — 세션을 끝내고 로그인 화면으로 (PC 사이드바·휴대폰 메뉴 공통) */
export function AdminLogout() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: '/auth/signin' })}
      style={{ display: 'block', width: '100%', textAlign: 'left', padding: 12, marginTop: 12, fontSize: 13, color: '#9AA3AF', background: 'none', border: 'none', borderTop: '1px solid rgba(255,255,255,.08)', font: 'inherit', cursor: 'pointer' }}
    >
      로그아웃
    </button>
  );
}
