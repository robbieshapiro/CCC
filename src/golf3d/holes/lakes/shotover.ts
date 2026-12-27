// Hole 4, Te Whanganui-a-Hei, Cathedral Cove (par 5, 655 yd as shown), a dogleg left through the islands. Off a cliff
// 56 ft above the sea to one of two islands side by side, then over more water to the green, the cove's great cream arch
// off to the right.
// The bold line: a driver left over the channel to the far island, 54 ft of grass. From its end the green is one
// nuked driver away.
// The safe line: the longer island straight ahead, a second onto the next one, and an iron: three shots.
// The green (Dec 23): three shelves, the front, then up to the back left, then up again to the back right.
// The second fairway (Dec 26, Robbie: it lay sideways across the gap): straight on, 100 ft of run, toward the green.
// The secret: Gemstone Bay. Low tide leaves a bar of hard sand off its end, pointing at the green. Run a ball out along
// it and you have a short pitch in.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, bush, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 70;
const GREEN = { x: -128, y: 882, rx: 20, ry: 18 };
const BOUNDS = { x0: -280, y0: -100, x1: 240, y1: 1040 };
const LAND = isles(BOUNDS, [
  { pts: [[16, -44], [0, -18]], w: 40, h: TOP },
  // the long island: the safe landing
  { pts: [[28, 302], [30, 400], [16, 504]], w: 44, h: [15, 13] },
  // the far island: a second fairway over the channel, with the green in reach from its end
  { pts: [[-116, 326], [-114, 420]], w: 42, h: [17, 16] },
  // the second fairway: long and straight, running at the green
  { pts: [[-32, 604], [-70, 704]], w: 38, h: [14, 12.5] },
  // the green's
  { pts: [[-112, 858], [-132, 892]], w: 41, h: 13 },
  { pts: [[176, 330], [186, 400]], w: 46, h: 30 },
  { pts: [[-216, 590], [-220, 650]], w: 34, h: 26 },
]);
// the spit: a bar of hard sand off its end, bare at low tide
const SPIT: V2[] = [
  { x: -72, y: 712 },
  { x: -84, y: 748 },
  { x: -98, y: 790 },
];
const traps = [greenside(GREEN, -134, 907, 11, 6, 3, 4, 0.1), greenside(GREEN, -153, 868, 7, 8, 5, 4, 0)];

// Nothing grows on the far island's fairway, across the front of the long island or in front of the green (Dec 27,
// Robbie): those trees stand on the rims and further back now
const clearOf = (p: V2) => Math.hypot((p.x + 115) / 33, (p.y - 373) / 80) > 1 && !(p.y > 800 && p.y < 870 && Math.abs(p.x + 116) < 28) && !(p.y < 335 && Math.abs(p.x - 28) < 60);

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
  chipDrop: 0.7,
  greenFirm: 0.6,
  yards: 655,
  blurb: 'Cathedral Cove. Off the cliff to two islands side by side. The far one on the left is the only way to reach in two. Three shelves up there.',
  teeTip: 'Left over the channel, then a nuke, to go for it in two. Three good ones over the islands if not.',
  tee: { x: 0, y: 0 },
  cup: pinsOn(GREEN, [[-9, 8]])[0],
  pins: pinsOn(GREEN, [[-6, -10], [6, -10], [-9, 8], [11, 9]]),
  aim: 0.06,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    { poly: band([{ x: 28, y: 276 }, { x: 30, y: 400 }, { x: 16, y: 530 }], 28), surface: 'fairway' },
    { poly: blob(-115, 373, 28, 76, 2, 0.05), surface: 'fairway' },
    { poly: band([{ x: -26, y: 588 }, { x: -76, y: 720 }], 25), surface: 'fairway' },
    { poly: band(SPIT, 9), surface: 'path' },
    { poly: blob(-110, 851, 16, 12, 4, 0.06), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drops: [{ x: 28, y: 306 }, { x: -114, y: 350 }, { x: -46, y: 640 }, { x: 18, y: 490 }],
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // rollers in the landing
    { kind: 'hill', x: 30, y: 380, r: 28, h: 1.2 },
    { kind: 'hill', x: 20, y: 470, r: 24, h: 1 },
    { kind: 'embankment', pts: SPIT, h: [12.8, 9, 5], width: 11, edge: 8 },
    { kind: 'channel', pts: SPIT, width: 9, depth: 0.7 },
    ...shelfGreen(GREEN, 13.7, [0.6, -0.8], 1.5, [[-40, -3, 40, 40, 0.65], [3, 2, 40, 40, 0.55]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[24, 400, 44], [-115, 380, 40], [-54, 660, 36], [-122, 878, 38], [181, 364, 42], [-218, 620, 30], [22, 330, 42]], 26, 'shotover', [{ pts: [{ x: 28, y: 276 }, { x: 30, y: 400 }, { x: 16, y: 530 }], half: 29 }, { pts: [{ x: -26, y: 588 }, { x: -76, y: 720 }], half: 26 }, { pts: SPIT, half: 10 }, { pts: [GREEN], half: 30 }], 5).filter(clearOf),
    ...pohutukawas([[40, -34, 26], [66, 474, 24], [-146, 440, 24], [-168, 910, 26], [-96, 924, 24], [156, 330, 26], [-147, 412, 24], [-147, 344, 25], [-132, 927, 26], [-168, 886, 24], [-14, 446, 24], [63, 439, 23]]),
    ...stacks([[-60, 190, 46], [100, 230, 38], [-250, 440, 44], [60, 780, 50]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'island', poly: band([{ x: -82, y: 742 }, { x: -98, y: 790 }], 9) }],
  secret: { name: 'Gemstone Bay', zone: 'island', hint: 'Low tide leaves a bar of hard sand off the end of the second fairway, pointing at the green. Run one out along it for a flick in.' },
  flyover: [
    { x: 0, y: -24 },
    { x: -30, y: 400 },
    { x: -60, y: 680 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'falls', x: -330, y: 560, rot: 0.75, scale: 150 },
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    { kind: 'woolshed', x: 194, y: 384, rot: -0.9 },
    { kind: 'cove', x: 180, y: 932, rot: -0.5 },
    { kind: 'furseals', x: 70, y: 710, rot: 0.3 },
    { kind: 'jetboat', x: 108, y: 440, rot: 1.6, size: [240, 0, 0] },
    { kind: 'whale', x: -420, y: 760, rot: 0.6 },
    { kind: 'dolphins', x: -46, y: 300, rot: 1.5 },
    { kind: 'yacht', x: 330, y: 620, rot: 1.2, color: '#ffb627' },
  ],
};
