import { useApp } from '../store/useApp';
import { useClock } from '../core/useClock';
import { addDaysToDateKey as add, getTodayKey } from '../core/date';
import type { Answer } from '../core/types';
export function Insights({ full = false }: { full?: boolean }) {
  const { data, setData } = useApp();
  const p = data.progress ?? {};
  const today = getTodayKey(new Date(useClock()));
  const answers = p.answers ?? [],
    sessions = p.sessions ?? [];
  const count = answers.filter(
    (a) => a.day === today && a.choice !== '미응답'
  ).length;
  const mins = sessions
    .filter((a) => a.day === today)
    .reduce((s, a) => s + a.minutes, 0);
  const goals = p.goals ?? [];
  const activity = data.economy.dailyActivity;
  const dates = Object.keys(activity)
    .filter((k) => activity[k] > 0)
    .sort();
  let best = 0,
    run = 0;
  dates.forEach((k, i) => {
    run = i && add(dates[i - 1], 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const rate = (list: Answer[]) =>
    list.length
      ? Math.round((100 * list.filter((a) => a.correct).length) / list.length)
      : null;
  const results = p.results?.slice(-20) ?? [];
  return (
    <section className="panel">
      <h3>오늘의 목표</h3>
      {[
        [mins, p.minutes, '분 집중'],
        [count, p.target, '문제'],
      ].map(([n, goal, label]) => (
        <span key={label} className="mr-4 inline-block">
          {n} / {goal || '미설정'} {label}{' '}
          {goal
            ? Math.min(100, Math.floor((100 * Number(n)) / Number(goal))) + '%'
            : ''}
        </span>
      ))}
      {goals.map((g, i) => {
        const days = (Date.parse(g.date) - Date.parse(today)) / 86400000;
        return (
          <p key={i}>
            {g.name} · D
            {days === 0 ? '-Day' : days > 0 ? '-' + days : '+' + -days}{' '}
            {days >= 0 &&
              ' · 하루 권장 ' + Math.ceil(g.count / Math.max(1, days)) + '문제'}
            <button
              onClick={() => {
                if (confirm('시험 목표를 삭제할까요?'))
                  setData((d) => ({
                    ...d,
                    progress: {
                      ...d.progress,
                      goals: goals.filter((_, j) => j !== i),
                    },
                  }));
              }}
            >
              삭제
            </button>
          </p>
        );
      })}
      <details>
        <summary>목표 설정 · 시험 추가</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const name = String(form.get('name')).trim(),
              date = String(form.get('date'));
            if (!!name !== !!date)
              return alert('시험명과 날짜를 함께 입력하세요.');
            setData((d) => ({
              ...d,
              progress: {
                ...d.progress,
                minutes: Number(form.get('minutes')),
                target: Number(form.get('target')),
                goals: name
                  ? [...goals, { name, date, count: Number(form.get('count')) }]
                  : goals,
              },
            }));
            e.currentTarget.reset();
          }}
        >
          <label>
            매일 집중(분)
            <input
              type="number"
              name="minutes"
              defaultValue={p.minutes}
              min="0"
              max="1440"
            />
          </label>
          <label>
            문제 수
            <input
              name="target"
              type="number"
              defaultValue={p.target}
              min="0"
            />
          </label>
          <p>
            <input name="name" placeholder="시험명" />
            <input aria-label="시험일" type="date" name="date" min={today} />
            <label>
              남은 문제
              <input name="count" type="number" min="0" />
            </label>
          </p>
          <button>목표 저장</button>
        </form>
      </details>
      {full && (
        <>
          <h3>학습 활동 · 최장 {best}일 연속</h3>
          {[1, 7, 30].map((n) => {
            const sum = (offset: number) =>
              Array.from(
                { length: n },
                (_, i) => activity[add(today, -offset - i)] ?? 0
              ).reduce((a, b) => a + b, 0);
            const current = sum(0),
              last = sum(n);
            return (
              <p key={n}>
                최근 {n}일 보상 활동 {current}회 · 이전 {last}회{' '}
                {last
                  ? '(' + Math.round(((current - last) * 100) / last) + '%)'
                  : ''}
              </p>
            );
          })}
          {[7, 30].map((n) => {
            const end = add(today, n);
            return (
              <p key={n}>
                내일부터 {n}일간 복습{' '}
                {
                  data.flashcards.filter(
                    (c) => c.nextReviewDate > today && c.nextReviewDate <= end
                  ).length
                }
                장
              </p>
            );
          })}
          <h3>완료한 집중 시간 · 퀴즈 정답률</h3>
          {data.subjects.map((s) => {
            const list = answers.filter((a) => a.subjectId === s.id);
            return (
              <div key={s.id}>
                {s.name} ·{' '}
                {sessions
                  .filter((a) => a.subjectId === s.id)
                  .reduce((n, a) => n + a.minutes, 0)}
                분 · {list.length ? rate(list) + '%' : '풀이 없음'}
                {s.blocks
                  .filter((b) => b.type === 'quiz')
                  .map((b) => {
                    const value = rate(list.filter((a) => a.blockId === b.id));
                    return (
                      value !== null && (
                        <p key={b.id}>
                          {b.title} {value}% {value < 60 && ' · 취약 단원'}
                        </p>
                      )
                    );
                  })}
              </div>
            );
          })}
          <h3>최근 모의시험 점수</h3>
          {!results.length && '시험을 제출하면 점수가 표시됩니다.'}
          <div className="flex items-end gap-2 overflow-auto">
            {results.map((r, i) => (
              <div className="text-xs" key={i}>
                {r.score}
                <div
                  className="w-6 rounded-t bg-slate-500"
                  style={{ height: r.score + 1 }}
                />
                {r.day.slice(5)}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
