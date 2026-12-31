// Hole 5, Crocodile Island (par 3, 155 yd as shown; "the Waterhole" until Dec 31, when Robbie asked for a green
// "surrounded by hundreds of crocodiles on all sides so if you're off you're in the water"): an iron down to an island in
// the waterhole, with 260 crocodiles circling it.
// The play: an iron at the fat of the green, whatever the pin. It's in two halves, the right one a step up.
// The trouble: off the green is off the island. The bank is shaved, so a ball that trickles over keeps going, and a
// crocodile comes up and takes it (safari.ts, 'crocs').
// The bail-out: there isn't one. The drop is always on the near bank, a full wedge from the middle, even off the back.
// Hidden: a sundowner is laid out under the thorn tree right of the tee. Tap it.
import { blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { BUSH, acacias, cupcake, edgeOf, koppies, mounds, pinsOn, profile, scrub, thorns, walker } from './common';

const GREEN = { x: 4, y: 206, rx: 14, ry: 11 };
const BASE = 12.5;
const LEVEL = 7;
const BOUNDS = { x0: -190, y0: -104, x1: 190, y1: 340 };
// all the way round it
const POOL: V2[] = blob(0, 214, 128, 80, 2, 0.05);
const cake = cupcake(GREEN, BASE, 0, [-0.8, -0.6], 1, [[6, -40, 40, 40, 0.5]], 1, false, 1.5);

export const thewaterhole: Hole = {
  ...BUSH,
  id: 'thewaterhole',
  name: 'Crocodile Island',
  par: 3,
  yards: 155,
  blurb: 'Down the hill to an island green. Miss it and you’re in the water, and they’re hungry.',
  teeTip: 'Aim at the middle, whatever the pin. There’s no dry miss.',
  tee: { x: 0, y: -10 },
  cup: pinsOn(GREEN, [[7, -3]])[0],
  pins: pinsOn(GREEN, [[-7, -3], [7, -3], [-5, 4], [6, 4]]),
  aim: 0.04,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  islandGreen: true,
  base: 'rough',
  regions: [
    { poly: rect(-13, -23, 13, 3), surface: 'fairway' },
    { poly: blob(26, 120, 14, 9, 2, 0.06), surface: 'fairway' },
    ...cake.regions,
  ],
  water: [{ poly: POOL, level: LEVEL, look: 'lake' }],
  drop: { x: 24, y: 125 },
  dropAcross: true,
  apres: { x: 62, y: 40 },
  terrain: [
    ...profile(BOUNDS.x0, BOUNDS.x1, [
      [-90, 58],
      [8, 57],
      [40, 34],
      [100, 11],
      [204, 10],
      [250, 11],
      [340, 19],
    ]),
    { kind: 'disc', x: 0, y: -10, r: 15, h: 58, edge: 8, op: 'set' },
    { kind: 'disc', x: 62, y: 40, r: 18, h: 36, edge: 12, op: 'set' },
    { kind: 'pond', poly: POOL, h: 0, edge: 6, op: 'set' },
    ...cake.pieces,
  ],
  walls: [],
  posts: [
    ...thorns([{ x: 134, y: 110 }, { x: 146, y: 240 }, { x: 70, y: 310 }], 34, 'wh', -1, 2),
    ...acacias([[80, 26, 28], [-58, 60, 26], [128, 286, 25]]),
    ...scrub([[-34, 104], [72, 100], [100, 290], [34, 306]]),
    ...koppies([[-160, 110, 16], [160, 270, 18]]),
    ...mounds([[-60, 100, 8]]),
  ],
  movers: [walker('warthog-1', 'warthog', 14, 94, 46, 8, 26, 0, 0.1), walker('warthog-2', 'warthog', 14, 94, 46, 8, 26, 0.95, 0.1, 0.7)],
  pushes: [],
  zones: [],
  secret: { name: '', zone: '', hint: '' },
  flyover: [{ x: 0, y: -34 }, { x: -10, y: 80 }, { x: 0, y: 130 }, { x: GREEN.x, y: GREEN.y }],
  decor: [
    { kind: 'teebox', x: 0, y: -10 },
    { kind: 'sign', x: 22, y: -22, rot: 0 },
    { kind: 'crossing', x: -20, y: -2, label: 'NO SWIMMING|Crocodiles' },
    { kind: 'sundowner', x: 62, y: 40, rot: -0.8 },
    { kind: 'beasts', label: 'zebra', x: -40, y: 316, rot: 4.8, size: [6, 30, 0] },
    { kind: 'beasts', label: 'giraffe', x: -130, y: 296, rot: 5.4, size: [2, 24, 0] },
    { kind: 'beasts', label: 'elephant', x: -156, y: 206, rot: 0, size: [2, 26, 0] },
    { kind: 'beasts', label: 'calf', x: -142, y: 236, rot: 5.8 },
    { kind: 'beasts', label: 'rhino', x: -112, y: 110, rot: 1.4 },
    { kind: 'beasts', label: 'impala', x: 158, y: 180, rot: 3.2, size: [5, 26, 0] },
    { kind: 'crocs', x: GREEN.x, y: GREEN.y, size: [260, GREEN.rx + 12, GREEN.ry + 12] },
    { kind: 'beasts', label: 'crocodile', x: 66, y: 134, rot: 1.2 },
    { kind: 'beasts', label: 'crocodile', x: -20, y: 128, rot: 1.9 },
    { kind: 'baobab', x: -168, y: 300, scale: 44 },
  ],
};
