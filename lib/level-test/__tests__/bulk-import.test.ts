import { describe, expect, it } from 'vitest';
import { choiceIndex, csvTemplate, parseCsvQuestions, parsePastedQuestions, parseTable, splitAnswers } from '../bulk-import';

const D = { subject: '수학', grade: '중2', unit: '', difficulty: 3, points: 1 };

describe('글 붙여넣기 일괄 등록', () => {
  it('번호·보기·정답·해설이 있는 시험지 글을 문항으로 나눈다', () => {
    const text = `중2 수학 레벨테스트 (제목 줄은 문항이 아니다)

1. 일차함수 $y=2x-3$ 의 $y$절편은?
① -3 ② -2 ③ 0 ④ 2 ⑤ 3
정답: ①
해설: x=0을 대입한다.

2. 방정식 $2x+5=3(x-1)$ 의 해를 구하시오.
정답: 8 또는 x=8

3. [서술형] 연립방정식을 세워 사탕 1개의 값을 구하는 과정을 쓰시오.
모범답안: 300원
`;
    const items = parsePastedQuestions(text, D);
    expect(items).toHaveLength(3);
    expect(items[0].value).toMatchObject({ type: 'choice', choices: ['-3', '-2', '0', '2', '3'], answers: ['1'], explanation: 'x=0을 대입한다.', grade: '중2', subject: '수학' });
    expect(items[0].value?.body).toBe('일차함수 $y=2x-3$ 의 $y$절편은?');
    expect(items[1].value).toMatchObject({ type: 'short', answers: ['8', 'x=8'] });
    expect(items[2].value).toMatchObject({ type: 'essay', answers: [], explanation: '300원' });
    expect(items[2].value?.body).toBe('연립방정식을 세워 사탕 1개의 값을 구하는 과정을 쓰시오.');
  });

  it('보기가 한 줄에 하나씩이어도, (1) 형식이어도 읽는다', () => {
    const items = parsePastedQuestions(`1) 다음 중 소수는?
(1) 4
(2) 6
(3) 7
(4) 9
답 3

2번 다음 중 짝수는?
① 3
② 8
③ 9
정답 ②`, D);
    expect(items.map((i) => i.value?.answers)).toEqual([['3'], ['2']]);
    expect(items[0].value?.choices).toEqual(['4', '6', '7', '9']);
  });

  it('"정답이 아닌 것은?" 같은 본문은 정답 줄로 보지 않는다', () => {
    const [q] = parsePastedQuestions(`1. 다음 중
정답이 아닌 것은?
① 가 ② 나
정답: ②`, D);
    expect(q.value?.body).toBe('다음 중\n정답이 아닌 것은?');
    expect(q.value?.answers).toEqual(['2']);
  });

  it('본문 속 번호(차례가 아닌 번호)로 문항을 잘못 나누지 않는다', () => {
    const items = parsePastedQuestions(`1. 아래 조건을 보고 답하시오.
5. 이 줄은 조건입니다.
정답: 4
2. 두 번째 문제
정답: 1`, D);
    expect(items).toHaveLength(2);
    expect(items[0].value?.body).toContain('5. 이 줄은 조건입니다.');
  });

  it('정답이 없으면 서술형으로 넣고 알려 준다, 객관식 정답이 없으면 저장할 수 없다', () => {
    const [a, b] = parsePastedQuestions(`1. 풀이 과정을 쓰시오.
2. 고르시오.
① 가 ② 나`, D);
    expect(a.value?.type).toBe('essay');
    expect(a.warnings[0]).toContain('서술형');
    expect(b.value).toBeNull();
    expect(b.error).toContain('정답');
  });

  it('단원·난이도·배점 줄을 읽고, 없으면 공통값을 쓴다', () => {
    const [q] = parsePastedQuestions(`1. 문제
단원: 일차함수
난이도: 5
배점: 4
정답: 2`, D);
    expect(q.value).toMatchObject({ unit: '일차함수', difficulty: 5, points: 4 });
  });

  it('번호 없이 빈 줄 두 개로 나눈 글도 읽는다', () => {
    const items = parsePastedQuestions('첫 문제\n정답: 1\n\n\n둘째 문제\n정답: 2', D);
    expect(items).toHaveLength(2);
  });
});

describe('정답 도우미', () => {
  it('보기 번호를 여러 모양으로 읽는다', () => {
    expect(choiceIndex('③', [])).toBe(3);
    expect(choiceIndex('(4)', [])).toBe(4);
    expect(choiceIndex('2번', [])).toBe(2);
    expect(choiceIndex('사과', ['배', '사과'])).toBe(2);
    expect(choiceIndex('없음', ['배'])).toBeNull();
  });
  it('1/2, 1,000은 나누지 않는다', () => {
    expect(splitAnswers('1/2')).toEqual(['1/2']);
    expect(splitAnswers('1,000')).toEqual(['1,000']);
    expect(splitAnswers('0.5, 1/2 | 2/4')).toEqual(['0.5', '1/2', '2/4']);
  });
});

describe('엑셀(CSV) 일괄 등록', () => {
  it('양식 파일을 그대로 읽는다 (BOM, 따옴표 속 쉼표)', () => {
    const items = parseCsvQuestions(csvTemplate(), { ...D, grade: '' });
    expect(items).toHaveLength(3);
    expect(items.every((i) => i.value)).toBe(true);
    expect(items[0].value).toMatchObject({ type: 'choice', answers: ['1'], grade: '중2', unit: '일차함수', difficulty: 2, points: 2 });
    expect(items[1].value).toMatchObject({ type: 'short', answers: ['3'] });
    expect(items[2].value?.body).toContain('1,900원');
    expect(items[2].value?.type).toBe('essay');
  });

  it('엑셀에서 복사한 표(탭 구분)도 읽는다', () => {
    const items = parseCsvQuestions('문제\t보기1\t보기2\t정답\n1+1은?\t2\t3\t1', D);
    expect(items[0].value).toMatchObject({ type: 'choice', choices: ['2', '3'], answers: ['1'] });
  });

  it('머리줄에 문제 칸이 없으면 알려 준다', () => {
    expect(parseCsvQuestions('a,b\n1,2', D)[0].error).toContain('머리줄');
  });

  it('따옴표 속 줄바꿈을 지킨다', () => {
    expect(parseTable('문제,정답\n"첫 줄\n둘째 줄",3')).toEqual([['문제', '정답'], ['첫 줄\n둘째 줄', '3']]);
  });
});
