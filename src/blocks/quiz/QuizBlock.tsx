import { CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../store/AppContext';

export interface QuizBlockProps {
  subjectId: string;
  blockId: string;
}

export function QuizBlock({ subjectId, blockId }: QuizBlockProps) {
  const { data, recordQuizResult } = useApp();

  const questions = useMemo(
    () =>
      data.quizQuestions.filter(
        (q) => q.subjectId === subjectId && q.blockId === blockId
      ),
    [data.quizQuestions, subjectId, blockId]
  );

  const blockRecord = data.quizRecords[`${subjectId}:${blockId}`];

  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  if (questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <Sparkles className="mx-auto h-7 w-7 text-slate-400" />
        <p className="mt-3 text-sm font-semibold text-slate-800">
          객관식 퀴즈 모듈 준비됨
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          이 블록은 추후 문제 은행 및 AI 자동 생성 퀴즈로 확장할 수 있는 스켈레톤입니다.
          <br />
          일본어 과목의 <strong>읽기 퀴즈</strong>에서 실제 동작을 바로 체험해 볼 수 있습니다.
        </p>
      </div>
    );
  }

  const currentQuestion = questions[index];

  const handleSelect = (choiceIndex: number) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(choiceIndex);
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
        {blockRecord && (
          <span>최근 기록: {blockRecord.lastScore}점</span>
        )}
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
