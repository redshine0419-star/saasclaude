import type { InvoiceState } from './rules';

/** 수납 화면 공통 색 (관리자 공통 팔레트) */
export const STATE_STYLE: Record<InvoiceState, { background: string; color: string }> = {
  issued: { background: '#EEF1F5', color: '#3B4452' },
  partial: { background: '#FFF4DB', color: '#8A5A00' },
  paid: { background: '#E3F1EA', color: '#1E5645' },
  overdue: { background: '#FDE8E6', color: '#B42318' },
  waived: { background: '#F1EFEA', color: '#5A6270' },
  review: { background: '#FFF4DB', color: '#8A5A00' },
};

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export const card = { background: '#FFFFFF', border: '1px solid #E2DED6', borderRadius: 12, padding: 16 } as const;
export const btn = { height: 40, padding: '0 16px', borderRadius: 8, border: '1px solid #D5D9E0', background: '#FFFFFF', font: 'inherit', fontSize: 14, cursor: 'pointer', color: '#1B2430' } as const;
export const btnPrimary = { ...btn, background: '#1E5645', border: '1px solid #1E5645', color: '#FFFFFF', fontWeight: 600 } as const;
export const input = { height: 40, padding: '0 10px', borderRadius: 8, border: '1px solid #D5D9E0', font: 'inherit', fontSize: 14, background: '#FFFFFF', color: '#1B2430', boxSizing: 'border-box' } as const;
