// Hole 8, Tiritiri Matangi, the bird island in the Hauraki Gulf (par 3, 140 yd as shown): the breather before the finish
// (Dec 26, Robbie: "a couple easier 3s or 4s"). A short iron down to a small green, the birds all round it.
// Tighter since Dec 26 (Robbie: -14 in practice): a smaller green in two shelves, pins by its edges, sand short and right.
// The line: a short iron with backspin at the pin.
// The green: two shelves side by side, the right one a step up. The bank on the left still feeds a ball in.
// The secret: the Kiwi Track. A mown path comes down the left bank to the green. Land on it and it feeds down to the pin.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const GREEN = { x: 0, y: 190, rx: 17, ry: 13 };
const TURF = 12;
const BOUNDS = { x0: -200, y0: -120, x1: 200, y1: 340 };
const LAND = isles(BOUNDS, [
  { pts: [[-20, -44], [0, -18]], w: 40, h: 34 },
  { pts: [[-30, 193], [4, 191]], w: 28, h: TURF },
  { pts: [[118, 120], [126, 200]], w: 34, h: 28 },
]);
const TRACK: V2[] = [
  { x: -46, y: 183 },
  { x: -31, y: 187 },
  { x: -17, y: 189 },
];
const traps = [greenside(GREEN, 2, 171, 12, 4.5, 3, 4, 0), greenside(GREEN, 21.5, 194, 4, 9, 5, 3.4, 0.1)];

export const tiritiri: Hole = {
  id: 'tiritiri',
  name: 'Tiritiri Matangi',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  greenFirm: 0.65,
  noCart: true,
  yards: 140,
  blurb: 'The bird island. A short iron over the water to a small green, sand short and right, the sea all round. Shh, kiwi sleeping.',
  teeTip: 'Short iron with backspin, right at it. The bank on the left feeds one in.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-7, -6]])[0],
  pins: pinsOn(GREEN, [[-7, -6], [11, -3], [-10, 4], [9, 6]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band(TRACK, 9), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drop: { x: -38, y: 185 },
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: 35, edge: 8, op: 'set' },
    // the bank on the left
    { kind: 'hill', x: -52, y: 189, r: 34, h: 4 },
    ...shelfGreen(GREEN, TURF + 0.6, [0.5, -0.8], 2, [[-2, -36, 40, 36, 0.7]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[-26, -40, 34], [122, 160, 30], [-28, 194, 24]], 20, 'tiritiri', [{ pts: TRACK, half: 10 }, { pts: [{ x: 0, y: 0 }, GREEN], half: 22 }], 5),
    ...pohutukawas([[-44, -48, 24], [-46, 211, 20], [20, 213, 18], [126, 210, 24], [112, 130, 22]]),
    ...stacks([[-90, 90, 34], [70, 275, 40]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'kiwitrack', poly: band(TRACK, 9) }],
  secret: { name: 'The Kiwi Track', zone: 'kiwitrack', hint: 'A mown path comes down the bank on the left. Land a ball on it and it feeds onto the green.' },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 80 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'falls', x: -66, y: 400, rot: 0.15, scale: 110 },
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'kiwisign', x: -26, y: 8, rot: 0.3 },
    { kind: 'penguins', x: -34, y: 172, rot: 1 },
    { kind: 'gannets', x: 122, y: 160, rot: 0 },
    { kind: 'dolphins', x: -80, y: 60, rot: 0.6 },
    { kind: 'yacht', x: 240, y: 320, rot: 0.9, color: '#e6392f' },
  ],
};
