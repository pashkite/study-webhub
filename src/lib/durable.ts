import {
  studyRepository as legacy,
  stateKey,
  type LocalStudyCache,
  normalizeStudyAppData,
} from './repository';
import type { StudyAppData } from '../core/types';

type Owner = string | null;
type History = { date: string; data: StudyAppData }[];
type Row = { cache: LocalStudyCache; revision: string };
const revisions = new Map<string, string | null>();
const history = new Map<string, History>();
let opening: Promise<IDBDatabase> | undefined;
const channel =
  typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('study-webhub:changes')
    : null;
function open() {
  if (!opening)
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('study-webhub', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('states');
        request.result.createObjectStore('history');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  return opening;
}
function transact<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  run: (
    states: IDBObjectStore,
    backups: IDBObjectStore,
    done: (value: T) => void,
    fail: (error: unknown) => void
  ) => void
) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(['states', 'history'], mode);
    let result: T;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error ?? new Error('저장 실패'));
    run(
      tx.objectStore('states'),
      tx.objectStore('history'),
      (value) => {
        result = value;
      },
      (error) => {
        tx.abort();
        reject(error);
      }
    );
  });
}
// Serialize local writes. The revision is checked and replaced in the same transaction.
let tail = Promise.resolve();
let writing = 0;
function serialize<T>(task: () => Promise<T>) {
  writing++;
  const operation = tail.then(task);
  tail = operation.then(
    () => {
      writing--;
    },
    () => {
      writing--;
    }
  );
  return operation;
}
if (typeof window !== 'undefined')
  window.addEventListener('beforeunload', (event) => {
    if (writing) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
export const durable = {
  listen(fn: (key: string) => void) {
    const changed = (e: MessageEvent<string>) => fn(e.data);
    channel?.addEventListener('message', changed);
    return () => channel?.removeEventListener('message', changed);
  },
  history(owner: Owner) {
    return typeof indexedDB === 'undefined'
      ? legacy.history(owner)
      : (history.get(stateKey(owner)) ?? []);
  },
  flush() {
    return tail;
  },
  async read(owner: Owner, accept: () => boolean) {
    if (typeof indexedDB === 'undefined') return legacy.load(owner);
    await tail;
    const key = stateKey(owner);
    const db = await open();
    const result = await transact<{ row?: Row; backups: History }>(
      db,
      'readonly',
      (states, backups, done) => {
        const current = states.get(key);
        const saved = backups.get(key);
        saved.onsuccess = () =>
          done({ row: current.result, backups: saved.result ?? [] });
      }
    );
    if (!accept()) return null;
    const row = result.row;
    if (row && row.cache.ownerId !== owner) throw new Error('계정 불일치');
    revisions.set(key, row?.revision ?? null);
    history.set(key, result.backups);
    if (row)
      return { ...row.cache, data: normalizeStudyAppData(row.cache.data) };
    // Keep legacy storage intact until the first successful write.
    const old = legacy.load(owner);
    if (!legacy.isCurrent(owner)) {
      revisions.delete(key);
      throw new Error('이전 기록을 읽지 못했습니다.');
    }
    if (old) history.set(key, legacy.history(owner));
    return old;
  },
  save(cache: LocalStudyCache, snapshot?: StudyAppData) {
    return serialize(async () => {
      const owner = cache.ownerId,
        key = stateKey(owner);
      if (typeof indexedDB === 'undefined') {
        if (snapshot) legacy.snapshot(owner, snapshot);
        legacy.save(cache);
        return;
      }
      const db = await open();
      const revision = crypto.randomUUID();
      const next = snapshot
        ? [
            { date: new Date().toISOString(), data: snapshot },
            ...(history.get(key) ?? []),
          ].slice(0, 3)
        : null;
      await transact<void>(db, 'readwrite', (states, backups, done, fail) => {
        const read = states.get(['revision', key]);
        read.onsuccess = () => {
          const current = read.result ?? null;
          if (
            current !== revisions.get(key) ||
            (!current && !legacy.isCurrent(owner))
          ) {
            fail(
              new Error('다른 탭의 변경을 보호했습니다. 백업 후 다시 여세요.')
            );
            return;
          }
          if (next) backups.put(next, key);
          states.put({ cache, revision }, key);
          states.put(revision, ['revision', key]);
          done();
        };
      });
      revisions.set(key, revision);
      if (next) history.set(key, next);
      channel?.postMessage(key);
    });
  },
  async current(owner: Owner) {
    await tail;
    if (typeof indexedDB === 'undefined') return legacy.isCurrent(owner);
    const key = stateKey(owner);
    return transact<boolean>(
      await open(),
      'readonly',
      (states, _backups, done) => {
        const read = states.get(['revision', key]);
        read.onsuccess = () =>
          done((read.result ?? null) === revisions.get(key));
      }
    );
  },
  remove(owner: Owner) {
    return serialize(async () => {
      const key = stateKey(owner);
      if (typeof indexedDB !== 'undefined')
        await transact<void>(
          await open(),
          'readwrite',
          (states, backups, done) => {
            states.delete(key);
            states.delete(['revision', key]);
            backups.delete(key);
            done();
          }
        );
      legacy.remove(owner);
      history.delete(key);
      revisions.delete(key);
      channel?.postMessage(key);
    });
  },
};
