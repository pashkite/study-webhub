import { Link } from 'react-router-dom';
import { formatRelativeTimeKo } from '../../core/date';
import { useApp } from '../../store/useApp';
import { getBlockRoute } from '../../subjects/registry';

export function RecentNotesList() {
  const { data } = useApp();

  const recentNotes = [...data.notes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-slate-900">최근 학습 노트</h2>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {recentNotes.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-400">
            아직 작성된 학습 노트가 없습니다.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recentNotes.map((note) => {
              const subject = data.subjects.find(
                (s) => s.id === note.subjectId
              );
              const href = `${getBlockRoute(note.subjectId, note.blockId)}?note=${encodeURIComponent(
                note.id
              )}`;

              return (
                <li key={note.id}>
                  <Link
                    to={href}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <span className="truncate text-sm font-medium text-slate-800">
                      {subject ? `${subject.name} - ` : ''}
                      {note.title.trim() || '제목 없는 노트'}
                    </span>
                    <span className="shrink-0 text-xs text-slate-400">
                      {formatRelativeTimeKo(note.updatedAt)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
