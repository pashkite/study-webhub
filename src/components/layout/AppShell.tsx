import { Preferences } from '../Preferences';
import { downloadBackup } from '../../lib/backup';
import { BookOpenCheck, Cloud, CloudOff, Coins, Loader2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { useApp } from '../../store/useApp';
import { AuthModal } from '../auth/AuthModal';
import { PasswordModal } from '../auth/PasswordModal';
import { AddSubjectModal } from '../dashboard/Modals';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { MobileTabBar } from './MobileTabBar';
import { Sidebar } from './Sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const {
    localError,
    redo,
    undo,
    canUndo,
    data,
    toasts,
    dismissToast,
    user,
    syncStatus,
  } = useApp();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  // 새 페이지는 맨 위부터 보여줍니다. 뒤로 가기에서는 보던 위치를 유지합니다.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [online, setOnline] = useState(navigator.onLine);
  const [update, setUpdate] = useState(
    () => document.documentElement.dataset.updateReady === 'true'
  );
  useEffect(() => {
    const network = () => setOnline(navigator.onLine);
    const ready = () => setUpdate(true);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    window.addEventListener('update-ready', ready);
    return () => {
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
      window.removeEventListener('update-ready', ready);
    };
  }, []);
  useEffect(() => {
    if (!localError) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [localError]);
  return (
    <div
      key={user?.id ?? 'guest'}
      className="flex min-h-dvh w-full bg-slate-50 text-slate-900"
    >
      <Sidebar
        onOpenAddSubject={() => setAddSubjectOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {localError && (
          <div
            role="alert"
            className="sticky top-16 z-40 bg-rose-100 p-3 text-sm text-rose-900"
          >
            기기에 저장되지 않음 · {localError}{' '}
            <button className="underline" onClick={() => downloadBackup(data)}>
              즉시 백업
            </button>
          </div>
        )}
        {!online && <div role="status">오프라인 · 연결 후 동기화</div>}
        {update && (
          <div role="status">
            새 버전이 있습니다. 저장 후 모든 공부방 탭을 닫고 다시 여세요.
          </div>
        )}
        {/* Mobile Top Bar */}
        <header className="safe-top sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <BookOpenCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900">공부방</span>
          </Link>
          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to="/settings"
                title={user.email ?? '클라우드 동기화됨'}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
              >
                {syncStatus === 'syncing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : syncStatus === 'error' ? (
                  <CloudOff className="h-3.5 w-3.5 text-rose-500" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" />
                )}
                <span>{syncStatus === 'syncing' ? '동기화' : '클라우드'}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                <Cloud className="h-3.5 w-3.5 text-slate-500" />
                로그인
              </button>
            )}
            <Link
              to="/room"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700"
            >
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              {data.economy.coins.toLocaleString()} C
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-7">
          <Preferences />
          {canUndo && (
            <button className="mb-2 text-xs underline" onClick={undo}>
              {redo ? '다시 실행' : '직전 변경 취소'}
            </button>
          )}
          <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
        </main>
      </div>

      <MobileTabBar />

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed right-4 bottom-20 z-50 flex flex-col gap-2 lg:bottom-5">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => dismissToast(toast.id)}
            className={`pointer-events-auto rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-md transition-all ${
              toast.tone === 'reward'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : toast.tone === 'warning'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-slate-200 bg-slate-900 text-white'
            }`}
          >
            {toast.message}
          </button>
        ))}
      </div>

      <AddSubjectModal
        open={addSubjectOpen}
        onClose={() => setAddSubjectOpen(false)}
      />
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <PasswordModal />
      <ConfirmDialog />
    </div>
  );
}
