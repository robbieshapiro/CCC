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
  gust?: number; // storm days: the wind swings by up to this share either way from shot to shot
  rain?: boolean; // storm days: it's raining (the same for every hole that day)
  cap?: number; // the Committee's wind cap on this hole, gusts included
  snow?: Snowfall; // on the mountain: how hard it's snowing today (snowfall.ts)
};

// a 10 mph wind moves a mid-iron about 13 ft over its flight
export const WIND_PER_MPH = 0.42;

export function conditionsFor(h: Hole, day: string): Conditions {
  const c = snowed(h, day, rawConditions(h, day));
  return h.windCap == null ? c : capped({ ...c, cap: h.windCap });
}

// no stronger than the Committee's cap: the same direction, the speed held down
function capped(c: Conditions): Conditions {
  if (c.cap == null || c.mph <= c.cap) return c;
  const k = c.mph ? c.cap / c.mph : 0;
  return { ...c, mph: c.cap, accel: { x: c.accel.x * k, y: c.accel.y * k } };
}

function rawConditions(h: Hole, day: string): Conditions {
  const rng = makeRng(`${day}:${h.id}`);
  const all = h.pins?.length ? h.pins : [h.cup];
  // the Committee can take spots out of the rotation; the draw is the same either way, so the wind doesn't change
  const pins = h.pinsOn?.length && h.pins?.length ? h.pinsOn.map((i) => h.pins![i]).filter(Boolean) : all;
  const pin = pins[Math.floor(rng.next() * pins.length)];
  // mostly light, sometimes properly breezy; in storm country never calm, and often blowing hard
  const storm = h.weather === 'storm';
  // Chicago in November: never less than a stiff breeze off the lake, gusting shot to shot. For its first week the
  // day's wind is 11 to 17 mph and a gust takes it no higher than 20 (it was built at 15 to 30, gusting to 39: with
  // members missing most fairways on a calm course, that was too much)
  if (h.weather === 'gale') {
    // one wind for the whole round (Nov 13): the day's draw, not the hole's, so it reads the same on every tee
    const day1 = makeRng(`${day}:gale`);
    const mph = Math.round(11 + day1.next() ** 0.8 * 6);
    const toward = day1.next() * Math.PI * 2;
    return { pin, mph, toward, accel: { x: Math.sin(toward) * mph * WIND_PER_MPH, y: Math.cos(toward) * mph * WIND_PER_MPH }, gust: 0.18 };
  }
  // a soft day in the west of Ireland (Nov 22): light air, 4 to 8 mph, barely gusting
  if (h.weather === 'soft') {
    const mph = 4 + Math.floor(rng.next() * 5);
    const toward = rng.next() * Math.PI * 2;
    return { pin, mph, toward, accel: { x: Math.sin(toward) * mph * WIND_PER_MPH, y: Math.cos(toward) * mph * WIND_PER_MPH }, gust: 0.04 };
  }
  // exposed holes on the island: a steady 11 to 14 mph that gusts between 10 and 15 from shot to shot
  if (h.gusts && !storm) {
    const mph = 11 + Math.floor(rng.next() * 4);
    const toward = rng.next() * Math.PI * 2;
    return { pin, mph, toward, accel: { x: Math.sin(toward) * mph * WIND_PER_MPH, y: Math.cos(toward) * mph * WIND_PER_MPH }, gust: 0.08 };
  }
  const mph = storm ? Math.round(8 + rng.next() ** 0.9 * 18) : Math.round(rng.next() ** 1.4 * 16);
  const toward = rng.next() * Math.PI * 2;
  const accel = { x: Math.sin(toward) * mph * WIND_PER_MPH, y: Math.cos(toward) * mph * WIND_PER_MPH };
  if (!storm) return { pin, mph, toward, accel };
  // rain is the day's, not the hole's: it rains on the whole course or none of it
  return { pin, mph, toward, accel, gust: 0.35, rain: makeRng(`${day}:rain`).next() < 0.45 };
}

// The wind for one shot: on a gusting day it swings either side of the day's number. r in [0, 1).
export function gusted(c: Conditions, r: number): Conditions {
  if (!c.gust) return c;
  const k = 1 + (r * 2 - 1) * c.gust;
  return capped({ ...c, mph: Math.round(c.mph * k), accel: { x: c.accel.x * k, y: c.accel.y * k } });
}

// The hole as played today: the pin moved to today's spot, and wet if it's raining (or fresh powder on a heavy snow day)
export const withPin = (h: Hole, c: Conditions): Hole => ({ ...h, cup: c.pin, ...(c.rain || c.snow === 'heavy' ? { wet: true } : {}) });

// On the mountain the day has its own weather (Nov 28): a calm day, a breezy one, and on a heavy snow day the wind
// gusts from shot to shot and gets up a little
function snowed(h: Hole, day: string, c: Conditions): Conditions {
  if (!snowsOn(h)) return c;
  const snow = snowfallOn(day);
  // (a heavy day: a little more wind, gusting, but never past 18 mph before the gusts)
  const k = snow === 'heavy' ? 1.1 : 0.7 + makeRng(`${day}:mountain-wind`).next() * 0.6;
  const mph = snow === 'heavy' ? Math.min(18, Math.round(c.mph * k + 2)) : Math.round(c.mph * k);
  const scale = c.mph ? mph / c.mph : 0;
  const accel = c.mph ? { x: c.accel.x * scale, y: c.accel.y * scale } : { x: Math.sin(c.toward) * mph * WIND_PER_MPH, y: Math.cos(c.toward) * mph * WIND_PER_MPH };
  return { ...c, mph, accel, snow, ...(snow === 'heavy' ? { gust: Math.max(c.gust ?? 0, 0.15) } : {}) };
}

// The Caldera challenge's last days: a storm rolls over the volcano. Looks and sounds only (the sky, rain, lightning,
// thunder). It cleared on Nov 6, two days early: sunny daylight for the finish.
const TEMPEST_ENDS = '2026-11-06';
export const tempestOn = (h: Hole, day = todayInGameTz()) => h.theme === 'volcanic' && periodOf(day) === CALDERA_START && day < TEMPEST_ENDS;
