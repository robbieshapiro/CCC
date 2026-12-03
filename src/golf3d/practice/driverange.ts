// The long drive's own range (Dec 3, Robbie: on the week's longest hole a big drive just ran out into the snow; the
// fairway should keep going, narrowing so a long straight one is rewarded, and flatten out so it doesn't run forever).
// Built from the week's longest hole so it looks like that week's course (its theme, turf and the ground beyond the
// border), but laid out for one thing: a straight fairway about 2,000 yd long, 90 yd wide off the tee narrowing to
// 30 at the far end, downhill off an elevated tee and then easing out flat, with rough either side. Only the long
// drive plays it; the hole itself is unchanged (and old long-drive replays keep their own hole).
import { SCALE } from '../clubs';
import type { Hole, Post, V2 } from '../types';

const u = (yd: number) => (yd * 3) / SCALE; // yards to the engine's units
const LONG = u(2050);
const TEE = 245; // the tee, 245 ft up the mountain
const LEVEL = 1100; // where it's flat
// the fairway's half-width at a distance from the tee
const half = (y: number) => {
  const t = Math.max(0, Math.min(1, (y - u(150)) / (LONG - u(150))));
  return u(45) + (u(15) - u(45)) * t;
};

export function driveRange(base: Hole): Hole {
  const edge: V2[] = [];
  for (let y = 10; y <= LONG; y += u(50)) edge.push({ x: half(y), y });
  const fairway = [...edge, ...edge.map((p) => ({ x: -p.x, y: p.y })).reverse()];
  const W = u(110);
  const alpine = base.theme === 'alpine';
  // trees down both sides on the mountain, clear of the fairway
  const posts: Post[] = [];
  if (alpine)
    for (let y = u(120), i = 0; y < LONG; y += u(70), i++)
      for (const side of [-1, 1]) posts.push({ x: side * (half(y) + u(28) + ((i * 37) % 23)), y: y + ((i * 53) % 40), r: 5, h: 26 + ((i * 7) % 12), soft: true, look: 'snowpine' });
  return {
    id: `driverange-${base.id}`,
    name: base.name,
    par: 5,
    theme: base.theme,
    tour: true,
    // a big drive rolls a long way: let it run out to a stop rather than cut it off at the usual 24 seconds
    maxTime: 45,
    turf: base.turf,
    outside: base.outside,
    bag: base.bag,
    meterPace: base.meterPace,
    meterLook: base.meterLook,
    flag: 'LONG',
    tee: { x: 0, y: 0 },
    cup: { x: 0, y: LONG - u(20) },
    aim: 0,
    bounds: { x0: -W, y0: -60, x1: W, y1: LONG + 40 },
    border: [
      { x: -W + 4, y: -56 },
      { x: W - 4, y: -56 },
      { x: W - 4, y: LONG + 36 },
      { x: -W + 4, y: LONG + 36 },
    ],
    base: 'rough',
    regions: [
      { poly: fairway, surface: 'fairway' },
      { poly: [{ x: -12, y: -12 }, { x: 12, y: -12 }, { x: 12, y: 12 }, { x: -12, y: 12 }], surface: 'fairway' },
    ],
    water: [],
    terrain: [
      // one steady pitch, about 1 in 13, all the way down to 1,100 yd, then flat. Steady, so more power always goes
      // further (a steeper start, or a steeper grade, let a softer swing ride the slope past a full one), and
      // gentle enough that a drive comes to rest in well under a minute
      { kind: 'ramp', x0: -W, y0: -60, x1: W, y1: u(15), axis: 'y', h0: TEE, h1: TEE, op: 'set' },
      { kind: 'ramp', x0: -W, y0: u(15), x1: W, y1: u(LEVEL), axis: 'y', h0: TEE, h1: 4, op: 'set' },
      { kind: 'ramp', x0: -W, y0: u(LEVEL), x1: W, y1: LONG + 40, axis: 'y', h0: 4, h1: 4, op: 'set' },
    ],
    walls: [],
    posts,
    movers: [],
    pushes: [],
    zones: [],
    secret: { name: '', zone: '', hint: '' },
    flyover: [
      { x: 0, y: -20 },
      { x: 0, y: u(600) },
    ],
    decor: [
      { kind: 'teebox', x: 0, y: 0 },
      { kind: 'sign', x: 22, y: -12, rot: 0 },
    ],
  };
}
