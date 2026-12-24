import { RoomExtras } from '../room/RoomExtras';
import {
  ArrowUpRight,
  Coins,
  Package,
  PackageOpen,
  PaintRoller,
  RotateCw,
  ShoppingBag,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { IsometricRoom } from '../room/IsometricRoom';
import { PixelFurniture } from '../room/PixelFurniture';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORY_LABELS,
  getFurnitureById,
  type FurnitureCategory,
} from '../room/furnitureCatalog';
import {
  HOUSE_TIERS,
  getHouseTier,
  getNextHouseTier,
} from '../room/houseTiers';
import { countOwned, countPlaced, findFreeSpot } from '../room/layout';
import {
  DEFAULT_STYLE_ID,
  getStylesOfKind,
  type RoomStyle,
  type RoomStyleKind,
} from '../room/roomStyles';
import { useApp } from '../store/useApp';

type RoomTab = 'inventory' | 'style' | 'shop';

const TABS = [
  { id: 'inventory', label: '내 가구', icon: Package },
  { id: 'style', label: '벽지·바닥', icon: PaintRoller },
  { id: 'shop', label: '상점', icon: ShoppingBag },
] as const;

const STYLE_KINDS: { kind: RoomStyleKind; label: string }[] = [
  { kind: 'wall', label: '벽지' },
  { kind: 'floor', label: '바닥' },
];

const CATEGORY_FILTERS: { id: FurnitureCategory | 'all'; label: string }[] = [
  { id: 'all', label: '전체' },
  ...(Object.keys(FURNITURE_CATEGORY_LABELS) as FurnitureCategory[]).map(
    (id) => ({ id, label: FURNITURE_CATEGORY_LABELS[id] })
  ),
];

const TOOL_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50';

