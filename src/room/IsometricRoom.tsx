import { Pet } from './Pet';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import type { PlacedFurniture, RoomState } from '../core/types';
import { FurnitureSprite } from './PixelFurniture';
import { getFurnitureById } from './furnitureCatalog';
import { getModelHeight } from './furnitureModels';
import { getHouseTier } from './houseTiers';
import {
  getRoomViewBox,
  polygon,
  sortBackToFront,
  toFloor,
  toScreen,
  toWall,
  type Bounds,
  type Point,
} from './isometric';
import {
  getElevation,
  getFootprint,
  getLayer,
  getSupport,
  moveItem,
} from './layout';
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

type Target = Pick<PlacedFurniture, 'x' | 'y' | 'wall'>;

interface RoomEditorHandlers {
  /** 선택한 가구의 instanceId */
  selectedId: string | null;
  onSelect: (instanceId: string | null) => void;
  onMove: (instanceId: string, target: Target) => void;
  onRotate: (instanceId: string) => void;
}

interface IsometricRoomProps {
  room: Pick<RoomState, 'tierId' | 'placed' | 'wallStyleId' | 'floorStyleId'>;
  maxWidth: number;
  /** 지정하면 가구를 선택하고 옮길 수 있습니다. */
  editor?: RoomEditorHandlers;
}

interface DragState {
  item: PlacedFurniture;
  pointerId: number;
  startClient: Point;
  startPoint: Point;
  target: Target | null;
}

