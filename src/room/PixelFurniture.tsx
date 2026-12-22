import { getFurnitureById } from './furnitureCatalog';

interface PixelFurnitureProps {
  furnitureId: string;
  className?: string;
}

/**
 * 아이소메트릭 도트 가구 렌더러.
 * - 카탈로그에 spriteUrl이 지정되면 PNG 스프라이트(<img>, image-rendering: pixelated)를 우선 렌더링합니다.
 * - 기본 상태에서는 외부 이미지 없이도 깔끔하게 보이는 2:1 아이소메트릭 SVG 픽셀 아트를 렌더링합니다.
 */
export function PixelFurniture({
  furnitureId,
  className = '',
}: PixelFurnitureProps) {
  const item = getFurnitureById(furnitureId);

  if (item?.spriteUrl) {
    return (
      <img
        src={item.spriteUrl}
        alt={item.name}
        draggable={false}
        className={`pixelated pointer-events-none select-none ${className}`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      width="64"
      height="64"
      shapeRendering="crispEdges"
      aria-label={item?.name ?? furnitureId}
      className={`pixelated pointer-events-none select-none overflow-visible ${className}`}
    >
      {renderSvgPixelSprite(furnitureId)}
    </svg>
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

    default:
      return (
        <polygon points="32,28 16,36 32,44 48,36" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
      );
  }
}
