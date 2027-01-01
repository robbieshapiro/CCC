import { readFileSync } from 'node:fs';
// Headless checks for the 3D holes: determinism, slopes, secret routes, a greedy solver, and a novice sim.
// Run: npm run check-holes
import { bagFor, bagOf, carryOf, CLUBS, ironIn, SCALE as SCALE_FT, type ClubId } from '../src/golf3d/clubs';
import { classics, courseById, courseFor, tourCourses } from '../src/golf3d/courses';
import { MIDWAY, MIDWAY_PAR } from '../src/golf3d/midway';
import { NORTH_POLE, NORTH_POLE_PAR } from '../src/golf3d/northpole';
import { periodClosesAt, periodOf } from '../src/day';
import { FLIGHT_FROM, isFlier } from '../src/golf3d/flight';
import { conditionsFor, WIND_MAX, withPin } from '../src/golf3d/conditions';
import { CUP_R, cupR, curbs, DROP_SPEED, dropPoint, lieScatter, simulate, planFlight, slopeLie } from '../src/golf3d/physics';
import { strikeWord, accuracyError, drive, goldHalf, NUKE, OVERSWING, powerSpeed, returnSpeed, type MeterStyle } from '../src/golf3d/swing';
import { bake, gradAt, heightAt, inPoly, isWater, rect, surfaceAt } from '../src/golf3d/terrain';
import type { Hole, Shot, V2 } from '../src/golf3d/types';
import { makeRng } from '../src/seed';
import { dailyHoles, MID_FROM, SHOT_FROM, STEPS_FROM } from '../src/dailyholes';
import { dailyShot } from '../src/daily';
import { checkHole } from '../src/designer/hole';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'PASS' : 'FAIL', m);
  if (!c) process.exitCode = 1;
};

// Path distance to a target over a 2 ft grid. Water is crossable (you can chip it) but costs double; so is a cliff
// (you can fly up or down one: the Caldera's crater and its sky islands are all cliff), at four times the cost.
function navField(h: Hole, target: V2 = h.cup) {
  const C = 2;
  const { x0, y0, x1, y1 } = h.bounds;
  const W = Math.ceil((x1 - x0) / C);
  const H = Math.ceil((y1 - y0) / C);
  const walls = [...curbs(h), ...h.walls];
  const idx = (x: number, y: number) => Math.floor((x - x0) / C) + Math.floor((y - y0) / C) * W;
  const centre = (i: number) => ({ x: x0 + (i % W) * C + C / 2, y: y0 + Math.floor(i / W) * C + C / 2 });
  const blocked = (p: V2) => !inPoly(p, h.border) || h.posts.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.r + 0.4);
  const steep = (p: V2) => {
    const g = gradAt(h, p.x, p.y);
    return Math.hypot(g.x, g.y) > 2.5;
  };
  const cross = (a: V2, b: V2) =>
    walls.some((w) => {
      const d = (p: V2, q: V2, r: V2) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
      return d(w.a, w.b, a) * d(w.a, w.b, b) < 0 && d(a, b, w.a) * d(a, b, w.b) < 0;
    });
  const dist = new Float64Array(W * H).fill(Infinity);
  const start = idx(target.x, target.y);
  dist[start] = 0;
  // Dijkstra with a binary heap
  const heap: [number, number][] = [[0, start]];
  const push = (e: [number, number]) => {
    heap.push(e);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d0, i] = pop();
    if (d0 > dist[i]) continue;
    const p = centre(i);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: p.x + dx * C, y: p.y + dy * C };
      if (n.x < x0 || n.y < y0 || n.x >= x1 || n.y >= y1) continue;
      const j = idx(n.x, n.y);
      if (blocked(n) || cross(p, n)) continue;
      const nd = d0 + (steep(n) ? C * 4 : isWater(h, n) ? C * 2 : C);
      if (nd < dist[j]) {
        dist[j] = nd;
        push([nd, j]);
      }
    }
  }
  return (p: V2) => {
    if (p.x < x0 || p.y < y0 || p.x >= x1 || p.y >= y1) return Infinity;
    return dist[idx(p.x, p.y)];
  };
}

