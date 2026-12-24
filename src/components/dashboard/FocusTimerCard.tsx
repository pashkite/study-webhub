import { RotateCcw } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { getTodayKey } from '../../core/date';
import { useApp } from '../../store/useApp';

const POMODORO_SECONDS = 25 * 60;

export function FocusTimerCard() {
  const { data, completePomodoroSession } = useApp();
  const [secondsLeft, setSecondsLeft] = useState(POMODORO_SECONDS);
  const [running, setRunning] = useState(false);

  const [subject, setSubject] = useState(data.subjects[0]?.id ?? '');
  const deadline = useRef(0);
  const today = getTodayKey();
  const sessionsToday =
    data.economy.lastPomodoroDate === today
      ? data.economy.pomodoroSessionsToday
      : 0;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const left = Math.ceil((deadline.current - Date.now()) / 1000);
      if (left > 0) setSecondsLeft(left);
      else if (deadline.current) {
        deadline.current = 0;
        setRunning(false);
        setSecondsLeft(POMODORO_SECONDS);
        completePomodoroSession(subject);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running, completePomodoroSession, subject]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">집중 타이머</h2>
        {secondsLeft !== POMODORO_SECONDS && (
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(POMODORO_SECONDS);
            }}
            aria-label="타이머 초기화"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <select
        aria-label="집중 과목"
        disabled={running || secondsLeft !== POMODORO_SECONDS}
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
      >
        <option value="">전체</option>
        {data.subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <p className="mt-3 text-center text-3xl font-bold tracking-tight tabular-nums text-slate-900">
        {mins}:{secs}
      </p>

      <div className="mt-3.5 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            deadline.current = Date.now() + secondsLeft * 1000;
            setRunning(true);
          }}
          disabled={running}
          className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-900 disabled:opacity-45"
        >
          시작
        </button>
        <button
          type="button"
          onClick={() => setRunning(false)}
          disabled={!running}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45"
        >
          일시정지
        </button>
      </div>

      <div className="mt-3.5 flex items-center justify-center gap-2">
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
          뽀모도로
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-500">
          {sessionsToday}세션
        </span>
      </div>
    </section>
  );
}
