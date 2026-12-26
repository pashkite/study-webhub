import { Link } from 'react-router-dom';
import { getBlockRoute } from '../subjects/registry';
import { useApp } from '../store/useApp';
import { Insights } from '../components/Insights';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { AddCardModal } from '../blocks/flashcard/AddCardModal';
import { FocusTimerCard } from '../components/dashboard/FocusTimerCard';
import { AddBlockModal, AddSubjectModal } from '../components/dashboard/Modals';
import { RecentNotesList } from '../components/dashboard/RecentNotesList';
import { RoomPreviewCard } from '../components/dashboard/RoomPreviewCard';
import { StudyHeatmapCard } from '../components/dashboard/StudyHeatmapCard';
import { SubjectModulesGrid } from '../components/dashboard/SubjectModulesGrid';
import { TodayReviewCard } from '../components/dashboard/TodayReviewCard';

export function HomePage() {
  const exam = useApp().data.progress?.exam?.questions[0];
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [blockModalSubjectId, setBlockModalSubjectId] = useState<string | null>(
    null
  );

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Center Main Area (~75% -> 9 of 12 cols on xl) */}
      <div className="space-y-6 xl:col-span-9">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            오늘의 학습
          </h1>
          <button
            type="button"
            onClick={() => setAddCardOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-900 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            단어 추가
          </button>
        </div>

        {exam && (
          <Link
            className="panel block"
            to={getBlockRoute(exam.subjectId, exam.blockId)}
          >
            모의시험 이어 풀기 · 제한 시간은 계속 흐릅니다
          </Link>
        )}
        <TodayReviewCard />
        <Insights />
        <SubjectModulesGrid
          onAddBlock={(subjectId) => setBlockModalSubjectId(subjectId)}
          onAddSubject={() => setAddSubjectOpen(true)}
        />
        <RecentNotesList />
      </div>

      {/* Right Auxiliary Column (~25% -> 3 of 12 cols on xl) */}
      <aside className="space-y-5 xl:col-span-3">
        <RoomPreviewCard />
        <StudyHeatmapCard />
        <FocusTimerCard />
      </aside>

      <AddCardModal open={addCardOpen} onClose={() => setAddCardOpen(false)} />

      <AddSubjectModal
        open={addSubjectOpen}
        onClose={() => setAddSubjectOpen(false)}
      />

      <AddBlockModal
        open={blockModalSubjectId !== null}
        onClose={() => setBlockModalSubjectId(null)}
        subjectId={blockModalSubjectId}
      />
    </div>
  );
}
