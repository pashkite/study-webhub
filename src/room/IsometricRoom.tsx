import { useState } from 'react';
import type { PlacedFurniture } from '../core/types';
import { getFurnitureById } from './furnitureCatalog';
import { getHouseTier } from './houseTiers';
import { PixelFurniture } from './PixelFurniture';

const TILE_W = 64;
const TILE_H = 32;
const WALL_H = 68;
const SLAB_H = 10;

interface IsometricRoomProps {
  tierId: number;
  placed: PlacedFurniture[];
  /** Compact preview mode (used in Home right column) vs interactive editor (/room) */
  interactive?: boolean;
  selectedFurnitureId?: string | null;
  onTileClick?: (x: number, y: number, existing?: PlacedFurniture) => void;
  /** Optional explicit max width for scaling */
  maxWidth?: number;
}

/**
 * 2:1 아이소메트릭 도트 방 컴포넌트.
 * - 기본 타일 64×32px, image-rendering: pixelated
 * - 타일 좌표 (x, y) 기반 zIndex = x + y 정렬 규칙 적용
 */
export function IsometricRoom({
  tierId,
  placed,
  interactive = false,
  selectedFurnitureId = null,
  onTileClick,
  maxWidth,
}: IsometricRoomProps) {
  const tier = getHouseTier(tierId);
  const [hoveredTile, setHoveredTile] = useState<{ x: number; y: number } | null>(
    null
  );

  const cols = tier.width;
  const rows = tier.height;

  // Compute logical isometric canvas dimensions
  const padX = 28;
  const padTop = WALL_H + 22;
  const padBottom = SLAB_H + 24;

  const logicalW = (cols + rows) * (TILE_W / 2) + padX * 2;
  const logicalH = (cols + rows) * (TILE_H / 2) + padTop + padBottom;
  const originX = rows * (TILE_W / 2) + padX;
  const originY = padTop;

  const project = (x: number, y: number) => ({
    cx: originX + (x - y) * (TILE_W / 2),
    cy: originY + (x + y) * (TILE_H / 2),
  });

  // Outer room corners for walls & slab
  const topCorner = project(0, 0);
  const rightCorner = project(cols, 0);
  const bottomCorner = project(cols, rows);
  const leftCorner = project(0, rows);

  // Build sorted floor tiles
  const tiles: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      tiles.push({ x, y });
    }
  }

  // Sort placed furniture strictly by zIndex = x + y
  const sortedPlaced = [...placed]
    .filter((p) => p.x >= 0 && p.y >= 0 && p.x < cols && p.y < rows)
    .sort((a, b) => a.x + a.y - (b.x + b.y));

  // Auto-fit scale for larger rooms or compact previews
  const targetWidth = maxWidth ?? (interactive ? 580 : 240);
  const scale = Math.min(1, targetWidth / logicalW);
  const scaledW = Math.round(logicalW * scale);
  const scaledH = Math.round(logicalH * scale);

  return (
    <div
      className="relative mx-auto flex items-center justify-center overflow-hidden select-none"
      style={{ width: scaledW, height: scaledH }}
    >
      <div
        className="pixelated relative origin-top-left"
        style={{
          width: logicalW,
          height: logicalH,
          transform: `scale(${scale})`,
        }}
      >
        {/* Base SVG layer: Back walls, window, floor diamond tiles, and slab */}
        <svg
          width={logicalW}
          height={logicalH}
          viewBox={`0 0 ${logicalW} ${logicalH}`}
          shapeRendering="crispEdges"
          className="pixelated absolute inset-0"
        >
          {/* Left Back Wall (along y-axis from (0,0) to (0,rows)) */}
          <polygon
            points={`
              ${topCorner.cx},${topCorner.cy - WALL_H}
              ${leftCorner.cx},${leftCorner.cy - WALL_H}
              ${leftCorner.cx},${leftCorner.cy}
              ${topCorner.cx},${topCorner.cy}
            `}
            fill={tier.wallLeftColor}
            stroke="#64748B"
            strokeWidth="1.5"
          />

          {/* Right Back Wall (along x-axis from (0,0) to (cols,0)) */}
          <polygon
            points={`
              ${topCorner.cx},${topCorner.cy - WALL_H}
              ${rightCorner.cx},${rightCorner.cy - WALL_H}
              ${rightCorner.cx},${rightCorner.cy}
              ${topCorner.cx},${topCorner.cy}
            `}
            fill={tier.wallRightColor}
            stroke="#64748B"
            strokeWidth="1.5"
          />

          {/* Pixel Window on Right Back Wall */}
          {(() => {
            const winStart = project(Math.max(0.6, cols * 0.35), 0);
            const winEnd = project(Math.min(cols - 0.4, cols * 0.35 + 1.4), 0);
            const winMid = {
              cx: (winStart.cx + winEnd.cx) / 2,
              cy: (winStart.cy + winEnd.cy) / 2,
            };
            const topOffset = WALL_H - 14;
            const botOffset = 22;
            return (
              <g>
                <polygon
                  points={`
                    ${winStart.cx},${winStart.cy - topOffset}
                    ${winEnd.cx},${winEnd.cy - topOffset}
                    ${winEnd.cx},${winEnd.cy - botOffset}
                    ${winStart.cx},${winStart.cy - botOffset}
                  `}
                  fill="#E0F2FE"
                  stroke="#64748B"
                  strokeWidth="1.5"
                />
                <line
                  x1={winMid.cx}
                  y1={winMid.cy - topOffset}
                  x2={winMid.cx}
                  y2={winMid.cy - botOffset}
                  stroke="#94A3B8"
                  strokeWidth="1.5"
                />
              </g>
            );
          })()}

          {/* Floor Tiles (64x32 diamonds) */}
          {tiles.map(({ x, y }) => {
            const p = project(x, y);
            const isAlt = (x + y) % 2 === 1;
            const isHovered =
              interactive && hoveredTile?.x === x && hoveredTile?.y === y;
            const existing = sortedPlaced.find((item) => item.x === x && item.y === y);

            const diamondPoints = `
              ${p.cx},${p.cy}
              ${p.cx + TILE_W / 2},${p.cy + TILE_H / 2}
              ${p.cx},${p.cy + TILE_H}
              ${p.cx - TILE_W / 2},${p.cy + TILE_H / 2}
            `;

            const fill = isHovered
              ? selectedFurnitureId
                ? '#BFDBFE'
                : '#E2E8F0'
              : isAlt
                ? tier.floorAltColor
                : tier.floorColor;

            return (
              <polygon
                key={`${x}-${y}`}
                points={diamondPoints}
                fill={fill}
                stroke={isHovered ? '#3B82F6' : '#CBD5E1'}
                strokeWidth={isHovered ? 1.5 : 1}
                className={interactive ? 'cursor-pointer transition-colors' : ''}
                onMouseEnter={
                  interactive ? () => setHoveredTile({ x, y }) : undefined
                }
                onMouseLeave={
                  interactive ? () => setHoveredTile(null) : undefined
                }
                onClick={
                  interactive && onTileClick
                    ? () => onTileClick(x, y, existing)
                    : undefined
                }
              />
            );
          })}

          {/* Front Left Floor Slab */}
          <polygon
            points={`
              ${leftCorner.cx},${leftCorner.cy}
              ${bottomCorner.cx},${bottomCorner.cy}
              ${bottomCorner.cx},${bottomCorner.cy + SLAB_H}
              ${leftCorner.cx},${leftCorner.cy + SLAB_H}
            `}
            fill="#94A3B8"
            stroke="#475569"
            strokeWidth="1.2"
          />

          {/* Front Right Floor Slab */}
          <polygon
            points={`
              ${bottomCorner.cx},${bottomCorner.cy}
              ${rightCorner.cx},${rightCorner.cy}
              ${rightCorner.cx},${rightCorner.cy + SLAB_H}
              ${bottomCorner.cx},${bottomCorner.cy + SLAB_H}
            `}
            fill="#64748B"
            stroke="#475569"
            strokeWidth="1.2"
          />
        </svg>

        {/* Furniture Layer strictly sorted by zIndex = x + y */}
        {sortedPlaced.map((item) => {
          const p = project(item.x, item.y);
          const catalogItem = getFurnitureById(item.furnitureId);
          return (
            <div
              key={item.instanceId}
              title={
                interactive && catalogItem
                  ? `${catalogItem.name} (클릭하여 회수)`
                  : catalogItem?.name
              }
              style={{
                position: 'absolute',
                left: p.cx - 32,
                top: p.cy - 26,
                width: 64,
                height: 64,
                zIndex: item.x + item.y + 1,
                pointerEvents: 'none',
              }}
            >
              <PixelFurniture furnitureId={item.furnitureId} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