const POWERS: Record<ClubId, number[]> = {
  putter: [0.04, 0.08, 0.13, 0.2, 0.28, 0.38, 0.5, 0.64, 0.8, 1],
  wedge: [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1],
  chip: [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1],
  // finer steps where the Caldera asks for touch: a short iron down into the crater, a measured hop between islands
  iron: [0.2, 0.3, 0.4, 0.48, 0.55, 0.62, 0.7, 0.78, 0.85, 0.92, 1],
  longiron: [0.2, 0.3, 0.4, 0.48, 0.55, 0.62, 0.7, 0.78, 0.85, 0.92, 1],
  shortiron: [0.2, 0.3, 0.4, 0.48, 0.55, 0.62, 0.7, 0.78, 0.85, 0.92, 1],
  driver: [0.3, 0.36, 0.42, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
  wood: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
};

// tour greens need a finer touch on the putter to find the speed that drops
const TOUR_PUTTS = [...Array.from({ length: 29 }, (_, i) => 0.03 + i * 0.02), 0.7, 0.8, 1];

// Clubs a player could pick from this lie: wedge or iron from sand, putter, chip or wedge on the green.
function clubsFor(h: Hole, pos: V2): ClubId[] {
  const s = surfaceAt(h, pos);
  if (s === 'sand') return ['wedge', ironIn(bagOf(h))];
  if (s === 'green') return ['putter', 'chip', 'wedge'];
  return bagOf(h);
}

type Cand = { d: number; shot: Shot };

// QUICK=1 (npm run check-holes quick): a coarse sweep of directions, then a closer look round the best few,
// instead of every direction at every power. Close to the full search's picks, at a fraction of the cost.
const QUICK = !!process.env.QUICK;

function candidates(h: Hole, pos: V2, nav: (p: V2) => number, clock: number, step: number, exclude?: string, only?: ClubId) {
  const out: Cand[] = [];
  const toCup = Math.atan2(h.cup.x - pos.x, h.cup.y - pos.y);
  const near = Math.hypot(h.cup.x - pos.x, h.cup.y - pos.y) < 40;
  for (const club of only ? [only] : clubsFor(h, pos)) {
    const putt = club === 'putter' && near;
    // try every power (and spin) in one direction; true if one of them holes out
    const tryAt = (a: number) => {
      for (const power of club === 'putter' && h.tour ? (QUICK ? TOUR_PUTTS.filter((_, i) => i % 2 === 0) : TOUR_PUTTS) : POWERS[club])
        for (const spin of h.greenFirm && (club === 'iron' || club === 'wedge' || (h.flight === 'real' && club !== 'chip' && club !== 'putter' && club !== 'driver')) ? [0, 1] : [0]) {
          const angle = putt ? toCup + ((a / 4) * Math.PI) / 180 : (a * Math.PI) / 180;
          const shot: Shot = { angle, power, club, error: 0, clock, spin };
          const r = simulate(h, pos, shot, false);
          if (exclude && r.zones.includes(exclude)) continue;
          out.push({ d: r.holed ? -1 : r.penalty ? Infinity : nav(r.end), shot });
          if (r.holed) return true;
        }
      return false;
    };
    if (!QUICK || putt) {
      // quick mode reads putts within 30° of the hole, a degree and a half apart
      const reach = putt && QUICK ? 120 : 180;
      for (let a = -reach; a < reach; a += putt ? step / 4 : step) if (tryAt(a)) return out;
      continue;
    }
    const from = out.length;
    for (let a = -180; a < 180; a += 15) if (tryAt(a)) return out;
    const best = out
      .slice(from)
      .sort((x, y) => x.d - y.d)
      .map((c) => Math.round((c.shot.angle * 180) / Math.PI))
      .filter((a, i, all) => all.findIndex((b) => Math.abs(b - a) < 12) === i)
      .slice(0, 3);
    for (const b of best) for (let a = b - 12; a <= b + 12; a += step) if (a !== b && tryAt(a)) return out;
  }
  return out;
}

function bestShot(h: Hole, pos: V2, nav: (p: V2) => number, clock: number, exclude?: string, only?: ClubId) {
  const c = candidates(h, pos, nav, clock, 4, exclude, only);
  return c.reduce((b, x) => (x.d < b.d ? x : b), c[0]);
}

function solve(h: Hole, opts: { exclude?: string; via?: V2[] } = {}) {
  const legs = [...(opts.via ?? []).map((v) => ({ nav: navField(h, v), at: v })), { nav: navField(h), at: null as V2 | null }];
  let pos = h.tee;
  let leg = 0;
  let rollNext = false;
  const zones = new Set<string>();
  for (let s = 1; s <= h.par + 3; s++) {
    const { nav, at } = legs[leg];
    const b = bestShot(h, pos, nav, s * 3.1, opts.exclude, rollNext ? 'putter' : undefined);
    rollNext = false;
    if (!b || b.d === Infinity) return { strokes: 99, zones };
    const r = simulate(h, pos, b.shot, false);
    r.zones.forEach((z) => zones.add(z));
    if (process.env.TRACE) console.log(`  ${h.id} ${s}: ${b.shot.club} ${Math.round((b.shot.angle * 180) / Math.PI)}° ${b.shot.power.toFixed(2)} -> ${r.end.x.toFixed(0)},${r.end.y.toFixed(0)} ${surfaceAt(h, r.end)} ${r.zones.join(' ')}`);
    if (r.holed) return { strokes: s, zones };
    pos = r.end;
    if (at && Math.hypot(pos.x - at.x, pos.y - at.y) < 10) {
      leg++;
      rollNext = true; // the secret is rolled
    }
  }
  return { strokes: 99, zones };
}

// Where each secret starts, and the clubs that can use it from there (and the hole clock, for the ones that keep time).
// near: how close it has to leave you to count as worth finding (default 60 ft, 160 on a par 5)
const SECRET_FROM: Record<string, { from: V2; clubs: ClubId[]; angles: [number, number]; clock?: number; spin?: number; near?: number; boost?: number }> = {
  'pole-runway': { from: { x: 0, y: 350 }, clubs: ['putter', 'iron'], angles: [-8, 8] },
  'pole-workshop': { from: { x: 0, y: -40 }, clubs: ['putter', 'iron'], angles: [-8, 8] },
  'pole-northpole': { from: { x: 96, y: 628 }, clubs: ['putter', 'wedge'], angles: [-75, -20] },
  summit: { from: { x: 0, y: 0 }, clubs: ['putter'], angles: [30, 75] },
  island: { from: { x: -24, y: 58 }, clubs: ['putter'], angles: [-6, 6] },
  ridge: { from: { x: -50, y: 318 }, clubs: ['iron', 'wedge'], angles: [-110, -70] },
  blowhole: { from: { x: 14, y: 416 }, clubs: ['putter'], angles: [-110, -80], clock: 4.6 },
  lavafield: { from: { x: 80, y: 424 }, clubs: ['putter'], angles: [-4, 12] },
  // the island is the prize: from it the green is one big shot away
  caldera: { from: { x: 0, y: 0 }, clubs: ['driver'], angles: [48, 54], spin: 1, near: 340 },
  geyseralley: { from: { x: -46, y: 124 }, clubs: ['putter'], angles: [-8, 8] },
  // the speed slot: a nuked drive (full power, dead centre, 20% further) down the middle finds the gully off the lip
  lavatube: { from: { x: 0, y: 0 }, clubs: ['driver'], angles: [-1, 1], boost: 1.2, near: 120 },
  // the Pacific Bluffs: roll round the cliff walk, land on Sea Lion Rock, roll down the keeper's road
  sealion: { from: { x: -34, y: 348 }, clubs: ['putter'], angles: [-6, 6] },
  thecarry: { from: { x: 0, y: 0 }, clubs: ['iron', 'wedge'], angles: [-12, 0] },
  lighthouse: { from: { x: 96, y: 632 }, clubs: ['putter'], angles: [-14, -4] },
  // off the bank behind the green, down the old road past the bridge, a drive down the launch, onto the beach
  poppies: { from: { x: 0, y: 0 }, clubs: ['iron', 'wood'], angles: [-8, 4] },
  highwayone: { from: { x: -52, y: 476 }, clubs: ['putter'], angles: [20, 50] },
  // the launch is a drive: it leaves a short iron, not a putt
  gliderport: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [0, 8], near: 240 },
  kelpcove: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [-6, 2], near: 170 },
  // the Western Reserve: off the bank behind the green, round the ridge, the kick off the left bank
  creekbend: { from: { x: -30, y: 440 }, clubs: ['wedge', 'iron'], angles: [-36, -12] },
  maplelake: { from: { x: 0, y: -88 }, clubs: ['wood', 'driver'], angles: [-14, 0] },
  theledges: { from: { x: 40, y: 520 }, clubs: ['wedge', 'iron'], angles: [2, 26] },
  thequarry: { from: { x: 110, y: 604 }, clubs: ['wedge', 'chip'], angles: [-32, 0] },
  thegorge: { from: { x: -4, y: 720 }, clubs: ['wedge', 'iron'], angles: [-40, -5] },
  // the Atlantic Links: a putt along the sheep track through the gate, off the bank behind the green, a drive onto the hard sand
  sheepwalk: { from: { x: 2, y: 398 }, clubs: ['putter', 'chip'], angles: [4, 24] },
  punchbowl: { from: { x: 0, y: 0 }, clubs: ['iron', 'wood'], angles: [-6, 6] },
  cliffroad: { from: { x: -44, y: 450 }, clubs: ['putter', 'chip'], angles: [-4, 14] },
  fairyfort: { from: { x: 0, y: 0 }, clubs: ['iron', 'wood'], angles: [-6, 6] },
  bogroad: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [-16, -6], near: 110 },
  castlestrand: { from: { x: 0, y: 0 }, clubs: ['driver'], angles: [14, 30], near: 440 },
  // the Powder Bowl: down the magic carpet, off the snowbank, a drive onto the groomer, a drive down the glade, down the sled run
  bunnyhill: { from: { x: 44, y: 400 }, clubs: ['putter', 'chip'], angles: [-14, 4] },
  iceberg: { from: { x: -78, y: 202 }, clubs: ['putter', 'chip'], angles: [84, 96] },
  blackdiamond: { from: { x: -40, y: 690 }, clubs: ['putter', 'chip'], angles: [-6, 4], near: 200 },
  chairlift: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [-14, -8], near: 360 },
  thelodge: { from: { x: -4, y: 400 }, clubs: ['longiron', 'wood'], angles: [-8, 2] },
  thebowl: { from: { x: 0, y: 0 }, clubs: ['shortiron', 'longiron'], angles: [-3, 3] },
  blueridge: { from: { x: -10, y: 470 }, clubs: ['putter', 'chip'], angles: [20, 50], near: 180 },
  doubleblack: { from: { x: 54, y: 132 }, clubs: ['putter', 'chip'], angles: [-4, 4], near: 160 },
  // the Red Rock Canyons: down the wash, off the pour-off, a drive over the river, through the window, off the kicker,
  // down the jeep road, down the chute
  slickrock: { from: { x: 110, y: 432 }, clubs: ['putter', 'chip'], angles: [-34, -14] },
  theslot: { from: { x: 0, y: -26 }, clubs: ['iron', 'wood'], angles: [-4, 4] },
  riverbend: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [-24, -10], near: 340 },
  hoodoogarden: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [6, 18], near: 220 },
  themesa: { from: { x: 0, y: 0 }, clubs: ['iron', 'wood'], angles: [-18, -6] },
  therim: { from: { x: 0, y: -40 }, clubs: ['driver', 'wood'], angles: [-16, -6], near: 300 },
  thearch: { from: { x: 0, y: 0 }, clubs: ['driver'], angles: [-8, -3], near: 340 },
  // the Emerald Coast: down the blowout, the tram road over the slough, off the shell bank, over the footbridge, up the
  // shell road, up the lifeguard ramp
  // the Kruger Safari
  // (it's a way over the river, so what counts is getting across: a wedge or a long pitch from there)
  elephantriver: { from: { x: -57, y: 653 }, clubs: ['putter', 'chip'], angles: [-4, 24], near: 200 },
  leopardrock: { from: { x: 52, y: 340 }, clubs: ['putter', 'chip', 'shortiron'], angles: [-20, 20] },
  priderock: { from: { x: -62, y: 440 }, clubs: ['putter', 'chip'], angles: [0, 50] },
  sugarsand: { from: { x: 110, y: 432 }, clubs: ['putter', 'chip'], angles: [-34, -14] },
  gatorslough: { from: { x: 10, y: 440 }, clubs: ['wood', 'longiron', 'iron'], angles: [-40, -24] },
  pelicanpoint: { from: { x: 0, y: -26 }, clubs: ['iron', 'longiron', 'wood'], angles: [-4, 4], spin: 1 },
  thebluffs: { from: { x: -90, y: 624 }, clubs: ['putter', 'chip'], angles: [30, 46] },
  shellmound: { from: { x: 68, y: 98 }, clubs: ['putter', 'chip'], angles: [-30, -14] },
  thepier: { from: { x: 168, y: 842 }, clubs: ['putter', 'chip'], angles: [-56, -30] },
  // the Southern Lakes: down the shore track, off the boat ramp, onto the island, through the poplars, down the goat
  // track, up the miners' road, down the coach road
  steamer: { from: { x: 35, y: 580 }, clubs: ['putter', 'chip'], angles: [-34, -8] },
  keapoint: { from: { x: 0, y: 46 }, clubs: ['shortiron', 'longiron', 'iron', 'wood'], angles: [6, 36] },
  shotover: { from: { x: -66, y: 700 }, clubs: ['putter', 'chip'], angles: [-34, -4], near: 130 },
  cellardoor: { from: { x: 0, y: 0 }, clubs: ['driver'], angles: [8, 20], near: 340 },
  tepaki: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [-14, -1] },
  tiritiri: { from: { x: 0, y: 0 }, clubs: ['shortiron', 'iron'], angles: [-24, -5] },
  theledge: { from: { x: 0, y: 19 }, clubs: ['wedge', 'shortiron', 'iron', 'longiron'], angles: [-30, -10] },
  skippers: { from: { x: -72, y: 371 }, clubs: ['putter', 'chip'], angles: [-56, -26] },
  bungy: { from: { x: -15, y: 636 }, clubs: ['putter', 'chip'], angles: [4, 28], near: 60 },
  apostles: { from: { x: 60, y: 520 }, clubs: ['putter', 'chip'], angles: [-20, 0] },
  boulders: { from: { x: 0, y: -50 }, clubs: ['shortiron', 'longiron', 'iron'], angles: [-22, -6] },
  chapmans: { from: { x: -10, y: 470 }, clubs: ['wood', 'longiron'], angles: [-30, -4] },
  constantia: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [-22, -6], near: 220 },
  muizenberg: { from: { x: 0, y: 0 }, clubs: ['shortiron', 'iron'], angles: [-20, -8] },
  // the Izu Springs: over the red bridge, a drive onto the picker's track, off the garden bank, through the bamboo, down
  // the dancer's road, down the fishermen's steps, through the gate along the sandbar
  sakura: { from: { x: -28, y: 424 }, clubs: ['putter', 'chip'], angles: [-10, 24] },
  teaterraces: { from: { x: 0, y: 0 }, clubs: ['driver', 'wood'], angles: [8, 22], near: 320 },
  hotspring: { from: { x: 0, y: -32 }, clubs: ['shortiron', 'longiron'], angles: [-22, -6] },
  bamboopath: { from: { x: -30, y: 126 }, clubs: ['putter', 'longiron'], angles: [-36, -20], near: 130 },
  sevenfalls: { from: { x: 50, y: 392 }, clubs: ['putter', 'chip'], angles: [-10, 4], near: 60 },
  hangingbridge: { from: { x: 0, y: -46 }, clubs: ['shortiron', 'wedge', 'longiron'], angles: [8, 24] },
  greattorii: { from: { x: 0, y: 420 }, clubs: ['wood', 'longiron'], angles: [0, 10], near: 100 },
  capepoint: { from: { x: 0, y: 440 }, clubs: ['wood'], angles: [4, 14] },
};

// The best finish (ft from the pin) of any clean shot from the secret's start that uses it.
function secretBest(h: Hole) {
  const { from, clubs, angles, clock = 0, spin = 0, boost = 1 } = SECRET_FROM[h.id];
  let best = { d: Infinity, shot: null as Shot | null };
  for (const club of clubs)
    for (let a = angles[0]; a <= angles[1]; a += club === 'putter' ? 0.25 : 1)
      for (let p = 0.3; p <= 1.001; p += 0.02) {
        const shot: Shot = { angle: (a * Math.PI) / 180, power: p, club, error: 0, clock, spin, boost };
        const r = simulate(h, from, shot, false);
        if (!r.zones.includes(h.secret.zone) || r.penalty) continue;
        const d = r.holed ? 0 : Math.hypot(r.end.x - h.cup.x, r.end.y - h.cup.y);
        if (d < best.d) best = { d, shot };
      }
  return best;
}

// The swing meter as a person plays it: tap timing scatters around the centre of the bar.
// A person's tap is about this many seconds off, either way.
const TIMING = 0.06;

