import type { HouseTier } from './houseTiers';
import { shade } from './isometric';

export type RoomStyleKind = 'wall' | 'floor';

export interface RoomStyle {
  id: string;
  kind: RoomStyleKind;
  name: string;
  price: number;
  pattern: 'plain' | 'stripe' | 'brick' | 'checker' | 'plank';
  /** 벽: 왼쪽 벽 / 바닥: 기본 타일 */
  primary: string;
  /** 벽: 오른쪽 벽 / 바닥: 교차 타일 */
  secondary: string;
  /** 줄무늬, 벽돌 줄눈, 마루 이음선 색 */
  accent: string;
}

export const DEFAULT_STYLE_ID = 'default';

/** 무료 기본 스타일은 집 단계의 색을 따르므로 여기에는 구매하는 스타일만 둡니다. */
export const ROOM_STYLE_CATALOG: RoomStyle[] = [
  { id: 'wall-cream', kind: 'wall', name: '크림 벽지', price: 200, pattern: 'plain', primary: '#FFF7E6', secondary: '#FBECCB', accent: '#EBD5A6' },
  { id: 'wall-mint', kind: 'wall', name: '민트 벽지', price: 200, pattern: 'plain', primary: '#E3F6EE', secondary: '#CDEBDF', accent: '#A9D6C4' },
  { id: 'wall-pink-stripe', kind: 'wall', name: '핑크 줄무늬', price: 400, pattern: 'stripe', primary: '#FDF0F3', secondary: '#FBE4EA', accent: '#F6CBD6' },
  { id: 'wall-blue-stripe', kind: 'wall', name: '하늘 줄무늬', price: 400, pattern: 'stripe', primary: '#EFF6FF', secondary: '#E0EDFD', accent: '#C3DCF9' },
  { id: 'wall-brick', kind: 'wall', name: '붉은 벽돌', price: 700, pattern: 'brick', primary: '#D08C72', secondary: '#BE7A61', accent: '#E9C3B2' },
  { id: 'wall-night', kind: 'wall', name: '미드나잇 블루', price: 700, pattern: 'plain', primary: '#3B4A6B', secondary: '#2F3C5A', accent: '#55668C' },
  { id: 'floor-oak', kind: 'floor', name: '오크 마루', price: 300, pattern: 'plank', primary: '#E3BE8C', secondary: '#D9B07A', accent: '#BC9058' },
  { id: 'floor-walnut', kind: 'floor', name: '월넛 마루', price: 500, pattern: 'plank', primary: '#A97C55', secondary: '#9C6F49', accent: '#7A5535' },
  { id: 'floor-mono', kind: 'floor', name: '흑백 타일', price: 500, pattern: 'checker', primary: '#F8FAFC', secondary: '#64748B', accent: '#CBD5E1' },
  { id: 'floor-carpet', kind: 'floor', name: '라벤더 카펫', price: 400, pattern: 'plain', primary: '#DCD3F0', secondary: '#DCD3F0', accent: '#CFC4E8' },
  { id: 'floor-grass', kind: 'floor', name: '잔디 매트', price: 600, pattern: 'checker', primary: '#A8D58A', secondary: '#9ACB7B', accent: '#86B868' },
];

function getDefaultStyle(kind: RoomStyleKind, tier: HouseTier): RoomStyle {
  return kind === 'wall'
    ? {
        id: DEFAULT_STYLE_ID,
        kind,
        name: '기본 벽지',
        price: 0,
        pattern: 'plain',
        primary: tier.wallLeftColor,
        secondary: tier.wallRightColor,
        accent: '#CBD5E1',
      }
    : {
        id: DEFAULT_STYLE_ID,
        kind,
        name: '기본 마루',
        price: 0,
        pattern: 'plank',
        primary: tier.floorColor,
        secondary: tier.floorAltColor,
        accent: shade(tier.floorAltColor, -0.14),
      };
}

export function getStylesOfKind(
  kind: RoomStyleKind,
  tier: HouseTier
): RoomStyle[] {
  return [
    getDefaultStyle(kind, tier),
    ...ROOM_STYLE_CATALOG.filter((style) => style.kind === kind),
  ];
}

export function getRoomStyle(
  kind: RoomStyleKind,
  styleId: string,
  tier: HouseTier
): RoomStyle {
  return (
    ROOM_STYLE_CATALOG.find((s) => s.kind === kind && s.id === styleId) ??
    getDefaultStyle(kind, tier)
  );
}
