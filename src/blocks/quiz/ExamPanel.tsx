import { useState, useEffect } from 'react';
import { useApp } from '../../store/useApp';
import { useClock } from '../../core/useClock';
import { mistakes, shuffled, mix, submit } from '../../core/exam';
import type { Exam, QuizQuestion } from '../../core/types';

export function ExamPanel({ questions }: { questions: QuizQuestion[] }) {
  const { data, setData } = useApp();
  const exam = data.progress?.exam;
  const [filter, set] = useState('오답');
  const [search, find] = useState('');
  const [sort, order] = useState(false);
  const [limit, show] = useState(100);
  const wrong = mistakes(data.progress?.answers ?? []);
  const list = questions
    .filter((q) => {
      const m = wrong.get(q.id);
      return (
        m &&
        q.prompt.toLowerCase().includes(search.toLowerCase()) &&
        m.streak >= 2 === (filter === '숙달')
      );
    })
    .sort((a, b) => {
      const l = wrong.get(a.id)!,
        r = wrong.get(b.id)!;
      return sort ? r.count - l.count : r.last.day.localeCompare(l.last.day);
    });
  const results = data.progress?.results ?? [];
  if (exam) return <Running exam={exam} />;
  return (
    <details open={!!results.length} className="panel">
      <summary>
        모의시험 · 오답노트 ({list.length}){' '}
        {results.length > 0 && ' · 최근 ' + results.at(-1)?.score + '점'}
      </summary>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const pool = form.has('wrong') ? list : questions;
          if (!pool.length) return alert('출제할 문제가 없습니다.');
          const selected = (form.has('random') ? shuffled(pool) : pool).slice(
            0,
            Number(form.get('count'))
          );
          const start = Date.now();
          const exam = {
            start,
            end: start + 60000 * Number(form.get('minutes')),
            questions: form.has('mix') ? selected.map(mix) : selected,
            index: 0,
            picks: selected.map(() => -1),
            flags: selected.map(() => false),
          };
          setData((d) => ({ ...d, progress: { ...d.progress, exam } }));
        }}
      >
        <label>
          최대 문항{' '}
          <input
            type="number"
            name="count"
            min="1"
            required
            defaultValue="20"
          />
        </label>
        <label>
          제한(분){' '}
          <input
            name="minutes"
            type="number"
            required
            min="1"
            max="600"
            defaultValue="30"
          />
        </label>
        <label>
          <input name="random" type="checkbox" /> 문제 섞기
        </label>
        <label>
          <input name="mix" type="checkbox" /> 선택지 섞기
        </label>
        <label>
          <input name="wrong" type="checkbox" /> 아래 목록만 재시험
        </label>
        <button>시험 시작</button>
      </form>
      {results.slice(-5).map((r, i) => (
        <p key={i}>
          {r.day} · {r.subjectId} / {r.blockId} · {r.score}점 ({r.score}%) ·{' '}
          {r.seconds}초
        </p>
      ))}
      <input
        placeholder="오답 검색"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <select aria-label="숙달 여부" onChange={(e) => set(e.target.value)}>
        <option>오답</option>
        <option>숙달</option>
      </select>
      <button type="button" onClick={() => order(!sort)}>
        {sort ? '횟수순' : '최근순'}
      </button>
      {!list.length && (
        <p>해당 기록이 없습니다. 연속 두 번 맞히면 숙달로 이동합니다.</p>
      )}
      {list.slice(0, limit).map((q) => {
        const m = wrong.get(q.id)!;
        return (
          <p key={q.id}>
            {q.prompt} · {m.count}회 ({m.last.day}) · 선택 {m.last.choice} /
            정답 {q.choices[q.answerIndex]} · {q.explanation}
          </p>
        );
      })}
      {list.length > limit && (
        <button onClick={() => show(limit + 100)}>오답 100개 더 보기</button>
      )}
    </details>
  );
}
function Running({ exam: e }: { exam: Exam }) {
  const { setData } = useApp();
  const now = useClock(1000);
  const q = e.questions[e.index];
  const patch = (change: Partial<Exam>) =>
    setData((d) =>
      Date.now() >= e.end
        ? submit(d, e)
        : d.progress?.exam === e
          ? { ...d, progress: { ...d.progress, exam: { ...e, ...change } } }
          : d
    );
  useEffect(() => {
    if (now >= e.end) setData((d) => submit(d, e));
  }, [now, e, setData]);
  return (
    <section className="panel">
      <h3>
        모의시험 · {Math.max(0, Math.ceil((e.end - now) / 1000))}초 남음 · 자동
        저장
      </h3>
      {e.questions.map((question, index) => (
        <button
          key={question.id}
          aria-pressed={index === e.index}
          onClick={() => patch({ index })}
        >
          {index + 1}
          {e.flags[index] ? '★' : ''}
          {e.picks[index] >= 0 ? ' ✓' : ''}
        </button>
      ))}
      <p>
        {e.index + 1}. {q.prompt}
      </p>
      {q.choices.map((choice, i) => (
        <button
          key={i}
          aria-pressed={e.picks[e.index] === i}
          onClick={() =>
            patch({ picks: e.picks.map((p, j) => (j === e.index ? i : p)) })
          }
        >
          {choice}
        </button>
      ))}
      <p>
        <button
          onClick={() =>
            patch({ flags: e.flags.map((f, i) => (i === e.index ? !f : f)) })
          }
        >
          나중에 풀기 표시 전환
        </button>
        <button
          onClick={() => patch({ index: (e.index + 1) % e.questions.length })}
        >
          다음
        </button>
        <button
          onClick={() => {
            if (confirm('미응답은 오답으로 처리됩니다. 제출할까요?'))
              setData((d) => submit(d, e));
          }}
        >
          제출
        </button>
      </p>
    </section>
  );
}
