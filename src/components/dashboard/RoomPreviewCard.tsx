import { ArrowRight, Coins } from 'lucide-react';
import { Link } from 'react-router-dom';
import { IsometricRoom } from '../../room/IsometricRoom';
import { getHouseTier, getNextHouseTier } from '../../room/houseTiers';
import { useApp } from '../../store/AppContext';

export function RoomPreviewCard() {
  const { data } = useApp();
  const tier = getHouseTier(data.room.tierId);
  const nextTier = getNextHouseTier(data.room.tierId);

  const progressPercent = nextTier
    ? Math.min(100, Math.round((data.economy.coins / nextTier.upgradeCost) * 100))
    : 100;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-bold text-slate-900">
        내 방 · {tier.levelLabel} {tier.name}
      </h2>

      {/* Isometric Miniature Preview Container */}
      <div className="mt-3 flex items-center justify-center rounded-xl bg-slate-50/90 px-2 py-3 ring-1 ring-slate-100">
        <IsometricRoom
          tierId={data.room.tierId}
          placed={data.room.placed}
          interactive={false}
          maxWidth={210}
        />
      </div>

      {/* Progress & Coins */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">
            {nextTier
              ? `${nextTier.name}까지 ${progressPercent}%`
              : '최고 단계 달성!'}
          </span>
          <span className="inline-flex items-center gap-1 font-bold tabular-nums text-amber-600">
            <Coins className="h-3.5 w-3.5 text-amber-500" />
            {data.economy.coins.toLocaleString()} C
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-slate-700 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <Link
        to="/room"
        className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        방 열기
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
