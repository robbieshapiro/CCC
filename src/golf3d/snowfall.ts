// How hard it's snowing on the mountain today (Nov 28, Robbie: day-to-day weather, with a couple of heavy snow days).
// The same for every member on a day, seeded by the date. Light or steady most days; on two days of the Powder Bowl's
// two weeks it comes down heavy: thick snow in the air, the far mountain lost in it, the wind gusting, and fresh snow
// on the fairways and greens, which play slower (as a wet day does).
import { makeRng } from '../seed';
import type { Hole } from './types';

export type Snowfall = 'light' | 'steady' | 'heavy';

// the tournament's two heavy days, drawn once from its fourteen (never the first day)
const TOUR_FROM = '2026-11-29';
const TOUR_DAYS = 14;
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const HEAVY: string[] = (() => {
  const rng = makeRng('powderbowl:heavy-snow');
  const picks = new Set<number>();
  while (picks.size < 2) picks.add(1 + Math.floor(rng.next() * (TOUR_DAYS - 1)));
  return [...picks].map((i) => addDays(TOUR_FROM, i)).sort();
})();
export const heavySnowDays = () => [...HEAVY];

export function snowfallOn(day: string): Snowfall {
  if (HEAVY.includes(day)) return 'heavy';
  // after the tournament, a heavy day now and then (about one in twelve)
  const r = makeRng(`${day}:snowfall`).next();
  if (day >= addDays(TOUR_FROM, TOUR_DAYS) && r < 0.08) return 'heavy';
  return r < 0.55 ? 'light' : 'steady';
}

// only the mountain gets snow weather
export const snowsOn = (h: Pick<Hole, 'theme'>) => h.theme === 'alpine';

// what it does to the falling snow: how much of it, how big, how fast, and how close the fog comes in
export const SNOW_LOOK: Record<Snowfall, { count: number; size: number; fall: number; near: number; far: number; fogColor?: string }> = {
  light: { count: 0.55, size: 0.9, fall: 0.9, near: 1, far: 1 },
  steady: { count: 1.3, size: 1.05, fall: 1.1, near: 0.7, far: 0.85 },
  heavy: { count: 5, size: 1.9, fall: 1.8, near: 0.18, far: 0.42, fogColor: '#e6ecf2' },
};

// what members are told
export const SNOW_LINE: Record<Snowfall, string> = {
  light: 'Light snow today',
  steady: 'Steady snow today',
  heavy: 'Heavy snow today: slower fairways and greens, gusty wind',
};
