// Hole 4, Leopard Rock (par 4, 460 yd as shown), the hard one: 58 ft up a koppie to a green on a shelf near the top.
// The play: a driver up the gut between the boulders onto the terrace, then a mid iron up the hill with a club more than
// it looks. Short of the green comes back down 40 ft.
// The trouble: the left edge is the lip of a gorge, out of bounds. Right is boulders. Over the green is sand.
// The bail-out: the right of the green, on the bank, which feeds a ball gently down.
// The secret: the Leopard's Ledge. A smooth shelf of granite runs up the right of the hill. A low one along it climbs to
// the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { bunker, greenside } from '../woods';
import { BUSH, acacias, koppies, mounds, pinsOn, profile, scrub, shelfGreen, thorns, walker } from './common';

const GREEN = { x: 2, y: 588, rx: 20, ry: 13 };
const TOP = 72;
const BOUNDS = { x0: -230, y0: -126, x1: 190, y1: 710 };
// the lip of the gorge, down the left
const LIP: V2[] = [
  { x: -96, y: -122 },
  { x: -80, y: 160 },
  { x: -34, y: 280 },
  { x: -31, y: 430 },
  { x: -24, y: 588 },
  { x: -60, y: 706 },
];
const LEDGE: V2[] = [
  { x: 34, y: 400 },
  { x: 50, y: 460 },
  { x: 44, y: 530 },
  { x: 36, y: 560 },
  { x: 18, y: 582 },
];
const traps = [greenside(GREEN, 2, 611, 18, 5.5, 3, 3.8, 0), greenside(GREEN, 30, 594, 6, 9, 5, 4, 0), greenside(GREEN, 2, 566, 19, 5.5, 4, 4, 0)];
const cross = bunker(26, 330, 9, 14, 2, 3, 0);
const left = bunker(24, 372, 7, 12, 4, 3, 0);

export const leopardrock: Hole = {
  ...BUSH,
  id: 'leopardrock',
  name: 'Leopard Rock',
  par: 4,
  yards: 460,
  blurb: 'Straight up the koppie. Left is over the edge. Come up short of the green and it rolls all the way back.',
  teeTip: 'Driver up the middle. Take a club more than you think for the second.',
  tee: { x: 0, y: -36 },
  cup: pinsOn(GREEN, [[-13, 5]])[0],
  pins: pinsOn(GREEN, [[-13, -4], [-4, 7], [-14, 4], [12, 6]]),
  aim: 0,
  bounds: BOUNDS,
  border: [...LIP, { x: 186, y: 706 }, { x: 186, y: -122 }],
  islandGreen: true, // (a ledge: the gorge is on its left by design. Right and behind are level)
  base: 'rough',
  outside: '#a5805e',
  regions: [
    { poly: rect(-13, -49, 13, -23), surface: 'fairway' },
    { poly: band([{ x: -4, y: 196 }, { x: -6, y: 300 }, { x: -4, y: 414 }], 18), surface: 'fairway' },
    // the false front, mown tight
    { poly: blob(6, 548, 32, 22, 2, 0.05), surface: 'fairway' },
    { poly: band(LEDGE, 8), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 3, GREEN.ry + 3, 5, 0.05), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 5, 0.05), surface: 'green' },
    cross.region,
    left.region,
    ...traps.map((t) => t.region),
  ],
  water: [],
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 14],
      [150, 15],
      [230, 22],
      [330, 38],
      // the terrace a good drive stops on
      [412, 42],
      [480, 51],
      [570, TOP - 0.6],
      [626, TOP],
      [710, TOP + 14],
    ]),
    { kind: 'disc', x: 0, y: -36, r: 16, h: 17, edge: 8, op: 'set' },
    // the koppie's shoulder on the right
    { kind: 'hill', x: 130, y: 360, r: 110, h: 24 },
    { kind: 'hill', x: -6, y: 250, r: 26, h: 1.3 },
    { kind: 'disc', x: 22, y: 602, r: 46, h: TOP - 0.4, edge: 30, op: 'set' },
    ...shelfGreen(GREEN, TOP, [0.1, -1], 2.7, [[-40, 1, 40, 40, 0.8], [-40, -40, -4, 40, 0.5]]),
    ...traps.flatMap((t) => t.pieces),
    ...cross.pieces,
    ...left.pieces,
    { kind: 'embankment', pts: LEDGE, h: [44, 54, 65, 70, TOP + 0.6], width: 9, edge: 9 },
    { kind: 'channel', pts: LEDGE, width: 8, depth: 0.7 },
    // the gorge
    { kind: 'embankment', pts: LIP.map((p) => ({ x: p.x - 126, y: p.y })), h: LIP.map(() => -26), width: 112, edge: 14 },
  ],
  walls: [],
  posts: [
    ...koppies([[58, 250, 18], [72, 282, 14], [66, 350, 20], [84, 400, 24], [70, 610, 20], [34, 628, 14], [84, 500, 16]]),
    ...thorns([{ x: 54, y: 60 }, { x: 44, y: 210 }], 36, 'lr-r', -1, 2),
    ...acacias([[-48, 150, 26], [-24, 634, 24], [100, 560, 26]]),
    ...scrub([[36, 236], [30, 440], [62, 546]]),
    ...mounds([[34, 262, 7]]),
  ],
  movers: [walker('warthog-1', 'warthog', 0, 440, 40, 8, 20, 0, 0), walker('warthog-2', 'warthog', 0, 440, 40, 8, 20, 0.95, 0, 0.8), walker('warthog-3', 'warthog', 0, 440, 40, 8, 20, 0.91, 0, 0.6)],
  pushes: [],
  zones: [{ id: 'ledge', poly: band(LEDGE, 8) }],
  secret: { name: 'The Leopard’s Ledge', zone: 'ledge', hint: 'A smooth shelf of granite climbs the right of the hill to the green. Run a low one up it.' },
  flyover: [{ x: 0, y: -60 }, { x: -4, y: 240 }, { x: 0, y: 430 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -36 },
    { kind: 'sign', x: 22, y: -48, rot: 0 },
    { kind: 'crossing', x: -20, y: -26, label: 'LOOK UP|Leopard' },
    { kind: 'leopardrock', x: 50, y: 600, rot: 3.6 },
    { kind: 'baboon', x: 58, y: 300, rot: 2.4 },
    { kind: 'baboon', x: 50, y: 312, rot: 3.4 },
    { kind: 'baboon', x: 98, y: 440, rot: 2 },
    { kind: 'beasts', label: 'rhino', x: 120, y: 90, rot: 2.6, size: [2, 24, 0] },
    { kind: 'beasts', label: 'zebra', x: 134, y: 190, rot: 3.4, size: [5, 40, 0] },
  ],
};
