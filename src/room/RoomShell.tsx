import { useState } from 'react';
import type { HouseTier } from './houseTiers';
import {
  SLAB_HEIGHT,
  WALL_HEIGHT as H,
  WALL_THICKNESS as T,
  polygon,
  shade,
  toScreen,
} from './isometric';
import { getWindowSpan } from './layout';
import type { RoomStyle } from './roomStyles';

const BRICK_HEIGHT = 0.45;
const WINDOW_BOTTOM = 2.1;
const WINDOW_TOP = 4.4;
const TRIM = '#FFFFFF';

interface RoomShellProps {
  tier: HouseTier;
  wall: RoomStyle;
  floor: RoomStyle;
}

/** 시간대에 따라 창밖 하늘과 바닥에 드는 빛이 달라집니다. */
function getSky(hour: number) {
  if (hour >= 6 && hour < 17) {
    return { top: '#A9D8F5', bottom: '#E3F4FD', light: '#FFF6D6', night: false };
  }
  if (hour >= 17 && hour < 20) {
    return { top: '#F3A683', bottom: '#FBDDAE', light: '#FFC98F', night: false };
  }
  return { top: '#22305A', bottom: '#4A5C8C', light: '#B9C8F0', night: true };
}

function range(count: number): number[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => i);
}

