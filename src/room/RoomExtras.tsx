import { useApp } from '../store/useApp';
import { addDaysToDateKey, getTodayKey } from '../core/date';
import { useClock } from '../core/useClock';
import { calculateStudyStreak } from '../core/economy';
import { getNextHouseTier } from './houseTiers';
import type { PlacedFurniture } from '../core/types';
export function RoomExtras() {
  const { data, setData } = useApp();
  const {
    room,
    economy: { dailyActivity: a },
    progress: p = {},
  } = data;
  const date = new Date(useClock());
  const day = getTodayKey(date),
    week = addDaysToDateKey(day, -((date.getDay() + 6) % 7));
  const total = Object.values(a).reduce((s, n) => s + n, 0);
  const weekly = Object.entries(a)
    .filter(([k]) => k >= week && k <= day)
    .reduce((s, [, n]) => s + n, 0);
  const next = getNextHouseTier(room.tierId);
  const season = Math.floor(date.getMonth() / 3);
  const tasks = [
    { id: 'd' + day, label: '오늘 활동 5회', ok: a[day] >= 5, coins: 10 },
    { id: 'w' + week, label: '이번 주 활동 30회', ok: weekly >= 30, coins: 40 },
    {
      id: 's' + week,
      label: '3일 연속 학습',
      ok: a[day] > 0 && calculateStudyStreak(a, day) >= 3,
      coins: 30,
    },
    {
      id: 'trophy',
      label: '누적 100회 · 황금 트로피',
      ok: total >= 100,
      item: 'trophy',
    },
    {
      id: 'season' + date.getFullYear() + season,
      label: ['겨울', '봄', '여름', '가을'][season] + ' 한정 화분 · 주 10회',
      ok: weekly >= 10,
      item: 'bloom' + season,
    },
  ];
  const layout = (placed: PlacedFurniture[]) => {
    if (confirm('현재 배치를 바꿀까요?'))
      setData((d) => ({ ...d, room: { ...d.room, placed } }));
  };
  return (
    <details className="panel">
      <summary>방 관리 · 퀘스트 · 반려동물</summary>
      <p>누적 활동 {total}회 · 현지 자정 / 월요일 초기화 · 연속 보상 주 1회</p>
      {tasks.map((t) => {
        const claimed = p.claims?.includes(t.id);
        return (
          <button
            key={t.id}
            disabled={claimed || !t.ok}
            onClick={() =>
              setData((d) => {
                const claims = d.progress?.claims ?? [];
                if (claims.includes(t.id)) return d;
                return {
                  ...d,
                  progress: { ...d.progress, claims: [...claims, t.id] },
                  economy: {
                    ...d.economy,
                    coins: d.economy.coins + (t.coins ?? 0),
                  },
                  room: t.item
                    ? {
                        ...d.room,
                        ownedFurnitureIds: [
                          ...d.room.ownedFurnitureIds,
                          t.item,
                        ],
                      }
                    : d.room,
                };
              })
            }
          >
            {t.label}{' '}
            {claimed ? '수령 완료' : t.coins ? '+' + t.coins + ' C' : '받기'}
          </button>
        );
      })}
      {next && (
        <button
          disabled={total < room.tierId * 300}
          onClick={() => {
            if (confirm('다음 단계 방으로 확장할까요?'))
              setData((d) => ({ ...d, room: { ...d.room, tierId: next.id } }));
          }}
        >
          누적 {room.tierId * 300}회 무료 확장
        </button>
      )}
      <p>
        <label>
          <input
            type="checkbox"
            checked={!!p.pet}
            onChange={() =>
              setData((d) => ({ ...d, progress: { ...p, pet: !p.pet } }))
            }
          />
          토끼 표시 · {total >= 100 ? '성체' : total >= 20 ? '청소년' : '아기'}
        </label>
      </p>
      <button onClick={() => layout([])}>모두 보관</button>
      <button
        onClick={() => {
          const name = prompt('배치 이름')?.trim();
          if (name)
            setData((d) => ({
              ...d,
              progress: {
                ...p,
                presets: [
                  ...(p.presets ?? []),
                  { name, tier: room.tierId, placed: room.placed },
                ],
              },
            }));
        }}
      >
        배치 저장
      </button>
      {p.presets?.map((v, i) => (
        <button
          key={i}
          disabled={room.tierId !== v.tier}
          onClick={() => layout(v.placed)}
        >
          {v.name} · Lv.{v.tier} 불러오기
        </button>
      ))}
    </details>
  );
}
