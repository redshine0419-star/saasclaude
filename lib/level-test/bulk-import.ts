// 문제은행 일괄 등록 — 한글·워드·PDF에서 복사한 글, 또는 엑셀(CSV·붙여넣은 표)을 문항 입력값으로 바꾼다.
// 브라우저(미리보기)와 서버(저장)가 함께 쓴다. 결과는 parseQuestionInput으로 한 번 더 검증한다.

import { LIMITS, parseQuestionInput, type QuestionInput } from './question-input';

export const BULK_MAX = 200;

/** 모든 문항에 공통으로 넣을 값 (글에 적혀 있으면 그 값이 우선) */
export type BulkDefaults = { subject: string; grade: string; unit: string; difficulty: number; points: number };

export type BulkItem = {
  /** 원문에서의 문항 번호(붙여넣기) 또는 줄 번호(CSV) — 미리보기 표시용 */
  no: string;
  /** parseQuestionInput에 넘길 값 */
  raw: Record<string, unknown>;
  /** 저장할 수 있는 값 (검증 통과) */
  value: QuestionInput | null;
  /** 저장할 수 없는 이유 */
  error: string | null;
  /** 저장은 되지만 확인이 필요한 점 */
  warnings: string[];
};

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩';
const CIRCLED_RE = /[①②③④⑤⑥⑦⑧⑨⑩]/;

function finish(no: string, raw: Record<string, unknown>, warnings: string[]): BulkItem {
  const r = parseQuestionInput(raw);
  return r.ok ? { no, raw, value: r.value, error: null, warnings } : { no, raw, value: null, error: r.error, warnings };
}

/** "③", "3", "(3)", "3번", 보기 글자 그대로 → 보기 번호(1부터). 못 찾으면 null */
export function choiceIndex(answer: string, choices: string[]): number | null {
  const a = answer.trim();
  const c = CIRCLED.indexOf(a[0] ?? '');
  if (c >= 0) return c + 1;
  const m = a.match(/^\(?\s*(\d{1,2})\s*\)?\s*번?$/);
  if (m) return Number(m[1]);
  const i = choices.findIndex((x) => x.trim() === a);
  return i >= 0 ? i + 1 : null;
}

/** 단답형 정답 여러 개: "또는", "|", 줄바꿈, ", "(쉼표+띄어쓰기)로 나눈다. 1/2, 1,000은 나누지 않는다 */
export function splitAnswers(s: string): string[] {
  return s.split(/\s*(?:또는|\||\n)\s*|,\s+/).map((x) => x.trim()).filter(Boolean);
}

type TypeHint = 'choice' | 'short' | 'essay' | null;
function typeHint(s: string): TypeHint {
  if (/서술형|논술형/.test(s)) return 'essay';
  if (/단답형|주관식/.test(s)) return 'short';
  if (/객관식|선다형/.test(s)) return 'choice';
  return null;
}

