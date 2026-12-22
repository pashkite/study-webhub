import { ArrowLeft, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { AddBlockModal } from '../components/dashboard/Modals';
import { useApp } from '../store/AppContext';
import { BlockRenderer } from '../subjects/BlockRenderer';
import {
  findBlockInSubject,
  findSubjectById,
  getBlockRoute,
} from '../subjects/registry';

export function StudyBlockPage() {
  const { subjectId, blockId } = useParams();
  const [searchParams] = useSearchParams();
  const { data } = useApp();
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

  const activeBlock =
    findBlockInSubject(subject, blockId) ?? subject.blocks[0];

  const initialNoteId = searchParams.get('note') ?? undefined;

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
      {activeBlock ? (
        <BlockRenderer
          subjectId={subject.id}
          block={activeBlock}
          initialNoteId={initialNoteId}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          활성화된 학습 블록이 없습니다. 우측 상단의 블록 추가 버튼을 눌러 시작하세요.
        </div>
      )}

      <AddBlockModal
        open={addBlockOpen}
        onClose={() => setAddBlockOpen(false)}
        subjectId={subject.id}
      />
    </div>
  );
}
