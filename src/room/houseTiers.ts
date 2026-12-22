export interface HouseTier {
  id: number;
  levelLabel: string;
  name: string;
  width: number;  // X tiles
  height: number; // Y tiles
  upgradeCost: number;
  description: string;
  floorColor: string;
  floorAltColor: string;
  wallLeftColor: string;
  wallRightColor: string;
}

/**
 * 1~5단계 주거 업그레이드 데이터
 */
export const HOUSE_TIERS: HouseTier[] = [
  {
    id: 1,
    levelLabel: 'Lv.1',
    name: '고시원',
    width: 3,
    height: 3,
    upgradeCost: 0,
    description: '책상과 침대가 딱 맞게 들어가는 아담한 3×3 집중 공간',
    floorColor: '#E2E8F0',
    floorAltColor: '#CBD5E1',
    wallLeftColor: '#F1F5F9',
    wallRightColor: '#E2E8F0',
  },
  {
    id: 2,
    levelLabel: 'Lv.2',
    name: '원룸',
    width: 5,
    height: 5,
    upgradeCost: 5000,
    description: '책장과 화분까지 여유롭게 배치할 수 있는 5×5 원룸',
    floorColor: '#EFE6D5',
    floorAltColor: '#E4D8C1',
    wallLeftColor: '#F8FAFC',
    wallRightColor: '#EEF2F6',
  },
  {
    id: 3,
    levelLabel: 'Lv.3',
    name: '투룸',
    width: 7,
    height: 6,
    upgradeCost: 20000,
    description: '공부 구역과 휴식 구역을 나눌 수 있는 7×6 투룸',
    floorColor: '#EBDCC5',
    floorAltColor: '#DFCEB4',
    wallLeftColor: '#F8FAFC',
    wallRightColor: '#EBF0F5',
  },
  {
    id: 4,
    levelLabel: 'Lv.4',
    name: '전세집',
    width: 8,
    height: 8,
    upgradeCost: 50000,
    description: '나만의 서재를 본격적으로 꾸미는 8×8 전세집',
    floorColor: '#E6D4B8',
    floorAltColor: '#D9C4A4',
    wallLeftColor: '#F6F8FA',
    wallRightColor: '#E6ECF2',
  },
  {
    id: 5,
    levelLabel: 'Lv.5',
    name: '자가 아파트',
    width: 10,
    height: 10,
    upgradeCost: 120000,
    description: '최고 등급의 10×10 드림 스터디 하우스',
    floorColor: '#E2D2BA',
    floorAltColor: '#D5C2A5',
    wallLeftColor: '#F8FAFC',
    wallRightColor: '#E2E8F0',
  },
];

export function getHouseTier(tierId: number): HouseTier {
  return HOUSE_TIERS.find((t) => t.id === tierId) ?? HOUSE_TIERS[0];
}

export function getNextHouseTier(tierId: number): HouseTier | null {
  return HOUSE_TIERS.find((t) => t.id === tierId + 1) ?? null;
}
