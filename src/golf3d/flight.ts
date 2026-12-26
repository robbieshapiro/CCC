// Real ball flight (from the week of Dec 27, 2026): air drag, lift from spin, wind through the ball's own airspeed, and
// spin that lasts into the ground. A hole plays it when its `flight` is 'real'; everything else keeps the simple arc in
// physics.ts, so the weeks and course records before it stand as they were played.
//
// The course is a scale model (1 ft plays as 2.2) under ordinary gravity. Scale every speed by the square root of 2.2
// and a real ball's drag, lift and wind carry over exactly, so the numbers here are a real golf ball's.
//
// Spin is kept as the speed of the ball's surface, in model ft/s: + is backspin. A club's stock carry never changes
// from the yardage on its button: the launch speed is worked out from it (see table()). Everything else follows from
// the flight: a spun shot climbs and lands steep, a low one bores under the wind, one into the wind balloons.
import { CLUBS, SCALE, carryOf, isIron, type ClubId } from './clubs';
import type { Hole, ShotType, Surface, V2 } from './types';

// the first day of real flight: the week's course and every game from here on (Robbie, Dec 23)
export const FLIGHT_FROM = '2026-12-27';

// The greens that go with it (Dec 26, Robbie, after a -14 in practice: tougher greens, and a slightly smaller hole). The
// cup is under a quarter smaller, the greens a fifth quicker, and a putt has to be going a quarter slower to drop. Members holed 93%
// of putts from 10 to 20 ft and three in four from 20 to 35 (contour.ts gives the greens more
// break too): now it's about 88% and 60%, and 30% from beyond.
const CUP = 0.77;
const EASE = 0.72;
const QUICK = 0.8;
export const toughGreen = (h: Hole): Hole =>
  h.tour ? { ...h, cupScale: (h.cupScale ?? 1) * CUP, cupEase: (h.cupEase ?? 1) * EASE, ...(h.turf ? { turf: { ...h.turf, greenRoll: (h.turf.greenRoll ?? 1) * QUICK } } : {}) } : h;

const G = 32;
const DT = 1 / 240;
const TIME = Math.sqrt(SCALE); // a real second is this many model seconds the other way round: speeds shrink by it
// ½ρA/m for a golf ball, per real ft, brought to model ft
const AIR = 0.00583 * SCALE;
const BALL_R_REAL = 0.07; // ft
// surface speed (model ft/s) to revs a minute, for the readout
export const rpmOf = (spin: number) => Math.round(((Math.abs(spin) * TIME) / BALL_R_REAL) * (60 / (2 * Math.PI)));
const spinOf = (rpm: number) => ((rpm * 2 * Math.PI) / 60) * (BALL_R_REAL / TIME);

// loft: launch angle (degrees) of a stock strike; rpm: its spin at full power, less with less speed
export const LAUNCH: Record<ClubId, { loft: number; rpm: number }> = {
  driver: { loft: 13, rpm: 2700 },
  wood: { loft: 15, rpm: 3900 },
  longiron: { loft: 19, rpm: 5200 },
  iron: { loft: 22, rpm: 6200 },
  shortiron: { loft: 25, rpm: 7400 },
  wedge: { loft: 43, rpm: 7200 },
  // (27 degrees and 3600 until Dec 23: a chip ran out as far as it flew, and backspin hardly showed. Hunter)
  chip: { loft: 33, rpm: 5000 },
  putter: { loft: 0, rpm: 0 },
};

// The shot types: a punch flies low under the wind with less spin and runs; a flop goes up and comes down soft.
//   loft: launch angle against stock; rpm: spin against stock; carry: distance against stock; sweet: the gold's width
export const TYPES: Record<ShotType, { name: string; loft: number; rpm: number; carry: number; sweet: number }> = {
  stock: { name: 'Stock', loft: 1, rpm: 1, carry: 1, sweet: 1 },
  punch: { name: 'Punch', loft: 0.55, rpm: 0.9, carry: 0.85, sweet: 1 },
  flop: { name: 'Flop', loft: 1.45, rpm: 0.85, carry: 0.6, sweet: 0.65 },
};
// which clubs play which: a wedge does everything, a driver only swings one way
export const typesFor = (c: ClubId): ShotType[] => (c === 'wedge' ? ['stock', 'punch', 'flop'] : c === 'wood' || isIron(c) ? ['stock', 'punch'] : ['stock']);

export type Air = { x: number; y: number; z: number; vx: number; vy: number; vz: number };

