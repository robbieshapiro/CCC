// Christmas at the North Pole: a three-hole special at the top of home on Dec 24 and 25, 2026 (Robbie). Three
// rounds each and no more, your lowest one counts, on one board across every club. A $25,000 purse for the top three, a Santa hat for
// anyone who finishes a round, and a plaque for the winner. Ties go to whoever posted the score first.
// northpole_places() and northpole_start in supabase/schema.sql hold the same dates and prizes; keep them in step.
import { CLUB_SWING } from './clubs';
import { runway } from './holes/northpole/runway';
import { thepole } from './holes/northpole/thepole';
import { workshop } from './holes/northpole/workshop';
import type { Hole } from './types';

export const POLE_FROM = '2026-12-24';
export const POLE_TO = '2026-12-25'; // the last day, to midnight Eastern
export const POLE_OPENS = Date.parse('2026-12-24T00:00:00-05:00');
export const POLE_CLOSES = Date.parse('2026-12-26T00:00:00-05:00');
export const POLE_PRIZES = [12500, 7500, 5000];
export const POLE_ROUNDS = 3; // each, and only three (northpole_start holds the same number)
export const poleOpen = (day: string) => day >= POLE_FROM && day <= POLE_TO;
// home counts down to it the day before (the Committee can practice then), and the result stays up through the Sunday
export const poleSoon = (day: string) => day === '2026-12-23';
export const poleShown = (day: string) => (poleSoon(day) || day >= POLE_FROM) && day <= '2026-12-27';

export const NORTH_POLE: Hole[] = [runway, workshop, thepole].map((h) => ({ ...CLUB_SWING, flight: 'real' as const, ...h }));
export const NORTH_POLE_PAR = NORTH_POLE.reduce((a, h) => a + h.par, 0);
