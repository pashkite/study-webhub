import { ArrowUpRight, Check, Coins, Package, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import type { PlacedFurniture } from '../core/types';
import { IsometricRoom } from '../room/IsometricRoom';
import { PixelFurniture } from '../room/PixelFurniture';
import { FURNITURE_CATALOG } from '../room/furnitureCatalog';
import {
  HOUSE_TIERS,
  getHouseTier,
  getNextHouseTier,
} from '../room/houseTiers';
import { useApp } from '../store/AppContext';

export function RoomPage() {
  const {
    data,
    buyFurniture,
    placeFurniture,
    removeFurnitureAt,
    upgradeHouseTier,
  } = useApp();

  const [tab, setTab] = useState<'inventory' | 'shop'>('inventory');
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(
    null
  );

  const tier = getHouseTier(data.room.tierId);
  const nextTier = getNextHouseTier(data.room.tierId);
  const canUpgrade =
    nextTier !== null && data.economy.coins >= nextTier.upgradeCost;

  const progressPercent = nextTier
    ? Math.min(100, Math.round((data.economy.coins / nextTier.upgradeCost) * 100))
    : 100;

  const ownedItems = FURNITURE_CATALOG.filter((item) =>
    data.room.ownedFurnitureIds.includes(item.id)
  );

  const handleTileClick = (
    x: number,
    y: number,
    existing?: PlacedFurniture
  ) => {
    if (selectedFurnitureId) {
      placeFurniture(selectedFurnitureId, x, y);
      setSelectedFurnitureId(null);
      return;
    }
    if (existing) {
      removeFurnitureAt(x, y);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            내 방 · {tier.levelLabel} {tier.name}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {tier.width}×{tier.height} 아이소메트릭 공간 · {tier.description}
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-sm font-bold tabular-nums text-amber-700">
          <Coins className="h-4 w-4 text-amber-500" />
          {data.economy.coins.toLocaleString()} C
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Isometric Room Canvas + House Upgrade */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-600">
                {selectedFurnitureId
                  ? '배치할 바닥 타일을 클릭하세요.'
                  : '가구를 선택해 타일에 배치하거나, 배치된 타일을 클릭해 회수할 수 있습니다.'}
              </span>
              {selectedFurnitureId && (
                <button
                  type="button"
                  onClick={() => setSelectedFurnitureId(null)}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                >
                  선택 해제
                </button>
              )}
            </div>

            <div className="flex min-h-[300px] items-center justify-center rounded-xl bg-slate-50/90 p-4 ring-1 ring-slate-100">
              <IsometricRoom
                tierId={data.room.tierId}
                placed={data.room.placed}
                interactive
                selectedFurnitureId={selectedFurnitureId}
                onTileClick={handleTileClick}
                maxWidth={520}
              />
            </div>
          </div>

          {/* House Upgrade Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-400">주거 업그레이드</p>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  {nextTier
                    ? `다음 목표: ${nextTier.levelLabel} ${nextTier.name} (${nextTier.width}×${nextTier.height})`
                    : `최고 단계 · ${tier.levelLabel} ${tier.name} 달성!`}
                </h2>
              </div>

              {nextTier && (
                <button
                  type="button"
                  onClick={upgradeHouseTier}
                  disabled={!canUpgrade}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  이사하기 ({nextTier.upgradeCost.toLocaleString()} C)
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {nextTier && (
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{nextTier.name}까지 {progressPercent}%</span>
                  <span className="tabular-nums">
                    {data.economy.coins.toLocaleString()} /{' '}
                    {nextTier.upgradeCost.toLocaleString()} C
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-800 transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* 5-Tier Roadmap */}
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {HOUSE_TIERS.map((t) => {
                const reached = t.id <= data.room.tierId;
                return (
                  <div
                    key={t.id}
                    className={`rounded-lg border px-2 py-1.5 text-center ${
                      t.id === data.room.tierId
                        ? 'border-slate-800 bg-slate-800 text-white'
                        : reached
                          ? 'border-slate-200 bg-slate-100 text-slate-700'
                          : 'border-slate-100 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <p className="text-[10px] font-semibold">{t.levelLabel}</p>
                    <p className="truncate text-[11px] font-medium">{t.name}</p>
                    <p className="text-[10px] opacity-75">
                      {t.width}×{t.height}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Inventory Placement & Furniture Shop */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('inventory')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'inventory'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              보유 가구 ({ownedItems.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('shop');
                setSelectedFurnitureId(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'shop'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              가구 상점
            </button>
          </div>

          {tab === 'inventory' ? (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {ownedItems.map((item) => {
                const isSelected = selectedFurnitureId === item.id;
                const placedEntry = data.room.placed.find(
                  (p) => p.furnitureId === item.id
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelectedFurnitureId(isSelected ? null : item.id)
                    }
                    className={`flex flex-col items-center rounded-xl border p-3 text-center transition-colors ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex h-14 w-14 items-center justify-center">
                      <PixelFurniture furnitureId={item.id} className="h-14 w-14" />
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <span
                      className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        placedEntry
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {placedEntry
                        ? `배치됨 (${placedEntry.x}, ${placedEntry.y})`
                        : '미배치'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {FURNITURE_CATALOG.filter((item) => item.price > 0).map((item) => {
                const owned = data.room.ownedFurnitureIds.includes(item.id);
                const affordable = data.economy.coins >= item.price;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-50">
                        <PixelFurniture
                          furnitureId={item.id}
                          className="h-11 w-11"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {owned ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
                        <Check className="h-3 w-3" />
                        보유 중
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => buyFurniture(item.id)}
                        className="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold tabular-nums text-white transition-colors hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {item.price.toLocaleString()} C
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
