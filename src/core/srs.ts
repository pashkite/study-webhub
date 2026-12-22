import { addDaysToDateKey, getTodayKey } from './date';
import type { FlashcardItem, SrsRating } from './types';

export const SRS_INTERVAL_STEPS = [1, 3, 7, 14] as const;

/**
 * Pure SRS interval calculator using simplified 1 -> 3 -> 7 -> 14 day steps.
 */
export function calculateNextIntervalDays(
  currentInterval: number,
  rating: SrsRating
): number {
  if (rating === 'unknown') {
    return 1;
  }

  if (rating === 'fuzzy') {
    if (currentInterval <= 1) return 1;
    if (currentInterval <= 3) return 1;
    return 3;
  }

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
  todayKey: string = getTodayKey()
): FlashcardItem {
  const nextInterval = calculateNextIntervalDays(card.intervalDays, rating);
  return {
    ...card,
    intervalDays: nextInterval,
    nextReviewDate: addDaysToDateKey(todayKey, nextInterval),
    reviewCount: card.reviewCount + 1,
  };
}

export function isCardDue(
  card: FlashcardItem,
  todayKey: string = getTodayKey()
): boolean {
  return card.nextReviewDate <= todayKey;
}

export function getDueCards(
  cards: FlashcardItem[],
  todayKey: string = getTodayKey()
): FlashcardItem[] {
  return cards.filter((card) => isCardDue(card, todayKey));
}

export function countDueBySubject(
  cards: FlashcardItem[],
  todayKey: string = getTodayKey()
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const card of cards) {
    if (isCardDue(card, todayKey)) {
      counts[card.subjectId] = (counts[card.subjectId] ?? 0) + 1;
    }
  }
  return counts;
}
