/** 보낼 문자 — 화면(클라이언트)에서도 쓰는 값. DB를 쓰지 않는다 */
/** 문구를 학원이 고칠 수 있는 종류 (상담 학부모에게) */
export type TemplatedSmsKind = 'receipt' | 'reminder' | 'followup';
/** test_link: 재원생에게 보내는 시험 링크 (학생 번호로) · tuition_bill/tuition_overdue: 교습비 안내·미납 안내 (학부모 번호로, refKey = 청구서 id) */
export type SmsKind = TemplatedSmsKind | 'test_link' | 'tuition_bill' | 'tuition_overdue';
export const SMS_KIND_LABEL: Record<SmsKind, string> = { receipt: '접수 확인', reminder: '레벨테스트 전날 안내', followup: '상담 후 안내', test_link: '시험 링크', tuition_bill: '교습비 안내', tuition_overdue: '미납 안내' };
export const isSmsKind = (k: unknown): k is SmsKind => typeof k === 'string' && Object.hasOwn(SMS_KIND_LABEL, k);
export const isTemplatedSmsKind = (k: unknown): k is TemplatedSmsKind => k === 'receipt' || k === 'reminder' || k === 'followup';
export const SMS_VARS = ['#{학원명}', '#{학부모명}', '#{학생학년}', '#{테스트일시}'] as const;

/** 학생 시험 링크 문자 (학원이 고치지 않는 고정 문구) */
export function testLinkSms(academy: string, student: string, testTitle: string, url: string): string {
  return `[${academy}] ${student} 학생, "${testTitle}" 시험 링크입니다. 휴대폰으로 열어 풀어 주세요. 제출하면 바로 채점됩니다.\n${url}`;
}

/**
 * 교습비 안내·미납 안내 (정보성, 고정 문구). 학원이 설정 › 수납에 적은 안내 문구(계좌·결제 링크·문의 전화)를 붙인다.
 * 광고성 내용은 넣지 않는다. 더클은 돈을 받지 않으므로 더클 계좌·링크는 절대 넣지 않는다.
 */
const wonText = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const monthText = (period: string) => `${Number(period.slice(5, 7))}월`;
const dayText = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;
export function tuitionBillSms(v: { academy: string; student: string; period: string; amount: number; dueDate: string; guide: string | null }): string {
  const head = `[${v.academy}] ${v.student} 학생 ${monthText(v.period)} 교습비 ${wonText(v.amount)} 안내드립니다. ${dayText(v.dueDate)}까지 내 주시면 됩니다.`;
  return v.guide?.trim() ? `${head}\n${v.guide.trim()}` : head;
}
export function tuitionOverdueSms(v: { academy: string; student: string; period: string; remaining: number; guide: string | null }): string {
  const head = `[${v.academy}] ${v.student} 학생 ${monthText(v.period)} 교습비 ${wonText(v.remaining)}이 아직 확인되지 않아 안내드립니다. 이미 내셨다면 알려 주세요. 확인 후 바로 정리하겠습니다.`;
  return v.guide?.trim() ? `${head}\n${v.guide.trim()}` : head;
}