/** 아이소메트릭 방. 하나의 SVG라서 크기에 맞춰 함께 확대·축소됩니다. */
export function IsometricRoom({ room, maxWidth, editor }: IsometricRoomProps) {
  const tier = getHouseTier(room.tierId);
  const svgRef = useRef<SVGSVGElement>(null);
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

  // 끄는 동안에는 놓을 수 있는 자리면 옮긴 모습을, 아니면 빨간 자리 표시를 보여줍니다.
  const preview = drag?.target
    ? moveItem(room.placed, drag.item.instanceId, drag.target, tier)
    : null;
  const placed = preview ?? room.placed;
  const blockedItem =
    drag?.target && !preview ? { ...drag.item, ...drag.target } : null;

  const toPoint = (e: PointerEvent): Point => {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
    return { x: p.x, y: p.y };
  };

  const getTarget = (item: PlacedFurniture, from: Point, to: Point): Target => {
    if (item.wall) {
      const { w } = getFootprint(item.furnitureId, item.rotation);
      const start = toWall(from);
      const end = toWall(to);
      const grabbed = start.wall === item.wall ? start.t - item.x : w / 2;
      return { x: Math.round(end.t - grabbed), y: 0, wall: end.wall };
    }
    const start = toFloor(from);
    const end = toFloor(to);
    return {
      x: Math.round(item.x + end.x - start.x),
      y: Math.round(item.y + end.y - start.y),
    };
  };

  const handlePointerDown = (e: PointerEvent, item: PlacedFurniture) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    setDrag({
      item,
      pointerId: e.pointerId,
      startClient: { x: e.clientX, y: e.clientY },
      startPoint: toPoint(e),
      target: null,
    });
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const distance = Math.hypot(
      e.clientX - drag.startClient.x,
      e.clientY - drag.startClient.y
    );
    if (!drag.target && distance < DRAG_THRESHOLD) return;
    if (!drag.target) editor?.onSelect(drag.item.instanceId);
    setDrag({
      ...drag,
      target: getTarget(drag.item, drag.startPoint, toPoint(e)),
    });
  };

  const handlePointerUp = (e: PointerEvent) => {
    if (!editor) return;
    if (!drag) {
      // 빈 곳을 누르면 선택한 가구를 그 자리로 옮깁니다.
      const selected = room.placed.find((p) => p.instanceId === selectedId);
      if (!selected) return;
      const { w, d } = getFootprint(selected.furnitureId, selected.rotation);
      const point = toPoint(e);
      if (selected.wall) {
        const { wall, t } = toWall(point);
        editor.onMove(selected.instanceId, {
          x: Math.round(t - w / 2),
          y: 0,
          wall,
        });
      } else {
        const cell = toFloor(point);
        editor.onMove(selected.instanceId, {
          x: Math.round(cell.x - w / 2),
          y: Math.round(cell.y - d / 2),
        });
      }
      return;
    }
    if (e.pointerId !== drag.pointerId) return;
    const { instanceId } = drag.item;
    if (!drag.target) {
      editor.onSelect(instanceId === selectedId ? null : instanceId);
    } else if (preview) {
      editor.onMove(instanceId, drag.target);
    }
    setDrag(null);
  };

  const handleKeyDown = (e: KeyboardEvent, item: PlacedFurniture) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      editor?.onSelect(item.instanceId === selectedId ? null : item.instanceId);
      return;
    }
    if (item.instanceId !== selectedId) return;
    if (e.key === 'r' || e.key === 'R') {
      editor?.onRotate(item.instanceId);
      return;
    }
    const step = ARROW_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    if (item.wall) {
      // 왼쪽 벽은 화면 왼쪽으로 갈수록 칸 번호가 커집니다.
      const forward = item.wall === 'left' ? -1 : 1;
      editor?.onMove(item.instanceId, {
        ...item,
        x: item.x + (step.x + step.y) * forward,
      });
    } else {
      editor?.onMove(item.instanceId, {
        x: item.x + step.x,
        y: item.y + step.y,
      });
    }
  };

  const getBounds = (item: PlacedFurniture): Bounds => {
    const { w, d } = getFootprint(item.furnitureId, item.rotation);
    const z0 = getElevation(item, placed);
    const catalog = getFurnitureById(item.furnitureId);
    // 위에 소품이 올라가는 가구는 윗면까지만 높이로 봅니다.
    const hasItemsOnTop = placed.some(
      (p) => getSupport(p, placed)?.instanceId === item.instanceId
    );
    const height =
      hasItemsOnTop && catalog?.surface !== undefined
        ? catalog.surface
        : getModelHeight(item.furnitureId);
    return {
      x0: item.x,
      x1: item.x + w,
      y0: item.y,
      y1: item.y + d,
      z0,
      z1: z0 + height,
    };
  };

  const inLayer = (...layers: string[]) =>
    placed.filter((p) => layers.includes(getLayer(p.furnitureId)));
  const drawOrder = [
    ...inLayer('floor'),
    ...inLayer('wall'),
    ...sortBackToFront(inLayer('object', 'small'), getBounds),
  ];

  const getTransform = (item: PlacedFurniture) => {
    if (item.wall) {
      const z = getFurnitureById(item.furnitureId)?.mountHeight ?? 0;
      const p =
        item.wall === 'left' ? toScreen(0, item.x, z) : toScreen(item.x, 0, z);
      return `translate(${p.x} ${p.y})`;
    }
    const p = toScreen(item.x, item.y, getElevation(item, placed));
    return `translate(${p.x} ${p.y})`;
  };

  const renderOutline = (item: PlacedFurniture, color: string) => {
    const { w, d } = getFootprint(item.furnitureId, item.rotation);
    const { x, y } = item;
    let points: string;
    if (item.wall) {
      const z0 = getFurnitureById(item.furnitureId)?.mountHeight ?? 0;
      const z1 = z0 + getModelHeight(item.furnitureId);
      const at = (t: number, z: number): [number, number, number] =>
        item.wall === 'left' ? [0, t, z] : [t, 0, z];
      points = polygon([at(x, z1), at(x + w, z1), at(x + w, z0), at(x, z0)]);
    } else {
      const z = getElevation(item, placed);
      points = polygon([
        [x, y, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ]);
    }
    return (
      <polygon
        points={points}
        fill={color}
        fillOpacity="0.28"
        stroke={color}
        strokeWidth="1.4"
        strokeLinejoin="round"
        pointerEvents="none"
      />
    );
  };

  const isDragging = Boolean(drag?.target);

  return (
    <svg
      ref={svgRef}
      viewBox={getRoomViewBox(tier.width, tier.height)}
      role={editor ? 'group' : 'img'}
      aria-label={`${tier.name} 방`}
      className="mx-auto block h-auto w-full select-none"
      style={{ maxWidth }}
      onPointerMove={editor ? handlePointerMove : undefined}
      onPointerUp={editor ? handlePointerUp : undefined}
      onPointerCancel={editor ? () => setDrag(null) : undefined}
    >
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity="0.75" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <RoomShell
        tier={tier}
        wall={getRoomStyle('wall', room.wallStyleId, tier)}
        floor={getRoomStyle('floor', room.floorStyleId, tier)}
      />

      <Pet tier={tier} placed={placed} />
      {drawOrder.map((item) => {
        const name = getFurnitureById(item.furnitureId)?.name ?? '가구';
        const isSelected = item.instanceId === selectedId;
        const layer = getLayer(item.furnitureId);
        const { w, d } = getFootprint(item.furnitureId, item.rotation);
        return (
          <g key={item.instanceId}>
            {isSelected && renderOutline(item, '#3B82F6')}
            <g
              transform={getTransform(item)}
              opacity={
                isDragging && drag?.item.instanceId === item.instanceId
                  ? 0.8
                  : 1
              }
              {...(editor && {
                'data-furniture': item.furnitureId,
                role: 'button',
                tabIndex: 0,
                'aria-label': `${name} 선택`,
                'aria-pressed': isSelected,
                onPointerDown: (e: PointerEvent) => handlePointerDown(e, item),
                onKeyDown: (e: KeyboardEvent) => handleKeyDown(e, item),
                className: 'cursor-grab outline-none focus-visible:opacity-70',
              })}
            >
              <title>{name}</title>
              {(layer === 'object' || layer === 'small') && (
                <polygon
                  points={polygon([
                    [0.04, 0.04],
                    [w + 0.12, 0.04],
                    [w + 0.12, d + 0.12],
                    [0.04, d + 0.12],
                  ])}
                  fill="#2B1D10"
                  opacity={layer === 'small' ? 0.08 : 0.13}
                />
              )}
              <FurnitureSprite
                furnitureId={item.furnitureId}
                // 왼쪽 벽에서는 오른쪽을 바라보도록 한 번 돌립니다.
                rotation={item.wall === 'left' ? 1 : item.rotation}
                litFromRight={item.wall === 'left'}
              />
            </g>
          </g>
        );
      })}

      {blockedItem && renderOutline(blockedItem, '#EF4444')}
    </svg>
  );
}