/** 보기·정답·해설을 모아 유형을 정하고 입력값을 만든다 (붙여넣기·CSV 공통) */
function build(
  no: string,
  f: { hint: TypeHint; body: string; choices: string[]; answer: string; explanation: string; unit?: string; grade?: string; subject?: string; difficulty?: number; points?: number },
  d: BulkDefaults,
): BulkItem {
  const warnings: string[] = [];
  const choices = f.choices.map((c) => c.trim()).filter(Boolean);
  let type: 'choice' | 'short' | 'essay';
  if (f.hint) type = f.hint;
  else if (choices.length >= 2) type = 'choice';
  else if (f.answer.trim()) type = 'short';
  else {
    type = 'essay';
    warnings.push('정답이 없어 서술형(선생님 채점)으로 넣습니다. 단답형이면 "정답:"을 적어 주세요.');
  }

  let answers: string[] = [];
  let explanation = f.explanation.trim();
  if (type === 'choice') {
    const parts = f.answer.split(/[,\s]+/).filter(Boolean);
    const idx = f.answer.trim() ? choiceIndex(parts.length > 1 && !choices.includes(f.answer.trim()) ? parts[0] : f.answer, choices) : null;
    if (parts.length > 1 && !choices.includes(f.answer.trim())) warnings.push('정답이 여러 개로 보여 첫 번째만 넣었습니다.');
    if (idx !== null) answers = [String(idx)];
  } else if (type === 'short') {
    answers = splitAnswers(f.answer);
    if (answers.length > 1) warnings.push(`정답 ${answers.length}개를 모두 정답으로 처리합니다.`);
  } else if (f.answer.trim()) {
    // 서술형에 적은 답은 모범답안으로 해설에 넣는다 (서술형은 자동 채점하지 않는다)
    explanation = `모범답안: ${f.answer.trim()}${explanation ? `\n${explanation}` : ''}`;
  }
  if (f.body.length > LIMITS.body) warnings.push(`본문이 길어 ${LIMITS.body}자까지만 넣습니다.`);
  if (type === 'choice' && choices.length > LIMITS.choices) warnings.push(`보기가 많아 저장할 수 없습니다 (최대 ${LIMITS.choices}개).`);

  const raw = {
    type,
    subject: f.subject?.trim() || d.subject,
    grade: f.grade?.trim() || d.grade,
    unit: f.unit?.trim() || d.unit,
    difficulty: f.difficulty || d.difficulty,
    points: f.points || d.points,
    body: f.body.trim(),
    imageUrl: '',
    choices: type === 'choice' ? choices : null,
    answers,
    explanation,
  };
  return finish(no, raw, warnings);
}

// ── 1. 글 붙여넣기 ─────────────────────────────────────────────

/** 문항 시작 줄: "1.", "1)", "1번", "문제 1.", "[1]" */
const START_RE = /^\s*(?:문제\s*)?\[?(\d{1,3})\s*(?:[.)\]]|번[.):]?)\s*(.*)$/;

/**
 * 시험지 글을 문항으로 나눈다. 문항 번호는 1, 2, 3…처럼 차례대로 늘어날 때만 새 문항으로 본다
 * (본문 속 "2. 다음 중" 같은 줄을 잘못 나누지 않게). 번호가 없으면 빈 줄 두 개로 나눈다.
 */
export function parsePastedQuestions(text: string, d: BulkDefaults): BulkItem[] {
  const lines = text.replace(/\r\n?/g, '\n').replace(/ /g, ' ').split('\n');
  type Block = { no: string; lines: string[]; numbered: boolean };
  const blocks: Block[] = [];
  let expect: number | null = null;
  for (const line of lines) {
    const m = line.match(START_RE);
    const n = m ? Number(m[1]) : NaN;
    if (m && (expect === null ? n <= 3 : n === expect)) {
      blocks.push({ no: m[1], lines: [m[2]], numbered: true });
      expect = n + 1;
    } else if (blocks.length) {
      blocks[blocks.length - 1].lines.push(line);
    } else if (line.trim()) {
      blocks.push({ no: '1', lines: [line], numbered: false });
    }
  }
  // 맨 위 제목·안내문(번호 없는 앞부분)은 문항이 아니다
  if (blocks.length > 1 && !blocks[0].numbered) blocks.shift();
  // 번호 없이 붙여 넣은 글: 빈 줄 두 개 이상을 문항 구분으로 본다
  if (blocks.length === 1 && expect === null) {
    const chunks = text.replace(/\r\n?/g, '\n').split(/\n\s*\n\s*\n+/).filter((c) => c.trim());
    if (chunks.length > 1) return chunks.slice(0, BULK_MAX).map((c, i) => parseBlock(String(i + 1), c.split('\n'), d));
  }
  return blocks.slice(0, BULK_MAX).map((b) => parseBlock(b.no, b.lines, d));
}

