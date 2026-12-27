/**
 * 테마 F (논술): 원고지에 쓴 학생 문장과 선생님 첨삭 표시.
 * 띄어쓰기 표시(∨)와 붙임표(⌒)는 실제 교정 부호 모양을 따랐다.
 */
const COLS = 11;
const CELL = 40;
const GAP = 16; // 원고지 줄 사이 여백
// 학생이 쓴 그대로 (띄어쓰기 실수 두 군데)
const ROWS = ['생각을글로 옮기면', '생각이 또렷해 진다.', ''];

export default function ManuscriptArt() {
  const w = COLS * CELL;
  const rowY = (r: number) => GAP + r * (CELL + GAP);
  const h = rowY(ROWS.length);
  const insertX = 3 * CELL; // '생각을' 뒤
  const joinX = 7 * CELL + CELL / 2; // '또렷해 진다'의 빈칸
  return (
    <figure className="m-0 w-full max-w-[480px] justify-self-center">
      <div className="rounded-[4px] border border-line bg-surface p-3 md:p-5" style={{ boxShadow: 'var(--section-shadow)' }}>
        <svg viewBox={`0 0 ${w} ${h}`} className="block w-full h-auto" role="img" aria-labelledby="ms-title">
          <title id="ms-title">원고지에 쓴 문장 “생각을글로 옮기면 생각이 또렷해 진다.” 선생님이 ‘생각을’과 ‘글로’ 사이를 띄우고, ‘또렷해’와 ‘진다’를 붙이라고 표시했습니다.</title>
          {ROWS.map((row, r) => (
            <g key={r}>
              <rect x="0.75" y={rowY(r)} width={w - 1.5} height={CELL} fill="none" stroke="var(--grid-line)" strokeWidth="1.5" />
              {Array.from({ length: COLS - 1 }, (_, c) => (
                <path key={c} d={`M${(c + 1) * CELL} ${rowY(r)}v${CELL}`} stroke="var(--grid-line)" strokeWidth="1" />
              ))}
              {[...row].map((ch, c) =>
                ch === ' ' ? null : (
                  <text key={c} x={c * CELL + CELL / 2} y={rowY(r) + CELL / 2 + 1} textAnchor="middle" dominantBaseline="central" fontSize="24" fill="var(--ink)" style={{ fontFamily: 'var(--font-heading)' }}>{ch}</text>
                ),
              )}
            </g>
          ))}
          {/* 띄어 쓰라는 표시 ∨ (첫 줄 위) */}
          <path className="ms-mark" d={`M${insertX - 8} ${rowY(0) - 12}L${insertX} ${rowY(0) + 4}L${insertX + 8} ${rowY(0) - 12}`} fill="none" stroke="var(--highlight)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* 붙여 쓰라는 표시 ⌒ (둘째 줄 아래) */}
          <path className="ms-mark" d={`M${joinX - 26} ${rowY(1) + CELL + 2}Q${joinX} ${rowY(1) + CELL + 16} ${joinX + 26} ${rowY(1) + CELL + 2}`} fill="none" stroke="var(--highlight)" strokeWidth="3" strokeLinecap="round" />
          <path className="ms-mark" d={`M${joinX - 26} ${rowY(1) - 2}Q${joinX} ${rowY(1) - 16} ${joinX + 26} ${rowY(1) - 2}`} fill="none" stroke="var(--highlight)" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
      <figcaption className="mt-3 text-[13px] text-muted text-center break-keep">
        원고지에 쓴 학생 문장에 선생님이 띄어 쓸 곳(∨)과 붙여 쓸 곳(⌒)을 표시한 예시예요.
      </figcaption>
    </figure>
  );
}
