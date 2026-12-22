export type FurnitureCategory = 'study' | 'rest' | 'decor';

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  price: number;
  description: string;
  /**
   * 추후 PNG 도트 스프라이트로 교체할 때 경로만 지정하면 PixelFurniture가 자동으로 <img>로 렌더링합니다.
   * 예: '/sprites/furniture/desk.png'
   */
  spriteUrl?: string;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  {
    id: 'desk',
    name: '원목 공부 책상',
    category: 'study',
    price: 0,
    description: '기본 학습용 미니멀 우드 책상과 의자',
  },
  {
    id: 'bed',
    name: '싱글 침대',
    category: 'rest',
    price: 0,
    description: '쿨슬레이트 이불이 덮인 깔끔한 싱글 침대',
  },
  {
    id: 'lamp',
    name: '데스크 스탠드',
    category: 'study',
    price: 0,
    description: '밤샘 복습을 밝혀주는 따뜻한 조명 스탠드',
  },
  {
    id: 'memo_board',
    name: '코르크 메모판',
    category: 'study',
    price: 0,
    description: '오늘의 단어와 목표를 붙여두는 스탠드 메모판',
  },
  {
    id: 'bookshelf',
    name: '원목 책장',
    category: 'study',
    price: 450,
    description: '영어·일본어 원서와 문법책을 꽂는 3단 책장',
  },
  {
    id: 'plant',
    name: '몬스테라 화분',
    category: 'decor',
    price: 300,
    description: '방에 생기를 더해주는 초록빛 반려식물',
  },
  {
    id: 'monitor_desk',
    name: '듀얼 모니터 데스크',
    category: 'study',
    price: 1200,
    description: '집중 학습 효율을 높여주는 와이드 워크스테이션',
  },
  {
    id: 'rug',
    name: '포근한 코튼 러그',
    category: 'decor',
    price: 350,
    description: '발밑을 포근하게 감싸주는 미니멀 러그',
  },
  {
    id: 'coffee_table',
    name: '티 테이블',
    category: 'rest',
    price: 600,
    description: '휴식 시간에 따뜻한 차를 즐기는 낮은 테이블',
  },
  {
    id: 'sofa',
    name: '미니멀 패브릭 소파',
    category: 'rest',
    price: 1500,
    description: '원룸 이상 공간에 어울리는 쿨그레이 소파',
  },
];

export function getFurnitureById(id: string): FurnitureCatalogItem | undefined {
  return FURNITURE_CATALOG.find((item) => item.id === id);
}
