import type { PlacedFurniture, RoomState } from '../core/types';
import {
  STARTER_FURNITURE_IDS,
  getFurnitureById,
  type FurnitureLayer,
} from './furnitureCatalog';
import { getHouseTier, type HouseTier } from './houseTiers';

export const LAYOUT_VERSION = 2;

/** 창문이 차지하는 오른쪽 벽의 칸 범위 */
export function getWindowSpan(tier: HouseTier): { start: number; end: number } {
  const start = Math.ceil(tier.width / 2);
  return { start, end: start + 3 };
}

export function getLayer(furnitureId: string): FurnitureLayer {
  return getFurnitureById(furnitureId)?.layer ?? 'object';
}

/** 돌린 방향까지 반영해 차지하는 칸 수 */
export function getFootprint(furnitureId: string, rotation: number) {
  const [w, d] = getFurnitureById(furnitureId)?.size ?? [1, 1];
  return rotation % 2 === 0 ? { w, d } : { w: d, d: w };
}

function overlaps(a: PlacedFurniture, b: PlacedFurniture): boolean {
  const sizeA = getFootprint(a.furnitureId, a.rotation);
  const sizeB = getFootprint(b.furnitureId, b.rotation);
  return (
    a.x < b.x + sizeB.w &&
    b.x < a.x + sizeA.w &&
    a.y < b.y + sizeB.d &&
    b.y < a.y + sizeA.d
  );
}

/** 소품 아래에 있는 가구 */
export function getSupport(
  item: PlacedFurniture,
  placed: PlacedFurniture[]
): PlacedFurniture | undefined {
  if (getLayer(item.furnitureId) !== 'small') return undefined;
  return placed.find(
    (p) => getLayer(p.furnitureId) === 'object' && overlaps(item, p)
  );
}

/** 놓인 높이(칸 단위) */
export function getElevation(
  item: PlacedFurniture,
  placed: PlacedFurniture[]
): number {
  const support = getSupport(item, placed);
  return support ? (getFurnitureById(support.furnitureId)?.surface ?? 0) : 0;
}

function getChildren(
  item: PlacedFurniture,
  placed: PlacedFurniture[]
): PlacedFurniture[] {
  return placed.filter(
    (p) => getSupport(p, placed)?.instanceId === item.instanceId
  );
}

/** 다른 가구와 겹치지 않고 방 안에 놓을 수 있는지 확인합니다. */
export function canPlace(
  item: PlacedFurniture,
  others: PlacedFurniture[],
  tier: HouseTier
): boolean {
  const layer = getLayer(item.furnitureId);
  const { w, d } = getFootprint(item.furnitureId, item.rotation);

  if (layer === 'wall') {
    const length = item.wall === 'left' ? tier.height : tier.width;
    if (item.x < 0 || item.x + w > length) return false;
    if (item.wall === 'right') {
      const window = getWindowSpan(tier);
      if (item.x < window.end && window.start < item.x + w) return false;
    }
    return others.every(
      (o) =>
        getLayer(o.furnitureId) !== 'wall' ||
        o.wall !== item.wall ||
        item.x >= o.x + getFootprint(o.furnitureId, o.rotation).w ||
        o.x >= item.x + w
    );
  }

  if (
    item.x < 0 ||
    item.y < 0 ||
    item.x + w > tier.width ||
    item.y + d > tier.height
  ) {
    return false;
  }
  return others.every((other) => {
    const otherLayer = getLayer(other.furnitureId);
    if (otherLayer === 'wall' || !overlaps(item, other)) return true;
    if (layer === 'floor' || otherLayer === 'floor') return layer !== otherLayer;
    // 소품은 윗면이 있는 가구 위에 올릴 수 있습니다.
    return (
      layer === 'small' &&
      otherLayer === 'object' &&
      getFurnitureById(other.furnitureId)?.surface !== undefined
    );
  });
}

/** 비어 있는 첫 자리를 찾습니다. 소품은 가구 위를 먼저 찾습니다. */
export function findFreeSpot(
  furnitureId: string,
  instanceId: string,
  placed: PlacedFurniture[],
  tier: HouseTier,
  near?: { x: number; y: number }
): PlacedFurniture | null {
  const candidates: PlacedFurniture[] = [];
  if (getLayer(furnitureId) === 'wall') {
    for (const wall of ['left', 'right'] as const) {
      const length = wall === 'left' ? tier.height : tier.width;
      for (let x = 0; x < length; x += 1) {
        candidates.push({ instanceId, furnitureId, x, y: 0, rotation: 0, wall });
      }
    }
  } else {
    for (const rotation of [0, 1]) {
      for (let y = 0; y < tier.height; y += 1) {
        for (let x = 0; x < tier.width; x += 1) {
          candidates.push({ instanceId, furnitureId, x, y, rotation });
        }
      }
    }
  }
  const free = candidates.filter((c) => canPlace(c, placed, tier));
  if (near) {
    const distance = (c: PlacedFurniture) =>
      Math.hypot(c.x - near.x, c.y - near.y);
    return free.sort((a, b) => distance(a) - distance(b))[0] ?? null;
  }
  return free.find((c) => getSupport(c, placed)) ?? free[0] ?? null;
}

