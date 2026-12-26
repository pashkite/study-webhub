import type { RoomState, StudyAppData } from '../core/types';
import { LAYOUT_VERSION, migrateRoom } from '../room/layout';
import { createSeedData } from './seed';
import { supabase } from './supabase';

/**
 * 이 기기에 저장된 학습 데이터와 동기화 상태.
 * 계정마다 따로 보관하므로 다른 계정의 데이터와 섞이지 않습니다.
 */
export interface LocalStudyCache {
  /** 데이터 소유자. null이면 로그인하지 않은 로컬 모드 */
  ownerId: string | null;
  data: StudyAppData;
  /** 아직 클라우드에 저장되지 않은 변경이 있는지 */
  dirty: boolean;
  /** 이 데이터가 기반한 클라우드 버전(updated_at) */
  baseVersion: string | null;
}

export interface CloudStateSnapshot {
  data: StudyAppData;
  updatedAt: string;
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEY = 'study-webhub:v1:state';

export function stateKey(ownerId: string | null): string {
  return ownerId ? `${STORAGE_KEY}:user:${ownerId}` : STORAGE_KEY;
}

export function syncMetaKey(ownerId: string | null): string {
  return `${stateKey(ownerId)}:sync`;
}

function normalizeRoom(
  parsed: Partial<RoomState>,
  fallback: RoomState
): RoomState {
  const room = { ...fallback, ...parsed };
  const isOldLayout =
    parsed.placed !== undefined && (parsed.layoutVersion ?? 1) < LAYOUT_VERSION;
  return isOldLayout ? migrateRoom(room) : room;
}

export function normalizeStudyAppData(raw: unknown): StudyAppData {
  const fallback = createSeedData();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const parsed = raw as Partial<StudyAppData>;

  return {
    modified: parsed.modified,
    progress: parsed.progress,
    // 과목을 모두 지운 상태도 그대로 유지합니다.
    subjects: Array.isArray(parsed.subjects)
      ? parsed.subjects
      : fallback.subjects,
    flashcards: Array.isArray(parsed.flashcards)
      ? parsed.flashcards
      : fallback.flashcards,
    notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
    quizQuestions: Array.isArray(parsed.quizQuestions)
      ? parsed.quizQuestions
      : fallback.quizQuestions,
    quizRecords:
      parsed.quizRecords && typeof parsed.quizRecords === 'object'
        ? parsed.quizRecords
        : fallback.quizRecords,
    economy:
      parsed.economy && typeof parsed.economy === 'object'
        ? { ...fallback.economy, ...parsed.economy }
        : fallback.economy,
    room:
      parsed.room && typeof parsed.room === 'object'
        ? normalizeRoom(parsed.room, fallback.room)
        : fallback.room,
    profile:
      parsed.profile && typeof parsed.profile === 'object'
        ? { ...fallback.profile, ...parsed.profile }
        : fallback.profile,
  };
}

function getDefaultStorage(): KeyValueStorage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class LocalStorageRepository {
  private readonly storage: KeyValueStorage | null;

  constructor(storage: KeyValueStorage | null = getDefaultStorage()) {
    this.storage = storage;
  }

  private seen = new Map<string, string | null>();
  loadActive() {
    return this.loadGuest();
  }

  loadGuest(): LocalStudyCache {
    return (
      this.load(null) ?? {
        ownerId: null,
        data: createSeedData(),
        dirty: false,
        baseVersion: null,
      }
    );
  }

  load(ownerId: string | null): LocalStudyCache | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(stateKey(ownerId));
      if (raw === null) {
        this.seen.set(stateKey(ownerId), null);
        return null;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed?.subjects)) throw new Error('손상된 데이터');
      const data = normalizeStudyAppData(parsed);
      const rawMeta = this.storage.getItem(syncMetaKey(ownerId));
      // 동기화 정보가 없는 이전 버전 데이터는 유실을 막기 위해 미저장으로 취급합니다.
      let meta = parsed._sync;
      if (!meta && rawMeta) {
        try {
          meta = JSON.parse(rawMeta);
        } catch {
          meta = null;
        }
      }
      this.seen.set(stateKey(ownerId), raw);
      return {
        ownerId,
        data,
        dirty: meta?.dirty !== false,
        baseVersion:
          typeof meta?.baseVersion === 'string' ? meta.baseVersion : null,
      };
    } catch {
      this.seen.delete(stateKey(ownerId));
      return null;
    }
  }

  save({ ownerId, data, dirty, baseVersion }: LocalStudyCache): void {
    const key = stateKey(ownerId);
    if (!this.storage) throw new Error('저장소 접근 제한');
    if (
      !this.seen.has(key) ||
      this.storage.getItem(key) !== this.seen.get(key)
    ) {
      throw new Error(
        '다른 탭의 변경 또는 손상된 기록을 보호했습니다. 백업 후 다시 여세요.'
      );
    }
    const raw = JSON.stringify({ ...data, _sync: { dirty, baseVersion } });
    this.storage.setItem(key, raw);
    this.seen.set(key, raw);
  }

  isCurrent(owner: string | null) {
    try {
      return (
        this.storage?.getItem(stateKey(owner)) ===
        this.seen.get(stateKey(owner))
      );
    } catch {
      return false;
    }
  }
  history(owner: string | null): { date: string; data: StudyAppData }[] {
    return JSON.parse(
      this.storage?.getItem(stateKey(owner) + ':history') ?? '[]'
    );
  }

  snapshot(owner: string | null, data: StudyAppData) {
    if (!this.storage) throw new Error();
    this.storage.setItem(
      stateKey(owner) + ':history',
      JSON.stringify(
        [
          { date: new Date().toISOString(), data },
          ...this.history(owner),
        ].slice(0, 3)
      )
    );
  }

  remove(ownerId: string | null): void {
    try {
      this.storage?.removeItem(stateKey(ownerId));
      this.storage?.removeItem(syncMetaKey(ownerId));
      this.storage?.removeItem(stateKey(ownerId) + ':history');
    } catch {
      // Storage unavailable
    }
  }
}

