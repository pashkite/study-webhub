import { it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { DECKS } from './legacyDecks';
import { DECKS as published, loadDeck } from '../src/decks';
import { getCardKey } from '../src/decks/parseCards';
import { indexWords, lookup, type Entry } from '../src/decks/dictionary';

it('keeps unlicensed decks out of the published catalog', () => {
  expect(published).toEqual([]);
});

it('loads archived decks without repeated fronts or placeholder examples', async () => {
  const seen = new Set<string>();
  for (const deck of DECKS) {
    const rows = await loadDeck(deck);
    expect(rows.length).toBe(deck.cardCount);
    for (const row of rows) {
      const key = deck.language + getCardKey(row.front);
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      if (deck.id.includes('_')) {
        expect(row.reading).toBeTruthy();
        expect(row.back).toMatch(/[가-힣]/);
        expect(row.example).toMatch(/[가-힣]/);
        expect(row.example).not.toMatch(
          /영문 대역|핵심어|표현을 사용합니다|단어를 자주/,
        );
      }
    }
  }
  expect(seen.size).toBe(400);
});
it.skipIf(!existsSync('../audit/private/library')).each([
  ['en', 21276, 'ABANDON', 'abandon'],
  ['ja', 23596, 'ヒリツ', '比率'],
  ['kanji', 2694, '一', '一'],
] as const)('searches %s with exact matches first', (lang, n, query, term) => {
  const rows: Entry[] = JSON.parse(
    readFileSync('../audit/private/library/lookup-' + lang + '.json', 'utf8'),
  );
  expect(rows).toHaveLength(n);
  expect(
    rows.every(
      (row) =>
        row.length === 5 &&
        row.every((x) => typeof x === 'string') &&
        row[0] &&
        (row[2] || row[3] || (lang === 'kanji' && row[1])),
    ),
  ).toBe(true);
  const index = indexWords(rows);
  const results = lookup(index, query);
  expect(results[0][0]).toBe(term);
  if (lang === 'en') expect(results[0][2]).toBe('버리다, 포기하다');
  if (lang === 'ja')
    expect(lookup(index, '발, 다리').some((row) => row[0] === '足; 脚')).toBe(
      true,
    );
});
it.skipIf(!existsSync('../audit/private/library'))(
  'keeps corrected readings and does not present placeholders as definitions',
  () => {
    const words = (lang: string): Entry[] =>
      JSON.parse(
        readFileSync(
          '../audit/private/library/lookup-' + lang + '.json',
          'utf8',
        ),
      );
    const kanji = words('kanji');
    expect(
      kanji.every(
        ([, r, m, , label]) =>
          r && !m.includes('미확인') && /^[1-9]\d*획$/.test(label),
      ),
    ).toBe(true);
    const ja = words('ja');
    expect(ja.find((x) => x[0] === '食事')?.slice(1, 3)).toEqual([
      'しょくじ',
      '식사',
    ]);
    expect(ja.find((x) => x[0] === '散歩')?.slice(1, 3)).toEqual([
      'さんぽ',
      '산책',
    ]);
    expect(words('en').find((x) => x[0] === 'the')?.[2]).toContain('정관사');
  },
);

it('normalizes kana and prioritizes an exact term over a prefix', () => {
  const index = indexWords([
    ['あいう', '', '', '', ''],
    ['あい', '', '', '', ''],
  ]);
  expect(lookup(index, 'アイ')[0][0]).toBe('あい');
});

it('ships only attributed Japanese/English projections, with applicable readings', () => {
  const rows: Entry[] = JSON.parse(
    readFileSync('src/decks/verified.txt', 'utf8'),
  );
  expect(rows).toHaveLength(25123);
  expect(
    rows.every(
      ([term, reading, ko, gloss, id]) =>
        term &&
        reading &&
        ko === '' &&
        gloss &&
        !gloss.includes('search-only') &&
        /^\d+획?$/.test(id),
    ),
  ).toBe(true);
  expect(rows.find(([t]) => t === '酎ハイ')?.[1]).toBe('ちゅうハイ');
  expect(rows.find(([t]) => t === '一')?.[3]).toContain('one');
  expect(rows.find(([t]) => t === '旅行')?.[3]).toContain('travel');
  expect(rows.some(([t]) => t === '蝲' || t === '蠊')).toBe(false);
});
