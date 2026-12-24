import { getFurnitureById } from './furnitureCatalog';

interface PixelFurnitureProps {
  furnitureId: string;
  className?: string;
}

/** 가구 하나를 단독 SVG로 그립니다(목록, 상점용). */
export function PixelFurniture({
  furnitureId,
  className = '',
}: PixelFurnitureProps) {
  const item = getFurnitureById(furnitureId);
  return (
    <svg
      viewBox="1 -4 62 62"
      shapeRendering="crispEdges"
      role="img"
      aria-label={item?.name ?? furnitureId}
      className={`pointer-events-none select-none ${className}`}
    >
      <FurnitureSprite furnitureId={furnitureId} />
    </svg>
  );
}

/**
 * 64×64 좌표계의 가구 그림. 다른 SVG 안에 넣어 사용합니다.
 * 카탈로그에 spriteUrl이 있으면 이미지를, 없으면 내장 도트 그림을 그립니다.
 */
export function FurnitureSprite({ furnitureId }: { furnitureId: string }) {
  const spriteUrl = getFurnitureById(furnitureId)?.spriteUrl;
  if (spriteUrl) {
    return (
      <image href={spriteUrl} width="64" height="64" className="pixelated" />
    );
  }
  return renderSvgPixelSprite(furnitureId);
}

interface IsoBoxProps {
  /** 바닥 중심 */
  cx?: number;
  cy?: number;
  /** 오른쪽 아래 방향, 왼쪽 아래 방향으로의 절반 크기 */
  a: number;
  b: number;
  /** 바닥에서 띄운 높이와 상자 높이 */
  z?: number;
  h: number;
  top: string;
  left: string;
  right: string;
  stroke?: string;
}

function IsoBox({
  cx = 32,
  cy = 43,
  a,
  b,
  z = 0,
  h,
  top,
  left,
  right,
  stroke = '#475569',
}: IsoBoxProps) {
  const at = (sa: number, sb: number, lift: number) =>
    `${cx + sa * a - sb * b},${cy + (sa * a + sb * b) / 2 - z - lift}`;
  return (
    <g stroke={stroke} strokeWidth="1" strokeLinejoin="round">
      <polygon
        points={`${at(-1, 1, h)} ${at(1, 1, h)} ${at(1, 1, 0)} ${at(-1, 1, 0)}`}
        fill={left}
      />
      <polygon
        points={`${at(1, 1, h)} ${at(1, -1, h)} ${at(1, -1, 0)} ${at(1, 1, 0)}`}
        fill={right}
      />
      <polygon
        points={`${at(-1, -1, h)} ${at(1, -1, h)} ${at(1, 1, h)} ${at(-1, 1, h)}`}
        fill={top}
      />
    </g>
  );
}

