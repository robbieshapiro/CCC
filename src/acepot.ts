// The Ace Pot: the club puts up the money. The pot starts at $1,000 and the club adds $50 for every miss; a hole in one
// takes the lot (a club bonus) and the pot starts again. One pot across every club, played on the Daily Shot since
// Nov 20 (ace_pot and ace_state in supabase/schema.sql). Its own game (Nov 17 to 20: one par 3 a day, three swings) was
// deleted on Nov 30; aceShot stays so the aces hit in it still replay on the hole they went in on.
// Aces come about once in 60 swings (Closest to the Pin and par 3s in rounds, Nov 2026), so the pot is worth about
// $4,000 when it goes.
import { conditionsFor, type Conditions } from './golf3d/conditions';
import { SCALE } from './golf3d/clubs';
import { courseFor, tourCourses } from './golf3d/courses';
import { periodOf } from './day';
import type { Hole, V2 } from './golf3d/types';
import { makeRng } from './seed';

export const ACE_ADD = 50; // what the club adds to the pot for every miss
export const ACE_SEED = 1000;

export type AceShot = { day: string; hole: Hole; from: V2; wind: Conditions; yards: number; label: string };
export type AceState = {
  pot: number;
  swingsToday: number;
  bank: number;
  // the last hole-in-one, across every club
  lastAce: { name: string; pot: number; at: string; avatar?: import('./api/types').Avatar } | null;
  // today's closest swings, across every club
  today: { playerId: string; avatar?: import('./api/types').Avatar; name: string; ft: number | null; holed: boolean; mine: boolean }[];
};

// the old game's hole on a day (Nov 17 to 20), for its replays
export function aceShot(day: string): AceShot {
  const rng = makeRng(`ace:${day}`);
  let threes = courseFor(periodOf(day)).holes.filter((h) => h.par === 3);
  if (!threes.length) threes = tourCourses().flatMap((c) => c.holes.filter((h) => h.par === 3));
  const base = threes[Math.floor(rng.next() * threes.length)];
  const pins = base.pins?.length ? base.pins : [base.cup];
  const pin = pins[Math.floor(rng.next() * pins.length)];
  const hole: Hole = { ...base, cup: pin };
  const wind = { ...conditionsFor(base, day), pin };
  const yards = Math.round((Math.hypot(hole.tee.x - pin.x, hole.tee.y - pin.y) * SCALE) / 3);
  return { day, hole, from: hole.tee, wind, yards, label: `${hole.name} · ${yards} yd` };
}
