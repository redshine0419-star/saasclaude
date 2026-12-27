import type { AcademyTenant, LevelTestSlot } from '@/lib/academy-data';
import { weekdayLabel } from '@/lib/weekday';
import { ctaLabels, heroArtFor, heroDefaults, titleLines } from '@/lib/hero';
import GraphArt from '@/components/academy/hero-art/GraphArt';
import PassageArt from '@/components/academy/hero-art/PassageArt';
import ManuscriptArt from '@/components/academy/hero-art/ManuscriptArt';
import ScoreArt from '@/components/academy/hero-art/ScoreArt';
import PaletteArt from '@/components/academy/hero-art/PaletteArt';

export type StudyTheme = 'note' | 'passage' | 'essay' | 'music' | 'atelier';
export const STUDY_THEMES: readonly string[] = ['note', 'passage', 'essay', 'music', 'atelier'];

type Props = {
  theme: StudyTheme;
  tenant: AcademyTenant;
  directorPhoto: string | null;
  levelTestSlots: LevelTestSlot[];
};

/**
 * 테마 D 오답 노트형 · E 지문 분석형 · F 원고지형 · G 오선지형 · H 스케치북형 첫 화면 (2026-12 시안).
 * 큰 제목 두 줄 → 소개 → 상담 버튼(lib/hero ctaLabels). 그림은 대표 사진 > 원장 사진 > 과목에 맞는 그림(lib/hero heroArtFor) > 없음.
 * 글꼴·색·버튼 모양은 테마 토큰(--font-heading, --hero-weight, .study-btn)이 정한다.
 */
export default function HeroSectionStudy({ theme, tenant, directorPhoto, levelTestSlots }: Props) {
  const activeSlots = levelTestSlots.slice(0, 3);
  const def = heroDefaults(theme, tenant.subjects);
  const lines = titleLines(tenant.heroTitle || def.title);
  const photo = tenant.heroPhotos[0] ?? directorPhoto ?? null;
  const art = photo ? null : heroArtFor(theme, tenant.subjects);
  const hasVisual = !!photo || !!art;
  const cta = ctaLabels(theme);

  return (
    <section id="top" className="pt-10 pb-10 md:pt-16 md:pb-16">
      <div className={`acad-wrap grid grid-cols-1 items-center gap-8 md:gap-12 ${hasVisual ? 'md:grid-cols-[1.05fr_0.95fr]' : ''}`}>
        <div className="flex flex-col min-w-0">
          {tenant.heroBadge && <p className="acad-eyebrow">{tenant.heroBadge}</p>}

          <h1 className={`study-title m-0 mb-5 text-ink leading-[1.16] break-keep ${hasVisual ? 'text-[40px] md:text-[clamp(46px,5.2vw,78px)]' : 'text-[46px] md:text-[clamp(56px,7.5vw,112px)]'}`}>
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
              className="study-btn inline-flex items-center h-[52px] px-6 font-bold text-[16px] no-underline"
            >
              {cta.long}
            </a>
            {tenant.kakaoChannelUrl && (
              <a
                href={tenant.kakaoChannelUrl}
                className="hidden md:inline-flex items-center h-[52px] px-5 border-2 border-input-line bg-surface text-ink font-bold text-[16px] no-underline hover:border-ink"
                style={{ borderRadius: 'var(--btn-radius)' }}
              >
                카카오톡 채널 상담
              </a>
            )}
          </div>

          {activeSlots.length > 0 && (
            <p className="m-0 mt-6 text-[14px] text-muted">
              <strong className="text-ink">이번 주 {cta.slot} 가능 시간</strong>{' '}
              {activeSlots.map((s) => `${s.weekday !== null ? weekdayLabel(s.weekday) : ''} ${s.time ?? ''}`.trim()).join(' · ')}
            </p>
          )}
        </div>

        {photo && (
          <div className="w-full aspect-[4/3] md:aspect-[5/6] bg-subtle overflow-hidden" style={{ borderRadius: 'var(--card-radius)' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={tenant.heroPhotos[0] ? `${tenant.name} 교실` : `${tenant.name} 원장`} className="w-full h-full object-cover" />
          </div>
        )}
        {art === 'graph' && <GraphArt />}
        {art === 'passage' && <PassageArt />}
        {art === 'manuscript' && <ManuscriptArt />}
        {art === 'score' && <ScoreArt />}
        {art === 'palette' && <PaletteArt />}
      </div>
    </section>
  );
}
