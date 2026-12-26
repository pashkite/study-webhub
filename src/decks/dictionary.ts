export type Entry = [
  term: string,
  reading: string,
  meaning: string,
  gloss: string,
  category: string,
  source?: { id: string; url: string; pos: string; kind: string },
];

export function normalize(text: string) {
  return text
    .trim()
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
}

export function indexWords(rows: Entry[]) {
  return rows.map((row) => ({
    row,
    keys: [row[0], row[1], row[2], row[3]].map(normalize),
  }));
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
