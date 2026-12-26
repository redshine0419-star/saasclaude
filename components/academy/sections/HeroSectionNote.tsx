import type { AcademyTenant, LevelTestSlot } from '@/lib/academy-data';
import { weekdayLabel } from '@/lib/weekday';
import { heroDefaults, titleLines } from '@/lib/hero';

type Props = {
  tenant: AcademyTenant;
  directorPhoto: string | null;
  levelTestSlots: LevelTestSlot[];
};

/** 수학 학원이면 사진이 없을 때 '학생 연필 + 선생님 펜' 그래프 그림을 쓴다 */
export function showsMathArt(subjects: string | null, photo: string | null): boolean {
  return !photo && !!subjects && subjects.includes('수학');
}

/**
 * 테마 D 오답 노트형 첫 화면 (2026-12 시안).
 * 큰 제목 두 줄 → 소개 → 레벨테스트 버튼. 그림은 대표 사진 > 원장 사진 > (수학) 그래프 > 없음.
 */
export default function HeroSectionNote({ tenant, directorPhoto, levelTestSlots }: Props) {
  const activeSlots = levelTestSlots.slice(0, 3);
  const def = heroDefaults('note', tenant.subjects);
  const lines = titleLines(tenant.heroTitle || def.title);
  const photo = tenant.heroPhotos[0] ?? directorPhoto ?? null;
  const art = showsMathArt(tenant.subjects, photo);
  const hasVisual = !!photo || art;

  return (
    <section id="top" className="pt-10 pb-10 md:pt-16 md:pb-16">
      <div className={`acad-wrap grid grid-cols-1 items-center gap-8 md:gap-12 ${hasVisual ? 'md:grid-cols-[1.05fr_0.95fr]' : ''}`}>
        <div className="flex flex-col min-w-0">
          {tenant.heroBadge && <p className="acad-eyebrow">{tenant.heroBadge}</p>}

          <h1 className={`m-0 mb-5 font-medium text-ink leading-[1.12] tracking-[-0.035em] break-keep ${hasVisual ? 'text-[44px] md:text-[clamp(48px,5.6vw,84px)]' : 'text-[48px] md:text-[clamp(56px,8vw,120px)]'}`}>
            {lines.map((l, i) => (
              <span key={i}>{i > 0 && <br />}{l}</span>
            ))}
          </h1>

          <p className="m-0 mb-7 text-[16px] md:text-[19px] leading-[1.65] text-body max-w-[34em] break-keep">
            {tenant.heroSubtitle || def.subtitle}
          </p>

          <div className="flex flex-wrap gap-2.5">
            <a
              href={`/${tenant.slug}/consult?type=${encodeURIComponent('레벨테스트 예약')}`}
              className="note-btn inline-flex items-center h-[52px] px-6 rounded-[4px] bg-ink text-white font-bold text-[16px] no-underline"
            >
              레벨테스트 예약하기
            </a>
            {tenant.kakaoChannelUrl && (
              <a
                href={tenant.kakaoChannelUrl}
                className="hidden md:inline-flex items-center h-[52px] px-5 rounded-[4px] border-2 border-input-line bg-surface text-ink font-bold text-[16px] no-underline hover:border-ink"
              >
                카카오톡 채널 상담
              </a>
            )}
          </div>

          {activeSlots.length > 0 && (
            <p className="m-0 mt-6 text-[14px] text-muted">
              <strong className="text-ink">이번 주 레벨테스트 가능 시간</strong>{' '}
              {activeSlots.map((s) => `${s.weekday !== null ? weekdayLabel(s.weekday) : ''} ${s.time ?? ''}`.trim()).join(' · ')}
            </p>
          )}
        </div>

        {photo && (
          <div className="w-full aspect-[4/3] md:aspect-[5/6] rounded-[6px] bg-subtle overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={tenant.heroPhotos[0] ? `${tenant.name} 교실` : `${tenant.name} 원장`} className="w-full h-full object-cover" />
          </div>
        )}
        {art && <NoteGraphArt />}
      </div>
    </section>
  );
}

/** 학생이 부호를 잘못 옮긴 그래프(연필)와 선생님이 고친 그래프(펜)를 같은 모눈 위에 겹친다 */
function NoteGraphArt() {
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
