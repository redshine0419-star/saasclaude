/**
 * 테마 G (피아노·음악): 오선 위의 짧은 선율과 그 아래 건반.
 * 선율은 이 그림을 위해 지은 것이다(기존 곡 아님). 마지막 음(높은 도)과 건반의 같은 자리를 금색으로 잇는다.
 */
const LINE_GAP = 12;
const TOP = 34;
const BOTTOM = TOP + LINE_GAP * 4; // E4 자리(맨 아래 줄)
const step = (fromE4: number) => BOTTOM - fromE4 * (LINE_GAP / 2);

// [x, E4부터 몇 칸 위, 온음표 여부]
const NOTES: [number, number, boolean][] = [
  [92, 0, false], [136, 2, false], [180, 3, false], [224, 2, false],
  [290, 1, false], [334, 3, false], [392, 5, true],
];

const WHITE = 14;
const KEY_W = 440 / WHITE;
const BLACK_AFTER = new Set([0, 1, 3, 4, 5]); // 도·레·파·솔·라 뒤에 검은 건반
const LIT = 7; // 높은 도

export default function ScoreArt() {
  return (
    <figure className="m-0 w-full max-w-[500px] justify-self-center">
      <div className="border border-line bg-surface p-4 md:p-6" style={{ borderRadius: 'var(--card-radius)', boxShadow: 'var(--section-shadow)' }}>
        <svg viewBox="0 0 480 300" className="block w-full h-auto" role="img" aria-labelledby="score-title">
          <title id="score-title">오선 위에 일곱 개의 음표가 있고, 마지막 높은 도 음과 아래 건반의 같은 건반이 금색으로 표시되어 있습니다.</title>
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M20 ${TOP + i * LINE_GAP}H460`} stroke="var(--ink)" strokeOpacity=".55" strokeWidth="1.2" />
          ))}
          <text x="44" y={TOP + 22} textAnchor="middle" fontSize="23" fontWeight="700" fill="var(--ink)" style={{ fontFamily: 'var(--font-heading)' }}>4</text>
          <text x="44" y={TOP + 46} textAnchor="middle" fontSize="23" fontWeight="700" fill="var(--ink)" style={{ fontFamily: 'var(--font-heading)' }}>4</text>
          <path d={`M258 ${TOP}V${BOTTOM}`} stroke="var(--ink)" strokeOpacity=".55" strokeWidth="1.2" />
          <path d={`M452 ${TOP}V${BOTTOM}`} stroke="var(--ink)" strokeOpacity=".55" strokeWidth="1.2" />
          <path d={`M458 ${TOP}V${BOTTOM}`} stroke="var(--ink)" strokeWidth="3.5" />
          {NOTES.map(([x, s, half], i) => {
            const y = step(s);
            const last = i === NOTES.length - 1;
            const color = last ? 'var(--highlight)' : 'var(--ink)';
            const up = s < 4; // 가운데 줄(시)보다 아래 음은 기둥이 위로
            return (
              <g key={i} className={last ? 'score-lit' : undefined}>
                <ellipse cx={x} cy={y} rx="7.4" ry="5.2" transform={`rotate(-22 ${x} ${y})`} fill={half ? 'var(--surface)' : color} stroke={color} strokeWidth={half ? 2.4 : 0} />
                <path d={up ? `M${x + 6.6} ${y - 1.5}V${y - 36}` : `M${x - 6.6} ${y + 1.5}V${y + 36}`} stroke={color} strokeWidth="1.8" />
              </g>
            );
          })}

          <g transform="translate(20 132)">
            {Array.from({ length: WHITE }, (_, i) => (
              <rect key={i} x={i * KEY_W} y="0" width={KEY_W} height="150" rx="3" fill={i === LIT ? 'var(--highlight)' : 'var(--surface)'} stroke="var(--ink)" strokeOpacity=".7" strokeWidth="1.2" className={i === LIT ? 'score-lit' : undefined} />
            ))}
            {Array.from({ length: WHITE - 1 }, (_, i) =>
              BLACK_AFTER.has(i % 7) ? (
                <rect key={i} x={(i + 1) * KEY_W - KEY_W * 0.31} y="0" width={KEY_W * 0.62} height="92" rx="2.5" fill="var(--ink)" />
              ) : null,
            )}
            <text x={LIT * KEY_W + KEY_W / 2} y="136" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">도</text>
          </g>
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-[13px] text-muted break-keep">악보의 음과 건반 위치를 이어서 읽는 연습을 그린 예시예요.</figcaption>
    </figure>
  );
}
