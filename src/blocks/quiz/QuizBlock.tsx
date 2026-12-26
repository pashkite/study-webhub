import { answer } from '../../core/exam';
import { ExamPanel } from './ExamPanel';
import {
  CheckCircle2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { QuizQuestion } from '../../core/types';
import { useApp } from '../../store/useApp';
import { AddQuestionModal } from './AddQuestionModal';

export interface QuizBlockProps {
  subjectId: string;
  blockId: string;
}

export function QuizBlock({ subjectId, blockId }: QuizBlockProps) {
  const { data, deleteQuizQuestion, requestConfirm } = useApp();
  const [mode, setMode] = useState<'play' | 'list'>('play');
  const [limit, show] = useState(100);
  const [addOpen, setAddOpen] = useState(false);

  const questions = useMemo(
    () =>
      data.quizQuestions.filter(
        (q) => q.subjectId === subjectId && q.blockId === blockId
      ),
    [data.quizQuestions, subjectId, blockId]
  );

  const handleDelete = async (question: QuizQuestion) => {
    const confirmed = await requestConfirm({
      title: '문제를 삭제할까요?',
      message: `'${question.prompt}' 문제가 삭제되며 되돌릴 수 없습니다.`,
      confirmLabel: '삭제',
    });
    if (confirmed) deleteQuizQuestion(question.id);
  };

  const tabClass = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
      active
        ? 'bg-white text-slate-900 shadow-xs'
        : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <div className="space-y-5">
      <ExamPanel questions={questions} />
      {!data.progress?.exam && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('play')}
              className={tabClass(mode === 'play')}
            >
              퀴즈 풀기
            </button>
            <button
              type="button"
              onClick={() => setMode('list')}
              className={tabClass(mode === 'list')}
            >
              전체 문제 ({questions.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
            문제 추가
          </button>
        </div>
      )}

      {data.progress?.exam ? null : questions.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            아직 등록된 문제가 없습니다.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            문제 추가 버튼을 눌러 객관식 문제를 만들어 보세요.
          </p>
        </div>
      ) : mode === 'play' ? (
        // 문제 구성이 바뀌면 처음부터 다시 풉니다.
        <QuizPlayer
          key={questions.map((q) => q.id).join('|')}
          subjectId={subjectId}
          blockId={blockId}
          questions={questions}
        />
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {questions.slice(0, limit).map((question) => (
            <li
              key={question.id}
              className="flex items-center justify-between gap-4 px-4 py-3.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  {question.prompt}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  정답: {question.choices[question.answerIndex]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(question)}
                aria-label={`${question.prompt} 삭제`}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
          {questions.length > limit && (
            <li>
              <button onClick={() => show(limit + 100)}>100문제 더 보기</button>
            </li>
          )}
        </ul>
      )}

      <AddQuestionModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        subjectId={subjectId}
        blockId={blockId}
      />
    </div>
  );
}

function QuizPlayer({
  subjectId,
  blockId,
  questions,
}: QuizBlockProps & { questions: QuizQuestion[] }) {
  const { data, setData, recordQuizResult } = useApp();
  const blockRecord = data.quizRecords[`${subjectId}:${blockId}`];

  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[index];

  const handleSelect = (choiceIndex: number) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(choiceIndex);
    setData((d) => ({
      ...d,
      progress: {
        ...d.progress,
        answers: [
          ...(d.progress?.answers ?? []),
          answer(currentQuestion, choiceIndex),
        ],
      },
    }));
    if (choiceIndex === currentQuestion.answerIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    const isLast = index + 1 >= questions.length;
    if (isLast) {
      const finalScore = Math.round((correctCount / questions.length) * 100);
      setFinished(true);
      recordQuizResult(subjectId, blockId, finalScore);
    } else {
      setIndex((i) => i + 1);
      setSelectedChoice(null);
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setSelectedChoice(null);
    setCorrectCount(0);
    setFinished(false);
  };

  if (finished) {
    const score = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-xs font-medium text-slate-500">퀴즈 완료</p>
        <p className="mt-2 text-4xl font-bold tabular-nums text-slate-900">
          {score}점
        </p>
        <p className="mt-1 text-sm text-slate-600">
          총 {questions.length}문제 중 {correctCount}문제 정답
        </p>
        <button
          type="button"
          onClick={handleRestart}
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-900"
        >
          <RotateCcw className="h-4 w-4" />
          다시 풀기
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums font-medium">
          문제 {index + 1} / {questions.length}
        </span>
        {blockRecord && <span>최근 기록: {blockRecord.lastScore}점</span>}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">
          {currentQuestion.prompt}
        </h2>

        <div className="mt-5 space-y-2.5">
          {currentQuestion.choices.map((choice, cIdx) => {
            const answered = selectedChoice !== null;
            const isSelected = selectedChoice === cIdx;
            const isCorrect = cIdx === currentQuestion.answerIndex;

            let style =
              'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50';
            if (answered) {
              if (isCorrect) {
                style = 'border-emerald-300 bg-emerald-50 text-emerald-900';
              } else if (isSelected) {
                style = 'border-rose-300 bg-rose-50 text-rose-900';
              } else {
                style = 'border-slate-100 bg-slate-50/50 text-slate-400';
              }
            }

            return (
              <button
                key={cIdx}
                type="button"
                disabled={answered}
                onClick={() => handleSelect(cIdx)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${style}`}
              >
                <span>
                  <span className="mr-2.5 text-xs text-slate-400">
                    {cIdx + 1}.
                  </span>
                  {choice}
                </span>
                {answered && isCorrect && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                )}
                {answered && isSelected && !isCorrect && (
                  <XCircle className="h-4 w-4 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {selectedChoice !== null && (
          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
            {currentQuestion.explanation && (
              <p className="text-xs leading-relaxed text-slate-600">
                {currentQuestion.explanation}
              </p>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="w-full rounded-xl bg-slate-800 py-2.5 text-sm font-medium text-white hover:bg-slate-900"
            >
              {index + 1 >= questions.length ? '결과 확인' : '다음 문제'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
