import { useApp } from '../store/useApp';
import { getFootprint } from './layout';
import { toScreen } from './isometric';
import type { PlacedFurniture } from '../core/types';
import type { HouseTier } from './houseTiers';
export function Pet({
  tier,
  placed,
}: {
  tier: HouseTier;
  placed: PlacedFurniture[];
}) {
  const { data } = useApp();
  if (!data.progress?.pet) return null;
  const total = Object.values(data.economy.dailyActivity).reduce(
    (s, n) => s + n,
    0
  );
  const scale = total >= 100 ? 1 : total >= 20 ? 0.85 : 0.7;
  for (let y = tier.height - 1; y >= 0; y--)
    for (let x = tier.width - 1; x >= 0; x--) {
      if (
        placed.some((item) => {
          const { w, d } = getFootprint(item.furnitureId, item.rotation);
          return (
            !item.wall &&
            x >= item.x &&
            x < item.x + w &&
            y >= item.y &&
            y < item.y + d
          );
        })
      )
        continue;
      const pos = toScreen(x + 0.5, y + 0.5);
      return (
        <g
          pointerEvents="none"
          transform={`translate(${pos.x} ${pos.y}) scale(${scale})`}
        >
          <ellipse rx="6" ry="3" fill="#54372c33" />
          <g className="pet" fill="#fff4df" stroke="#815e4f" strokeWidth=".6">
            <path d="M-5 0v-6h1v-7h2v5h3v-6h2v7h2v7Z" />
            <path
              strokeWidth="1.2"
              d={total < 20 ? 'M-3 -4h2m2 0h2' : 'M-3 -5v2m6 -2v2'}
            />
            <path d="M-1 -2q1 2 2 0" fill="none" />
          </g>
        </g>
      );
    }
  return null;
}
