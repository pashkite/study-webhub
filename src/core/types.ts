export type BlockType = 'flashcard' | 'note' | 'quiz';

export interface BlockConfig {
  id: string;
  type: BlockType;
  title: string;
  description?: string;
}

export interface SubjectConfig {
  id: string;
  name: string;
  color: string;
  languageHint?: 'en' | 'ja' | 'general';
  blocks: BlockConfig[];
}

export type SrsRating = 'know' | 'fuzzy' | 'unknown';

export interface FlashcardItem {
  id: string;
  subjectId: string;
  blockId: string;
  front: string;
  reading?: string; // English IPA or Japanese furigana
  back: string;
  example?: string;
  attribution?: string;
  intervalDays: number;
  dueAt?: string;
  nextReviewDate: string; // YYYY-MM-DD
  reviewCount: number;
  createdAt: string; // ISO string
}

export interface NoteItem {
  id: string;
  subjectId: string;
  blockId: string;
  title: string;
  content: string;
  updatedAt: string; // ISO string
}

export interface QuizQuestion {
  id: string;
  subjectId: string;
  blockId: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation?: string;
}

export interface QuizRecord {
  blockKey: string; // `${subjectId}:${blockId}`
  lastScore: number; // 0~100
  attempts: number;
  updatedAt: string;
}

export type RewardEventType =
  'flashcard_review' | 'note_save' | 'quiz_complete' | 'pomodoro_complete';

export interface RewardEvent {
  type: RewardEventType;
  entityId: string;
  amount?: number;
}

export interface RewardResult {
  awarded: boolean;
  coinsEarned: number;
  reason?: 'duplicate_today';
  nextState: EconomyState;
}

export interface EconomyState {
  coins: number;
  /** Daily activity count keyed by YYYY-MM-DD */
  dailyActivity: Record<string, number>;
  /** Deduplication keys: `YYYY-MM-DD:${eventType}:${entityId}` */
  claimedRewardKeys: string[];
  pomodoroSessionsToday: number;
  lastPomodoroDate: string;
}

export interface PlacedFurniture {
  instanceId: string;
  furnitureId: string;
  /** 차지하는 칸 중 가장 안쪽 칸. 벽 장식은 x에 벽을 따라 놓인 위치를 저장합니다. */
  x: number;
  y: number;
  /** 90도 단위로 돌린 횟수(0~3) */
  rotation: number;
  /** 벽 장식이 걸린 벽 */
  wall?: 'left' | 'right';
}

export interface RoomState {
  tierId: number; // 1..5
  /** 보유한 가구. 같은 가구를 여러 개 가지면 id가 그만큼 들어 있습니다. */
  ownedFurnitureIds: string[];
  placed: PlacedFurniture[];
  /** 배치 좌표 형식. 2부터 가구마다 크기가 있습니다. */
  layoutVersion: number;
  wallStyleId: string;
  floorStyleId: string;
  /** 구매한 벽지와 바닥 */
  ownedStyleIds: string[];
}

export interface UserProfile {
  theme?: 'dark' | 'light' | 'system';
  name: string;
  showReadingByDefault: boolean;
}

export interface StudyAppData {
  modified?: string;
  progress?: Progress;
  subjects: SubjectConfig[];
  flashcards: FlashcardItem[];
  notes: NoteItem[];
  quizQuestions: QuizQuestion[];
  quizRecords: Record<string, QuizRecord>;
  economy: EconomyState;
  room: RoomState;
  profile: UserProfile;
}

export interface Answer {
  id: string;
  subjectId: string;
  blockId: string;
  day: string;
  choice: string;
  correct: boolean;
}
export interface Exam {
  start: number;
  end: number;
  index: number;
  questions: QuizQuestion[];
  picks: number[];
  flags: boolean[];
}
export interface Progress {
  answers?: Answer[];
  exam?: Exam;
  results?: {
    day: string;
    subjectId: string;
    blockId: string;
    score: number;
    seconds: number;
  }[];
  sessions?: { subjectId: string; day: string; minutes: number }[];
  goals?: { name: string; date: string; count: number }[];
  minutes?: number;
  target?: number;
  pet?: boolean;
  presets?: { name: string; tier: number; placed: PlacedFurniture[] }[];
  claims?: string[];
}
