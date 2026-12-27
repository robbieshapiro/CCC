// Hole 3, The Hot Spring (par 3, 185 yd as shown). Over a gorge with the hot river steaming in the bottom of it, to a
// green on the terrace of an old inn, with bathing pools along its right.
// The play: a full long iron at the middle.
// The bail-out: left. Short is the gorge and right is the bath: both a penalty.
// The secret: the Garden Bank. The moss bank left of the green is mown. Land one on it and it rolls down to the pin.
// And somebody has left sake warming at the little bath house.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { IZU, blackPines, cedars, cherries, edgeOf, lava, pinsOn, profile, sandRound, shelfGreen } from './common';

const TOP = 42;
const LAND = 22;
const GREEN = { x: 2, y: 222, rx: 17, ry: 14 };
const BOUNDS = { x0: -200, y0: -120, x1: 200, y1: 380 };
const GORGE: V2[] = [
  { x: -400, y: 140 },
  { x: -70, y: 152 },
  { x: 60, y: 149 },
  { x: 400, y: 160 },
];
const BATH = { x: 45, y: 228, rx: 17, ry: 32 };
const BANK: V2[] = [
  { x: -66, y: 206 },
  { x: -44, y: 216 },
  { x: -24, y: 222 },
];
const traps = sandRound(GREEN, [[5, 14, 6], [180, 13, 5], [-135, 8, 5]]);

export const hotspring: Hole = {
  ...IZU,
  id: 'hotspring',
  name: 'The Hot Spring',
  par: 3,
  greenFirm: 0.6,
  noCart: true,
  yards: 185,
  blurb: 'Over the steaming gorge to the terrace of an old inn. The bath is on the right, and it is occupied.',
  teeTip: 'A full long iron. Miss left. Short and right are both hot water.',
  tee: { x: 0, y: -32 },
  cup: pinsOn(GREEN, [[8, -4]])[0],
  pins: pinsOn(GREEN, [[8, -4], [-7, -5], [-8, 5], [7, 6]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  regions: [
    { poly: rect(-14, -46, 14, -18), surface: 'fairway' },
    { poly: band(GORGE, 32), surface: 'rock' },
    { poly: blob(-46, 202, 19, 14, 1, 0.06), surface: 'fairway' },
    { poly: band(BANK, 11), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: [
    { poly: band(GORGE, 26), level: -8, look: 'lake' },
    { poly: blob(BATH.x, BATH.y, BATH.rx, BATH.ry, 5, 0.1), level: LAND - 1, look: 'lake' },
  ],
  drop: { x: -46, y: 200 },
  terrain: [
    ...profile(-900, 900, [
      [-900, TOP],
      [-10, TOP],
      [90, 30],
      [176, LAND],
      [260, LAND],
      [380, LAND + 22],
      [900, LAND + 90],
    ]),
    { kind: 'disc', x: 0, y: -32, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    { kind: 'channel', pts: GORGE, width: 42, depth: 56 },
    // the garden bank on the left, falling to the green
    { kind: 'hill', x: -84, y: 218, r: 52, h: 9 },
    ...shelfGreen(GREEN, LAND + 0.5, [0.7, -0.7], 1.7, [[-42, -42, -1, 42, 0.6]]),
    ...traps.flatMap((t) => t.pieces),
    // the bath's bed
    ...[-19, -7, 7, 19].map((d) => ({ kind: 'disc' as const, x: BATH.x, y: BATH.y + d, r: 13, h: LAND - 4, edge: 4, op: 'set' as const })),
  ],
  posts: [
    ...lava([[74, 180, 6], [80, 224, 6], [76, 256, 8], [52, 262, 6], [-120, 160, 12], [110, 176, 11]]),
    ...cherries([[-100, 262, 22], [-74, 276, 24], [100, 262, 22], [56, 20, 21], [-54, 10, 22]]),
    ...blackPines([[-128, 206, 28], [116, 226, 30], [-90, -50, 28]]),
    ...cedars([[-40, 320, 50], [-10, 332, 54], [30, 326, 48], [150, 290, 52], [-150, 300, 52]]),
  ],
  zones: [{ id: 'gardenbank', poly: band(BANK, 12) }],
  secret: { name: 'The Garden Bank', zone: 'gardenbank', hint: 'The moss bank left of the green is mown short. Land one on it and it rolls down onto the putting surface.' },
  // the bath house: tap it between shots for a tray
  apres: { x: 116, y: 262 },
  flyover: [
    { x: 0, y: -56 },
    { x: 0, y: 110 },
    { x: 0, y: 180 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -32 },
    { kind: 'sign', x: 22, y: -44, rot: 0 },
    { kind: 'capybaras', x: BATH.x + 1, y: BATH.y, size: [22, 46, 0] },
    { kind: 'steam', x: BATH.x, y: BATH.y, size: [26, 60, 0] },
    { kind: 'steam', x: -60, y: 134, size: [120, 20, 0] },
    { kind: 'steam', x: 80, y: 141, size: [120, 20, 0] },
    { kind: 'bathhouse', x: 116, y: 262, rot: -0.5 },
    { kind: 'ryokan', x: -96, y: 326, rot: 0.35 },
    { kind: 'stonelantern', x: -30, y: 254 },
    { kind: 'monkeys', x: 92, y: 206, rot: -1 },
  ],
};
