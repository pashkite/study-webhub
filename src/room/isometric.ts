export const TILE_W = 64;
export const TILE_H = 32;
export const WALL_H = 84;
export const SLAB_H = 10;

const PAD_X = 12;
const PAD_TOP = WALL_H + 10;
const PAD_BOTTOM = SLAB_H + 8;

export interface Point {
  x: number;
  y: number;
}

/** 타일 좌표와 화면(SVG) 좌표를 서로 변환합니다. */
export function createRoomGeometry(cols: number, rows: number) {
  const originX = rows * (TILE_W / 2) + PAD_X;
  const originY = PAD_TOP;

  return {
    width: (cols + rows) * (TILE_W / 2) + PAD_X * 2,
    height: (cols + rows) * (TILE_H / 2) + PAD_TOP + PAD_BOTTOM,
    /** 타일의 위쪽 꼭짓점 위치. lift만큼 위로 올립니다. */
    project: (x: number, y: number, lift = 0): Point => ({
      x: originX + (x - y) * (TILE_W / 2),
      y: originY + (x + y) * (TILE_H / 2) - lift,
    }),
    /** 화면 좌표가 놓인 타일. 방 밖이면 null */
    tileAt: (point: Point): Point | null => {
      const u = (point.x - originX) / (TILE_W / 2);
      const v = (point.y - originY) / (TILE_H / 2);
      const x = Math.floor((u + v) / 2);
      const y = Math.floor((v - u) / 2);
      return x >= 0 && y >= 0 && x < cols && y < rows ? { x, y } : null;
    },
  };
}

export type RoomGeometry = ReturnType<typeof createRoomGeometry>;

export function toPoints(points: Point[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}
