import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/useApp';
import { useClock } from '../core/useClock';
import { getDueCards } from '../core/srs';
import { getBlockRoute } from '../subjects/registry';
type Theme = 'light' | 'dark' | 'system';
export function Preferences() {
  const { data, setData } = useApp();
  const [query, set] = useState('');
  const [notice, message] = useState('');
  const now = useClock(60000);
  const theme = data.profile.theme ?? 'system';
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme:dark)');
    const update = () =>
      document.documentElement.classList.toggle(
        'dark',
        theme === 'dark' || (theme === 'system' && media.matches)
      );
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [theme]);
  const [enabled, enable] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const n = getDueCards(data.flashcards).length;
    if (!n) return;
    const title = '복습할 카드 ' + n + '장';
    const send = async () => {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.active) await reg.showNotification(title, { tag: 'review' });
      else new Notification(title);
    };
    void send().then(
      () => {
        enable(false);
        message('복습 알림을 보냈습니다.');
      },
      () => {
        enable(false);
        message('이 환경에서는 알림을 전송할 수 없습니다.');
      }
    );
  }, [enabled, now, data.flashcards]);
  const key = query.trim().toLowerCase();
  const matches = key
    ? [
        ...data.subjects.map((s) => [s.name, '/study/' + s.id]),
        ...data.flashcards.map((c) => [
          c.front + ' · ' + c.back,
          getBlockRoute(c.subjectId, c.blockId),
        ]),
        ...data.notes.map((c) => [
          c.title + ' ' + c.content,
          getBlockRoute(c.subjectId, c.blockId) +
            '?note=' +
            encodeURIComponent(c.id),
        ]),
        ...data.quizQuestions.map((c) => [
          c.prompt,
          getBlockRoute(c.subjectId, c.blockId),
        ]),
      ]
        .filter(([text]) => text.toLowerCase().includes(key))
        .slice(0, 30)
    : [];
  return (
    <details className="panel">
      <summary>통합 검색 · 화면 · 복습 알림</summary>
      <input
        type="search"
        placeholder="과목, 카드, 노트, 문제"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {key && !matches.length && '검색 결과 없음'}
      {matches.map(([text, url], i) => (
        <Link className="block truncate" to={url} key={i}>
          {text}
        </Link>
      ))}
      <label>
        화면
        <select
          value={theme}
          onChange={(e) => {
            const theme = e.target.value as Theme;
            setData((d) => ({ ...d, profile: { ...d.profile, theme } }));
          }}
        >
          <option value="system">시스템</option>
          <option value="light">라이트</option>
          <option value="dark">다크</option>
        </select>
      </label>
      {'Notification' in window ? (
        <button
          onClick={async () => {
            if (enabled) {
              enable(false);
              return;
            }
            if ((await Notification.requestPermission()) === 'granted') {
              message('');
              enable(true);
            } else message('브라우저 알림 권한을 확인하세요.');
          }}
        >
          {enabled ? '알림 취소' : '다음 복습 한 번 알림'}
        </button>
      ) : (
        '이 브라우저는 알림을 지원하지 않습니다.'
      )}
      <p role="status">
        {notice} 앱이 열려 있을 때만 확인합니다. iOS는 홈 화면 설치가 필요하며
        절전 중에는 늦어질 수 있습니다.
      </p>
      <p>카드 뒤집기 Space · 모름 1 · 애매함 2 · 알고 있음 3</p>
    </details>
  );
}