// The three-tap swing as a person plays it: the power stop lands near the plan, the strike near the gold.
// Tour courses use the vertical meter: a slower needle and wider gold.
// pace: the hole's meter speed (the Powder Bowl's is a quarter slower): a slower meter, the same reaction time, a smaller miss
function swing(club: ClubId, plan: number, gauss: () => number, style: MeterStyle = 'classic', calm = false, pace = 1) {
  if (club === 'putter') return { power: Math.max(0.03, Math.min(1, plan * (1 + gauss() * 0.12))), error: 0 };
  const power = Math.max(0.05, Math.min(OVERSWING, plan + gauss() * TIMING * powerSpeed(club, plan, calm) * pace));
  const miss = gauss() * TIMING * returnSpeed(club, power, 1, style) * pace;
  return { power, error: accuracyError(miss, goldHalf(club, power, 1, style)) };
}

// A risk-aware pick: the best few greedy shots, re-scored over small mistakes.
function safeShot(h: Hole, pos: V2, nav: (p: V2) => number, clock: number) {
  const cands = candidates(h, pos, nav, clock, 6).sort((a, b) => a.d - b.d);
  const here = nav(pos);
  let best = cands[0];
  let bestScore = Infinity;
  for (const c of cands.slice(0, 12)) {
    let sum = 0;
    const e = c.shot.club === 'putter' ? 0 : 0.5;
    for (const [da, dp, de] of [[-3, 0, 0], [3, 0, 0], [0, -0.08, 0], [0, 0.08, 0], [0, 0, e], [0, 0, -e]]) {
      const r = simulate(h, pos, { ...c.shot, angle: c.shot.angle + (da * Math.PI) / 180, power: Math.min(1, c.shot.power * (1 + dp)), error: de }, false);
      sum += r.holed ? 0 : r.penalty ? here + 60 : nav(r.end);
    }
    if (sum < bestScore) {
      bestScore = sum;
      best = c;
    }
  }
  return best;
}

const SKILL_NOW = { v: Number(process.env.SKILL ?? 1) };
// (the rate mode switches it between runs)
const SKILL_GET = () => SKILL_NOW.v;
// tally: counts the putts, so the member mode can report the strokes to reach the green apart from them
function novice(base: Hole, seed: string, tally?: { putts: number }) {
  // a random day: its pin and its wind, which a novice doesn't allow for
  const today = conditionsFor(base, `sim:${seed}`);
  const h = withPin(base, today);
  const nav = navField(h);
  const rng = makeRng(seed);
  // SKILL scales every miss: 1 is the novice, lower is a steadier player (the member mode)
  const SKILL = SKILL_GET();
  const gauss = () => SKILL * Math.sqrt(-2 * Math.log(rng.next() || 1e-9)) * Math.cos(2 * Math.PI * rng.next());
  let pos = h.tee;
  let s = 0;
  const log: string[] = [];
  while (s < h.par + 3) {
    s++;
    const clock = rng.next() * 30;
    const b = safeShot(h, pos, nav, clock);
    const sw = swing(b.shot.club, b.shot.power, gauss, h.tour ? 'vertical' : 'classic', true, h.meterPace ?? 1);
    // a pure driver goes to its marker, or is nuked out of the red, as the game plays it
    const pured = h.flight === 'real' && b.shot.club === 'driver' ? drive(sw.power, sw.error) : null;
    // thick rough scatters a shot (only drawn where it applies, so other
    // courses' runs are unchanged)
    const shot = {
      ...b.shot,
      angle: b.shot.angle + (gauss() * 3.5 * Math.PI) / 180,
      ...sw,
      ...(pured ? { power: pured.power, ...(pured.nuked ? { boost: (b.shot.boost ?? 1) * NUKE } : {}) } : {}),
      error: sw.error + (h.turf ? lieScatter(h, pos, b.shot.club, rng.next(), sw.error) : 0),
      wind: today.accel,
      // real flight: now and then the rough gives a flier
      ...(h.flight === 'real' ? { flier: isFlier(surfaceAt(h, pos), b.shot.club, sw.power, rng.next()) } : {}),
    };
    const r = simulate(h, pos, shot, false);
    log.push(`${shot.club[0]}${r.holed ? '!' : r.penalty ? 'x' : ''}`);
    if (tally && shot.club === 'putter') tally.putts++;
    if (r.holed) break;
    // water or out of bounds costs a stroke; on tour courses you drop where it went in, as in the game
    if (r.penalty) {
      s++;
      // the path is needed to know where it went in (an island hole's drop spots; other courses' runs are unchanged)
      const path = h.drops ? simulate(h, pos, shot).frames : r.frames;
      pos = (h.tour && dropPoint(h, path, pos)) || pos;
    } else pos = r.end;
  }
  if (process.env.TRACE) console.log(`  ${h.id} ${seed}: ${log.join(' ')}`);
  return Math.min(s, h.par + 3);
}

// The club player (Dec 25, 2026): how the members really play. The robot above aims badly, so it rates a course a stroke
// and a half a hole harder than the club finds it (Emerald Coast: robot +1.3, 64 real cards -0.30). This one aims where the
// dotted line says, weighs up what each shot leaves, and strikes it as the cards say members do (that week's shots: a
// quarter of drives pure, half the irons, nearly every wedge). Emerald Coast comes out at about -0.5 a hole, half of them birdies, against -0.30 and 42% on the
// real cards: a little generous, most of all on par 3s, so read it against that. It doesn't see a green's slope.
const CLUB_STRIKE: Partial<Record<ClubId, [number, number]>> = { driver: [0.26, 0.13], wood: [0.44, 0.08], longiron: [0.42, 0.08], shortiron: [0.53, 0.08], iron: [0.5, 0.08], wedge: [0.94, 0.08], chip: [0.98, 0.05] };
// putts from this far, as the club really putts (306 putts in the week of Dec 27: 100% inside 5 ft, 90% from 5 to 10, 45%
// from 10 to 20, 12% from further). They chip in a third of the time, so grass round a green costs them little; sand does.
const PUTT_AT = [[0, 1], [4, 1.01], [7, 1.1], [13, 1.54], [25, 1.9], [45, 2.05]];
const CLUB_PUTTS = (d: number) => {
  const i = PUTT_AT.findIndex(([x]) => x >= d);
  if (i <= 0) return i ? 2.05 : 1;
  const [[x0, y0], [x1, y1]] = [PUTT_AT[i - 1], PUTT_AT[i]];
  return y0 + ((y1 - y0) * (d - x0)) / (x1 - x0);
};
type Hit = { club: ClubId; from: number; lie: string; pen: boolean };
function clubPlay(base: Hole, seed: string, card?: Hit[]) {
  const today = conditionsFor(base, `club:${seed}`);
  const h = withPin(base, today);
  const rng = makeRng(`club:${seed}`);
  const gauss = () => Math.sqrt(-2 * Math.log(rng.next() || 1e-9)) * Math.cos(2 * Math.PI * rng.next());
  const far = (p: V2) => Math.hypot(p.x - h.cup.x, p.y - h.cup.y);
  // strokes left from a spot, roughly
  const left = (p: V2) => {
    const s = surfaceAt(h, p);
    const d = far(p);
    if (s === 'green' || s === 'fringe') return CLUB_PUTTS(d);
    return (d < 230 ? 2.2 + (d / 230) * 0.4 : 2.6 + (d - 230) / 330) + (s === 'sand' ? 0.3 : s === 'rough' ? 0.12 : 0);
  };
  const hit = (pos: V2, shot: Shot) => {
    const r = simulate(h, pos, shot, false);
    if (r.holed) return { cost: 0, end: r.end, holed: true, pen: false };
    if (!r.penalty) return { cost: left(r.end), end: r.end, holed: false, pen: false };
    const end = (h.tour && dropPoint(h, h.drops ? simulate(h, pos, shot).frames : r.frames, pos)) || pos;
    return { cost: 1 + left(end), end, holed: false, pen: true };
  };
  const strike = (shot: Shot, pos: V2, roll: () => number, g: () => number): Shot => {
    const [pure, sd] = CLUB_STRIKE[shot.club] ?? [0.5, 0.08];
    let error = roll() < pure ? 0 : g() * sd;
    let power = Math.min(1.1, shot.power * (1 + g() * 0.04));
    let boost = shot.boost ?? 1;
    if (h.flight === 'real' && shot.club === 'driver') {
      const d = drive(shot.power >= 0.95 ? Math.min(1.1, 1.02 + g() * 0.03) : power, error);
      power = d.power;
      if (d.nuked) boost *= NUKE;
    }
    if (h.turf) error += lieScatter(h, pos, shot.club, roll(), error);
    return { ...shot, error, power, boost, angle: shot.angle + (g() * 1.4 * Math.PI) / 180 };
  };
  let pos = h.tee;
  let s = 0;
  const log: string[] = [];
  while (s < base.par + 5) {
    const clock = rng.next() * 30;
    const d = far(pos);
    const to = Math.atan2(h.cup.x - pos.x, h.cup.y - pos.y);
    const wind = today.accel;
    type C = { shot: Shot; cost: number };
    const first: C[] = [];
    for (const club of clubsFor(h, pos)) {
      if (club === 'putter' || (club === 'chip' && d > 90)) continue;
      for (let a = -36; a <= 36; a += 6)
        for (const power of [0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 1]) {
          const shot: Shot = { club, angle: to + (a * Math.PI) / 180, power, error: 0, clock, spin: club === 'driver' || club === 'chip' ? 0 : 1, wind };
          first.push({ shot, cost: hit(pos, shot).cost });
        }
    }
    first.sort((x, y) => x.cost - y.cost);
    const picks: C[] = first.slice(0, 6);
    for (const c of first.slice(0, 6))
      for (const da of [-3, -1.5, 0, 1.5, 3])
        for (const dp of [-0.08, -0.04, 0, 0.04, 0.08]) {
          const shot = { ...c.shot, angle: c.shot.angle + (da * Math.PI) / 180, power: Math.min(1, c.shot.power + dp) };
          picks.push({ shot, cost: hit(pos, shot).cost });
        }
    picks.sort((x, y) => x.cost - y.cost);
    // the sensible one: the best few, each struck a dozen ways
    let best = picks[0];
    let bestCost = Infinity;
    const seen: C[] = [];
    for (const c of picks) {
      if (seen.length >= 8) break;
      if (!seen.some((o) => o.shot.club === c.shot.club && Math.abs(o.shot.angle - c.shot.angle) < 0.03 && Math.abs(o.shot.power - c.shot.power) < 0.05)) seen.push(c);
    }
    for (const c of seen) {
      const r2 = makeRng(`${seed}:${s}:try`);
      const g2 = () => Math.sqrt(-2 * Math.log(r2.next() || 1e-9)) * Math.cos(2 * Math.PI * r2.next());
      let sum = 0;
      for (let k = 0; k < 12; k++) sum += hit(pos, strike(c.shot, pos, () => r2.next(), g2)).cost;
      if (sum < bestCost) {
        bestCost = sum;
        best = c;
      }
    }
    const r = hit(pos, strike(best.shot, pos, () => rng.next(), gauss));
    s += r.pen ? 2 : 1;
    card?.push({ club: best.shot.club, from: d, lie: surfaceAt(h, pos), pen: r.pen });
    log.push(`${best.shot.club}${r.pen ? 'x' : ''}(${d.toFixed(0)})>${r.end.x.toFixed(0)},${r.end.y.toFixed(0)}${surfaceAt(h, r.end)[0]}`);
    if (r.holed) break;
    pos = r.end;
    const on = surfaceAt(h, pos);
    if (on === 'green' || on === 'fringe') {
      const p = CLUB_PUTTS(far(pos));
      s += p; // (the average, not a roll of the dice: fewer seeds tell you more)
      log.push(`on ${far(pos).toFixed(0)}`);
      break;
    }
  }
  if (process.env.TRACE) console.log(`  ${h.id} ${seed} ${s}: ${log.join(' ')}`);
  return s;
}

