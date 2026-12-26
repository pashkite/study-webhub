import { useClock } from '../../core/useClock';
import { Sprout } from 'lucide-react';
import { getRecentDateKeys, getTodayKey } from '../../core/date';
import { calculateStudyStreak } from '../../core/economy';
import { useApp } from '../../store/useApp';

function getCellColor(count: number): string {
  if (count <= 0) return 'bg-slate-100';
  if (count <= 2) return 'bg-emerald-200';
  if (count <= 4) return 'bg-emerald-400';
  if (count <= 6) return 'bg-emerald-500';
  return 'bg-emerald-600';
}

export function StudyHeatmapCard({ days = 70 }: { days?: number }) {
  const { data } = useApp();
  const today = getTodayKey(new Date(useClock()));
  const keys = getRecentDateKeys(days);
  const streak = calculateStudyStreak(data.economy.dailyActivity, today);

  // Organize into columns of 7 days (like GitHub contribution graph)
  const columns: string[][] = [];
  for (let i = 0; i < keys.length; i += 7) {
    columns.push(keys.slice(i, i + 7));
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-bold text-slate-900">학습 잔디</h2>

      <div className="mt-3 flex justify-between gap-1 overflow-x-auto pb-1">
        {columns.map((col, colIdx) => (
          <div key={colIdx} className="flex flex-col gap-1">
            {col.map((dateKey) => {
              const count = data.economy.dailyActivity[dateKey] ?? 0;
              return (
                <div
                  key={dateKey}
                  title={`${dateKey}: ${count}회 학습`}
                  className={`h-2.5 w-2.5 rounded-[3px] transition-colors ${getCellColor(
                    count
                  )}`}
                />
              );
            })}
          </div>
        ))}
      </div>

      <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Sprout className="h-3.5 w-3.5 text-emerald-500" />
        <span>
          <strong className="font-semibold text-slate-700 tabular-nums">
            {streak}일
          </strong>{' '}
          연속 학습 중
        </span>
      </p>
    </section>
  );
}
