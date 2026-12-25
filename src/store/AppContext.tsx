import { AppContext } from './useApp';
import type { User } from '@supabase/supabase-js';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { addDaysToDateKey, getTodayKey } from '../core/date';
import { earnStudyReward, spendCoins } from '../core/economy';
import { applySrsReview } from '../core/srs';
import type {
  BlockType,
  FlashcardItem,
  NoteItem,
  PlacedFurniture,
  QuizQuestion,
  RewardEvent,
  SrsRating,
  StudyAppData,
  SubjectConfig,
} from '../core/types';
import { removeDuplicates, type CardDraft } from '../decks/parseCards';
import { triggerHaptic } from '../lib/native';
import { createSeedData } from '../lib/seed';
import {
  isFailedAuthLink,
  isRecoveryLink,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { getFurnitureById } from '../room/furnitureCatalog';
import {
  getHouseTier,
  getNextHouseTier,
  type HouseTier,
} from '../room/houseTiers';
import {
  countOwned,
  countPlaced,
  findFreeSpot,
  moveItem,
  rotateItem,
} from '../room/layout';
import { getRoomStyle, type RoomStyleKind } from '../room/roomStyles';
import { BLOCK_TYPE_REGISTRY } from '../subjects/registry';
import { useStudySync, type CloudSyncStatus } from './useStudySync';

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'neutral' | 'reward' | 'warning';
}

interface AddCardInput {
  subjectId: string;
  blockId: string;
  front: string;
  reading?: string;
  back: string;
  example?: string;
}

interface AddCardsInput {
  subjectId: string;
  blockId: string;
  cards: CardDraft[];
  /** 하루에 새로 나올 카드 수. 나머지는 다음 날들로 미룹니다. */
  perDay: number;
}

interface AddSubjectInput {
  name: string;
  color: string;
  languageHint?: 'en' | 'ja' | 'general';
}

interface AddBlockInput {
  subjectId: string;
  type: BlockType;
  title: string;
}

interface SaveNoteInput {
  id?: string;
  subjectId: string;
  blockId: string;
  title: string;
  content: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
}

