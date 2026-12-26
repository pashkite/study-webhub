import { formatDateKey } from '../core/date';
import type { StudyAppData } from '../core/types';
import { BLOCK_TYPE_REGISTRY } from '../subjects/registry';
import { normalizeStudyAppData } from './repository';

const BACKUP_APP_ID = 'study-webhub';
const BACKUP_VERSION = 2;
/** 정상적인 백업보다 훨씬 큰 파일은 읽지 않습니다. */
const MAX_FILE_BYTES = 20 * 1024 * 1024;

export class BackupError extends Error {}

export interface ParsedBackup {
  data: StudyAppData;
  exportedAt: Date | null;
}

export function downloadBackup(
  data: StudyAppData,
  now: Date = new Date()
): void {
  const json = JSON.stringify({
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data,
  });
  const url = URL.createObjectURL(
    new Blob([json], { type: 'application/json' })
  );
  const link = document.createElement('a');
  link.href = url;
  // 한글 파일 이름은 일부 환경에서 깨지므로 영문을 사용합니다.
  link.download = `study-webhub-backup-${formatDateKey(now)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  // 일부 브라우저는 클릭 직후에 해제하면 저장에 실패합니다.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function readBackup(file: File): Promise<ParsedBackup> {
  if (file.size > MAX_FILE_BYTES) {
    throw new BackupError(
      '파일이 너무 큽니다. 공부방 백업 파일이 맞는지 확인해 주세요.'
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw new BackupError(
      '파일을 읽을 수 없습니다. 공부방 백업 파일이 맞는지 확인해 주세요.'
    );
  }

  if (!isRecord(raw) || raw.app !== BACKUP_APP_ID || !isRecord(raw.data)) {
    throw new BackupError('공부방 백업 파일이 아닙니다.');
  }
  if (raw.version !== 1 && raw.version !== BACKUP_VERSION) {
    throw new BackupError(
      '더 새로운 버전에서 만든 백업입니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.'
    );
  }
  // 빠진 항목을 기본값으로 채우면 기록이 조용히 사라지므로 원본부터 확인합니다.
  if (
    !isDateTime(raw.exportedAt) ||
    !isValidData(raw.data) ||
    !validLinks(raw.data as unknown as StudyAppData)
  ) {
    throw new BackupError(
      '백업 파일이 손상되어 불러올 수 없습니다. 지금 기록은 그대로입니다.'
    );
  }

  const exportedAt = new Date(String(raw.exportedAt));
  return {
    data: normalizeStudyAppData(raw.data),
    exportedAt: Number.isNaN(exportedAt.getTime()) ? null : exportedAt,
  };
}

type Check = (value: unknown) => boolean;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isString: Check = (v) => typeof v === 'string';
const isBoolean: Check = (v) => typeof v === 'boolean';
const isCount: Check = (v) =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const isDateKey: Check = (v) =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const isDateTime: Check = (v) =>
  typeof v === 'string' &&
  isDateKey(v.slice(0, 10)) &&
  /^.{10}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(v) &&
  Number.isFinite(Date.parse(v));
const optional =
  (check: Check): Check =>
  (v) =>
    v === undefined || check(v);
const arrayOf =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const mapOf =
  (check: Check): Check =>
  (v) =>
    isRecord(v) && Object.values(v).every(check);
const shape =
  (fields: Record<string, Check>): Check =>
  (v) =>
    isRecord(v) &&
    Object.entries(fields).every(([key, check]) => check(v[key]));

const inBlock = { id: isString, subjectId: isString, blockId: isString };

const placement = shape({
  instanceId: isString,
  furnitureId: isString,
  x: isCount,
  y: isCount,
  rotation: optional((v) => isCount(v) && Number(v) < 4),
  wall: optional((v) => v === 'left' || v === 'right'),
});
const question: Check = (v) =>
  shape({
    ...inBlock,
    prompt: isString,
    choices: arrayOf(isString),
    answerIndex: isCount,
    explanation: optional(isString),
  })(v) &&
  isRecord(v) &&
  Array.isArray(v.choices) &&
  v.choices.length >= 2 &&
  Number(v.answerIndex) < v.choices.length;
const progress = shape({
  answers: optional(
    arrayOf(
      shape({
        ...inBlock,
        day: isDateKey,
        choice: isString,
        correct: isBoolean,
      })
    )
  ),
  exam: optional(
    shape({
      start: isCount,
      end: isCount,
      index: isCount,
      questions: arrayOf(question),
      picks: arrayOf((v) => v === -1 || isCount(v)),
      flags: arrayOf(isBoolean),
    })
  ),
  results: optional(
    arrayOf(
      shape({
        subjectId: isString,
        blockId: isString,
        day: isDateKey,
        seconds: isCount,
        score: (v) => isCount(v) && Number(v) <= 100,
      })
    )
  ),
  sessions: optional(
    arrayOf(shape({ day: isDateKey, subjectId: isString, minutes: isCount }))
  ),
  goals: optional(
    arrayOf(shape({ name: isString, date: isDateKey, count: isCount }))
  ),
  minutes: optional(isCount),
  target: optional(isCount),
  pet: optional(isBoolean),
  claims: optional(arrayOf(isString)),
  presets: optional(
    arrayOf(
      shape({ name: isString, tier: isCount, placed: arrayOf(placement) })
    )
  ),
});
const isValidData: Check = shape({
  modified: optional(isDateTime),
  progress: optional(progress),
  subjects: arrayOf(
    shape({
      id: isString,
      name: isString,
      color: isString,
      languageHint: optional(
        (v) => v === 'en' || v === 'ja' || v === 'general'
      ),
      blocks: arrayOf(
        shape({
          id: isString,
          type: (v) =>
            typeof v === 'string' && Object.hasOwn(BLOCK_TYPE_REGISTRY, v),
          title: isString,
          description: optional(isString),
        })
      ),
    })
  ),
  flashcards: arrayOf(
    shape({
      ...inBlock,
      front: isString,
      back: isString,
      reading: optional(isString),
      example: optional(isString),
      attribution: optional(isString),
      intervalDays: isCount,
      dueAt: optional(isDateTime),
      nextReviewDate: isDateKey,
      reviewCount: isCount,
      createdAt: isDateTime,
    })
  ),
  notes: arrayOf(
    shape({
      ...inBlock,
      title: isString,
      content: isString,
      updatedAt: isDateTime,
    })
  ),
  quizQuestions: arrayOf(question),
  quizRecords: mapOf(
    shape({ lastScore: isCount, attempts: isCount, updatedAt: isDateTime })
  ),
  economy: shape({
    coins: isCount,
    dailyActivity: mapOf(isCount),
    claimedRewardKeys: arrayOf(isString),
    pomodoroSessionsToday: isCount,
    lastPomodoroDate: (v) => v === '' || isDateKey(v),
  }),
  room: shape({
    layoutVersion: optional(isCount),
    tierId: isCount,
    ownedFurnitureIds: arrayOf(isString),
    placed: arrayOf(placement),
    wallStyleId: optional(isString),
    floorStyleId: optional(isString),
    ownedStyleIds: optional(arrayOf(isString)),
  }),
  profile: shape({
    theme: optional((v) => v === 'light' || v === 'dark' || v === 'system'),
    name: isString,
    showReadingByDefault: isBoolean,
  }),
});

/** 확인창에 보여 줄 요약 */
export function summarizeData(data: StudyAppData): string {
  return [
    `과목 ${data.subjects.length}개`,
    `카드 ${data.flashcards.length}장`,
    `노트 ${data.notes.length}개`,
    `퀴즈 문제 ${data.quizQuestions.length}개`,
    `${data.economy.coins.toLocaleString()} C`,
  ].join(', ');
}

function validLinks(d: StudyAppData) {
  const unique = (ids: string[]) =>
    ids.every((id) => id.trim() && !Object.hasOwn(Object.prototype, id)) &&
    new Set(ids).size === ids.length;
  const subjects = new Map(
    d.subjects.map((s) => [s.id, new Map(s.blocks.map((b) => [b.id, b.type]))])
  );
  const e = d.progress?.exam;
  if (
    e &&
    (e.start >= e.end ||
      e.index >= e.questions.length ||
      e.picks.length !== e.questions.length ||
      e.flags.length !== e.questions.length ||
      !unique(e.questions.map((q) => q.id)) ||
      e.questions.some(
        (q, i) =>
          e.picks[i] >= q.choices.length ||
          subjects.get(q.subjectId)?.get(q.blockId) !== 'quiz'
      ))
  )
    return false;
  if (
    d.progress?.presets?.some(
      (v) =>
        !unique(v.placed.map((p) => p.instanceId)) || v.tier < 1 || v.tier > 5
    )
  )
    return false;
  if (d.room.tierId < 1 || d.room.tierId > 5) return false;
  const blocks = new Set(
    d.subjects.flatMap((s) =>
      s.blocks.filter((b) => b.type === 'quiz').map((b) => s.id + ':' + b.id)
    )
  );
  if (Object.keys(d.quizRecords).some((k) => !blocks.has(k))) return false;
  return (
    unique(d.subjects.map((s) => s.id)) &&
    d.subjects.every((s) => unique(s.blocks.map((b) => b.id))) &&
    unique(
      [...d.flashcards, ...d.notes, ...d.quizQuestions].map((i) => i.id)
    ) &&
    unique(d.room.placed.map((i) => i.instanceId)) &&
    Object.keys(d.economy.dailyActivity).every(isDateKey) &&
    Object.values(d.quizRecords).every((q) => q.lastScore <= 100) &&
    d.flashcards.every(
      (c) => subjects.get(c.subjectId)?.get(c.blockId) === 'flashcard'
    ) &&
    d.notes.every(
      (c) => subjects.get(c.subjectId)?.get(c.blockId) === 'note'
    ) &&
    d.quizQuestions.every(
      (c) =>
        c.choices.length >= 2 &&
        subjects.get(c.subjectId)?.get(c.blockId) === 'quiz'
    )
  );
}
