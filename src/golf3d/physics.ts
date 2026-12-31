// Ball physics on a real heightfield: slopes pull, crests launch, chips fly. Fixed step, deterministic.
import { CLUBS, carryOf, isIron } from './clubs';
import { LAUNCH, TYPES, airStep, BITE, FLIER, lieSpin, realLaunch, windSpeed, type Air } from './flight';
import { gradAt, heightAt, inPoly, isWater, surfaceAt } from './terrain';
import type { Hole, Post, Shot, Surface, V2, Wall } from './types';
import { along, catchAt, chairsUp, liftLength, releaseOf, seatZ } from './lift';

export const BALL_R = 0.3;
export const CUP_R = 0.65;
// how far a holed ball sits down the cup: deep enough to be in, shallow enough to see the white of it
const CUP_DEPTH = 0.42;
// Tour greens: a smaller cup, quicker greens, and a putt has to be dying to drop.
export const TOUR_CUP_R = 0.6;
// The flagstick (Dec 26, Robbie: a ball that hits it should come off it), on real flight only, so older weeks' shots
// stand. It's out for a putt. A thin, whippy pole: it bends and gives back about a third of the pace that goes straight
// into it, and a glancing ball keeps nearly all of what's going past. Drawn in scene.ts at the same size.
export const PIN_R = 0.07;
export const PIN_H = 7.5;
const PIN_E = 0.35; // how much of the pace into it comes back
// A full shot into the hole (Dec 27, 2026, Robbie: too many holes in one and eagles; one par 3 tee shot in 22 went in on
// the Emerald Coast). On real flight anything but a putt or a chip has to find the middle of the cup, and be dying as it
// gets there; one that catches the edge lips out, and one that comes off the stick rarely drops.
const LONG_CUP = 0.35; // how much of the cup's width takes it
const LONG_DROP = 0.4; // and how much of the pace a putt could have
const PIN_RUB = 0.9; // and how much of the rest it keeps
// cupScale: the Midway's Lid curse halves it
export const cupR = (h: Hole) => (h.tour ? TOUR_CUP_R : CUP_R) * (h.cupScale ?? 1);
// the fastest a ball can roll over the dead centre of a tour cup and still drop (ft/s); it's slower toward the edge
export const DROP_SPEED = 9.5;
export const TOUR_GREEN = 3;
const TOUR_FAIRWAY = 5;
const TOUR_BITE = 1.4; // tour turf grabs a spinning ball a little harder than the Highlands, not three times
export const G = 32;
const DT = 1 / 240;
const MAX_T = 24;
const CURB_H = 0.9;
const ROLL = 5 / 7; // a rolling ball feels 5/7 of the slope's pull
// a soft tree (see Post.soft): its trunk is solid this high and this wide; above it is the crown
const TRUNK_H = 5;
const TRUNK_R = 1.1;
// (rock is broken and jagged: a ball that lands on it hops about, then soon dies)
// rough was 24 and kept 0.45 of a landing ball: it stopped dead. Now it checks up but still hops and runs a little
const FRICTION: Record<Surface, number> = { green: 4.2, fairway: 9, fringe: 11, rough: 19, path: 1.0, stone: 4.6, wood: 2.6, sand: 40, rock: 16, cinder: 4.5 };
// how much of a landing ball's speed each surface lets it keep
const LANDING: Record<Surface, number> = { green: 1, fairway: 0.9, fringe: 0.8, rough: 0.58, path: 1, stone: 1, wood: 1, sand: 0.1, rock: 1, cinder: 0.95 };
// how well each surface grabs a spinning ball: soft greens bite, rough and sand eat the spin
const GRIP: Record<Surface, number> = { green: 1, fairway: 0.8, fringe: 0.6, rough: 0.25, path: 0.4, stone: 0.4, wood: 0.4, sand: 0, rock: 0.3, cinder: 0.4 };

export type Frame = { x: number; y: number; z: number; t: number };
export type Sound = { t: number; s: 'wall' | 'post' | 'land' | 'splash' | 'cup' | 'sand' | 'lip' | 'hop' | 'vent' | 'portal' | 'pin' };
export type Result = {
  end: V2;
  holed: boolean;
  penalty: boolean;
  zones: string[];
  frames: Frame[];
  sounds: Sound[];
  duration: number;
  // real flight: what the ball did, for the readout and the shot log. land: where it first came down; peak: ft over the
  // ground it was hit from; spin: off the face (surface speed, see rpmOf)
  data?: { land: V2; surf: Surface; peak: number; spin: number };
};

// Where a ball that found the lava, the sea or out of bounds is dropped on tour courses: beside the spot where it last
// crossed dry ground in bounds, a few feet back toward where it was hit from, on ground that stays dry at high tide and
// isn't a cliff face. Null if there's nowhere sensible: then it's played again from where it was.
export function dropPoint(h: Hole, frames: Frame[], from: V2): V2 | null {
  // Crocodile Island: never on the island, or a miss over the back would be a drop by the pin. Off it from on it: again
  if (h.dropAcross && h.drop) return { ...(Math.hypot(from.x - h.cup.x, from.y - h.cup.y) < Math.hypot(h.drop.x - h.cup.x, h.drop.y - h.cup.y) ? from : h.drop) };
  let p = entryDrop(h, frames, from);
  const toCup = (q: V2) => Math.hypot(q.x - h.cup.x, q.y - h.cup.y);
  if (h.drops && frames.length) {
    const splash = frames[frames.length - 1];
    const ok = h.drops.filter((d) => toCup(d) > toCup(splash) - 40);
    for (const d of ok) if (toCup(d) < toCup(p ?? from)) p = { ...d };
  }
  return h.drop && (!p || toCup(h.drop) < toCup(p)) ? { ...h.drop } : p;
}