/** 마지막으로 확인한 버전 이후 클라우드 데이터가 바뀌었을 때 발생합니다. */
export class CloudConflictError extends Error {}

export class SupabaseRepository {
  async fetchCloudState(userId: string): Promise<CloudStateSnapshot | null> {
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('user_study_states')
      .select('data, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(`클라우드 데이터 불러오기 실패: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    return {
      data: normalizeStudyAppData(data.data),
      updatedAt: String(data.updated_at),
    };
  }

  /**
   * 클라우드가 baseVersion 그대로일 때만 저장합니다(null이면 행이 없을 때만).
   * 그사이 바뀌었다면 덮어쓰지 않고 CloudConflictError를 던집니다.
   */
  async saveCloudState(
    userId: string,
    state: StudyAppData,
    baseVersion: string | null
  ): Promise<{ updatedAt: string }> {
    if (!supabase) {
      throw new Error('Supabase가 설정되지 않았습니다.');
    }

    const table = supabase.from('user_study_states');
    const row = {
      user_id: userId,
      data: state,
      schema_version: 1,
      updated_at: new Date().toISOString(),
    };
    const { data, error } =
      baseVersion === null
        ? await table.insert(row).select('updated_at').maybeSingle()
        : await table
            .update(row)
            .eq('user_id', userId)
            .eq('updated_at', baseVersion)
            .select('updated_at')
            .maybeSingle();

    // 23505: 다른 기기가 먼저 행을 만든 경우
    if (error?.code === '23505' || (!error && !data)) {
      throw new CloudConflictError(
        '클라우드 데이터가 다른 곳에서 변경되었습니다.'
      );
    }
    if (error) {
      throw new Error(`클라우드 저장 실패: ${error.message}`);
    }

    return { updatedAt: String(data!.updated_at) };
  }

  async deleteCloudState(userId: string): Promise<void> {
    if (!supabase) return;

    const { error } = await supabase
      .from('user_study_states')
      .delete()
      .eq('user_id', userId);

    if (error) {
      throw new Error(`클라우드 데이터 삭제 실패: ${error.message}`);
    }
  }
}

export const studyRepository = new LocalStorageRepository();
export const cloudRepository = new SupabaseRepository();