export function RoomPage() {
  const {
    data,
    buyFurniture,
    addFurnitureToRoom,
    moveFurniture,
    rotateFurniture,
    storeFurniture,
    buyRoomStyle,
    applyRoomStyle,
    upgradeHouseTier,
  } = useApp();
  const { room, economy } = data;

  const canvasRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<RoomTab>('inventory');
  const [category, setCategory] = useState<FurnitureCategory | 'all'>('all');
  /** 선택한 가구의 instanceId */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** 아직 사지 않았지만 방에 미리 적용해 보는 벽지·바닥 */
  const [previewStyle, setPreviewStyle] = useState<RoomStyle | null>(null);

  const tier = getHouseTier(room.tierId);
  const nextTier = getNextHouseTier(room.tierId);
  const canUpgrade = nextTier !== null && economy.coins >= nextTier.upgradeCost;

  const progressPercent = nextTier
    ? Math.min(100, Math.round((economy.coins / nextTier.upgradeCost) * 100))
    : 100;

  const ownedItems = FURNITURE_CATALOG.filter((item) =>
    room.ownedFurnitureIds.includes(item.id)
  );
  const shopItems = FURNITURE_CATALOG.filter(
    (item) =>
      item.price > 0 && (category === 'all' || item.category === category)
  );

  const selected = room.placed.find((p) => p.instanceId === selectedId);
  const selectedItem = selected && getFurnitureById(selected.furnitureId);

  const [previewId, preview] = useState('');
  const spot = previewId
    ? findFreeSpot(previewId, 'preview', room.placed, tier)
    : null;
  const displayedRoom = {
    ...room,
    placed: spot ? [...room.placed, spot] : room.placed,
    ...(previewStyle?.kind === 'wall' && { wallStyleId: previewStyle.id }),
    ...(previewStyle?.kind === 'floor' && { floorStyleId: previewStyle.id }),
  };

  const selectFromList = (furnitureId: string) => {
    const instances = room.placed.filter((p) => p.furnitureId === furnitureId);
    if (instances.length < countOwned(room, furnitureId)) {
      // 보관 중인 것이 있으면 빈자리에 꺼냅니다.
      const added = addFurnitureToRoom(furnitureId);
      if (added) setSelectedId(added);
    } else {
      // 모두 놓여 있으면 누를 때마다 다음 가구를 선택합니다.
      const current = instances.findIndex((p) => p.instanceId === selectedId);
      setSelectedId(instances[(current + 1) % instances.length].instanceId);
    }
    // 휴대폰에서는 목록이 방 아래에 있으므로 방이 보이도록 올립니다.
    canvasRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const changeTab = (nextTab: RoomTab) => {
    preview('');
    setTab(nextTab);
    setSelectedId(null);
    setPreviewStyle(null);
  };

  const handleBuyFurniture = (furnitureId: string) => {
    if (!buyFurniture(furnitureId)) return;
    changeTab('inventory');
    setSelectedId(addFurnitureToRoom(furnitureId));
    canvasRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const handleStyleClick = (style: RoomStyle, owned: boolean) => {
    if (owned) {
      applyRoomStyle(style.kind, style.id);
      setPreviewStyle(null);
    } else {
      setPreviewStyle(previewStyle?.id === style.id ? null : style);
    }
  };

  const handleBuyStyle = (style: RoomStyle) => {
    if (buyRoomStyle(style.kind, style.id)) setPreviewStyle(null);
  };

  return (
    <div className="space-y-6">
      <RoomExtras />
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            내 방 · {tier.levelLabel} {tier.name}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">{tier.description}</p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-sm font-bold tabular-nums text-amber-700">
          <Coins className="h-4 w-4 text-amber-500" />
          {economy.coins.toLocaleString()} C
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-6">
        {/* Room Canvas */}
        <div
          ref={canvasRef}
          className="scroll-mt-16 rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 lg:col-span-7"
        >
          <div className="rounded-xl bg-gradient-to-b from-[#EEF2FA] to-[#E1E7F3] px-2 py-3 sm:p-5">
            {previewId && (
              <p className="text-sm">
                {getFurnitureById(previewId)?.name} ·{' '}
                {spot ? '배치 미리보기' : '빈자리가 없어 구매 시 보관됩니다.'}{' '}
                <button className="underline" onClick={() => preview('')}>
                  미리보기 닫기
                </button>
              </p>
            )}
            <IsometricRoom
              room={displayedRoom}
              maxWidth={620}
              editor={
                previewId
                  ? undefined
                  : {
                      selectedId,
                      onSelect: setSelectedId,
                      onMove: moveFurniture,
                      onRotate: rotateFurniture,
                    }
              }
            />
          </div>

          <div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-2">
            {selected && selectedItem ? (
              <>
                <p className="text-xs text-slate-600">
                  <strong className="font-semibold text-slate-900">
                    {selectedItem.name}
                  </strong>{' '}
                  {selectedItem.layer === 'wall'
                    ? '· 벽을 따라 끌어서 옮기세요'
                    : selectedItem.layer === 'small'
                      ? '· 책상이나 침대 위에도 올릴 수 있어요'
                      : '· 끌거나 빈 곳을 눌러 옮기세요'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedItem.layer !== 'wall' && (
                    <button
                      type="button"
                      onClick={() => rotateFurniture(selected.instanceId)}
                      className={TOOL_BUTTON_CLASS}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      돌리기
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      storeFurniture(selected.instanceId);
                      setSelectedId(null);
                    }}
                    className={TOOL_BUTTON_CLASS}
                  >
                    <PackageOpen className="h-3.5 w-3.5" />
                    보관하기
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
                  >
                    완료
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                가구를 끌어서 옮기거나, 눌러서 돌리고 보관할 수 있어요. 소품은
                책상 위에 올려 보세요.
              </p>
            )}
          </div>
        </div>

        {/* Inventory, Styles & Shop */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5 lg:row-span-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => changeTab(id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  tab === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="-mx-1 mt-3 px-1 py-1 lg:max-h-[72vh] lg:overflow-y-auto">
            {tab === 'inventory' && (
              <div className="grid grid-cols-3 gap-2">
                {ownedItems.map((item) => {
                  const stored =
                    countOwned(room, item.id) - countPlaced(room, item.id);
                  const isSelected = selected?.furnitureId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => selectFromList(item.id)}
                      className={`flex flex-col items-center rounded-xl border px-1.5 py-2.5 text-center transition-colors ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <PixelFurniture
                        furnitureId={item.id}
                        className="h-16 w-16"
                      />
                      <p className="mt-1 text-[11px] leading-tight font-semibold text-slate-900">
                        {item.name}
                      </p>
                      <span
                        className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          stored > 0
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {stored > 0 ? `보관 중 ${stored}개` : '배치됨'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'style' && (
              <div className="space-y-5">
                {STYLE_KINDS.map(({ kind, label }) => {
                  const appliedId =
                    kind === 'wall' ? room.wallStyleId : room.floorStyleId;
                  return (
                    <section key={kind}>
                      <h2 className="mb-2 text-xs font-bold text-slate-700">
                        {label}
                      </h2>
                      <div className="grid grid-cols-3 gap-2">
                        {getStylesOfKind(kind, tier).map((style) => {
                          const owned =
                            style.id === DEFAULT_STYLE_ID ||
                            room.ownedStyleIds.includes(style.id);
                          const applied = appliedId === style.id;
                          const previewing = previewStyle?.id === style.id;
                          return (
                            <button
                              key={style.id}
                              type="button"
                              aria-pressed={applied || previewing}
                              onClick={() => handleStyleClick(style, owned)}
                              className={`rounded-xl border p-1.5 text-left transition-colors ${
                                previewing
                                  ? 'border-blue-500 ring-1 ring-blue-500'
                                  : applied
                                    ? 'border-slate-800'
                                    : 'border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              <StyleSwatch style={style} />
                              <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-900">
                                {style.name}
                              </p>
                              <p className="text-[10px] tabular-nums text-slate-500">
                                {applied
                                  ? '사용 중'
                                  : owned
                                    ? '보유 중'
                                    : `${style.price.toLocaleString()} C`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}

                {previewStyle ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50 px-3 py-2.5">
                    <p className="text-xs text-blue-900">
                      <strong className="font-semibold">
                        {previewStyle.name}
                      </strong>{' '}
                      미리보기 중
                    </p>
                    <button
                      type="button"
                      disabled={economy.coins < previewStyle.price}
                      onClick={() => handleBuyStyle(previewStyle)}
                      className="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold tabular-nums text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {economy.coins < previewStyle.price
                        ? `${(previewStyle.price - economy.coins).toLocaleString()} C 부족`
                        : `${previewStyle.price.toLocaleString()} C로 구매`}
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    사기 전에 눌러서 내 방에 미리 적용해 볼 수 있어요.
                  </p>
                )}
              </div>
            )}

            {tab === 'shop' && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_FILTERS.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={category === id}
                      onClick={() => setCategory(id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                        category === id
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {shopItems.map((item) => {
                    const owned = countOwned(room, item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col rounded-xl border border-slate-200 p-3"
                      >
                        <div className="flex justify-center rounded-lg bg-slate-50 py-1.5">
                          <PixelFurniture
                            furnitureId={item.id}
                            className="h-20 w-20"
                          />
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-900">
                          {item.name}
                          {owned > 0 && (
                            <span className="ml-1 font-medium text-slate-400">
                              보유 {owned}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 mb-2.5 flex-1 text-[11px] leading-snug text-slate-500">
                          {item.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            preview(item.id);
                            canvasRef.current?.scrollIntoView({
                              block: 'nearest',
                            });
                          }}
                          className="py-2 text-xs"
                        >
                          배치 미리보기
                        </button>
                        <button
                          type="button"
                          disabled={economy.coins < item.price}
                          onClick={() => handleBuyFurniture(item.id)}
                          aria-label={`${item.name} ${item.price.toLocaleString()} C에 구매`}
                          className="rounded-lg bg-slate-800 py-1.5 text-xs font-semibold tabular-nums text-white transition-colors hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {item.price.toLocaleString()} C
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* House Upgrade Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-400">
                주거 업그레이드
              </p>
              <h2 className="mt-0.5 text-base font-bold text-slate-900">
                {nextTier
                  ? `다음 목표: ${nextTier.levelLabel} ${nextTier.name}`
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
                <span>
                  {nextTier.name}까지 {progressPercent}%
                </span>
                <span className="tabular-nums">
                  {economy.coins.toLocaleString()} /{' '}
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
              const reached = t.id <= room.tierId;
              return (
                <div
                  key={t.id}
                  className={`rounded-lg border px-2 py-1.5 text-center ${
                    t.id === room.tierId
                      ? 'border-slate-800 bg-slate-800 text-white'
                      : reached
                        ? 'border-slate-200 bg-slate-100 text-slate-700'
                        : 'border-slate-100 bg-slate-50 text-slate-400'
                  }`}
                >
                  <p className="text-[10px] font-semibold">{t.levelLabel}</p>
                  <p className="truncate text-[11px] font-medium">{t.name}</p>
                  <p className="text-[10px] opacity-75">
                    {t.width}×{t.height}칸
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function StyleSwatch({ style }: { style: RoomStyle }) {
  const { primary, secondary, accent } = style;
  const background = {
    plain: primary,
    stripe: `repeating-linear-gradient(90deg, ${primary} 0 8px, ${accent} 8px 16px)`,
    brick: `repeating-linear-gradient(0deg, ${accent} 0 1px, transparent 1px 9px), repeating-linear-gradient(90deg, ${accent} 0 1px, ${primary} 1px 18px)`,
    checker: `repeating-conic-gradient(${secondary} 0 25%, ${primary} 0 50%) 0 0 / 20px 20px`,
    plank: `repeating-linear-gradient(0deg, ${accent} 0 1px, ${primary} 1px 9px)`,
  }[style.pattern];
  return (
    <div
      className="h-11 rounded-lg ring-1 ring-slate-900/10 ring-inset"
      style={{ background }}
    />
  );
}
