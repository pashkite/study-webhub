import { getFurnitureById } from './furnitureCatalog';
import { getModelHeight, renderModel } from './furnitureModels';
import { toScreen } from './isometric';

/** 칸 원점 기준의 가구 그림. 방 SVG 안에 넣어 사용합니다. */
export function FurnitureSprite({
  furnitureId,
  rotation = 0,
  litFromRight = false,
}: {
  furnitureId: string;
  rotation?: number;
  litFromRight?: boolean;
}) {
  const [width, depth] = getFurnitureById(furnitureId)?.size ?? [1, 1];
  const { shapes, discs, glow } = renderModel(
    furnitureId,
    width,
    depth,
    rotation,
    litFromRight
  );
  return (
    <>
      {discs.map((disc, i) => (
        <ellipse key={i} {...disc} />
      ))}
      {shapes.map((shape) => (
        <g
          key={shape.key}
          opacity={shape.opacity}
          stroke={shape.stroke}
          strokeWidth="0.35"
          strokeLinejoin="round"
        >
          {shape.faces.map((face, i) => (
            <polygon key={i} points={face.points} fill={face.fill} />
          ))}
        </g>
      ))}
      {glow && (
        <circle
          cx={glow.cx}
          cy={glow.cy}
          r={glow.r}
          fill="url(#lamp-glow)"
          pointerEvents="none"
        />
      )}
    </>
  );
}

/** 가구 하나를 단독으로 보여줍니다(목록, 상점용). */
export function PixelFurniture({
  furnitureId,
  className = '',
}: {
  furnitureId: string;
  className?: string;
}) {
  const item = getFurnitureById(furnitureId);
  const [width, layoutDepth] = item?.size ?? [1, 1];
  const depth = item?.layer === 'wall' ? 0.2 : layoutDepth;
  const top = -getModelHeight(furnitureId);
  const minX = toScreen(0, depth).x;
  const maxX = toScreen(width, 0).x;
  const minY = toScreen(0, 0, -top).y;
  const maxY = toScreen(width, depth).y;
  // 작은 소품이 지나치게 크게 보이지 않도록 최소 범위를 둡니다.
  const size = Math.max(maxX - minX, maxY - minY, 44) + 6;
  const viewBox = [
    (minX + maxX - size) / 2,
    (minY + maxY - size) / 2,
    size,
    size,
  ].join(' ');

  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label={item?.name ?? furnitureId}
      className={`pointer-events-none select-none ${className}`}
    >
      <FurnitureSprite furnitureId={furnitureId} />
    </svg>
  );
}
