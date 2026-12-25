import { useEffect, useMemo, useState } from 'react';
import { indexWords, lookup, type Entry } from '../../decks/dictionary';

export function VerifiedSearch() {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<ReturnType<typeof indexWords>>();
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    let active = true;
    import('../../decks/verified.txt?raw')
      .then(({ default: raw }) => {
        if (active) setIndex(indexWords(JSON.parse(raw) as Entry[]));
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const results = useMemo(
    () => (index ? lookup(index, query) : []),
    [index, query],
  );

  return (
    <section className="space-y-3 text-sm">
      <label className="block font-semibold" htmlFor="jp-search">
        일본어·한자 검색
      </label>
      <input
        type="search"
        id="jp-search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(20);
        }}
        placeholder="일본어 표기, 읽기 또는 영어 뜻"
        className="w-full rounded-xl border border-slate-300 px-3 py-2"
      />
      <p role="status" className="text-xs text-slate-600">
        {failed
          ? '사전을 열지 못했습니다. 새로고침해 주세요.'
          : !index
            ? '불러오는 중…'
            : query.trim()
              ? '검색 결과 ' + results.length.toLocaleString('ko-KR') + '개'
              : index.length.toLocaleString('ko-KR') +
                '개 · 영어 풀이만 제공 (한국어 번역 미검수)'}
      </p>
      {results.length > 0 && (
        <div className="max-h-64 overflow-y-auto" key={query}>
          <ul className="divide-y divide-slate-200">
            {results.slice(0, limit).map(([term, reading, , gloss, ref]) => (
              <li className="py-2" key={ref + term}>
                <strong lang="ja">{term}</strong>
                <span lang="ja" className="ml-2 text-slate-600">
                  {reading}
                </span>
                <span className="ml-2 text-xs text-slate-500">
                  {ref.endsWith('획')
                    ? 'KANJIDIC2 · ' + ref
                    : 'JMdict · ' + ref}
                </span>
                <p
                  lang="en"
                  className="mt-1 whitespace-pre-line text-xs leading-relaxed"
                >
                  {gloss}
                </p>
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
      <div className="text-xs leading-relaxed text-slate-600 [&_a]:underline">
        © James William BREEN 및 EDRDG ·{' '}
        <a
          href="https://www.edrdg.org/jmdict/j_jmdict.html"
          target="_blank"
          rel="noreferrer"
        >
          JMdict
        </a>{' '}
        ·{' '}
        <a
          href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project"
          target="_blank"
          rel="noreferrer"
        >
          KANJIDIC2
        </a>{' '}
        ·{' '}
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 4.0
        </a>
        <p>
          일본어·영어 필드 선별 및 형식 변경 ·{' '}
          <a
            href="https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261221203755"
            target="_blank"
            rel="noreferrer"
          >
            2026-12-21 원본
          </a>{' '}
          ·{' '}
          <a
            href="https://www.edrdg.org/edrdg/licence.html"
            target="_blank"
            rel="noreferrer"
          >
            이용 조건
          </a>
        </p>
      </div>
    </section>
  );
}
