import { prisma } from '@/lib/prisma';
import { GoogleAuthCard, type AuthIntro } from '@/components/auth/GoogleAuthCard';

export const metadata = { title: '로그인 — 더클', robots: { index: false } };

// 외부 주소로의 오픈 리다이렉트를 막기 위해 같은 사이트의 경로만 허용한다.
function safeCallback(raw: string | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/';
  return raw;
}

/** 들어온 경로에 맞는 안내 — 학원 관리자면 학원 이름을 보여 준다 */
async function introFor(target: string): Promise<AuthIntro> {
  if (target.startsWith('/start')) {
    return {
      title: '학원 홈페이지 만들기',
      lead: 'Google 계정으로 로그인하면 바로 학원 홈페이지를 만들 수 있습니다.',
      points: ['베타 기간 3개월 무료, 결제 정보 필요 없음', '학원 정보만 넣으면 홈페이지가 바로 만들어집니다'],
      buttonLabel: 'Google로 시작하기',
    };
  }
  if (target.startsWith('/platform')) {
    return { eyebrow: '더클 운영', title: '운영자 로그인', lead: '운영자 Google 계정으로 로그인해 주세요.', buttonLabel: 'Google 계정으로 로그인' };
  }
  const m = target.match(/^\/([a-z0-9-]{2,40})\/admin(?:[/?#]|$)/);
  if (m) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: m[1] }, select: { name: true } }).catch(() => null);
    if (tenant) {
      return {
        eyebrow: tenant.name,
        title: '관리자 로그인',
        lead: '원장님 또는 원장님이 초대한 직원의 Google 계정으로 로그인해 주세요.',
        buttonLabel: 'Google 계정으로 로그인',
      };
    }
  }
  return { title: '원장·직원 로그인', lead: '더클에 가입한 Google 계정으로 로그인해 주세요. 처음이면 같은 버튼으로 가입이 시작됩니다.', buttonLabel: 'Google 계정으로 로그인' };
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  const target = safeCallback(callbackUrl);
  return <GoogleAuthCard intro={await introFor(target)} callbackUrl={target} showInviteHelp={!target.startsWith('/platform')} />;
}
