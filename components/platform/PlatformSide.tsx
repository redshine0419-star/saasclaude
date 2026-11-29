import Link from 'next/link';
import { AdminMobileBar } from '@/components/admin/AdminMobileBar';

type Active = 'academies' | 'hidden' | 'diagnosis' | 'events' | 'feedback' | 'blog' | 'settings';

const navItems = [
  {
    key: 'academies' as Active,
    href: '/platform/academies',
    label: '학원 목록',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    key: 'hidden' as Active,
    href: '/platform/hidden',
    label: '비공개·삭제 요청',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    ),
  },
  {
    key: 'diagnosis' as Active,
    href: '/platform/diagnosis',
    label: '무료 진단',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  {
    key: 'events' as Active,
    href: '/platform/events',
    label: '이벤트',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="8" width="18" height="13" rx="1" />
        <path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1" />
      </svg>
    ),
  },
  {
    key: 'feedback' as Active,
    href: '/platform/feedback',
    label: '의견함',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    key: 'blog' as Active,
    href: '/platform/blog',
    label: '블로그',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
      </svg>
    ),
  },
  {
    key: 'settings' as Active,
    href: '/platform/settings',
    label: '설정',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

function NavLinks({ active }: { active: Active }) {
  return (
    <>
      {navItems.map(({ key, href, label, icon }) => (
        <Link
          key={key}
          href={href}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 12px',
            borderRadius: 8,
            textDecoration: 'none',
            color: key === active ? '#FFFFFF' : '#C8CDD5',
            background: key === active ? '#2C3747' : 'transparent',
            fontSize: 14,
            fontWeight: key === active ? 600 : 400,
            transition: 'background 0.1s',
          }}
        >
          {icon}
          {label}
        </Link>
      ))}
    </>
  );
}

export function PlatformSide({ active }: { active: Active }) {
  const current = navItems.find((n) => n.key === active)?.label ?? '';
  return (
    <>
      <AdminMobileBar tenantName="더클 플랫폼 관리자" current={current}>
        <NavLinks active={active} />
        <Link href="/" style={{ padding: '12px', fontSize: 13, color: '#8A93A8', textDecoration: 'none' }}>← 서비스 사이트</Link>
      </AdminMobileBar>
      <aside className="adm-side" style={{
        width: 220,
        flexShrink: 0,
        minHeight: '100vh',
        background: '#1B2430',
        color: '#C8CDD5',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'IBM Plex Sans KR','Apple SD Gothic Neo',sans-serif",
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid #2C3747' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: '#FFFFFF' }}>
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="9" fill="#F5B700" />
              <circle cx="11" cy="11" r="3.5" fill="#1B2430" />
            </svg>
            <span style={{ fontSize: 17, fontWeight: 700 }}>더클</span>
          </Link>
          <div style={{ fontSize: 12, color: '#8A93A8', marginTop: 4, marginLeft: 28 }}>플랫폼 관리자</div>
        </div>

        {/* Nav */}
        <nav style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          <NavLinks active={active} />
        </nav>

        {/* Bottom: link to public site */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #2C3747' }}>
          <Link href="/" style={{ fontSize: 13, color: '#8A93A8', textDecoration: 'none' }}>← 서비스 사이트</Link>
        </div>
      </aside>
    </>
  );
}
