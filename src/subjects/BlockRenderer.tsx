import { FlashcardBlock } from '../blocks/flashcard/FlashcardBlock';
import { MarkdownNoteBlock } from '../blocks/markdown-note/MarkdownNoteBlock';
import { QuizBlock } from '../blocks/quiz/QuizBlock';
import type { BlockConfig } from '../core/types';

interface BlockRendererProps {
  subjectId: string;
  block: BlockConfig;
  initialNoteId?: string;
}

/**
 * 2계층 디스패처:
 * 과목과 무관하게 block.type에 따라 독립 블록 컴포넌트에 subjectId, blockId만 전달합니다.
 */
export function BlockRenderer({
  subjectId,
  block,
  initialNoteId,
}: BlockRendererProps) {
  switch (block.type) {
    case 'flashcard':
      return <FlashcardBlock subjectId={subjectId} blockId={block.id} />;
    case 'note':
      return (
        <MarkdownNoteBlock
          key={initialNoteId}
          subjectId={subjectId}
          blockId={block.id}
          initialNoteId={initialNoteId}
        />
      );
    case 'quiz':
      return <QuizBlock subjectId={subjectId} blockId={block.id} />;
    default:
      return null;
  }
}
