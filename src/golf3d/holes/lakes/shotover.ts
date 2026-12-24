// Hole 3, Te Whanganui-a-Hei, Cathedral Cove (par 5, 570 yd as shown), a dogleg left through the islands. Off a cliff
// 56 ft above the sea to one of two islands side by side, then over more water to the green, the cove's great cream arch
// off to the right.
// The bold line: a driver left over the channel to the far island, 54 ft of grass. From its end the green is one big
// shot away.
// The safe line: the longer island straight ahead, a second to its end or onto the little one, and an iron: three shots.
// The green (Dec 23): three shelves, the front, then up to the back left, then up again to the back right.
// The secret: Gemstone Bay. A sliver of an island, mown down its middle, lies across the gap, pointing at the green.
// Land your second on it and you have a short pitch in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, edgeOf, isles, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 70;
const GREEN = { x: -128, y: 770, rx: 23, ry: 20 };
const BOUNDS = { x0: -280, y0: -100, x1: 240, y1: 920 };
const LAND = isles(BOUNDS, [
  { pts: [[16, -44], [0, -18]], w: 40, h: TOP },
  // the long island: the safe landing
  { pts: [[28, 302], [30, 400], [16, 504]], w: 53, h: [15, 13] },
  // the far island: a second fairway over the channel, with the green in reach from its end
  { pts: [[-116, 336], [-114, 490]], w: 47, h: [17, 16] },
  // the sliver between them and the green
  { pts: [[40, 596], [-20, 618], [-96, 636]], w: 22, h: 12 },
  // the green's
  { pts: [[-112, 746], [-132, 780]], w: 54, h: 13 },
  { pts: [[176, 330], [186, 400]], w: 46, h: 30 },
  { pts: [[-216, 560], [-220, 620]], w: 34, h: 26 },
]);
const ISLAND: V2[] = [
  { x: 40, y: 596 },
  { x: -20, y: 618 },
  { x: -96, y: 636 },
];
const traps = [greenside(GREEN, -136, 804, 12, 6, 3, 4, 0.1), greenside(GREEN, -160, 752, 7, 8, 5, 4, 0)];

export const shotover: Hole = {
  id: 'shotover',
  name: 'Te Whanganui-a-Hei',
  par: 5,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.44,
  yards: 570,
  blurb: 'Cathedral Cove. Off the cliff to two islands side by side. The far one on the left brings the green in reach. Three shelves up there.',
  teeTip: 'Left over the channel to go for it in two. The long island straight ahead if not.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-11, 10]])[0],
  pins: pinsOn(GREEN, [[-8, -12], [8, -12], [-11, 10], [14, 11]]),
  aim: 0.06,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band([{ x: 28, y: 276 }, { x: 30, y: 400 }, { x: 16, y: 530 }], 36), surface: 'fairway' },
    { poly: blob(-115, 414, 32, 108, 2, 0.05), surface: 'fairway' },
    { poly: band(ISLAND, 12), surface: 'fairway' },
    { poly: blob(-108, 738, 20, 16, 4, 0.06), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 28, y: 306 }, { x: -114, y: 350 }, { x: -14, y: 616 }, { x: 18, y: 490 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // rollers in the landing
    { kind: 'hill', x: 30, y: 380, r: 28, h: 1.2 },
    { kind: 'hill', x: 20, y: 470, r: 24, h: 1 },
    ...shelfGreen(GREEN, 13.7, [0.6, -0.8], 1, [[-40, -3, 40, 40, 0.65], [3, 2, 40, 40, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[40, -34, 26], [66, 474, 24], [-150, 498, 24], [-172, 804, 26], [-94, 820, 24], [156, 330, 26]]),
    ...stacks([[-60, 190, 46], [100, 230, 38], [-250, 440, 44], [60, 720, 50]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'island', poly: band(ISLAND, 12) }],
  secret: { name: 'Gemstone Bay', zone: 'island', hint: 'A sliver of an island, mown down its middle, lies across the gap, pointing at the green. Land your second there.' },
  flyover: [
    { x: 0, y: -24 },
    { x: -30, y: 400 },
    { x: -60, y: 620 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'woolshed', x: 194, y: 384, rot: -0.9 },
    { kind: 'cove', x: 180, y: 860, rot: -0.5 },
    { kind: 'furseals', x: 66, y: 650, rot: 0.3 },
    { kind: 'jetboat', x: 108, y: 440, rot: 1.6, size: [240, 0, 0] },
    { kind: 'whale', x: -420, y: 760, rot: 0.6 },
    { kind: 'dolphins', x: -46, y: 300, rot: 1.5 },
    { kind: 'yacht', x: 330, y: 620, rot: 1.2, color: '#ffb627' },
  ],
};
