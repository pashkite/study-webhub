/** 방은 칸 단위 3차원 좌표로 다룹니다. x: 오른쪽 아래, y: 왼쪽 아래, z: 위 */
const HALF_W = 16;
const HALF_H = 8;
const UNIT_Z = 18;

export const WALL_HEIGHT = 5.4;
export const WALL_THICKNESS = 0.22;
const SLAB = 0.45;
const PAD = 8;

export interface Point {
  x: number;
  y: number;
}

/** 원점 기준 화면 좌표 */
export function toScreen(x: number, y: number, z = 0): Point {
  return { x: (x - y) * HALF_W, y: (x + y) * HALF_H - z * UNIT_Z };
}

/** 바닥 위 화면 좌표를 칸 좌표(소수 포함)로 바꿉니다. */
export function toFloor(point: Point): Point {
  const u = point.x / HALF_W;
  const v = point.y / HALF_H;
  return { x: (u + v) / 2, y: (v - u) / 2 };
}

/** 벽 위 화면 좌표를 어느 벽의 몇 번째 칸인지로 바꿉니다. */
export function toWall(point: Point): { wall: 'left' | 'right'; t: number } {
  return point.x < 0
    ? { wall: 'left', t: -point.x / HALF_W }
    : { wall: 'right', t: point.x / HALF_W };
}

export function getRoomViewBox(cols: number, rows: number): string {
  const minX = -(rows + WALL_THICKNESS) * HALF_W - PAD;
  const maxX = (cols + WALL_THICKNESS) * HALF_W + PAD;
  const minY = -WALL_HEIGHT * UNIT_Z - PAD;
  const maxY = (cols + rows) * HALF_H + SLAB * UNIT_Z + PAD;
  return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
}

export const SLAB_HEIGHT = SLAB;

export function polygon(points: [number, number, number?][]): string {
  return points
    .map(([x, y, z]) => {
      const p = toScreen(x, y, z);
      return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    })
    .join(' ');
}

/** hex 색을 흰색(+) 또는 검은색(-) 쪽으로 섞습니다. */
export function shade(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const ratio = Math.abs(amount);
  const channels = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target - value) * ratio)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

export interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

const EPS = 0.001;

function isBehind(a: Bounds, b: Bounds): boolean {
  return a.x1 <= b.x0 + EPS || a.y1 <= b.y0 + EPS || a.z1 <= b.z0 + EPS;
}

/** 뒤에 있는 것부터 그리도록 정렬합니다. 겹치지 않는 상자들에 대해 정확합니다. */
export function sortBackToFront<T>(items: T[], getBounds: (item: T) => Bounds): T[] {
  const bounds = items.map(getBounds);
  const behind = items.map((_, i) =>
    items.flatMap((_, j) => {
      if (i === j) return [];
      const jBehind = isBehind(bounds[j], bounds[i]);
      const iBehind = isBehind(bounds[i], bounds[j]);
      // 어느 축으로도 떨어져 있지 않으면 입력 순서를 따릅니다.
      if (jBehind === iBehind) return !jBehind && j < i ? [j] : [];
      return jBehind ? [j] : [];
    })
  );
  const result: T[] = [];
  const visited = new Set<number>();
  const visit = (i: number) => {
    if (visited.has(i)) return;
    visited.add(i);
    behind[i].forEach(visit);
    result.push(items[i]);
  };
  items.forEach((_, i) => visit(i));
  return result;
}
