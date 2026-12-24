import { BookOpen, FileEdit, Plus, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BlockConfig, BlockType } from '../../core/types';
import { useApp } from '../../store/AppContext';
import { getBlockRoute } from '../../subjects/registry';

interface SubjectModulesGridProps {
  onAddBlock: (subjectId: string) => void;
  onAddSubject: () => void;
}

function BlockIcon({ type }: { type: BlockType }) {
  switch (type) {
    case 'flashcard':
      return <BookOpen className="h-4 w-4 shrink-0 text-slate-400" />;
    case 'note':
      return <FileEdit className="h-4 w-4 shrink-0 text-slate-400" />;
    case 'quiz':
      return <Zap className="h-4 w-4 shrink-0 text-slate-400" />;
  }
}

export function SubjectModulesGrid({
  onAddBlock,
  onAddSubject,
}: SubjectModulesGridProps) {
  const { data } = useApp();

  const getBlockStatBadge = (subjectId: string, block: BlockConfig): string => {
    if (block.type === 'flashcard') {
      const count = data.flashcards.filter(
        (c) => c.subjectId === subjectId && c.blockId === block.id
      ).length;
      return `${count}개 학습 중`;
    }
    if (block.type === 'note') {
      const count = data.notes.filter(
        (n) => n.subjectId === subjectId && n.blockId === block.id
      ).length;
      return `${count}개 작성`;
    }
    const rec = data.quizRecords[`${subjectId}:${block.id}`];
    return rec ? `최근 ${rec.lastScore}점` : '미응시';
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">과목 모듈</h2>
        <button
          type="button"
          onClick={onAddSubject}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          과목 추가
        </button>
      </div>

      {data.subjects.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
          등록된 과목이 없습니다. 과목을 추가해 학습을 시작하세요.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.subjects.map((subject) => (
          <div
            key={subject.id}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div>
              <span
                className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                style={{ backgroundColor: subject.color }}
              >
                {subject.name}
              </span>
              <p className="mt-1.5 text-xs text-slate-400">
                {subject.blocks.length}개 모듈 활성화
              </p>
            </div>

            <ul className="mt-4 flex-1 space-y-2">
              {subject.blocks.map((block) => (
                <li key={block.id}>
                  <Link
                    to={getBlockRoute(subject.id, block.id)}
                    className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-slate-50"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <BlockIcon type={block.type} />
                      <span className="truncate text-sm font-medium text-slate-700 group-hover:text-slate-900">
                        {block.title}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-500">
                      {getBlockStatBadge(subject.id, block)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => onAddBlock(subject.id)}
              className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              블록 추가
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