function renderSvgPixelSprite(id: string) {
  switch (id) {
    case 'desk':
      return (
        <g>
          {/* Shadow */}
          <polygon points="32,56 8,44 32,32 56,44" fill="#0F172A" opacity="0.1" />
          {/* Legs */}
          <rect x="14" y="38" width="3" height="12" fill="#7C5332" />
          <rect x="47" y="38" width="3" height="12" fill="#5C3B22" />
          <rect x="30" y="45" width="4" height="11" fill="#6B4428" />
          {/* Tabletop */}
          <polygon points="32,26 10,37 32,48 54,37" fill="#D9A875" stroke="#475569" strokeWidth="1" />
          <polygon points="10,37 32,48 32,52 10,41" fill="#B88454" stroke="#475569" strokeWidth="1" />
          <polygon points="54,37 32,48 32,52 54,41" fill="#9A6B40" stroke="#475569" strokeWidth="1" />
          {/* Open notebook */}
          <polygon points="29,34 21,38 28,41 36,37" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.8" />
          <line x1="25" y1="36" x2="32" y2="39" stroke="#94A3B8" strokeWidth="1" />
          {/* Mini laptop / monitor */}
          <polygon points="38,24 46,28 46,35 38,31" fill="#334155" stroke="#1E293B" strokeWidth="1" />
          <polygon points="39,25 45,28 45,33 39,30" fill="#93C5FD" />
          {/* Chair */}
          <polygon points="18,46 11,49 18,53 25,49" fill="#475569" stroke="#1E293B" strokeWidth="1" />
          <rect x="17" y="53" width="2" height="5" fill="#334155" />
          <rect x="14" y="57" width="8" height="2" fill="#1E293B" />
        </g>
      );

    case 'bed':
      return (
        <g>
          {/* Shadow */}
          <polygon points="32,58 6,45 32,32 58,45" fill="#0F172A" opacity="0.1" />
          {/* Wooden Frame */}
          <polygon points="10,39 32,50 32,56 10,45" fill="#B88454" stroke="#475569" strokeWidth="1" />
          <polygon points="54,39 32,50 32,56 54,45" fill="#9A6B40" stroke="#475569" strokeWidth="1" />
          {/* Headboard */}
          <polygon points="32,20 54,31 54,40 32,29" fill="#C49261" stroke="#475569" strokeWidth="1" />
          {/* Mattress & Blanket */}
          <polygon points="32,27 10,38 32,49 54,38" fill="#F8FAFC" stroke="#475569" strokeWidth="1" />
          <polygon points="24,31 10,38 32,49 46,42" fill="#64748B" stroke="#334155" strokeWidth="1" />
          <polygon points="24,31 28,33 14,40 10,38" fill="#94A3B8" />
          {/* Pillow */}
          <polygon points="38,29 30,33 38,37 46,33" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
        </g>
      );

    case 'lamp':
      return (
        <g>
          <polygon points="32,52 22,47 32,42 42,47" fill="#0F172A" opacity="0.12" />
          {/* Base */}
          <polygon points="32,45 25,48 32,51 39,48" fill="#475569" stroke="#1E293B" strokeWidth="1" />
          {/* Stem */}
          <rect x="31" y="24" width="2" height="23" fill="#64748B" />
          {/* Warm Glow */}
          <circle cx="32" cy="24" r="9" fill="#FEF08A" opacity="0.45" />
          {/* Shade */}
          <polygon points="24,23 40,23 37,15 27,15" fill="#FDE68A" stroke="#475569" strokeWidth="1" />
          <rect x="25" y="23" width="14" height="2" fill="#F59E0B" />
        </g>
      );

    case 'memo_board':
      return (
        <g>
          <polygon points="32,52 20,46 32,40 44,46" fill="#0F172A" opacity="0.1" />
          {/* Stand Legs */}
          <rect x="22" y="34" width="2" height="15" fill="#64748B" />
          <rect x="40" y="34" width="2" height="15" fill="#475569" />
          {/* Cork Frame */}
          <polygon points="18,16 46,24 46,42 18,34" fill="#D9A875" stroke="#475569" strokeWidth="1" />
          <polygon points="20,18 44,25 44,40 20,33" fill="#E7C294" />
          {/* Sticky Notes */}
          <rect x="23" y="22" width="6" height="6" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.6" />
          <rect x="31" y="25" width="6" height="6" fill="#BFDBFE" stroke="#3B82F6" strokeWidth="0.6" />
          <rect x="37" y="31" width="5" height="5" fill="#FECACA" stroke="#EF4444" strokeWidth="0.6" />
        </g>
      );

    case 'bookshelf':
      return (
        <g>
          <polygon points="32,56 12,46 32,36 52,46" fill="#0F172A" opacity="0.12" />
          {/* Left face */}
          <polygon points="16,14 32,22 32,52 16,44" fill="#B88454" stroke="#475569" strokeWidth="1" />
          {/* Right face */}
          <polygon points="32,22 48,14 48,44 32,52" fill="#9A6B40" stroke="#475569" strokeWidth="1" />
          {/* Top */}
          <polygon points="32,6 16,14 32,22 48,14" fill="#D9A875" stroke="#475569" strokeWidth="1" />
          {/* Books on shelves */}
          <rect x="19" y="22" width="3" height="7" fill="#3B82F6" />
          <rect x="22" y="23" width="3" height="7" fill="#EF4444" />
          <rect x="25" y="25" width="3" height="7" fill="#10B981" />
          <rect x="19" y="34" width="3" height="7" fill="#F59E0B" />
          <rect x="23" y="36" width="4" height="7" fill="#6366F1" />
        </g>
      );

    case 'plant':
      return (
        <g>
          <polygon points="32,53 22,48 32,43 42,48" fill="#0F172A" opacity="0.12" />
          {/* Pot */}
          <polygon points="25,38 39,38 37,50 27,50" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
          <ellipse cx="32" cy="38" rx="7" ry="3" fill="#7C5332" stroke="#475569" strokeWidth="1" />
          {/* Leaves */}
          <rect x="31" y="24" width="2" height="14" fill="#15803D" />
          <polygon points="32,26 20,20 23,30" fill="#22C55E" stroke="#166534" strokeWidth="0.8" />
          <polygon points="32,24 44,18 41,29" fill="#16A34A" stroke="#166534" strokeWidth="0.8" />
          <polygon points="32,20 26,12 38,13" fill="#4ADE80" stroke="#166534" strokeWidth="0.8" />
        </g>
      );

    case 'monitor_desk':
      return (
        <g>
          <polygon points="32,56 8,44 32,32 56,44" fill="#0F172A" opacity="0.12" />
          <rect x="13" y="38" width="3" height="13" fill="#334155" />
          <rect x="48" y="38" width="3" height="13" fill="#1E293B" />
          <polygon points="32,25 9,37 32,49 55,37" fill="#F1F5F9" stroke="#475569" strokeWidth="1" />
          <polygon points="9,37 32,49 32,52 9,40" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          <polygon points="55,37 32,49 32,52 55,40" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
          {/* Dual monitors */}
          <polygon points="24,21 35,26 35,34 24,29" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          <polygon points="25,22 34,26 34,32 25,28" fill="#60A5FA" />
          <polygon points="36,26 47,31 47,39 36,34" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          <polygon points="37,27 46,31 46,37 37,33" fill="#34D399" />
        </g>
      );

    case 'rug':
      return (
        <g>
          <polygon points="32,34 8,46 32,58 56,46" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <polygon points="32,38 15,46 32,54 49,46" fill="#CBD5E1" />
        </g>
      );

    case 'coffee_table':
      return (
        <g>
          <polygon points="32,55 14,46 32,37 50,46" fill="#0F172A" opacity="0.1" />
          <rect x="18" y="44" width="2" height="8" fill="#6B4428" />
          <rect x="44" y="44" width="2" height="8" fill="#5C3B22" />
          <polygon points="32,34 14,43 32,52 50,43" fill="#D9A875" stroke="#475569" strokeWidth="1" />
          {/* Mug */}
          <rect x="30" y="38" width="5" height="5" fill="#FFFFFF" stroke="#475569" strokeWidth="0.8" />
        </g>
      );

    case 'sofa':
      return (
        <g>
          <polygon points="32,57 8,45 32,33 56,45" fill="#0F172A" opacity="0.12" />
          {/* Backrest */}
          <polygon points="32,18 54,29 54,41 32,30" fill="#64748B" stroke="#334155" strokeWidth="1" />
          {/* Seat */}
          <polygon points="32,29 12,39 32,49 52,39" fill="#94A3B8" stroke="#334155" strokeWidth="1" />
          {/* Front */}
          <polygon points="12,39 32,49 32,55 12,45" fill="#475569" stroke="#334155" strokeWidth="1" />
          <polygon points="52,39 32,49 32,55 52,45" fill="#334155" stroke="#1E293B" strokeWidth="1" />
        </g>
      );

    case 'round_rug':
      return (
        <g>
          <ellipse cx="32" cy="43" rx="25" ry="12.5" fill="#E8A87C" stroke="#B9774C" />
          <ellipse cx="32" cy="43" rx="19" ry="9.5" fill="#FBE3CF" />
          <ellipse cx="32" cy="43" rx="12" ry="6" fill="#E8A87C" />
          <ellipse cx="32" cy="43" rx="6" ry="3" fill="#FBE3CF" />
        </g>
      );

    case 'cactus':
      return (
        <g>
          <ellipse cx="32" cy="49" rx="10" ry="5" fill="#0F172A" opacity="0.12" />
          <polygon points="25,38 39,38 37,50 27,50" fill="#D9825B" stroke="#475569" />
          <ellipse cx="32" cy="38" rx="7" ry="3" fill="#7C5332" stroke="#475569" />
          <rect x="28" y="17" width="8" height="21" rx="4" fill="#4CAF6D" stroke="#2B7A46" />
          <path d="M28 30h-4v-6" fill="none" stroke="#2B7A46" strokeWidth="5" />
          <path d="M28 30h-4v-6" fill="none" stroke="#4CAF6D" strokeWidth="3" />
          <path d="M36 27h4v-6" fill="none" stroke="#2B7A46" strokeWidth="5" />
          <path d="M36 27h4v-6" fill="none" stroke="#4CAF6D" strokeWidth="3" />
          <rect x="30" y="14" width="4" height="4" fill="#F472B6" />
          <path d="M31 22v3M33 28v3M31 33v2" stroke="#D7F5DF" />
        </g>
      );

    case 'globe':
      return (
        <g>
          <ellipse cx="32" cy="48" rx="11" ry="5.5" fill="#0F172A" opacity="0.12" />
          <ellipse cx="32" cy="47" rx="8" ry="4" fill="#8A5F3C" stroke="#475569" />
          <rect x="31" y="38" width="2" height="8" fill="#6B4428" />
          <path d="M22 18A14 14 0 0 0 40 38" fill="none" stroke="#B88454" strokeWidth="2" />
          <circle cx="33" cy="26" r="11" fill="#60A5FA" stroke="#1E40AF" />
          <path d="M26 21l5-3 5 2-2 4-4 1-1 4-3-2z" fill="#4ADE80" />
          <path d="M36 27l5-1 1 3-3 5-3-3z" fill="#4ADE80" />
          <rect x="28" y="18" width="3" height="2" fill="#DBEAFE" />
        </g>
      );

    case 'beanbag':
      return (
        <g>
          <ellipse cx="32" cy="47" rx="20" ry="9" fill="#0F172A" opacity="0.12" />
          <path
            d="M13 44c0-6 5-9 8-15 2-5 6-8 11-8s8 3 10 8c3 6 9 9 9 15 0 6-9 9-19 9s-19-3-19-9z"
            fill="#F2A65A"
            stroke="#A8642A"
          />
          <ellipse cx="30" cy="39" rx="12" ry="5" fill="#E08E3E" />
          <path d="M26 26c2-3 8-4 11-1" fill="none" stroke="#FCD9AE" strokeWidth="2" />
        </g>
      );

    case 'wardrobe':
      return (
        <g>
          <polygon points="32,57 11,46 32,35 53,46" fill="#0F172A" opacity="0.12" />
          <IsoBox a={11} b={8} h={37} top="#FFFFFF" left="#F1F5F9" right="#CBD5E1" />
          <path d="M24 47.5v-37" stroke="#94A3B8" />
          <rect x="21" y="27" width="2" height="5" fill="#B88454" />
          <rect x="26" y="29" width="2" height="5" fill="#B88454" />
        </g>
      );

    case 'aquarium':
      return (
        <g>
          <polygon points="32,57 10,46 32,35 54,46" fill="#0F172A" opacity="0.12" />
          <IsoBox a={12} b={8} h={14} top="#D9A875" left="#B88454" right="#9A6B40" />
          <IsoBox a={11} b={7} z={14} h={17} top="#E0F7FF" left="#7DD3FC" right="#38BDF8" stroke="#0369A1" />
          <path d="M14 30l22 11v-2l-22-11z" fill="#FDE68A" />
          <path d="M18 24l5 2-5 3z M23 25h4v3h-4z" fill="#FB923C" />
          <path d="M28 33l4 1-4 3z M32 34h3v3h-3z" fill="#F472B6" />
          <path d="M41 36v-8M44 34v-6" stroke="#16A34A" strokeWidth="2" />
        </g>
      );

    case 'piano':
      return (
        <g>
          <polygon points="30,58 8,47 34,34 56,45" fill="#0F172A" opacity="0.12" />
          <IsoBox cx={35} cy={41} a={14} b={4} h={27} top="#7A4B32" left="#5E3824" right="#472817" stroke="#2B170C" />
          <IsoBox cx={28} cy={44.5} a={14} b={4} z={9} h={4} top="#FFFFFF" left="#7A4B32" right="#472817" stroke="#2B170C" />
          <path d="M16 31l4-2M20 33l4-2M27 36.5l4-2M31 38.5l4-2M35 40.5l4-2" stroke="#1E293B" strokeWidth="2" />
          <path d="M11 38v9M37 51v6" stroke="#2B170C" strokeWidth="2" />
          <polygon points="26,15 38,21 38,28 26,22" fill="#F8FAFC" stroke="#94A3B8" />
        </g>
      );

    case 'cat':
      return (
        <g>
          <ellipse cx="32" cy="49" rx="13" ry="5" fill="#0F172A" opacity="0.12" />
          <path d="M41 47c7 0 8-7 5-11" fill="none" stroke="#A8642A" strokeWidth="5" />
          <path d="M41 47c7 0 8-7 5-11" fill="none" stroke="#F5B567" strokeWidth="3" />
          <path d="M22 50c-1-9 3-17 10-17s11 8 10 17z" fill="#F5B567" stroke="#A8642A" />
          <path d="M28 50c0-6 1-10 4-10s4 4 4 10z" fill="#FFF3E0" />
          <path d="M22 18l5 4h10l5-4v13c0 4-4 6-10 6s-10-2-10-6z" fill="#F5B567" stroke="#A8642A" />
          <path d="M30 22v3M34 22v3M39 39l3 1M38 43l4 1" stroke="#D98B3A" strokeWidth="1.5" />
          <rect x="26" y="28" width="2" height="3" fill="#1E293B" />
          <rect x="36" y="28" width="2" height="3" fill="#1E293B" />
          <rect x="31" y="31" width="2" height="2" fill="#F472B6" />
        </g>
      );

    default:
      return (
        <polygon points="32,28 16,36 32,44 48,36" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
      );
  }
}
