import {
  polygon,
  shade,
  sortBackToFront,
  toScreen,
  type Bounds,
} from './isometric';

/**
 * 가구 모델. 칸 단위의 상자를 쌓아 만들고, 앞면은 +y(왼쪽 아래)를 향합니다.
 * 상자 하나로 모든 방향의 그림을 만들기 때문에 따로 그리지 않아도 돌릴 수 있습니다.
 */
type Box = [
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: string,
  opacity?: number,
];

interface FurnitureModel {
  boxes: Box[];
  /** 바닥에 깔리는 원: 중심 x, y, 반지름, 색 */
  discs?: [number, number, number, string][];
  /** 은은한 빛: 중심 x, y, z, 반지름(화면 단위) */
  glow?: [number, number, number, number];
}

const WOOD = '#D9A873';
const WOOD_DARK = '#A8744A';
const WALNUT = '#7B4F35';
const WHITE = '#F6F3EE';
const METAL = '#6B7280';
const INK = '#374151';
const BOOK_COLORS = [
  '#E07A5F',
  '#5B8DB8',
  '#E9C46A',
  '#6BA58A',
  '#9A7FB8',
  '#D98BA0',
];

function legs(
  w: number,
  d: number,
  h: number,
  color: string,
  size = 0.14
): Box[] {
  const inset = 0.08;
  return [inset, w - inset - size].flatMap((x) =>
    [inset, d - inset - size].map((y): Box => [x, y, 0, size, size, h, color])
  );
}

function bookRow(
  x: number,
  y: number,
  z: number,
  length: number,
  seed: number
): Box[] {
  const books: Box[] = [];
  let offset = 0;
  for (let i = seed; offset < length - 0.2; i += 1) {
    const width = 0.15 + (i % 3) * 0.05;
    const height = 0.72 + ((i * 7) % 4) * 0.09;
    books.push([
      x + offset,
      y,
      z,
      width,
      0.5,
      height,
      BOOK_COLORS[i % BOOK_COLORS.length],
    ]);
    offset += width + 0.01;
  }
  return books;
}

