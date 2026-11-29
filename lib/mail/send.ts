/**
 * 메일 발송 어댑터. RESEND_API_KEY가 있으면 Resend HTTP API로, 없으면 목(mock)으로 기록만 한다.
 * 다른 서비스로 바꿀 때는 이 파일만 고친다. 로그에는 받는 주소·본문을 남기지 않는다.
 */
import { BRAND_NAME } from '@/lib/brand';
import { OPERATOR } from '@/lib/legal/documents';
export type MailInput = { to: string[]; subject: string; html: string; text: string };
export type MailResult = { sent: boolean; reason?: string };

const RESEND_URL = 'https://api.resend.com/emails';

export async function sendMail(input: MailInput): Promise<MailResult> {
  if (input.to.length === 0) return { sent: false, reason: 'no recipient' };

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log('[mail:mock]', { subject: input.subject, recipients: input.to.length });
    return { sent: false, reason: 'mock' };
  }

  // 도메인 인증 전에는 Resend 기본 발신 주소만 쓸 수 있다
  const from = process.env.MAIL_FROM || `${BRAND_NAME} <onboarding@resend.dev>`;
  // 받은 사람이 '답장'을 누르면 문의 메일(MAIL_REPLY_TO, 없으면 운영 연락처)로 간다 — 발신 주소가 no-reply여도 답장을 받을 수 있게
  const replyTo = process.env.MAIL_REPLY_TO || OPERATOR.privacyEmail;
  try {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: input.to, subject: input.subject, html: input.html, text: input.text, ...(replyTo && { reply_to: replyTo }) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      // Resend 오류 문구는 운영자 화면에만 돌려준다(받는 주소가 들어 있을 수 있어 로그에는 상태 코드만)
      const detail = await res.json().then((d: { message?: string }) => d.message ?? '').catch(() => '');
      console.error('[mail] resend failed:', res.status);
      // 발신 도메인 인증 전 제한은 할 일을 알 수 있게 바꿔 보여 준다
      if (res.status === 403 && /verify a domain/i.test(detail)) {
        return { sent: false, reason: '발신 도메인 인증이 필요합니다 — Resend(resend.com/domains)에서 growweb.me를 인증하고 Vercel 환경변수 MAIL_FROM을 "더클 <no-reply@growweb.me>"처럼 바꾼 뒤 다시 배포해 주세요. 그 전에는 Resend 가입 메일로만 보낼 수 있습니다' };
      }
      return { sent: false, reason: `http ${res.status}${detail ? ` — ${detail}` : ''}` };
    }
    return { sent: true };
  } catch (e) {
    console.error('[mail] resend error:', e instanceof Error ? e.name : 'unknown');
    return { sent: false, reason: 'network' };
  }
}
