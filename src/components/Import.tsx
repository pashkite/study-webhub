import { useEffect, useRef, useState } from 'react';
import { getTodayKey } from '../core/date';
import { useApp } from '../store/useApp';
import type { preview } from '../lib/rows';
export function Import({
  subjectId,
  blockId,
  quiz,
}: {
  subjectId: string;
  blockId: string;
  quiz: boolean;
}) {
  const { data, setData } = useApp();
  const [result, set] = useState<ReturnType<typeof preview>>();
  const [loading, busy] = useState(false);
  const worker = useRef<Worker | null>(null);
  const source = useRef(data);
  useEffect(() => () => worker.current?.terminate(), []);
  const sample = quiz
    ? '문제,해설,정답번호,보기1,보기2,보기3,보기4\n1+1,덧셈,2,1,2,3,4'
    : '앞면,뜻,읽기,예문\n猫,고양이,ねこ,猫です';
  const cancel = () => {
    worker.current?.terminate();
    set(undefined);
    busy(false);
  };
  const apply = () => {
    if (!result) return;
    if (source.current !== data)
      return alert('기록이 변경되었습니다. 파일을 다시 선택하세요.');
    const base = () => ({ subjectId, blockId, id: crypto.randomUUID() });
    setData((d) =>
      quiz
        ? {
            ...d,
            quizQuestions: d.quizQuestions.concat(
              result.valid.map(([prompt, explanation, n, ...options]) => ({
                ...base(),
                prompt,
                explanation,
                answerIndex: Number(n) - 1,
                choices: options.slice(0, 4).filter(Boolean),
              }))
            ),
          }
        : {
            ...d,
            flashcards: d.flashcards.concat(
              result.valid.map(([front, back, reading, example]) => ({
                ...base(),
                front,
                back,
                reading,
                example,
                reviewCount: 0,
                intervalDays: 0,
                nextReviewDate: getTodayKey(),
                createdAt: new Date().toISOString(),
              }))
            ),
          }
    );
    cancel();
  };
  return (
    <details className="panel">
      <summary>CSV · XLSX 가져오기</summary>
      <a
        download="template.csv"
        href={
          'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + sample)
        }
      >
        예제 양식 다운로드
      </a>
      <p>첫 행은 제목입니다. {sample.split('\n')[0]} 순서로 입력하세요.</p>
      <input
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          e.target.value = '';
          cancel();
          busy(true);
          source.current = data;
          const w = new Worker(
            new URL('../lib/import.worker.ts', import.meta.url),
            { type: 'module' }
          );
          worker.current = w;
          const same = (i: { subjectId: string; blockId: string }) =>
            i.subjectId === subjectId && i.blockId === blockId;
          w.onmessage = (e) => {
            busy(false);
            set(e.data);
            w.terminate();
          };
          w.onerror = () => {
            cancel();
            alert('파일 분석에 실패했습니다.');
          };
          w.postMessage({
            file,
            quiz,
            existing: quiz
              ? data.quizQuestions.filter(same).map((q) => q.prompt)
              : data.flashcards.filter(same).map((c) => c.front),
          });
        }}
      />
      {loading && '분석 중…'}
      {result && (
        <>
          <pre className="max-h-44 overflow-auto">
            {result.errors.join('\n')}
            {'\n'}
            {result.valid
              .slice(0, 10)
              .map((r) => r.join(' · '))
              .join('\n')}
          </pre>
          <button disabled={!result.valid.length} onClick={apply}>
            {result.valid.length}개 추가
          </button>
        </>
      )}
      {(loading || result) && <button onClick={cancel}>취소</button>}
    </details>
  );
}