function parseBlock(no: string, lines: string[], d: BulkDefaults): BulkItem {
  const body: string[] = [];
  const choices: string[] = [];
  let answer = '';
  let explanation: string[] = [];
  let unit = '';
  let difficulty: number | undefined;
  let points: number | undefined;
  let hint: TypeHint = null;
  let mode: 'body' | 'choice' | 'answer' | 'explanation' = 'body';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (mode === 'explanation') explanation.push('');
      else if (mode === 'body') body.push('');
      continue;
    }
    let m: RegExpMatchArray | null;
    // 유형 표시: "[서술형] 본문…" 또는 그 낱말만 있는 줄
    if ((m = line.match(/^[[(【]\s*(서술형|논술형|단답형|주관식|객관식|선다형)\s*[\])】]\s*(.*)$/) ?? line.match(/^(서술형|논술형|단답형|주관식|객관식|선다형)()$/))) {
      hint = typeHint(m[1]);
      if (m[2]) body.push(m[2]);
      continue;
    }
    // "정답: 3", "정답 3", "[정답] 3" — "정답이 아닌 것은?" 같은 본문은 건드리지 않는다
    if ((m = line.match(/^[[(【]?\s*(?:정답|답)\s*[\])】]?(?:\s*[:：]\s*|\s+|$)(.*)$/))) {
      answer = m[1];
      mode = 'answer';
      continue;
    }
    // "해설: …", "[풀이] …", 또는 그 낱말만 있는 줄 — "풀이 과정을 쓰시오" 같은 본문은 건드리지 않는다
    if ((m = line.match(/^(?:[[(【]\s*(?:해설|풀이|모범\s*답안)\s*[\])】]\s*[:：]?|(?:해설|풀이|모범\s*답안)\s*[:：]|(?:해설|풀이|모범\s*답안)\s*$)\s*(.*)$/))) {
      explanation = m[1] ? [m[1]] : [];
      mode = 'explanation';
      continue;
    }
    if ((m = line.match(/^단원\s*[:：]\s*(.+)$/))) { unit = m[1]; continue; }
    if ((m = line.match(/^난이도\s*[:：]\s*(\d)/))) { difficulty = Number(m[1]); continue; }
    if ((m = line.match(/^배점\s*[:：]\s*(\d+)/))) { points = Number(m[1]); continue; }

    if (CIRCLED_RE.test(line[0]) || (mode !== 'answer' && mode !== 'explanation' && CIRCLED_RE.test(line))) {
      // "① 3 ② 5 ③ 7"처럼 한 줄에 여러 보기가 있어도 나눈다. 보기 앞 글은 본문으로
      const parts = line.split(/(?=[①②③④⑤⑥⑦⑧⑨⑩])/);
      for (const p of parts) {
        if (CIRCLED_RE.test(p[0])) choices.push(p.slice(1).trim());
        else if (p.trim()) body.push(p.trim());
      }
      mode = 'choice';
      continue;
    }
    if (mode !== 'answer' && mode !== 'explanation' && (m = line.match(/^\((\d{1,2})\)\s*(.+)$/)) && Number(m[1]) === choices.length + 1) {
      choices.push(m[2]);
      mode = 'choice';
      continue;
    }
    if (mode === 'explanation') explanation.push(line);
    else if (mode === 'answer') answer = `${answer}\n${line}`;
    else if (mode === 'choice' && choices.length) choices[choices.length - 1] = `${choices[choices.length - 1]} ${line}`;
    else body.push(line);
  }

  return build(no, {
    hint,
    body: body.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    choices,
    answer: answer.trim(),
    explanation: explanation.join('\n').trim(),
    unit,
    difficulty,
    points,
  }, d);
}

// ── 2. 엑셀(CSV·붙여넣은 표) ───────────────────────────────────