function entryDrop(h: Hole, frames: Frame[], from: V2): V2 | null {
  const dry = (p: V2) =>
    inPoly(p, h.border) &&
    !h.water.some((w) => inPoly(p, w.poly) && heightAt(h, p.x, p.y) < w.level + (w.tide?.amp ?? 0) + 0.3) &&
    Math.hypot(gradAt(h, p.x, p.y).x, gradAt(h, p.x, p.y).y) < 0.6;
  for (let i = frames.length - 1; i >= 0; i--) {
    const f = frames[i];
    if (!dry(f)) continue;
    // a few feet back toward the shot's start, so it isn't right on the edge
    const len = Math.hypot(from.x - f.x, from.y - f.y);
    if (len < 0.5) return { ...from };
    const d = { x: (from.x - f.x) / len, y: (from.y - f.y) / len };
    for (let k = 3; k <= Math.min(len, 40); k++) {
      const p = { x: f.x + d.x * k, y: f.y + d.y * k };
      if (dry(p)) return p;
    }
    return { ...from };
  }
  return null;
}

// On real flight the rough takes this much of what a course's roughLie says (Dec 28, Robbie: "need rough to not penalize
// distance SO much in general"): New Zealand's 40% is 16%. It still costs spin, line, and now and then a flier.
const ROUGH_COST = 0.4;

// An iron out of a bunker is possible, but the sand takes a fifth of the distance.
export function lieFactor(h: Hole, from: V2, club: Shot['club']) {
  const s = surfaceAt(h, from);
  // heavy, wet bunker sand: everything comes out short, and an iron shorter still
  if (h.turf && s === 'sand') return isIron(club) ? h.turf.sandLie * 0.75 : h.turf.sandLie;
  if (isIron(club) && s === 'sand') return 0.8;
  // thick rough smothers a full club; a chip or a putt is played the same
  if (h.turf && s === 'rough' && club !== 'chip' && club !== 'putter') return h.flight === 'real' ? 1 - (1 - h.turf.roughLie) * ROUGH_COST : h.turf.roughLie;
  return 1;
}

// Out of a bunker a wedge or chip opens the face: it launches steeply enough to clear the face in front of it, the
// way a real splash shot does, with the same carry. Without this a ball resting up a bunker's steep face (the
// greenside ones are about 60 degrees) flew straight into the sand a few inches away and stopped, however hard it
// was hit (Marc, Creek Bend, Nov 9). Nothing changes where the club's own loft already clears what's in front.
export function escapeLoft(h: Hole, from: V2, shot: Shot): number | undefined {
  if ((shot.club !== 'wedge' && shot.club !== 'chip') || surfaceAt(h, from) !== 'sand') return undefined;
  const base = CLUBS[shot.club].loft;
  const carry = carryOf(shot.club, shot.power, (shot.boost ?? 1) * lieFactor(h, from, shot.club));
  const z0 = heightAt(h, from.x, from.y);
  const dx = Math.sin(shot.angle);
  const dy = Math.cos(shot.angle);
  const reach = Math.min(12, carry * 0.6);
  for (let deg = base; deg <= 78; deg += 2) {
    const l = (deg * Math.PI) / 180;
    const vh = Math.sqrt((carry * G) / Math.sin(2 * l)) * Math.cos(l);
    let clear = true;
    for (let d = 0.25; d <= reach && clear; d += 0.25) {
      const z = z0 + d * Math.tan(l) - (G * d * d) / (2 * vh * vh);
      if (z < heightAt(h, from.x + dx * d, from.y + dy * d) + 0.1) clear = false;
    }
    if (clear) return deg === base ? undefined : deg;
  }
  return 78;
}

// Out of thick rough a mishit comes off the face worse still: r is a random number in [0, 1), and this is the extra swing
// error it adds (the game draws r per shot; the checks draw it from their seed). A swing in the gold (error up to 0.12)
// goes where it was sent: the rough never turns a centred one left or right (Dec 29, Robbie). Sand can.
export function lieScatter(h: Hole, from: V2, club: Shot['club'], r: number, error: number) {
  if (!h.turf || club === 'putter') return 0;
  const s = surfaceAt(h, from);
  if (s === 'sand') return (r * 2 - 1) * h.turf.sandScatter;
  return s === 'rough' ? (r * 2 - 1) * h.turf.roughScatter * Math.max(0, Math.min(1, (Math.abs(error) - 0.12) / 0.38)) : 0;
}

// A tree crown: the same spot of the same tree always does the same thing to a ball, so the game and its checks agree
function leafy(x: number, y: number, i: number) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + i * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

export function curbs(h: Hole): Wall[] {
  return h.border.map((a, i) => ({ a, b: h.border[(i + 1) % h.border.length], h: CURB_H, look: 'stone' as const }));
}

function closest(px: number, py: number, a: V2, b: V2) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / (abx * abx + aby * aby || 1)));
  return { x: a.x + abx * t, y: a.y + aby * t };
}

export function launch(shot: Shot): { vx: number; vy: number; vz: number; ax: number; ay: number } {
  const club = CLUBS[shot.club];
  // angle 0 points up the hole (+y)
  if (shot.club === 'putter') {
    // a shaky stroke (error) starts it off line
    const v = carryOf('putter', shot.power);
    const a = shot.angle + shot.error * club.push;
    return { vx: Math.sin(a) * v, vy: Math.cos(a) * v, vz: 0, ax: 0, ay: 0 };
  }
  // backspin climbs a touch higher and carries a touch less; topspin comes out low
  const spin = shot.spin ?? 0;
  const loft = ((shot.loft ?? club.loft) * (1 + spin * (spin > 0 ? 0.08 : 0.1)) * Math.PI) / 180;
  const carry = carryOf(shot.club, shot.power, shot.boost) * (1 - 0.04 * Math.max(0, spin));
  // carry d on flat ground needs v² = d·g / sin(2·loft)
  const v = Math.sqrt((carry * G) / Math.sin(2 * loft));
  const vz = v * Math.sin(loft);
  // a played shape starts off line and bends back onto it at the same carry; a mishit just bends
  const bend = (shot.shape ?? 0) * club.bend;
  const off = Math.atan((0.5 * bend * ((2 * vz) / G)) / (v * Math.cos(loft)));
  const flat = (v * Math.cos(loft)) / Math.cos(off);
  const a = shot.angle + shot.error * club.push - off;
  const dx = Math.sin(a);
  const dy = Math.cos(a);
  // sideways pull, square to the target line: right for a slice or fade (> 0), left for a hook or draw
  const side = shot.error * club.curve + bend;
  return { vx: dx * flat, vy: dy * flat, vz, ax: Math.cos(shot.angle) * side, ay: -Math.sin(shot.angle) * side };
}

