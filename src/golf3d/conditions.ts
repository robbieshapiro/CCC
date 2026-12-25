// Today's conditions on each hole: the wind and where the pin is cut. Seeded by the date, so every member
// plays the same course on the same day and the board stays fair.
import { CALDERA_START, periodOf, todayInGameTz } from '../day';
import { makeRng } from '../seed';
import type { Hole, V2 } from './types';
import { snowfallOn, snowsOn, type Snowfall } from './snowfall';

export type Conditions = {
  pin: V2;
  mph: number;
  toward: number; // the way it blows, radians in hole space (0 = straight up the hole, toward the green)
  accel: V2; // ft/s² it pushes a ball in flight
  rain?: boolean; // storm days: it's raining (the same for every hole that day)
  snow?: Snowfall; // on the mountain: how hard it's snowing today (snowfall.ts)
};

// a 10 mph wind moves a mid-iron about 13 ft over its flight
export const WIND_PER_MPH = 0.42;

// The most the wind ever blows, on every course and game (Robbie, Dec 25: "5 mph or less from here on out")
export const WIND_MAX = 5;

// One wind a day: the same on every hole and for every shot, 1 to 5 mph, no gusts. (Until Dec 25 it blew up to 20, was
// different hole to hole on some courses, and swung by up to a third from shot to shot, so nobody could tell what it
// would do.) A hole's windCap, from its file or the Committee's dials, can only bring it down.
export function windOn(day: string, cap = WIND_MAX): Pick<Conditions, 'mph' | 'toward' | 'accel'> {
  const rng = makeRng(`${day}:wind`);
  const mph = Math.min(1 + Math.floor(rng.next() * WIND_MAX), cap);
  const toward = rng.next() * Math.PI * 2;
  return { mph, toward, accel: { x: Math.sin(toward) * mph * WIND_PER_MPH, y: Math.cos(toward) * mph * WIND_PER_MPH } };
}

export function conditionsFor(h: Hole, day: string): Conditions {
  const rng = makeRng(`${day}:${h.id}`);
  const all = h.pins?.length ? h.pins : [h.cup];
  // the Committee can take spots out of the rotation
  const pins = h.pinsOn?.length && h.pins?.length ? h.pinsOn.map((i) => h.pins![i]).filter(Boolean) : all;
  const pin = pins[Math.floor(rng.next() * pins.length)];
  return {
    pin,
    ...windOn(day, h.windCap),
    // rain is the day's, not the hole's: it rains on the whole course or none of it
    ...(h.weather === 'storm' ? { rain: makeRng(`${day}:rain`).next() < 0.45 } : {}),
    ...(snowsOn(h) ? { snow: snowfallOn(day) } : {}),
  };
}

// The hole as played today: the pin moved to today's spot, and wet if it's raining (or fresh powder on a heavy snow day)
export const withPin = (h: Hole, c: Conditions): Hole => ({ ...h, cup: c.pin, ...(c.rain || c.snow === 'heavy' ? { wet: true } : {}) });

// The Caldera challenge's last days: a storm rolls over the volcano. Looks and sounds only (the sky, rain, lightning,
// thunder). It cleared on Nov 6, two days early: sunny daylight for the finish.
const TEMPEST_ENDS = '2026-11-06';
export const tempestOn = (h: Hole, day = todayInGameTz()) => h.theme === 'volcanic' && periodOf(day) === CALDERA_START && day < TEMPEST_ENDS;
