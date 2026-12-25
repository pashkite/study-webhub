import type { LanguageHint } from '../subjects/registry';
import type { CardDraft } from './parseCards';

export interface DeckInfo {
  id: string;
  language: Exclude<LanguageHint, 'general'>;
  title: string;
  description: string;
  cardCount: number;
  load: () => Promise<CardDraft[]>;
}

async function rows(file: string) {
  const response = await fetch('/rights/' + file + '.tsv');
  if (!response.ok) throw new Error(file);
  return (await response.text())
    .trimEnd()
    .split('\n')
    .slice(1)
    .map((line) => line.split('\t'));
}

function nouns(
  language: 'en' | 'ja',
  file: 'nikl-dec' | 'nikl10',
  part: number,
  count: number,
  offset = 0,
): DeckInfo {
  return {
    id: file + '-' + language + '-' + part,
    language,
    title: (language === 'en' ? '영어' : '일본어') + ' 명사 ' + part,
    description: '국립국어원 한국어기초사전 · CC BY-SA 2.0 KR',
    cardCount: count,
    async load() {
      return (await rows(file))
        .filter(([lang]) => lang === language)
        .slice(offset, offset + count)
        .map(([, front, reading, back, sense, url, candidate]) => ({
          front,
          back,
          reading: reading || undefined,
          attribution:
            '국립국어원 한국어기초사전 · ' +
            sense +
            ' · CC BY-SA 2.0 KR · 카드로 편집 · ' +
            candidate +
            ' ' +
            url,
        }));
    },
  };
}

// Source rows stay in their separately licensed, hash-checked PWA assets.
export const DECKS: DeckInfo[] = [
  nouns('en', 'nikl-dec', 1, 39),
  nouns('en', 'nikl10', 2, 47),
  nouns('ja', 'nikl-dec', 1, 36),
  nouns('ja', 'nikl-dec', 2, 36, 36),
  nouns('ja', 'nikl10', 3, 51),
  nouns('ja', 'nikl10', 4, 51, 51),
  {
    id: 'hun10-ko',
    language: 'ja',
    title: '한자 훈과 음',
    description: '한국어 훈음 · libhangul 외 · CC BY-SA 4.0',
    cardCount: 47,
    async load() {
      return (await rows('hun10')).map(([front, hun, sound]) => {
        const code = front.codePointAt(0)!.toString(16).toUpperCase();
        return {
          front,
          back: hun + ' ' + sound,
          attribution:
            'libhangul © 2005, 2006 Choe Hwanjin · Unihan · KANJIDIC2 · U+' +
            code +
            ' · CC BY-SA 4.0 · 카드로 편집 https://www.unicode.org/cgi-bin/GetUnihanData.pl?codepoint=' +
            code,
        };
      });
    },
  },
];

export function getDecksFor(language: LanguageHint | undefined): DeckInfo[] {
  const matching = DECKS.filter((deck) => deck.language === language);
  return matching.length > 0 ? matching : DECKS;
}

export async function loadDeck(deck: DeckInfo): Promise<CardDraft[]> {
  const cards = await deck.load();
  if (
    cards.length !== deck.cardCount ||
    cards.some((c) => !c.front || !c.back || !c.attribution)
  )
    throw new Error('Incomplete deck');
  return cards;
}
