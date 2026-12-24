import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const input = process.argv[2];
if (!input) throw Error('원본 JSON 폴더를 지정하세요.');
const directory = 'src/decks/library';
const read = (name) =>
  JSON.parse(readFileSync(join(input, name + '.json'), 'utf8'));
const save = (name, rows) =>
  writeFileSync(
    join(directory, name + '.json'),
    '[\n' + rows.map((row) => JSON.stringify(row)).join(',\n') + '\n]\n'
  );
const key = (s) => s.trim().normalize('NFKC').toLowerCase();
const existing = new Set();
for (const file of readdirSync('src/decks/data').filter((f) =>
  f.endsWith('.txt')
)) {
  for (const line of readFileSync('src/decks/data/' + file, 'utf8').split('\n'))
    existing.add(file.slice(0, 2) + key(line.split('|')[0]));
}
const corrections = {
  en: {
    constructor: '건설자, 생성자',
    null: '무효의, 값이 없는',
    abandon: '버리다, 포기하다',
    depth: '깊이, 심도',
    their: '그들의',
    cyclic: '주기적인, 순환하는',
    abdicate: '퇴위하다, 책임을 포기하다',
    bestow: '수여하다, 부여하다',
    compromise: '타협, 절충하다',
    football: '축구, 미식축구',
  },
  ja: {
    '足; 脚': '발, 다리',
    比率: '비율',
    地盤: '지반, 기반',
    先: '앞, 먼저, 장래',
    悪い: '나쁘다, 좋지 않다',
    守る: '지키다, 보호하다',
    枠: '틀, 테두리',
    いじる: '만지작거리다, 조작하다',
  },
};
const manifest = [];
for (const lang of ['en', 'ja']) {
  const categories =
    lang === 'en'
      ? {
          basic: '기초 어휘',
          practical: '실전 회화',
          toeic: '토익 어휘',
          gongmuwon: '공무원 어휘',
          idioms: '필수 숙어',
        }
      : {
          practical: '실전 회화',
          n5: 'JLPT N5',
          n4: 'JLPT N4',
          n3: 'JLPT N3',
          n2: 'JLPT N2',
          n1: 'JLPT N1',
        };
  const entries = new Map();
  for (const [name, label] of [
    ...Object.entries(categories),
    ['dictionary_ext', '확장 사전'],
  ]) {
    const id = lang + '_' + name,
      cards = [];
    for (const x of read(id)) {
      const term = x.term.trim(),
        k = key(term);
      const meaning = Object.hasOwn(corrections[lang], k)
        ? corrections[lang][k]
        : x.meaningKo?.trim() || '';
      const reading = (x.reading || x.pronunciation || '')
        .replace(/\s*\([가-힣 ].*\)$/, '')
        .trim();
      const gloss = x.meaningEn || x.note?.split('영문 원의미: ')[1] || '';
      if (!term || (!meaning && !gloss)) throw Error(id + ': ' + term);
      // Preserve alternate readings for lookups, but don't import a second copy as a deck.
      const index = lang === 'ja' ? k + '|' + reading : k;
      if (!entries.has(index))
        entries.set(index, [term, reading, meaning, gloss, label]);
      // Later batches contain translations of definitions or generic example templates.
      const original =
        lang === 'ja'
          ? Number(x.id.slice(3)) <= 800
          : Number(x.id.slice(3)) <= 800 || name === 'idioms';
      if (
        !original ||
        !x.example ||
        !/[가-힣]/.test(x.exampleKo) ||
        /영문 대역|핵심어|표현을 사용합니다/.test(x.exampleKo) ||
        !meaning ||
        !reading ||
        existing.has(lang + k)
      )
        continue;
      const fields = [
        term,
        reading,
        meaning,
        x.example.trim() + ' (' + x.exampleKo.trim() + ')',
      ];
      if (fields.some((s) => /[|\r\n]/.test(s))) throw Error(term);
      existing.add(lang + k);
      cards.push(fields.join('|'));
    }
    if (cards.length) {
      writeFileSync(join(directory, id + '.txt'), cards.join('\n') + '\n');
      manifest.push({
        id,
        title: (lang === 'ja' ? '일본어 ' : '영어 ') + label,
        language: lang,
        cardCount: cards.length,
      });
    }
  }
  save('lookup-' + lang, [...entries.values()]);
  console.log(lang, entries.size);
}
const kanji = read('ja_kanji_dict').map((x) => [
  x.char,
  [...x.onyomi, ...x.kunyomi].join(' · '),
  (x.koreanReading || '').replace('네째', '넷째'),
  '',
  x.strokeCount + '획',
]);
save('lookup-kanji', kanji);
save('manifest', manifest);
console.log(manifest);