// On the volcanic island (and the sandstone cliffs on the coast), rough steep enough to be drawn as scree plays as rock (see the scree in scene.ts)
const SCREE = 0.8;
function groundAt(h: Hole, p: V2): Surface {
  const s = surfaceAt(h, p);
  if (s !== 'rough' || (h.theme !== 'volcanic' && h.theme !== 'coastal')) return s;
  const g = gradAt(h, p.x, p.y);
  return Math.hypot(g.x, g.y) > SCREE ? 'rock' : s;
}

// Rock kicks a landing ball off line, for better or worse: the same spot always kicks the same way
function kick(x: number, y: number) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (n - Math.floor(n) - 0.5) * 0.7; // up to 20 degrees either way
}

// slopes past 1.5 are cliff edges in the heightfield; treat them as steep, not vertical
function capped(g: V2): V2 {
  const m = Math.hypot(g.x, g.y);
  return m > 1.5 ? { x: (g.x * 1.5) / m, y: (g.y * 1.5) / m } : g;
}

// How much of the wind a shot feels, by how high it climbs (on a course with windByHeight): nothing below 3 ft, all of
// it from 23 ft. So a chip barely moves, a half wedge moves a little, and a full wedge, iron or driver takes the lot.
export function windExposure(vz: number) {
  const apex = (vz * vz) / (2 * G);
  return Math.max(0, Math.min(1, (apex - 3) / 20));
}

// Where a ball that landed on a roof comes down: just outside the nearest wall of the building that's on dry ground,
// in bounds and not under another roof. Null when there's nowhere (then the roof keeps it).
function offRoof(h: Hole, roof: { poly: V2[] }, p: V2, clock: number): V2 | null {
  const cx = roof.poly.reduce((a, q) => a + q.x, 0) / roof.poly.length;
  const cy = roof.poly.reduce((a, q) => a + q.y, 0) / roof.poly.length;
  const spots = roof.poly.map((a, i) => {
    const b = roof.poly[(i + 1) % roof.poly.length];
    const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
    const k = Math.max(0.08, Math.min(0.92, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2));
    const e = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    const out = Math.hypot(e.x - cx, e.y - cy) || 1;
    return { at: { x: e.x + ((e.x - cx) / out) * 5, y: e.y + ((e.y - cy) / out) * 5 }, d: Math.hypot(e.x - p.x, e.y - p.y) };
  });
  for (const s of spots.sort((a, b) => a.d - b.d))
    if (inPoly(s.at, h.border) && !isWater(h, s.at, clock) && !h.roofs?.some((r) => inPoly(s.at, r.poly))) return s.at;
  return null;
}

// How a surface takes a landing ball on this hole: a green by its firmness, thick rough and soft fairways by the
// course's own turf, and rain softens everything
const HOP = 0.6; // on a green the first bounce only half grabs
// The way it looks on tour (Dec 30, Robbie: "not landing and bouncing first then pulling back like pros"): however much
// backspin is on it, the first bounce goes on, never back. It keeps at least HOP_ON of the pace it came down with, and the
// pitch mark takes some of the spin (SPIN_KEPT is what's left); then it bites on the second bounce and draws back.
const HOP_ON = 0.18;
const SPIN_KEPT = 0.85;
const HOP_UP = 0.75; // and it stays low: about knee high off a firm green
const SKID = 0.5; // a ball skidding along the ground is gripped about half as hard as one coming down on it
const turfs = new WeakMap<Hole, Partial<Record<Surface, { mu: number; up: number; keep: number }>>>();
export function turfOf(h: Hole, s: Surface) {
  let own = turfs.get(h);
  if (!own) turfs.set(h, (own = {}));
  const hit = own[s];
  if (hit) return hit;
  const t = { ...BITE[s] };
  if (s === 'green') {
    const f = Math.max(0, Math.min(1.2, (h.greenFirm ?? 0) / 0.5));
    // Backspin holds a firm green too (Dec 26, Robbie: until then a firm one gripped less and kept far more pace, so spin
    // hardly showed). The Emerald Coast (plainLook) keeps the greens its week was played on.
    t.up += (h.plainLook ? 0.12 : 0.14) * f;
    t.keep += (h.plainLook ? 0.2 : 0.08) * f;
    t.mu += (h.plainLook ? -0.1 : 0.02) * f;
  } else if (s === 'rough' && h.turf) t.keep *= h.turf.roughKeep / 0.58;
  else if (s === 'fairway' && h.turf?.fairwayKeep != null) t.keep *= h.turf.fairwayKeep / 0.9;
  if (h.wet) {
    t.keep *= 0.92;
    t.up *= 0.85;
  }
  return (own[s] = t);
}

// The slope you're standing on (Dec 23, Robbie: the land should matter). along: how steeply the ground climbs the way
// you're aiming; across: how much higher it is on the right of the ball than on the left. A sidehill lie sends the ball
// downhill, for a lefty the same as a righty; uphill it goes higher and shorter, downhill lower and longer. Nothing off a
// tee, a green or sand, or for a chip or a putt. The aim guide flies through this too, so its marker already has it in.
export function slopeLie(h: Hole, from: V2, angle: number, club: Shot['club']) {
  if (h.flight !== 'real' || club === 'chip' || club === 'putter' || Math.hypot(from.x - h.tee.x, from.y - h.tee.y) < 8) return null;
  const s = surfaceAt(h, from);
  if (s !== 'fairway' && s !== 'rough' && s !== 'fringe') return null;
  const e = 1.5;
  const gx = (heightAt(h, from.x + e, from.y) - heightAt(h, from.x - e, from.y)) / (2 * e);
  const gy = (heightAt(h, from.x, from.y + e) - heightAt(h, from.x, from.y - e)) / (2 * e);
  const dx = Math.sin(angle);
  const dy = Math.cos(angle);
  const cap = (v: number) => (Math.abs(v) < 0.02 ? 0 : Math.max(-0.25, Math.min(0.25, v)));
  return { along: cap(gx * dx + gy * dy), across: cap(gx * dy - gy * dx) };
}

