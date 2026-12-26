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
  const december = (
    await Promise.all([rows('nikl-dec'), rows('nikl10')])
  ).flat();
  if (english) {
    const [extra, ipa, pairs] = await Promise.all([
      rows('sense-en'),
      rows('ipa'),
      rows('kengdic'),
    ]);
    const sounds = new Map(ipa.map(([term, reading]) => [term, reading]));
    const grouped = new Map<string, string[]>();
    for (const [term, meaning] of pairs) {
      if (!sounds.has(term) || !meaning)
        throw new Error('Invalid English entry');
      grouped.set(term, [...(grouped.get(term) ?? []), meaning]);
    }
    const original: Entry[] = [...grouped].map(([term, meanings]) => [
      term,
      sounds.get(term)!,
      meanings.join('\n'),
      '',
      '명사',
    ]);
    for (const [kind, term, , pos, ko, id, url] of extra) {
      original.push([term, '', ko, '', pos, { kind, id, url, pos }]);
    }
    for (const [lang, term, , ko, id, url, , , pos] of december) {
      if (lang === 'en')
        original.push([term, '', ko, '', pos, { kind: 'nikl', id, url, pos }]);
    }
    return original;
  }
  const [base, ja, hanja, nikl, hun, chunks] = await Promise.all([
    rows('hanja'),
    rows('sense-ja'),
    rows('sense-kanji'),
    rows('nikl-ja'),
    rows('hun10'),
    Promise.all(
      __JP_FILES__.map(async (url) => JSON.parse(await text(url)) as Entry[]),
    ),
  ]);
  for (const [lang, ...fields] of december)
    if (lang === 'ja') nikl.push(fields);
  const selectedHun = new Map(
    hun.map(([term, meaning, sound]) => [term, { meaning, sound }]),
  );
  const niklIndex = new Map(
    nikl.map((item) => [item.slice(0, 2).join('\t'), item]),
  );
  const updates = new Map(
    [...ja, ...hanja].map((item) => [item.slice(0, 3).join('\t'), item]),
  );
  const meanings = new Map(
    base.map(([term, meaning, sound]) => [term, meaning + ' · ' + sound]),
  );
  return chunks.flat().map((row) => {
    const isKanji = row[4].endsWith('획');
    if (isKanji) row[2] = meanings.get(row[0]) ?? '';
    const hit = updates.get(
      [isKanji ? 'kanji' : 'ja', row[0], row[1]].join('\t'),
    );
    if (hit) {
      const [kind, , , pos, ko, id, url] = hit;
      row[2] = ko;
      const extra = isKanji ? selectedHun.get(row[0]) : undefined;
      if (extra && extra.sound === ko) row[2] = extra.meaning + ' · ' + ko;
      row[5] = { kind, id, url, pos };
    }
    const korean = niklIndex.get(row.slice(0, 2).join('\t'));
    if (!row[2] && korean && korean[6] === row[4]) {
      row[2] = korean[2];
      row[5] = { kind: 'nikl', id: korean[3], url: korean[4], pos: '' };
    }
    return row;
  });
}
