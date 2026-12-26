import { useClock } from '../../core/useClock';
import { Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTodayKey } from '../../core/date';
import { countDueBySubject, getDueCards } from '../../core/srs';
import { useApp } from '../../store/useApp';

export function TodayReviewCard() {
  const { data } = useApp();
  const now = useClock();
  const today = getTodayKey(new Date(now));
  const dueCards = getDueCards(data.flashcards, today);
  const dueBySubject = countDueBySubject(data.flashcards, today);

  const subjectsWithFlashcards = data.subjects.filter((s) =>
    s.blocks.some((b) => b.type === 'flashcard')
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">오늘의 복습</h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          망각곡선 기준 복습이 필요한 카드: 총{' '}
          <strong className="font-semibold text-slate-700 tabular-nums">
            {dueCards.length}장
          </strong>
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {subjectsWithFlashcards.map((subject, idx) => {
            const count = dueBySubject[subject.id] ?? 0;
            return (
              <div key={subject.id} className="flex items-center gap-5">
                {idx > 0 && (
                  <div className="hidden h-9 w-px bg-slate-200 sm:block" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: subject.color }}
                    >
                      {subject.name}
                    </span>
                    <span className="text-lg font-bold tabular-nums text-slate-900">
                      {count}장
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">복습 예정</p>
                </div>
              </div>
            );
          })}
        </div>

        <Link
          to="/review"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-900"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          복습 시작
        </Link>
      </div>
    </section>
  );
}
