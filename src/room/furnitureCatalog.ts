export type FurnitureCategory = 'study' | 'rest' | 'decor';

/**
 * floor: 러그처럼 바닥에 깔려 위에 다른 가구를 놓을 수 있음
 * object: 바닥에 놓는 가구
 * small: 바닥이나 가구 위에 올릴 수 있는 소품
 * wall: 벽에 거는 장식
 */
export type FurnitureLayer = 'floor' | 'object' | 'small' | 'wall';

export const FURNITURE_CATEGORY_LABELS: Record<FurnitureCategory, string> = {
  study: '공부',
  rest: '휴식',
  decor: '장식',
};

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  price: number;
  description: string;
  layer: FurnitureLayer;
  /** 돌리기 전에 차지하는 칸 수 [가로, 세로]. 벽 장식은 가로만 사용합니다. */
  size: [number, number];
  /** 소품을 올릴 수 있는 가구의 윗면 높이(칸 단위) */
  surface?: number;
  /** 벽 장식을 거는 높이(칸 단위) */
  mountHeight?: number;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  {
    id: 'trophy',
    name: '황금 트로피',
    category: 'decor',
    price: 0,
    description: '누적 활동 업적',
    layer: 'small',
    size: [1, 1],
  },
  ...['겨울', '봄', '여름', '가을'].map((season, i): FurnitureCatalogItem => ({
    id: 'bloom' + i,
    name: season + ' 화분',
    category: 'decor',
    price: 0,
    description: '계절 한정',
    layer: 'small',
    size: [1, 1],
  })),
  {
    id: 'desk',
    name: '원목 공부 책상',
    category: 'study',
    price: 400,
    description: '서랍이 달린 원목 책상. 위에 소품을 올릴 수 있어요',
    layer: 'object',
    size: [3, 2],
    surface: 1.84,
  },
  {
    id: 'chair',
    name: '원목 의자',
    category: 'study',
    price: 150,
    description: '책상과 잘 어울리는 폭신한 의자',
    layer: 'object',
    size: [1, 1],
  },
  {
    id: 'laptop',
    name: '노트북',
    category: 'study',
    price: 600,
    description: '책상 위에 올려 두는 학습용 노트북',
    layer: 'small',
    size: [1, 1],
  },
  {
    id: 'bed',
    name: '싱글 침대',
    category: 'rest',
    price: 600,
    description: '포근한 하늘색 이불을 덮은 침대',
    layer: 'object',
    size: [3, 5],
    surface: 1.14,
  },
  {
    id: 'lamp',
    name: '데스크 스탠드',
    category: 'study',
    price: 200,
    description: '책상이나 탁자 위를 밝혀 주는 따뜻한 조명',
    layer: 'small',
    size: [1, 1],
  },
  {
    id: 'memo_board',
    name: '코르크 메모판',
    category: 'study',
    price: 200,
    description: '오늘의 단어와 목표를 붙여 벽에 거는 메모판',
    layer: 'wall',
    size: [2, 1],
    mountHeight: 2.5,
  },
  {
    id: 'bookshelf',
    name: '원목 책장',
    category: 'study',
    price: 450,
    description: '좋아하는 책을 가득 꽂은 3단 책장',
    layer: 'object',
    size: [2, 1],
    surface: 4.2,
  },
  {
    id: 'plant',
    name: '몬스테라 화분',
    category: 'decor',
    price: 300,
    description: '방에 생기를 더해주는 초록빛 반려식물',
    layer: 'object',
    size: [1, 1],
  },
  {
    id: 'monitor_desk',
    name: '듀얼 모니터 데스크',
    category: 'study',
    price: 1200,
    description: '집중 학습 효율을 높여주는 와이드 워크스테이션',
    layer: 'object',
    size: [4, 2],
  },
  {
    id: 'rug',
    name: '포근한 코튼 러그',
    category: 'decor',
    price: 350,
    description: '발밑을 포근하게 감싸주는 미니멀 러그',
    layer: 'floor',
    size: [4, 3],
  },
  {
    id: 'coffee_table',
    name: '티 테이블',
    category: 'rest',
    price: 600,
    description: '휴식 시간에 따뜻한 차를 즐기는 낮은 테이블',
    layer: 'object',
    size: [2, 2],
    surface: 0.98,
  },
  {
    id: 'books',
    name: '책과 머그컵',
    category: 'study',
    price: 150,
    description: '쌓아 둔 책 위에 커피 한 잔',
    layer: 'small',
    size: [1, 1],
  },
  {
    id: 'clock',
    name: '벽시계',
    category: 'decor',
    price: 250,
    description: '공부 시간을 알려 주는 원목 벽시계',
    layer: 'wall',
    size: [1, 1],
    mountHeight: 3.4,
  },
  {
    id: 'picture',
    name: '풍경 액자',
    category: 'decor',
    price: 450,
    description: '눈을 쉬게 해 주는 산과 해 그림',
    layer: 'wall',
    size: [2, 1],
    mountHeight: 2.6,
  },
  {
    id: 'sofa',
    name: '미니멀 패브릭 소파',
    category: 'rest',
    price: 1500,
    description: '쿠션을 올린 넉넉한 2인용 소파',
    layer: 'object',
    size: [4, 2],
  },
  {
    id: 'round_rug',
    name: '원형 러그',
    category: 'decor',
    price: 400,
    description: '따뜻한 색의 동그란 러그. 위에 가구를 올릴 수 있어요',
    layer: 'floor',
    size: [3, 3],
  },
  {
    id: 'cactus',
    name: '선인장 화분',
    category: 'decor',
    price: 200,
    description: '물을 자주 주지 않아도 되는 작은 친구',
    layer: 'small',
    size: [1, 1],
  },
  {
    id: 'globe',
    name: '지구본',
    category: 'study',
    price: 500,
    description: '세계 여러 나라의 언어를 떠올리게 하는 지구본',
    layer: 'small',
    size: [1, 1],
  },
  {
    id: 'beanbag',
    name: '빈백',
    category: 'rest',
    price: 700,
    description: '푹 파묻혀 단어를 외우기 좋은 빈백',
    layer: 'object',
    size: [2, 2],
  },
  {
    id: 'wardrobe',
    name: '화이트 옷장',
    category: 'rest',
    price: 900,
    description: '방을 깔끔하게 정리해 주는 두 짝 옷장',
    layer: 'object',
    size: [3, 2],
  },
  {
    id: 'aquarium',
    name: '열대어 어항',
    category: 'decor',
    price: 1400,
    description: '머리를 식힐 때 바라보기 좋은 어항',
    layer: 'object',
    size: [2, 1],
  },
  {
    id: 'piano',
    name: '업라이트 피아노',
    category: 'rest',
    price: 2000,
    description: '공부 사이에 한 곡 연주하는 클래식 피아노',
    layer: 'object',
    size: [4, 2],
  },
  {
    id: 'cat',
    name: '공부방 고양이',
    category: 'decor',
    price: 2500,
    description: '바닥, 책상, 침대 어디든 올라가는 치즈 고양이',
    layer: 'small',
    size: [1, 1],
  },
];

export function getFurnitureById(id: string): FurnitureCatalogItem | undefined {
  return FURNITURE_CATALOG.find((item) => item.id === id);
}

/** 처음부터 가지고 있는 가구 */
export const STARTER_FURNITURE_IDS = [
  'desk',
  'chair',
  'bed',
  'lamp',
  'laptop',
  'memo_board',
];
