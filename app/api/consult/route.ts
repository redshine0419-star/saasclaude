import { rateLimit } from '@/lib/security/rate-limit';
import { after, NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { runDiagnosis } from '@/lib/diagnosis/run';
import { notifyOperator } from '@/lib/mail/operator';
import { sendMail } from '@/lib/mail/send';
import { maskEmailAddr, normalizeEmail, renderDiagnosisMail } from '@/lib/diagnosis/result-mail';
import { pushToOperators } from '@/lib/push';

const SCORE_LABEL = { homepage: '홈페이지 현황', seo: 'SEO 노출도', conversion: '상담 전환 구조', mobile: '모바일 최적화' } as const;

export const maxDuration = 20;

function text(v: unknown, max: number) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export async function POST(req: NextRequest) {
  // 무료 진단은 외부 주소를 가져오므로 더 엄격하게: 10분에 5건, 하루 20건
  const limited = (await rateLimit(req, 'diagnosis', { limit: 5, windowSec: 600 })) ?? (await rateLimit(req, 'diagnosis-day', { limit: 20, windowSec: 86400 }));
  if (limited) return limited;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: '입력 오류' }, { status: 400 });

  const academyName = text(body.academyName, 60);
  const area = text(body.area, 60);
  const subject = text(body.subject, 40);
  const email = normalizeEmail(body.email);
  const currentUrl = text(body.currentUrl, 500) || null;

  if (!academyName || !area || !subject) {
    return NextResponse.json({ error: '필수 항목을 모두 입력해주세요.' }, { status: 400 });
  }
  if (!email) {
    return NextResponse.json({ error: '결과를 받을 이메일 주소를 정확히 입력해주세요.' }, { status: 400 });
  }
  // 필수: 개인정보 수집·이용 (예전 화면은 agreed만 보낸다)
  if (body.agreePrivacy !== true && body.agreed !== true) {
    return NextResponse.json({ error: '개인정보 수집·이용에 동의해주세요.' }, { status: 400 });
  }
  const now = new Date();

  const record = await prisma.diagnosticRequest.create({
    data: { academyName, area, subject, email, currentUrl, privacyAgreedAt: now, adAgreedAt: body.agreeAd === true ? now : null, partnerApply: body.partnerApply === true },
  });

  // 자동 진단: 결과를 바로 보여주고, 운영자는 P-03에서 필요할 때만 보완한다.
  const result = await runDiagnosis(currentUrl);
  const scores = {
    homepage: { score: result.items.homepage.score, note: result.items.homepage.note },
    seo: { score: result.items.seo.score, note: result.items.seo.note },
    conversion: { score: result.items.conversion.score, note: result.items.conversion.note },
    mobile: { score: result.items.mobile.score, note: result.items.mobile.note },
    auto: { kind: result.kind, platform: result.platform ?? null, at: new Date().toISOString(), items: result.items },
  };
  await prisma.diagnosticRequest.update({
    where: { id: record.id },
    data: {
      scores: scores as unknown as Prisma.InputJsonValue,
      status: 'done',
      resultNote: '자동 진단 완료',
    },
  });

  after(() =>
    notifyOperator({
      subject: `[더클] ${body.partnerApply === true ? '[파트너 신청] ' : ''}무료 진단 신청 — ${academyName}`,
      heading: body.partnerApply === true ? '첫 파트너 학원 신청이 들어왔습니다 (무료 진단 포함)' : '무료 진단 신청이 들어왔습니다',
      rows: [
        ['학원명', academyName],
        ['지역 · 과목', `${area} · ${subject}`],
        ['이메일', maskEmailAddr(email)],
        ['현재 홈페이지', currentUrl ?? '없음'],
        ...(Object.keys(SCORE_LABEL) as (keyof typeof SCORE_LABEL)[]).map(
          (k): [string, string] => [SCORE_LABEL[k], `${result.items[k].score}/3 · ${result.items[k].note}`],
        ),
      ],
      linkPath: '/platform/diagnosis',
      linkLabel: '플랫폼 관리자에서 보기',
    }),
  );
  // 신청자에게 결과 메일 (실패해도 결과 화면은 그대로 보인다)
  after(() => {
    const m = renderDiagnosisMail({ id: record.id, academyName, area, subject }, scores, '');
    return sendMail({ to: [email], ...m }).then(() => undefined).catch(() => undefined);
  });
  // 운영자 앱 알림 (연락처는 넣지 않는다)
  after(() =>
    pushToOperators({
      title: `${body.partnerApply === true ? '⭐ 파트너 신청 · ' : ''}무료 진단 신청 — ${academyName}`,
      body: [`${area} · ${subject}`, currentUrl ? '홈페이지 있음' : '홈페이지 없음', body.agreeAd === true ? '광고성 수신 동의' : ''].filter(Boolean).join(' · '),
      url: '/platform/diagnosis',
      tag: 'op-diagnosis',
    }).catch(() => 0),
  );

  return NextResponse.json({ ok: true, id: record.id });
}
