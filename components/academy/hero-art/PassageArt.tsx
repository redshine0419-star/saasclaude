/**
 * 테마 E (영어): 지문 한 문장을 구문 단위로 끊어 읽고(/), 핵심 어휘에 형광펜과 뜻풀이를 단다.
 * 문장은 더클이 직접 쓴 예문이다 (교재·기출 인용 아님).
 */
const CHUNKS: { t: string; mark?: string }[][] = [
  [{ t: 'Reading slowly' }],
  [{ t: 'is not a ' }, { t: 'weakness', mark: '약점' }, { t: ';' }],
  [{ t: 'it is how ' }, { t: 'careful', mark: '신중한' }, { t: ' readers' }],
  [{ t: 'notice', mark: '알아채다' }, { t: ' what others miss.' }],
];

export default function PassageArt() {
  return (
    <figure className="m-0 w-full max-w-[500px] justify-self-center">
      <div className="passage-art rounded-[10px] border border-line bg-surface px-6 py-7 md:px-9 md:py-10" style={{ boxShadow: 'var(--section-shadow)' }}>
        <p className="m-0 mb-5 text-[13px] font-bold text-label">다음 글을 읽고 물음에 답하시오.</p>
        <p lang="en" className="passage-text m-0 text-[22px] md:text-[27px] leading-[2.35] text-ink">
          {CHUNKS.map((chunk, i) => (
            <span key={i}>
              {chunk.map((w, j) =>
                w.mark ? (
                  <ruby key={j} className="passage-mark">{w.t}<rt lang="ko">{w.mark}</rt></ruby>
                ) : (
                  <span key={j}>{w.t}</span>
                ),
              )}
              {i < CHUNKS.length - 1 && <span className="passage-slash" aria-hidden="true"> / </span>}
            </span>
          ))}
        </p>
      </div>
      <figcaption className="mt-3 text-[13px] text-muted text-center break-keep">
        구문을 끊어 읽고(/), 핵심 어휘에 뜻을 달아 둔 예문이에요.
      </figcaption>
    </figure>
  );
}
