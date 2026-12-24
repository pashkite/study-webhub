import manifest from './library/manifest.json';
const libraries = import.meta.glob<{ default: string }>('./library/*.txt', {
  query: '?raw',
});
import type { LanguageHint } from '../subjects/registry';
import { parseDeckFile, type CardDraft } from './parseCards';

export interface DeckInfo {
  id: string;
  language: Exclude<LanguageHint, 'general'>;
  title: string;
  description: string;
  cardCount: number;
  /** 고를 때만 내려받습니다. */
  load: () => Promise<{ default: string }>;
}

/** 앱에 들어 있는 단어 자료. 새 자료는 data 폴더에 파일을 넣고 여기에 추가합니다. */
export const DECKS: DeckInfo[] = [
  {
    id: 'ja-n5',
    language: 'ja',
    title: '일본어 N5',
    description: '일상에서 가장 먼저 배우는 기초 단어',
    cardCount: 50,
    load: () => import('./data/ja-n5.txt?raw'),
  },
  {
    id: 'ja-n4',
    language: 'ja',
    title: '일본어 N4',
    description: '생활과 학교에서 자주 쓰는 단어',
    cardCount: 50,
    load: () => import('./data/ja-n4.txt?raw'),
  },
  {
    id: 'ja-n3',
    language: 'ja',
    title: '일본어 N3',
    description: '뉴스와 대화에 자주 나오는 중급 단어',
    cardCount: 50,
    load: () => import('./data/ja-n3.txt?raw'),
  },
  {
    id: 'ja-n2',
    language: 'ja',
    title: '일본어 N2',
    description: '업무와 신문에 쓰이는 단어',
    cardCount: 50,
    load: () => import('./data/ja-n2.txt?raw'),
  },
  {
    id: 'ja-n1',
    language: 'ja',
    title: '일본어 N1',
    description: '논설과 격식 있는 글에 쓰이는 고급 단어',
    cardCount: 50,
    load: () => import('./data/ja-n1.txt?raw'),
  },
  {
    id: 'en-basic',
    language: 'en',
    title: '영어 기초',
    description: '꼭 알아야 할 기본 동사와 형용사',
    cardCount: 50,
    load: () => import('./data/en-basic.txt?raw'),
  },
  {
    id: 'en-daily',
    language: 'en',
    title: '영어 일상 회화',
    description: '생활 표현과 자주 쓰는 구동사',
    cardCount: 50,
    load: () => import('./data/en-daily.txt?raw'),
  },
  {
    id: 'en-toeic',
    language: 'en',
    title: '영어 토익·비즈니스',
    description: '업무, 메일, 시험에 자주 나오는 단어',
    cardCount: 50,
    load: () => import('./data/en-toeic.txt?raw'),
  },
  ...manifest.map((item): DeckInfo => ({
    ...item,
    language: item.language === 'ja' ? 'ja' : 'en',
    description: '확장 단어장 · 예문과 한국어 해석 포함',
    load: libraries['./library/' + item.id + '.txt'],
  })),
];

export function getDecksFor(language: LanguageHint | undefined): DeckInfo[] {
  const matching = DECKS.filter((deck) => deck.language === language);
  return matching.length > 0 ? matching : DECKS;
}

export async function loadDeck(deck: DeckInfo): Promise<CardDraft[]> {
  return parseDeckFile((await deck.load()).default);
}
