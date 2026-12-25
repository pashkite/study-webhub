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

// Only rights-cleared decks may be imported into the production graph.
export const DECKS: DeckInfo[] = [];

export function getDecksFor(language: LanguageHint | undefined): DeckInfo[] {
  const matching = DECKS.filter((deck) => deck.language === language);
  return matching.length > 0 ? matching : DECKS;
}

export async function loadDeck(deck: DeckInfo): Promise<CardDraft[]> {
  return parseDeckFile((await deck.load()).default);
}
