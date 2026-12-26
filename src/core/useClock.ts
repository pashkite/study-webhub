import { useEffect, useState } from 'react';
import type { SrsRating } from './types';
export function useClock(ms = 15000) {
  const [time, set] = useState(Date.now);
  useEffect(() => {
    const tick = () => set(Date.now());
    const id = setInterval(tick, ms);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [ms]);
  return time;
}
export function useCardKeys(
  active: boolean,
  flipped: boolean,
  flip: () => void,
  rate: (rating: SrsRating) => void
) {
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open],[role=dialog]') ||
        (e.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable]'
        )
      )
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        flip();
      }
      if (flipped && ['1', '2', '3'].includes(e.key))
        rate((['unknown', 'fuzzy', 'know'] as const)[Number(e.key) - 1]);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [active, flipped, flip, rate]);
}
