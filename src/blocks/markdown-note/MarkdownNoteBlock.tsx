import { Eye, FileText, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatRelativeTimeKo } from '../../core/date';
import type { NoteItem } from '../../core/types';
import { useApp } from '../../store/AppContext';
import { renderMarkdownBlocks } from './markdownParser';

export interface MarkdownNoteBlockProps {
  subjectId: string;
  blockId: string;
  initialNoteId?: string;
}

export function MarkdownNoteBlock({
  subjectId,
  blockId,
  initialNoteId,
}: MarkdownNoteBlockProps) {
  const { data, saveNote, editNote, deleteNote, requestConfirm } = useApp();

  const blockNotes = useMemo(
    () =>
      data.notes
        .filter((n) => n.subjectId === subjectId && n.blockId === blockId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [data.notes, subjectId, blockId]
  );

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    initialNoteId ?? blockNotes[0]?.id ?? null
  );
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('preview');

  const selectedNote = useMemo(
    () => blockNotes.find((n) => n.id === selectedNoteId) ?? null,
    [blockNotes, selectedNoteId]
  );

  useEffect(() => {
    if (initialNoteId) setSelectedNoteId(initialNoteId);
  }, [initialNoteId]);

  useEffect(() => {
    if (selectedNoteId && !blockNotes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(blockNotes[0]?.id ?? null);
    }
  }, [blockNotes, selectedNoteId]);

  const handleCreateNew = () => {
    const created = saveNote({
      subjectId,
      blockId,
      title: '새 학습 노트',
      content: '# 핵심 요약\n\n- 오늘 배운 표현이나 문법을 정리해 보세요.\n',
    });
    setSelectedNoteId(created.id);
    setViewMode('edit');
  };

  const handleSave = () => {
    if (!selectedNote) return;
    saveNote({
      id: selectedNote.id,
      subjectId,
      blockId,
      title: selectedNote.title,
      content: selectedNote.content,
    });
  };

  const handleDelete = async (note: NoteItem) => {
    const confirmed = await requestConfirm({
      title: '노트를 삭제할까요?',
      message: `'${note.title.trim() || '제목 없는 노트'}' 노트가 삭제되며 되돌릴 수 없습니다.`,
      confirmLabel: '삭제',
    });
    // 삭제된 노트가 선택되어 있으면 위 effect가 다음 노트를 선택합니다.
    if (confirmed) deleteNote(note.id);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Note List */}
      <aside className="rounded-2xl border border-slate-200 bg-white p-3 lg:col-span-4">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-slate-600">
            노트 목록 ({blockNotes.length})
          </span>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
            새 노트
          </button>
        </div>

        {blockNotes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            작성된 노트가 없습니다.
          </div>
        ) : (
          <ul className="space-y-1">
            {blockNotes.map((note) => {
              const active = note.id === selectedNote?.id;
              return (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedNoteId(note.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {note.title.trim() || '제목 없는 노트'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatRelativeTimeKo(note.updatedAt)}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      {/* Editor / Preview Pane */}
      <section className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white lg:col-span-8">
        {!selectedNote ? (
          <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              선택된 노트가 없습니다.
            </p>
            <button
              type="button"
              onClick={handleCreateNew}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-900"
            >
              <Plus className="h-3.5 w-3.5" />
              첫 노트 작성하기
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('edit')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                    viewMode === 'edit'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Pencil className="h-3 w-3" />
                  편집
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                    viewMode === 'preview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  미리보기
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">
                  자동 저장 · {formatRelativeTimeKo(selectedNote.updatedAt)}
                </span>
                <button
                  type="button"
                  onClick={handleSave}
                  title="입력한 내용은 자동으로 저장됩니다"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  저장
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(selectedNote)}
                  aria-label="노트 삭제"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-5">
              {viewMode === 'edit' ? (
                <div className="flex h-full flex-col gap-3">
                  <input
                    type="text"
                    value={selectedNote.title}
                    onChange={(e) =>
                      editNote(selectedNote.id, { title: e.target.value })
                    }
                    placeholder="노트 제목"
                    className="w-full border-b border-slate-100 pb-2 text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:border-slate-300 focus:outline-none"
                  />
                  <textarea
                    value={selectedNote.content}
                    onChange={(e) =>
                      editNote(selectedNote.id, { content: e.target.value })
                    }
                    placeholder="# 제목&#10;- 마크다운으로 학습 내용을 자유롭게 정리하세요."
                    className="min-h-[300px] w-full flex-1 resize-y font-mono text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <h2 className="mb-4 text-xl font-bold text-slate-900">
                    {selectedNote.title.trim() || '제목 없는 노트'}
                  </h2>
                  <div>{renderMarkdownBlocks(selectedNote.content)}</div>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
