// Hole 6, Cape Point (par 5, 660 yd as shown), the finale. Off the heights, straight over a chasm where the sea surges
// in 100 ft below, then out along the spine of the point as it narrows: the Atlantic over the cliff's lip on the left,
// a white beach and False Bay down the right. A green on the very tip, the sea round its right and back, under the
// lighthouse on its peak.
// The play: a driver over the chasm, a wood over the rock band, and a pitch out to the tip.
// The reward: a full, straight second runs on down the slope to the front of the green.
// The bail-out: a long iron laid up short of the rock band. Short off the tee is the chasm: a penalty, dropped on
// the far side. Over the lip on the left is out of bounds; right of the green is the sea.
// The secret: the Funicular. The old funicular's line runs down the right of the spine round the rock band, mown
// short and falling onto the tip. From the end of a good drive, a wood held down it runs all the way to the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { FYNBOS_TURF, boulders, bush, pines, profile, slope } from './common';

const TOP = 60;
const GREEN = { x: -24, y: 880, rx: 21, ry: 18 };
// the chasm, across in front of the tee
const CHASM: V2[] = [
  { x: -300, y: 164 },
  { x: 0, y: 150 },
  { x: 300, y: 140 },
];
// the rock band across the spine
const BAND: V2[] = [
  { x: 24, y: 676 },
  { x: -60, y: 664 },
  { x: -130, y: 670 },
];
// the funicular's line, round the right of the rock band and down onto the tip
const LINE: V2[] = [
  { x: 34, y: 560 },
  { x: 48, y: 680 },
  { x: 30, y: 790 },
  { x: 4, y: 852 },
];
// the cliff's lip down the left of the spine: over it is out of bounds
const LIP = -100;
const traps = [greenside(GREEN, 6, 900, 8, 10, 2, 3.2, 0), greenside(GREEN, -36, 912, 12, 6, 3, 3.2, -0.2)];

export const capepoint: Hole = {
  id: 'capepoint',
  name: 'Cape Point',
  par: 5,
  theme: 'cape',
  tour: true,
  turf: FYNBOS_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 690,
  blurb: 'The finale. Over the chasm and out along the point, cliffs on the left and the bay on the right, to a green on the tip.',
  teeTip: 'Driver over the chasm. Then a wood over the rock band, or lay up short of it.',
  tee: { x: 0, y: -100 },
  cup: { x: -24, y: 882 },
  pins: [{ x: -24, y: 882 }, { x: -10, y: 874 }, { x: -38, y: 888 }, { x: -22, y: 894 }],
  aim: 0,
  bounds: { x0: -280, y0: -180, x1: 260, y1: 1020 },
  border: [
    { x: -276, y: -176 },
    { x: 256, y: -176 },
    { x: 256, y: 1016 },
    { x: LIP, y: 1016 },
    { x: LIP, y: 260 },
    { x: -276, y: 240 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -114, 14, -86), surface: 'fairway' },
    // the far side: the landing, 66 ft across, and on along the spine to the rock band
    { poly: band([{ x: 0, y: 270 }, { x: -4, y: 460 }, { x: -40, y: 640 }], 30), surface: 'fairway' },
    // beyond the rock band, out to the tip
    { poly: band([{ x: -50, y: 700 }, { x: -34, y: 800 }, { x: -26, y: 850 }], 30), surface: 'fairway' },
    { poly: band(LINE, 10), surface: 'fairway' },
    // the chasm's bare walls, and the rock band
    { poly: band(CHASM, 72), surface: 'rock' },
    { poly: band(BAND, 22), surface: 'rock' },
    // Dias Beach down the right, and the rocks round the tip
    { poly: rect(54, 420, 256, 1016), surface: 'sand' },
    { poly: rect(LIP, 950, 256, 1016), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    // the sea surging in at the foot of the chasm
    { poly: band(CHASM, 40), level: -30, look: 'lake' },
    // False Bay, round the right and the back of the tip
    { poly: [{ x: 64, y: 420 }, { x: 256, y: 420 }, { x: 256, y: 1016 }, { x: -276, y: 1016 }, { x: -276, y: 962 }, { x: 64, y: 962 }], level: 0, look: 'sea', tide: { amp: 0.5, period: 12 } },
    // the Atlantic, far below the cliff on the left
    { poly: [{ x: -276, y: 300 }, { x: LIP - 14, y: 300 }, { x: LIP - 14, y: 962 }, { x: -276, y: 962 }], level: 0, look: 'sea', tide: { amp: 0.5, period: 12 } },
  ],
  drop: { x: 0, y: 270 },
  terrain: [
    ...profile(-280, 260, [
      [-180, TOP],
      [60, TOP - 2],
      [240, 46],
      [300, 44],
      [540, 42],
      [700, 36],
      [820, 24],
      [960, 18],
      [1020, 16],
    ]),
    { kind: 'disc', x: 0, y: -100, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the chasm, 100 ft down to the sea
    { kind: 'channel', pts: CHASM, width: 72, depth: 92 },
    // the rock band
    { kind: 'channel', pts: BAND, width: 24, depth: 3 },
    // the spine leans toward the bay
    { kind: 'hill', x: -300, y: 560, r: 170, h: 18 },
    { kind: 'hill', x: 20, y: 400, r: 26, h: 1.2 },
    ...greenComplex(GREEN, 19.4, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.6, -0.8], 2.2), rolls: [[10, -8, 10, 0.35], [-12, 8, 9, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
    // the sea bed round the tip, and off the cliff on the left
    { kind: 'box', x0: 62, y0: 380, x1: 900, y1: 1400, h: -8, edge: 30, op: 'set' },
    { kind: 'box', x0: -900, y0: 950, x1: 900, y1: 1400, h: -8, edge: 30, op: 'set' },
    { kind: 'box', x0: -900, y0: 290, x1: LIP - 12, y1: 1400, h: -10, edge: 8, op: 'set' },
    // the lighthouse's peak, behind the tip on the left
    { kind: 'hill', x: -200, y: 1000, r: 80, h: 40 },
  ],
  walls: [],
  posts: [
    ...boulders([[-200, 120, 24], [180, 100, 22], [-82, 300, 18], [52, 330, 16]]),
    ...bush([[-76, 400], [-84, 520], [-80, 760], [48, 460], [-74, 840]]),
    ...pines([{ x: 120, y: -40 }, { x: 160, y: 60 }], 26, 'cp-r', -1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'funicular', poly: band(LINE, 10) }],
  secret: { name: 'The Funicular', zone: 'funicular', hint: "The old funicular's line runs down the right round the rock band, mown short. From the end of a good drive, a wood held down it runs on to the green." },
  flyover: [
    { x: 0, y: -124 },
    { x: 0, y: 150 },
    { x: -10, y: 500 },
    { x: -40, y: 760 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -100 },
    { kind: 'sign', x: 22, y: -112, rot: 0 },
    // the lighthouse on its peak, over the tip
    { kind: 'lighthouse', x: -200, y: 1000, rot: 0 },
    { kind: 'baboon', x: -100, y: 40, rot: 1 },
    { kind: 'baboon', x: -112, y: 56, rot: 2.6 },
    { kind: 'ostrich', x: 150, y: 260, rot: 2 },
    { kind: 'penguins', x: 66, y: 520, size: [8, 0, 0] },
    { kind: 'sealions', x: 40, y: 956, rot: 3.1416 },
    { kind: 'fishingboat', x: 500, y: 760, rot: 1.571, size: [500, 0, 0] },
    { kind: 'yacht', x: -700, y: 700, rot: 1.571, size: [800, 0, 0], color: '#f2c12e' },
  ],
};
