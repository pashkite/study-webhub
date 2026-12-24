import { useState, useEffect, useMemo, useDeferredValue } from 'react';
import {
  dictionaries,
  indexWords,
  lookup,
  type Dictionary,
  type Entry,
} from '../../decks/dictionary';
import { getCardKey } from '../../decks/parseCards';
import { useApp } from '../../store/useApp';

interface Props {
  subjectId: string;
  blockId: string;
  existingFronts: string[];
  language?: string;
  onClose: () => void;
}
export function DictionaryPanel(props: Props) {
  const [kind, select] = useState<Dictionary>(
    props.language === 'ja' ? 'ja' : 'en'
  );
  return (
    <div className="space-y-3 text-sm">
      <div className="flex gap-2">
        {(Object.keys(dictionaries) as Dictionary[]).map((id) => (
          <button
            key={id}
            aria-pressed={kind === id}
            className="rounded-lg border border-slate-200 px-3 py-2 aria-pressed:bg-slate-800 aria-pressed:text-white"
            onClick={() => select(id)}
          >
            {dictionaries[id].name}
          </button>
        ))}
      </div>
      <Search key={kind} kind={kind} {...props} />
      <details className="text-xs text-slate-600">
        <summary>자료 출처와 이용 조건</summary>
        <p className="mt-2">
          제공받은 Gemini 수집 자료를 정리하고 일부 뜻을 수정했습니다. 분류와
          번역에는 오류가 있을 수 있습니다.
        </p>
        <p>
          영어 · KEngDic, ipa-dict, AWL / 일본어 ·{' '}
          <a
            className="underline"
            href="https://www.edrdg.org/edrdg/licence.html"
            target="_blank"
            rel="noreferrer"
          >
            EDRDG JMdict
          </a>{' '}
          ·{' '}
          <a
            className="underline"
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
        </p>
      </details>
      <button className="text-xs underline" onClick={props.onClose}>
        닫기
      </button>
    </div>
  );
}
function Search({
  kind,
  existingFronts,
  subjectId,
  blockId,
  onClose,
}: Props & { kind: Dictionary }) {
  const { addFlashcard } = useApp();
  const [index, setIndex] = useState<ReturnType<typeof indexWords>>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const [limit, show] = useState(30);
  const [editing, edit] = useState<Entry>();
  const [back, setBack] = useState('');
  const [reading, setReading] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch(dictionaries[kind].url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((rows: Entry[]) => {
        if (!controller.signal.aborted) setIndex(indexWords(rows));
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [kind, attempt]);
  const matches = useMemo(
    () => (index ? lookup(index, deferred) : []),
    [index, deferred]
  );
  const existing = useMemo(
    () => new Set(existingFronts.map(getCardKey)),
    [existingFronts]
  );
  if (error)
    return (
      <p role="alert">
        사전을 불러오지 못했습니다. 처음에는 인터넷 연결이 필요합니다.{' '}
        <button
          className="underline"
          onClick={() => {
            fail(false);
            retry(attempt + 1);
          }}
        >
          다시 시도
        </button>
      </p>
    );
  if (editing)
    return (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (existing.has(getCardKey(editing[0])) || !back.trim()) return;
          addFlashcard({
            subjectId,
            blockId,
            front: editing[0],
            reading,
            back,
          });
          onClose();
        }}
      >
        <h2 className="text-lg font-bold">{editing[0]}</h2>
        {editing[3] && <p>{editing[3]}</p>}
        <label className="block">
          발음 · 읽기
          <input
            className="block w-full rounded-lg border border-slate-200 p-2"
            value={reading}
            onChange={(e) => setReading(e.target.value)}
          />
        </label>
        <label className="block">
          한국어 뜻
          <input
            className="block w-full rounded-lg border border-slate-200 p-2"
            required
            value={back}
            onChange={(e) => setBack(e.target.value)}
          />
        </label>
        <button type="button" className="mr-4" onClick={() => edit(undefined)}>
          검색으로
        </button>
        <button
          disabled={!back.trim() || existing.has(getCardKey(editing[0]))}
          className="rounded-lg bg-slate-800 px-3 py-2 text-white disabled:opacity-50"
        >
          확인 후 카드 추가
        </button>
      </form>
    );
  return (
    <>
      <input
        type="search"
        aria-label="사전 검색"
        placeholder="단어, 발음, 읽기, 뜻 검색"
        className="w-full rounded-xl border border-slate-200 p-3"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          show(30);
        }}
      />
      <p role="status" className="text-xs text-slate-600">
        {!index
          ? '사전 불러오는 중…'
          : query.trim()
            ? matches.length.toLocaleString() +
              '건 · 참고용 번역입니다. 뜻을 확인한 뒤 추가하세요.'
            : index.length.toLocaleString() + '개 항목 · 검색어를 입력하세요.'}
      </p>
      <ul
        className="max-h-[40dvh] divide-y divide-slate-100 overflow-y-auto"
        key={deferred}
      >
        {matches.slice(0, limit).map((row, i) => {
          const [term, sound, meaning, gloss, category] = row;
          const added = existing.has(getCardKey(term));
          return (
            <li className="py-3" key={i}>
              <button
                className="w-full text-left break-words"
                disabled={added}
                onClick={() => {
                  edit(row);
                  setBack(meaning);
                  setReading(sound);
                }}
              >
                <span className="float-right ml-2 text-xs text-slate-600">
                  {added ? '추가됨' : '카드 만들기'}
                </span>
                <strong>{term}</strong> {sound}{' '}
                <span className="text-xs text-slate-500">{category}</span>
                <span className="mt-1 block">
                  {meaning || '한국어 뜻 미등록'}
                </span>
                {gloss && (
                  <span className="block text-xs text-slate-600">{gloss}</span>
                )}
              </button>
            </li>
          );
        })}
        {matches.length > limit && (
          <li>
            <button onClick={() => show(limit + 30)}>30개 더 보기</button>
          </li>
        )}
      </ul>
    </>
  );
}
