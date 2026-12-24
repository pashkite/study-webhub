import type { StudyAppData } from '../core/types';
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
      ownedFurnitureIds: ['desk', 'bed', 'lamp', 'memo_board'],
      placed: [
        { instanceId: 'init-desk', furnitureId: 'desk', x: 0, y: 1 },
        { instanceId: 'init-lamp', furnitureId: 'lamp', x: 0, y: 0 },
        { instanceId: 'init-bed', furnitureId: 'bed', x: 2, y: 0 },
        { instanceId: 'init-memo', furnitureId: 'memo_board', x: 1, y: 0 },
      ],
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
