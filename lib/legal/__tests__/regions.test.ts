import { describe, expect, it } from 'vitest';
import { neonRegionCode, neonRegionLabel, vercelRegionLabel } from '../regions';
import { publicLine } from '@/components/legal/LegalDoc';

describe('국외 이전 지역 표시', () => {
  it('Vercel 함수 지역 코드를 국가·도시로', () => {
    expect(vercelRegionLabel('iad1')).toBe('미국(워싱턴 D.C.)');
    expect(vercelRegionLabel('icn1')).toBe('대한민국(서울)');
    expect(vercelRegionLabel(undefined)).toBe('미국');
    expect(vercelRegionLabel('zzz9')).toBe('미국');
  });
  it('Neon 주소에서 리전을 읽는다', () => {
    const url = 'postgresql://u:p@ep-cool-name-123-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
    expect(neonRegionCode(url)).toBe('ap-southeast-1');
    expect(neonRegionLabel(url)).toBe('싱가포르');
    expect(neonRegionLabel('postgresql://u:p@ep-x.us-east-2.aws.neon.tech/db')).toBe('미국(오하이오)');
    expect(neonRegionLabel('postgresql://u:p@localhost:5432/db')).toBe('미국');
  });
});

describe('공개 화면에서 운영자 메모 숨기기', () => {
  it('TODO 메모만 있는 줄은 비고, 문장 끝 메모는 지운다', () => {
    expect(publicLine('[TODO(확인 필요): 환불 기준]')).toBe('');
    expect(publicLine('TODO(확인 필요): 연락처 확정')).toBe('');
    expect(publicLine('세부 결제 조건은 요금 안내 화면에 따릅니다. [TODO(확인 필요): 부가세·결제일·영수증]')).toBe('세부 결제 조건은 요금 안내 화면에 따릅니다.');
    expect(publicLine('· Vercel Inc. — 웹 서비스 호스팅')).toBe('· Vercel Inc. — 웹 서비스 호스팅');
  });
});