// COURSE=midway checks the bar's Midway holes (they're not on the calendar)
const course =
  process.env.COURSE === 'midway'
    ? ({ id: 'midway', name: 'The Midway', opens: '2099-01', tagline: '', holes: MIDWAY, par: MIDWAY_PAR } as unknown as NonNullable<ReturnType<typeof courseById>>)
    : process.env.COURSE === 'northpole'
    ? ({ id: 'northpole', name: 'The North Pole', opens: '2099-01', tagline: '', holes: NORTH_POLE, par: NORTH_POLE_PAR } as unknown as NonNullable<ReturnType<typeof courseById>>)
    : process.env.COURSE ? courseById(process.env.COURSE)! : courseFor('2026-10');
const mode = process.argv[2] ?? 'all';

// quick: every hole at once, each in its own process, in quick mode; prints each hole's report as it lands
if (mode === 'quick') {
  const { spawn } = await import('node:child_process');
  const ids = course.holes.map((h) => h.id).filter((id) => !process.argv[3] || id === process.argv[3]);
  // quick: on the baked ground. The greens check always reads the exact ground, where a seam would hide.
  const run = (args: string[], quick = true) =>
    new Promise<string>((done) => {
      const kid = spawn(process.execPath, [process.argv[1], ...args], { env: quick ? { ...process.env, QUICK: '1' } : { ...process.env, QUICK: '' } });
      let text = '';
      kid.stdout.on('data', (d) => (text += d));
      kid.stderr.on('data', (d) => (text += d));
      kid.on('close', (code) => {
        if (code) process.exitCode = 1;
        done(text);
      });
    });
  const started = Date.now();
  const jobs = [run(['basic', '-']), ...ids.flatMap((id) => [run(['solve', id]), run(['novice', id]), run(['greens', id], false)])];
  for (const job of jobs) process.stdout.write((await job).split('\n').filter((l) => !l.startsWith('  ')).join('\n'));
  console.log(`\nquick check done in ${Math.round((Date.now() - started) / 1000)}s`);
  process.exit();
}
// Calibrate the steady bot to real members: npm run check-holes -- calibrate shots.json, where the file is the output of
// `select shot_export()` in Supabase (every posted shot of the last four weeks). Compares members' swing error with the
// bot's, club by club, and prints the SKILL that plays most like them (use it for the member mode's even-par target).
if (mode === 'calibrate') {
  const { readFileSync } = await import('node:fs');
  const file = process.argv[3];
  if (!file) {
    console.log('Usage: npm run check-holes -- calibrate shots.json (the output of select shot_export() in Supabase)');
    process.exit(1);
  }
  const rows = JSON.parse(readFileSync(file, 'utf8')) as { course: string; shot: { c: ClubId; p: number; e: number } }[];
  const full = rows.filter((r) => r.shot && r.shot.c !== 'putter' && Number.isFinite(r.shot.e) && Number.isFinite(r.shot.p));
  if (!full.length) {
    console.log('No full swings in that file yet.');
    process.exit(0);
  }
  const rms = (xs: number[]) => Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / Math.max(1, xs.length));
  // the bot's error for the same club and power, on that course's meter, at a given SKILL
  const botRms = (skill: number, list: typeof full) => {
    const rng = makeRng(`calibrate:${skill}`);
    const gauss = () => skill * Math.sqrt(-2 * Math.log(rng.next() || 1e-9)) * Math.cos(2 * Math.PI * rng.next());
    const errs: number[] = [];
    for (const r of list) {
      const tour = !!courseById(r.course)?.holes[0]?.tour;
      for (let k = 0; k < 4; k++) errs.push(swing(r.shot.c, r.shot.p, gauss, tour ? 'vertical' : 'classic').error);
    }
    return rms(errs);
  };
  const members = rms(full.map((r) => r.shot.e));
  let best = { skill: 1, gap: Infinity };
  for (let k = 0.05; k <= 1.5; k += 0.05) {
    const gap = Math.abs(botRms(k, full) - members);
    if (gap < best.gap) best = { skill: Math.round(k * 100) / 100, gap };
  }
  console.log(`${full.length} full swings from ${new Set(rows.map((r) => r.course)).size} course(s). Members' error ${members.toFixed(3)} (rms), pure strikes ${Math.round((full.filter((r) => r.shot.e === 0).length / full.length) * 100)}%.`);
  for (const c of [...new Set(full.map((r) => r.shot.c))]) {
    const list = full.filter((r) => r.shot.c === c);
    console.log(`  ${c.padEnd(7)} n ${String(list.length).padStart(4)}  members ${rms(list.map((r) => r.shot.e)).toFixed(3)}  bot at SKILL ${best.skill} ${botRms(best.skill, list).toFixed(3)}`);
  }
  console.log(`SKILL=${best.skill} plays most like the members. Try: COURSE=<id> SKILL=${best.skill} SEEDS=12 npm run check-holes -- member <hole>`);
  process.exit(0);
}
const only = process.argv[3];
// daily: the Daily Shot's three holes a day, for DAYS days from FROM (default: the longer holes from Nov 22)
const DAILY_DAYS = Number(process.env.DAYS ?? 30);
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const DAILY_FROM = process.env.FROM ?? STEPS_FROM;
const dailyDays = Array.from({ length: DAILY_DAYS }, (_, i) => addDays(DAILY_FROM, i));
const holes = mode === 'daily' ? dailyDays.flatMap((d) => dailyHoles(d).holes.map((x) => x.hole)) : course.holes.filter((h) => !only || h.id === only);
// quick mode plays on a baked copy of the ground: near enough for the sims, and far quicker
if (QUICK) holes.forEach((h) => bake(h));