/** CSV 한 덩어리를 표로 바꾼다. 따옴표 안의 쉼표·줄바꿈을 지킨다. 탭으로 나뉜 글(엑셀에서 복사)도 읽는다 */
export function parseTable(text: string): string[][] {
  const src = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const firstLine = src.split('\n', 1)[0] ?? '';
  const sep = (firstLine.match(/\t/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** 머리줄 이름 → 칸. 영어 이름도 받는다 */
const HEAD: Record<string, string> = {
  유형: 'type', 문항유형: 'type', type: 'type',
  과목: 'subject', subject: 'subject',
  학년: 'grade', grade: 'grade',
  단원: 'unit', unit: 'unit',
  난이도: 'difficulty', difficulty: 'difficulty',
  배점: 'points', 점수: 'points', points: 'points',
  문제: 'body', 본문: 'body', 문제본문: 'body', 문항: 'body', question: 'body', body: 'body',
  정답: 'answer', 답: 'answer', answer: 'answer', answers: 'answer',
  해설: 'explanation', 풀이: 'explanation', explanation: 'explanation',
};

export const CSV_TEMPLATE_HEAD = ['유형', '학년', '단원', '난이도', '배점', '문제', '보기1', '보기2', '보기3', '보기4', '보기5', '정답', '해설'];

export function parseCsvQuestions(text: string, d: BulkDefaults): BulkItem[] {
  const rows = parseTable(text);
  if (rows.length === 0) return [];
  const head = rows[0].map((h) => h.replace(/\s+/g, '').toLowerCase());
  const col = (name: string) => head.findIndex((h) => HEAD[h] === name);
  const choiceCols = head.map((h, i) => (/^(보기|선택지|choice)\d+$/.test(h) ? i : -1)).filter((i) => i >= 0);
  const bodyCol = col('body');
  if (bodyCol < 0) {
    return [{ no: '1', raw: {}, value: null, error: '첫 줄(머리줄)에 "문제" 칸이 없습니다. 양식을 내려받아 첫 줄을 그대로 써 주세요.', warnings: [] }];
  }
  const get = (r: string[], name: string) => {
    const i = col(name);
    return i >= 0 ? (r[i] ?? '').trim() : '';
  };
  return rows.slice(1, BULK_MAX + 1).map((r, i) => build(String(i + 2), {
    hint: typeHint(get(r, 'type')),
    body: (r[bodyCol] ?? '').trim(),
    choices: choiceCols.map((c) => r[c] ?? ''),
    answer: get(r, 'answer'),
    explanation: get(r, 'explanation'),
    unit: get(r, 'unit'),
    grade: get(r, 'grade'),
    subject: get(r, 'subject'),
    difficulty: Number(get(r, 'difficulty')) || undefined,
    points: Number(get(r, 'points')) || undefined,
  }, d));
}

/** 엑셀이 저장한 CSV는 한글 윈도우에서 EUC-KR(CP949)일 때가 많다 — UTF-8로 안 읽히면 EUC-KR로 읽는다 */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('euc-kr').decode(bytes);
  }
}

/** 양식 파일 내용 (UTF-8 BOM을 붙여 엑셀에서 한글이 깨지지 않게) */
export function csvTemplate(): string {
  const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const rows = [
    CSV_TEMPLATE_HEAD,
    ['객관식', '중2', '일차함수', '2', '2', '일차함수 $y=2x-3$ 의 $y$절편은?', '$-3$', '$-2$', '$0$', '$2$', '$3$', '1', '$x=0$ 을 대입하면 $y=-3$'],
    ['단답형', '중2', '연립방정식', '3', '3', '연립방정식 $x+y=5,\\ x-y=1$ 의 해에서 $x$의 값을 구하시오.', '', '', '', '', '', '3', '두 식을 더하면 $2x=6$'],
    ['서술형', '중2', '연립방정식 활용', '4', '5', '사탕 3개와 초콜릿 2개는 1,900원, 사탕 1개와 초콜릿 1개는 800원입니다. 사탕 1개의 값을 구하는 과정을 쓰시오.', '', '', '', '', '', '', '식 세우기 2점, 풀이 2점, 답 1점 (사탕 300원)'],
  ];
  return '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n') + '\r\n';
}
