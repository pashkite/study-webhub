import { Import } from '../components/Import';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { AddBlockModal } from '../components/dashboard/Modals';
import type { BlockConfig } from '../core/types';
import { useApp } from '../store/useApp';
import { BlockRenderer } from '../subjects/BlockRenderer';
import {
  findBlockInSubject,
  findSubjectById,
  getBlockRoute,
} from '../subjects/registry';

export function StudyBlockPage() {
  const { subjectId, blockId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data, setData, deleteSubject, deleteBlock, requestConfirm } =
    useApp();
  const [addBlockOpen, setAddBlockOpen] = useState(false);

  const subject = findSubjectById(data.subjects, subjectId);

  if (!subject) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm font-semibold text-slate-800">
          과목을 찾을 수 없습니다.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          홈으로 돌아가기
        </Link>
      </div>
    );
  }

  // If navigated to /study/:subjectId without blockId, redirect to its first block
  if (!blockId && subject.blocks.length > 0) {
    return (
      <Navigate to={getBlockRoute(subject.id, subject.blocks[0].id)} replace />
    );
  }

  const activeBlock = findBlockInSubject(subject, blockId) ?? subject.blocks[0];

  const initialNoteId = searchParams.get('note') ?? undefined;

  const describeContents = (blockIdFilter?: string) => {
    const count = (items: { subjectId: string; blockId: string }[]) =>
      items.filter(
        (item) =>
          item.subjectId === subject.id &&
          (blockIdFilter === undefined || item.blockId === blockIdFilter)
      ).length;
    const cards = count(data.flashcards);
    const notes = count(data.notes);
    const questions = count(data.quizQuestions);
    const parts = [
      cards > 0 && `카드 ${cards}장`,
      notes > 0 && `노트 ${notes}개`,
      questions > 0 && `퀴즈 문제 ${questions}개`,
    ].filter(Boolean);
    return parts.length > 0
      ? `안에 있는 ${parts.join(', ')}도 함께 삭제되며 되돌릴 수 없습니다.`
      : '안에 저장된 학습 내용은 없습니다. 삭제하면 되돌릴 수 없습니다.';
  };

  const handleDeleteBlock = async (block: BlockConfig) => {
    const confirmed = await requestConfirm({
      title: `'${block.title}' 블록을 삭제할까요?`,
      message: describeContents(block.id),
      confirmLabel: '블록 삭제',
    });
    if (!confirmed) return;
    const nextBlock = subject.blocks.find((b) => b.id !== block.id);
    navigate(
      nextBlock
        ? getBlockRoute(subject.id, nextBlock.id)
        : `/study/${subject.id}`,
      { replace: true }
    );
    deleteBlock(subject.id, block.id);
  };

  const handleDeleteSubject = async () => {
    const confirmed = await requestConfirm({
      title: `'${subject.name}' 과목을 삭제할까요?`,
      message: describeContents(),
      confirmLabel: '과목 삭제',
    });
    if (!confirmed) return;
    navigate('/', { replace: true });
    deleteSubject(subject.id);
  };

  const deleteButtonClass =
    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600';

  return (
    <div className="space-y-5">
      {/* Subject Header & Module Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="홈으로"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: subject.color }}
              />
              <h1 className="text-xl font-bold text-slate-900">
                {subject.name}
              </h1>
              <button
                className="text-xs"
                onClick={() => {
                  const name = prompt('과목 이름', subject.name)?.trim();
                  if (name)
                    setData((d) => ({
                      ...d,
                      subjects: d.subjects.map((s) =>
                        s.id === subject.id ? { ...s, name } : s
                      ),
                    }));
                }}
              >
                이름 수정
              </button>
            </div>
            {activeBlock && (
              <p className="mt-0.5 text-xs text-slate-500">
                {activeBlock.title}
              </p>
            )}
          </div>
        </div>

        {/* Module Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {subject.blocks.map((block) => {
            const isActive = block.id === activeBlock?.id;
            return (
              <Link
                key={block.id}
                to={getBlockRoute(subject.id, block.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {block.title}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setAddBlockOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-dashed border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-slate-400 hover:text-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            블록 추가
          </button>
        </div>
      </div>

      {/* Block Workspace */}
      {activeBlock && activeBlock.type !== 'note' && (
        <Import
          key={subject.id + ':' + activeBlock.id}
          subjectId={subject.id}
          blockId={activeBlock.id}
          quiz={activeBlock.type === 'quiz'}
        />
      )}
      {activeBlock ? (
        <BlockRenderer
          key={`${subject.id}:${activeBlock.id}`}
          subjectId={subject.id}
          block={activeBlock}
          initialNoteId={initialNoteId}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          아직 학습 블록이 없습니다. 위의 블록 추가 버튼을 눌러 시작하세요.
        </div>
      )}

      {/* Delete Actions */}
      <div className="flex flex-wrap justify-end gap-1 border-t border-slate-200 pt-3">
        {activeBlock && (
          <button
            type="button"
            onClick={() => void handleDeleteBlock(activeBlock)}
            className={deleteButtonClass}
          >
            <Trash2 className="h-3.5 w-3.5" />이 블록 삭제
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleDeleteSubject()}
          className={deleteButtonClass}
        >
          <Trash2 className="h-3.5 w-3.5" />
          과목 삭제
        </button>
      </div>

      <AddBlockModal
        open={addBlockOpen}
        onClose={() => setAddBlockOpen(false)}
        subjectId={subject.id}
      />
    </div>
  );
}
