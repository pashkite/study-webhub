import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import type { PlacedFurniture, RoomState } from '../core/types';
import { FurnitureSprite } from './PixelFurniture';
import { getFurnitureById, getFurnitureLayer } from './furnitureCatalog';
import { getHouseTier } from './houseTiers';
import { TILE_H, createRoomGeometry, toPoints, type Point } from './isometric';
import { RoomShell } from './RoomShell';
import { getRoomStyle } from './roomStyles';

/** 이보다 적게 움직이면 끌기가 아니라 누르기로 봅니다(화면 픽셀). */
const DRAG_THRESHOLD = 6;

const ARROW_STEPS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

interface RoomEditorHandlers {
  selectedId: string | null;
  onSelect: (furnitureId: string | null) => void;
  /** 선택한 가구를 타일에 놓거나 옮깁니다. */
  onPlace: (furnitureId: string, x: number, y: number) => void;
}

interface IsometricRoomProps {
  room: Pick<RoomState, 'tierId' | 'placed' | 'wallStyleId' | 'floorStyleId'>;
  maxWidth: number;
  /** 지정하면 가구를 선택하고 옮길 수 있습니다. */
  editor?: RoomEditorHandlers;
}

interface DragState {
  furnitureId: string;
  pointerId: number;
  start: Point;
  /** 누른 지점과 가구가 놓인 타일 중심의 차이 */
  grabOffset: Point;
  moved: boolean;
  target: Point | null;
}

