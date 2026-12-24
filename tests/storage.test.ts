import { vi, it, expect } from 'vitest';
vi.mock('../src/lib/supabase', () => ({ supabase: null }));
import { LocalStorageRepository, stateKey } from '../src/lib/repository';
import { readBackup } from '../src/lib/backup';
import { createSeedData } from '../src/lib/seed';
const map = new Map<string, string>();
const storage = {
  getItem: (k: string) => map.get(k) ?? null,
  setItem: (k: string, v: string) => map.set(k, v),
  removeItem: (k: string) => map.delete(k),
};
it('reads legacy data, detects stale tabs and propagates quota errors', () => {
  map.set(stateKey(null), JSON.stringify(createSeedData()));
  const a = new LocalStorageRepository(storage),
    b = new LocalStorageRepository(storage);
  const old = b.loadGuest();
  expect(old.dirty).toBe(true);
  a.save({ ...a.loadGuest(), baseVersion: 'v' });
  expect(() => b.save(old)).toThrow();
  const c = new LocalStorageRepository({
    ...storage,
    setItem() {
      throw new DOMException('quota', 'QuotaExceededError');
    },
  });
  expect(() => c.save(c.loadGuest())).toThrow('quota');
  expect(a.loadGuest().baseVersion).toBe('v');
});
it('round trips v1 and rejects impossible dates and duplicate ids', async () => {
  const data = createSeedData();
  const parse = () =>
    readBackup(
      new File(
        [
          JSON.stringify({
            app: 'study-webhub',
            data,
            version: 1,
            exportedAt: new Date().toISOString(),
          }),
        ],
        'a'
      )
    );
  expect((await parse()).data).toEqual(data);
  data.economy.dailyActivity['2025-02-29'] = 1;
  await expect(parse()).rejects.toThrow();
  data.economy.dailyActivity = {};
  data.subjects.push(data.subjects[0]);
  await expect(parse()).rejects.toThrow();
});
it('rejects invalid answers, references and damaged exam state', async () => {
  const data = createSeedData();
  const parse = () =>
    readBackup(
      new File(
        [
          JSON.stringify({
            app: 'study-webhub',
            data,
            version: 2,
            exportedAt: new Date().toISOString(),
          }),
        ],
        'a'
      )
    );
  const q = {
    id: 'q',
    subjectId: 'japanese',
    blockId: 'kanji-quiz',
    choices: ['甲', '乙'],
    answerIndex: 0,
    prompt: '問題',
  };
  data.quizQuestions.push(q);
  await expect(parse()).resolves.toBeDefined();
  for (const n of [-1, 0.5, 2, 1e50]) {
    q.answerIndex = n;
    await expect(parse()).rejects.toThrow();
  }
  q.answerIndex = 0;
  q.blockId = 'missing';
  await expect(parse()).rejects.toThrow();
  q.blockId = 'kanji-quiz';
  data.progress = {
    exam: {
      index: 2,
      start: 1,
      end: 2,
      questions: [q],
      picks: [0],
      flags: [false],
    },
  };
  await expect(parse()).rejects.toThrow();
});
it('isolates three recent snapshots per owner', () => {
  const repo = new LocalStorageRepository(storage);
  for (let i = 0; i < 5; i++) {
    const data = createSeedData();
    data.economy.coins = i;
    repo.snapshot('a', data);
  }
  expect(repo.history('b')).toEqual([]);
  expect(repo.history('a').map((h) => h.data.economy.coins)).toEqual([4, 3, 2]);
});
