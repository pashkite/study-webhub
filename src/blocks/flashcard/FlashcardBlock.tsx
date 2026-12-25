import { CardSource } from './CardSource';
import { useClock, useCardKeys } from '../../core/useClock';
import {
  BookPlus,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getTodayKey } from '../../core/date';
import { calculateNextIntervalDays, isCardDue } from '../../core/srs';
import type { FlashcardItem, SrsRating } from '../../core/types';
import { useApp } from '../../store/useApp';
import { getLanguageMeta } from '../../subjects/registry';
import { AddCardModal } from './AddCardModal';
import { BulkAddModal } from './BulkAddModal';

export interface FlashcardBlockProps {
  subjectId: string;
  blockId: string;
}

export function FlashcardBlock({ subjectId, blockId }: FlashcardBlockProps) {
  const { data, setData, reviewFlashcard, deleteFlashcard, requestConfirm } =
    useApp();
  const now = useClock();
  const today = getTodayKey(new Date(now));

  const subject = data.subjects.find((s) => s.id === subjectId);
  const readingToggleLabel = getLanguageMeta(subject).readingLabel;

  const blockCards = useMemo(
    () =>
      data.flashcards.filter(
        (c) => c.subjectId === subjectId && c.blockId === blockId
      ),
    [data.flashcards, subjectId, blockId]
  );

  const dueCards = useMemo(
    () => blockCards.filter((c) => isCardDue(c, today, now)),
    [blockCards, today, now]
  );

  const [limit, show] = useState(100);
  const [mode, setMode] = useState<'review' | 'list'>('review');
  const [showReading, setShowReading] = useState(
    data.profile.showReadingByDefault
  );
  const [flipped, setFlipped] = useState(false);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const activeQueue = dueCards.length > 0 ? dueCards : blockCards;
  const currentCard =
    activeQueue.length > 0
      ? activeQueue[practiceIndex % activeQueue.length]
      : null;

  const handleRate = (rating: SrsRating) => {
    if (!currentCard) return;
    reviewFlashcard(currentCard.id, rating);
    setFlipped(false);
    // When reviewing due cards, the rated card leaves dueCards so index 0 becomes the next card.
    if (dueCards.length === 0) {
      setPracticeIndex((prev) => prev + 1);
    }
  };

  const handleDelete = async (card: FlashcardItem) => {
    const confirmed = await requestConfirm({
      title: '카드를 삭제할까요?',
      message: `'${card.front}' 카드와 복습 기록이 삭제되며 되돌릴 수 없습니다.`,
      confirmLabel: '삭제',
    });
    if (confirmed) deleteFlashcard(card.id);
  };

  useCardKeys(
    !!currentCard && mode === 'review',
    flipped,
    () => setFlipped(!flipped),
    handleRate
  );
  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('review');
              setFlipped(false);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'review'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            학습 모드 (
            {dueCards.length > 0 ? `복습 ${dueCards.length}` : '자유 복습'})
          </button>
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            전체 카드 ({blockCards.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowReading((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              showReading
                ? 'border-slate-300 bg-slate-100 text-slate-800'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            {showReading ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            {readingToggleLabel} {showReading ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <BookPlus className="h-3.5 w-3.5" />
            여러 장 추가
          </button>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
            카드 추가
          </button>
        </div>
      </div>

      {/* Review Mode */}
      {mode === 'review' && (
        <div className="mx-auto max-w-xl">
          {!currentCard ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-700">
                아직 등록된 카드가 없습니다.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                준비된 단어 자료를 담거나 직접 카드를 만들어 보세요.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-900"
                >
                  <BookPlus className="h-3.5 w-3.5" />
                  단어 자료 담기
                </button>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  직접 만들기
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {dueCards.length === 0 && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    오늘 예정된 복습을 모두 마쳤습니다! 자유 복습 모드로
                    전환되었습니다.
                  </span>
                  <span className="tabular-nums text-emerald-700">
                    {(practiceIndex % activeQueue.length) + 1} /{' '}
                    {activeQueue.length}
                  </span>
                </div>
              )}

              {/* Flip Card */}
              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                className="group relative flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs transition-all hover:border-slate-300"
              >
                <span className="absolute top-4 left-4 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                  {flipped ? '뒷면 · 뜻' : '앞면 · 문제'}
                </span>
                <span className="absolute top-4 right-4 text-[11px] tabular-nums text-slate-400">
                  {dueCards.length > 0
                    ? `남은 복습 ${dueCards.length}장`
                    : `누적 ${currentCard.reviewCount}회`}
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
                      카드를 클릭해 뜻 확인하기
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
              {/* SRS Evaluation Buttons */}
              {flipped ? (
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRate('unknown')}
                    className="flex flex-col items-center rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-3 text-rose-700 transition-colors hover:bg-rose-100/80"
                  >
                    <span className="text-sm font-semibold">모름</span>
                    <span className="mt-0.5 text-[11px] text-rose-600">
                      10분 후
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('fuzzy')}
                    className="flex flex-col items-center rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-3 text-amber-800 transition-colors hover:bg-amber-100/80"
                  >
                    <span className="text-sm font-semibold">애매함</span>
                    <span className="mt-0.5 text-[11px] text-amber-700">
                      {calculateNextIntervalDays(
                        currentCard.intervalDays,
                        'fuzzy'
                      )}
                      일 후
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('know')}
                    className="flex flex-col items-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-3 text-emerald-800 transition-colors hover:bg-emerald-100/80"
                  >
                    <span className="text-sm font-semibold">알겠음</span>
                    <span className="mt-0.5 text-[11px] text-emerald-700">
                      {calculateNextIntervalDays(
                        currentCard.intervalDays,
                        'know'
                      )}
                      일 후
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-900"
                >
                  <RotateCcw className="h-4 w-4" />
                  정답 보기
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* List Mode */}
      {mode === 'list' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {blockCards.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              등록된 카드가 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {blockCards.slice(0, limit).map((card) => {
                const due = isCardDue(card, today);
                return (
                  <li
                    key={card.id}
                    className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-50/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {card.front}
                        </span>
                        {showReading && card.reading && (
                          <span className="text-xs text-slate-500">
                            {card.reading}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {card.back}
                      </p>
                      <CardSource value={card.attribution} />
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          due
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {due ? '오늘 복습' : `${card.nextReviewDate}`}
                      </span>
                      <button
                        className="text-xs"
                        onClick={() => {
                          const front = prompt('앞면', card.front)?.trim();
                          if (!front) return;
                          const back = prompt('뒷면', card.back)?.trim();
                          if (back)
                            setData((d) => ({
                              ...d,
                              flashcards: d.flashcards.map((c) =>
                                c.id === card.id ? { ...c, front, back } : c
                              ),
                            }));
                        }}
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(card)}
                        aria-label={`${card.front} 삭제`}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
              {blockCards.length > limit && (
                <li>
                  <button onClick={() => show(limit + 100)}>
                    100장 더 보기
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      <BulkAddModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        subjectId={subjectId}
        blockId={blockId}
      />
      <AddCardModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        defaultSubjectId={subjectId}
        defaultBlockId={blockId}
      />
    </div>
  );
}
