import { useState } from 'react';
import type { HouseTier } from './houseTiers';
import { SLAB_H, WALL_H, toPoints, type RoomGeometry } from './isometric';
import type { RoomStyle } from './roomStyles';

const OUTLINE = '#64748B';
const BRICK_ROWS = 7;

interface RoomShellProps {
  tier: HouseTier;
  geometry: RoomGeometry;
  wall: RoomStyle;
  floor: RoomStyle;
}

/** 시간대에 따라 창밖 하늘이 달라집니다. */
function getSky(hour: number): { top: string; bottom: string; night: boolean } {
  if (hour >= 6 && hour < 17) {
    return { top: '#BAE0FD', bottom: '#E8F5FF', night: false };
  }
  if (hour >= 17 && hour < 20) {
    return { top: '#F9B48A', bottom: '#FCE0B8', night: false };
  }
  return { top: '#1E2A4A', bottom: '#33456F', night: true };
}

/** 벽, 창문, 바닥, 받침을 그립니다. */
export function RoomShell({ tier, geometry, wall, floor }: RoomShellProps) {
  const { width: cols, height: rows } = tier;
  const { project } = geometry;

  // 벽 위의 위치: side별 가로 방향(t: 타일 단위)과 높이(lift)
  const onLeft = (t: number, lift: number) => project(0, t, lift);
  const onRight = (t: number, lift: number) => project(t, 0, lift);

  const renderWall = (
    at: typeof onLeft,
    length: number,
    fill: string,
    side: string
  ) => (
    <g key={side}>
      <polygon
        points={toPoints([at(0, WALL_H), at(length, WALL_H), at(length, 0), at(0, 0)])}
        fill={fill}
      />
      {wall.pattern === 'stripe' &&
        Array.from({ length: length * 2 }, (_, i) => i / 2).map((t) => (
          <polygon
            key={t}
            points={toPoints([
              at(t, WALL_H),
              at(t + 0.25, WALL_H),
              at(t + 0.25, 0),
              at(t, 0),
            ])}
            fill={wall.accent}
          />
        ))}
      {wall.pattern === 'brick' &&
        Array.from({ length: BRICK_ROWS }, (_, row) => {
          const h = WALL_H / BRICK_ROWS;
          const start = at(0, row * h);
          const end = at(length, row * h);
          return (
            <g key={row} stroke={wall.accent} strokeWidth="1">
              <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
              {Array.from({ length: length * 2 }, (_, i) => {
                const t = i / 2 + (row % 2 === 0 ? 0.25 : 0);
                const low = at(t, row * h);
                const high = at(t, (row + 1) * h);
                return (
                  <line key={i} x1={low.x} y1={low.y} x2={high.x} y2={high.y} />
                );
              })}
            </g>
          );
        })}
      {/* 걸레받이 */}
      <polygon
        points={toPoints([at(0, 6), at(length, 6), at(length, 0), at(0, 0)])}
        fill="#FFFFFF"
        opacity="0.75"
      />
      <polygon
        points={toPoints([at(0, WALL_H), at(length, WALL_H), at(length, 0), at(0, 0)])}
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
    </g>
  );

  const [sky] = useState(() => getSky(new Date().getHours()));
  const winStart = Math.max(0.7, cols * 0.4);
  const winEnd = winStart + 1.5;
  const winMid = (winStart + winEnd) / 2;
  const winTop = WALL_H - 14;
  const winBottom = 32;
  const winCenter = (winTop + winBottom) / 2;

  const left = project(0, rows);
  const bottom = project(cols, rows);
  const right = project(cols, 0);
  const drop = (p: { x: number; y: number }) => ({ x: p.x, y: p.y + SLAB_H });

  return (
    <g pointerEvents="none">
      {renderWall(onLeft, rows, wall.primary, 'left')}
      {renderWall(onRight, cols, wall.secondary, 'right')}

      {/* 창문 */}
      <g strokeLinejoin="round">
        <polygon
          points={toPoints([
            onRight(winStart, winTop),
            onRight(winEnd, winTop),
            onRight(winEnd, winBottom),
            onRight(winStart, winBottom),
          ])}
          fill={sky.top}
        />
        <polygon
          points={toPoints([
            onRight(winStart, winCenter),
            onRight(winEnd, winCenter),
            onRight(winEnd, winBottom),
            onRight(winStart, winBottom),
          ])}
          fill={sky.bottom}
        />
        {sky.night &&
          [0.25, 0.6, 1.1, 1.3].map((t, i) => {
            const star = onRight(winStart + t, winTop - 6 - (i % 2) * 9);
            return (
              <rect key={t} x={star.x} y={star.y} width="2" height="2" fill="#FEF3C7" />
            );
          })}
        <line
          x1={onRight(winMid, winTop).x}
          y1={onRight(winMid, winTop).y}
          x2={onRight(winMid, winBottom).x}
          y2={onRight(winMid, winBottom).y}
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <polygon
          points={toPoints([
            onRight(winStart, winTop),
            onRight(winEnd, winTop),
            onRight(winEnd, winBottom),
            onRight(winStart, winBottom),
          ])}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
        />
        <polygon
          points={toPoints([
            onRight(winStart - 0.07, winTop + 2),
            onRight(winEnd + 0.07, winTop + 2),
            onRight(winEnd + 0.07, winBottom - 2),
            onRight(winStart - 0.07, winBottom - 2),
          ])}
          fill="none"
          stroke={OUTLINE}
          strokeWidth="1"
        />
      </g>

      {/* 바닥 */}
      {Array.from({ length: cols * rows }, (_, i) => {
        const x = i % cols;
        const y = Math.floor(i / cols);
        const corners = [
          project(x, y),
          project(x + 1, y),
          project(x + 1, y + 1),
          project(x, y + 1),
        ];
        const alternate =
          floor.pattern === 'plank' ? y % 2 === 1 : (x + y) % 2 === 1;
        return (
          <polygon
            key={i}
            points={toPoints(corners)}
            fill={alternate ? floor.secondary : floor.primary}
            stroke={floor.pattern === 'plank' ? 'none' : floor.accent}
            strokeWidth="0.75"
          />
        );
      })}
      {floor.pattern === 'plank' &&
        Array.from({ length: rows * 3 + 1 }, (_, i) => {
          const start = project(0, i / 3);
          const end = project(cols, i / 3);
          return (
            <g key={i} stroke={floor.accent} strokeWidth="0.75">
              <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
              {i < rows * 3 &&
                Array.from({ length: Math.ceil(cols / 2) }, (_, j) => {
                  const t = j * 2 + ((i % 3) + 1) * 0.6;
                  if (t >= cols) return null;
                  const a = project(t, i / 3);
                  const b = project(t, (i + 1) / 3);
                  return <line key={j} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
                })}
            </g>
          );
        })}

      {/* 받침 */}
      <polygon
        points={toPoints([left, bottom, drop(bottom), drop(left)])}
        fill="#94A3B8"
        stroke="#475569"
        strokeWidth="1.2"
      />
      <polygon
        points={toPoints([bottom, right, drop(right), drop(bottom)])}
        fill="#64748B"
        stroke="#475569"
        strokeWidth="1.2"
      />
    </g>
  );
}
