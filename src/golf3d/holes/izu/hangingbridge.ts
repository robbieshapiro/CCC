// Hole 6, The Hanging Bridge (par 3, 175 yd as shown). Cliff top to cliff top on the lava coast, the sea booming in the
// gash between, with a footbridge swaying across it on the left.
// The play: a full long iron with spin at the middle. All of it is carry.
// The bail-out: right, on the path under the lighthouse, and there isn't much of it. Everything else is the sea.
// The secret: the Fishermen's Steps. The path along the cliff on the right is worn smooth and falls to the green. Land a
// ball on it and it runs down.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { IZU, blackPines, edgeOf, lava, pinsOn, profile, sandRound, shelfGreen } from './common';

const TOP = 50;
const LAND = 42;
const GREEN = { x: -6, y: 190, rx: 17, ry: 14.5 };
const BOUNDS = { x0: -210, y0: -120, x1: 190, y1: 340 };
const GASH: V2[] = [
  { x: -400, y: 86 },
  { x: -40, y: 108 },
  { x: 40, y: 114 },
  { x: 190, y: 96 },
];
const PATH: V2[] = [
  { x: 54, y: 168 },
  { x: 36, y: 180 },
  { x: 16, y: 189 },
];
const traps = sandRound(GREEN, [[180, 11, 4.5], [40, 9, 5]]);

export const hangingbridge: Hole = {
  ...IZU,
  id: 'hangingbridge',
  name: 'The Hanging Bridge',
  par: 3,
  greenFirm: 0.6,
  noCart: true,
  yards: 175,
  blurb: 'Cliff top to cliff top, the sea in the gash between. All carry. The only dry miss is a little right.',
  teeTip: 'A full long iron with spin. Miss a little right. The rest is Pacific.',
  tee: { x: 0, y: -46 },
  cup: pinsOn(GREEN, [[-7, -4]])[0],
  islandGreen: true,
  pins: pinsOn(GREEN, [[-7, -4], [7, -4], [-7, 5], [7, 5]]),
  aim: -0.02,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -60, 14, -32), surface: 'fairway' },
    { poly: band(GASH, 44), surface: 'rock' },
    { poly: rect(-206, 40, -30, 336), surface: 'rock' },
    { poly: blob(36, 190, 14, 13, 1, 0.06), surface: 'fairway' },
    { poly: band(PATH, 9), surface: 'cinder' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: [{ x: -206, y: 20 }, { x: 186, y: 20 }, { x: 186, y: 336 }, { x: 62, y: 336 }, { x: 62, y: 150 }, { x: -30, y: 158 }, { x: -34, y: 206 }, { x: -20, y: 232 }, { x: 30, y: 246 }, { x: 61, y: 250 }, { x: 61, y: 336 }, { x: -206, y: 336 }], level: 0, look: 'sea', tide: { amp: 0.6, period: 11 } },
  ],
  terrain: [
    ...profile(-900, 900, [
      [-900, TOP],
      [-22, TOP],
      [50, 38],
      [158, LAND],
      [900, LAND],
    ]),
    { kind: 'disc', x: 0, y: -46, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the high ground on the right, falling to the green
    { kind: 'hill', x: 62, y: 172, r: 36, h: 6 },
    // the gash, and the open sea beyond the cliff on the left
    { kind: 'channel', pts: GASH, width: 50, depth: 66 },
    { kind: 'box', x0: -1400, y0: 34, x1: -42, y1: 1400, h: -10, edge: 10, op: 'set' },
    { kind: 'box', x0: 68, y0: 60, x1: 1400, y1: 1400, h: -10, edge: 10, op: 'set' },
    { kind: 'embankment', pts: [{ x: -140, y: 300 }, { x: -20, y: 296 }, { x: 40, y: 306 }, { x: 160, y: 310 }], h: [-10, -10, -10, -10], width: 44, edge: 14 },
    ...shelfGreen(GREEN, LAND + 0.5, [0.8, -0.5], 1.6, [[-42, -1, 42, 42, 0.6]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  posts: [
    ...lava([[-66, 200, 40], [-110, 130, 46], [-96, 290, 34], [104, 150, 38], [108, 230, 32]]),
    ...blackPines([[54, 202, 26], [36, 236, 26], [48, -20, 26], [-44, -60, 26], [-60, -14, 24]]),
  ],
  zones: [{ id: 'fishermenssteps', poly: band(PATH, 10) }],
  secret: { name: "The Fishermen's Steps", zone: 'fishermenssteps', hint: 'The worn path along the cliff on the right falls to the green. Land a ball on it and it runs down.' },
  flyover: [
    { x: 0, y: -80 },
    { x: 0, y: 80 },
    { x: -4, y: 150 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -46 },
    { kind: 'sign', x: 22, y: -66, rot: 0 },
    { kind: 'hangingbridge', x: -40, y: 104, rot: 1.571, scale: 116 },
    { kind: 'izulighthouse', x: 50, y: 222, rot: 0 },
    { kind: 'fishingboat', x: -330, y: 240, rot: 1.4, size: [300, 0, 0] },
    { kind: 'fishingboat', x: -520, y: 60, rot: 1.2, size: [260, 0, 0], color: '#2f6fb0' },
    { kind: 'stonelantern', x: 34, y: 212 },
  ],
};
