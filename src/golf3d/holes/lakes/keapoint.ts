// Hole 2, Motukokako, the Hole in the Rock (par 3, 190 yd as shown). From one island across the channel to a green on
// another, a deep bunker across its front and cliffs all round. The great rock with the hole through it stands behind,
// and the boats go through.
// The green (Dec 23): two shelves, side by side, the right one a step up.
// The bold line: a long iron with backspin, all carry, onto the pin's shelf.
// The safe line: the islet short right, then a pitch across the green.
// The secret: the Boat Ramp. A mown strip runs from the islet down over the rocks to the front-right of the green. Land
// a low iron on it and it runs on to the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { LAKES_WIND, TUSSOCK_TURF, edgeOf, isles, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 32;
const TURF = 11;
const GREEN = { x: 2, y: 262, rx: 21, ry: 17 };
const BOUNDS = { x0: -200, y0: -120, x1: 200, y1: 400 };
const LAND = isles(BOUNDS, [
  { pts: [[-26, -30], [0, -4]], w: 40, h: TOP },
  { pts: [[-6, 258], [10, 270]], w: 44, h: TURF },
  // the islet short right, for the safe shot
  { pts: [[68, 146], [64, 200]], w: 32, h: 12.5 },
  { pts: [[-140, 150], [-130, 200]], w: 30, h: 24 },
]);
// the boat ramp's strip, off the islet and down to the green
const RAMP: V2[] = [
  { x: 68, y: 132 },
  { x: 60, y: 190 },
  { x: 30, y: 240 },
];
const traps = [greenside(GREEN, -2, 236, 11, 6, 3, 4.2, 0.1)];

export const keapoint: Hole = {
  id: 'keapoint',
  name: 'Motukōkako',
  par: 3,
  theme: 'lakes',
  tour: true,
  turf: TUSSOCK_TURF,
  windByHeight: true,
  gusts: true,
  weather: 'gale',
  windCap: LAKES_WIND,
  chipDrop: 0.7,
  greenFirm: 0.46,
  noCart: true,
  yards: 190,
  blurb: 'The Hole in the Rock. Over the channel to a green in two shelves on its own island, sand in front, cliffs all round.',
  teeTip: 'A long iron with backspin at the pin\'s shelf. Or play the islet short right and pitch it close.',
  tee: { x: 0, y: 14 },
  cup: pinsOn(GREEN, [[-10, -4]])[0],
  pins: pinsOn(GREEN, [[-10, -4], [-9, 7], [13, -4], [12, 6]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, 0, 14, 28), surface: 'fairway' },
    { poly: blob(66, 172, 23, 42, 1, 0.06), surface: 'fairway' },
    { poly: band(RAMP, 10), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drop: { x: 64, y: 172 },
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: 14, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    { kind: 'embankment', pts: RAMP, h: [12.6, 12.4, 11.6], width: 12, edge: 7 },
    ...shelfGreen(GREEN, TURF + 0.65, [0.3, -0.9], 1.2, [[2, -36, 40, 36, 0.8]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-44, -20, 24], [88, 200, 20], [-38, 288, 22], [40, 296, 22]]),
    ...stacks([[-76, 110, 30], [120, 250, 44], [-90, 300, 38]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'boatramp', poly: band(RAMP, 10) }],
  secret: { name: 'The Boat Ramp', zone: 'boatramp', hint: 'A mown strip runs from the islet on the right down to the front of the green. A low iron landed on it runs on.' },
  flyover: [
    { x: 0, y: -4 },
    { x: 0, y: 120 },
    { x: 4, y: 210 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: 14 },
    { kind: 'sign', x: 22, y: 2, rot: 0 },
    { kind: 'kiwisign', x: -30, y: 6, rot: 0.3 },
    { kind: 'holeinrock', x: 40, y: 640, rot: 0, scale: 1 },
    { kind: 'penguins', x: 72, y: 122, rot: 0.6 },
    { kind: 'kayak', x: -90, y: 230, rot: 1.2 },
    { kind: 'dolphins', x: -110, y: 80, rot: 0.4 },
    { kind: 'yacht', x: -260, y: 460, rot: 0.2, color: '#2b6cd4' },
  ],
};
