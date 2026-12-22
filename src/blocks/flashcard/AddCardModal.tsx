import { useEffect, useState, type FormEvent } from 'react';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { useApp } from '../../store/AppContext';

interface AddCardModalProps {
  open: boolean;
  onClose: () => void;
  defaultSubjectId?: string;
  defaultBlockId?: string;
}

export function AddCardModal({
  open,
  onClose,
  defaultSubjectId,
  defaultBlockId,
}: AddCardModalProps) {
  const { data, addFlashcard } = useApp();

  const flashcardSubjects = data.subjects.filter((s) =>
    s.blocks.some((b) => b.type === 'flashcard')
  );

  const resolveInitialSubject = () =>
    defaultSubjectId &&
    flashcardSubjects.some((s) => s.id === defaultSubjectId)
      ? defaultSubjectId
      : flashcardSubjects[0]?.id ?? '';

  const [subjectId, setSubjectId] = useState(resolveInitialSubject);
  const [blockId, setBlockId] = useState(defaultBlockId ?? '');
  const [front, setFront] = useState('');
  const [reading, setReading] = useState('');
  const [back, setBack] = useState('');
  const [example, setExample] = useState('');

  useEffect(() => {
    if (!open) return;
    const nextSubjectId = resolveInitialSubject();
    setSubjectId(nextSubjectId);
    const subj = data.subjects.find((s) => s.id === nextSubjectId);
    const matchingBlock =
      defaultBlockId &&
      subj?.blocks.some((b) => b.id === defaultBlockId && b.type === 'flashcard')
        ? defaultBlockId
        : subj?.blocks.find((b) => b.type === 'flashcard')?.id ?? '';
    setBlockId(matchingBlock);
    setFront('');
    setReading('');
    setBack('');
    setExample('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultSubjectId, defaultBlockId]);

  const currentSubject = data.subjects.find((s) => s.id === subjectId);
  const flashcardBlocks =
    currentSubject?.blocks.filter((b) => b.type === 'flashcard') ?? [];

  const handleSubjectChange = (nextId: string) => {
    setSubjectId(nextId);
    const subj = data.subjects.find((s) => s.id === nextId);
    const firstBlock = subj?.blocks.find((b) => b.type === 'flashcard');
    setBlockId(firstBlock?.id ?? '');
  };

  const readingLabel =
    currentSubject?.languageHint === 'ja'
      ? '후리가나 (선택)'
      : currentSubject?.languageHint === 'en'
        ? '발음기호 (선택)'
        : '발음 / 읽기 (선택)';

  const readingPlaceholder =
    currentSubject?.languageHint === 'ja'
      ? '예: けいけん'
      : currentSubject?.languageHint === 'en'
        ? '예: /juːˈbɪk.wɪ.təs/'
        : '발음이나 보조 표기';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subjectId || !blockId || !front.trim() || !back.trim()) return;
    addFlashcard({
      subjectId,
      blockId,
      front,
      reading,
      back,
      example,
    });
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="새 단어 카드 추가"
      description="추가한 카드는 오늘의 복습 대기열에 바로 등록됩니다."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              과목
            </label>
            <select
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {flashcardSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              플래시카드 블록
            </label>
            <select
              value={blockId}
              onChange={(e) => setBlockId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {flashcardBlocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            앞면 (단어 · 한자 · 표현) *
          </label>
          <input
            type="text"
            required
            autoFocus
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder={
              currentSubject?.languageHint === 'ja' ? '예: 経験' : '예: pragmatic'
            }
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {readingLabel}
          </label>
          <input
            type="text"
            value={reading}
            onChange={(e) => setReading(e.target.value)}
            placeholder={readingPlaceholder}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            뒷면 (뜻 · 해설) *
          </label>
          <input
            type="text"
            required
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="예: 실용적인, 현실적인"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            예문 (선택)
          </label>
          <textarea
            rows={2}
            value={example}
            onChange={(e) => setExample(e.target.value)}
            placeholder="문맥을 기억할 수 있는 짧은 예문"
            className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!front.trim() || !back.trim() || !blockId}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            카드 저장
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