/** 가구를 옮깁니다. 위에 올린 소품도 함께 움직이며, 놓을 수 없으면 null입니다. */
export function moveItem(
  placed: PlacedFurniture[],
  instanceId: string,
  target: Pick<PlacedFurniture, 'x' | 'y' | 'wall'>,
  tier: HouseTier
): PlacedFurniture[] | null {
  const item = placed.find((p) => p.instanceId === instanceId);
  if (!item) return null;
  const children = getChildren(item, placed);
  const moved = { ...item, ...target };
  const others = placed.filter((p) => p !== item && !children.includes(p));
  if (!canPlace(moved, others, tier)) return null;
  return placed.map((p) => {
    if (p === item) return moved;
    if (children.includes(p)) {
      return { ...p, x: p.x + moved.x - item.x, y: p.y + moved.y - item.y };
    }
    return p;
  });
}

/** 90도 돌립니다. 제자리에서 겹치면 가까운 칸이나 다음 방향을 찾습니다. */
export function rotateItem(
  placed: PlacedFurniture[],
  instanceId: string,
  tier: HouseTier
): PlacedFurniture[] | null {
  const item = placed.find((p) => p.instanceId === instanceId);
  if (!item || getLayer(item.furnitureId) === 'wall') return null;
  const children = getChildren(item, placed);
  const others = placed.filter((p) => p !== item && !children.includes(p));
  const offsets = [0, -1, 1, -2, 2]
    .flatMap((dx) => [0, -1, 1, -2, 2].map((dy) => ({ dx, dy })))
    .sort(
      (a, b) =>
        Math.abs(a.dx) + Math.abs(a.dy) - Math.abs(b.dx) - Math.abs(b.dy)
    );

  for (let steps = 1; steps < 4; steps += 1) {
    const rotation = (item.rotation + steps) % 4;
    for (const { dx, dy } of offsets) {
      const turned = { ...item, rotation, x: item.x + dx, y: item.y + dy };
      if (!canPlace(turned, others, tier)) continue;
      return placed.map((p) => {
        if (p === item) return turned;
        if (!children.includes(p)) return p;
        let local = { x: p.x - item.x, y: p.y - item.y };
        for (let i = 0; i < steps; i += 1) {
          const { w } = getFootprint(item.furnitureId, item.rotation + i);
          local = { x: local.y, y: w - 1 - local.x };
        }
        return {
          ...p,
          x: turned.x + local.x,
          y: turned.y + local.y,
          rotation: (p.rotation + steps) % 4,
        };
      });
    }
  }
  return null;
}

export function countOwned(room: RoomState, furnitureId: string): number {
  return room.ownedFurnitureIds.filter((id) => id === furnitureId).length;
}

export function countPlaced(room: RoomState, furnitureId: string): number {
  return room.placed.filter((p) => p.furnitureId === furnitureId).length;
}

/** 첫 방의 기본 배치 */
export function createStarterLayout(): PlacedFurniture[] {
  return [
    { instanceId: 'init-bed', furnitureId: 'bed', x: 0, y: 0, rotation: 0 },
    { instanceId: 'init-desk', furnitureId: 'desk', x: 3, y: 0, rotation: 0 },
    { instanceId: 'init-chair', furnitureId: 'chair', x: 4, y: 2, rotation: 2 },
    { instanceId: 'init-laptop', furnitureId: 'laptop', x: 4, y: 1, rotation: 0 },
    { instanceId: 'init-lamp', furnitureId: 'lamp', x: 3, y: 0, rotation: 0 },
    { instanceId: 'init-memo', furnitureId: 'memo_board', x: 2, y: 0, rotation: 0, wall: 'left' },
  ];
}

/** 모든 가구가 한 칸이던 이전 배치를 새 좌표로 옮깁니다. 자리가 없으면 보관함에 넣습니다. */
export function migrateRoom(room: RoomState): RoomState {
  const tier = getHouseTier(room.tierId);
  const missingStarters = STARTER_FURNITURE_IDS.filter(
    (id) => !room.ownedFurnitureIds.includes(id)
  );
  // 기본 배치 그대로였다면 새 기본 배치를 사용합니다.
  if (room.placed.every((p) => p.instanceId.startsWith('init-'))) {
    return {
      ...room,
      layoutVersion: LAYOUT_VERSION,
      ownedFurnitureIds: [...room.ownedFurnitureIds, ...missingStarters],
      placed: createStarterLayout(),
    };
  }
  const placed: PlacedFurniture[] = [];
  const bySize = [...room.placed].sort((a, b) => {
    const area = (p: PlacedFurniture) => {
      const { w, d } = getFootprint(p.furnitureId, 0);
      return getLayer(p.furnitureId) === 'small' ? 0 : w * d;
    };
    return area(b) - area(a);
  });
  for (const old of bySize) {
    if (!getFurnitureById(old.furnitureId)) continue;
    const spot = findFreeSpot(old.furnitureId, old.instanceId, placed, tier, {
      x: old.x * 2,
      y: old.y * 2,
    });
    if (spot) placed.push(spot);
  }
  return {
    ...room,
    layoutVersion: LAYOUT_VERSION,
    ownedFurnitureIds: [...room.ownedFurnitureIds, ...missingStarters],
    placed,
  };
}
