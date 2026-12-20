// Hole 5, Muizenberg (par 3, 160 yd as shown), the breather. From the top of a big white dune, 60 ft down to a wide,
// soft green on the flat behind the beach, with the row of bright beach huts along the sand and the surf rolling in
// beyond. Down on the right, the fish and chips shack.
// The play: a short iron, two clubs less for the drop, at the middle of the green.
// The bail-out: short is the dune's foot, an easy chip. Long is the beach, and beyond it the sea.
// The secret: the Sandboard Run. A mown track slants down the dune face on the left, where the kids sandboard. Land
// a ball on it and it feeds down onto the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenComplex, greenside } from '../woods';
import { FYNBOS_TURF, bush, pines, profile, slope } from './common';

const TOP = 70;
const FLOOR = 8;
const GREEN = { x: 4, y: 236, rx: 30, ry: 26 };
// the sandboard run, down the left of the dune toward the green
const RUN: V2[] = [
  { x: 80, y: 180 },
  { x: 56, y: 212 },
  { x: 38, y: 228 },
].map((p) => ({ x: -p.x, y: p.y }));
const traps = [greenside(GREEN, 40, 230, 6, 8, 2, 3.0, 0)];

export const muizenberg: Hole = {
  id: 'muizenberg',
  name: 'Muizenberg',
  par: 3,
  theme: 'cape',
  tour: true,
  turf: FYNBOS_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  chipDrop: 0.7,
  greenFirm: 0.1,
  noCart: true,
  yards: 160,
  blurb: 'The breather. Off a big white dune, 60 feet down to a wide green by the beach huts. The surf is beyond.',
  teeTip: 'Two clubs less for the drop. Short is fine; long is the beach.',
  tee: { x: 0, y: 0 },
  cup: { x: 4, y: 234 },
  pins: [{ x: 4, y: 234 }, { x: 18, y: 226 }, { x: -12, y: 240 }, { x: 6, y: 248 }],
  aim: 0,
  bounds: { x0: -200, y0: -60, x1: 200, y1: 420 },
  border: [
    { x: -196, y: -56 },
    { x: 196, y: -56 },
    { x: 196, y: 416 },
    { x: -196, y: 416 },
  ],
  base: 'rough',
  regions: [
    { poly: rect(-14, -14, 14, 14), surface: 'fairway' },
    // the white face of the dune below the tee
    { poly: rect(-200, 24, 200, 110), surface: 'sand' },
    // the apron in front of the green
    { poly: blob(4, 180, 40, 22, 1, 0.06), surface: 'fairway' },
    { poly: band(RUN, 9), surface: 'fairway' },
    // the beach, behind the green to the water
    { poly: rect(-200, 290, 200, 420), surface: 'sand' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  // False Bay: wet is a penalty
  water: [{ poly: rect(-196, 340, 196, 416), level: 0, look: 'sea', tide: { amp: 0.5, period: 12 } }],
  drop: { x: 4, y: 176 },
  terrain: [
    // straight down the dune's face to the flat behind the beach, then the beach down to the water
    ...profile(-200, 200, [
      [-60, TOP],
      [24, TOP],
      [110, FLOOR + 4],
      [160, FLOOR],
      [290, FLOOR],
      [340, 0.5],
      [420, -6],
    ]),
    { kind: 'disc', x: 0, y: 0, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    // the dune's shoulder on the left, falling to the green: the sandboard run comes down it
    { kind: 'hill', x: 110, y: 200, r: 70, h: 12 },
    { kind: 'hill', x: 78, y: 206, r: 44, h: 6 },
    { kind: 'hill', x: -110, y: 200, r: 70, h: 12 },
    { kind: 'hill', x: -78, y: 206, r: 44, h: 6 },
    ...greenComplex(GREEN, FLOOR + 0.4, { lift: 0.2, edge: 14, tilt: slope(GREEN, 14, [-0.5, -0.8], 1.2), rolls: [[10, -6, 10, 0.25], [-11, 7, 9, -0.2]] }),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...bush([[-40, 10], [44, -10], [-150, 120], [140, 140], [-170, 40], [170, 60]]),
    ...pines([{ x: -190, y: -40 }, { x: -190, y: 200 }], 28, 'mu-l', 1),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'sandboard', poly: band(RUN, 9) }],
  secret: { name: 'The Sandboard Run', zone: 'sandboard', hint: 'A mown track slants down the dune on the left, where the kids sandboard. Land a ball on it and it feeds down onto the green.' },
  // the fish and chips shack, down on the right: tap it between shots
  apres: { x: 150, y: 250 },
  flyover: [
    { x: 0, y: -30 },
    { x: 0, y: 100 },
    { x: 0, y: 180 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 0 },
    { kind: 'sign', x: 22, y: -12, rot: 0 },
    // the beach huts along the sand behind the green
    { kind: 'beachhuts', x: -60, y: 310, rot: 3.1416, size: [10, 0, 0] },
    { kind: 'beachhuts', x: 110, y: 314, rot: 3.1416, size: [4, 3, 0] },
    { kind: 'fishshack', x: 150, y: 250, rot: -1.9 },
    // the harbour's boats out on the bay, and a surfer or two
    { kind: 'fishingboat', x: -120, y: 520, rot: 0.3 },
    { kind: 'fishingboat', x: 60, y: 600, rot: -0.4 },
    { kind: 'fishingboat', x: 220, y: 700, rot: 0.1, size: [300, 0, 0] },
    { kind: 'kitesurfer', x: 0, y: 460, rot: 0, size: [380, 0, 0] },
  ],
};