// Wind near the ground is slower than up where a full shot flies: about half at grass height, all of it from 25 ft (55 as
// shown)
const gradient = (z: number) => 0.5 + 0.7 * Math.min(1, Math.max(0, z) / 25) ** 0.6;

// One step of the air: drag against the airspeed, lift square to it. dir is the way the shot was sent (the spin's axis is
// square to it); side pulls it right (+) or left (-) as the square of the airspeed, the way a tilted axis does.
export function airStep(b: Air, up: number, spin: number, dir: V2, side: number, wind: V2 | undefined) {
  const k = wind ? gradient(up) : 0;
  const rx = b.vx - (wind?.x ?? 0) * k;
  const ry = b.vy - (wind?.y ?? 0) * k;
  const rz = b.vz;
  const v = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1e-6;
  const s = Math.abs(spin) / v; // the spin ratio
  const cl = s > 0 ? Math.min(0.3, 1 / (2 + 1 / s)) * Math.sign(spin) : 0;
  const cd = 0.21 + 0.18 * Math.min(1, s);
  const d = AIR * cd * v;
  // lift is square to the airspeed, in the upright plane of the shot
  const rh = rx * dir.x + ry * dir.y;
  const l = AIR * cl * v;
  const s2 = side * v * v;
  b.vx += (-d * rx - l * rz * dir.x + s2 * dir.y) * DT;
  b.vy += (-d * ry - l * rz * dir.y - s2 * dir.x) * DT;
  b.vz += (-G - d * rz + l * rh) * DT;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  b.z += b.vz * DT;
}

// Launch speed against carry for a club at a launch angle, on the flat in still air with that spin, and how far one unit
// of side pull moves it. Built once each and kept.
type Row = { v: number; carry: number; side: number };
const tables = new Map<string, Row[]>();
const REF: Partial<Record<ClubId, number>> = {}; // a full stock swing's launch speed, which the spin is measured against
const TOP = 230;
function fly(v: number, loft: number, spin: number, side: number) {
  const b: Air = { x: 0, y: 0, z: 0, vx: 0, vy: v * Math.cos(loft), vz: v * Math.sin(loft) };
  for (let i = 0; i < 3000; i++) {
    const { x, y, z } = b;
    airStep(b, 0, spin, { x: 0, y: 1 }, side, undefined);
    if (b.z <= 0 && b.vz < 0) {
      const k = z / (z - b.z || 1);
      return { x: x + (b.x - x) * k, y: y + (b.y - y) * k };
    }
  }
  return b;
}
const UNIT = 1e-4;
const spinAt = (rpm: number, v: number, ref: number) => spinOf(rpm) * Math.min(1.15, v / ref) ** 0.8;
function refOf(club: ClubId): number {
  const hit = REF[club];
  if (hit) return hit;
  const { loft, rpm } = LAUNCH[club];
  let lo = 5;
  let hi = TOP;
  for (let i = 0; i < 30; i++) {
    const v = (lo + hi) / 2;
    if (fly(v, (loft * Math.PI) / 180, spinOf(rpm), 0).y < CLUBS[club].carry[1]) lo = v;
    else hi = v;
  }
  return (REF[club] = lo);
}
function table(club: ClubId, loft: number, rpm: number): Row[] {
  const key = `${club}:${loft.toFixed(1)}:${Math.round(rpm)}`;
  let t = tables.get(key);
  if (t) return t;
  t = [{ v: 0, carry: 0, side: 0 }];
  const ref = refOf(club);
  for (let v = 5; v <= TOP; v *= 1.09) {
    const e = fly(v, (loft * Math.PI) / 180, spinAt(rpm, v, ref), UNIT);
    t.push({ v, carry: Math.max(e.y, t[t.length - 1].carry + 1e-3), side: e.x / UNIT });
  }
  tables.set(key, t);
  return t;
}
function lookup(t: Row[], carry: number): Row {
  let i = 1;
  while (i < t.length - 1 && t[i].carry < carry) i++;
  const a = t[i - 1];
  const b = t[i];
  // speed goes nearly with the square root of the carry
  const k = Math.max(0, (Math.sqrt(carry) - Math.sqrt(a.carry)) / (Math.sqrt(b.carry) - Math.sqrt(a.carry)));
  return { v: a.v + (b.v - a.v) * k, carry, side: a.side + (b.side - a.side) * k };
}

