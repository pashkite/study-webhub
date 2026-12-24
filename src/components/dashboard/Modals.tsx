import { useEffect, useState, type FormEvent } from 'react';
import type { BlockType } from '../../core/types';
import { useApp } from '../../store/AppContext';
import {
  BLOCK_TYPE_REGISTRY,
  LANGUAGE_REGISTRY,
  SUBJECT_COLOR_PRESETS,
  type LanguageHint,
} from '../../subjects/registry';
import { ModalDialog } from '../ui/ModalDialog';

export function AddSubjectModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { addSubject } = useApp();
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SUBJECT_COLOR_PRESETS[2]);
  const [languageHint, setLanguageHint] = useState<LanguageHint>('general');

  useEffect(() => {
    if (!open) return;
    setName('');
    setColor(SUBJECT_COLOR_PRESETS[2]);
    setLanguageHint('general');
  }, [open]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSubject({ name, color, languageHint });
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="새 과목 추가"
      description="과목을 등록하면 사이드바, 홈 모듈, 전용 라우트가 자동으로 생성됩니다."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            과목명 *
          </label>
          <input
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 중국어, CS 면접, 한국사"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">
            대표 색상
          </label>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setColor(preset)}
                aria-label={`색상 ${preset}`}
                className={`h-7 w-7 rounded-full transition-transform ${
                  color === preset
                    ? 'scale-110 ring-2 ring-slate-900 ring-offset-2'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: preset }}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            발음 / 읽기 표기 유형
          </label>
          <select
            value={languageHint}
            onChange={(e) =>
              setLanguageHint(e.target.value as LanguageHint)
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
          >
            {Object.entries(LANGUAGE_REGISTRY).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.optionLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-40"
          >
            과목 추가
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

export function AddBlockModal({
  open,
  onClose,
  subjectId,
}: {
  open: boolean;
  onClose: () => void;
  subjectId: string | null;
}) {
  const { data, addBlockToSubject } = useApp();
  const subject = data.subjects.find((s) => s.id === subjectId);

  const [type, setType] = useState<BlockType>('flashcard');
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (!open) return;
    setType('flashcard');
    setTitle('');
  }, [open, subjectId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subjectId) return;
    addBlockToSubject({
      subjectId,
      type,
      title: title.trim() || BLOCK_TYPE_REGISTRY[type].defaultTitle,
    });
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={subject ? `${subject.name} · 학습 블록 추가` : '학습 블록 추가'}
      description="과목과 독립적으로 동작하는 학습 도구 모듈을 추가합니다."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600">
            블록 유형
          </label>
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(BLOCK_TYPE_REGISTRY) as BlockType[]).map((key) => {
              const meta = BLOCK_TYPE_REGISTRY[key];
              const selected = type === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-slate-800 bg-slate-50'
                      : 'border-slate-200 hover:bg-slate-50/70'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {meta.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {meta.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            블록 이름
          </label>
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={BLOCK_TYPE_REGISTRY[type].defaultTitle}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="submit"
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
          >
            블록 추가
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
