import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { hasSignupConsent, safeNext } from '@/lib/legal/consent';
import { maskEmail } from '@/lib/push';
import { GoogleAuthCard, type AuthIntro } from '@/components/auth/GoogleAuthCard';

export const metadata = { title: '회원가입 — 더클', robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

/** 가입 뒤 갈 곳에 맞는 안내 — 직원 초대면 학원 이름과 초대받은 이메일(가림)을 보여 준다 */
async function introFor(next: string): Promise<{ intro: AuthIntro; invite: boolean }> {
  const inv = next.match(/^\/auth\/accept-invite\?token=([\w-]{8,64})$/);
  if (inv) {
    const invite = await prisma.memberInvite
      .findUnique({ where: { token: inv[1] }, select: { email: true, expiresAt: true, tenant: { select: { name: true } } } })
      .catch(() => null);
    if (invite && invite.expiresAt > new Date()) {
      return {
        invite: true,
        intro: {
          eyebrow: invite.tenant.name,
          title: '직원 초대 수락',
          lead: `초대받은 이메일(${maskEmail(invite.email)})과 같은 Google 계정으로 로그인해 주세요. 로그인하면 바로 학원 관리자 화면으로 이동합니다.`,
          buttonLabel: 'Google로 초대 수락하기',
        },
      };
    }
  }
  if (next.startsWith('/start')) {
    return {
      invite: false,
      intro: {
        title: '학원 홈페이지 만들기',
        lead: 'Google 계정으로 가입하면 바로 학원 홈페이지를 만들 수 있습니다. 로그인한 뒤 이용약관과 개인정보 수집·이용 동의를 받습니다.',
        points: ['베타 기간 3개월 무료, 결제 정보 필요 없음', '학원 정보만 넣으면 홈페이지가 바로 만들어집니다', '이미 가입했다면 같은 버튼으로 로그인됩니다'],
        buttonLabel: 'Google로 시작하기',
      },
    };
  }
  return {
    invite: false,
    intro: {
      title: '회원가입',
      lead: 'Google 계정으로 가입합니다. 로그인한 뒤 이용약관과 개인정보 수집·이용 동의를 받습니다. 이미 가입했다면 같은 버튼으로 로그인됩니다.',
      buttonLabel: 'Google로 가입하기',
    },
  };
}

// 회원가입: Google로 로그인 → 동의 화면 → 원래 가려던 곳 (기본: 학원 홈페이지 만들기)
export default async function SignupPage({ searchParams }: Props) {
  const next = safeNext((await searchParams).next);
  const session = await auth();
  if (session?.user?.email) {
    redirect((await hasSignupConsent(session.user.email)) ? next : `/signup/consent?next=${encodeURIComponent(next)}`);
  }
  const { intro, invite } = await introFor(next);
  return <GoogleAuthCard intro={intro} callbackUrl={`/signup/consent?next=${encodeURIComponent(next)}`} showInviteHelp={invite || !next.startsWith('/start')} />;
}
