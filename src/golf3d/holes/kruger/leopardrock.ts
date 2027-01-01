// Hole 4, Leopard Rock (par 4, 340 yd as shown), the hard one: a dogleg left round a gorge and 48 ft up a koppie, to a
// cupcake green on a shelf near the top.
// The play: a driver or a wood out to the right, up the snaking fairway to the terrace, then an iron up the hill with a
// club more than it looks. Short of the green comes back down 40 ft.
// The bold line: straight at the flag, over the corner of the gorge. It has to be all of a driver.
// The trouble: all down the left is the lip of the gorge, out of bounds. Right is boulders. Over the green is sand.
// The secret: the Leopard's Ledge. A smooth shelf of granite runs up the right of the hill. A low one along it climbs to
// the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, SIDE, acacias, cupcake, koppies, mounds, pinsOn, profile, scrub, thorns, walker, winding } from './common';

const GREEN = { x: -2, y: 462, rx: 16, ry: 12.5 };
const TOP = 60;
const BOUNDS = { x0: -230, y0: -126, x1: 190, y1: 630 };
// the lip of the gorge, down the left
const LIP: V2[] = [
  { x: -96, y: -122 },
  { x: -80, y: 120 },
  { x: -22, y: 196 },
  { x: 6, y: 260 },
  { x: 8, y: 330 },
  { x: -12, y: 380 },
  { x: -29, y: 420 },
  { x: -29, y: 496 },
  { x: -70, y: 626 },
];
const LEDGE: V2[] = [
  { x: 58, y: 340 },
  { x: 64, y: 384 },
  { x: 54, y: 418 },
  { x: 38, y: 446 },
  { x: 17, y: 460 },
];
// the fairway, snaking up between the gorge and the boulders
const LINE: V2[] = [
  { x: -6, y: 120 },
  { x: 26, y: 170 },
  { x: 26, y: 216 },
  { x: 46, y: 262 },
  { x: 32, y: 312 },
  { x: 34, y: 362 },
];
const cake = cupcake(GREEN, TOP, 4.4, [0.1, -1], 1, [[-40, 1, 40, 40, 0.4]], 5);
const traps = [greenside(GREEN, -2, 496, 17, 6, 3, 3.8, 0, SIDE - 2), greenside(GREEN, -2, 428, 15, 5.5, 4, 3.8, 0, SIDE - 2)];
const cross = bunker(62, 296, 8, 15, 2, 3.2, 0);
const left = bunker(12, 322, 6, 14, 4, 3.2, 0);

export const leopardrock: Hole = {
  ...BUSH,
  id: 'leopardrock',
  name: 'Leopard Rock',
  par: 4,
  yards: 339,
  blurb: 'Round the gorge and up the koppie. Left is over the edge. Come up short of the green and it rolls all the way back.',
  teeTip: 'Aim right, away from the gorge. Take a club more than you think for the second.',
  tee: { x: 0, y: 2 },
  cup: pinsOn(GREEN, [[-9, 4]])[0],
  pins: pinsOn(GREEN, [[-10, -4], [-3, 7], [-9, 4], [10, 5]]),
  aim: 0.1,
  bounds: BOUNDS,
  border: [...LIP, { x: 186, y: 626 }, { x: 186, y: -122 }],
  islandGreen: true, // (a ledge: the gorge is on its left by design. Right and behind are level)
  base: 'rough',
  outside: '#a5805e',
  regions: [
    { poly: rect(-13, -11, 13, 15), surface: 'fairway' },
    { poly: band(winding(LINE), 13.5), surface: 'fairway' },
    // the false front, mown tight
    { poly: blob(8, 408, 26, 18, 2, 0.05), surface: 'fairway' },
    cake.regions[0],
    { poly: band(LEDGE, 8), surface: 'path' },
    ...cake.regions.slice(1),
    cross.region,
    left.region,
    ...traps.map((t) => t.region),
  ],
  water: [],
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 14],
      [130, 15],
      [200, 23],
      [286, 37],
      // the terrace a good drive stops on
      [352, 41],
      [392, 47],
      [444, TOP - 0.6],
      [520, TOP],
      [630, TOP + 14],
    ]),
    { kind: 'disc', x: 0, y: 2, r: 16, h: 17, edge: 8, op: 'set' },
    // the koppie's shoulder on the right
    { kind: 'hill', x: 130, y: 360, r: 110, h: 24 },
    { kind: 'hill', x: 36, y: 230, r: 24, h: 1.3 },
    { kind: 'disc', x: 20, y: 478, r: 46, h: TOP - 0.4, edge: 30, op: 'set' },
    ...cake.pieces,
    ...traps.flatMap((t) => t.pieces),
    ...cross.pieces,
    ...left.pieces,
    { kind: 'embankment', pts: LEDGE, h: [42, 47, 56, 61, TOP + 4.8], width: 9, edge: 9 },
    { kind: 'channel', pts: LEDGE, width: 8, depth: 0.7 },
    // the gorge
    { kind: 'embankment', pts: LIP.map((p) => ({ x: p.x - 126, y: p.y })), h: LIP.map(() => -26), width: 112, edge: 14 },
  ],
  walls: [],
  posts: [
    ...koppies([[82, 232, 18], [90, 290, 14], [88, 334, 20], [96, 384, 24], [78, 496, 20], [34, 536, 14], [88, 440, 16]]),
    ...thorns([{ x: 54, y: 50 }, { x: 60, y: 190 }], 36, 'lr-r', -1, 2),
    ...acacias([[-52, 110, 26], [-24, 546, 24], [100, 490, 26]]),
    ...scrub([[60, 218], [38, 398], [62, 470]]),
    ...mounds([[-8, 176, 7]]),
  ],
  movers: [walker('warthog-1', 'warthog', 26, 386, 24, 7, 15, 0, 0), walker('warthog-2', 'warthog', 26, 386, 24, 7, 15, 0.93, 0, 0.8), walker('warthog-3', 'warthog', 26, 386, 24, 7, 15, 0.87, 0, 0.6)],
  pushes: [],
  zones: [{ id: 'ledge', poly: band(LEDGE, 8) }],
  secret: { name: 'The Leopard’s Ledge', zone: 'ledge', hint: 'A smooth shelf of granite climbs the right of the hill to the green. Run a low one up it.' },
  flyover: [{ x: 0, y: -30 }, { x: 20, y: 200 }, { x: 36, y: 350 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: 2 },
    { kind: 'sign', x: 22, y: -18, rot: 0 },
    { kind: 'crossing', x: -20, y: 4, label: 'LOOK UP|Leopard' },
    { kind: 'leopardrock', x: 54, y: 502, rot: 3.6 },
    { kind: 'baboon', x: 74, y: 300, rot: 2.4 },
    { kind: 'baboon', x: 68, y: 312, rot: 3.4 },
    { kind: 'baboon', x: 98, y: 412, rot: 2 },
    { kind: 'beasts', label: 'rhino', x: 120, y: 90, rot: 2.6, size: [2, 24, 0] },
    { kind: 'beasts', label: 'zebra', x: 134, y: 190, rot: 3.4, size: [5, 40, 0] },
  ],
};