// A real-flight shot's launch from where it lies: the lie's distance, its spin, and a flier if it jumped
function realOf(h: Hole, from: V2, shot: Shot) {
  const s = surfaceAt(h, from);
  const clean = !!shot.cleanLie;
  const flier = !!shot.flier && !clean;
  const lean = slopeLie(h, from, shot.angle, shot.club);
  // (the loft goes in steps of 2 degrees: each one is a table of flights to work out, once)
  const tip = lean ? Math.round((Math.atan(lean.along) * 180) / Math.PI / 3) * 2 : 0;
  const stock = tip && shot.loft === undefined ? Math.max(6, LAUNCH[shot.club].loft * TYPES[shot.type ?? 'stock'].loft + tip) : undefined;
  if (lean) shot = { ...shot, angle: shot.angle - lean.across * 0.25, shape: Math.max(-1, Math.min(1, (shot.shape ?? 0) - lean.across * 2)), boost: (shot.boost ?? 1) * (1 - lean.along * 0.4) };
  return realLaunch(
    { ...shot, loft: shot.loft ?? stock ?? escapeLoft(h, from, shot), boost: (shot.boost ?? 1) * (clean ? 1 : lieFactor(h, from, shot.club)) * (flier ? FLIER.boost : 1) },
    (clean ? 1 : lieSpin(s, !!h.wet)) * (flier ? FLIER.spin : 1),
  );
}

// The plan's flight for the aim guide, in still air unless it's given the wind: every few steps from the ball until it meets the ground
export function planFlight(h: Hole, from: V2, shot: Shot, blow?: V2): V2h[] {
  const wind = windSpeed(blow);
  const l = realOf(h, from, shot);
  const z0 = heightAt(h, from.x, from.y);
  const b: Air = { x: from.x, y: from.y, z: z0, vx: l.vx, vy: l.vy, vz: l.vz };
  const out: V2h[] = [];
  for (let i = 1; i < 2400; i++) {
    airStep(b, wind ? b.z - heightAt(h, b.x, b.y) : 0, l.spin, l.dir, l.side, wind);
    if (i % 6) continue;
    const over = b.z - heightAt(h, b.x, b.y);
    const last = out[out.length - 1];
    if (i > 6 && over < 0) {
      // where it met the ground, between this look and the last: a whole look is a yard or more, enough to hide what the
      // wind did (Dec 28, Hunter: "no effect" winds that had one)
      const was = Math.max(0, last.z - heightAt(h, last.x, last.y));
      const k = was / (was - over || 1);
      out.push({ x: last.x + (b.x - last.x) * k, y: last.y + (b.y - last.y) * k, z: last.z + (b.z - last.z) * k });
      break;
    }
    out.push({ x: b.x, y: b.y, z: b.z });
  }
  return out;
}
export type V2h = { x: number; y: number; z: number };

