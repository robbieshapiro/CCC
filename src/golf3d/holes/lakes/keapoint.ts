// Hole 2, Motukokako, the Hole in the Rock (par 3, 250 yd as shown). From one island across the channel to a green on
// another, a deep bunker across its front and cliffs all round. The great rock with the hole through it stands behind,
// and the boats go through.
// The green (Dec 23): two shelves, side by side, the right one a step up.
// The bold line: a full wood or a smooth driver, all carry, onto the pin's shelf.
// The safe line: the islet short right, then a pitch across the green.
// The secret: the Boat Ramp. A mown strip runs from the islet down over the rocks to the front-right of the green. Land
// a low iron on it and it runs on to the putting surface.
import { band, blob, rect } from '../../terrain';
import type { Hole, V2 } from '../../types';
import { greenside } from '../woods';
import { TUSSOCK_TURF, edgeOf, isles, pinsOn, pohutukawas, shelfGreen, stacks } from './common';

const TOP = 22;
const TURF = 11;
const GREEN = { x: 2, y: 290, rx: 16, ry: 13 };
const BOUNDS = { x0: -200, y0: -174, x1: 200, y1: 400 };
const LAND = isles(BOUNDS, [
  { pts: [[-26, -86], [0, -62]], w: 40, h: TOP },
  { pts: [[-3, 284], [7, 295]], w: 28, h: TURF },
  // the islet short right, for the safe shot
  { pts: [[68, 146], [64, 200]], w: 26, h: 12.5 },
  { pts: [[-140, 150], [-130, 200]], w: 30, h: 24 },
]);
// the boat ramp's strip, off the islet and down to the green
const RAMP: V2[] = [
  { x: 68, y: 132 },
  { x: 60, y: 190 },
  { x: 28, y: 268 },
];
const traps = [greenside(GREEN, -1, 272.5, 9, 4, 3, 4.2, 0.1)];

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
  chipDrop: 0.7,
  greenFirm: 0.6,
  noCart: true,
  yards: 250,
  blurb: 'The Hole in the Rock. Over the channel to a green in two shelves on its own island, sand in front, cliffs all round.',
  teeTip: 'All of a wood, or a smooth driver, at the pin\'s shelf. Or play the islet short right and pitch it close.',
  tee: { x: 0, y: -52 },
  cup: pinsOn(GREEN, [[-8, -3]])[0],
  pins: pinsOn(GREEN, [[-8, -3], [-7, 6], [10, -3], [10, 5]]),
  aim: 0,
  bounds: BOUNDS,
  border: edgeOf(BOUNDS),
  base: 'rock',
  islandGreen: true,
  regions: [
    ...LAND.land,
    { poly: rect(-14, -66, 14, -38), surface: 'fairway' },
    { poly: blob(66, 172, 18, 38, 1, 0.06), surface: 'fairway' },
    { poly: band(RAMP, 10), surface: 'fairway' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx + 5, GREEN.ry + 5, 3, 0.06), surface: 'fringe' },
    { poly: blob(GREEN.x, GREEN.y, GREEN.rx, GREEN.ry, 3, 0.06), surface: 'green' },
    ...traps.map((t) => t.region),
  ],
  water: LAND.sea,
  drop: { x: 64, y: 172 },
  terrain: [
    ...LAND.pieces,
    { kind: 'disc', x: 0, y: -52, r: 16, h: TOP + 1, edge: 8, op: 'set' },
    { kind: 'embankment', pts: RAMP, h: [12.6, 12.4, 11.6], width: 12, edge: 7 },
    ...shelfGreen(GREEN, TURF + 0.65, [0.3, -0.9], 1.7, [[2, -36, 40, 36, 0.8]]),
    ...traps.flatMap((t) => t.pieces),
  ],
  walls: [],
  posts: [
    ...pohutukawas([[-44, -66, 24], [88, 200, 20], [-27, 304, 20], [30, 310, 20]]),
    ...stacks([[-76, 110, 30], [120, 250, 44], [-90, 320, 38]]),
  ],
  movers: [],
  pushes: [],
  zones: [{ id: 'boatramp', poly: band(RAMP, 10) }],
  secret: { name: 'The Boat Ramp', zone: 'boatramp', hint: 'A mown strip runs from the islet on the right down to the front of the green. A low iron landed on it runs on.' },
  flyover: [
    { x: 0, y: -70 },
    { x: 0, y: 120 },
    { x: 4, y: 210 },
    { x: GREEN.x, y: GREEN.y },
  ],
  decor: [
    { kind: 'teebox', x: 0, y: -52 },
    { kind: 'sign', x: 22, y: -64, rot: 0 },
    { kind: 'kiwisign', x: -30, y: -40, rot: 0.3 },
    { kind: 'holeinrock', x: 40, y: 640, rot: 0, scale: 1 },
    { kind: 'penguins', x: 72, y: 122, rot: 0.6 },
    { kind: 'kayak', x: -90, y: 230, rot: 1.2 },
    { kind: 'dolphins', x: -110, y: 80, rot: 0.4 },
    { kind: 'yacht', x: -260, y: 460, rot: 0.2, color: '#2b6cd4' },
  ],
};
