import type { StudyAppData } from '../core/types';
import { createSeedData } from './seed';

/**
 * 저장소 추상화 인터페이스.
 * 1단계에서는 LocalStorageRepository를 사용하고,
 * 추후 SupabaseRepository 등으로 구현체만 교체하면 앱 로직 변경 없이 전환 가능합니다.
 */
export interface StudyRepository {
  load(): StudyAppData;
  save(data: StudyAppData): void;
  reset(): StudyAppData;
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEY = 'study-webhub:v1:state';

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
      const parsed = JSON.parse(raw) as Partial<StudyAppData>;
      const fallback = createSeedData();

      return {
        subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0
          ? parsed.subjects
          : fallback.subjects,
        flashcards: Array.isArray(parsed.flashcards)
          ? parsed.flashcards
          : fallback.flashcards,
        notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
        quizQuestions: Array.isArray(parsed.quizQuestions)
          ? parsed.quizQuestions
          : fallback.quizQuestions,
        quizRecords: parsed.quizRecords ?? fallback.quizRecords,
        economy: parsed.economy ?? fallback.economy,
        room: parsed.room ?? fallback.room,
        profile: parsed.profile ?? fallback.profile,
      };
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

export const studyRepository: StudyRepository = new LocalStorageRepository();