export function simulate(h: Hole, from: V2, shot: Shot, keepFrames = true): Result {
  let { x, y } = from;
  const shotLaunch = launch({ ...shot, loft: shot.loft ?? escapeLoft(h, from, shot), boost: (shot.boost ?? 1) * (shot.cleanLie ? 1 : lieFactor(h, from, shot.club)) });
  let { vx, vy, vz } = shotLaunch;
  const real = h.flight === 'real' && shot.club !== 'putter' ? realOf(h, from, shot) : null;
  if (real) ({ vx, vy, vz } = real);
  const wind = real ? windSpeed(shot.wind) : undefined;
  const body: Air = { x, y, z: 0, vx, vy, vz };
  // the ball's spin as the speed of its underside over the ground, on top of its own: backspin runs with the shot.
  // Rolling is when the two cancel; until then the turf is dragging on it.
  let sx = 0;
  let sy = 0;
  let rolling = true;
  let data: Result['data'];
  let peak = 0;
  const exposure = h.windByHeight ? windExposure(vz) : 1;
  const club = CLUBS[shot.club];
  let z = heightAt(h, x, y);
  const z0 = z;
  let air = shot.club !== 'putter';
  let flying = air; // still on the first flight, so the hook or slice is still working
  // a splash out of a bunker takes the sand with it: for its first foot and a half the ball rides over the lip's little
  // steps and ridges instead of stopping dead against them (escapeLoft handles the face itself)
  const splash = (shot.club === 'wedge' || shot.club === 'chip') && surfaceAt(h, from) === 'sand';
  const statics = [...curbs(h), ...h.walls];
  const frames: Frame[] = [];
  const sounds: Sound[] = [];
  const zones = new Set<string>();
  const last = new Map<string, number>();
  let t = 0;
  let step = 0;
  let still = 0;
  let prevGround = z;
  const R = cupR(h);
  const greenF = h.tour ? TOUR_GREEN : FRICTION.green;
  // tour fairways are firm and fast: a ball that lands on one runs out
  const wet = h.wet ? 1.15 : 1;
  const friction = (s: Surface) =>
    s === 'green'
      ? greenF * (h.turf?.greenRoll ?? 1) * (h.wet ? 1.08 : 1)
      : s === 'fairway' && h.tour
        ? TOUR_FAIRWAY * (h.turf?.fairwayRoll ?? 1) * wet
        : s === 'rough' && h.turf
          ? FRICTION.rough * h.turf.roughDrag
          : FRICTION[s];
  const landing = (s: Surface) => (s === 'rough' && h.turf ? h.turf.roughKeep : s === 'fairway' && h.turf?.fairwayKeep != null ? h.turf.fairwayKeep : LANDING[s]);
  const stick = real ? heightAt(h, h.cup.x, h.cup.y) : 0;
  const long = !!real && !h.plainLook && shot.club !== 'putter' && shot.club !== 'chip';
  let struck = false; // a full shot that has been off the stick: it hardly ever spins back in
  let lipped = false; // it has just caught the cup and spun out; it can't drop again on the same pass
  // A move from a to where the ball is now: if it met the stick on the way, put it back at the stick and send it off
  const offPin = (ax: number, ay: number, az: number) => {
    const reach = BALL_R + PIN_R;
    const px = ax - h.cup.x;
    const py = ay - h.cup.y;
    if (Math.abs(px) > 2 || Math.abs(py) > 2) return false;
    const mx = x - ax;
    const my = y - ay;
    const a = mx * mx + my * my;
    const b = px * mx + py * my;
    if (a < 1e-12 || b >= 0) return false; // going away from it
    const c = px * px + py * py - reach * reach;
    const root = b * b - a * c;
    if (root < 0) return false;
    const k = Math.max(0, (-b - Math.sqrt(root)) / a);
    if (k > 1) return false;
    const up = az + (z - az) * k + BALL_R - stick;
    if (up < 0 || up > PIN_H) return false; // under it, or over the top
    x = ax + mx * k;
    y = ay + my * k;
    z = az + (z - az) * k;
    const d = Math.hypot(x - h.cup.x, y - h.cup.y) || 1;
    const nx = (x - h.cup.x) / d;
    const ny = (y - h.cup.y) / d;
    const into = vx * nx + vy * ny;
    const m = Math.hypot(vx, vy) || 1;
    if (flying && real) {
      // still on its way down: the spin it was struck with is on it
      sx = (real.spin * vx) / m;
      sy = (real.spin * vy) / m;
      rolling = false;
    }
    // the squarer the knock, the more of the spin it takes
    const spun = 1 - 0.6 * Math.min(1, -into / m);
    sx *= spun;
    sy *= spun;
    vx = (vx - into * nx) * PIN_RUB - PIN_E * into * nx;
    vy = (vy - into * ny) * PIN_RUB - PIN_E * into * ny;
    vz *= PIN_RUB;
    // off a full shot, only a dead square one falls down the stick: the rest come off it clear of the hole
    const m2 = Math.hypot(nx, ny) || 1;
    if (long && Math.abs(mx * ny - my * nx) / (Math.sqrt(a) * m2) > 0.12) {
      lipped = true;
      struck = true;
      const out = vx * nx + vy * ny;
      if (out < 3) {
        vx += (3 - out) * nx;
        vy += (3 - out) * ny;
      }
    }
    flying = false;
    sound('pin', 'pin');
    if (keepFrames) frames.push({ x, y, z, t });
    return true;
  };
  const inCrown = new Set<number>(); // tree crowns the ball is passing through
  const vented = new Map<string, number>();

  const sound = (key: string, s: Sound['s']) => {
    const p = last.get(key);
    if (p === undefined || t - p > 0.1) sounds.push({ t, s });
    last.set(key, t);
  };
  const finish = (holed: boolean, penalty: boolean): Result => {
    if (keepFrames) frames.push({ x, y, z, t });
    return { end: penalty ? from : { x, y }, holed, penalty, zones: [...zones], frames, sounds, duration: t, ...(data ? { data } : {}) };
  };

  const limit = h.maxTime ?? MAX_T;
  while (t < limit) {
    t += DT;
    step++;
    const clock = shot.clock + t;
    const ground = heightAt(h, x, y);
    if (air) prevGround = ground;

    if (air) {
      if (real && flying) {
        // through the air: the wind is on it by how high it is and how fast it's going through it
        Object.assign(body, { x, y, z, vx, vy, vz });
        airStep(body, z - ground, real.spin, real.dir, real.side, wind);
        ({ vx, vy, vz } = body);
        // (the step below moves it)
      } else vz -= G * DT;
      if (flying && !real) {
        vx += shotLaunch.ax * DT;
        vy += shotLaunch.ay * DT;
      }
      // with windByHeight, only on the first flight: a ball hopping along the ground is below the wind
      if (!real && shot.wind && (flying || !h.windByHeight)) {
        vx += shot.wind.x * exposure * DT;
        vy += shot.wind.y * exposure * DT;
      }
      const [ax, ay, az] = [x, y, z];
      z += vz * DT;
      if (z - z0 > peak) peak = z - z0;
      x += vx * DT;
      y += vy * DT;
      if (real) offPin(ax, ay, az);
      const g2 = heightAt(h, x, y);
      // a cave roof: a ball that climbs into it clips it, loses most of its pace and drops
      const roof = h.ceilings?.find((c) => z - g2 > c.h - BALL_R && inPoly({ x, y }, c.poly));
      if (roof) {
        z = g2 + roof.h - BALL_R;
        vz = -Math.abs(vz) * 0.3;
        vx *= 0.55;
        vy *= 0.55;
        flying = false;
        sound('roof', 'wall');
      }
      const onRoof = h.roofs?.find((r) => z - g2 > 4 && (r.top === undefined || z - g2 < r.top) && inPoly({ x, y }, r.poly));
      if (onRoof) {
        sounds.push({ t, s: 'wall' });
        // where roofs give the ball back, it rattles down to the foot of the building and lies there: no penalty
        const foot = h.roofsGive ? (typeof onRoof.foot === 'function' ? onRoof.foot({ x, y }) : (onRoof.foot ?? offRoof(h, onRoof, { x, y }, clock))) : null;
        if (!foot) return finish(false, true);
        if (keepFrames) frames.push({ x, y, z, t });
        t += 0.7;
        x = foot.x;
        y = foot.y;
        z = heightAt(h, x, y);
        return finish(false, false);
      }
      if (z <= g2 && splash && flying && vz > 0 && Math.hypot(x - from.x, y - from.y) < 1.5) z = g2 + BALL_R;
      else if (z <= g2) {
        z = g2;
        if (isWater(h, { x, y }, clock)) {
          sounds.push({ t, s: 'splash' });
          return finish(false, true);
        }
        if (!inPoly({ x, y }, h.border)) return finish(false, true);
        // dropped straight in
        if (!lipped && Math.hypot(x - h.cup.x, y - h.cup.y) < R * (long ? 0.45 : 1)) {
          x = h.cup.x;
          y = h.cup.y;
          z -= CUP_DEPTH;
          sounds.push({ t, s: 'cup' });
          return finish(true, false);
        }
        const surf = groundAt(h, { x, y });
        sound('land', surf === 'sand' ? 'sand' : 'land');
        // bounce off the local surface normal, then let it settle into a roll
        const gr = capped(gradAt(h, x, y));
        const vzRel = vz - (vx * gr.x + vy * gr.y);
        // the first landing takes the club's bite; later hops barely scrub
        const hard = Math.min(1, -vzRel / 30);
        let deaden = 1;
        let up = 0.24;
        if (real) {
          const g = turfOf(h, surf);
          data ??= { land: { x, y }, surf, peak, spin: real.spin };
          if (flying) {
            // the spin comes down with the ball, tipped over a little if it was curving
            const m = Math.hypot(vx, vy) || 1;
            const dx = vx / m;
            const dy = vy / m;
            sx = real.spin * (dx - dy * real.tilt);
            sy = real.spin * (dy + dx * real.tilt);
          } else if (rolling) {
            sx = -vx;
            sy = -vy;
          }
          // it digs in: softer ground and a steeper fall take more of its pace
          const steep = Math.min(1, -vzRel / (Math.hypot(vx, vy) + 1e-6));
          const dig = (1 - (1 - g.keep) * (0.8 + 0.2 * steep) * hard) * (flying && shot.club === 'chip' ? (h.chipRoll ?? 1) : 1);
          const pace = Math.hypot(vx, vy);
          vx *= dig;
          vy *= dig;
          // the turf grabs its underside: backspin is spent holding it, topspin throws it on
          const slip = Math.hypot(vx + sx, vy + sy);
          if (slip > 1e-6) {
            let grab = Math.min(g.mu * (1 + g.up) * -vzRel * (flying && surf === 'green' && !h.plainLook ? HOP : 1), (2 / 7) * slip) / slip;
            const hops = flying && real.spin > 0 && !h.plainLook && (surf === 'green' || surf === 'fringe' || surf === 'fairway');
            if (hops) {
              // the most it can grab and still leave the ball going on
              const dx = vx / dig / (pace || 1);
              const dy = vy / dig / (pace || 1);
              const spare = vx * dx + vy * dy - HOP_ON * pace;
              const pull = (vx + sx) * dx + (vy + sy) * dy;
              if (pull > 0) grab = Math.max(0, Math.min(grab, spare / pull));
            }
            const jx = grab * (vx + sx);
            const jy = grab * (vy + sy);
            vx -= jx;
            vy -= jy;
            sx -= 2.5 * jx;
            sy -= 2.5 * jy;
            if (hops) {
              sx *= SPIN_KEPT;
              sy *= SPIN_KEPT;
            }
          }
          rolling = false;
          up = g.up * (flying && real.spin > 0 && !h.plainLook && surf === 'green' ? HOP_UP : 1);
        } else {
          const spin = shot.spin ?? 0;
          // a firm green lets a plain shot skip on; backspin is what holds it
          const firm = surf === 'green' ? (h.greenFirm ?? 0) : 0;
          // greenSpin: how much more spin does on this hole's greens, both ways (backspin bites, topspin releases)
          const gs = surf === 'green' ? (h.greenSpin ?? 1) : 1;
          const bite = club.keep + (1 - club.keep) * (1 - hard) + club.release * Math.max(0, -spin) * gs + firm;
          const keep = (flying ? Math.min(1, bite) : 1 - Math.min(0.4, -vzRel * 0.02)) * landing(surf) * (flying && shot.club === 'chip' ? (h.chipRoll ?? 1) : 1);
          vx *= keep;
          vy *= keep;
          // topspin on a green that takes more spin: it releases, running on harder than the landing alone gives it
          if (flying && spin < 0 && gs > 1) {
            vx *= 1 + (gs - 1) * 0.4 * -spin;
            vy *= 1 + (gs - 1) * 0.4 * -spin;
          }
          // backspin grabs on the first landing: it checks up, or zips back if there's enough of it
          if (flying && spin > 0) {
            const sp = Math.hypot(vx, vy);
            // tour turf is cut tight and grabs a spinning ball harder
            const check = club.check * spin * GRIP[surf] * (0.35 + 0.65 * shot.power) * (h.tour ? TOUR_BITE : 1) * gs;
            const next = Math.max(sp - check, -0.35 * check * gs); // it can spin back, but only a little
            if (sp > 1e-6) {
              vx *= next / sp;
              vy *= next / sp;
            }
          }
          // on tour turf a spinning ball's first bounce is a check, not a hop
          deaden = flying && h.tour ? 1 - 0.45 * Math.max(0, shot.spin ?? 0) * GRIP[surf] : 1;
        }
        flying = false;
        if (surf === 'rock' && vzRel < -4) {
          // rock: a hard, lively bounce, and a kick off line
          const a = kick(x, y);
          const c = Math.cos(a);
          const s2 = Math.sin(a);
          [vx, vy] = [vx * c - vy * s2, vx * s2 + vy * c];
          // (a ball that slams into a steep face doesn't fly off it like a trampoline: a few feet at most)
          vz = Math.min(14, -vzRel * 0.5 + (vx * gr.x + vy * gr.y));
          sound('rock', 'wall');
        } else if ((surf === 'path' || surf === 'stone') && vzRel < -5) {
          // concrete and paving: a real bounce, like a cart path (it keeps its pace, so it runs on too)
          vz = -vzRel * (real ? up : 0.36) * deaden + (vx * gr.x + vy * gr.y);
        } else if (vzRel < (real ? -6 : -9) && surf !== 'sand') vz = -vzRel * (real ? up : surf === 'rough' ? 0.2 : 0.24) * deaden + (vx * gr.x + vy * gr.y);
        else air = false;
      }
    } else {
      const gr = capped(gradAt(h, x, y));
      // gravity along the slope
      vx -= G * ROLL * gr.x * DT;
      vy -= G * ROLL * gr.y * DT;
      let vent = 0;
      for (const p of h.pushes) {
        if (Math.hypot(x - p.x, y - p.y) < p.r) {
          const f = p.at(clock);
          vx += f.x * DT;
          vy += f.y * DT;
          // a geyser or blowhole going off under the ball throws it in the air (once per eruption)
          const e = p.erupt?.(clock);
          if (e && t - (vented.get(p.id) ?? -9) > 1) {
            vented.set(p.id, t);
            vx = vx * 0.3 + e.x;
            vy = vy * 0.3 + e.y;
            vent = Math.max(vent, e.z);
          }
        }
      }
      // still spinning against the turf: it drags the ball back (a check, then a zip back) or, with topspin, on
      if (!rolling) {
        const slip = Math.hypot(vx + sx, vy + sy);
        if (slip < 0.25) rolling = true;
        else {
          const grab = Math.min(turfOf(h, groundAt(h, { x, y })).mu * SKID * G * DT, (2 / 7) * slip) / slip;
          const jx = grab * (vx + sx);
          const jy = grab * (vy + sy);
          vx -= jx;
          vy -= jy;
          sx -= 2.5 * jx;
          sy -= 2.5 * jy;
        }
      }
      const sp = Math.hypot(vx, vy);
      const under = friction(groundAt(h, { x, y }));
      const fr = under * DT;
      if (sp > fr) {
        vx -= (vx / sp) * fr;
        vy -= (vy / sp) * fr;
        // a ball that's all but stopped stays stopped wherever the slope can't beat what's under it (judged by the
        // green alone, a ball could creep down a rough or sandy bank for up to 24 seconds); the green and anything
        // slicker than it judge as before
      } else if (Math.hypot(gr.x, gr.y) * G * ROLL < Math.max(greenF * 0.9, under)) {
        vx = 0;
        vy = 0;
      }
      // a rolling ball whose path crosses the cup drops; on tour greens only if it's slow enough
      const near = closest(h.cup.x, h.cup.y, { x, y }, { x: x + vx * DT, y: y + vy * DT });
      if (lipped && Math.hypot(x - h.cup.x, y - h.cup.y) > R + 1) lipped = false;
      if (Math.hypot(near.x - h.cup.x, near.y - h.cup.y) < R && !lipped) {
        // how far off dead centre its line runs: a centred putt can be firmer than one that catches the edge
        const v = Math.hypot(vx, vy) || 1;
        const off = Math.min(R, Math.abs(vx * (h.cup.y - y) - vy * (h.cup.x - x)) / v);
        // (on real flight a chip drops at a putt's pace: chipDrop under 1 made good chips hop the hole. Dec 23, Hunter)
        let cap = h.tour ? DROP_SPEED * (h.cupEase ?? 1) * (shot.club === 'putter' ? 1 : h.flight === 'real' ? Math.max(1, h.chipDrop ?? 1) : (h.chipDrop ?? 1)) * Math.sqrt(1 - (off / R) ** 2) : Infinity;
        if (long) cap *= off < R * LONG_CUP * (struck ? 0.4 : 1) ? LONG_DROP : 0.12;
        // the stick stops one rolling straight at it: off the pole it's slow enough to fall, at up to about three times
        // the pace that would have dropped without it
        const hitPin = !!real && off < BALL_R + PIN_R && Math.hypot(vx, vy) > cap;
        if (hitPin) {
          const square = Math.sqrt(1 - (off / (BALL_R + PIN_R)) ** 2);
          cap = DROP_SPEED * (long ? 0.1 : 1) * (1 + 2 * square);
          sound('pin', 'pin');
        }
        if (Math.hypot(vx, vy) <= cap) {
          x = h.cup.x;
          y = h.cup.y;
          z = heightAt(h, x, y) - CUP_DEPTH;
          sounds.push({ t, s: 'cup' });
          return finish(true, false);
        }
        lipped = true;
        if (hitPin) {
          // too hot even for that: back off the pole, or past it if it only clipped it
          const bx = x - h.cup.x;
          const by = y - h.cup.y;
          const m = Math.hypot(vx, vy);
          const [ux, uy] = [vx / m, vy / m];
          const across = bx * uy - by * ux; // which side of the pole it's on (+ is the right)
          const s0 = Math.max(-1, Math.min(1, across / (BALL_R + PIN_R)));
          const nx = uy * s0 - ux * Math.sqrt(1 - s0 * s0);
          const ny = -ux * s0 - uy * Math.sqrt(1 - s0 * s0);
          const into = vx * nx + vy * ny;
          vx = (vx - into * nx) * PIN_RUB - PIN_E * into * nx;
          vy = (vy - into * ny) * PIN_RUB - PIN_E * into * ny;
          sx = -vx;
          sy = -vy;
          rolling = true;
        } else if (off < R * 0.45) {
          // straight over the top: it hops the hole and loses some pace
          vx *= 0.8;
          vy *= 0.8;
          sounds.push({ t, s: 'hop' });
        } else {
          // it catches the edge, swings round it and spins away
          const side = Math.sign(vx * (h.cup.y - y) - vy * (h.cup.x - x)) || 1;
          const turn = side * (0.6 + 0.9 * (1 - off / R));
          const c = Math.cos(turn);
          const s2 = Math.sin(turn);
          [vx, vy] = [(vx * c - vy * s2) * 0.65, (vx * s2 + vy * c) * 0.65];
          sounds.push({ t, s: 'lip' });
        }
      }
      // how fast the ground was rising under the ball a step ago
      const vzSurf = air ? 0 : (ground - prevGround) / DT;
      x += vx * DT;
      y += vy * DT;
      const g2 = heightAt(h, x, y);
      const predicted = ground + vzSurf * DT;
      // over a crest faster than the ground falls away: leave the ground
      if (predicted - g2 > 0.012 && Math.hypot(vx, vy) > 6) {
        // a lip can toss the ball up a little, never like a ski jump
        const lift = Math.min(vzSurf, Math.hypot(vx, vy) * 0.35);
        air = true;
        z = ground + lift * DT;
        vz = lift;
      } else z = g2;
      if (vent > 0) {
        air = true;
        z = g2 + 0.05;
        vz = vent;
        sounds.push({ t, s: 'vent' });
      }
      prevGround = ground;
      // the chairlift (lift.ts): a ball rolling across the station as a chair sweeps through is taken up the line and
      // set down at the top, on the green
      if (h.lift && catchAt(h.lift, clock, { x, y })) {
        const l = h.lift;
        const L = liftLength(l);
        const u0 = Math.min(...chairsUp(l, clock).filter((u) => u <= l.low));
        zones.add('lift');
        sounds.push({ t, s: 'hop' });
        // up the line to where the chair lets go, high over the green
        const rel = Math.min(L, releaseOf(l));
        for (let u = u0; u < rel; u += l.speed * DT * 4) {
          const p = along(l, u);
          if (keepFrames) frames.push({ x: p.x, y: p.y, z: seatZ(h, l, u) + 0.6, t });
          t += DT * 4;
        }
        // and from there it's an ordinary ball in the air: it falls with the chair's way on it, lands on the green and
        // runs out like any other shot
        const p = along(l, rel);
        const dir = { x: (l.top.x - l.load.x) / L, y: (l.top.y - l.load.y) / L };
        x = p.x;
        y = p.y;
        z = seatZ(h, l, rel) + 0.6;
        vx = dir.x * l.speed;
        vy = dir.y * l.speed;
        vz = 0;
        air = true;
        flying = false;
        prevGround = heightAt(h, x, y);
        if (keepFrames) frames.push({ x, y, z, t });
        continue;
      }
      // into a hole in the rock: down the tunnel, and out the far end a moment later
      for (const pt of h.portals ?? [])
        if (Math.hypot(x - pt.x, y - pt.y) < pt.r) {
          zones.add(pt.id);
          sounds.push({ t, s: 'portal' });
          if (keepFrames) frames.push({ x, y, z, t });
          t += pt.delay ?? 1.4;
          x = pt.to.x;
          y = pt.to.y;
          z = heightAt(h, x, y);
          return finish(false, false);
        }
      if (!air && isWater(h, { x, y }, clock)) {
        sounds.push({ t, s: 'splash' });
        return finish(false, true);
      }
    }

    // walls and posts the ball is low enough to hit
    const moving = h.movers.map((m) => m.at(clock));
    const walls: Wall[] = moving.length ? [...statics, ...moving.flatMap((m) => m.walls)] : statics;
    const posts: Post[] = moving.length ? [...h.posts, ...moving.flatMap((m) => m.posts)] : h.posts;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const c = closest(x, y, w.a, w.b);
      const dx = x - c.x;
      const dy = y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < BALL_R && d > 1e-6 && z - heightAt(h, c.x, c.y) < w.h) {
        const nx = dx / d;
        const ny = dy / d;
        x = c.x + nx * BALL_R;
        y = c.y + ny * BALL_R;
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          // how lively a wall is: most give back about 0.72 of the pace into them; a hole can set its own (city stone)
          const e = 1 + (w.bounce ?? h.wallBounce ?? 0.72);
          vx -= e * vn * nx;
          vy -= e * vn * ny;
          sound(`w${i}`, 'wall');
        }
      }
    }
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      const dx = x - p.x;
      const dy = y - p.y;
      const d = Math.hypot(dx, dy);
      if (p.soft) {
        // nowhere near it: nothing to do (the cheap test first; the ground height under a tree costs far more)
        if (d >= p.r) {
          if (inCrown.size) inCrown.delete(i);
          continue;
        }
        const up = z - heightAt(h, p.x, p.y);
        // the crown: through it, slowed and knocked off line, or now and then caught and dropped
        if (up > TRUNK_H && up < p.h && d < p.r) {
          if (!inCrown.has(i)) {
            inCrown.add(i);
            const k = leafy(x, y, i);
            sound(`p${i}`, 'post');
            flying = false;
            if (k < 0.22) {
              vx *= 0.08;
              vy *= 0.08;
              vz = Math.min(vz, 0) * 0.3;
            } else {
              const turn = (leafy(y, x, i) - 0.5) * 0.7;
              const c = Math.cos(turn);
              const s2 = Math.sin(turn);
              [vx, vy] = [(vx * c - vy * s2) * 0.62, (vx * s2 + vy * c) * 0.62];
              vz *= 0.7;
            }
          }
          continue;
        }
        if (d >= p.r || up >= p.h) inCrown.delete(i);
        // below the crown, only the trunk is in the way
        if (up > TRUNK_H || d >= BALL_R + TRUNK_R || d <= 1e-6) continue;
        const nx = dx / d;
        const ny = dy / d;
        x = p.x + nx * (BALL_R + TRUNK_R);
        y = p.y + ny * (BALL_R + TRUNK_R);
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          vx -= 1.4 * vn * nx;
          vy -= 1.4 * vn * ny;
          sound(`p${i}`, 'post');
        }
        continue;
      }
      if (d < BALL_R + p.r && d > 1e-6 && z - heightAt(h, p.x, p.y) < p.h) {
        const nx = dx / d;
        const ny = dy / d;
        x = p.x + nx * (BALL_R + p.r);
        y = p.y + ny * (BALL_R + p.r);
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          vx -= (1 + (p.e ?? h.wallBounce ?? 0.6)) * vn * nx;
          vy -= (1 + (p.e ?? h.wallBounce ?? 0.6)) * vn * ny;
          sound(`p${i}`, 'post');
        }
      }
    }
    if ((!h.obWhenLanding || !air) && !inPoly({ x, y }, h.border)) return finish(false, true);
    // secret routes count when you roll them (or putt into a jump), not when you fly over them
    if (!air || shot.club === 'putter') for (const zn of h.zones) if (!zones.has(zn.id) && inPoly({ x, y }, zn.poly)) zones.add(zn.id);
    if (keepFrames && step % 4 === 0) frames.push({ x, y, z, t });
    if (!air && vx === 0 && vy === 0) {
      still += DT;
      if (still > 0.1) break;
    } else still = 0;
  }
  if (h.stuck?.some((p) => inPoly({ x, y }, p))) return finish(false, true);
  return finish(false, false);
}