const MODELS: Record<string, FurnitureModel> = {
  trophy: {
    boxes: [
      [0.15, 0.15, 0, 0.7, 0.7, 0.14, '#7d4936'],
      [0.4, 0.4, 0.14, 0.2, 0.2, 0.4, '#d68c19'],
      [0.18, 0.18, 0.54, 0.64, 0.64, 0.45, '#ffcd44'],
    ],
  },
  ...Object.fromEntries(
    ['#accfeb', '#f5a3b5', '#72bb88', '#e99542'].map((color, i) => [
      'bloom' + i,
      {
        boxes: [
          [0.2, 0.2, 0, 0.6, 0.6, 0.45, '#b77553'],
          [0.45, 0.45, 0.45, 0.1, 0.1, 0.4, '#448953'],
          [0.2, 0.2, 0.8, 0.6, 0.6, 0.4, color],
        ],
      },
    ])
  ),
  desk: {
    boxes: [
      ...legs(3, 1.9, 1.7, WOOD_DARK),
      [2.0, 0.15, 0.55, 0.85, 1.6, 1.15, WOOD],
      [2.08, 1.75, 1.18, 0.69, 0.03, 0.42, shade(WOOD, 0.25)],
      [2.08, 1.75, 0.66, 0.69, 0.03, 0.42, shade(WOOD, 0.25)],
      [2.35, 1.78, 1.36, 0.16, 0.05, 0.06, INK],
      [2.35, 1.78, 0.84, 0.16, 0.05, 0.06, INK],
      [0, 0, 1.7, 3, 1.95, 0.14, shade(WOOD, 0.12)],
    ],
  },
  chair: {
    boxes: [
      ...legs(1, 1, 0.98, WOOD_DARK, 0.11),
      [0.06, 0.08, 0.98, 0.88, 0.86, 0.1, WOOD],
      [0.12, 0.2, 1.08, 0.76, 0.7, 0.1, '#7FA99B'],
      [0.1, 0.06, 1.08, 0.1, 0.1, 1.15, WOOD_DARK],
      [0.8, 0.06, 1.08, 0.1, 0.1, 1.15, WOOD_DARK],
      [0.2, 0.08, 1.65, 0.6, 0.07, 0.5, WOOD],
    ],
  },
  bed: {
    boxes: [
      [0, 0, 0, 3, 0.2, 2.1, WOOD],
      [0.15, 0.2, 0.9, 2.7, 0.05, 1.0, shade(WOOD, 0.2)],
      [0, 0.25, 0.2, 3, 4.55, 0.42, WOOD_DARK],
      [0, 4.8, 0, 3, 0.2, 0.85, WOOD],
      [0.08, 0.25, 0.62, 2.84, 4.5, 0.4, WHITE],
      [0.3, 0.38, 1.02, 1.1, 0.75, 0.22, '#FFFFFF'],
      [1.6, 0.38, 1.02, 1.1, 0.75, 0.22, '#FFFFFF'],
      [0.04, 1.35, 0.62, 2.92, 0.4, 0.52, '#FFFFFF'],
      [0.04, 1.75, 0.62, 2.92, 3.02, 0.5, '#8FB3C9'],
      [0.04, 3.5, 1.12, 2.92, 0.75, 0.05, '#E9C46A'],
    ],
  },
  lamp: {
    boxes: [
      [0.3, 0.3, 0, 0.4, 0.4, 0.07, INK],
      [0.47, 0.47, 0.07, 0.07, 0.07, 0.75, METAL],
      [0.2, 0.2, 0.78, 0.6, 0.6, 0.12, '#F2C14E'],
      [0.26, 0.26, 0.9, 0.48, 0.48, 0.28, '#FCE29A'],
    ],
    glow: [0.5, 0.5, 0.85, 22],
  },
  laptop: {
    boxes: [
      [0.06, 0.36, 0, 0.88, 0.56, 0.05, '#C3C9D2'],
      [0.14, 0.44, 0.05, 0.72, 0.28, 0.01, INK],
      [0.06, 0.28, 0.02, 0.88, 0.06, 0.62, INK],
      [0.11, 0.34, 0.09, 0.78, 0.01, 0.5, '#8FD0F0'],
      [0.18, 0.35, 0.4, 0.4, 0.01, 0.05, '#FFFFFF'],
      [0.18, 0.35, 0.28, 0.55, 0.01, 0.05, '#FFFFFF'],
    ],
  },
  books: {
    boxes: [
      [0.12, 0.22, 0, 0.76, 0.56, 0.14, '#5B8DB8'],
      [0.16, 0.26, 0.14, 0.7, 0.52, 0.12, '#E9C46A'],
      [0.14, 0.24, 0.26, 0.68, 0.54, 0.14, '#E07A5F'],
      [0.28, 0.36, 0.4, 0.3, 0.3, 0.26, WHITE],
      [0.32, 0.4, 0.66, 0.22, 0.22, 0.01, WALNUT],
    ],
  },
  memo_board: {
    boxes: [
      [0, 0, 0, 2, 0.08, 1.4, WOOD],
      [0.1, 0.08, 0.1, 1.8, 0.02, 1.2, '#E8C79A'],
      [0.25, 0.1, 0.72, 0.4, 0.02, 0.42, '#FDE68A'],
      [0.8, 0.1, 0.62, 0.42, 0.02, 0.44, '#BFDBFE'],
      [1.35, 0.1, 0.76, 0.38, 0.02, 0.4, '#FBCFE8'],
      [0.4, 0.1, 0.2, 0.42, 0.02, 0.38, '#BBF7D0'],
      [1.1, 0.1, 0.18, 0.55, 0.02, 0.36, '#FFFFFF'],
    ],
  },
  clock: {
    boxes: [
      [0.08, 0, 0.08, 0.84, 0.1, 0.84, WALNUT],
      [0.16, 0.1, 0.16, 0.68, 0.02, 0.68, '#FFFDF7'],
      [0.48, 0.12, 0.48, 0.05, 0.01, 0.28, INK],
      [0.48, 0.12, 0.48, 0.22, 0.01, 0.05, INK],
    ],
  },
  picture: {
    boxes: [
      [0, 0, 0, 2, 0.08, 1.5, WHITE],
      [0.14, 0.08, 0.14, 1.72, 0.01, 1.22, '#BFE0EE'],
      [0.14, 0.09, 0.14, 1.72, 0.01, 0.45, '#7FB38A'],
      [0.35, 0.1, 0.14, 0.75, 0.01, 0.75, '#5E9275'],
      [1.35, 0.1, 0.95, 0.26, 0.01, 0.26, '#F9D976'],
    ],
  },
  bookshelf: {
    boxes: [
      [0, 0, 0, 2, 0.08, 4.2, shade(WOOD_DARK, -0.1)],
      [0, 0.08, 0, 0.1, 0.8, 4.2, WOOD],
      [1.9, 0.08, 0, 0.1, 0.8, 4.2, WOOD],
      ...[0.05, 1.42, 2.78, 4.1].map((z): Box => [
        0.1,
        0.08,
        z,
        1.8,
        0.8,
        0.1,
        WOOD,
      ]),
      ...bookRow(0.12, 0.25, 0.15, 1.75, 0),
      ...bookRow(0.12, 0.25, 1.52, 1.2, 4),
      [1.4, 0.35, 1.52, 0.38, 0.38, 0.4, WHITE],
      [1.46, 0.41, 1.92, 0.26, 0.26, 0.34, '#6BA58A'],
      ...bookRow(0.4, 0.25, 2.88, 1.5, 9),
    ],
  },
  plant: {
    boxes: [
      [0.2, 0.2, 0, 0.6, 0.6, 0.62, WHITE],
      [0.26, 0.26, 0.62, 0.48, 0.48, 0.03, WALNUT],
      [0.47, 0.47, 0.65, 0.07, 0.07, 0.75, '#5C7F4F'],
      [0.05, 0.3, 1.15, 0.42, 0.34, 0.1, '#6FAF6B'],
      [0.52, 0.12, 1.3, 0.38, 0.36, 0.1, '#5C9C5B'],
      [0.34, 0.55, 1.38, 0.36, 0.42, 0.1, '#7DBD78'],
      [0.22, 0.2, 1.62, 0.42, 0.38, 0.1, '#6FAF6B'],
      [0.45, 0.42, 1.8, 0.36, 0.36, 0.1, '#8CCB86'],
      [0.36, 0.34, 2.02, 0.26, 0.26, 0.12, '#9AD694'],
    ],
  },
  cactus: {
    boxes: [
      [0.28, 0.28, 0, 0.44, 0.44, 0.34, '#D9825B'],
      [0.24, 0.24, 0.28, 0.52, 0.52, 0.1, '#E29A78'],
      [0.38, 0.38, 0.38, 0.24, 0.24, 0.72, '#63A375'],
      [0.18, 0.43, 0.58, 0.2, 0.14, 0.13, '#63A375'],
      [0.18, 0.43, 0.71, 0.13, 0.14, 0.2, '#74B487'],
      [0.62, 0.43, 0.68, 0.18, 0.14, 0.13, '#63A375'],
      [0.68, 0.43, 0.81, 0.13, 0.14, 0.18, '#74B487'],
      [0.43, 0.43, 1.1, 0.14, 0.14, 0.09, '#F29CB7'],
    ],
  },
  globe: {
    boxes: [
      [0.3, 0.3, 0, 0.4, 0.4, 0.08, WALNUT],
      [0.46, 0.46, 0.08, 0.08, 0.08, 0.16, WOOD],
      [0.3, 0.3, 0.24, 0.4, 0.4, 0.12, '#4F8FC0'],
      [0.2, 0.2, 0.36, 0.6, 0.6, 0.36, '#5FA3D6'],
      [0.3, 0.3, 0.72, 0.4, 0.4, 0.12, '#79B8E4'],
      [0.28, 0.8, 0.46, 0.24, 0.01, 0.2, '#7DBD78'],
      [0.58, 0.8, 0.38, 0.14, 0.01, 0.14, '#7DBD78'],
      [0.8, 0.35, 0.44, 0.01, 0.28, 0.2, '#7DBD78'],
      [0.36, 0.36, 0.84, 0.2, 0.2, 0.01, '#FFFFFF'],
    ],
  },
  monitor_desk: {
    boxes: [
      ...legs(4, 1.9, 1.7, METAL),
      [0, 0, 1.7, 4, 1.95, 0.12, WHITE],
      [0.9, 0.3, 1.82, 0.4, 0.3, 0.05, INK],
      [1.05, 0.38, 1.87, 0.1, 0.08, 0.3, INK],
      [0.3, 0.34, 2.1, 1.6, 0.1, 1.0, INK],
      [0.37, 0.44, 2.17, 1.46, 0.01, 0.86, '#7CC4EE'],
      [0.5, 0.45, 2.75, 0.8, 0.01, 0.08, '#FFFFFF'],
      [0.5, 0.45, 2.55, 1.1, 0.01, 0.08, '#D5EEFB'],
      [0.5, 0.45, 2.35, 0.6, 0.01, 0.08, '#D5EEFB'],
      [2.6, 0.3, 1.82, 0.4, 0.3, 0.05, INK],
      [2.75, 0.38, 1.87, 0.1, 0.08, 0.3, INK],
      [2.0, 0.34, 2.1, 1.6, 0.1, 1.0, INK],
      [2.07, 0.44, 2.17, 1.46, 0.01, 0.86, '#8AD6B0'],
      [2.2, 0.45, 2.3, 0.2, 0.01, 0.35, '#FFFFFF'],
      [2.5, 0.45, 2.3, 0.2, 0.01, 0.55, '#FFFFFF'],
      [2.8, 0.45, 2.3, 0.2, 0.01, 0.42, '#FFFFFF'],
      [1.2, 1.1, 1.82, 1.3, 0.42, 0.06, '#D1D5DB'],
      [2.75, 1.18, 1.82, 0.2, 0.28, 0.07, '#D1D5DB'],
    ],
  },
  rug: {
    boxes: [
      [0, 0, 0, 4, 3, 0.03, '#EDE3D2'],
      [0.25, 0.25, 0.03, 3.5, 2.5, 0.005, '#C9B79C'],
      [0.4, 0.4, 0.035, 3.2, 2.2, 0.005, '#F5EDE0'],
      [0.9, 0.9, 0.04, 2.2, 1.2, 0.005, '#DCCBB0'],
    ],
  },
  round_rug: {
    boxes: [],
    discs: [
      [1.5, 1.5, 1.48, '#E3A07A'],
      [1.5, 1.5, 1.2, '#FBE6D6'],
      [1.5, 1.5, 0.85, '#E3A07A'],
      [1.5, 1.5, 0.5, '#FBE6D6'],
    ],
  },
  coffee_table: {
    boxes: [
      ...legs(2, 2, 0.85, WOOD_DARK),
      [0.12, 0.12, 0.3, 1.76, 1.76, 0.06, WOOD_DARK],
      [0, 0, 0.85, 2, 2, 0.13, shade(WOOD, 0.1)],
    ],
  },
  sofa: {
    boxes: [
      ...legs(4, 1.9, 0.2, WALNUT),
      [0, 0, 0.2, 4, 0.55, 1.95, '#7D97AD'],
      [0, 0.55, 0.2, 0.45, 1.35, 1.2, '#8CA6BB'],
      [3.55, 0.55, 0.2, 0.45, 1.35, 1.2, '#8CA6BB'],
      [0.45, 0.55, 0.2, 3.1, 1.35, 0.45, '#7D97AD'],
      [0.47, 0.6, 0.65, 1.52, 1.32, 0.32, '#A3BACB'],
      [2.01, 0.6, 0.65, 1.52, 1.32, 0.32, '#A3BACB'],
      [0.55, 0.62, 0.97, 0.75, 0.25, 0.7, '#F0C987'],
      [2.75, 0.62, 0.97, 0.7, 0.25, 0.65, '#E59F8B'],
    ],
  },
  beanbag: {
    boxes: [
      [0.15, 0.15, 0, 1.7, 1.7, 0.45, '#E59A5C'],
      [0.05, 0.05, 0.12, 1.9, 1.9, 0.3, '#EDA96F'],
      [0.25, 0.1, 0.45, 1.5, 1.45, 0.35, '#F0B27D'],
      [0.35, 0.1, 0.8, 1.3, 0.75, 0.5, '#F0B27D'],
      [0.55, 0.15, 1.3, 0.9, 0.5, 0.25, '#F5C196'],
    ],
  },
  wardrobe: {
    boxes: [
      [0.08, 0.08, 0, 2.84, 1.34, 0.15, WOOD_DARK],
      [0, 0, 0.15, 3, 1.5, 4.4, WHITE],
      [0.08, 1.5, 0.28, 1.4, 0.04, 4.1, '#FFFFFF'],
      [1.52, 1.5, 0.28, 1.4, 0.04, 4.1, '#FFFFFF'],
      [1.3, 1.54, 2.0, 0.07, 0.06, 0.6, WOOD_DARK],
      [1.63, 1.54, 2.0, 0.07, 0.06, 0.6, WOOD_DARK],
    ],
  },
  aquarium: {
    boxes: [
      [0, 0, 0, 2, 0.95, 1.35, WOOD],
      [0.08, 0.95, 0.12, 0.9, 0.03, 1.1, shade(WOOD, 0.2)],
      [1.02, 0.95, 0.12, 0.9, 0.03, 1.1, shade(WOOD, 0.2)],
      [0.05, 0.05, 1.35, 1.9, 0.85, 0.16, '#EBD9A8'],
      [0.05, 0.05, 1.51, 1.9, 0.85, 0.95, '#7CC9EA', 0.85],
      [0.25, 0.9, 1.51, 0.1, 0.01, 0.55, '#4F9A68'],
      [0.42, 0.9, 1.51, 0.08, 0.01, 0.38, '#6BB583'],
      [0.75, 0.9, 1.95, 0.32, 0.01, 0.17, '#F58B4C'],
      [0.67, 0.9, 1.92, 0.08, 0.01, 0.23, '#F58B4C'],
      [1.35, 0.9, 1.72, 0.28, 0.01, 0.15, '#F3D15B'],
      [1.63, 0.9, 1.69, 0.08, 0.01, 0.21, '#F3D15B'],
      [0, 0, 2.46, 2, 0.95, 0.08, INK],
    ],
  },
  piano: {
    boxes: [
      [0, 0, 0, 4, 0.8, 3.0, WALNUT],
      [0, 0.8, 0, 0.18, 0.75, 1.5, WALNUT],
      [3.82, 0.8, 0, 0.18, 0.75, 1.5, WALNUT],
      [0, 0.8, 1.5, 4, 0.8, 0.2, shade(WALNUT, 0.1)],
      [0.2, 0.95, 1.7, 3.6, 0.6, 0.06, '#FFFFFF'],
      ...[0.4, 0.65, 1.05, 1.3, 1.55, 1.95, 2.2, 2.6, 2.85, 3.1, 3.45].map(
        (x): Box => [x, 0.95, 1.76, 0.12, 0.36, 0.05, '#2B2B33']
      ),
      [1.3, 0.8, 2.0, 1.4, 0.05, 0.8, '#FFFDF5'],
      [1.45, 0.85, 2.5, 1.1, 0.01, 0.04, METAL],
      [1.45, 0.85, 2.3, 1.1, 0.01, 0.04, METAL],
    ],
  },
  cat: {
    boxes: [
      [0.32, 0.12, 0, 0.36, 0.5, 0.42, '#F0B266'],
      [0.32, 0.62, 0, 0.12, 0.16, 0.14, '#FFF1DC'],
      [0.56, 0.62, 0, 0.12, 0.16, 0.14, '#FFF1DC'],
      [0.68, 0.1, 0, 0.12, 0.44, 0.12, '#D98F43'],
      [0.26, 0.38, 0.42, 0.48, 0.38, 0.36, '#F0B266'],
      [0.26, 0.5, 0.78, 0.13, 0.12, 0.14, '#D98F43'],
      [0.61, 0.5, 0.78, 0.13, 0.12, 0.14, '#D98F43'],
      [0.35, 0.76, 0.58, 0.07, 0.01, 0.09, INK],
      [0.58, 0.76, 0.58, 0.07, 0.01, 0.09, INK],
      [0.44, 0.76, 0.46, 0.12, 0.01, 0.08, '#FFF1DC'],
      [0.47, 0.77, 0.51, 0.06, 0.01, 0.04, '#E8798F'],
    ],
  },
};

