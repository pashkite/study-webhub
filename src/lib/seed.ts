import { addDaysToDateKey, getTodayKey } from '../core/date';
import type { StudyAppData } from '../core/types';
import { INITIAL_SUBJECTS } from '../subjects/registry';

export function createSeedData(now: Date = new Date()): StudyAppData {
  const today = getTodayKey(now);
  const twoHoursAgo = new Date(now.getTime() - 2 * 3_600_000).toISOString();
  const yesterdayIso = new Date(now.getTime() - 26 * 3_600_000).toISOString();
  const threeDaysAgoIso = new Date(now.getTime() - 72 * 3_600_000).toISOString();

  // Seed 70 days of realistic study grass activity ending in a 3-day streak
  const dailyActivity: Record<string, number> = {};
  const patternOffsets = [
    0, 1, 2, 5, 6, 8, 9, 10, 12, 14, 15, 16, 19, 20, 22, 23, 25, 28, 29, 30,
    33, 35, 36, 40, 42, 43, 47, 48, 52, 55, 58, 61, 64,
  ];
  patternOffsets.forEach((offset, idx) => {
    const key = addDaysToDateKey(today, -offset);
    dailyActivity[key] = ((idx * 3) % 8) + 2;
  });
  // Ensure active 3-day streak
  dailyActivity[today] = 5;
  dailyActivity[addDaysToDateKey(today, -1)] = 7;
  dailyActivity[addDaysToDateKey(today, -2)] = 4;

  return {
    subjects: INITIAL_SUBJECTS.map((s) => ({
      ...s,
      blocks: s.blocks.map((b) => ({ ...b })),
    })),
    flashcards: [
      // English cards (6 due today, 2 scheduled later)
      {
        id: 'en-1',
        subjectId: 'english',
        blockId: 'vocab',
        front: 'ubiquitous',
        reading: '/juːˈbɪk.wɪ.təs/',
        back: '어디에나 있는, 도처에 존재하는',
        example: 'Smartphones have become ubiquitous in modern daily life.',
        intervalDays: 1,
        nextReviewDate: today,
        reviewCount: 2,
        createdAt: threeDaysAgoIso,
      },
      {
        id: 'en-2',
        subjectId: 'english',
        blockId: 'vocab',
        front: 'mitigate',
        reading: '/ˈmɪt.ɪ.ɡeɪt/',
        back: '(위험·피해를) 완화하다, 경감시키다',
        example: 'We adopted automated tests to mitigate deployment risks.',
        intervalDays: 3,
        nextReviewDate: today,
        reviewCount: 3,
        createdAt: threeDaysAgoIso,
      },
      {
        id: 'en-3',
        subjectId: 'english',
        blockId: 'vocab',
        front: 'pragmatic',
        reading: '/præɡˈmæt.ɪk/',
        back: '실용적인, 현실적인',
        example: 'She took a pragmatic approach to solving the bottleneck.',
        intervalDays: 1,
        nextReviewDate: today,
        reviewCount: 1,
        createdAt: yesterdayIso,
      },
      {
        id: 'en-4',
        subjectId: 'english',
        blockId: 'vocab',
        front: 'streamline',
        reading: '/ˈstriːm.laɪn/',
        back: '(절차·업무를) 간소화하다, 효율화하다',
        example: 'The new dashboard streamlines daily review sessions.',
        intervalDays: 0,
        nextReviewDate: today,
        reviewCount: 0,
        createdAt: yesterdayIso,
      },
      {
        id: 'en-5',
        subjectId: 'english',
        blockId: 'vocab',
        front: 'resilient',
        reading: '/rɪˈzɪl.jənt/',
        back: '회복력이 있는, 탄력적인',
        example: 'A modular architecture makes the app more resilient to change.',
        intervalDays: 3,
        nextReviewDate: today,
        reviewCount: 2,
        createdAt: threeDaysAgoIso,
      },
      {
        id: 'en-6',
        subjectId: 'english',
        blockId: 'vocab',
        front: 'concise',
        reading: '/kənˈsaɪs/',
        back: '간결한, 명료한',
        example: 'Keep your pull request descriptions concise and actionable.',
        intervalDays: 7,
        nextReviewDate: addDaysToDateKey(today, 4),
        reviewCount: 4,
        createdAt: threeDaysAgoIso,
      },
      // Japanese cards (4 due today, 1 scheduled later)
      {
        id: 'ja-1',
        subjectId: 'japanese',
        blockId: 'vocab',
        front: '経験',
        reading: 'けいけん',
        back: '경험',
        example: '新しい環境で貴重な経験を積みました。',
        intervalDays: 1,
        nextReviewDate: today,
        reviewCount: 2,
        createdAt: threeDaysAgoIso,
      },
      {
        id: 'ja-2',
        subjectId: 'japanese',
        blockId: 'vocab',
        front: '確認',
        reading: 'かくにん',
        back: '확인',
        example: '出発する前にスケジュールを確認しましょう。',
        intervalDays: 1,
        nextReviewDate: today,
        reviewCount: 1,
        createdAt: yesterdayIso,
      },
      {
        id: 'ja-3',
        subjectId: 'japanese',
        blockId: 'vocab',
        front: '習慣',
        reading: 'しゅうかん',
        back: '습관',
        example: '毎日少しずつ勉強する習慣をつけています。',
        intervalDays: 0,
        nextReviewDate: today,
        reviewCount: 0,
        createdAt: yesterdayIso,
      },
      {
        id: 'ja-4',
        subjectId: 'japanese',
        blockId: 'vocab',
        front: '集中',
        reading: 'しゅうちゅう',
        back: '집중',
        example: 'タイマーを使って25分間集中して勉強する。',
        intervalDays: 3,
        nextReviewDate: today,
        reviewCount: 3,
        createdAt: threeDaysAgoIso,
      },
      {
        id: 'ja-5',
        subjectId: 'japanese',
        blockId: 'vocab',
        front: '継続',
        reading: 'けいぞく',
        back: '계속, 지속',
        example: '継続は力なり。',
        intervalDays: 7,
        nextReviewDate: addDaysToDateKey(today, 5),
        reviewCount: 4,
        createdAt: threeDaysAgoIso,
      },
    ],
    notes: [
      {
        id: 'note-en-1',
        subjectId: 'english',
        blockId: 'expressions',
        title: '비즈니스 이메일 필수 표현 50선',
        content: `# 비즈니스 이메일 핵심 표현\n\n## 1. 정중한 요청\n- **Could you please clarify** the timeline for phase 2?\n- **Would it be possible to** reschedule our sync to Thursday?\n\n## 2. 일정 공유 및 후속 조치\n- **Following up on** our conversation earlier today...\n- **Please let me know if** you need any additional context.\n\n> 팁: 한 문단에 핵심 요청 1개만 담아 가독성을 높이기`,
        updatedAt: twoHoursAgo,
      },
      {
        id: 'note-ja-1',
        subjectId: 'japanese',
        blockId: 'grammar',
        title: 'JLPT N3 조사 및 수수동사 핵심 정리',
        content: `# 수수동사 (あげる / もらう / くれる)\n\n## 1. 기본 방향 구분\n- **あげる**: 내가 남에게 주다 (화자 → 상대)\n- **くれる**: 남이 나에게 주다 (상대 → 화자)\n- **もらう**: 내가 남에게 받다 (화자가 주어)\n\n## 2. ~てあげる / ~てくれる / ~てもらう\n- 友達がノートを**貸してくれた**。 (친구가 노트를 빌려주었다)\n- 先輩に文法を**教えてもらった**。 (선배에게 문법을 배웠다)`,
        updatedAt: yesterdayIso,
      },
      {
        id: 'note-en-2',
        subjectId: 'english',
        blockId: 'expressions',
        title: '기술 면접·코드 리뷰 영어 패턴',
        content: `# 코드 리뷰 자주 쓰는 표현\n\n- **Trade-off**: We made a trade-off between simplicity and extensibility.\n- **Edge case**: Have we considered the edge case where the list is empty?\n- **Nit**: Nit: we could rename this helper for clarity.`,
        updatedAt: threeDaysAgoIso,
      },
    ],
    quizQuestions: [
      {
        id: 'q-ja-1',
        subjectId: 'japanese',
        blockId: 'kanji-quiz',
        prompt: '「確認」의 올바른 읽기(후리가나)는?',
        choices: ['かくにん', 'かいにん', 'けいけん', 'きゅうけい'],
        answerIndex: 0,
        explanation: '確認(かくにん)은 "확인"이라는 뜻입니다.',
      },
      {
        id: 'q-ja-2',
        subjectId: 'japanese',
        blockId: 'kanji-quiz',
        prompt: '「習慣」의 올바른 뜻은?',
        choices: ['주간(1주일)', '습관', '집중', '취미'],
        answerIndex: 1,
        explanation: '習慣(しゅうかん)은 "습관"을 의미합니다.',
      },
      {
        id: 'q-ja-3',
        subjectId: 'japanese',
        blockId: 'kanji-quiz',
        prompt: '「継続は力なり」에서 「継続」의 읽기는?',
        choices: ['せいぞく', 'けいぞく', 'かいぞく', 'きそく'],
        answerIndex: 1,
        explanation: '継続(けいぞく)은 "계속, 지속"을 의미합니다.',
      },
      {
        id: 'q-ja-4',
        subjectId: 'japanese',
        blockId: 'kanji-quiz',
        prompt: '「準備」의 올바른 읽기(후리가나)는?',
        choices: ['じゅんび', 'しゅんび', 'じゅんぴ', 'ぜんぶ'],
        answerIndex: 0,
        explanation: '準備(じゅんび)는 "준비"를 뜻합니다.',
      },
    ],
    quizRecords: {
      'japanese:kanji-quiz': {
        blockKey: 'japanese:kanji-quiz',
        lastScore: 90,
        attempts: 2,
        updatedAt: yesterdayIso,
      },
    },
    economy: {
      coins: 1250,
      dailyActivity,
      claimedRewardKeys: [],
      pomodoroSessionsToday: 1,
      lastPomodoroDate: today,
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
    },
    profile: {
      name: '김학습',
      showReadingByDefault: true,
    },
  };
}
