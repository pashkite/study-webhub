import { useEffect, useMemo, useState } from 'react';
import { indexWords, lookup } from '../../decks/dictionary';
import { loadSearchData } from '../../decks/searchData';

import type { CardDraft } from '../../decks/parseCards';
type SelectWord = (card: CardDraft) => void;
export function VerifiedSearch({
  onSelect,
  defaultEnglish,
}: {
  defaultEnglish: boolean;
  onSelect: SelectWord;
}) {
  const [english, setEnglish] = useState(defaultEnglish);
  return (
    <section className="space-y-3 text-sm">
      <div className="flex gap-2">
        {['일본어·한자', '영어'].map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={english === Boolean(i)}
            onClick={() => setEnglish(Boolean(i))}
            className="rounded-full px-3 py-1 text-xs bg-slate-100 aria-pressed:bg-slate-800 aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>
      <Results onSelect={onSelect} key={String(english)} english={english} />
      <div className="text-xs leading-relaxed text-slate-600 [&_a]:underline">
        {english ? (
          <p>
            Joe Speigle 및 기여자 · KEngDic (MPL 2.0) · WordNet 3.0 · ipa-dict /
            CMUdict
          </p>
        ) : (
          <p>
            © James William BREEN 및 EDRDG · JMdict / KANJIDIC2 · 일영 필드 선별
            및 형식 변경 ·{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 4.0
            </a>
          </p>
        )}
        <p>한국어 위키낱말사전 기여자 · Kaikki · CC BY-SA 4.0 · 뜻 선별</p>
        <a href="/rights/index.html" target="_blank" rel="noreferrer">
          사전 출처 · 라이선스 · 수정 가능한 원본
        </a>
      </div>
    </section>
  );
}
const indexes = new Map<boolean, Promise<ReturnType<typeof indexWords>>>();
function getIndex(english: boolean) {
  let pending = indexes.get(english);
  if (!pending) {
    pending = loadSearchData(english)
      .then(indexWords)
      .catch((error) => {
        indexes.delete(english);
        throw error;
      });
    indexes.set(english, pending);
  }
  return pending;
}
function Results({
  english,
  onSelect,
}: {
  english: boolean;
  onSelect: SelectWord;
}) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<ReturnType<typeof indexWords>>();
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(20);
  useEffect(() => {
    let active = true;
    getIndex(english)
      .then((index) => {
        if (active) setIndex(index);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [english]);
  const results = useMemo(
    () => (index ? lookup(index, query) : []),
    [index, query],
  );
  return (
    <>
      <label className="block font-semibold" htmlFor="dict-search">
        {english ? '영어 검색' : '일본어·한자 검색'}
      </label>
      <input
        id="dict-search"
        type="search"
        className="w-full rounded-xl border border-slate-300 px-3 py-2"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(20);
        }}
        placeholder={
          english
            ? '영어 단어 또는 한국어 뜻'
            : '일본어 표기, 읽기, 영어 뜻 또는 한자 훈음'
        }
      />
      <p role="status" className="text-xs text-slate-600">
        {failed
          ? '사전을 열지 못했습니다. 새로고침해 주세요.'
          : !index
            ? '불러오는 중…'
            : query.trim()
              ? '검색 결과 ' + results.length.toLocaleString('ko-KR') + '개'
              : index.length.toLocaleString('ko-KR') +
                (english
                  ? '개 · 일부 미국식 발음 제공'
                  : '개 · 한국어 뜻과 한자음은 확인된 항목만 표시')}
      </p>
      {results.length > 0 && (
        <div key={query} className="max-h-64 overflow-y-auto">
          <ul className="divide-y divide-slate-200">
            {results
              .slice(0, limit)
              .map(([term, reading, ko, gloss, ref, origin]) => (
                <li className="py-2" key={term + ref + reading}>
                  <strong lang={english ? 'en' : 'ja'}>{term}</strong>
                  <span className="ml-2 text-slate-600">{reading}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    {english
                      ? (origin?.pos ?? '명사 · 미국식')
                      : ref.endsWith('획')
                        ? 'KANJIDIC2 · ' + ref
                        : 'JMdict · ' + ref}
                  </span>
                  {ko && (
                    <p className="mt-1 font-medium text-teal-800">
                      {ko.split('\n').map((m, i, a) => (
                        <span key={m} className="block">
                          {a.length > 1 ? i + 1 + '. ' : ''}
                          {m}
                        </span>
                      ))}
                    </p>
                  )}
                  {origin && (
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>
                        {origin.kind === 'nikl'
                          ? '국립국어원 · CC BY-SA 2.0 KR · 선별'
                          : origin.kind === 'kanji'
                            ? ko.includes(' · ')
                              ? '훈 · 음'
                              : '한국 한자음'
                            : origin.kind === 'ja'
                              ? origin.pos + ' · 자동 대조'
                              : '자동 대조'}
                      </span>
                      <a
                        href={origin.url}
                        className="break-all underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        원문 · {origin.id}
                      </a>
                      {origin.kind !== 'kanji' && origin.kind !== 'nikl' && (
                        <button
                          type="button"
                          className="rounded-lg bg-slate-100 px-3 py-2 font-semibold text-slate-800"
                          onClick={() =>
                            onSelect({
                              front: term,
                              reading: reading || undefined,
                              back:
                                ko +
                                ' (' +
                                origin.pos +
                                ') · 한국어 위키낱말사전 기여자 / Kaikki · CC BY-SA 4.0 · 선별 ' +
                                origin.id +
                                ' ' +
                                origin.url,
                            })
                          }
                        >
                          카드로 담기
                        </button>
                      )}
                    </div>
                  )}
                  {gloss && (
                    <p
                      lang="en"
                      className="mt-1 whitespace-pre-line text-xs leading-relaxed"
                    >
                      {gloss}
                    </p>
                  )}
                </li>
              ))}
          </ul>
          {results.length > limit && (
            <button
              type="button"
              className="w-full rounded-lg bg-slate-100 py-2"
              onClick={() => setLimit(limit + 20)}
            >
              더 보기
            </button>
          )}
        </div>
      )}
    </>
  );
}
