import { it, expect } from 'vitest';
import {
  applySrsReview,
  isCardDue,
  calculateNextIntervalDays as next,
  getDueCards,
} from '../src/core/srs';
import { earnStudyReward } from '../src/core/economy';
import type { FlashcardItem, EconomyState } from '../src/core/types';
const card = {
  intervalDays: 0,
  reviewCount: 0,
  nextReviewDate: '2025-01-01',
} as FlashcardItem;
it('schedules minute and calendar reviews', () => {
  const a = applySrsReview(card, 'unknown', '2025-01-01', 0);
  expect(isCardDue(a, '2025-01-01', 599999)).toBe(false);
  expect(isCardDue(a, '2025-01-01', 600000)).toBe(true);
  expect(next(0, 'fuzzy')).toBe(1);
  expect([0, 1, 3, 7, 14, 30, 60, 90].map((n) => next(n, 'know'))).toEqual([
    3, 3, 7, 14, 30, 60, 90, 90,
  ]);
  expect(next(60, 'fuzzy')).toBe(30);
});
it('limits same day rewards', () => {
  const reward = (s: EconomyState) =>
    earnStudyReward(s, { type: 'flashcard_review', entityId: 'x' });
  const first = reward({
    dailyActivity: {},
    claimedRewardKeys: [],
    coins: 0,
  } as EconomyState);
  expect(reward(first.nextState).coinsEarned).toBe(0);
});
it.each([1000, 10000, 20000])('filters %i cards', (n) => {
  const cards = Array.from({ length: n }, (_, i) => ({
    ...card,
    id: String(i),
  }));
  const start = performance.now();
  const count = getDueCards(cards, '2025-01-02').length;
  console.log(n, performance.now() - start, 'ms');
  expect(count).toBe(n);
});
it.each([1000, 10000, 20000])(
  'measures full card and quiz array serialization %i',
  (n) => {
    const cards = Array.from({ length: n }, (_, i) => ({
      ...card,
      id: String(i),
      subjectId: 'english',
      blockId: 'vocab',
      createdAt: '2026-01-01T00:00:00Z',
      front: 'word ' + i,
      back: '단어',
    }));
    const questions = cards.map((c) => ({
      id: 'q' + c.id,
      subjectId: 'japanese',
      blockId: 'kanji-quiz',
      prompt: '問題' + c.id,
      choices: ['가', '나'],
      answerIndex: 0,
    }));
    const start = performance.now();
    const json = JSON.stringify({ cards, questions });
    console.log(
      'serialize',
      n,
      performance.now() - start,
      'ms',
      new Blob([json]).size,
      'bytes'
    );
    expect(JSON.parse(json).questions).toHaveLength(n);
  }
);
