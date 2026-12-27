/**
 * 테마 H (미술): 물감 팔레트와 붓. 가운데에서 빨강과 노랑을 섞어 주황을 만드는 중이다.
 * 물감 색은 그림 소재라 테마 색과 따로 둔다.
 */
const PAINTS: [number, number, string][] = [
  [132, 92, '#E24A33'], [196, 70, '#F2B632'], [264, 66, '#3C9A5F'],
  [330, 82, '#2F6DB5'], [378, 128, '#8A4FB0'], [112, 160, '#FBF7EE'],
];

export default function PaletteArt() {
  return (
    <figure className="m-0 w-full max-w-[500px] justify-self-center">
      <svg viewBox="0 0 480 360" className="block w-full h-auto" role="img" aria-labelledby="palette-title">
        <title id="palette-title">나무 팔레트 위에 빨강·노랑·초록·파랑·보라·흰색 물감이 있고, 가운데에서 빨강과 노랑을 섞어 주황을 만들고 있습니다. 옆에 붓이 놓여 있습니다.</title>
        <path className="pal-swash" d="M30 300 C 120 250, 210 330, 300 286 S 440 250, 462 300" fill="none" stroke="var(--highlight)" strokeOpacity=".55" strokeWidth="34" strokeLinecap="round" />
        <path
          d="M70 190 C 50 110, 140 40, 250 38 C 370 36, 440 100, 430 170 C 422 230, 360 250, 320 232 C 290 218, 270 236, 282 262 C 296 292, 250 312, 190 300 C 120 286, 84 250, 70 190 Z
             M214 214 a 22 18 0 1 0 0.1 0 Z"
          fill="#E9D3AE" stroke="#B88D57" strokeWidth="3" fillRule="evenodd"
        />
        {PAINTS.map(([x, y, c], i) => (
          <path key={i} d={`M${x - 22} ${y + 4} C ${x - 24} ${y - 20}, ${x + 18} ${y - 24}, ${x + 22} ${y - 2} C ${x + 26} ${y + 18}, ${x - 4} ${y + 26}, ${x - 22} ${y + 4} Z`} fill={c} stroke={c === '#FBF7EE' ? '#D9CDB5' : 'none'} strokeWidth="2" />
        ))}
        <g className="pal-mix">
          <path d="M262 150 C 290 128, 344 140, 350 168 C 356 196, 300 206, 270 192 C 248 182, 246 162, 262 150 Z" fill="#EF7F2E" />
          <path d="M276 160 C 298 150, 326 156, 332 170" fill="none" stroke="#F2B632" strokeWidth="5" strokeLinecap="round" />
          <path d="M282 182 C 300 188, 320 184, 336 176" fill="none" stroke="#E24A33" strokeWidth="4" strokeLinecap="round" opacity=".8" />
        </g>
        <g transform="rotate(-32 370 230)">
          <rect x="300" y="222" width="150" height="14" rx="7" fill="#2B2622" />
          <rect x="286" y="220" width="20" height="18" rx="2" fill="#B9B4AA" />
          <path d="M286 220 C 262 222, 246 228, 236 229 C 246 230, 262 236, 286 238 Z" fill="#EF7F2E" />
        </g>
      </svg>
      <figcaption className="mt-1 text-center text-[13px] text-muted break-keep">물감을 섞어 새 색을 찾아보는 수업을 그린 예시예요.</figcaption>
    </figure>
  );
}