export type RealShot = { angle: number; power: number; club: ClubId; error: number; boost?: number; spin?: number; shape?: number; loft?: number; type?: ShotType };
export type RealLaunch = { vx: number; vy: number; vz: number; spin: number; side: number; dir: V2; tilt: number };

// The launch: lie is how much of its spin the lie lets the club put on it (lieSpin)
export function realLaunch(shot: RealShot, lie = 1): RealLaunch {
  const club = CLUBS[shot.club];
  const own = LAUNCH[shot.club];
  const type = TYPES[shot.type ?? 'stock'];
  // an opened face out of a bunker (escapeLoft) sets the loft itself
  const loft = Math.min(78, shot.loft ?? own.loft * type.loft);
  const rpm = own.rpm * type.rpm;
  const carry = carryOf(shot.club, shot.power, shot.boost) * type.carry;
  const row = lookup(table(shot.club, loft, rpm), carry);
  const err = Math.min(1, Math.abs(shot.error));
  // a pure strike earns the full spin and speed; a mishit loses some of both
  const v = row.v * (1 - 0.03 * err);
  const s = shot.spin ?? 0;
  const spin = spinAt(rpm, row.v, refOf(shot.club)) * (s > 0 ? 1 + 0.6 * s : 1 + 0.65 * s) * lie * (1 - 0.35 * err);
  // struck low on the ball it climbs a touch, high on the ball it comes out low
  const up = ((loft * (1 + s * (s > 0 ? 0.03 : 0.14))) * Math.PI) / 180;
  // how far a full mishit or a full shape moves it is the club's own number, as it always was
  const old = 2 * Math.sqrt((carry * G) / Math.sin((2 * club.loft * Math.PI) / 180)) * Math.sin((club.loft * Math.PI) / 180) / G;
  const reach = 0.5 * old * old;
  const bend = (shot.shape ?? 0) * club.bend * reach;
  const side = (shot.error * club.curve * reach + bend) / Math.max(1, row.side);
  // a played shape starts off line and bends back onto it
  const a = shot.angle + shot.error * club.push - Math.atan(bend / Math.max(1, carry));
  const dir = { x: Math.sin(a), y: Math.cos(a) };
  const flat = v * Math.cos(up);
  return { vx: dir.x * flat, vy: dir.y * flat, vz: v * Math.sin(up), spin, side, dir, tilt: Math.max(-0.6, Math.min(0.6, side * 350)) };
}

// The wind a shot was given (conditions.ts: ft/s² of push for the simple arc, 0.42 a mph) as air moving past the ball
export const windSpeed = (accel: V2 | undefined): V2 | undefined => (accel && (accel.x || accel.y) ? { x: (accel.x / 0.42) * (1.4667 / TIME), y: (accel.y / 0.42) * (1.4667 / TIME) } : undefined);

// ---------- the ground ----------
// How each surface takes a spinning ball. mu: how hard it grips; up: how much bounce it gives back; keep: how much pace
// is left after the ball digs in. A green's own firmness (greenFirm, 0 soft to 0.5 firm) moves all three.
export const BITE: Record<Surface, { mu: number; up: number; keep: number }> = {
  green: { mu: 0.5, up: 0.2, keep: 0.3 },
  fairway: { mu: 0.4, up: 0.24, keep: 0.42 },
  fringe: { mu: 0.38, up: 0.22, keep: 0.38 },
  rough: { mu: 0.18, up: 0.16, keep: 0.34 },
  path: { mu: 0.25, up: 0.45, keep: 1 },
  stone: { mu: 0.25, up: 0.42, keep: 1 },
  wood: { mu: 0.3, up: 0.36, keep: 1 },
  sand: { mu: 0.1, up: 0.05, keep: 0.1 },
  rock: { mu: 0.25, up: 0.5, keep: 1 },
  cinder: { mu: 0.3, up: 0.25, keep: 0.95 },
};

// How much of its spin a lie leaves a club. Grass between the face and the ball takes it off in the rough.
export const lieSpin = (s: Surface, wet: boolean) => (s === 'rough' ? 0.45 : s === 'sand' ? 0.75 : s === 'fringe' ? 0.92 : 1) * (wet ? 0.85 : 1);
// Out of the rough, now and then a flier: no spin, a hot ball, and it runs. r in [0, 1), drawn per shot.
export const FLIER_ODDS = 0.15;
export const isFlier = (s: Surface, c: ClubId, power: number, r: number) => s === 'rough' && (isIron(c) || c === 'wedge') && power > 0.4 && r < FLIER_ODDS;
export const FLIER = { spin: 0.3, boost: 1.07 };
