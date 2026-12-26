export interface CardDraft {
  front: string;
  reading?: string;
  back: string;
  example?: string;
  attribution?: string;
}

/** 앱에 들어 있는 자료 파일: 앞면|읽기|뜻|예문 */
export function parseDeckFile(text: string): CardDraft[] {
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [front, reading, back, example] = line.split('|');
      return { front, reading, back, example };
    });
}

export interface ParsedPaste {
  cards: CardDraft[];
  /** 뜻이 없어 카드로 만들 수 없는 줄 번호 */
  skippedLines: number[];
}

/**
 * 붙여 넣은 단어 목록을 카드로 바꿉니다.
 * 엑셀·구글 시트에서 복사하면 칸이 탭으로 나뉘고, 직접 쓸 때는 |로 나눌 수 있습니다.
 * 2칸: 단어·뜻 / 3칸: 단어·읽기·뜻 / 4칸: 단어·읽기·뜻·예문
 */
export function parsePastedCards(text: string): ParsedPaste {
  const cards: CardDraft[] = [];
  const skippedLines: number[] = [];

  text.split(/\r\n|\r|\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const cells = line
      .split(line.includes('\t') ? '\t' : '|')
      .map((cell) => cell.trim());
    // 표의 오른쪽 빈칸은 없는 칸으로 봅니다.
    while (cells.length > 2 && cells[cells.length - 1] === '') cells.pop();

    const [front, second = ''] = cells;
    const card: CardDraft =
      cells.length <= 2
        ? { front, back: second }
        : {
            front,
            reading: second || undefined,
            back: cells[2],
            example: cells.slice(3).filter(Boolean).join(' ') || undefined,
          };
    if (card.front && card.back) cards.push(card);
    else skippedLines.push(index + 1);
  });

  return { cards, skippedLines };
}

/** 같은 단어인지 비교할 때 쓰는 값. 대소문자와 앞뒤 공백은 무시합니다. */
export function getCardKey(front: string): string {
  return front.trim().normalize('NFKC').toLowerCase();
}

/** 이미 있거나 목록 안에서 겹치는 단어를 뺍니다. */
export function removeDuplicates(
  cards: CardDraft[],
  existingFronts: Iterable<string>
): CardDraft[] {
  const seen = new Set([...existingFronts].map(getCardKey));
  return cards.filter((card) => {
    const key = getCardKey(card.front);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
