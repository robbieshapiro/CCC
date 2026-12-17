// Hole 6, The Pier (par 5, 680 yd as shown), the finale. Off the tallest dune on the coast, 20 ft down to a fairway
// between the dunes and the Gulf, which runs all down the right, beyond a wide white beach. Halfway, a second line of
// dunes crosses from the left, with a gap by the beach; then the hole swings right to a green on a dune shelf at the
// foot of the old fishing pier, lit for Christmas, with the beach bar behind it.
// The play: a driver down the middle, a wood through the gap in the dunes, and a wedge in over the beach.
// The bail-out: left of the gap, short of the dune ridge, for a longer third.
// The secret: the Lifeguard Ramp. Down on the beach right of the green, the old lifeguards' ramp climbs through the
// dune, packed hard, to the front of the green. From the hard sand at its foot, roll one up it.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { GULF_TURF, oaks, palms, profile, slope } from './common';

const TOP = 26;
// 20 by 17 (Dec 17, the Greenkeeper): was 22 by 19; members birdie the par 5s
const GREEN = { x: 96, y: 936, rx: 20, ry: 17 };
const BASE = 11;
// the beach: from the edge of the rough down to the water
const BEACH_X = 132;
const SEA_X = 188;
// the hard sand at the water's edge
const HARD: V2[] = [
  { x: 176, y: 220 },
  { x: 178, y: 500 },
  { x: 176, y: 760 },
  { x: 170, y: 840 },
];
// the lifeguards' ramp, up from the hard sand through the dune to the front of the green
const RAMP: V2[] = [
  { x: 166, y: 846 },
  { x: 146, y: 868 },
  { x: 128, y: 898 },
  { x: 116, y: 914 },
];
// the second line of dunes, across the hole from the left, with a gap by the beach
const RIDGE: V2[] = [
  { x: -260, y: 640 },
  { x: -120, y: 650 },
  { x: 4, y: 646 },
];
const traps = [greenside(GREEN, 60, 950, 9, 10, 2, 3.2, 0), greenside(GREEN, 98, 900, 12, 6, 3, 3.2, 0.2)];
const fw = bunker(-46, 450, 9, 16, 4, 2.2, 0.1);
const fwr = bunker(44, 470, 8, 15, 5, 2.2, -0.1);
const gap = bunker(70, 690, 10, 12, 6, 2.4, -0.3);

export const thepier: Hole = {
  id: 'thepier',
  name: 'The Pier',
  par: 5,
  theme: 'florida',
  tour: true,
  turf: GULF_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 680,
  blurb: 'The finale. Off the tallest dune, the Gulf down the right, protected dunes left. Through the gap to a green by the pier.',
  teeTip: 'Driver down the middle. Then a wood through the gap by the beach.',
  tee: { x: 0, y: 10 },
  cup: { x: 108, y: 926 },
  // the middle pin moved front right, toward the beach and the front bunker (Dec 17, the Greenkeeper)
  pins: [{ x: 108, y: 926 }, { x: 82, y: 930 }, { x: 110, y: 944 }, { x: 92, y: 950 }],
  aim: 0.01,
  maxTime: 30,
  bounds: { x0: -280, y0: -100, x1: 240, y1: 1060 },
  // the dunes down the left are protected: past the white stakes is out of bounds
  border: [
    { x: -276, y: -96 },
    { x: 236, y: -96 },
    { x: 236, y: 1056 },
    { x: -276, y: 1056 },
    { x: -276, y: 900 },
    { x: -96, y: 860 },
    { x: -60, y: 600 },
    { x: -96, y: 120 },
    { x: -276, y: 80 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -4, 14, 24), surface: 'fairway' },
    // the landing: 70 ft across
    { poly: blob(0, 420, 35, 140, 1, 0.05), surface: 'fairway' },
    // through the gap and round to the right
    { poly: band([{ x: 10, y: 560 }, { x: 34, y: 660 }, { x: 60, y: 760 }, { x: 80, y: 860 }], 32), surface: 'fairway' },
    // the beach, and the hard sand at the water's edge
    { poly: rect(BEACH_X, -96, 236, 1056), surface: 'sand' },
    { poly: band(HARD, 9), surface: 'path' },
    { poly: band(RAMP, 5), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    fw.region,
    fwr.region,
    gap.region,
    ...traps.map((t) => t.region),
  ],
  // the Gulf
  water: [{ poly: rect(SEA_X, -96, 236, 1056), level: 0, look: 'sea', tide: { amp: 0.6, period: 14 } }],
  terrain: [
    ...profile(-280, 240, [
      [-100, TOP],
      [20, TOP],
      [150, 8],
      [300, 6],
      [420, 8],
      [560, 9],
      [760, 9.5],
      [900, 10.5],
      [1060, 12],
    ]),
    { kind: 'disc', x: 0, y: 10, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the beach falls to the water
    { kind: 'ramp', x0: BEACH_X - 20, y0: -100, x1: SEA_X + 10, y1: 1060, axis: 'x', h0: 0, h1: -9, op: 'add' },
    { kind: 'box', x0: SEA_X, y0: -100, x1: 260, y1: 1060, h: -3, edge: 8, op: 'add' },
    // dunes down the left, and the second line across the hole
    { kind: 'hill', x: -220, y: 300, r: 150, h: 22 },
    { kind: 'embankment', pts: RIDGE, h: [20, 16, 10], width: 18, edge: 30, wobble: 6 },
    { kind: 'embankment', pts: RAMP, h: [4.6, 7, 9.6, 10.8], width: 5, edge: 6 },
    { kind: 'hill', x: -150, y: 900, r: 90, h: 14 },
    // rollers
    { kind: 'hill', x: -6, y: 360, r: 24, h: 1.2 },
    { kind: 'hill', x: 16, y: 470, r: 22, h: 1 },
    { kind: 'hill', x: 50, y: 780, r: 26, h: 1.2 },
    ...greenComplex(GREEN, BASE, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.7, -0.7], 2.4), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...fw.pieces,
    ...fwr.pieces,
    ...gap.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...palms([{ x: -110, y: 0 }, { x: -120, y: 500 }], 34, 'pi-l', 1),
    ...palms([{ x: -40, y: 980 }, { x: -120, y: 1020 }], 24, 'pi-g', 1),
    ...oaks([[-200, 760, 26]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'ramp', poly: band(RAMP.slice(1), 5) }],
  secret: { name: 'The Lifeguard Ramp', zone: 'ramp', hint: 'Down on the beach right of the green, the old lifeguard ramp climbs through the dune to the green. From the hard sand at its foot, roll one up.' },
  flyover: [
    { x: 0, y: -14 },
    { x: 0, y: 420 },
    { x: 40, y: 700 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 10 },
    { kind: 'sign', x: 22, y: -2, rot: 0 },
    { kind: 'xmaspalm', x: -30, y: 20 },
    { kind: 'lifeguard', x: 170, y: 300, rot: -1.571 },
    { kind: 'lifeguard', x: 170, y: 720, rot: -1.571 },
    // the fishing pier, lit for Christmas, out into the Gulf beside the green; the beach bar behind the green
    { kind: 'pier', x: 160, y: 1000, rot: 0, scale: 360 },
    { kind: 'beachbar', x: 70, y: 1020, rot: 0 },
    { kind: 'xmaspalm', x: 20, y: 1000 },
    { kind: 'xmaspalm', x: 140, y: 1010 },
  ],
};
