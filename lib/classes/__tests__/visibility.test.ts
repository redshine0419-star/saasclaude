import { describe, expect, it } from 'vitest';
import { hiddenClassReason, isPublicClass } from '../visibility';

describe('빈 반은 홈페이지에 보이지 않는다', () => {
  it('막 추가한 기본 반은 숨긴다', () => {
    expect(isPublicClass({ name: '새 반', days: [], startTime: null })).toBe(false);
    expect(isPublicClass({ name: '새 반', days: ['월'], startTime: '16:00' })).toBe(false);
    expect(isPublicClass({ name: '  ', days: ['월'] })).toBe(false);
  });
  it('이름만 있고 정보가 하나도 없으면 숨긴다', () => {
    expect(hiddenClassReason({ name: '중2 심화반', days: [], startTime: null, gradeBand: null, description: '' })).toMatch(/요일/);
  });
  it('이름과 정보가 하나라도 있으면 보인다', () => {
    expect(isPublicClass({ name: '중2 심화반', days: ['월', '수'] })).toBe(true);
    expect(isPublicClass({ name: '초등 영어', days: [], gradeBand: '초3~4' })).toBe(true);
    expect(isPublicClass({ name: '개별 지도반', days: [], description: '시간은 상담 후 정합니다' })).toBe(true);
  });
});
