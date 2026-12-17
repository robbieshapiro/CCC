// Hole 5, Shell Mound (par 3, 180 yd as shown). A short iron from the shore over the salt marsh to a green on top of
// an old shell mound in the bay, the water left and behind, with the oyster boats tied up at the dock beyond.
// The play: a short iron at the middle, held against the wind. The mound's top is broad; left and long are wet.
// The bail-out: right. The crushed-shell road comes up the mound that side, for a putt or a chip.
// The secret: the Shell Road. The old road of crushed shell runs up the right of the mound, packed hard. From the foot
// of it, a firm putt runs all the way up onto the green.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { GULF_TURF, oaks, palms, slope } from './common';

const SHORE = 7;
const MOUND = 14;
// 20 by 17 (Dec 17, the Greenkeeper): was 22 by 19; members hit and hold these greens too easily
const GREEN = { x: 4, y: 206, rx: 20, ry: 17 };
// the shell road, up the right of the mound to the green
const ROAD: V2[] = [
  { x: 68, y: 96 },
  { x: 56, y: 138 },
  { x: 42, y: 170 },
  { x: 28, y: 192 },
];
// the oyster shack on the dock round the back of the mound (tap it between shots)
const APRES = { x: 128, y: 244 };
const traps = [greenside(GREEN, -32, 196, 8, 9, 1, 3.2, 0.3), greenside(GREEN, 10, 236, 12, 6, 2, 3.2, 0)];

export const shellmound: Hole = {
  id: 'shellmound',
  name: 'Shell Mound',
  par: 3,
  theme: 'florida',
  tour: true,
  turf: GULF_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.46,
  yards: 180,
  blurb: 'Short, but the bay is left and behind. A short iron over the salt marsh to a green on an old shell mound.',
  teeTip: 'A short iron at the middle. Left and long are wet.',
  tee: { x: 0, y: -40 },
  cup: { x: -6, y: 214 },
  // the middle pin moved back left toward the bay (Dec 17, the Greenkeeper)
  pins: [{ x: -6, y: 214 }, { x: -12, y: 200 }, { x: 18, y: 212 }, { x: 0, y: 220 }],
  aim: 0.02,
  bounds: { x0: -160, y0: -100, x1: 170, y1: 340 },
  border: [
    { x: -156, y: -96 },
    { x: 166, y: -96 },
    { x: 166, y: 336 },
    { x: -156, y: 336 },
  ],
  base: 'rough',
  apres: APRES,
  regions: [
    { poly: rect(-12, -52, 12, -28), surface: 'fairway' },
    { poly: band(ROAD, 5), surface: 'path' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 4, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 4, 0.06), surface: 'green' },
    { poly: blob(0, 168, 34, 10, 2, 0.06), surface: 'fairway' },
    ...traps.map((t) => t.region),
  ],
  // the bay round the mound: left and behind; the marsh in front holds a ball (thick grass, not water)
  water: [
    { poly: rect(-156, 60, -52, 336), level: 0, look: 'sea', tide: { amp: 0.3, period: 12 } },
    { poly: rect(-156, 270, 166, 336), level: 0, look: 'sea', tide: { amp: 0.3, period: 12 } },
    { poly: blob(-30, 90, 30, 18, 3, 0.15), level: 2, look: 'lake' },
  ],
  terrain: [
    { kind: 'ramp', x0: -160, y0: -100, x1: 170, y1: 340, axis: 'y', h0: SHORE, h1: 3, op: 'set' },
    { kind: 'disc', x: 0, y: -40, r: 16, h: SHORE + 1.5, edge: 8, op: 'set' },
    // the bay, dug out
    { kind: 'box', x0: -160, y0: 60, x1: -48, y1: 340, h: -8, edge: 16, op: 'add' },
    { kind: 'box', x0: -160, y0: 276, x1: 170, y1: 340, h: -6, edge: 20, op: 'add' },
    // a tidal creek through the marsh
    { kind: 'disc', x: -30, y: 90, r: 30, h: -3, edge: 10, op: 'add' },
    // the shell mound: a broad, flat top, so the green sits level in it
    { kind: 'disc', x: GREEN.x + 14, y: GREEN.y, r: 70, h: MOUND, edge: 22, op: 'set' },
    { kind: 'embankment', pts: ROAD, h: [SHORE, MOUND - 5, MOUND - 1.5, MOUND - 0.4], width: 6, edge: 8 },
    ...greenComplex(GREEN, MOUND, { lift: 0.3, edge: 16, tilt: slope(GREEN, 16, [-0.5, -0.9], 2.4), rolls: [[-9, -6, 9, 0.3], [10, 6, 8, -0.3]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...palms([{ x: -40, y: -80 }, { x: -130, y: -70 }], 22, 'm-t', 1),
    ...oaks([[-40, 250, 22], [60, 250, 20]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'shellroad', poly: band(ROAD.slice(1), 5) }],
  secret: { name: 'The Shell Road', zone: 'shellroad', hint: 'The crushed-shell road runs up the right of the mound, packed hard. From the foot of it, a firm putt runs all the way up to the green.' },
  flyover: [
    { x: 0, y: -60 },
    { x: 10, y: 100 },
    { x: 4, y: 170 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -40 },
    { kind: 'sign', x: 20, y: -52, rot: 0 },
    { kind: 'oystershack', x: APRES.x, y: APRES.y, rot: -2.4 },
    { kind: 'skiff', x: 40, y: 310, rot: 1.4 },
    { kind: 'skiff', x: -100, y: 200, rot: 0.2 },
    { kind: 'piling', x: -90, y: 120, label: 'pelican' },
    { kind: 'egret', x: -40, y: 110, rot: 2.2 },
  ],
};
