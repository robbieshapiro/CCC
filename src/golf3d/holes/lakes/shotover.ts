// Hole 3, The Shotover (par 5, 610 yd as shown), a dogleg left down a braided river. Off the rim of the gorge, 60 ft
// down to the river flats: one braid of the river crosses in front of the tee, another runs down the right and
// swings across the hole short of the green, and the jet boats spin past on it. Gravel bars everywhere.
// The play: a driver over the first braid onto the flats, a wood down the left of the second, and a wedge over it.
// The reward: a big second carried over the braid at the bend reaches the green's apron for a chip and a putt.
// The bail-out: left on the flats. Right is the river all the way.
// The secret: the Island. Where the river splits at the bend, a strip of mown grass sits on a gravel island between
// the braids, pointing at the green. Land your second on it and you have a short pitch in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenComplex, greenside } from '../woods';
import { TUSSOCK_TURF, beeches, profile, slope, tors } from './common';

const TOP = 70;
const FLOOR = 10;
const RIVER = 5;
const GREEN = { x: -130, y: 822, rx: 22, ry: 19 };
// the first braid, across in front of the tee
const BRAID1: V2[] = [
  { x: -260, y: 100 },
  { x: -80, y: 128 },
  { x: 80, y: 150 },
  { x: 260, y: 170 },
];
// the second, down the right and across short of the green
const BRAID2: V2[] = [
  { x: 260, y: 170 },
  { x: 150, y: 360 },
  { x: 110, y: 560 },
  { x: 40, y: 680 },
  { x: -80, y: 730 },
  { x: -280, y: 760 },
];
// the island between the braids, at the bend (the second braid splits round it)
const SPLIT: V2[] = [
  { x: 110, y: 560 },
  { x: 30, y: 596 },
  { x: -60, y: 616 },
  { x: -280, y: 636 },
];
const ISLAND: V2[] = [
  { x: 40, y: 636 },
  { x: -20, y: 658 },
  { x: -100, y: 676 },
];
const traps = [greenside(GREEN, -96, 832, 8, 10, 2, 3.2, 0), greenside(GREEN, -148, 858, 12, 6, 3, 3.2, 0.2), greenside(GREEN, -166, 806, 7, 9, 5, 3.2, 0)];
const mid = bunker(-40, 470, 10, 16, 4, 2.2, 0.3);

export const shotover: Hole = {
  id: 'shotover',
  name: 'The Shotover',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 610,
  blurb: 'Off the gorge rim to the river flats. One braid crosses in front of you, another runs down the right and swings across before the green.',
  teeTip: 'Driver over the first braid. Then keep left of the river.',
  tee: { x: 0, y: 0 },
  cup: { x: -130, y: 824 },
  pins: [{ x: -130, y: 824 }, { x: -144, y: 816 }, { x: -116, y: 830 }, { x: -130, y: 836 }],
  aim: -0.04,
  bounds: { x0: -280, y0: -60, x1: 240, y1: 960 },
  border: [
    { x: -276, y: -56 },
    { x: 236, y: -56 },
    { x: 236, y: 956 },
    { x: -276, y: 956 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the flats: the landing, 68 ft across
    { poly: blob(-4, 400, 34, 120, 1, 0.05), surface: 'fairway' },
    // on down the left toward the bend
    { poly: band([{ x: -10, y: 500 }, { x: -46, y: 566 }], 30), surface: 'fairway' },
    // the far bank, up to the green
    { poly: band([{ x: -112, y: 776 }, { x: -124, y: 800 }], 24), surface: 'fairway' },
    // the gravel bars along the braids
    { poly: band(BRAID1, 40), surface: 'sand' },
    { poly: band(BRAID2, 38), surface: 'sand' },
    { poly: band(SPLIT, 28), surface: 'sand' },
    { poly: band(ISLAND, 11), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    mid.region,
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: band(BRAID1, 24), level: RIVER, look: 'lake' },
    { poly: band(BRAID2, 24), level: RIVER, look: 'lake' },
    { poly: band(SPLIT, 14), level: RIVER, look: 'lake' },
  ],
  drop: { x: -20, y: 230 },
  terrain: [
    ...profile(-280, 240, [
      [-60, TOP],
      [20, TOP],
      [90, FLOOR + 4],
      [300, FLOOR + 2],
      [960, FLOOR + 3],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the braids' beds
    { kind: 'channel', pts: BRAID1, width: 32, depth: 10 },
    { kind: 'channel', pts: BRAID2, width: 32, depth: 10 },
    { kind: 'channel', pts: SPLIT, width: 20, depth: 9 },
    // the gorge wall rising on the right, leaning the flats toward the river, and the terrace on the left
    { kind: 'hill', x: 330, y: 500, r: 170, h: 26 },
    { kind: 'hill', x: -330, y: 420, r: 160, h: 20 },
    // rollers in the landing
    { kind: 'hill', x: 18, y: 380, r: 28, h: 1.2 },
    { kind: 'hill', x: -20, y: 450, r: 24, h: 1 },
    ...greenComplex(GREEN, FLOOR + 3.4, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [0.6, -0.8], 2), rolls: [[-10, -8, 10, 0.35], [12, 8, 9, -0.3]] }),
    ...mid.pieces,
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...tors([[180, 40, 30], [-220, 60, 26], [200, 760, 34], [-250, 560, 28]]),
    ...beeches([{ x: -240, y: 240 }, { x: -250, y: 520 }], 28, 'sh-l', 1),
    ...beeches([{ x: -20, y: 910 }, { x: -260, y: 900 }], 26, 'sh-g', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'island', poly: band(ISLAND, 11) }],
  secret: { name: 'The Island', zone: 'island', hint: 'Where the river splits at the bend, a strip of mown grass sits on a gravel island pointing at the green. Land your second there.' },
  flyover: [
    { x: 0, y: -24 },
    { x: 0, y: 420 },
    { x: -60, y: 640 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    // jet boats flying up and down the braids
    { kind: 'jetboat', x: 130, y: 460, rot: 1.768, size: [180, 0, 0] },
    { kind: 'jetboat', x: -120, y: 122, rot: 0.137, size: [200, 0, 0] },
  ],
};
