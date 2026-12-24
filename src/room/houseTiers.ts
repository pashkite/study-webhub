export interface HouseTier {
  id: number;
  levelLabel: string;
  name: string;
  /** 방 크기(칸) */
  width: number;
  height: number;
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
    width: 6,
    height: 6,
    upgradeCost: 0,
    description: '침대와 책상이 딱 맞게 들어가는 아담한 방',
    floorColor: '#EAD6B4',
    floorAltColor: '#E3CCA6',
    wallLeftColor: '#F5EFE4',
    wallRightColor: '#EBE2D3',
  },
  {
    id: 2,
    levelLabel: 'Lv.2',
    name: '원룸',
    width: 8,
    height: 8,
    upgradeCost: 5000,
    description: '책장과 화분까지 여유롭게 놓을 수 있는 방',
    floorColor: '#E8CFA6',
    floorAltColor: '#E0C497',
    wallLeftColor: '#F3F1E7',
    wallRightColor: '#E7E3D4',
  },
  {
    id: 3,
    levelLabel: 'Lv.3',
    name: '투룸',
    width: 10,
    height: 8,
    upgradeCost: 20000,
    description: '공부 공간과 휴식 공간을 나눌 수 있는 방',
    floorColor: '#E0C093',
    floorAltColor: '#D7B484',
    wallLeftColor: '#EEF2EA',
    wallRightColor: '#DFE6DA',
  },
  {
    id: 4,
    levelLabel: 'Lv.4',
    name: '전세집',
    width: 10,
    height: 10,
    upgradeCost: 50000,
    description: '나만의 서재를 본격적으로 꾸미는 집',
    floorColor: '#D6B083',
    floorAltColor: '#CCA474',
    wallLeftColor: '#F1ECE6',
    wallRightColor: '#E3DBD1',
  },
  {
    id: 5,
    levelLabel: 'Lv.5',
    name: '자가 아파트',
    width: 12,
    height: 12,
    upgradeCost: 120000,
    description: '좋아하는 가구를 모두 들일 수 있는 넓은 집',
    floorColor: '#C99C6E',
    floorAltColor: '#BF9061',
    wallLeftColor: '#F2EEF0',
    wallRightColor: '#E3DCE0',
  },
];

export function getHouseTier(tierId: number): HouseTier {
  return HOUSE_TIERS.find((t) => t.id === tierId) ?? HOUSE_TIERS[0];
}

export function getNextHouseTier(tierId: number): HouseTier | null {
  return HOUSE_TIERS.find((t) => t.id === tierId + 1) ?? null;
}
