/** 테마 D (수학): 학생이 부호를 잘못 옮긴 그래프(연필)와 선생님이 고친 그래프(펜)를 같은 모눈 위에 겹친다 */
export default function GraphArt() {
  const grid = Array.from({ length: 9 }, (_, i) => (i + 1) * 40);
  return (
    <figure className="m-0 w-full max-w-[460px] justify-self-center">
      <div className="note-art relative aspect-square">
        <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <g stroke="var(--line)" strokeWidth="1.5">
            {grid.map((v) => <path key={`h${v}`} d={`M0 ${v}H400`} />)}
            {grid.map((v) => <path key={`v${v}`} d={`M${v} 0V400`} />)}
          </g>
          <path d="M0 200H400M200 0V400" stroke="#9aa6bd" strokeWidth="2" fill="none" />
          <path d="M40 400L220 40" stroke="var(--pencil)" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".9" />
          <circle cx="140" cy="200" r="7" fill="var(--pencil)" />
          <text x="36" y="236" fill="var(--pencil)" fontSize="20" fontWeight="500">(−1.5, 0)</text>
        </svg>
        <svg viewBox="0 0 400 400" className="note-art-pen absolute inset-0 w-full h-full" aria-hidden="true">
          <path d="M180 360L360 0" stroke="var(--pen)" strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="260" cy="200" r="9" fill="none" stroke="var(--pen)" strokeWidth="5" />
          <text x="272" y="232" fill="var(--pen)" fontSize="22" fontWeight="700">(1.5, 0)</text>
          <path d="M118 186l44 28M162 186l-44 28" stroke="var(--pen)" strokeWidth="6" strokeLinecap="round" fill="none" />
        </svg>
      </div>
      <figcaption className="mt-3 text-[13px] text-muted text-center break-keep">
        y = 2x − 3 의 그래프. 학생이 부호를 잘못 옮긴 선(파랑)을 선생님이 고쳤어요(주홍).
      </figcaption>
    </figure>
  );
}
