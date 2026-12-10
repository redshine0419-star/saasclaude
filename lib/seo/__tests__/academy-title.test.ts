import { describe, expect, it } from 'vitest';
import { academyPageTitle, academySeoTitle, autoSeoTitle, checkSeoTitle, regionFromAddress } from '../academy-title';

describe('검색 결과 제목', () => {
  it('주소에서 동네 이름을 찾는다', () => {
    expect(regionFromAddress('서울 강남구 삼성로 123 (대치동)')).toBe('대치동');
    expect(regionFromAddress('서울특별시 강남구 대치동 123-4 2층')).toBe('대치동');
    expect(regionFromAddress('서울 노원구 상계3동 12')).toBe('상계동');
    expect(regionFromAddress('경기 화성시 동탄대로 100')).toBe('화성시');
    expect(regionFromAddress('서울 마포구 월드컵로 10')).toBe('마포구');
    expect(regionFromAddress('경기 양평군 양평읍 1')).toBe('양평읍');
    expect(regionFromAddress(null)).toBeNull();
  });

  it('동네 + 과목 + 학원 이름으로 자동으로 만든다', () => {
    expect(autoSeoTitle({ name: '해봄학원', address: '서울 강남구 대치동 1', subjects: '수학, 영어' })).toBe('대치동 수학·영어학원 | 해봄학원');
    expect(autoSeoTitle({ name: '해봄수학학원', address: '서울 강남구 대치동 1', subjects: '수학' })).toBe('대치동 수학학원 | 해봄수학학원');
    expect(autoSeoTitle({ name: '해봄 영어교습소', address: '서울 강남구 대치동 1', subjects: '영어, 수학' })).toBe('대치동 영어·수학교습소 | 해봄 영어교습소');
    // 학원 이름에 동네가 있으면 겹쳐 쓰지 않는다
    expect(autoSeoTitle({ name: '대치동 해봄학원', address: '서울 강남구 대치동 1', subjects: '수학' })).toBe('수학학원 | 대치동 해봄학원');
    // 주소·과목이 없으면 학원 이름만
    expect(autoSeoTitle({ name: '해봄학원' })).toBe('해봄학원');
  });

  it('원장이 쓴 제목이 우선하고, 다른 화면은 앞에 화면 이름을 붙인다', () => {
    const t = { name: '해봄학원', address: '서울 강남구 대치동 1', subjects: '수학', seoTitle: '대치동 중등 수학 내신 | 해봄학원' };
    expect(academySeoTitle(t)).toBe('대치동 중등 수학 내신 | 해봄학원');
    expect(academyPageTitle('수업 안내', { ...t, seoTitle: null })).toBe('수업 안내 — 대치동 수학학원 | 해봄학원');
  });

  it('직접 쓴 제목은 서버에서 검사한다', () => {
    expect(checkSeoTitle('', '해봄학원')).toEqual({ ok: true, value: null });
    expect(checkSeoTitle('  대치동  수학학원 | 해봄학원 ', '해봄학원')).toEqual({ ok: true, value: '대치동 수학학원 | 해봄학원' });
    expect(checkSeoTitle('대치동 수학학원', '해봄학원')).toMatchObject({ ok: false });
    expect(checkSeoTitle('대치동 1위 수학 | 해봄학원', '해봄학원')).toMatchObject({ ok: false });
    expect(checkSeoTitle('성적 향상 보장 해봄학원', '해봄학원')).toMatchObject({ ok: false });
    expect(checkSeoTitle('수학 수학 수학 해봄학원', '해봄학원')).toMatchObject({ ok: false });
    expect(checkSeoTitle('가'.repeat(41) + '해봄학원', '해봄학원')).toMatchObject({ ok: false });
  });
});
