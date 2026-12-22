import type { User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getTodayKey } from '../core/date';
import { earnStudyReward, spendCoins } from '../core/economy';
import { applySrsReview } from '../core/srs';
import type {
  BlockType,
  FlashcardItem,
  NoteItem,
  RewardEvent,
  SrsRating,
  StudyAppData,
  SubjectConfig,
} from '../core/types';
import { triggerHaptic } from '../lib/native';
import { cloudRepository, studyRepository } from '../lib/repository';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getFurnitureById } from '../room/furnitureCatalog';
import { getHouseTier, getNextHouseTier } from '../room/houseTiers';
import { BLOCK_TYPE_REGISTRY } from '../subjects/registry';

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

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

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
  if (lower.includes('rate limit')) {
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  return message;
}

interface AppContextValue {
  data: StudyAppData;
  toasts: ToastNotice[];
  dismissToast: (id: number) => void;
  // Auth & Cloud Sync
  user: User | null;
  authLoading: boolean;
  isCloudConfigured: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  signInWithPassword: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithPassword: (email: string, password: string) => Promise<AuthActionResult>;
  sendMagicLink: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  pullFromCloud: () => Promise<void>;
  // Subject & Block management
  addSubject: (input: AddSubjectInput) => SubjectConfig;
  addBlockToSubject: (input: AddBlockInput) => string | null;
  // Flashcards
  addFlashcard: (input: AddCardInput) => FlashcardItem;
  reviewFlashcard: (cardId: string, rating: SrsRating) => { coinsEarned: number; duplicate: boolean };
  deleteFlashcard: (cardId: string) => void;
  // Notes
  saveNote: (input: SaveNoteInput) => NoteItem;
  deleteNote: (noteId: string) => void;
  // Quiz
  recordQuizResult: (subjectId: string, blockId: string, score: number) => void;
  // Pomodoro
  completePomodoroSession: () => void;
  // Room & Economy
  buyFurniture: (furnitureId: string) => boolean;
  placeFurniture: (furnitureId: string, x: number, y: number) => boolean;
  removeFurnitureAt: (x: number, y: number) => void;
  upgradeHouseTier: () => boolean;
  // Profile & Settings
  updateProfile: (patch: Partial<StudyAppData['profile']>) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function slugifyId(text: string, fallbackPrefix: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `${fallbackPrefix}-${Date.now().toString(36)}`;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StudyAppData>(() => studyRepository.load());
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const dataRef = useRef<StudyAppData>(data);
  const isHydratingCloudRef = useRef<boolean>(false);
  const hydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const pushToast = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'neutral') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hydrateUserFromCloud = useCallback(
    async (nextUser: User, showToast: boolean) => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const remote = await cloudRepository.fetchCloudState(nextUser.id);
        if (remote) {
          isHydratingCloudRef.current = true;
          setData(remote.data);
          studyRepository.save(remote.data);
          setLastSyncedAt(remote.updatedAt);
          setSyncStatus('synced');
          if (showToast) {
            pushToast('클라우드 학습 데이터를 불러왔습니다.');
          }
        } else {
          const saved = await cloudRepository.saveCloudState(
            nextUser.id,
            dataRef.current
          );
          setLastSyncedAt(saved.updatedAt);
          setSyncStatus('synced');
          if (showToast) {
            pushToast('현재 학습 데이터를 클라우드에 백업했습니다.');
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : '클라우드 동기화에 실패했습니다.';
        setSyncStatus('error');
        setSyncError(message);
        pushToast(message, 'warning');
      }
    },
    [pushToast]
  );

  // Listen to Supabase Auth session lifecycle
  useEffect(() => {
    if (!supabase) {
      return;
    }

    let active = true;

    const handleSessionUser = (sessionUser: User | null, showToast: boolean) => {
      if (!active) return;
      setUser(sessionUser);

      if (!sessionUser) {
        hydratedUserIdRef.current = null;
        setSyncStatus('local');
        setLastSyncedAt(null);
        setSyncError(null);
        return;
      }

      if (hydratedUserIdRef.current !== sessionUser.id) {
        hydratedUserIdRef.current = sessionUser.id;
        void hydrateUserFromCloud(sessionUser, showToast);
      }
    };

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!active) return;
      handleSessionUser(sessionData.session?.user ?? null, false);
      setAuthLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;
        const showToast = event === 'SIGNED_IN';
        handleSessionUser(session?.user ?? null, showToast);
        setAuthLoading(false);
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [hydrateUserFromCloud]);