if (mode === 'all' || mode === 'basic') {
  const first = course.holes[0];
  const s: Shot = { angle: 0.1, power: 0.7, club: 'iron', error: 0.3, clock: 2 };
  const a = simulate(first, first.tee, s);
  const b = simulate(first, first.tee, s);
  ok(a.end.x === b.end.x && a.end.y === b.end.y && a.frames.length === b.frames.length, 'deterministic');
  // plain ground: no hazards, the plain turf, and bounds wide enough that nothing goes out (a course's first hole can
  // have out of bounds hard by the fairway)
  const flat: Hole = { ...first, tour: false, turf: undefined, cupScale: undefined, cupEase: undefined, wet: false, terrain: [], water: [], movers: [], pushes: [], walls: [], roofs: [], ceilings: [], portals: [], posts: [], regions: [], base: 'fairway', cup: { x: 0, y: 2000 }, border: [{ x: -3000, y: -3000 }, { x: 3000, y: -3000 }, { x: 3000, y: 3000 }, { x: -3000, y: 3000 }] };
  for (const club of ['driver', 'iron', 'wedge'] as ClubId[]) {
    const r = simulate(flat, { x: 0, y: 0 }, { angle: 0, power: 1, club, error: 0, clock: 0 });
    const land = r.frames.find((f, i) => i > 2 && f.z <= 0.01)!;
    const hi = CLUBS[club].carry[1];
    // (with real flight a full wedge can stop, or zip back a little)
    ok(Math.abs(land.y - hi) < hi * 0.12 && r.end.y > land.y - (flat.flight === 'real' && club === 'wedge' ? 12 : 0), `${club} carries ${land.y.toFixed(0)} ft (spec ${hi}) and rolls to ${r.end.y.toFixed(0)}`);
  }
  const slice = simulate(flat, { x: 0, y: 0 }, { angle: 0, power: 1, club: 'driver', error: 1, clock: 0 }, false);
  const hook = simulate(flat, { x: 0, y: 0 }, { angle: 0, power: 1, club: 'driver', error: -1, clock: 0 }, false);
  ok(slice.end.x > 20 && hook.end.x < -20, `a slice goes right (${slice.end.x.toFixed(0)}), a hook left (${hook.end.x.toFixed(0)})`);
  // real ball flight (src/golf3d/flight.ts), on a flat green as firm as the week's courses are
  {
    const W = 5.88; // a 14 mph wind, as conditions.ts gives it
    const lab: Hole = { ...flat, tour: true, flight: 'real', greenFirm: 0.42, base: 'green' };
    const hit = (club: ClubId, power: number, o: Partial<Shot> = {}, h = lab) => {
      const r = simulate(h, { x: 0, y: 0 }, { angle: 0, power, club, error: 0, clock: 0, ...o }, false);
      return { land: r.data!.land, run: r.end.y - r.data!.land.y, peak: r.data!.peak, x: r.end.x };
    };
    const full: ClubId[] = ['driver', 'wood', 'longiron', 'shortiron', 'wedge'];
    const off = full.flatMap((c) => [0.4, 0.7, 1].map((p) => Math.abs(hit(c, p).land.y / carryOf(c, p) - 1)));
    ok(Math.max(...off) < 0.02, `real flight: every club carries the yardage on its button (within ${(Math.max(...off) * 100).toFixed(1)}%)`);
    const drift = full.map((c) => hit(c, 1, { wind: { x: W, y: 0 } }).land.x * SCALE_FT);
    ok(drift.every((d, i) => i === 0 || d < drift[i - 1] + 1) && drift[4] < drift[2] * 0.65, `real flight: the shorter the club, the less a crosswind moves it (${drift.map((d) => d.toFixed(0)).join(', ')} ft in 14 mph)`);
    const runs = ['wood', 'longiron', 'shortiron', 'wedge'].map((c) => [-1, 0, 1].map((s) => hit(c as ClubId, 0.9, { spin: s }).run * SCALE_FT));
    ok(runs.every(([t, n, b]) => t > n + 10 && n > b + 5), `real flight: topspin runs, backspin holds, every club (${runs.map((r) => r.map((x) => x.toFixed(0)).join('/')).join(', ')} ft)`);
    // the flagstick (Dec 26): square into it, high or on the ground, comes off it; older weeks' flight goes by it as it did
    const past = { ...lab, cup: { x: 900, y: 900 } };
    const shot: Shot = { angle: 0, power: 0.9, club: 'chip', error: 0, clock: 0 };
    const path = simulate(past, { x: 0, y: 0 }, shot).frames;
    const mid = path[Math.floor(path.findIndex((f, i) => i > 9 && f.z < 0.1) * 0.8)];
    const free = simulate(past, { x: 0, y: 0 }, shot, false).end.y;
    const struck = (h: Hole) => simulate(h, { x: 0, y: 0 }, shot, false);
    const stick = struck({ ...lab, cup: { x: 0, y: mid.y } });
    const old = struck({ ...lab, flight: undefined, cup: { x: 0, y: mid.y } });
    ok(stick.sounds.some((x) => x.s === 'pin') && stick.end.y < free - 3 && !old.sounds.some((x) => x.s === 'pin'), `real flight: a ball that hits the flagstick comes off it (${stick.end.y.toFixed(0)} ft, ${free.toFixed(0)} without)`);
    ok(runs[2][2] < 0 && runs[3][2] < 0, 'real flight: a full short iron or wedge with backspin zips back, even on a firm green');
    const punch = hit('longiron', 0.9, { type: 'punch', wind: { x: 0, y: -W } });
    const calm = hit('longiron', 0.9, { type: 'punch' });
    const stock = hit('longiron', 0.9);
    const into = hit('longiron', 0.9, { wind: { x: 0, y: -W } });
    ok(punch.peak < into.peak * 0.6 && calm.land.y - punch.land.y < (stock.land.y - into.land.y) * 0.5, 'real flight: a punch stays low and loses less than half as much into the wind');
    ok(hit('wedge', 1, { type: 'flop' }).run <= 4 && hit('wedge', 1, { type: 'flop' }).peak > hit('wedge', 1).peak, 'real flight: a flop goes higher and stops');
    const rough = hit('shortiron', 0.9, {}, { ...lab, regions: [{ poly: rect(-2, -2, 2, 2), surface: 'rough' }] });
    ok(rough.run > hit('shortiron', 0.9).run + 5, 'real flight: out of the rough it runs more, with less spin');
    // chips check up, backspin holds them, and one at a putt's pace drops (Dec 23)
    const chip = [0, 1].map((spin) => hit('chip', 0.35, { spin }).run * SCALE_FT);
    ok(chip[0] > 4 && chip[0] < 20 && chip[1] < 10 && chip[1] < chip[0], `real flight: a 30 ft chip runs a little, less with backspin (${chip.map((x) => x.toFixed(0)).join(', ')} ft)`);
    const wedges = [18, 27, 41, 68].map((d) => hit('wedge', (d - CLUBS.wedge.carry[0]) / (CLUBS.wedge.carry[1] - CLUBS.wedge.carry[0]), { spin: 1 }).run * SCALE_FT);
    ok(wedges.every((x) => x < 4), `real flight: a short wedge with full backspin stops where it lands (${wedges.map((x) => x.toFixed(0)).join(', ')} ft)`);
    // the nuke: only out of the red, only pure, and always the same distance
    const pure = [0.98, 1, 1.03].map((p) => drive(p, 0));
    const red = [1.04, 1.07, 1.1].map((p) => drive(p, 0));
    ok(pure.every((x) => !x.nuked && x.power <= 1) && red.every((x) => x.nuked && x.power === 1) && !drive(1.08, 0.1).nuked, 'real flight: a pure driver goes to its marker, and only a pure one swung into the red is nuked');
    const say = (c: ClubId, p: number, e = 0, t: 'stock' | 'punch' | 'flop' = 'stock') => strikeWord(c, t, p, e).word;
    ok([say('driver', 1), say('wood', 0.9), say('longiron', 1), say('driver', 0.6), say('wedge', 0.5), say('chip', 0.3), say('longiron', 1, 0, 'punch'), say('wedge', 1, 0, 'flop'), say('driver', 1, 0.1), say('driver', 1, 0.3), say('driver', 1, -0.3), say('driver', 1, 0.8), say('driver', 1, -0.8), say('driver', 1.06, 0.8)].join() === 'Striped it,Striped it,Flushed,Pure,Dialed,Soft hands,Stinger,Filthy,Solid,Push,Pull,Slice,Hook,Got greedy', 'every strike has its own word');
    // the lie of the land: a sidehill lie sends the ball downhill, uphill is shorter and higher, and a tee is level
    const bank = (gx: number, gy: number): Hole => ({ ...lab, tee: { x: 0, y: -500 }, base: 'fairway', terrain: [{ kind: 'tilt', gx, gy }] });
    const land = (gx: number, gy: number) => planFlight(bank(gx, gy), { x: 0, y: 0 }, { angle: 0, power: 0.9, club: 'shortiron', error: 0, clock: 0 }).at(-1)!;
    ok(land(0.1, 0).x < -2 && land(-0.1, 0).x > 2 && slopeLie({ ...bank(0.1, 0), tee: { x: 0, y: 0 } }, { x: 0, y: 0 }, 0, 'driver') === null, `real flight: a sidehill lie sends it downhill (${(land(0.1, 0).x * SCALE_FT).toFixed(0)}, ${(land(-0.1, 0).x * SCALE_FT).toFixed(0)} ft), a tee doesn't`);
    ok(land(0, 0.1).y < land(0, 0).y - 2 && land(0, -0.1).y > land(0, 0).y + 2, 'real flight: uphill flies shorter, downhill longer');
    const week = courseFor('2026-12-27').holes.every((h) => h.flight === 'real');
    ok(week && courseFor('2026-12-20').holes.every((h) => h.flight === 'real' && h.plainLook) && classics('2027-01-10').filter((c) => c.opens < FLIGHT_FROM && c.id !== 'emeraldcoast').every((c) => c.holes.every((h) => h.flight === 'classic')), 'real flight starts the week of Dec 27, and on the Emerald Coast (Dec 24, its look as it was); the other classics keep the old flight');
    ok(dailyHoles('2026-12-26').holes.every((x) => x.hole.flight === 'classic') && dailyHoles(FLIGHT_FROM).holes.every((x) => x.hole.flight === 'real' && !x.hole.greenSpin), "the Daily Shot takes on the course's rules the same day");
  }
  // the tougher greens (Dec 26): a smaller cup and quicker greens from the week of Dec 27, and not a week before
  {
    const cup = (h: Hole) => cupR(h) / cupR({ ...h, cupScale: 1 });
    ok(courseFor(FLIGHT_FROM).holes.every((h) => cup(h) < 0.8) && dailyHoles(FLIGHT_FROM).holes.every((x) => cup(x.hole) < 0.8) && courseFor('2026-12-20').holes.every((h) => cup(h) === 1), 'the smaller cup starts the week of Dec 27, on the course and the Daily Shot alike');
  }
  const cupHole: Hole = { ...flat, cup: { x: CUP_R * 0.8, y: 30 } };
  const fast = simulate(cupHole, { x: 0, y: 0 }, { angle: 0, power: 1, club: 'putter', error: 0, clock: 0 }, false);
  ok(fast.holed, 'a full-speed putt that crosses the cup drops');
  const miss = simulate({ ...cupHole, cup: { x: CUP_R + 0.2, y: 30 } }, { x: 0, y: 0 }, { angle: 0, power: 1, club: 'putter', error: 0, clock: 0 }, false);
  ok(!miss.holed, 'a putt that misses the cup by a hair stays out');
  const slope: Hole = { ...flat, base: 'green', terrain: [{ kind: 'tilt', gx: 0, gy: 0.3 }] };
  const down = simulate(slope, { x: 0, y: 100 }, { angle: 0, power: 0.01, club: 'putter', error: 0, clock: 0 }, false);
  ok(down.end.y < 60, `a ball on a slope rolls back downhill (${down.end.y.toFixed(1)})`);
  // tour greens: a putt has to be dying to drop
  const tour: Hole = { ...flat, base: 'green', tour: true, cup: { x: 0, y: 20 } };
  const putt = (speed: number, x = 0) => simulate(tour, { x, y: 0 }, { angle: 0, power: (speed - 1.5) / 32.5, club: 'putter', error: 0, clock: 0 }, false);
  const dying = putt(Math.sqrt(2 * 3 * 21));
  ok(dying.holed, `tour green: a putt dying at the hole drops (ends ${dying.end.x.toFixed(1)},${dying.end.y.toFixed(1)})`);
  const firm = putt(Math.sqrt(2 * 3 * 20) * 1.5);
  ok(!firm.holed, `tour green: a putt 1.5x too firm hops the hole (ends ${firm.end.y.toFixed(1)})`);
  const edge = putt(Math.sqrt(2 * 3 * 28), cupR(tour) * 0.8);
  ok(!edge.holed && Math.abs(edge.end.x - cupR(tour) * 0.8) > 0.5, `tour green: a firm putt on the edge lips out (ends ${edge.end.x.toFixed(1)},${edge.end.y.toFixed(1)})`);
  const flatFirm = simulate({ ...tour, tour: false }, { x: 0, y: 0 }, { angle: 0, power: (Math.sqrt(2 * 4.2 * 20) * 1.5 - 1.5) / 32.5, club: 'putter', error: 0, clock: 0 }, false);
  ok(flatFirm.holed, `classic greens are unchanged: the firm putt still drops (cap ${DROP_SPEED} ft/s only on tour)`);
  // the vertical meter: a touch kinder than the classic one off the tee, as strict with the iron, much kinder with the wedge
  for (const club of ['driver', 'iron', 'wedge'] as ClubId[]) {
    const ms = (style: MeterStyle) => (goldHalf(club, 1, 1, style) / returnSpeed(club, 1, 1, style)) * 1000;
    const want = club === 'wedge' ? ms('vertical') >= ms('classic') * 1.9 : club === 'driver' ? Math.abs(ms('vertical') / ms('classic') - 1.25) < 0.02 : Math.abs(ms('vertical') - ms('classic')) < 1;
    ok(want, `vertical meter: ${club} gold window ±${ms('vertical').toFixed(0)} ms (classic ±${ms('classic').toFixed(0)})`);
  }
  // the calendar: October closes early at midnight Eastern going into Friday 30 October and the Caldera challenge runs
  // to Saturday 7 November; then Sunday-to-Saturday weeks
  ok(periodClosesAt('2026-10').toISOString() === '2026-10-30T04:00:00.000Z' && periodClosesAt('2026-10-30').toISOString() === '2026-11-08T05:00:00.000Z', 'periods close at midnight Eastern, either side of the clocks changing');
  ok(periodOf('2026-10-29') === '2026-10' && periodOf('2026-10-30') === '2026-10-30' && periodOf('2026-11-07') === '2026-10-30' && periodOf('2026-11-08') === '2026-11-08' && periodOf('2026-11-14') === '2026-11-08' && periodOf('2026-11-15') === '2026-11-15', 'weeks start on Sunday from November 8');
  ok(periodClosesAt('2026-11-08').toISOString() === '2026-11-15T05:00:00.000Z', 'a week closes at midnight Eastern going into Sunday');
  // a course opens on the first day of a period (never Dec 6, the middle of the Powder Bowl's two weeks)
  ok(tourCourses().every((c) => c.opens.length !== 10 || periodOf(c.opens) === c.opens), 'every course opens at the start of a period');
  ok(periodOf('2026-11-29') === '2026-11-29' && periodOf('2026-12-06') === '2026-11-29' && periodOf('2026-12-12') === '2026-11-29' && periodOf('2026-12-13') === '2026-12-13' && periodClosesAt('2026-11-29').toISOString() === '2026-12-13T05:00:00.000Z', "the Powder Bowl's two weeks are one period, Nov 29 to Dec 12, then weekly again");
  ok(courseFor('2026-10').id === 'highlands' && courseFor('2026-10-30').id === 'caldera' && courseFor('2026-10-30').holes.length === 6 && courseFor('2026-11-08').id === 'westernreserve' && courseFor('2026-11-15').id === 'windycity' && courseFor('2026-11-29').id === 'powderbowl' && courseFor('2026-12-13').id === 'powderbowl' && courseFor('2026-12-20').id === 'emeraldcoast' && courseFor('2026-12-27').id === 'southernlakes' && courseFor('2027-01-03').id === 'krugersafari' && !!courseById('capepeninsula')?.draft && !!courseById('izusprings')?.draft, 'October is the Highlands, the Caldera challenge is all six holes, the Western Reserve from Nov 8, then the Windy City from Nov 15, the Powder Bowl from Nov 29 (two weeks, then carrying on: the Red Rock Canyons is a draft, played Dec 13 by Robbie\'s pick), the Emerald Coast from Dec 20, the Southern Lakes from Dec 27 and the Kruger Safari from Jan 3 (the Cape Peninsula and the Izu Springs are drafts)');
  // every weekly course from Nov 22 has its own look on home (CourseLook), and no two weeks in a row look alike
  {
    const weekly = tourCourses().filter((c) => !c.lab && c.opens >= '2026-11-22');
    const bare = weekly.filter((c) => !c.look);
    ok(!bare.length, `every course from Nov 22 has its own look${bare.length ? `: ${bare.map((c) => c.id).join(', ')} has none (add a look in courses.ts)` : ''}`);
    const same = weekly.slice(1).filter((c, i) => {
      const a = weekly[i].look;
      const b = c.look;
      return a && b && (a.colors.join() === b.colors.join() || a.icon === b.icon || (a.accent === b.accent && a.pattern === b.pattern));
    });
    ok(!same.length, `each week looks different from the week before${same.length ? `: ${same.map((c) => c.id).join(', ')} too like the week before` : ''}`);
  }
  // course_pars in supabase/schema.sql must hold every course's holes as they are now: submit_round refuses a card whose
  // pars differ (from Nov 15), so a change to a course's holes without it would refuse every card on that course
  {
    const sql = readFileSync('supabase/schema.sql', 'utf8');
    const listed = [...sql.matchAll(/\('([a-z0-9-]+)', '\{([0-9,]+)\}'\)/g)].map((m) => [m[1], m[2]] as const);
    const off = listed.filter(([id, pars]) => courseById(id) && courseById(id)!.holes.map((h) => h.par).join(',') !== pars);
    ok(listed.length > 0 && off.length === 0, `course_pars matches every course's holes${off.length ? `: ${off.map(([id]) => id).join(', ')} differ` : ''}`);
  }
  // the Lava Field: a good drive carries the second flow onto the big island
  const lava = course.holes.find((h) => h.id === 'lavafield');
  if (lava)
    for (const power of [0.85, 0.9, 0.95, 1])
      for (const side of [-1, 1]) {
        // aimed at one half of the big island or the other
        const r = simulate(lava, lava.tee, { angle: side * 0.09, power, club: 'driver', error: 0, clock: 0 }, false);
        ok(!r.penalty && r.end.y > 280, `${lava.name}: a ${Math.round(power * 100)}% driver ${side < 0 ? 'left' : 'right'} of the creek clears the flow (${r.end.x.toFixed(0)},${r.end.y.toFixed(0)})`);
      }
  // the Caldera's island: only a drive with backspin holds it
  const cal = course.holes.find((h) => h.id === 'caldera');
  if (cal) {
    const holds = (spin: number) => {
      let n = 0;
      for (let a = 48; a <= 54; a += 1)
        for (let p = 0.8; p <= 0.93; p += 0.02) {
          const r = simulate(cal, cal.tee, { angle: (a * Math.PI) / 180, power: p, club: 'driver', error: 0, clock: 0, spin }, false);
          if (!r.penalty && r.zones.includes(cal.secret.zone)) n++;
        }
      return n;
    };
    const stock = holds(0);
    const spun = holds(1);
    ok(stock <= 2 && spun >= stock * 5 && spun >= 3, `${cal.name}: a stock drive almost never holds the island (${stock}), a backspin drive can (${spun})`);
    // the safe way can't get home in two: the best drive from the corner is still well short
    let shortest = Infinity;
    for (let a = 80; a <= 96; a += 2) {
      const r = simulate(cal, { x: 0, y: 384 }, { angle: (a * Math.PI) / 180, power: 1, club: 'driver', error: 0, clock: 0 }, false);
      if (!r.penalty) shortest = Math.min(shortest, Math.hypot(r.end.x - cal.cup.x, r.end.y - cal.cup.y));
    }
    ok(shortest > 40, `${cal.name}: from the corner a full driver is still ${shortest.toFixed(0)} ft short: three shots the safe way`);
    // and the island is worth it: from there a driver finds the green
    let best = Infinity;
    for (let a = 46; a <= 56; a += 1)
      for (let p = 0.7; p <= 1; p += 0.02) {
        const r = simulate(cal, { x: 236, y: 190 }, { angle: (a * Math.PI) / 180, power: p, club: 'driver', error: 0, clock: 0 }, false);
        if (!r.penalty && surfaceAt(cal, r.end) === 'green') best = Math.min(best, Math.hypot(r.end.x - cal.cup.x, r.end.y - cal.cup.y));
      }
    ok(best < 30, `${cal.name}: from the island a driver can find the green (${best.toFixed(0)} ft)`);
  }
  // the Homecoming: a big drive carries the barranca, an ordinary one can't
  const home = course.holes.find((h) => h.id === 'lavatube');
  if (home) {
    const drive = (p: number) => simulate(home, home.tee, { angle: 0, power: p, club: 'driver', error: 0, clock: 0 }, false);
    const big = drive(1);
    const mid = drive(0.7);
    ok(!big.penalty && big.end.y > 344 && mid.end.y < 318, `${home.name}: a full drive carries the barranca (${big.end.y.toFixed(0)} ft), a 70% one stays short (${mid.end.y.toFixed(0)} ft${mid.penalty ? ', in the lava' : ''})`);
  }
  for (const h of course.holes) {
    ok(!isWater(h, h.tee), `${h.name}: the tee is dry`);
    for (const pin of h.pins ?? [h.cup]) ok(!isWater(h, pin) && surfaceAt(h, pin) === 'green', `${h.name}: pin ${pin.x},${pin.y} is on dry green`);
  }
  // no cupcake greens (Nov 24, Robbie: raised greens with ledges all round were too hard): from the Powder Bowl on, the
  // ground beyond a green's edge may not fall away more than 2.5 ft in 20 ft on more than two of eight sides, unless the
  // hole is an island by design (islandGreen)
  if ((course.opens ?? '') >= '2026-11-29')
    for (const h of course.holes) {
      if (h.islandGreen && !h.cupcake) continue;
      let low = 0;
      const drops: string[] = [];
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        let d = 2;
        while (d < 80 && surfaceAt(h, { x: h.cup.x + Math.sin(a) * d, y: h.cup.y + Math.cos(a) * d }) === 'green') d++;
        // the fall from the green's edge over the next 20 ft (a hillside's own slope is a foot or two; a ledge is more)
        const edge = heightAt(h, h.cup.x + Math.sin(a) * d, h.cup.y + Math.cos(a) * d);
        let min = Infinity;
        for (let e = 2; e <= 20; e += 2) {
          const p = { x: h.cup.x + Math.sin(a) * (d + e), y: h.cup.y + Math.cos(a) * (d + e) };
          if (surfaceAt(h, p) === 'sand' || isWater(h, p)) break;
          min = Math.min(min, heightAt(h, p.x, p.y) - edge);
        }
        if (min < -2.5) low++;
        drops.push(min === Infinity ? '-' : min.toFixed(1));
      }
      // (unless he asked for one: the Kruger Safari's all are, Dec 31, and then it has to fall away or stop at sand or water)
      if (h.cupcake) ok(low + drops.filter((d) => d === '-').length >= 5, `${h.name}: a cupcake green, falling away all round (${drops.join(' ')})`);
      else ok(low <= 2, `${h.name}: the green sits level with its surroundings, no cupcake (${drops.join(' ')})`);
    }
  // a working chairlift (lift.ts): a putt rolled across the station when a chair comes through rides to the green;
  // the same putt a moment off doesn't
  for (const h of course.holes) {
    const l = h.lift;
    if (!l) continue;
    let rode = false;
    let missed = false;
    let where = '';
    for (const off of [30, 40, 24])
      for (let a = 0; a < 360 && !(rode && missed); a += 15) {
        const from = { x: l.load.x + Math.sin((a * Math.PI) / 180) * off, y: l.load.y + Math.cos((a * Math.PI) / 180) * off };
        if (!inPoly(from, h.border) || surfaceAt(h, from) !== 'fairway') continue;
        const angle = Math.atan2(l.load.x - from.x, l.load.y - from.y);
        for (let power = 0.4; power <= 1 && !(rode && missed); power += 0.05) {
          const res = Array.from({ length: Math.round(l.gap * 4) }, (_, i) => simulate(h, from, { angle, power, club: 'putter', error: 0, clock: i / 4 }, false));
          const rides = res.filter((r) => r.zones.includes('lift'));
          if (!rides.length) continue;
          rode ||= rides.every((r) => surfaceAt(h, r.end) === 'green' && !r.penalty);
          missed ||= rides.length < res.length;
          where = `from ${from.x.toFixed(0)},${from.y.toFixed(0)}, putter ${power.toFixed(2)}, ${rides.length} of ${res.length} start times ride`;
        }
      }
    ok(rode && missed, `${h.name}: a timed putt onto the chairlift rides to the green, a mistimed one doesn't (${where || 'never caught'})`);
  }
}

