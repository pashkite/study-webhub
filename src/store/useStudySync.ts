import {createSeedData} from '../lib/seed'
import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudyAppData } from '../core/types';
import {
  CloudConflictError,
  cloudRepository,
  studyRepository,
  stateKey,
  type LocalStudyCache,
} from '../lib/repository';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

/**
 * pending: 아직 클라우드 상태를 확인하지 못함(업로드 금지)
 * ready: 클라우드와 맞춰졌으므로 자동 저장 가능
 * conflict: 양쪽이 모두 바뀌어 사용자의 선택을 기다림(업로드 금지)
 */
type SyncPhase = 'pending' | 'ready' | 'conflict';

const AUTOSAVE_DELAY_MS = 800;
const CONFLICT_MESSAGE =
  "이 기기와 클라우드의 학습 데이터가 서로 다릅니다. 설정에서 '지금 클라우드에 저장' 또는 '클라우드에서 불러오기'를 선택해 주세요.";

/** 키 순서와 undefined 필드를 무시하고 비교합니다(Postgres jsonb는 키 순서를 바꿈). */
function isSameData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].every(
    (key) => isSameData(left[key], right[key])
  );
}

export function useStudySync(
  pushToast: (message: string, tone?: 'neutral' | 'warning') => void,
  requestConfirm: (options: {
    title: string;
    message: string;
    confirmLabel: string;
  }) => Promise<boolean>
) {
  const [cache, setCache] = useState<LocalStudyCache>(() =>
    studyRepository.loadActive()
  );
  const [user, setUser] = useState<User | null>(null);
  const userId=user?.id??null
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // 비동기 작업이 항상 최신 값을 보도록 ref를 기준으로 삼고 state는 렌더링에 씁니다.
  const cacheRef = useRef(cache);
  const userIdRef = useRef<string | null>(null);
  const phaseRef = useRef<SyncPhase>('pending');
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const [localError,setLocalError]=useState('')
  const unsaved=useRef(new Map<string|null,LocalStudyCache>())
  const failed=useRef(false)
  const [redo,setRedo]=useState(false)
  const [canUndo,allowUndo]=useState(false)
  const previous=useRef<StudyAppData|null>(null)
  const conflictVersion=useRef<string|null>(null)
 const generation=useRef(0)
 const retry=useRef(0)
  const commit = useCallback((next: LocalStudyCache) => {
    try{studyRepository.save(next);unsaved.current.delete(next.ownerId);failed.current=false;setLocalError('')}
    catch(e){
      failed.current=true
      setLocalError(e instanceof DOMException ? e.name==='QuotaExceededError'?'저장 공간 부족':'저장소 접근 제한':String(e))
    }
    cacheRef.current = next;
    setCache(next);
  }, []);

  const setData = useCallback(
    (update: StudyAppData | ((prev: StudyAppData) => StudyAppData)) => {
      const prev = cacheRef.current;
      if(prev.ownerId!==cache.ownerId)return
      const data = typeof update === 'function' ? update(prev.data) : update;
      if(data!==prev.data){
 setRedo(false);allowUndo(true);previous.current=prev.data
 commit({...prev,data:{...data,modified:new Date().toISOString()},dirty:true})
 }
    },
    [commit,cache.ownerId]
  );

  const undo=useCallback(()=>{
 if(previous.current){const old=previous.current;setData(old);setRedo(!redo)}
 },[setData,redo])
 const restoreData=useCallback((data:StudyAppData)=>{
 const before=cacheRef.current
 if(before.data!==cache.data)throw new Error()
 studyRepository.snapshot(before.ownerId,before.data)
 const next={...before,data:{...data,modified:new Date().toISOString()},dirty:true}
 studyRepository.save(next)
 unsaved.current.delete(next.ownerId)
 allowUndo(false);previous.current=null;cacheRef.current=next;setCache(next);failed.current=false;setLocalError('')
 pushToast('백업을 불러왔습니다.')
 },[cache.data,pushToast])
  const reportError = useCallback(
    (message: string) => {
      setSyncStatus('error');
      setSyncError(message);
      pushToast(message, 'warning');
    },
    [pushToast]
  );

  /** 클라우드 요청을 한 번에 하나씩 실행하고, 끝나기 전에 계정이 바뀌면 결과를 버립니다. */
  const enqueue = useCallback(
    (userId: string, task: () => Promise<void>): Promise<void> => {
      const session=generation.current
      const run = async () => {
        if (userIdRef.current !== userId||generation.current!==session) return;
        setSyncStatus('syncing');
        if(phaseRef.current!=='conflict')setSyncError(null);
        try {
          await task();
        } catch (err) {
          if (userIdRef.current !== userId||generation.current!==session) return;
          reportError(
            err instanceof Error ? err.message : '클라우드 동기화에 실패했습니다.'
          );
        }
      };
      queueRef.current = queueRef.current.then(run);
      return queueRef.current;
    },
    [reportError]
  );

  const markSynced = useCallback((version: string) => {
    phaseRef.current = 'ready';
    setLastSyncedAt(version);
    setSyncError(null)
    setSyncStatus('synced');
  }, []);

  /** 클라우드 데이터를 이 기기의 기준으로 받아들입니다. */
  const adoptRemote = useCallback(
    (userId: string, data: StudyAppData, version: string) => {
      allowUndo(false);previous.current=null;
      commit({ ownerId: userId, data, dirty: false, baseVersion: version });

      markSynced(version);
    },
    [commit, markSynced]
  );

  /** 현재 데이터를 baseVersion 위에 저장합니다. */
  const pushLocal = useCallback(
    async (userId: string, baseVersion: string | null) => {
      const session=generation.current;const sent = cacheRef.current;
      if(sent.ownerId!==userId||failed.current||!studyRepository.isCurrent(userId))throw new Error('기기 저장 상태를 확인해 주세요.')
      const saved = await cloudRepository.saveCloudState(
        userId,
        sent.data,
        baseVersion
      );
      if (userIdRef.current !== userId||generation.current!==session) return;

      const current = cacheRef.current;
      commit({
        ownerId: userId,
        data: current.data,
        dirty: current.data !== sent.data,
        baseVersion: saved.updatedAt,
      });

      markSynced(saved.updatedAt);
    },
    [commit, markSynced]
  );

  /** 클라우드 상태를 먼저 확인한 뒤, 잃는 데이터가 없는 방향으로만 맞춥니다. */
  const reconcile = useCallback(
    async (userId: string, canPush = true) => {
      const session=generation.current;phaseRef.current = 'pending';
      const remote = await cloudRepository.fetchCloudState(userId);
      if (userIdRef.current !== userId||generation.current!==session) return;

      const local = cacheRef.current;
      if (remote && (!local.dirty || isSameData(local.data, remote.data))) {
        adoptRemote(userId, remote.data, remote.updatedAt);
      } else if (
        !remote ||
        (local.ownerId === userId && local.baseVersion === remote.updatedAt)
      ) {
        if (!canPush) {
          throw new Error('클라우드에 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        }
        await pushLocal(userId, remote ? remote.updatedAt : null);
      } else {
        conflictVersion.current=remote.updatedAt;phaseRef.current = 'conflict';
        const describe=(d:StudyAppData)=>'카드 '+d.flashcards.length+' · 노트 '+d.notes.length+' · 문제 '+d.quizQuestions.length
        reportError(CONFLICT_MESSAGE+' 기기 '+(local.data.modified??'시각 미상')+' '+describe(local.data)+' / 서버 '+remote.updatedAt+' '+describe(remote.data));
      }
    },
    [adoptRemote, pushLocal, reportError]
  );

  const sync = useCallback(
    (userId: string) =>
      enqueue(userId, async () => {
 const session=generation.current
        if (phaseRef.current === 'conflict') {
          setSyncStatus('error');

          return;
        }
        if (phaseRef.current === 'pending') {
          await reconcile(userId);
          return;
        }
        if (!cacheRef.current.dirty) {
          setSyncStatus('synced');
          return;
        }
        try {
          await pushLocal(userId, cacheRef.current.baseVersion);
        } catch (err) {
          if (!(err instanceof CloudConflictError)) throw err;
          if (userIdRef.current !== userId||generation.current!==session) return;
          await reconcile(userId, false);
        }
      }),
    [enqueue, pushLocal, reconcile]
  );

  // Listen to Supabase Auth session lifecycle (INITIAL_SESSION fires on subscribe)
  useEffect(() => {
    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const nextUser = session?.user ?? null;
        const nextUserId = nextUser?.id ?? null;
        const changed = userIdRef.current !== nextUserId;
        userIdRef.current = nextUserId;
        setUser(nextUser);
        setAuthLoading(false);

        if(!changed)return
        generation.current++
        if(failed.current)unsaved.current.set(cacheRef.current.ownerId,cacheRef.current)
        allowUndo(false);previous.current=null
        phaseRef.current='pending';retry.current=0;setLastSyncedAt(null);setSyncError(null)
        failed.current=false;setLocalError('')
        const pending=unsaved.current.get(nextUserId)
        if(pending){
          cacheRef.current=pending;setCache(pending);failed.current=true
          setLocalError('이전 세션의 미저장 기록입니다. 백업해 주세요.')
          return
        }
        const next=nextUserId?studyRepository.load(nextUserId)??{ownerId:nextUserId,data:createSeedData(),dirty:false,baseVersion:null}:studyRepository.loadGuest()
        cacheRef.current=next;setCache(next)
        if(!nextUserId){setSyncStatus('local');return}
        void sync(nextUserId);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
      userIdRef.current = null;
    };
  }, [sync]);

  useEffect(()=>{
    
    if(syncStatus==='synced')retry.current=0
    if(!userId||syncStatus!=='error'||phaseRef.current==='conflict'||localError)return
    const timer=setTimeout(()=>void sync(userId),Math.min(60000,1000*2**retry.current++))
    return ()=>clearTimeout(timer)
  },[syncStatus,userId,sync,localError])
  // Debounced cloud autosave
  useEffect(() => {
    if (!userId || !cache.dirty) return;
    const timer = window.setTimeout(() => void sync(userId), AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [cache, userId, sync]);

  useEffect(() => {
    const handleOnline = () => {
      if(phaseRef.current==='ready'&&!cacheRef.current.dirty)phaseRef.current='pending'
      if (userIdRef.current) void sync(userIdRef.current);
    };
    // 다른 탭이 저장을 마치면 이 탭도 최신 데이터를 이어받습니다.
    const handleStorage = (event: StorageEvent) => {
      const { ownerId, dirty } = cacheRef.current;
      if (failed.current||event.key!==stateKey(ownerId)) return
      if(ownerId&&dirty){
        if(!studyRepository.isCurrent(ownerId)){
          failed.current=true
          setLocalError('다른 탭의 변경을 감지했습니다. 백업 후 다시 여세요.')
        }
        return
      }
      const stored = studyRepository.load(ownerId);
      if (!stored)return;
      allowUndo(false);previous.current=null
      cacheRef.current = stored;
      setCache(stored);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('storage', handleStorage);
    };
  }, [sync]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const session=generation.current
    if(failed.current&&!confirm("미저장 기록은 이 탭을 닫으면 사라집니다. 백업을 완료하고 로그아웃할까요?")){pushToast('저장되지 않은 기록을 먼저 백업하세요.','warning');return}
    const wasUnsaved=failed.current
    if (!wasUnsaved&&userIdRef.current && cacheRef.current.dirty) {
      await sync(userIdRef.current);
    }
    const { ownerId, dirty } = cacheRef.current;
    if(session!==generation.current||ownerId!==userIdRef.current||(!wasUnsaved&&failed.current))return
    // 기본값(global)은 다른 기기의 세션까지 끝내므로 이 기기만 로그아웃합니다.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      pushToast('로그아웃하지 못했습니다. 네트워크를 확인해 주세요.', 'warning');
    } else if(wasUnsaved){
 pushToast('로그아웃되었습니다. 미저장 기록은 이 탭에서만 유지됩니다.','warning')
    } else if (ownerId && dirty) {
      pushToast(
        '로그아웃되었습니다. 저장하지 못한 변경은 이 기기에 보관했다가 다시 로그인하면 동기화합니다.',
        'warning'
      );
    } else {
      pushToast('로그아웃되었습니다. 로컬 모드로 전환합니다.');
    }
  }, [pushToast, sync]);

  const deleteAccount = useCallback(async (): Promise<{ error?: string }> => {
    if (!supabase || !userIdRef.current) {
      return { error: '로그인이 필요합니다.' };
    }
    // 진행 중인 저장이 끝난 뒤에 삭제합니다.
    const deleting=userIdRef.current
    await queueRef.current;
    if(deleting!==userIdRef.current)return {error:'계정이 변경되었습니다.'}
    const { error } = await supabase.rpc('delete_own_account');
    if (error) {
      return {
        error: '계정을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      };
    }

    // 미저장 변경이 없는 상태로 두면 로그아웃할 때 이 기기의 기록도 지워집니다.
    unsaved.current.delete(deleting);studyRepository.remove(deleting)
    if(deleting!==userIdRef.current)return {}
    await supabase.auth.signOut({ scope: 'local' });
    pushToast('계정과 학습 기록을 삭제했습니다.');
    return {};
  }, [pushToast]);

  const syncNow = useCallback(async () => {
    const id = userIdRef.current;
    if (!id) return;

    const session=generation.current
    if (phaseRef.current !== 'conflict') {
      await sync(id);
    } else {
      const confirmed = await requestConfirm({
        title: '클라우드 데이터를 덮어쓸까요?',
        message:
          '클라우드에 있는 기록이 이 기기의 기록으로 바뀌며 되돌릴 수 없습니다.',
        confirmLabel: '덮어쓰기',
      });
      if (!confirmed||session!==generation.current) return;
      await enqueue(id, async () => {
        const remote = await cloudRepository.fetchCloudState(id);
        if (userIdRef.current !== id) return;
        if(session!==generation.current)return
        if(remote?.updatedAt!==conflictVersion.current){await reconcile(id,false);return}
        await pushLocal(id, remote.updatedAt);
      });
    }
    if (generation.current===session&&!failed.current&&phaseRef.current === 'ready' && !cacheRef.current.dirty) {
      pushToast('클라우드와 동기화했습니다.');
    }
  }, [enqueue, pushLocal, pushToast, requestConfirm, sync,reconcile]);

  const pullFromCloud = useCallback(async () => {
    const id = userIdRef.current;
    if (!id) return;
    const before=cacheRef.current
    if (
      !(await requestConfirm({
        title: '클라우드 데이터를 불러올까요?',
        message:
          '이 기기에서 아직 저장되지 않은 변경은 사라지며 되돌릴 수 없습니다.',
        confirmLabel: '불러오기',
      }))
    ) {
      return;
    }
    await enqueue(id, async () => {
      const remote = await cloudRepository.fetchCloudState(id);
      if (userIdRef.current !== id) return;
      if(before!==cacheRef.current)throw new Error('기기 기록이 바뀌어 불러오기를 중단했습니다.')
      if (!remote) throw new Error('클라우드에 저장된 데이터가 없습니다.');
      if(before.dirty||failed.current)studyRepository.snapshot(id,before.data)
      adoptRemote(id, remote.data, remote.updatedAt);
      if(!failed.current)pushToast('클라우드 학습 데이터를 불러왔습니다.');
    });
  }, [adoptRemote, enqueue, pushToast, requestConfirm]);

  return {
    localError,redo,undo,canUndo,restoreData,
    data: cache.data,
    setData,
    user,
    authLoading,
    syncStatus:localError?'error' as const:user&&cache.dirty&&syncStatus==='synced'?'syncing' as const:syncStatus,
    lastSyncedAt,
    syncError:localError||syncError,
    signOut,
    deleteAccount,
    syncNow,
    pullFromCloud,
  };
}
