import en from './library/lookup-en.json?url';
import ja from './library/lookup-ja.json?url';
import kanji from './library/lookup-kanji.json?url';

export const dictionaries = {
  en: { name: '영어', url: en },
  ja: { name: '일본어', url: ja },
  kanji: { name: '한자', url: kanji },
};
export type Dictionary = keyof typeof dictionaries;
export type Entry = [
  term: string,
  reading: string,
  meaning: string,
  gloss: string,
  category: string,
];

export function normalize(text: string) {
  return text
    .trim()
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
}

export function indexWords(rows: Entry[]) {
  return rows.map((row) => ({ row, keys: row.slice(0, 4).map(normalize) }));
}

export function lookup(index: ReturnType<typeof indexWords>, query: string) {
  const q = normalize(query);
  if (!q) return [];
  const buckets: Entry[][] = [[], [], [], []];
  for (const { row, keys } of index) {
    const [term, reading] = keys;
    if (term === q) buckets[0].push(row);
    else if (reading === q || keys[2] === q) buckets[1].push(row);
    else if (term.startsWith(q) || reading.startsWith(q)) buckets[2].push(row);
    else if (keys.some((key) => key.includes(q))) buckets[3].push(row);
  }
  return buckets.flat();
}
