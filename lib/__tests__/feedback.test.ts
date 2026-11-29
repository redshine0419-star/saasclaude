import { describe, it, expect } from 'vitest';
import { parseFeedbackInput } from '../feedback';

describe('의견 보내기 입력', () => {
  it('종류와 내용이 있어야 한다', () => {
    expect(parseFeedbackInput({ category: 'x', content: '불편해요 정말로' }, 'a1').ok).toBe(false);
    expect(parseFeedbackInput({ category: 'bug', content: '짧' }, 'a1').ok).toBe(false);
    const r = parseFeedbackInput({ category: 'feature', content: '  출결 자동 알림이 있으면 좋겠어요  ', asEvent: true }, 'a1');
    expect(r.ok && r.data).toEqual({ category: 'feature', content: '출결 자동 알림이 있으면 좋겠어요', pagePath: null, asEvent: true });
  });
  it('보던 화면은 그 학원 관리자 경로만 받는다', () => {
    const ok = parseFeedbackInput({ category: 'bug', content: '저장이 안 돼요', pagePath: '/a1/admin/classes' }, 'a1');
    expect(ok.ok && ok.data.pagePath).toBe('/a1/admin/classes');
    for (const bad of ['/b2/admin/classes', 'https://evil.example/a1/admin', '/a1/admin/"><script>']) {
      const r = parseFeedbackInput({ category: 'bug', content: '저장이 안 돼요', pagePath: bad }, 'a1');
      expect(r.ok && r.data.pagePath).toBe(null);
    }
  });
  it('3000자까지만', () => {
    const r = parseFeedbackInput({ category: 'inconvenience', content: '가'.repeat(5000) }, 'a1');
    expect(r.ok && r.data.content.length).toBe(3000);
  });
});