const FALLBACK_MODEL: FurnitureModel = {
  boxes: [[0.1, 0.1, 0, 0.8, 0.8, 0.8, '#CBB79B']],
};

export interface Shape {
  key: number;
  opacity: number;
  stroke: string;
  faces: { points: string; fill: string }[];
}

export interface RenderedModel {
  shapes: Shape[];
  discs: { cx: number; cy: number; rx: number; ry: number; fill: string }[];
  glow: { cx: number; cy: number; r: number } | null;
}

const cache = new Map<string, RenderedModel>();

/** 90도씩 돌립니다. 한 번 돌리면 앞면이 +y에서 +x로 향합니다. */
function rotateSpan(
  [x, y, w, d]: [number, number, number, number],
  width: number,
  depth: number,
  rotation: number
): [number, number, number, number] {
  let span: [number, number, number, number] = [x, y, w, d];
  let size = [width, depth];
  for (let i = 0; i < rotation; i += 1) {
    const [sx, sy, sw, sd] = span;
    span = [sy, size[0] - sx - sw, sd, sw];
    size = [size[1], size[0]];
  }
  return span;
}

/** 칸 원점(0,0) 기준으로 그린 도형. width와 depth는 돌리기 전 크기입니다. */
export function renderModel(
  furnitureId: string,
  width: number,
  depth: number,
  rotation: number,
  /** 왼쪽 벽에 걸면 오른쪽 면이 정면이므로 그쪽을 밝게 칠합니다. */
  litFromRight = false
): RenderedModel {
  const key = `${furnitureId}:${rotation}:${litFromRight}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const model = MODELS[furnitureId] ?? FALLBACK_MODEL;
  const boxes = model.boxes.map(([x, y, z, w, d, h, color, opacity = 1]) => {
    const [rx, ry, rw, rd] = rotateSpan([x, y, w, d], width, depth, rotation);
    const bounds: Bounds = {
      x0: rx,
      x1: rx + rw,
      y0: ry,
      y1: ry + rd,
      z0: z,
      z1: z + h,
    };
    return { bounds, color, opacity };
  });

  const shapes = sortBackToFront(boxes, (box) => box.bounds).map(
    ({ bounds: b, color, opacity }, index): Shape => ({
      key: index,
      opacity,
      stroke: shade(color, -0.22),
      faces: [
        {
          points: polygon([
            [b.x0, b.y1, b.z1],
            [b.x1, b.y1, b.z1],
            [b.x1, b.y1, b.z0],
            [b.x0, b.y1, b.z0],
          ]),
          fill: shade(color, litFromRight ? -0.16 : -0.04),
        },
        {
          points: polygon([
            [b.x1, b.y1, b.z1],
            [b.x1, b.y0, b.z1],
            [b.x1, b.y0, b.z0],
            [b.x1, b.y1, b.z0],
          ]),
          fill: shade(color, litFromRight ? -0.04 : -0.16),
        },
        {
          points: polygon([
            [b.x0, b.y0, b.z1],
            [b.x1, b.y0, b.z1],
            [b.x1, b.y1, b.z1],
            [b.x0, b.y1, b.z1],
          ]),
          fill: shade(color, 0.18),
        },
      ],
    })
  );

  const center = (x: number, y: number, z = 0) => {
    const [rx, ry] = rotateSpan([x, y, 0, 0], width, depth, rotation);
    return toScreen(rx, ry, z);
  };
  const rendered: RenderedModel = {
    shapes,
    discs: (model.discs ?? []).map(([x, y, r, fill]) => {
      const p = center(x, y);
      // 바닥에 놓인 원은 2:1 투영에서 가로가 세로의 두 배인 타원이 됩니다.
      const edge = toScreen(r / Math.SQRT2, -r / Math.SQRT2);
      return { cx: p.x, cy: p.y, rx: edge.x, ry: edge.x / 2, fill };
    }),
    glow: model.glow
      ? (() => {
          const [x, y, z, r] = model.glow;
          const p = center(x, y, z);
          return { cx: p.x, cy: p.y, r };
        })()
      : null,
  };
  cache.set(key, rendered);
  return rendered;
}

/** 모델의 전체 높이. 앞뒤 순서를 정할 때 사용합니다. */
export function getModelHeight(furnitureId: string): number {
  const { boxes } = MODELS[furnitureId] ?? FALLBACK_MODEL;
  return Math.max(0.05, ...boxes.map(([, , z, , , h]) => z + h));
}
