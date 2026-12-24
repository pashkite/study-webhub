import { useState, type FormEvent } from 'react';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { useApp } from '../../store/AppContext';

const CHOICE_COUNT = 4;
const MIN_CHOICES = 2;
const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none';

interface AddQuestionModalProps {
  open: boolean;
  onClose: () => void;
  subjectId: string;
  blockId: string;
}

export function AddQuestionModal({
  open,
  onClose,
  subjectId,
  blockId,
}: AddQuestionModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="퀴즈 문제 추가"
      description={`보기를 ${MIN_CHOICES}개 이상 입력하고 정답을 선택해 주세요.`}
    >
      {/* ModalDialog는 열려 있을 때만 내용을 그리므로 열 때마다 빈 양식으로 시작합니다. */}
      <QuestionForm onClose={onClose} subjectId={subjectId} blockId={blockId} />
    </ModalDialog>
  );
}

function QuestionForm({
  onClose,
  subjectId,
  blockId,
}: Omit<AddQuestionModalProps, 'open'>) {
  const { addQuizQuestion } = useApp();
  const [prompt, setPrompt] = useState('');
  const [choices, setChoices] = useState<string[]>(() =>
    Array(CHOICE_COUNT).fill('')
  );
  const [answer, setAnswer] = useState(0);
  const [explanation, setExplanation] = useState('');

  const filledCount = choices.filter((c) => c.trim()).length;
  const canSubmit =
    prompt.trim() !== '' &&
    filledCount >= MIN_CHOICES &&
    choices[answer].trim() !== '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    addQuizQuestion({
      subjectId,
      blockId,
      prompt: prompt.trim(),
      choices: choices.map((c) => c.trim()).filter(Boolean),
      // 빈 보기를 빼면 정답 위치가 앞으로 당겨질 수 있습니다.
      answerIndex: choices.slice(0, answer).filter((c) => c.trim()).length,
      explanation: explanation.trim() || undefined,
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="quiz-prompt"
          className="mb-1 block text-xs font-medium text-slate-600"
        >
          문제 *
        </label>
        <textarea
          id="quiz-prompt"
          rows={2}
          required
          autoFocus
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className={`${INPUT_CLASS} resize-none`}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs font-medium text-slate-600">
          보기와 정답 *
        </legend>
        {choices.map((choice, idx) => (
          <div key={idx} className="flex items-center gap-2.5">
            <input
              type="radio"
              name="quiz-answer"
              checked={answer === idx}
              onChange={() => setAnswer(idx)}
              aria-label={`보기 ${idx + 1}을 정답으로 선택`}
              className="h-4 w-4 shrink-0 accent-slate-800"
            />
            <input
              type="text"
              value={choice}
              onChange={(e) =>
                setChoices((prev) =>
                  prev.map((c, i) => (i === idx ? e.target.value : c))
                )
              }
              aria-label={`보기 ${idx + 1}`}
              placeholder={`보기 ${idx + 1}`}
              className={INPUT_CLASS}
            />
          </div>
        ))}
      </fieldset>

      <div>
        <label
          htmlFor="quiz-explanation"
          className="mb-1 block text-xs font-medium text-slate-600"
        >
          해설 (선택)
        </label>
        <input
          id="quiz-explanation"
          type="text"
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          className={INPUT_CLASS}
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
          disabled={!canSubmit}
          className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          문제 저장
        </button>
      </div>
    </form>
  );
}
