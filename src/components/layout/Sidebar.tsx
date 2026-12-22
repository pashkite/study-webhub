import {
  BarChart3,
  BookOpenCheck,
  Home,
  House,
  Plus,
  Settings,
  User,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getHouseTier } from '../../room/houseTiers';
import { useApp } from '../../store/AppContext';
import { getBlockRoute } from '../../subjects/registry';

interface SidebarProps {
  onOpenAddSubject: () => void;
}

export function Sidebar({ onOpenAddSubject }: SidebarProps) {
  const { data } = useApp();
  const location = useLocation();
  const tier = getHouseTier(data.room.tierId);

  const isHome = location.pathname === '/';
  const isRoom = location.pathname === '/room';
  const isStats = location.pathname === '/stats';
  const isSettings = location.pathname === '/settings';

  return (
    <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
      {/* Brand Header */}
      <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
          <BookOpenCheck className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-bold leading-tight text-slate-900">공부방</p>
          <p className="text-[11px] text-slate-400">모듈형 학습 플랫폼</p>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          <Link
            to="/"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              isHome
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Home className="h-4 w-4 text-slate-500" />
            홈
          </Link>

          {/* Dynamic Subjects from Registry/State */}
          {data.subjects.map((subject) => {
            const firstBlock = subject.blocks[0];
            const to = firstBlock
              ? getBlockRoute(subject.id, firstBlock.id)
              : `/study/${subject.id}`;
            const active = location.pathname.startsWith(`/study/${subject.id}`);

            return (
              <Link
                key={subject.id}
                to={to}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: subject.color }}
                />
                <span className="truncate">{subject.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={onOpenAddSubject}
            className="mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-slate-200 px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
            과목 추가
          </button>
        </div>

        <hr className="border-slate-100" />

        {/* Secondary Navigation */}
        <div className="space-y-1">
          <Link
            to="/room"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              isRoom
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <House className="h-4 w-4 text-slate-500" />
            <span className="truncate">
              내 방 · {tier.levelLabel} {tier.name}
            </span>
          </Link>

          <Link
            to="/stats"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              isStats
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-4 w-4 text-slate-500" />
            학습 통계
          </Link>

          <Link
            to="/settings"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              isSettings
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Settings className="h-4 w-4 text-slate-500" />
            설정
          </Link>
        </div>
      </nav>

      {/* Bottom Profile Card */}
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200">
            <User className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-800">
              {data.profile.name} ({tier.levelLabel})
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