/** 2:1 아이소메트릭 도트 방. 하나의 SVG라서 크기에 맞춰 함께 확대·축소됩니다. */
export function IsometricRoom({ room, maxWidth, editor }: IsometricRoomProps) {
  const tier = getHouseTier(room.tierId);
  const cols = tier.width;
  const rows = tier.height;
  const geometry = createRoomGeometry(cols, rows);
  const { project } = geometry;

  const svgRef = useRef<SVGSVGElement>(null);
  const [hovered, setHovered] = useState<Point | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  // 가구를 짚었을 때만 화면 스크롤을 막아 터치로 끌 수 있게 합니다.
  // SVG 내부 요소에는 touch-action이 적용되지 않아 직접 막아야 합니다.
  const editable = editor !== undefined;
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !editable) return;
    const preventScroll = (e: TouchEvent) => {
      if ((e.target as Element).closest('[data-furniture]')) e.preventDefault();
    };
    svg.addEventListener('touchstart', preventScroll, { passive: false });
    return () => svg.removeEventListener('touchstart', preventScroll);
  }, [editable]);

  const selectedId = editor?.selectedId ?? null;
  const selectedPlaced = room.placed.find((p) => p.furnitureId === selectedId);
  const isPlacingNew = selectedId !== null && !selectedPlaced;

  // 러그처럼 바닥에 까는 가구를 먼저, 나머지는 뒤에서 앞 순서로 그립니다.
  const sorted = room.placed
    .filter((p) => p.x < cols && p.y < rows)
    .sort((a, b) => {
      const floorA = getFurnitureLayer(a.furnitureId) === 'floor' ? 0 : 1;
      const floorB = getFurnitureLayer(b.furnitureId) === 'floor' ? 0 : 1;
      return floorA - floorB || a.x + a.y - (b.x + b.y);
    });

  const toRoomPoint = (e: PointerEvent): Point => {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
    return { x: p.x, y: p.y };
  };

  const tileCenter = (tile: Point): Point => {
    const top = project(tile.x, tile.y);
    return { x: top.x, y: top.y + TILE_H / 2 };
  };

  const handleFurnitureDown = (e: PointerEvent, item: PlacedFurniture) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    const point = toRoomPoint(e);
    const center = tileCenter(item);
    setDrag({
      furnitureId: item.furnitureId,
      pointerId: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      grabOffset: { x: point.x - center.x, y: point.y - center.y },
      moved: false,
      target: null,
    });
  };

  const handlePointerMove = (e: PointerEvent) => {
    const point = toRoomPoint(e);
    if (!drag) {
      setHovered(geometry.tileAt(point));
      return;
    }
    if (e.pointerId !== drag.pointerId) return;
    const distance = Math.hypot(
      e.clientX - drag.start.x,
      e.clientY - drag.start.y
    );
    if (!drag.moved && distance < DRAG_THRESHOLD) return;
    if (!drag.moved) editor?.onSelect(drag.furnitureId);
    setDrag({
      ...drag,
      moved: true,
      target: geometry.tileAt({
        x: point.x - drag.grabOffset.x,
        y: point.y - drag.grabOffset.y,
      }),
    });
  };

  const handlePointerUp = (e: PointerEvent) => {
    if (!editor) return;
    if (drag) {
      if (e.pointerId !== drag.pointerId) return;
      if (!drag.moved) {
        editor.onSelect(
          drag.furnitureId === selectedId ? null : drag.furnitureId
        );
      } else if (drag.target) {
        editor.onPlace(drag.furnitureId, drag.target.x, drag.target.y);
      }
      setDrag(null);
      return;
    }
    const tile = geometry.tileAt(toRoomPoint(e));
    if (tile && selectedId) editor.onPlace(selectedId, tile.x, tile.y);
  };

  const handleKeyDown = (e: KeyboardEvent, item: PlacedFurniture) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      editor?.onSelect(
        item.furnitureId === selectedId ? null : item.furnitureId
      );
      return;
    }
    const step = ARROW_STEPS[e.key];
    if (!step || item.furnitureId !== selectedId) return;
    e.preventDefault();
    const x = item.x + step.x;
    const y = item.y + step.y;
    if (x >= 0 && y >= 0 && x < cols && y < rows) {
      editor?.onPlace(item.furnitureId, x, y);
    }
  };

  const renderSprite = (item: {
    furnitureId: string;
    x: number;
    y: number;
    flipped?: boolean;
  }) => {
    const p = project(item.x, item.y);
    return (
      <g
        transform={
          item.flipped
            ? `translate(${p.x + 32} ${p.y - 26}) scale(-1 1)`
            : `translate(${p.x - 32} ${p.y - 26})`
        }
      >
        <FurnitureSprite furnitureId={item.furnitureId} />
      </g>
    );
  };

  const renderTileOutline = (tile: Point, color: string) => (
    <polygon
      points={toPoints([
        project(tile.x, tile.y),
        project(tile.x + 1, tile.y),
        project(tile.x + 1, tile.y + 1),
        project(tile.x, tile.y + 1),
      ])}
      fill={color}
      fillOpacity="0.3"
      stroke={color}
      strokeWidth="1.5"
      pointerEvents="none"
    />
  );

  // 놓일 자리를 미리 보여 줄 가구와 타일
  const previewTile = drag?.moved ? drag.target : selectedId ? hovered : null;
  const previewId = drag?.moved ? drag.furnitureId : selectedId;
  const previewSource = room.placed.find((p) => p.furnitureId === previewId);
  const showGhost = drag?.moved || isPlacingNew;
  const occupied =
    previewTile !== null &&
    previewId !== null &&
    room.placed.some(
      (p) =>
        p.furnitureId !== previewId &&
        p.x === previewTile.x &&
        p.y === previewTile.y &&
        getFurnitureLayer(p.furnitureId) === getFurnitureLayer(previewId)
    );

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      shapeRendering="crispEdges"
      role={editor ? 'group' : 'img'}
      aria-label={`${tier.name} 방`}
      className="mx-auto block h-auto w-full select-none"
      style={{ maxWidth }}
      onPointerMove={editor ? handlePointerMove : undefined}
      onPointerUp={editor ? handlePointerUp : undefined}
      onPointerCancel={editor ? () => setDrag(null) : undefined}
      onPointerLeave={editor ? () => setHovered(null) : undefined}
    >
      <RoomShell
        tier={tier}
        geometry={geometry}
        wall={getRoomStyle('wall', room.wallStyleId, tier)}
        floor={getRoomStyle('floor', room.floorStyleId, tier)}
      />

      {selectedPlaced && !drag?.moved && renderTileOutline(selectedPlaced, '#3B82F6')}
      {previewTile &&
        renderTileOutline(
          previewTile,
          occupied && isPlacingNew ? '#EF4444' : '#3B82F6'
        )}

      {sorted.map((item) => {
        const name = getFurnitureById(item.furnitureId)?.name ?? '가구';
        const isDragged = drag?.moved && drag.furnitureId === item.furnitureId;
        return (
          <g
            key={item.instanceId}
            opacity={isDragged ? 0.35 : 1}
            // 새 가구를 놓는 중에는 앞 가구에 가려진 타일도 누를 수 있게 합니다.
            pointerEvents={editor && !isPlacingNew ? undefined : 'none'}
            {...(editor && {
              'data-furniture': true,
              role: 'button',
              tabIndex: 0,
              'aria-label': `${name} 선택`,
              'aria-pressed': item.furnitureId === selectedId,
              onPointerDown: (e: PointerEvent) => handleFurnitureDown(e, item),
              onKeyDown: (e: KeyboardEvent) => handleKeyDown(e, item),
              className: 'cursor-grab outline-none focus-visible:opacity-70',
            })}
          >
            <title>{name}</title>
            {renderSprite(item)}
          </g>
        );
      })}

      {showGhost && previewTile && previewId && !(occupied && isPlacingNew) && (
        <g opacity="0.7" pointerEvents="none">
          {renderSprite({
            furnitureId: previewId,
            ...previewTile,
            flipped: previewSource?.flipped,
          })}
        </g>
      )}
    </svg>
  );
}
