import { addDaysToDateKey, getTodayKey } from './date';
import type { FlashcardItem, SrsRating } from './types';

export const SRS_INTERVAL_STEPS = [1, 3, 7, 14, 30, 60, 90] as const;

export function calculateNextIntervalDays(
  currentInterval: number,
  rating: SrsRating
): number {
  if (rating === 'unknown') return 0;
  if (rating === 'fuzzy')
    return (
      SRS_INTERVAL_STEPS.filter((step) => step < currentInterval).at(-1) ?? 1
    );
  if (!currentInterval) return 3;
  // rating === 'know'
  for (const step of SRS_INTERVAL_STEPS) {
    if (currentInterval < step) {
      return step;
    }
  }
  return SRS_INTERVAL_STEPS[SRS_INTERVAL_STEPS.length - 1];
}

export function applySrsReview(
  card: FlashcardItem,
  rating: SrsRating,
  todayKey: string = getTodayKey(),
  now = Date.now()
): FlashcardItem {
  const nextInterval = calculateNextIntervalDays(card.intervalDays, rating);
  return {
    ...card,
    intervalDays: nextInterval,
    dueAt: nextInterval ? undefined : new Date(now + 600000).toISOString(),
    nextReviewDate: nextInterval
      ? addDaysToDateKey(todayKey, nextInterval)
      : getTodayKey(new Date(now + 600000)),
    reviewCount: card.reviewCount + 1,
  };
}

export function isCardDue(
  card: FlashcardItem,
  todayKey: string = getTodayKey(),
  now = Date.now()
): boolean {
  return card.dueAt
    ? Date.parse(card.dueAt) <= now
    : card.nextReviewDate <= todayKey;
}

export function getDueCards(
  cards: FlashcardItem[],
  todayKey: string = getTodayKey(),
  now = Date.now()
): FlashcardItem[] {
  return cards.filter((card) => isCardDue(card, todayKey, now));
}

export function countDueBySubject(
  cards: FlashcardItem[],
  todayKey: string = getTodayKey(),
  now = Date.now()
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const card of cards) {
    if (isCardDue(card, todayKey, now)) {
      counts[card.subjectId] = (counts[card.subjectId] ?? 0) + 1;
    }
  }
  return counts;
}