if (mode === 'all' || mode === 'solve') {
  for (const h of holes) {
    const normal = solve(h, { exclude: h.secret.zone });
    ok(normal.strokes <= h.par, `${h.name} par ${h.par}: solver ${normal.strokes} the normal way`);
    // the secret should be worth finding: it leaves you close (a hole without one skips this)
    if (!h.secret.zone) continue;
    // a Hole Lab test hole has no secret check set up yet: say so, don't fail (add it to SECRET_FROM when it's built out)
    if (!SECRET_FROM[h.id]) {
      console.log(`NOTE ${h.name}: no secret check set up (SECRET_FROM)`);
      continue;
    }
    const best = secretBest(h);
    const near = SECRET_FROM[h.id].near ?? (h.par >= 5 ? 160 : 60);
    ok(best.d < near, `${h.name}: ${h.secret.name} finishes ${best.d.toFixed(0)} ft from the pin ${best.shot ? `(${best.shot.club} ${Math.round((best.shot.angle * 180) / Math.PI)}° ${best.shot.power.toFixed(2)})` : ''}`);
  }
}

// Putting, end to end: from rings round every pin, a range of speeds straight at the hole. On the green and fringe a
// ball should only slow the way friction and slope slow it; a sudden loss of pace (more than a third in a frame, with
// no wall, post, vent, mover or cup near) means it ran into something hidden in the ground, like the trench a tier's seam once left.
// It also mustn't sink below the surface.
if (mode === 'all' || mode === 'greens' || (mode === 'daily' && !process.env.NO_GREENS)) {
  const segD = (p: V2, a: V2, b: V2) => {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (abx * abx + aby * aby || 1)));
    return Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t);
  };
  const putting = (s: string) => s === 'green' || s === 'fringe';
  for (const h0 of holes) {
    const walls = [...curbs(h0), ...h0.walls];
    let putts = 0;
    const bad: string[] = [];
    for (const pin of h0.pins ?? [h0.cup]) {
      const h: Hole = { ...h0, cup: pin };
      for (const r of [6, 12, 20, 30])
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const from = { x: pin.x + Math.cos(a) * r, y: pin.y + Math.sin(a) * r };
          if (surfaceAt(h, from) !== 'green') continue;
          const angle = Math.atan2(pin.x - from.x, pin.y - from.y);
          for (const power of [0.12, 0.25, 0.4, 0.6, 0.85]) {
            const f = simulate(h, from, { angle, power, club: 'putter', error: 0, clock: 0 }).frames;
            putts++;
            for (let i = 2; i < f.length; i++) {
              const p = f[i - 1];
              const speed = (u: { x: number; y: number; t: number }, w: { x: number; y: number; t: number }) => Math.hypot(w.x - u.x, w.y - u.y) / (w.t - u.t || 1);
              const v1 = speed(f[i - 2], p);
              const v2 = speed(p, f[i]);
              // the cup, a wall, a tree or a post, a vent: things a ball is meant to meet
              const near =
                Math.hypot(p.x - pin.x, p.y - pin.y) < 2.5 ||
                walls.some((w) => segD(p, w.a, w.b) < 3) ||
                h.posts.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.r + 2) ||
                h.pushes.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.r + 2) ||
                h.movers.some((m) => {
                  const at = m.at(p.t).pos;
                  return Math.hypot(p.x - at.x, p.y - at.y) < 6;
                });
              if (near) continue;
              if (putting(surfaceAt(h, p)) && putting(surfaceAt(h, f[i])) && v1 > 2 && v1 - v2 > Math.max(1.5, v1 * 0.35)) {
                bad.push(`hit something at ${p.x.toFixed(1)},${p.y.toFixed(1)} (${v1.toFixed(1)} to ${v2.toFixed(1)} ft/s)`);
                break;
              }
              if (heightAt(h, p.x, p.y) - p.z > 0.05) {
                bad.push(`sank below the ground at ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
                break;
              }
            }
          }
        }
    }
    ok(!bad.length, `${h0.name}: ${putts} putts roll true on the green${bad.length ? `: ${[...new Set(bad)].slice(0, 3).join('; ')}` : ''}`);
  }
}

// Scores for a steadier player: SKILL=0.5 SEEDS=12 COURSE=caldera npm run check-holes -- member [hole]
if (mode === 'member') {
  const seeds = Number(process.env.SEEDS ?? 12);
  for (const h of holes) {
    // At member skill the robot putts far worse than members do (they average 1.3 putts a hole: a putt has no meter
    // to miss), so its total overstates a hole. `to green` is the strokes before the putter comes out, penalties
    // included; add the members' real putts to that for what a hole will play like.
    const tally = { putts: 0 };
    const scores = Array.from({ length: seeds }, (_, i) => novice(h, `${h.id}:m${i}`, tally));
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const putts = tally.putts / seeds;
    console.log(`MEMBER ${course.id} ${h.id} par ${h.par} skill ${SKILL_GET()} n ${seeds} avg ${avg.toFixed(2)} to-par ${(avg - h.par).toFixed(2)} to-green ${(avg - putts).toFixed(2)} putts ${putts.toFixed(2)} with-1.5-putts ${(avg - putts + 1.5 - h.par).toFixed(2)} scores ${scores.join(',')}`);
  }
}
// What the club will shoot: npm run check-holes -- club [hole] (SEEDS=24). See clubPlay.
if (mode === 'club') {
  const seeds = Number(process.env.SEEDS ?? 24);
  for (const h of holes) {
    const d = Array.from({ length: seeds }, (_, i) => clubPlay(h, `${h.id}:${i}`) - h.par);
    const share = (f: (x: number) => boolean) => `${Math.round((d.filter(f).length / seeds) * 100)}%`;
    console.log(`CLUB ${h.id} par ${h.par} to-par ${(d.reduce((a, b) => a + b, 0) / seeds).toFixed(2)} birdies ${share((x) => x <= -0.5)} eagles ${share((x) => x <= -1.5)} doubles ${share((x) => x >= 1.5)}`);
  }
}
// Normal shots (Jan 1, 2027, Robbie: a hole shouldn't need a driver off the second fairway to get to the green). The club
// player plays each hole a few times, and this reads which club it takes for the shot into the green in regulation: the
// tee shot on a par 3, the second on a 4, the third on a 5. In most rounds that has to be an iron or less. (A driver at a
// par 5 in two is a gamble, not a need, so it doesn't count.) npm run check-holes -- lengths [hole]
if (mode === 'lengths') {
  const seeds = Number(process.env.SEEDS ?? 8);
  for (const h of holes) {
    const cards = Array.from({ length: seeds }, (_, i) => {
      const card: Hit[] = [];
      clubPlay(h, `${h.id}:${i}`, card);
      return card;
    });
    const mid = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
    const words: string[] = [];
    for (let k = 0; k < h.par - 2; k++) {
      const at = cards.map((c) => c[k]).filter(Boolean);
      if (!at.length) continue;
      const n: Partial<Record<ClubId, number>> = {};
      for (const a of at) n[a.club] = (n[a.club] ?? 0) + 1;
      words.push(`${k + 1}. ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([c, x]) => `${c} ${x}`).join(', ')} (from ${Math.round(mid(at.map((a) => a.from)))} ft)`);
    }
    const into = cards.map((c) => c[h.par - 3]).filter(Boolean);
    const long = into.filter((a) => a.club === 'driver' || a.club === 'wood').length / Math.max(1, into.length);
    const ok = long <= 0.5;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${h.name} par ${h.par}, ${h.yards} yd: ${words.join(' | ')}${ok ? '' : ' <- too long a shot into the green'}`);
    if (!ok) process.exitCode = 1;
  }
}