/** 벽, 창문, 바닥을 그립니다. */
export function RoomShell({ tier, wall, floor }: RoomShellProps) {
  const cols = tier.width;
  const rows = tier.height;
  const [sky] = useState(() => getSky(new Date().getHours()));

  type WallPoint = [t: number, z: number];
  const sides = [
    {
      key: 'left',
      length: rows,
      fill: wall.primary,
      points: (pts: WallPoint[]) =>
        polygon(pts.map(([t, z]) => [0, t, z] as [number, number, number])),
    },
    {
      key: 'right',
      length: cols,
      fill: wall.secondary,
      points: (pts: WallPoint[]) =>
        polygon(pts.map(([t, z]) => [t, 0, z] as [number, number, number])),
    },
  ];
  const rect = (t0: number, t1: number, z0: number, z1: number): WallPoint[] => [
    [t0, z1],
    [t1, z1],
    [t1, z0],
    [t0, z0],
  ];

  const win = getWindowSpan(tier);
  const w0 = win.start + 0.35;
  const w1 = win.end - 0.35;
  const wMid = (w0 + w1) / 2;
  const zMid = (WINDOW_BOTTOM + WINDOW_TOP) / 2;
  const onRight = sides[1].points;

  const slabColor = shade(floor.secondary, -0.3);

  return (
    <g pointerEvents="none">
      {sides.map(({ key, length, fill, points }) => (
        <g key={key}>
          <polygon points={points(rect(0, length, 0, H))} fill={fill} />
          {wall.pattern === 'stripe' &&
            range(length * 2).map((i) => (
              <polygon
                key={i}
                points={points(rect(i / 2, i / 2 + 0.25, 0, H))}
                fill={wall.accent}
              />
            ))}
          {wall.pattern === 'brick' &&
            range(H / BRICK_HEIGHT).flatMap((row) =>
              range(length + 1).map((i) => {
                const start = Math.max(0, i - (row % 2) * 0.5);
                const end = Math.min(length, i + 1 - (row % 2) * 0.5);
                if (end <= start) return null;
                const z = row * BRICK_HEIGHT;
                return (
                  <polygon
                    key={`${row}-${i}`}
                    points={points(rect(start, end, z, z + BRICK_HEIGHT))}
                    fill={(i * 7 + row * 3) % 5 === 0 ? shade(fill, 0.08) : 'none'}
                    stroke={wall.accent}
                    strokeWidth="0.6"
                  />
                );
              })
            )}
          {/* 걸레받이 */}
          <polygon points={points(rect(0, length, 0, 0.35))} fill={TRIM} />
          <polygon
            points={points(rect(0, length, 0.35, 0.4))}
            fill={shade(fill, -0.14)}
          />
        </g>
      ))}

      {/* 창문 */}
      <polygon
        points={onRight(rect(w0 - 0.14, w1 + 0.14, WINDOW_BOTTOM - 0.14, WINDOW_TOP + 0.14))}
        fill={TRIM}
        stroke={shade(wall.secondary, -0.2)}
        strokeWidth="0.6"
      />
      <polygon points={onRight(rect(w0, w1, zMid, WINDOW_TOP))} fill={sky.top} />
      <polygon points={onRight(rect(w0, w1, WINDOW_BOTTOM, zMid))} fill={sky.bottom} />
      {sky.night &&
        [[0.3, 4.1], [0.8, 3.7], [1.6, 4.15], [2.0, 3.55]].map(([t, z]) => {
          const p = toScreen(w0 + t, 0, z);
          return <circle key={t} cx={p.x} cy={p.y} r="0.9" fill="#FEF3C7" />;
        })}
      <polygon points={onRight(rect(wMid - 0.05, wMid + 0.05, WINDOW_BOTTOM, WINDOW_TOP))} fill={TRIM} />
      <polygon points={onRight(rect(w0, w1, zMid - 0.05, zMid + 0.05))} fill={TRIM} />
      {/* 창턱 */}
      <polygon
        points={polygon([
          [w0 - 0.25, 0, WINDOW_BOTTOM - 0.1],
          [w1 + 0.25, 0, WINDOW_BOTTOM - 0.1],
          [w1 + 0.25, 0.25, WINDOW_BOTTOM - 0.1],
          [w0 - 0.25, 0.25, WINDOW_BOTTOM - 0.1],
        ])}
        fill={TRIM}
        stroke={shade(wall.secondary, -0.2)}
        strokeWidth="0.5"
      />

      {/* 벽 윗면과 옆면 */}
      <polygon
        points={polygon([
          [0, 0, H],
          [cols, 0, H],
          [cols, -T, H],
          [-T, -T, H],
          [-T, rows, H],
          [0, rows, H],
        ])}
        fill={shade(wall.primary, 0.55)}
        stroke={shade(wall.secondary, -0.18)}
        strokeWidth="0.5"
      />
      <polygon
        points={polygon([
          [cols, 0, H],
          [cols, -T, H],
          [cols, -T, -SLAB_HEIGHT],
          [cols, 0, -SLAB_HEIGHT],
        ])}
        fill={shade(wall.secondary, -0.16)}
      />
      <polygon
        points={polygon([
          [0, rows, H],
          [-T, rows, H],
          [-T, rows, -SLAB_HEIGHT],
          [0, rows, -SLAB_HEIGHT],
        ])}
        fill={shade(wall.primary, -0.08)}
      />

      {/* 바닥 */}
      <polygon
        points={polygon([[0, 0], [cols, 0], [cols, rows], [0, rows]])}
        fill={floor.primary}
      />
      {floor.pattern === 'plank' &&
        range(rows * 2).map((i) => {
          const y = i / 2;
          const joints = range(cols / 3 + 1)
            .map((j) => j * 3 + ((i * 1.3) % 3))
            .filter((x) => x > 0 && x < cols);
          const edges = [0, ...joints, cols];
          return edges.slice(0, -1).map((x, j) => (
            <polygon
              key={`${i}-${j}`}
              points={polygon([
                [x, y],
                [edges[j + 1], y],
                [edges[j + 1], y + 0.5],
                [x, y + 0.5],
              ])}
              fill={(i + j * 2) % 3 === 0 ? floor.secondary : floor.primary}
              stroke={floor.accent}
              strokeWidth="0.35"
            />
          ));
        })}
      {floor.pattern === 'checker' &&
        range(rows).flatMap((y) =>
          range(cols).map((x) => (
            <polygon
              key={`${x}-${y}`}
              points={polygon([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]])}
              fill={(x + y) % 2 === 1 ? floor.secondary : floor.primary}
              stroke={floor.accent}
              strokeWidth="0.35"
            />
          ))
        )}

      {/* 벽 아래 그늘과 창으로 드는 빛 */}
      <polygon
        points={polygon([[0, 0], [cols, 0], [cols, 0.3], [0.3, 0.3], [0.3, rows], [0, rows]])}
        fill="#3B2A1A"
        opacity="0.08"
      />
      {[
        [w0, wMid - 0.08],
        [wMid + 0.08, w1],
      ].map(([from, to]) => (
        <polygon
          key={from}
          points={polygon([
            [from + 0.3, 0.8],
            [to + 0.3, 0.8],
            [Math.min(cols, to + 1.3), 3.6],
            [Math.min(cols, from + 1.3), 3.6],
          ])}
          fill={sky.light}
          opacity={sky.night ? 0.14 : 0.42}
        />
      ))}

      {/* 바닥 옆면 */}
      <polygon
        points={polygon([
          [0, rows],
          [cols, rows],
          [cols, rows, -SLAB_HEIGHT],
          [0, rows, -SLAB_HEIGHT],
        ])}
        fill={slabColor}
      />
      <polygon
        points={polygon([
          [cols, rows],
          [cols, 0],
          [cols, 0, -SLAB_HEIGHT],
          [cols, rows, -SLAB_HEIGHT],
        ])}
        fill={shade(slabColor, -0.16)}
      />
    </g>
  );
}
