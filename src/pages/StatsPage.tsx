import { Insights } from '../components/Insights';
import { useClock } from '../core/useClock';
import { BookOpen, Coins, FileText, Flame } from 'lucide-react';
import { StudyHeatmapCard } from '../components/dashboard/StudyHeatmapCard';
import { getTodayKey } from '../core/date';
import { calculateStudyStreak } from '../core/economy';
import { getDueCards } from '../core/srs';
import { useApp } from '../store/useApp';

export function StatsPage() {
  const { data } = useApp();
  const now = useClock();
  const today = getTodayKey(new Date(now));
  const streak = calculateStudyStreak(data.economy.dailyActivity, today);
  const dueCount = getDueCards(data.flashcards, today).length;
  const totalReviews = data.flashcards.reduce(
    (sum, c) => sum + c.reviewCount,
    0
  );

  const cards = [
    {
      label: '연속 학습일',
      value: `${streak}일`,
      sub: '오늘도 잔디를 채워보세요',
      icon: Flame,
    },
    {
      label: '전체 플래시카드',
      value: `${data.flashcards.length}장`,
      sub: `오늘 복습 예정 ${dueCount}장 · 누적 ${totalReviews}회`,
      icon: BookOpen,
    },
    {
      label: '작성한 노트',
      value: `${data.notes.length}개`,
      sub: `${data.subjects.length}개 과목 활성화`,
      icon: FileText,
    },
    {
      label: '보유 코인',
      value: `${data.economy.coins.toLocaleString()} C`,
      sub: '당일 중복 보상 방지 적용',
      icon: Coins,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          학습 통계
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          과목별 복습 현황과 최근 학습 기록을 확인하세요.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <Insights full />
      <StudyHeatmapCard days={140} />
    </div>
  );
}
