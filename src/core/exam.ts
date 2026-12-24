import { earnStudyReward } from './economy';
import type { QuizQuestion, Answer, StudyAppData, Exam } from './types';
import { getTodayKey } from './date';
export function shuffled<T>(items: T[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function mix(q: QuizQuestion) {
  const order = shuffled(q.choices.map((_, i) => i));
  return {
    ...q,
    choices: order.map((i) => q.choices[i]),
    answerIndex: order.indexOf(q.answerIndex),
  };
}
export function answer(
  q: QuizQuestion,
  i: number,
  day = getTodayKey()
): Answer {
  const { id, subjectId, blockId } = q;
  return {
    id,
    subjectId,
    blockId,
    day,
    choice: q.choices[i] ?? '미응답',
    correct: q.answerIndex === i,
  };
}
export function mistakes(answers: Answer[]) {
  const map = new Map<
    string,
    { count: number; streak: number; last: Answer }
  >();
  for (const a of answers) {
    const old = map.get(a.id);
    if (!a.correct)
      map.set(a.id, { count: (old?.count ?? 0) + 1, streak: 0, last: a });
    else if (old) old.streak++;
  }
  return map;
}
export function submit(d: StudyAppData, e: Exam) {
  if (d.progress?.exam !== e) return d;
  const day = getTodayKey(new Date(Math.min(e.end, Date.now())));
  const answers = e.questions.map((q, i) => answer(q, e.picks[i], day));
  const { subjectId, blockId } = answers[0];
  const score = Math.round(
    (100 * answers.filter((a) => a.correct).length) / answers.length
  );
  const result = {
    subjectId,
    blockId,
    day,
    score,
    seconds: Math.max(
      0,
      Math.floor((Math.min(Date.now(), e.end) - e.start) / 1000)
    ),
  };
  const economy = e.picks.every((i) => i >= 0)
    ? earnStudyReward(
        d.economy,
        { type: 'quiz_complete', entityId: subjectId + ':' + blockId },
        day
      ).nextState
    : d.economy;
  return {
    ...d,
    economy,
    progress: {
      ...d.progress,
      exam: undefined,
      answers: [...(d.progress.answers ?? []), ...answers],
      results: [...(d.progress.results ?? []), result],
    },
  };
}
