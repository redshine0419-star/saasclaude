// 블로그 글 상단에 보여 줄 카드뉴스 (인스타그램용으로 만든 이미지와 같은 것)
// 이미지는 public/blog/cards/{slug}/01.webp … 순서대로 둔다. alt는 카드 글자를 읽을 수 없는 사람(화면 읽기·검색)을 위한 요약이다.
// 새 카드뉴스는 lib/blog/card-news-data.ts 에 원고를 쓰고 scripts/card-news/render.mjs 로 이미지를 만든다.
import { DECKS, END_SLIDE, plainCardText, slideAlt } from './card-news-data';

export type CardNews = { slug: string; images: { src: string; alt: string }[] };

const make = (slug: string, alts: string[]): CardNews => ({
  slug,
  images: alts.map((alt, i) => ({ src: `/blog/cards/${slug}/${String(i + 1).padStart(2, '0')}.webp`, alt })),
});

const endAlt = `${plainCardText(END_SLIDE.title)} ${END_SLIDE.url}`;

const CARD_NEWS: CardNews[] = [
  // 처음 만든 카드뉴스 (원고 형식 이전, 손으로 만든 이미지)
  make('gyoseupso-vs-academy', [
    '학원·교습소·공부방, 뭐가 다를까? 인원·장소·신고 기준을 한 번에 비교',
    '공부방은 법에 있는 이름이 아니에요. 실제 운영에 따라 개인과외교습자(집에서 가르치는 경우) 또는 교습소(별도 공간에서 혼자 1과목)로 신고',
    '절차: 학원은 등록, 교습소·개인과외는 신고. 가르치는 사람: 학원은 원장과 채용 강사, 교습소·개인과외는 교습자 본인. 강사 채용은 학원만 가능',
    '같은 시간 인원: 학원 10명 이상 가능(여러 과목), 교습소 9명 이하·피아노 5명(1과목, 1㎡당 0.3명 이하), 개인과외 9명 이하(여러 과목)',
    '장소: 개인과외는 교습자나 학생의 집(단독·공동주택)에서만. 오피스텔·상가는 인정되지 않으며, 내 집에서는 원칙적으로 1명만 신고',
    '나에게 맞는 형태: 강사 채용·여러 과목은 학원, 혼자 한 과목은 교습소, 집에서 가르치면 개인과외, 나중에 키울 계획이면 학원 기준을 미리 확인',
    '공통으로 지킬 4가지: 교습비 게시·광고 표시, 선행학습 유발 광고 금지, 범죄 경력 조회, 개인정보 보호',
    '자주 묻는 질문: 교습소에서 학원으로 바꾸려면 새로 등록하고 폐소 신고, 교습소는 다른 선생님이 수업할 수 없음, 대학 재학생은 신고 면제지만 휴학생은 신고',
    '더 자세한 내용은 더클 블로그에서. 세부 기준은 개업 전 관할 교육지원청에 확인하세요',
  ]),
  ...DECKS.map((d) => make(d.slug, [...d.slides.map(slideAlt), endAlt])),
];

export function cardNewsFor(slug: string): CardNews | null {
  return CARD_NEWS.find((c) => c.slug === slug) ?? null;
}