export interface AuthActionResult {
  error?: string;
  needsEmailConfirmation?: boolean;
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (lower.includes('email not confirmed')) {
    return '이메일 인증이 필요합니다. 메일함의 인증 링크를 먼저 눌러 주세요.';
  }
  if (lower.includes('user already registered')) {
    return '이미 가입된 이메일입니다. 로그인 탭을 이용해 주세요.';
  }
  if (lower.includes('password should be at least')) {
    return '비밀번호는 6자 이상이어야 합니다.';
  }
  if (lower.includes('should be different from the old password')) {
    return '기존 비밀번호와 다른 비밀번호를 입력해 주세요.';
  }
  if (lower.includes('session missing')) {
    return '로그인이 만료되었습니다. 재설정 메일을 다시 요청해 주세요.';
  }
  if (lower.includes('not authorized')) {
    return '이 주소로는 메일을 보낼 수 없습니다. 관리자에게 문의해 주세요.';
  }
  if (lower.includes('rate limit')) {
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  return message;
}

export interface AppContextValue {
  data: StudyAppData;
  toasts: ToastNotice[];
  dismissToast: (id: number) => void;
  // Confirmation dialog
  requestConfirm: (options: ConfirmOptions) => Promise<boolean>;
  confirmRequest: ConfirmOptions | null;
  answerConfirm: (confirmed: boolean) => void;
  // Auth & Cloud Sync
  user: User | null;
  authLoading: boolean;
  isCloudConfigured: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  redo: boolean;
  localError: string;
  undo: () => void;
  canUndo: boolean;
  setData: (update: (d: StudyAppData) => StudyAppData) => void;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signUpWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  sendMagicLink: (email: string) => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (password: string) => Promise<AuthActionResult>;
  passwordModalOpen: boolean;
  setPasswordModalOpen: (open: boolean) => void;
  signOut: () => Promise<void>;
  /** 계정과 클라우드·이 기기의 학습 기록을 영구 삭제합니다. */
  deleteAccount: () => Promise<AuthActionResult>;
  syncNow: () => Promise<void>;
  pullFromCloud: () => Promise<void>;
  // Subject & Block management
  addSubject: (input: AddSubjectInput) => SubjectConfig;
  addBlockToSubject: (input: AddBlockInput) => string | null;
  /** 과목과 그 안의 카드·노트·퀴즈를 모두 삭제합니다. */
  deleteSubject: (subjectId: string) => void;
  /** 블록과 그 안의 카드·노트·퀴즈를 모두 삭제합니다. */
  deleteBlock: (subjectId: string, blockId: string) => void;
  // Flashcards
  addFlashcard: (input: AddCardInput) => FlashcardItem;
  addFlashcards: (input: AddCardsInput) => void;
  reviewFlashcard: (
    cardId: string,
    rating: SrsRating
  ) => { coinsEarned: number; duplicate: boolean };
  deleteFlashcard: (cardId: string) => void;
  // Notes
  saveNote: (input: SaveNoteInput) => NoteItem;
  /** 입력 중인 내용을 알림이나 보상 없이 바로 저장합니다. */
  editNote: (
    noteId: string,
    patch: Partial<Pick<NoteItem, 'title' | 'content'>>
  ) => void;
  deleteNote: (noteId: string) => void;
  // Quiz
  addQuizQuestion: (input: Omit<QuizQuestion, 'id'>) => void;
  deleteQuizQuestion: (questionId: string) => void;
  recordQuizResult: (subjectId: string, blockId: string, score: number) => void;
  // Pomodoro
  completePomodoroSession: (subjectId: string) => void;
  // Room & Economy
  buyFurniture: (furnitureId: string) => boolean;
  /** 보관 중인 가구를 빈자리에 꺼내고 instanceId를 돌려줍니다. */
  addFurnitureToRoom: (furnitureId: string) => string | null;
  moveFurniture: (
    instanceId: string,
    target: Pick<PlacedFurniture, 'x' | 'y' | 'wall'>
  ) => void;
  rotateFurniture: (instanceId: string) => void;
  storeFurniture: (instanceId: string) => void;
  buyRoomStyle: (kind: RoomStyleKind, styleId: string) => boolean;
  applyRoomStyle: (kind: RoomStyleKind, styleId: string) => void;
  upgradeHouseTier: () => boolean;
  // Profile & Settings
  updateProfile: (patch: Partial<StudyAppData['profile']>) => void;
  resetAllData: () => void;
  /** 모든 학습 데이터를 백업 내용으로 바꿉니다. */
  restoreData: (data: StudyAppData) => Promise<void>;
}

function slugifyId(text: string, fallbackPrefix: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (
    (base && !Object.hasOwn(Object.prototype, base) ? base : '') ||
    `${fallbackPrefix}-${Date.now().toString(36)}`
  );
}

/** 조건에 맞는 블록에 속한 학습 내용을 제거합니다. 코인과 학습 잔디는 유지됩니다. */
function removeBlockContents(
  data: StudyAppData,
  matches: (subjectId: string, blockId: string) => boolean
): StudyAppData {
  const keep = (item: { subjectId: string; blockId: string }) =>
    !matches(item.subjectId, item.blockId);
  const removedKeys = new Set(
    data.subjects.flatMap((s) =>
      s.blocks.filter((b) => matches(s.id, b.id)).map((b) => `${s.id}:${b.id}`)
    )
  );
  return {
    ...data,
    progress: data.progress && {
      ...data.progress,
      exam: data.progress.exam?.questions.every(keep)
        ? data.progress.exam
        : undefined,
    },
    flashcards: data.flashcards.filter(keep),
    notes: data.notes.filter(keep),
    quizQuestions: data.quizQuestions.filter(keep),
    quizRecords: Object.fromEntries(
      Object.entries(data.quizRecords).filter(([key]) => !removedKeys.has(key))
    ),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const pushToast = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'neutral') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      setTimeout(
        () => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        },
        tone === 'warning' ? 6000 : 2800
      );
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const [confirmRequest, setConfirmRequest] = useState<ConfirmOptions | null>(
    null
  );
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(
    null
  );

  const answerConfirm = useCallback((confirmed: boolean) => {
    confirmResolverRef.current?.(confirmed);
    confirmResolverRef.current = null;
    setConfirmRequest(null);
  }, []);

