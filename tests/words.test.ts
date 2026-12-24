import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DECKS, loadDeck } from '../src/decks';
import { getCardKey } from '../src/decks/parseCards';
import { indexWords, lookup, type Entry } from '../src/decks/dictionary';

it('loads all decks without repeated fronts or placeholder examples', async () => {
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
          /영문 대역|핵심어|표현을 사용합니다|단어를 자주/
        );
      }
    }
  }
  expect(seen.size).toBe(1982);
});
it.each([
  ['en', 21276, 'ABANDON', 'abandon'],
  ['ja', 23596, 'ヒリツ', '比率'],
  ['kanji', 2694, '一', '一'],
] as const)('searches %s with exact matches first', (lang, n, query, term) => {
  const rows: Entry[] = JSON.parse(
    readFileSync('src/decks/library/lookup-' + lang + '.json', 'utf8')
  );
  expect(rows).toHaveLength(n);
  expect(
    rows.every(
      (row) =>
        row.length === 5 &&
        row.every((x) => typeof x === 'string') &&
        row[0] &&
        (row[2] || row[3])
    )
  ).toBe(true);
  const index = indexWords(rows);
  const results = lookup(index, query);
  expect(results[0][0]).toBe(term);
  if (lang === 'en') expect(results[0][2]).toBe('버리다, 포기하다');
  if (lang === 'ja')
    expect(lookup(index, '발, 다리').some((row) => row[0] === '足; 脚')).toBe(
      true
    );
});
