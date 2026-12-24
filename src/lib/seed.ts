import type { StudyAppData } from '../core/types';
import { STARTER_FURNITURE_IDS } from '../room/furnitureCatalog';
import { LAYOUT_VERSION, createStarterLayout } from '../room/layout';
import { DEFAULT_STYLE_ID } from '../room/roomStyles';
import { DEFAULT_PROFILE_NAME, INITIAL_SUBJECTS } from '../subjects/registry';

/** 새로 시작하는 사용자의 초기 상태. 학습 기록은 모두 비어 있습니다. */
export function createSeedData(): StudyAppData {
  return {
    subjects: INITIAL_SUBJECTS.map((s) => ({
      ...s,
      blocks: s.blocks.map((b) => ({ ...b })),
    })),
    flashcards: [],
    notes: [],
    quizQuestions: [],
    quizRecords: {},
    economy: {
      coins: 0,
      dailyActivity: {},
      claimedRewardKeys: [],
      pomodoroSessionsToday: 0,
      lastPomodoroDate: '',
    },
    room: {
      tierId: 1,
      ownedFurnitureIds: [...STARTER_FURNITURE_IDS],
      placed: createStarterLayout(),
      layoutVersion: LAYOUT_VERSION,
      wallStyleId: DEFAULT_STYLE_ID,
      floorStyleId: DEFAULT_STYLE_ID,
      ownedStyleIds: [],
    },
    profile: {
      name: DEFAULT_PROFILE_NAME,
      showReadingByDefault: true,
    },
  };
}
