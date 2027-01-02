import Link from 'next/link';
import type { TodayItem } from '@/lib/today/items';

/** 관리자 첫 화면 '오늘 할 일' — 급한 순서, 건수만(연락처 없음), 줄마다 버튼 하나 */
export function TodayList({ items }: { items: TodayItem[] }) {
  return (
    <section aria-labelledby="today-title" style={{ padding: 22, background: '#FFFFFF', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <h2 id="today-title" style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>오늘 할 일</h2>
        {items.length > 0 && <span style={{ fontSize: 14, color: '#5A6270' }}>{items.length}가지</span>}
      </div>
      {items.length === 0 ? (
        <p style={{ margin: 0, padding: '14px 16px', borderRadius: 10, background: '#E4EEE9', color: '#1E5645', fontSize: 15, fontWeight: 600 }}>
          오늘 챙길 일을 다 했습니다.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((i) => (
            <li key={i.key}>
              <Link href={i.href} className="adm-today-row" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderRadius: 10, border: '1px solid #E6E1D8', borderLeft: `4px solid ${i.urgent ? '#C2410C' : '#1E5645'}`, color: '#1B2430', textDecoration: 'none' }}>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>
                    {i.title} <span style={{ color: i.urgent ? '#C2410C' : '#1E5645' }}>{i.count}{i.unit}</span>
                  </span>
                  {i.detail && <span style={{ fontSize: 13, color: '#5A6270' }}>{i.detail}</span>}
                </span>
                <span className="adm-today-cta" style={{ flexShrink: 0, height: 36, padding: '0 14px', borderRadius: 8, background: '#1E5645', color: '#FFFFFF', fontSize: 14, fontWeight: 600, display: 'inline-flex', alignItems: 'center' }}>
                  {i.action}
                </span>
                <span className="adm-today-arrow" aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
