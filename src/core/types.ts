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
  intervalDays: number; // 0, 1, 3, 7, 14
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
  | 'flashcard_review'
  | 'note_save'
  | 'quiz_complete'
  | 'pomodoro_complete';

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
  x: number;
  y: number;
  /** 좌우로 뒤집혀 있는지 */
  flipped?: boolean;
}

export interface RoomState {
  tierId: number; // 1..5
  ownedFurnitureIds: string[];
  placed: PlacedFurniture[];
  wallStyleId: string;
  floorStyleId: string;
  /** 구매한 벽지와 바닥 */
  ownedStyleIds: string[];
}

export interface UserProfile {
  name: string;
  showReadingByDefault: boolean;
}

export interface StudyAppData {
  subjects: SubjectConfig[];
  flashcards: FlashcardItem[];
  notes: NoteItem[];
  quizQuestions: QuizQuestion[];
  quizRecords: Record<string, QuizRecord>;
  economy: EconomyState;
  room: RoomState;
  profile: UserProfile;
}
