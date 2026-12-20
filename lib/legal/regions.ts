/**
 * 개인정보처리방침 '국외 이전' 표의 이전 국가·지역 — 운영 설정에서 읽는다 (2026-12).
 * - Vercel: 함수가 도는 지역(VERCEL_REGION, 예: iad1). 없으면 프로젝트 기본(미국).
 * - Neon: DATABASE_URL 호스트의 리전(예: ep-xx.ap-southeast-1.aws.neon.tech → 싱가포르).
 * 모르는 값이면 회사 소재국(미국)만 쓴다. 화면에 '[ ]' 자리표시가 남지 않게 한다.
 */

const VERCEL: Record<string, string> = {
  iad1: '미국(워싱턴 D.C.)', cle1: '미국(클리블랜드)', pdx1: '미국(오리건)', sfo1: '미국(샌프란시스코)',
  icn1: '대한민국(서울)', hnd1: '일본(도쿄)', kix1: '일본(오사카)', sin1: '싱가포르', hkg1: '홍콩', bom1: '인도(뭄바이)', syd1: '호주(시드니)',
  fra1: '독일(프랑크푸르트)', lhr1: '영국(런던)', cdg1: '프랑스(파리)', arn1: '스웨덴(스톡홀름)', dub1: '아일랜드(더블린)',
  gru1: '브라질(상파울루)', cpt1: '남아프리카공화국(케이프타운)', dxb1: '아랍에미리트(두바이)',
};

const NEON: Record<string, string> = {
  'us-east-1': '미국(버지니아 북부)', 'us-east-2': '미국(오하이오)', 'us-west-2': '미국(오리건)',
  'eu-central-1': '독일(프랑크푸르트)', 'eu-west-2': '영국(런던)', 'ap-southeast-1': '싱가포르', 'ap-southeast-2': '호주(시드니)',
  'ap-northeast-1': '일본(도쿄)', 'ap-northeast-2': '대한민국(서울)', 'sa-east-1': '브라질(상파울루)',
  eastus2: '미국(버지니아)', westus3: '미국(애리조나)', germanywestcentral: '독일(프랑크푸르트)',
};

export function vercelRegionLabel(code: string | undefined = process.env.VERCEL_REGION): string {
  const c = (code ?? '').split(',')[0].trim().toLowerCase();
  return VERCEL[c] ?? '미국';
}

/** DATABASE_URL에서 Neon 리전 코드 (없으면 null) */
export function neonRegionCode(dbUrl: string | undefined = process.env.DATABASE_URL): string | null {
  if (!dbUrl) return null;
  try {
    const host = new URL(dbUrl).hostname;
    const m = host.match(/\.([a-z0-9-]+)\.(?:aws|azure)\.neon\.tech$/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

export function neonRegionLabel(dbUrl?: string): string {
  const code = neonRegionCode(dbUrl ?? process.env.DATABASE_URL);
  return (code && NEON[code]) ?? '미국';
}
