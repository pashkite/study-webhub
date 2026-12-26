import { VerifiedSearch } from './VerifiedSearch';
import { Check, Loader2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { DECKS, getDecksFor, loadDeck, type DeckInfo } from '../../decks';
import {
  getCardKey,
  parsePastedCards,
  removeDuplicates,
  type CardDraft,
} from '../../decks/parseCards';
import { useApp } from '../../store/useApp';

const DAILY_OPTIONS = [5, 10, 20, 30];
const PREVIEW_COUNT = 4;

interface BulkAddModalProps {
  open: boolean;
  onClose: () => void;
  subjectId: string;
  blockId: string;
}

export function BulkAddModal({
  open,
  onClose,
  subjectId,
  blockId,
}: BulkAddModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="여러 장 추가"
      description="자료를 선택하거나 단어를 검색하고 목록을 붙여 넣을 수 있습니다."
      maxWidthClass="max-w-lg"
    >
      {/* ModalDialog는 열려 있을 때만 내용을 그리므로 열 때마다 처음부터 시작합니다. */}
      <BulkAddForm onClose={onClose} subjectId={subjectId} blockId={blockId} />
    </ModalDialog>
  );
}

function BulkAddForm({
  onClose,
  subjectId,
  blockId,
}: Omit<BulkAddModalProps, 'open'>) {
  const { data, addFlashcards } = useApp();
  const [mode, setMode] = useState<'deck' | 'paste' | 'search'>(
    DECKS.length ? 'deck' : 'paste',
  );
  const [selectedDeck, setSelectedDeck] = useState<DeckInfo | null>(null);
  const latestDeckIdRef = useRef<string | null>(null);
  const [deckCards, setDeckCards] = useState<CardDraft[] | null>(null);
  const [deckError, setDeckError] = useState(false);
  const [selectedWord, setSelectedWord] = useState<CardDraft | null>(null);
  const [pasted, setPasted] = useState('');
  const [perDay, setPerDay] = useState(10);

  const language = data.subjects.find((s) => s.id === subjectId)?.languageHint;
  const existingFronts = useMemo(
    () =>
      data.flashcards
        .filter((c) => c.subjectId === subjectId && c.blockId === blockId)
        .map((c) => c.front),
    [data.flashcards, subjectId, blockId],
  );

  const paste = useMemo(() => parsePastedCards(pasted), [pasted]);
  const source = useMemo(
    () =>
      mode === 'deck'
        ? (deckCards ?? [])
        : mode === 'paste'
          ? paste.cards
          : selectedWord
            ? [selectedWord]
            : [],
    [mode, deckCards, paste, selectedWord],
  );
  const newCards = useMemo(
    () => removeDuplicates(source, existingFronts),
    [source, existingFronts],
  );
  const duplicateCount = source.length - newCards.length;

  const handleSelectDeck = async (deck: DeckInfo) => {
    latestDeckIdRef.current = deck.id;
    setSelectedDeck(deck);
    setDeckCards(null);
    setDeckError(false);
    try {
      const cards = await loadDeck(deck);
      // 불러오는 사이 다른 자료를 골랐다면 무시합니다.
      if (latestDeckIdRef.current === deck.id) setDeckCards(cards);
    } catch {
      if (latestDeckIdRef.current === deck.id) setDeckError(true);
    }
  };

  const handleAdd = () => {
    if (newCards.length === 0) return;
    addFlashcards({ subjectId, blockId, cards: newCards, perDay });
    onClose();
  };

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
      active
        ? 'bg-white text-slate-900 shadow-xs'
        : 'text-slate-500 hover:text-slate-800'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {DECKS.length > 0 && (
          <button
            type="button"
            onClick={() => setMode('deck')}
            className={tabClass(mode === 'deck')}
          >
            준비된 자료
          </button>
        )}
        <button
          type="button"
          onClick={() => setMode('paste')}
          className={tabClass(mode === 'paste')}
        >
          붙여 넣기
        </button>
        <button
          type="button"
          onClick={() => setMode('search')}
          className={tabClass(mode === 'search')}
        >
          단어 검색
        </button>
      </div>
      {mode === 'search' ? (
        selectedWord ? (
          <button
            type="button"
            className="text-sm underline"
            onClick={() => setSelectedWord(null)}
          >
            검색으로 돌아가기
          </button>
        ) : (
          <VerifiedSearch
            defaultEnglish={language === 'en'}
            onSelect={setSelectedWord}
          />
        )
      ) : mode === 'deck' ? (
        <div className="max-h-64 space-y-2 overflow-y-auto p-0.5">
          <p className="text-xs text-slate-600">
            뜻과 확인된 읽기만 선별했습니다. 예문과 시험 등급은 포함하지
            않습니다.{' '}
            <a
              href="/rights/index.html"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              출처와 이용 조건
            </a>
          </p>
          {getDecksFor(language).map((deck) => {
            const selected = selectedDeck?.id === deck.id;
            return (
              <button
                key={deck.id}
                type="button"
                aria-pressed={selected}
                onClick={() => void handleSelectDeck(deck)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  selected
                    ? 'border-slate-800 bg-slate-50'
                    : 'border-slate-200 hover:bg-slate-50/70'
                }`}
              >
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    {deck.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {deck.description}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500 tabular-nums">
                  {selected && (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {deck.cardCount}장
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div>
          <label
            htmlFor="bulk-paste"
            className="mb-1 block text-xs leading-relaxed text-slate-600"
          >
            한 줄에 카드 한 장입니다. 엑셀이나 구글 시트의 칸을 복사해 붙여
            넣거나, <strong>|</strong>로 나눠 적으세요.
          </label>
          <textarea
            id="bulk-paste"
            rows={6}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder={'단어 | 뜻\n단어 | 읽기 | 뜻\n단어 | 읽기 | 뜻 | 예문'}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
          {paste.skippedLines.length > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              단어나 뜻이 빠진 줄은 건너뜁니다:{' '}
              {paste.skippedLines.slice(0, 10).join(', ')}
              {paste.skippedLines.length > 10 && ' …'}번째 줄
            </p>
          )}
        </div>
      )}

      {deckError && mode === 'deck' && (
        <p role="alert" className="text-xs text-rose-700">
          자료를 불러오지 못했습니다. 인터넷 연결을 확인하고 페이지를 새로고침해
          주세요.
        </p>
      )}
      {mode === 'deck' && selectedDeck && !deckCards && !deckError && (
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          불러오는 중…
        </p>
      )}

      {source.length > 0 && (
        <>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
            {(newCards.length > 0 ? newCards : source)
              .slice(0, PREVIEW_COUNT)
              .map((card) => (
                <li
                  key={getCardKey(card.front)}
                  className="flex items-baseline justify-between gap-3 px-3 py-2"
                >
                  <span className="font-semibold text-slate-900">
                    {card.front}
                    {card.reading && (
                      <span className="ml-1.5 font-normal text-slate-500">
                        {card.reading}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 break-all text-right text-slate-600">
                    {card.back}
                  </span>
                </li>
              ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="bulk-per-day"
              className="text-xs font-medium text-slate-600"
            >
              하루에 새로 배울 카드
            </label>
            <select
              id="bulk-per-day"
              value={perDay}
              onChange={(e) => setPerDay(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {DAILY_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {count}장
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            {newCards.length > 0
              ? `새 카드 ${newCards.length}장이 ${Math.ceil(newCards.length / perDay)}일에 걸쳐 복습에 나옵니다.`
              : '모두 이미 있는 카드입니다.'}
            {newCards.length > 0 &&
              duplicateCount > 0 &&
              ` 이미 있거나 겹치는 ${duplicateCount}장은 뺐습니다.`}
          </p>
        </>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          {mode === 'search' ? '닫기' : '취소'}
        </button>
        {(mode !== 'search' || selectedWord) && (
          <button
            type="button"
            onClick={handleAdd}
            disabled={newCards.length === 0}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {newCards.length > 0 ? `${newCards.length}장 추가` : '추가'}
          </button>
        )}
      </div>
    </div>
  );
}
