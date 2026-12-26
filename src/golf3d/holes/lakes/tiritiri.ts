// Hole 8, Tiritiri Matangi, the bird island in the Hauraki Gulf (par 3, 140 yd as shown): the breather before the finish
// (Dec 26, Robbie: "a couple easier 3s or 4s"). A short iron down to a green in a bowl, the birds all round it.
// The line: a short iron with backspin at the pin.
// The green: one tilt, back to front. The banks behind and to the left feed a ball in.
// The secret: the Kiwi Track. A mown path comes down the left bank to the green. Land on it and it feeds down to the pin.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const GREEN = { x: 0, y: 190, rx: 20, ry: 16 };
const TURF = 12;
const BOUNDS = { x0: -200, y0: -120, x1: 200, y1: 340 };
const LAND = isles(BOUNDS, [
  { pts: [[-20, -44], [0, -18]], w: 40, h: 34 },
  { pts: [[-22, 197], [8, 191]], w: 40, h: TURF },
  { pts: [[118, 120], [126, 200]], w: 34, h: 28 },
]);
const TRACK: V2[] = [
  { x: -46, y: 183 },
  { x: -31, y: 187 },
  { x: -17, y: 189 },
];
const traps = [greenside(GREEN, 5, 166, 11, 5, 3, 3.6, 0)];

export const tiritiri: Hole = {
  id: 'tiritiri',
  name: 'Tiritiri Matangi',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  greenFirm: 0.35,
  noCart: true,
  yards: 140,
  blurb: 'The bird island. A short iron over the water to a green in a bowl. Shh, kiwi sleeping.',
  teeTip: 'Short iron with backspin, right at it. The bank on the left feeds one in.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-8, -4]])[0],
  pins: pinsOn(GREEN, [[-8, -4], [9, -5], [-9, 7], [8, 7]]),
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
    // the banks: the left one, and one behind
    { kind: 'hill', x: -52, y: 189, r: 34, h: 6 },
    { kind: 'hill', x: 4, y: 224, r: 22, h: 3.5 },
    ...shelfGreen(GREEN, TURF + 0.6, [0.2, -0.9], 1.7, []),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-44, -48, 24], [-42, 224, 22], [40, 212, 22], [126, 210, 24], [112, 130, 22]]),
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
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'kiwisign', x: -26, y: 8, rot: 0.3 },
    { kind: 'penguins', x: 34, y: 168, rot: 1 },
    { kind: 'gannets', x: 122, y: 160, rot: 0 },
    { kind: 'dolphins', x: -80, y: 60, rot: 0.6 },
    { kind: 'yacht', x: 240, y: 320, rot: 0.9, color: '#e6392f' },
  ],
};
