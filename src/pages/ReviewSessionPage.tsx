import { CardSource } from '../blocks/flashcard/CardSource';
import { useClock, useCardKeys } from '../core/useClock';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTodayKey } from '../core/date';
import { calculateNextIntervalDays, getDueCards } from '../core/srs';
import type { SrsRating } from '../core/types';
import { useApp } from '../store/useApp';
import { getLanguageMeta } from '../subjects/registry';

export function ReviewSessionPage() {
  const { data, reviewFlashcard } = useApp();
  const now = useClock();
  const today = getTodayKey(new Date(now));

  const dueCards = useMemo(
    () => getDueCards(data.flashcards, today, now),
    [data.flashcards, today, now]
  );

  const [flipped, setFlipped] = useState(false);
  const [showReading, setShowReading] = useState(
    data.profile.showReadingByDefault
  );
  const [baseline] = useState(() =>
    data.flashcards.reduce((n, c) => n + c.reviewCount, 0)
  );
  const completedCount = Math.max(
    0,
    data.flashcards.reduce((n, c) => n + c.reviewCount, 0) - baseline
  );

  const currentCard = dueCards[0] ?? null;
  const currentSubject = currentCard
    ? data.subjects.find((s) => s.id === currentCard.subjectId)
    : null;

  const handleRate = (rating: SrsRating) => {
    if (!currentCard) return;
    reviewFlashcard(currentCard.id, rating);
    setFlipped(false);
  };

  useCardKeys(!!currentCard, flipped, () => setFlipped(!flipped), handleRate);
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            aria-label="홈으로"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              오늘의 통합 복습
            </h1>
            <p className="text-xs text-slate-500">
              남은 카드 {dueCards.length}장 · 이번 세션 완료 {completedCount}장
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowReading((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          {showReading ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          {getLanguageMeta(currentSubject).readingLabel}
        </button>
      </div>

      {!currentCard ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            {data.flashcards.length === 0
              ? '아직 등록된 카드가 없습니다.'
              : '오늘의 복습을 모두 완료했습니다!'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {data.flashcards.length === 0
              ? '홈에서 단어를 추가하면 복습을 시작할 수 있습니다.'
              : '모은 코인으로 내 방을 꾸미거나 새 카드를 추가해 보세요.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-2">
            <Link
              to="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              홈으로 돌아가기
            </Link>
            <Link
              to="/room"
              className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900"
            >
              내 방 열기
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            className="relative flex min-h-[270px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs transition-colors hover:border-slate-300"
          >
            {currentSubject && (
              <span
                className="absolute top-4 left-4 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                style={{ backgroundColor: currentSubject.color }}
              >
                {currentSubject.name}
              </span>
            )}
            <span className="absolute top-4 right-4 text-xs tabular-nums text-slate-400">
              {flipped ? '뒷면' : '앞면'}
            </span>

            {!flipped ? (
              <div className="space-y-2.5">
                <p className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  {currentCard.front}
                </p>
                {showReading && currentCard.reading && (
                  <p className="text-sm font-medium text-slate-500">
                    {currentCard.reading}
                  </p>
                )}
                <p className="pt-4 text-xs text-slate-400">
                  카드를 클릭해 정답 확인
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-400">
                  {currentCard.front}
                  {showReading && currentCard.reading
                    ? ` · ${currentCard.reading}`
                    : ''}
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {currentCard.back}
                </p>
                {currentCard.example && (
                  <p className="mx-auto max-w-md rounded-xl bg-slate-50 px-4 py-2.5 text-xs leading-relaxed text-slate-600">
                    {currentCard.example}
                  </p>
                )}
              </div>
            )}
          </button>

          {flipped && <CardSource value={currentCard.attribution} />}
          {flipped ? (
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleRate('unknown')}
                className="flex flex-col items-center rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-3 text-rose-700 hover:bg-rose-100"
              >
                <span className="text-sm font-semibold">모름</span>
                <span className="mt-0.5 text-[11px]">10분 후</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('fuzzy')}
                className="flex flex-col items-center rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-3 text-amber-800 hover:bg-amber-100"
              >
                <span className="text-sm font-semibold">애매함</span>
                <span className="mt-0.5 text-[11px]">
                  {calculateNextIntervalDays(currentCard.intervalDays, 'fuzzy')}
                  일 후
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('know')}
                className="flex flex-col items-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-3 text-emerald-800 hover:bg-emerald-100"
              >
                <span className="text-sm font-semibold">알겠음</span>
                <span className="mt-0.5 text-[11px]">
                  {calculateNextIntervalDays(currentCard.intervalDays, 'know')}
                  일 후
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFlipped(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-medium text-white hover:bg-slate-900"
            >
              <RotateCcw className="h-4 w-4" />
              정답 보기
            </button>
          )}
        </div>
      )}
    </div>
  );
}
