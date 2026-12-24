import { BarChart3, BookOpen, Home, House, Settings } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../../store/useApp';
import { getBlockRoute } from '../../subjects/registry';

export function MobileTabBar() {
  const { data } = useApp();
  const location = useLocation();

  const firstSubject = data.subjects[0];
  const studyHref = firstSubject?.blocks[0]
    ? getBlockRoute(firstSubject.id, firstSubject.blocks[0].id)
    : '/';

  const tabs = [
    { label: '홈', to: '/', icon: Home, match: (p: string) => p === '/' },
    {
      label: '학습',
      to: studyHref,
      icon: BookOpen,
      match: (p: string) => p.startsWith('/study') || p.startsWith('/review'),
    },
    {
      label: '내 방',
      to: '/room',
      icon: House,
      match: (p: string) => p === '/room',
    },
    {
      label: '통계',
      to: '/stats',
      icon: BarChart3,
      match: (p: string) => p === '/stats',
    },
    {
      label: '설정',
      to: '/settings',
      icon: Settings,
      match: (p: string) => p === '/settings',
    },
  ];

  return (
    <nav
      aria-label="하단 탐색"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden"
    >
      <div className="grid grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(location.pathname);
          return (
            <Link
              key={tab.label}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-slate-900'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'stroke-[2.25]' : ''}`} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
