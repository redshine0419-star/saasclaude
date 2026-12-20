import type { LegalSection } from '@/lib/legal/documents';

/**
 * 운영자 메모 '[TODO(확인 필요): …]'는 코드(lib/legal/documents.ts)에 남겨 두고 공개 화면에는 보이지 않는다.
 * 메모만 있는 줄은 빼고, 문장 끝에 붙은 메모는 지운다.
 */
export function publicLine(line: string): string {
  if (/^\s*TODO\(/.test(line)) return '';
  return line.replace(/\s*\[TODO[^\]]*\]/g, '').trimEnd();
}

/** 약관·처리방침 본문 — 서비스 사이트와 학원 홈페이지가 같이 쓴다 */
export function LegalDoc({ title, version, intro, sections }: { title: string; version: string; intro?: string; sections: LegalSection[] }) {
  return (
    <article style={{ maxWidth: 760, margin: '0 auto', padding: 'clamp(32px, 6vw, 72px) 20px', color: '#1B2430', lineHeight: 1.8, fontSize: 15 }}>
      <h1 style={{ margin: 0, fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 700 }}>{title}</h1>
      <div style={{ fontSize: 13, color: '#5A6270', marginTop: 6 }}>시행일 {version}</div>
      {intro && <p style={{ margin: '20px 0 0', color: '#3E4652' }}>{intro}</p>}
      {sections.map((s) => (
        <section key={s.title} style={{ marginTop: 28 }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>{s.title}</h2>
          {s.body.map(publicLine).filter(Boolean).map((line, i) => (
            <p key={i} style={{ margin: '4px 0', color: '#3E4652', fontSize: 15 }}>{line}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
