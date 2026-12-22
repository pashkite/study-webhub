import { BookOpenCheck, Coins } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../store/AppContext';
import { AddSubjectModal } from '../dashboard/Modals';
import { MobileTabBar } from './MobileTabBar';
import { Sidebar } from './Sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const { data, toasts, dismissToast } = useApp();
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);

  return (
    <div className="flex min-h-dvh w-full bg-slate-50 text-slate-900">
      <Sidebar onOpenAddSubject={() => setAddSubjectOpen(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="safe-top sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <BookOpenCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900">공부방</span>
          </Link>
          <Link
            to="/room"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700"
          >
            <Coins className="h-3.5 w-3.5 text-amber-500" />
            {data.economy.coins.toLocaleString()} C
          </Link>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-7">
          {children}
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
    </div>
  );
}
