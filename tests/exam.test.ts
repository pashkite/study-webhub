import { it, expect } from 'vitest';
import { mix, mistakes, submit, answer } from '../src/core/exam';
import { preview } from '../src/lib/rows';
import type { StudyAppData } from '../src/core/types';
const q = {
  subjectId: 's',
  blockId: 'b',
  id: 'q',
  prompt: '猫',
  choices: ['cat', 'dog'],
  answerIndex: 0,
};
it('preserves choice and grades resumed exams once', () => {
  const shuffled = mix(q);
  expect(shuffled.choices[shuffled.answerIndex]).toBe('cat');
  const exam = {
    start: 0,
    end: 1000,
    questions: [q],
    index: 0,
    picks: [1],
    flags: [false],
  };
  const d = submit(
    {
      economy: { claimedRewardKeys: [], dailyActivity: {}, coins: 0 },
      progress: { exam },
    } as unknown as StudyAppData,
    exam
  );
  expect(submit(d, exam)).toBe(d);
  expect(
    mistakes([...d.progress!.answers!, answer(q, 0), answer(q, 0)]).get('q')
      ?.streak
  ).toBe(2);
});
it('reports duplicates and invalid rows', () => {
  const rows = [[], ['猫', '뜻'], ['猫', '뜻'], ['犬', '개']];
  expect(preview(rows, ['犬'], false).valid).toHaveLength(1);
  expect(
    preview([[], ['q', 'a', '1.5', 'a', 'b']], [], true).errors
  ).toHaveLength(1);
});
