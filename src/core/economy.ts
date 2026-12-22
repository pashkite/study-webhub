import { addDaysToDateKey, getTodayKey } from './date';
import type { EconomyState, RewardEvent, RewardEventType, RewardResult } from './types';

export const REWARD_AMOUNTS: Record<RewardEventType, number> = {
  flashcard_review: 20,
  note_save: 40,
  quiz_complete: 60,
  pomodoro_complete: 100,
};

export function buildRewardClaimKey(
  todayKey: string,
  event: RewardEvent
): string {
  return `${todayKey}:${event.type}:${event.entityId}`;
}

/**
 * Pure reward engine with same-day duplicate reward prevention.
 * Repeating the same card/note/quiz on the same day still counts zero extra coins.
 */
export function earnStudyReward(
  state: EconomyState,
  event: RewardEvent,
  todayKey: string = getTodayKey()
): RewardResult {
  const claimKey = buildRewardClaimKey(todayKey, event);
  const alreadyClaimed = state.claimedRewardKeys.includes(claimKey);

  if (alreadyClaimed) {
    return {
      awarded: false,
      coinsEarned: 0,
      reason: 'duplicate_today',
      nextState: state,
    };
  }

  const coinsEarned = event.amount ?? REWARD_AMOUNTS[event.type];
  const prevDaily = state.dailyActivity[todayKey] ?? 0;

  // Keep only recent 90 days of claim keys to prevent unbounded growth
  const cutoffKey = addDaysToDateKey(todayKey, -90);
  const prunedKeys = state.claimedRewardKeys.filter((key) => {
    const keyDate = key.slice(0, 10);
    return keyDate >= cutoffKey;
  });

  const nextPomodoroSessions =
    event.type === 'pomodoro_complete'
      ? state.lastPomodoroDate === todayKey
        ? state.pomodoroSessionsToday + 1
        : 1
      : state.lastPomodoroDate === todayKey
        ? state.pomodoroSessionsToday
        : 0;

  const nextState: EconomyState = {
    ...state,
    coins: state.coins + coinsEarned,
    dailyActivity: {
      ...state.dailyActivity,
      [todayKey]: prevDaily + 1,
    },
    claimedRewardKeys: [...prunedKeys, claimKey],
    pomodoroSessionsToday: nextPomodoroSessions,
    lastPomodoroDate:
      event.type === 'pomodoro_complete' ? todayKey : state.lastPomodoroDate,
  };

  return {
    awarded: true,
    coinsEarned,
    nextState,
  };
}

export function spendCoins(
  state: EconomyState,
  cost: number
): EconomyState | null {
  if (cost < 0 || state.coins < cost) return null;
  return {
    ...state,
    coins: state.coins - cost,
  };
}

/**
 * Calculates consecutive active study days ending today (or yesterday if not studied yet today).
 */
export function calculateStudyStreak(
  dailyActivity: Record<string, number>,
  todayKey: string = getTodayKey()
): number {
  let streak = 0;
  let cursor = todayKey;

  if ((dailyActivity[cursor] ?? 0) === 0) {
    cursor = addDaysToDateKey(cursor, -1);
  }

  while ((dailyActivity[cursor] ?? 0) > 0) {
    streak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return streak;
}