// How hard the greens putt (Jan 1, 2027, Robbie: "Some greens are too hard"), which the club player can't see: it putts by
// distance alone. A player who reads every putt well but strikes it like a person, from all round each pin, 8 and 13 ft
// away. New Zealand's greens take about 1.9 putts from 13 ft; over 2.1 is a green nobody enjoys.
// npm run check-holes -- putts [hole]
if (mode === 'putts') {
  for (const base of holes) {
    const rng = makeRng(`putts:${base.id}`);
    const g = () => Math.sqrt(-2 * Math.log(rng.next() || 1e-9)) * Math.cos(2 * Math.PI * rng.next());
    const took: Record<number, number[]> = { 8: [], 13: [] };
    for (const cup of base.pins ?? [base.cup]) {
      const h = { ...base, cup };
      if (QUICK) bake(h);
      const roll = (p: V2, angle: number, w: number) => simulate(h, p, { angle, power: Math.max(0.03, Math.min(1, w)), club: 'putter', error: 0, clock: 0, spin: 0, boost: 1 }, false);
      const read = (p: V2) => {
        const to = Math.atan2(cup.x - p.x, cup.y - p.y);
        const pace = Math.sqrt(Math.hypot(cup.x - p.x, cup.y - p.y)) * 0.06;
        let b = { a: to, w: pace, d: Infinity };
        const go = (as: number[], ws: number[]) => {
          for (const a of as)
            for (const w of ws) {
              const r = roll(p, a, w);
              const d = r.holed ? w - 1 : r.penalty ? 99 : Math.hypot(r.end.x - cup.x, r.end.y - cup.y);
              if (d < b.d) b = { a, w, d };
            }
        };
        go([-0.4, -0.25, -0.12, 0, 0.12, 0.25, 0.4].map((k) => to + k), [0.5, 0.7, 0.9, 1.1, 1.4, 1.8].map((k) => k * pace));
        for (const f of [0.05, 0.02]) {
          const { a, w } = b;
          go([-2, -1, 0, 1, 2].map((k) => a + k * f), [-2, -1, 0, 1, 2].map((k) => w * (1 + k * f * 1.5)));
        }
        return b;
      };
      const play = (p: V2, n = 1, first?: ReturnType<typeof read>): number => {
        if (n > 3) return 4;
        const b = first ?? read(p);
        const r = roll(p, b.a + g() * 0.02, b.w * (1 + g() * 0.09));
        return r.holed ? n : play(r.end, n + 1);
      };
      for (const d of [8, 13])
        for (let k = 0; k < 8; k++) {
          const p = { x: cup.x + Math.sin((k * Math.PI) / 4) * d, y: cup.y + Math.cos((k * Math.PI) / 4) * d };
          if (surfaceAt(h, p) !== 'green') continue;
          const first = read(p);
          for (let i = 0; i < 6; i++) took[d].push(play(p, 1, first));
        }
    }
    const avg = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    const ok = avg(took[13]) <= 2.1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${base.name}: ${avg(took[8]).toFixed(2)} putts from 8 ft, ${avg(took[13]).toFixed(2)} from 13 ft (${took[13].length} tries)${ok ? '' : ' <- too hard'}`);
    if (!ok) process.exitCode = 1;
  }
}

// The CCC Rating and Slope (npm run check-holes -- rate, with QUICK=1 for speed): the robot plays every hole at member
// skill (SKILL 1.15, what members swing like) and as a strong player (0.6), counting 1.5 putts a hole (members average
// 1.3; the robot putts far worse). Prints one JSON line for src/golf3d/ratings.ts.
if (mode === 'rate') {
  const seeds = Number(process.env.SEEDS ?? 4);
  const play = (skill: number) =>
    holes.map((h) => {
      const tally = { putts: 0 };
      const was = SKILL_NOW.v;
      SKILL_NOW.v = skill;
      const scores = Array.from({ length: seeds }, (_, i) => novice(h, `${h.id}:r${skill}:${i}`, tally));
      SKILL_NOW.v = was;
      const avg = scores.reduce((a, b) => a + b, 0) / seeds;
      return avg - tally.putts / seeds + 1.5 - h.par; // to par, with members' putting
    });
  const member = play(1.15);
  const strong = play(0.6);
  const r = (x: number) => Math.round(x * 10) / 10;
  console.log(`RATE ${JSON.stringify({ course: course.id, at: new Date().toISOString().slice(0, 10), seeds, holes: holes.map((h, i) => ({ id: h.id, member: r(member[i]), strong: r(strong[i]) })) })}`);
}
if (mode === 'all' || mode === 'novice') {
  let over = 0;
  for (const h of holes) {
    const scores = (QUICK ? [1, 2, 3] : [1, 2, 3, 4, 5, 6]).map((i) => novice(h, `${h.id}:${i}`));
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    over += avg - h.par;
    console.log(`${h.name}: novice ${scores.join(',')} avg ${(avg - h.par).toFixed(1)} vs par`);
  }
  console.log(`novice average ${(over / holes.length).toFixed(2)} over par per hole (target about +2)`);
}

// The Daily Shot: every day's three holes are fair (the Desk's own check: a dry tee and green, a green that holds a
// putt; and the greens sweep above), and how hard they play: a member's tee shot (SKILL 0.75, aiming as well as the
// wind allows, then the swing's own error) simulated many times on each, against the one-shot game it replaced.
// npm run check-holes -- daily (DAYS=30 SHOTS=200)
if (mode === 'daily' && !process.env.NO_SIM) {
  const SHOTS = Number(process.env.SHOTS ?? 200);
  // 0.75: the skill at which the bot's misses on the one-shot game match members' real ones (median 42 ft simulated,
  // 39 ft in the club's shots to Nov 20)
  SKILL_NOW.v = Number(process.env.SKILL ?? 0.75);
  // the member's aim: the shot that would finish nearest the pin in today's wind, with no mistake in it
  const aimAt = (h: Hole, from: V2, wind: V2) => {
    const toCup = Math.atan2(h.cup.x - from.x, h.cup.y - from.y);
    let best: { shot: Shot; d: number } | null = null;
    // the day's own bag (the split irons from Dec 1)
    for (const club of bagOf(h).filter((c) => c !== 'putter'))
      for (const power of POWERS[club])
        for (let a = -12; a <= 12; a += 1.5) {
          const shot: Shot = { angle: toCup + (a * Math.PI) / 180, power, club, error: 0, clock: 0, wind };
          const r = simulate(h, from, shot, false);
          const d = r.holed ? 0 : r.penalty ? Infinity : Math.hypot(r.end.x - h.cup.x, r.end.y - h.cup.y);
          if (!best || d < best.d) best = { shot, d };
        }
    return best!.shot;
  };
  const play = (h: Hole, from: V2, wind: { accel: V2 }, seed: string) => {
    const aim = aimAt(h, from, wind.accel);
    const rng = makeRng(seed);
    const gauss = () => SKILL_NOW.v * Math.sqrt(-2 * Math.log(rng.next() || 1e-9)) * Math.cos(2 * Math.PI * rng.next());
    const out: { ft: number | null; holed: boolean }[] = [];
    for (let k = 0; k < SHOTS; k++) {
      const sw = swing(aim.club, aim.power, gauss, h.tour ? 'vertical' : 'classic', true, h.meterPace ?? 1);
      const shot = { ...aim, ...sw, angle: aim.angle + (gauss() * 3.5 * Math.PI) / 180, clock: rng.next() * 30, wind: wind.accel };
      const r = simulate(h, from, shot, false);
      out.push({ ft: r.holed ? 0 : r.penalty ? null : Math.hypot(r.end.x - h.cup.x, r.end.y - h.cup.y) * SCALE_FT, holed: r.holed });
    }
    return out;
  };
  const stats = (label: string, xs: { ft: number | null; holed: boolean }[]) => {
    const dry = xs.filter((x) => !x.holed && x.ft !== null).map((x) => x.ft!).sort((a, b) => a - b);
    const med = dry[Math.floor(dry.length / 2)] ?? 0;
    const mean = dry.reduce((a, b) => a + b, 0) / (dry.length || 1);
    const aces = xs.filter((x) => x.holed).length;
    const lost = xs.filter((x) => x.ft === null && !x.holed).length;
    console.log(`  ${label.padEnd(26)} shots ${String(xs.length).padStart(5)}  median ${med.toFixed(1).padStart(5)} ft  mean ${mean.toFixed(1).padStart(5)} ft  holed ${((aces / xs.length) * 100).toFixed(2)}% (1 in ${aces ? Math.round(xs.length / aces) : '∞'})  lost ${((lost / xs.length) * 100).toFixed(1)}%`);
    return { med, mean, aces: aces / xs.length, lost: lost / xs.length };
  };
  // fairness: the Desk's check on every hole
  let fair = 0;
  for (const d of dailyDays)
    for (const x of dailyHoles(d).holes) {
      const c = checkHole(x.hole, x.spec);
      if (!c.ok) console.log(`FAIL ${d} hole ${x.n} (${x.world.id}): ${c.problems.join(' ')}`);
      else fair++;
    }
  ok(fair === dailyDays.length * 3, `${fair} of ${dailyDays.length * 3} Daily Shot holes pass the Desk's check (dry tee and green, a green that holds a putt)`);
  // spin (Robbie, Nov 23: it didn't seem to work on the Daily Shot): from Nov 23, every hole is in reach of its club
  // (iron on 1 and 2, wood on 3), so a full-backspin shot can land on the green and bite there, finishing nearer the
  // pin than the same shot hit plain. On Nov 22 hole 2 was past a full iron, so a spun iron came down short.
  if (DAILY_FROM >= MID_FROM) {
    let bites = 0;
    for (const d of dailyDays)
      for (const x of dailyHoles(d).holes) {
        const h = x.hole;
        // hole 3 can be either: a wood, or a full iron with backspin (the split irons from Dec 1: either of them)
        const irons: ClubId[] = x.hole.bag?.includes('longiron') ? ['shortiron', 'longiron'] : ['iron'];
        const clubs: ClubId[] = x.n === 3 ? ['wood', ...irons] : irons;
        const toCup = Math.atan2(h.cup.x - x.from.x, h.cup.y - x.from.y);
        const ft = (r: ReturnType<typeof simulate>) => (r.penalty ? Infinity : Math.hypot(r.end.x - h.cup.x, r.end.y - h.cup.y));
        let ok2 = false;
        for (const club of clubs)
          for (let p = 0.3; p <= 1.0001 && !ok2; p += 0.02)
            for (const spin of [1, 0.5]) {
            const spun = simulate(h, x.from, { angle: toCup, power: p, club, error: 0, clock: 0, spin }, false);
            const plain = simulate(h, x.from, { angle: toCup, power: p, club, error: 0, clock: 0, spin: 0 }, false);
            if (!spun.penalty && surfaceAt(h, spun.end) === 'green' && ft(spun) < ft(plain)) ok2 = true;
            }
        if (ok2) bites++;
        else console.log(`  ${d} hole ${x.n}: no ${clubs.join(' or ')} with backspin holds the green`);
      }
    ok(bites === dailyDays.length * 3, `${bites} of ${dailyDays.length * 3} Daily Shot holes: a backspun iron (or wood on 3) lands on the green and bites`);
  }
  // before: the one-shot game, the last 14 days before the switch
  console.log('Before: the one-shot Closest to the Pin');
  const before: { ft: number | null; holed: boolean }[] = [];
  for (let i = 14; i >= 1; i--) {
    const d = addDays(SHOT_FROM, -i);
    const sh = dailyShot(d);
    before.push(...play(sh.hole, sh.from, sh.wind, `before:${d}`));
  }
  const b = stats('one shot, 14 days', before);
  console.log('After: the three-hole Daily Shot');
  const after: { ft: number | null; holed: boolean }[] = [];
  const byHole: { ft: number | null; holed: boolean }[][] = [[], [], []];
  for (const d of dailyDays)
    for (const x of dailyHoles(d).holes) {
      const r = play(x.hole, x.from, x.wind, `after:${d}:${x.n}`);
      byHole[x.n - 1].push(...r);
      after.push(...r);
    }
  const per = byHole.map((r, i) => stats(`hole ${i + 1}`, r));
  const a = stats(`all three, ${dailyDays.length} days`, after);
  console.log(`  median ${((a.med / b.med - 1) * 100).toFixed(0)}% against before`);
  if (DAILY_FROM < STEPS_FROM) ok(Math.abs(a.med / b.med - 1) <= 0.15, 'the Daily Shot plays about as hard as the one-shot game (median within 15%)');
  else {
    // the longer holes from Nov 22 (Robbie: a wood in play, still fun and doable to get it close)
    console.log(`  hole 2 ${(per[1].med / per[0].med).toFixed(2)}x hole 1, hole 3 ${(per[2].med / per[0].med).toFixed(2)}x`);
    ok(per[1].med <= per[0].med * 1.4, 'hole 2 plays within 1.4x hole 1 (median)');
    ok(per[2].med <= per[0].med * 1.8, 'hole 3 plays within 1.8x hole 1 (median)');
    ok(per.every((p) => p.lost <= 0.08), 'under 8% of shots wet on every hole');
    ok(per.every((p) => p.aces > 0), 'an ace is possible on every hole');
  }
  ok(a.aces > 0 || after.length < 1000, 'an ace is still possible');
}