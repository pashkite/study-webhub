import type { Entry } from './dictionary';

declare const __JP_FILES__: string[];

async function text(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load ' + url);
  return res.text();
}

async function rows(name: string) {
  return (await text('/rights/' + name + '.tsv'))
    .trimEnd()
    .split('\n')
    .slice(1)
    .map((s) => s.split('\t'));
}

export async function loadSearchData(english: boolean): Promise<Entry[]> {
  if (english) {
    const [ipa, pairs] = await Promise.all([rows('ipa'), rows('kengdic')]);
    const sounds = new Map(ipa.map(([term, reading]) => [term, reading]));
    const grouped = new Map<string, string[]>();
    for (const [term, meaning] of pairs) {
      if (!sounds.has(term) || !meaning)
        throw new Error('Invalid English entry');
      grouped.set(term, [...(grouped.get(term) ?? []), meaning]);
    }
    return [...grouped].map(([term, meanings]) => [
      term,
      sounds.get(term)!,
      meanings.join('\n'),
      '',
      '명사',
    ]);
  }
  const meanings = new Map(
    (await rows('hanja')).map(([term, meaning, sound]) => [
      term,
      meaning + ' · ' + sound,
    ]),
  );
  const chunks = await Promise.all(
    __JP_FILES__.map(async (url) => JSON.parse(await text(url)) as Entry[]),
  );
  return chunks.flat().map((row) => {
    if (row[4].endsWith('획')) row[2] = meanings.get(row[0]) ?? '';
    return row;
  });
}