  // Persist to LocalStorage immediately & debounce cloud sync when authenticated
  useEffect(() => {
    studyRepository.save(data);

    if (!supabase || !user) return;
    if (hydratedUserIdRef.current !== user.id) return;

    if (isHydratingCloudRef.current) {
      isHydratingCloudRef.current = false;
      return;
    }

    setSyncStatus('syncing');
    setSyncError(null);

    const timer = window.setTimeout(() => {
      void cloudRepository
        .saveCloudState(user.id, data)
        .then((saved) => {
          setLastSyncedAt(saved.updatedAt);
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          const message =
            err instanceof Error ? err.message : '클라우드 저장에 실패했습니다.';
          setSyncStatus('error');
          setSyncError(message);
        });
    }, 800);

    return () => {
      window.clearTimeout(timer);
    };
  }, [data, user]);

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
        },
      });
      if (error) {
        return { error: mapAuthError(error.message) };
      }
      return {};
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    pushToast('로그아웃되었습니다. 로컬 모드로 전환합니다.');
  }, [pushToast]);

  const syncNow = useCallback(async () => {
    if (!supabase || !user) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const saved = await cloudRepository.saveCloudState(user.id, dataRef.current);
      setLastSyncedAt(saved.updatedAt);
      setSyncStatus('synced');
      pushToast('클라우드에 최신 상태를 저장했습니다.');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '클라우드 저장에 실패했습니다.';
      setSyncStatus('error');
      setSyncError(message);
      pushToast(message, 'warning');
    }
  }, [user, pushToast]);

  const pullFromCloud = useCallback(async () => {
    if (!supabase || !user) return;
    await hydrateUserFromCloud(user, true);
  }, [user, hydrateUserFromCloud]);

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
    [data.subjects, pushToast]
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
    [data.subjects, pushToast]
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
    [pushToast]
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
    [data.economy, pushToast]
  );

  const deleteFlashcard = useCallback(
    (cardId: string) => {
      setData((prev) => ({
        ...prev,
        flashcards: prev.flashcards.filter((c) => c.id !== cardId),
      }));
      pushToast('카드를 삭제했습니다.');
    },
    [pushToast]
  );

  const saveNote = useCallback(
    (input: SaveNoteInput): NoteItem => {
      const nowIso = new Date().toISOString();
      const today = getTodayKey();
      const noteId =
        input.id ?? `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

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
    [data.economy, pushToast]
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      setData((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }));
      pushToast('노트를 삭제했습니다.');
    },
    [pushToast]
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
        pushToast(`퀴즈 완료 (${score}점)! +${previewReward.coinsEarned} C`, 'reward');
      } else {
        pushToast(`퀴즈 완료 (${score}점) · 오늘 보상은 이미 수령했습니다.`);
      }
    },
    [data.economy, pushToast]
  );

  const completePomodoroSession = useCallback(() => {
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
      };
    });

    void triggerHaptic('success');
    if (previewReward.awarded) {
      pushToast(`집중 세션 완료! +${previewReward.coinsEarned} C`, 'reward');
    }
  }, [data.economy, pushToast]);

  const buyFurniture = useCallback(
    (furnitureId: string): boolean => {
      const item = getFurnitureById(furnitureId);
      if (!item) return false;
      if (data.room.ownedFurnitureIds.includes(furnitureId)) {
        pushToast('이미 보유 중인 가구입니다.');
        return false;
      }
      const nextEconomy = spendCoins(data.economy, item.price);
      if (!nextEconomy) {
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
    [data.economy, data.room.ownedFurnitureIds, pushToast]
  );

  const placeFurniture = useCallback(
    (furnitureId: string, x: number, y: number): boolean => {
      const tier = getHouseTier(data.room.tierId);
      if (x < 0 || y < 0 || x >= tier.width || y >= tier.height) return false;
      if (!data.room.ownedFurnitureIds.includes(furnitureId)) return false;

      setData((prev) => {
        // Remove existing furniture at target tile OR existing placement of same furnitureId (1 per owned item)
        const filtered = prev.room.placed.filter(
          (p) => !(p.x === x && p.y === y) && p.furnitureId !== furnitureId
        );
        return {
          ...prev,
          room: {
            ...prev.room,
            placed: [
              ...filtered,
              {
                instanceId: `placed-${furnitureId}-${Date.now().toString(36)}`,
                furnitureId,
                x,
                y,
              },
            ],
          },
        };
      });
      void triggerHaptic('light');
      return true;
    },
    [data.room.ownedFurnitureIds, data.room.tierId]
  );

  const removeFurnitureAt = useCallback((x: number, y: number) => {
    setData((prev) => ({
      ...prev,
      room: {
        ...prev.room,
        placed: prev.room.placed.filter((p) => !(p.x === x && p.y === y)),
      },
    }));
    void triggerHaptic('light');
  }, []);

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
      `축하합니다! ${nextTier.levelLabel} ${nextTier.name}(${nextTier.width}×${nextTier.height})로 이사했습니다!`,
      'reward'
    );
    return true;
  }, [data.economy, data.room.tierId, pushToast]);

  const updateProfile = useCallback((patch: Partial<StudyAppData['profile']>) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = studyRepository.reset();
    setData(fresh);
    pushToast('초기 시드 데이터로 복원되었습니다.');
  }, [pushToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      toasts,
      dismissToast,
      user,
      authLoading,
      isCloudConfigured: isSupabaseConfigured,
      syncStatus,
      lastSyncedAt,
      syncError,
      signInWithPassword,
      signUpWithPassword,
      sendMagicLink,
      signOut,
      syncNow,
      pullFromCloud,
      addSubject,
      addBlockToSubject,
      addFlashcard,
      reviewFlashcard,
      deleteFlashcard,
      saveNote,
      deleteNote,
      recordQuizResult,
      completePomodoroSession,
      buyFurniture,
      placeFurniture,
      removeFurnitureAt,
      upgradeHouseTier,
      updateProfile,
      resetAllData,
    }),
    [
      data,
      toasts,
      dismissToast,
      user,
      authLoading,
      syncStatus,
      lastSyncedAt,
      syncError,
      signInWithPassword,
      signUpWithPassword,
      sendMagicLink,
      signOut,
      syncNow,
      pullFromCloud,
      addSubject,
      addBlockToSubject,
      addFlashcard,
      reviewFlashcard,
      deleteFlashcard,
      saveNote,
      deleteNote,
      recordQuizResult,
      completePomodoroSession,
      buyFurniture,
      placeFurniture,
      removeFurnitureAt,
      upgradeHouseTier,
      updateProfile,
      resetAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
