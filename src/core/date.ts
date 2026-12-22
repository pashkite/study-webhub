/**
 * Pure date helpers with zero DOM/window dependencies.
 */

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayKey(now: Date = new Date()): string {
  return formatDateKey(now);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return formatDateKey(date);
}

export function getRecentDateKeys(count: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(formatDateKey(d));
  }
  return keys;
}

export function formatRelativeTimeKo(isoString: string, now: Date = new Date()): string {
  const target = new Date(isoString);
  const diffMs = now.getTime() - target.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHour = Math.floor(diffMs / 3_600_000);
  const diffDay = Math.floor(diffMs / 86_400_000);

  if (diffMin < 1) return '방금 전 수정';
  if (diffMin < 60) return `${diffMin}분 전 수정`;
  if (diffHour < 24) return `${diffHour}시간 전 수정`;
  if (diffDay === 1) return '어제 수정';
  if (diffDay < 7) return `${diffDay}일 전 수정`;
  return `${target.getMonth() + 1}월 ${target.getDate()}일 수정`;
}