  const requestConfirm = useCallback((options: ConfirmOptions) => {
    // 이전 확인창에 답하지 않았다면 취소로 처리합니다.
    confirmResolverRef.current?.(false);
    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmRequest(options);
    });
  }, []);

  const {
    ready,
    data,
    restoreData,
    user,
    authLoading,
    syncStatus,
    lastSyncedAt,
    syncError,
    localError,
    redo,
    undo,
    canUndo,
    setData,
    signOut,
    deleteAccount,
    syncNow,
    pullFromCloud,
  } = useStudySync(pushToast, requestConfirm);

  useEffect(() => {
    if (!supabase) return;

    if (isFailedAuthLink && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
      queueMicrotask(() =>
        pushToast(
          '이메일 링크가 만료되었거나 이미 사용되었습니다. 메일을 다시 요청해 주세요.',
          'warning'
        )
      );
    }

    // 이 이벤트는 같은 브라우저의 다른 탭에도 전달되므로 링크로 연 탭에서만 창을 띄웁니다.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' && isRecoveryLink) {
        setPasswordModalOpen(true);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [pushToast]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase가 설정되지 않았습니다.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { error: mapAuthError(error.message) };
      }
      pushToast('로그인되었습니다. 클라우드와 동기화합니다.');
      return {};
    },
    [pushToast]
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase가 설정되지 않았습니다.' };
      }
      const { data: signUpData, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) {
        return { error: mapAuthError(error.message) };
      }
      if (!signUpData.session) {
        return { needsEmailConfirmation: true };
      }
      pushToast('회원가입 및 로그인이 완료되었습니다!');
      return {};
    },
    [pushToast]
  );

  const sendMagicLink = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase가 설정되지 않았습니다.' };
      }
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: window.location.origin,
          // 가입은 나이 확인이 있는 회원가입으로만 받습니다.
          shouldCreateUser: false,
        },
      });
      // 가입 여부를 알려 주지 않도록 미가입 이메일도 같은 안내를 보여줍니다.
      if (error && error.code !== 'otp_disabled') {
        return { error: mapAuthError(error.message) };
      }
      return {};
    },
    []
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase가 설정되지 않았습니다.' };
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      return error ? { error: mapAuthError(error.message) } : {};
    },
    []
  );

  const updatePassword = useCallback(
    async (password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: 'Supabase가 설정되지 않았습니다.' };
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        return { error: mapAuthError(error.message) };
      }
      pushToast('비밀번호를 변경했습니다.');
      return {};
    },
    [pushToast]
  );

  const addSubject = useCallback(
    (input: AddSubjectInput): SubjectConfig => {
      const baseId = slugifyId(input.name, 'subject');
      let uniqueId = baseId;
      let counter = 2;
      while (data.subjects.some((s) => s.id === uniqueId)) {
        uniqueId = `${baseId}-${counter}`;
        counter += 1;
      }

      const newSubject: SubjectConfig = {
        id: uniqueId,
        name: input.name.trim(),
        color: input.color,
        languageHint: input.languageHint ?? 'general',
        blocks: [
          {
            id: 'vocab',
            type: 'flashcard',
            title: `${input.name.trim()} 핵심 카드 (플래시카드)`,
          },
          {
            id: 'notes',
            type: 'note',
            title: `${input.name.trim()} 정리 노트 (마크다운)`,
          },
        ],
      };

      setData((prev) => ({
        ...prev,
        subjects: [...prev.subjects, newSubject],
      }));
      pushToast(`'${newSubject.name}' 과목이 추가되었습니다.`);
      return newSubject;
    },
    [data.subjects, pushToast, setData]
  );

  const addBlockToSubject = useCallback(
    (input: AddBlockInput): string | null => {
      const targetSubject = data.subjects.find((s) => s.id === input.subjectId);
      if (!targetSubject) return null;

      const meta = BLOCK_TYPE_REGISTRY[input.type];
      const title = input.title.trim() || meta.defaultTitle;
      const baseId = slugifyId(title, input.type);
      let blockId = baseId;
      let counter = 2;
      while (targetSubject.blocks.some((b) => b.id === blockId)) {
        blockId = `${baseId}-${counter}`;
        counter += 1;
      }

      setData((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) =>
          subject.id === input.subjectId
            ? {
                ...subject,
                blocks: [
                  ...subject.blocks,
                  { id: blockId, type: input.type, title },
                ],
              }
            : subject
        ),
      }));
      pushToast(`'${title}' 블록이 추가되었습니다.`);
      return blockId;
    },
    [data.subjects, pushToast, setData]
  );

  const deleteSubject = useCallback(
    (subjectId: string) => {
      setData((prev) => ({
        ...removeBlockContents(prev, (sId) => sId === subjectId),
        subjects: prev.subjects.filter((s) => s.id !== subjectId),
      }));
      pushToast('과목을 삭제했습니다.');
    },
    [pushToast, setData]
  );

  const deleteBlock = useCallback(
    (subjectId: string, blockId: string) => {
      setData((prev) => ({
        ...removeBlockContents(
          prev,
          (sId, bId) => sId === subjectId && bId === blockId
        ),
        subjects: prev.subjects.map((s) =>
          s.id === subjectId
            ? { ...s, blocks: s.blocks.filter((b) => b.id !== blockId) }
            : s
        ),
      }));
      pushToast('블록을 삭제했습니다.');
    },
    [pushToast, setData]
  );

  const addFlashcard = useCallback(
    (input: AddCardInput): FlashcardItem => {
      const today = getTodayKey();
      const newCard: FlashcardItem = {
        id: `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        subjectId: input.subjectId,
        blockId: input.blockId,
        front: input.front.trim(),
        reading: input.reading?.trim() || undefined,
        back: input.back.trim(),
        example: input.example?.trim() || undefined,
        intervalDays: 0,
        nextReviewDate: today,
        reviewCount: 0,
        createdAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        flashcards: [newCard, ...prev.flashcards],
      }));
      void triggerHaptic('light');
      pushToast('새 단어 카드가 추가되었습니다.');
      return newCard;
    },
    [pushToast, setData]
  );

  const addFlashcards = useCallback(
    ({ subjectId, blockId, cards, perDay }: AddCardsInput) => {
      const today = getTodayKey();
      const createdAt = new Date().toISOString();
      const batchId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      let addedCount = 0;

      setData((prev) => {
        const existing = prev.flashcards
          .filter((c) => c.subjectId === subjectId && c.blockId === blockId)
          .map((c) => c.front);
        const newCards = removeDuplicates(cards, existing).map(
          (card, index): FlashcardItem => ({
            id: `card-${batchId}-${index}`,
            subjectId,
            blockId,
            front: card.front,
            reading: card.reading,
            back: card.back,
            example: card.example,
            attribution: card.attribution,
            intervalDays: 0,
            nextReviewDate: addDaysToDateKey(today, Math.floor(index / perDay)),
            reviewCount: 0,
            createdAt,
          })
        );
        addedCount = newCards.length;
        if (addedCount === 0) return prev;
        return { ...prev, flashcards: [...prev.flashcards, ...newCards] };
      });

      void triggerHaptic('light');
      pushToast(`카드 ${addedCount}장을 추가했습니다.`);
    },
    [pushToast, setData]
  );

  const reviewFlashcard = useCallback(
    (cardId: string, rating: SrsRating) => {
      const today = getTodayKey();
      const rewardEvent: RewardEvent = {
        type: 'flashcard_review',
        entityId: cardId,
      };
      const previewReward = earnStudyReward(data.economy, rewardEvent, today);

      setData((prev) => {
        const reward = earnStudyReward(prev.economy, rewardEvent, today);
        return {
          ...prev,
          flashcards: prev.flashcards.map((card) =>
            card.id === cardId ? applySrsReview(card, rating, today) : card
          ),
          economy: reward.nextState,
        };
      });

      void triggerHaptic(rating === 'know' ? 'success' : 'light');
      if (previewReward.awarded) {
        pushToast(`복습 완료! +${previewReward.coinsEarned} C`, 'reward');
      }
      return {
        coinsEarned: previewReward.coinsEarned,
        duplicate: !previewReward.awarded,
      };
    },
    [data.economy, pushToast, setData]
  );

  const deleteFlashcard = useCallback(
    (cardId: string) => {
      setData((prev) => ({
        ...prev,
        flashcards: prev.flashcards.filter((c) => c.id !== cardId),
      }));
      pushToast('카드를 삭제했습니다.');
    },
    [pushToast, setData]
  );

  const saveNote = useCallback(
    (input: SaveNoteInput): NoteItem => {
      const nowIso = new Date().toISOString();
      const today = getTodayKey();
      const noteId =
        input.id ??
        `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

      const savedNote: NoteItem = {
        id: noteId,
        subjectId: input.subjectId,
        blockId: input.blockId,
        title: input.title.trim() || '제목 없는 노트',
        content: input.content,
        updatedAt: nowIso,
      };

      const rewardEvent: RewardEvent = {
        type: 'note_save',
        entityId: noteId,
      };
      const previewReward = earnStudyReward(data.economy, rewardEvent, today);

      setData((prev) => {
        const exists = prev.notes.some((n) => n.id === noteId);
        const nextNotes = exists
          ? prev.notes.map((n) => (n.id === noteId ? savedNote : n))
          : [savedNote, ...prev.notes];
        const reward = earnStudyReward(prev.economy, rewardEvent, today);
        return {
          ...prev,
          notes: nextNotes,
          economy: reward.nextState,
        };
      });

      void triggerHaptic('light');
      if (previewReward.awarded) {
        pushToast(`노트 저장 완료! +${previewReward.coinsEarned} C`, 'reward');
      } else {
        pushToast('노트가 저장되었습니다.');
      }
      return savedNote;
    },
    [data.economy, pushToast, setData]
  );

  const editNote = useCallback<AppContextValue['editNote']>(
    (noteId, patch) => {
      setData((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? { ...n, ...patch, updatedAt: new Date().toISOString() }
            : n
        ),
      }));
    },
    [setData]
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      setData((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }));
      pushToast('노트를 삭제했습니다.');
    },
    [pushToast, setData]
  );

  const addQuizQuestion = useCallback<AppContextValue['addQuizQuestion']>(
    (input) => {
      const question: QuizQuestion = {
        ...input,
        id: `quiz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setData((prev) => ({
        ...prev,
        quizQuestions: [...prev.quizQuestions, question],
      }));
      pushToast('퀴즈 문제가 추가되었습니다.');
    },
    [pushToast, setData]
  );

  const deleteQuizQuestion = useCallback(
    (questionId: string) => {
      setData((prev) => ({
        ...prev,
        quizQuestions: prev.quizQuestions.filter((q) => q.id !== questionId),
      }));
      pushToast('퀴즈 문제를 삭제했습니다.');
    },
    [pushToast, setData]
  );

  const recordQuizResult = useCallback(
    (subjectId: string, blockId: string, score: number) => {
      const today = getTodayKey();
      const blockKey = `${subjectId}:${blockId}`;
      const rewardEvent: RewardEvent = {
        type: 'quiz_complete',
        entityId: blockKey,
      };
      const previewReward = earnStudyReward(data.economy, rewardEvent, today);

      setData((prev) => {
        const existing = prev.quizRecords[blockKey];
        const reward = earnStudyReward(prev.economy, rewardEvent, today);
        return {
          ...prev,
          quizRecords: {
            ...prev.quizRecords,
            [blockKey]: {
              blockKey,
              lastScore: score,
              attempts: (existing?.attempts ?? 0) + 1,
              updatedAt: new Date().toISOString(),
            },
          },
          economy: reward.nextState,
        };
      });

      void triggerHaptic('success');
      if (previewReward.awarded) {
        pushToast(
          `퀴즈 완료 (${score}점)! +${previewReward.coinsEarned} C`,
          'reward'
        );
      } else {
        pushToast(`퀴즈 완료 (${score}점) · 오늘 보상은 이미 수령했습니다.`);
      }
    },
    [data.economy, pushToast, setData]
  );

  const completePomodoroSession = useCallback(
    (subjectId: string) => {
      const today = getTodayKey();
      const nextSessionIndex =
        data.economy.lastPomodoroDate === today
          ? data.economy.pomodoroSessionsToday + 1
          : 1;
      const rewardEvent: RewardEvent = {
        type: 'pomodoro_complete',
        entityId: `session-${nextSessionIndex}`,
      };
      const previewReward = earnStudyReward(data.economy, rewardEvent, today);

      setData((prev) => {
        const reward = earnStudyReward(prev.economy, rewardEvent, today);
        return {
          ...prev,
          economy: reward.nextState,
          progress: reward.awarded
            ? {
                ...prev.progress,
                sessions: [
                  ...(prev.progress?.sessions ?? []),
                  { subjectId, day: today, minutes: 25 },
                ],
              }
            : prev.progress,
        };
      });

      void triggerHaptic('success');
      if (previewReward.awarded) {
        pushToast(`집중 세션 완료! +${previewReward.coinsEarned} C`, 'reward');
      }
    },
    [data.economy, pushToast, setData]
  );

  const buyFurniture = useCallback(
    (furnitureId: string): boolean => {
      const item = getFurnitureById(furnitureId);
      if (!item || item.price <= 0) return false;
      if (!spendCoins(data.economy, item.price)) {
        pushToast('코인이 부족합니다. 학습으로 코인을 모아보세요!', 'warning');
        return false;
      }

      setData((prev) => {
        const spent = spendCoins(prev.economy, item.price);
        if (!spent) return prev;
        return {
          ...prev,
          economy: spent,
          room: {
            ...prev.room,
            ownedFurnitureIds: [...prev.room.ownedFurnitureIds, furnitureId],
          },
        };
      });

      void triggerHaptic('success');
      pushToast(`'${item.name}'을(를) 구매했습니다!`, 'reward');
      return true;
    },
    [data.economy, pushToast, setData]
  );

  const addFurnitureToRoom = useCallback(
    (furnitureId: string): string | null => {
      const instanceId = `placed-${furnitureId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      let added = false;
      // 구매 직후에도 최신 상태를 기준으로 자리를 찾도록 업데이트 안에서 계산합니다.
      setData((prev) => {
        const { room } = prev;
        if (countPlaced(room, furnitureId) >= countOwned(room, furnitureId)) {
          return prev;
        }
        const spot = findFreeSpot(
          furnitureId,
          instanceId,
          room.placed,
          getHouseTier(room.tierId)
        );
        if (!spot) return prev;
        added = true;
        return { ...prev, room: { ...room, placed: [...room.placed, spot] } };
      });
      if (!added) {
        pushToast(
          '놓을 자리가 없습니다. 다른 가구를 옮기거나 보관해 주세요.',
          'warning'
        );
        return null;
      }
      void triggerHaptic('light');
      return instanceId;
    },
    [pushToast, setData]
  );

  /** 배치를 바꿉니다. 바꿀 수 없으면(null) 그대로 둡니다. */
  const updatePlaced = useCallback(
    (
      update: (
        placed: PlacedFurniture[],
        tier: HouseTier
      ) => PlacedFurniture[] | null
    ): boolean => {
      let changed = false;
      setData((prev) => {
        const placed = update(prev.room.placed, getHouseTier(prev.room.tierId));
        if (!placed) return prev;
        changed = true;
        return { ...prev, room: { ...prev.room, placed } };
      });
      if (changed) void triggerHaptic('light');
      return changed;
    },
    [setData]
  );

  const moveFurniture = useCallback<AppContextValue['moveFurniture']>(
    (instanceId, target) => {
      updatePlaced((placed, tier) =>
        moveItem(placed, instanceId, target, tier)
      );
    },
    [updatePlaced]
  );

  const rotateFurniture = useCallback(
    (instanceId: string) => {
      const rotated = updatePlaced((placed, tier) =>
        rotateItem(placed, instanceId, tier)
      );
      if (!rotated) {
        pushToast('돌릴 공간이 부족합니다. 넓은 곳으로 옮겨 주세요.');
      }
    },
    [pushToast, updatePlaced]
  );

  const storeFurniture = useCallback(
    (instanceId: string) => {
      updatePlaced((placed) =>
        placed.filter((p) => p.instanceId !== instanceId)
      );
    },
    [updatePlaced]
  );

  const applyRoomStyle = useCallback(
    (kind: RoomStyleKind, styleId: string) => {
      setData((prev) => ({
        ...prev,
        room: {
          ...prev.room,
          [kind === 'wall' ? 'wallStyleId' : 'floorStyleId']: styleId,
        },
      }));
    },
    [setData]
  );

  const buyRoomStyle = useCallback(
    (kind: RoomStyleKind, styleId: string): boolean => {
      const style = getRoomStyle(kind, styleId, getHouseTier(data.room.tierId));
      if (data.room.ownedStyleIds.includes(style.id)) return false;
      const economy = spendCoins(data.economy, style.price);
      if (!economy) {
        pushToast('코인이 부족합니다. 학습으로 코인을 모아보세요!', 'warning');
        return false;
      }
      setData((prev) => ({
        ...prev,
        economy: spendCoins(prev.economy, style.price) ?? prev.economy,
        room: {
          ...prev.room,
          ownedStyleIds: [...prev.room.ownedStyleIds, style.id],
        },
      }));
      applyRoomStyle(kind, style.id);
      void triggerHaptic('success');
      pushToast(`'${style.name}'을(를) 적용했습니다!`, 'reward');
      return true;
    },
    [applyRoomStyle, data.economy, data.room, pushToast, setData]
  );

  const upgradeHouseTier = useCallback((): boolean => {
    const nextTier = getNextHouseTier(data.room.tierId);
    if (!nextTier) {
      pushToast('이미 최고 단계의 공간입니다!');
      return false;
    }
    const nextEconomy = spendCoins(data.economy, nextTier.upgradeCost);
    if (!nextEconomy) {
      pushToast(
        `${nextTier.name} 이사에 ${nextTier.upgradeCost.toLocaleString()} C가 필요합니다.`,
        'warning'
      );
      return false;
    }

    setData((prev) => {
      const spent = spendCoins(prev.economy, nextTier.upgradeCost);
      if (!spent) return prev;
      return {
        ...prev,
        economy: spent,
        room: {
          ...prev.room,
          tierId: nextTier.id,
        },
      };
    });

    void triggerHaptic('success');
    pushToast(
      `축하합니다! ${nextTier.levelLabel} ${nextTier.name}(으)로 이사했습니다!`,
      'reward'
    );
    return true;
  }, [data.economy, data.room.tierId, pushToast, setData]);

  const updateProfile = useCallback(
    (patch: Partial<StudyAppData['profile']>) => {
      setData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
        },
      }));
    },
    [setData]
  );

  const resetAllData = useCallback(() => {
    setData(createSeedData());
    pushToast('학습 데이터를 초기화했습니다.');
  }, [pushToast, setData]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      toasts,
      dismissToast,
      requestConfirm,
      confirmRequest,
      answerConfirm,
      user,
      authLoading,
      isCloudConfigured: isSupabaseConfigured,
      syncStatus,
      lastSyncedAt,
      syncError,
      localError,
      redo,
      undo,
      canUndo,
      setData,
      signInWithPassword,
      signUpWithPassword,
      sendMagicLink,
      sendPasswordReset,
      updatePassword,
      passwordModalOpen,
      setPasswordModalOpen,
      signOut,
      deleteAccount,
      syncNow,
      pullFromCloud,
      addSubject,
      addBlockToSubject,
      deleteSubject,
      deleteBlock,
      addFlashcard,
      addFlashcards,
      reviewFlashcard,
      deleteFlashcard,
      saveNote,
      editNote,
      deleteNote,
      addQuizQuestion,
      deleteQuizQuestion,
      recordQuizResult,
      completePomodoroSession,
      buyFurniture,
      addFurnitureToRoom,
      moveFurniture,
      rotateFurniture,
      storeFurniture,
      buyRoomStyle,
      applyRoomStyle,
      upgradeHouseTier,
      updateProfile,
      resetAllData,
      restoreData,
    }),
    [
      data,
      toasts,
      dismissToast,
      requestConfirm,
      confirmRequest,
      answerConfirm,
      user,
      authLoading,
      syncStatus,
      lastSyncedAt,
      syncError,
      localError,
      redo,
      undo,
      canUndo,
      setData,
      signInWithPassword,
      signUpWithPassword,
      sendMagicLink,
      sendPasswordReset,
      updatePassword,
      passwordModalOpen,
      setPasswordModalOpen,
      signOut,
      deleteAccount,
      syncNow,
      pullFromCloud,
      addSubject,
      addBlockToSubject,
      deleteSubject,
      deleteBlock,
      addFlashcard,
      addFlashcards,
      reviewFlashcard,
      deleteFlashcard,
      saveNote,
      editNote,
      deleteNote,
      addQuizQuestion,
      deleteQuizQuestion,
      recordQuizResult,
      completePomodoroSession,
      buyFurniture,
      addFurnitureToRoom,
      moveFurniture,
      rotateFurniture,
      storeFurniture,
      buyRoomStyle,
      applyRoomStyle,
      upgradeHouseTier,
      updateProfile,
      resetAllData,
      restoreData,
    ]
  );

  if (!ready) return <p role="status">학습 기록 불러오는 중…</p>;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
