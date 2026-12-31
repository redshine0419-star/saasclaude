import { NextResponse } from 'next/server';
import { studentAccess, type StudentAccess } from '@/lib/students/access';

/**
 * 수납 API 권한 (2026-12 결정): 납부 기록은 원장·직원 모두, 청구서 만들기·금액 수정·면제·기록 삭제·설정은 원장만.
 */
export function tuitionAccess(slug: string, opts: { ownerOnly?: boolean } = {}): Promise<StudentAccess | NextResponse> {
  return studentAccess(slug, opts);
}
