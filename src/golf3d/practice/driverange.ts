// The long drive's own range (Dec 3, Robbie: on the week's longest hole a big drive just ran out into the snow; the
// fairway should keep going, narrowing so a long straight one is rewarded, and flatten out so it doesn't run forever).
// Built from the week's longest hole so it looks like that week's course (its theme, turf and the ground beyond the
// border), but laid out for one thing: a straight fairway about 2,000 yd long, 90 yd wide off the tee narrowing to
// 30 at the far end, off a mountain top and down a long mogul run, easing out flat, with rough either side. Only the long
// drive plays it, and looks/drivepeak.ts draws the mountain round it; the hole itself is unchanged (and old long-drive replays keep their own hole).
import { SCALE } from '../clubs';
import { moguls } from '../holes/powder/common';
import type { Hole, Post, V2 } from '../types';

const u = (yd: number) => (yd * 3) / SCALE; // yards to the engine's units
const LONG = u(2050);
// the mountain (Dec 3, Robbie: off the top of a mountain, hundreds of feet down, moguls, like the Black Diamond), as
// heights (ft) at distances (yd) from the tee: a summit tee 900 ft up, a near-sheer face the drive flies out over
// (450 ft down in the first 230 yd), then one long gentle pitch it lands on and runs down, flattening out at 1,500 yd.
// Gentle on purpose: steeper, and every straight drive rolls to the same place whatever the swing; this way more
// power always goes further. Tuned in the sim: straight drives about 890 yd (a plain swing at 80%) to 1,170 (a perfect
// fireball), rolling out in about 20 s; 2 degrees off line usually ends in the rough 100 to 150 yd shorter.
const PROFILE: [number, number][] = [
  [8, 900],
  [230, 450],
  [1500, 250],
];
// mogul patches down the pitch, where drives land and run: [from yd, to yd, height ft]
const MOGULS: [number, number, number][] = [
  [480, 560, 1.6],
  [720, 800, 1.8],
  [980, 1050, 1.6],
];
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
    // always the simple arc, never real flight (flight.ts): the mountain is tuned to it, and on real flight the same swing
    // goes about 40% shorter, which would put the club's longest drive out of reach for good
    flight: 'classic',
    // a big drive rolls a long way: let it run out to a stop rather than cut it off at the usual 24 seconds
    maxTime: 45,
    // off the summit, the tee view looks down the mountain
    downView: true,
    summit: true,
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
      { kind: 'ramp', x0: -W, y0: -60, x1: W, y1: u(PROFILE[0][0]), axis: 'y', h0: PROFILE[0][1], h1: PROFILE[0][1], op: 'set' },
      ...PROFILE.slice(1).map(([y, h], i) => ({ kind: 'ramp' as const, x0: -W, y0: u(PROFILE[i][0]), x1: W, y1: u(y), axis: 'y' as const, h0: PROFILE[i][1], h1: h, op: 'set' as const })),
      { kind: 'ramp', x0: -W, y0: u(PROFILE[PROFILE.length - 1][0]), x1: W, y1: LONG + 40, axis: 'y', h0: PROFILE[PROFILE.length - 1][1], h1: PROFILE[PROFILE.length - 1][1], op: 'set' },
      // moguls in patches down the pitch, across the fairway and out into the rough
      ...MOGULS.flatMap(([y0, y1, h]) => moguls(-half(u(y0)) - u(10), half(u(y0)) + u(10), u(y0), u(y1), h, 15)),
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
