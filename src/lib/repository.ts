import type { StudyAppData } from '../core/types';
import { createSeedData } from './seed';
import { supabase } from './supabase';

/**
 * 저장소 추상화 인터페이스.
 * 로컬 캐시(LocalStorageRepository)와 클라우드 저장소(SupabaseRepository)를
 * 동일한 정규화 스키마로 관리합니다.
 */
export interface StudyRepository {
  load(): StudyAppData;
  save(data: StudyAppData): void;
  reset(): StudyAppData;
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

export function normalizeStudyAppData(raw: unknown): StudyAppData {
  const fallback = createSeedData();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const parsed = raw as Partial<StudyAppData>;

  return {
    subjects:
      Array.isArray(parsed.subjects) && parsed.subjects.length > 0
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
        ? { ...fallback.room, ...parsed.room }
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

export class LocalStorageRepository implements StudyRepository {
  private readonly storage: KeyValueStorage | null;

  constructor(storage: KeyValueStorage | null = getDefaultStorage()) {
    this.storage = storage;
  }

  load(): StudyAppData {
    if (!this.storage) {
      return createSeedData();
    }

    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedData();
        this.save(seed);
        return seed;
      }
      return normalizeStudyAppData(JSON.parse(raw));
    } catch {
      const seed = createSeedData();
      this.save(seed);
      return seed;
    }
  }

  save(data: StudyAppData): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors gracefully
    }
  }

  reset(): StudyAppData {
    const seed = createSeedData();
    if (this.storage) {
      this.storage.removeItem(STORAGE_KEY);
      this.save(seed);
    }
    return seed;
  }
}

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
      updatedAt: String(data.updated_at ?? new Date().toISOString()),
    };
  }

  async saveCloudState(
    userId: string,
    state: StudyAppData
  ): Promise<{ updatedAt: string }> {
    if (!supabase) {
      throw new Error('Supabase가 설정되지 않았습니다.');
    }

    const { data, error } = await supabase
      .from('user_study_states')
      .upsert(
        {
          user_id: userId,
          data: state,
          schema_version: 1,
        },
        { onConflict: 'user_id' }
      )
      .select('updated_at')
      .single();

    if (error) {
      throw new Error(`클라우드 저장 실패: ${error.message}`);
    }

    return {
      updatedAt: String(data?.updated_at ?? new Date().toISOString()),
    };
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

export const studyRepository: StudyRepository = new LocalStorageRepository();
export const cloudRepository = new SupabaseRepository();
