// The realistic look (Dec 23, Robbie: "way more realistic", like golf on TV). One layer every course is drawn through:
//   ground.ts   turf, sand and rock with real grain, blades of grass round the camera
//   water.ts    water that reflects the sky, clear at the edges, with the sun on it
//   sky.ts      a proper sky with moving cloud, and the light that comes off it
//   nature.ts   leaves on the trees, weathered rock, mountains with ridges and snow
// It's looks only: nothing here moves a ball. The old drawing is still there for the weeks before it.
import type { Hole } from '../types';
import { todayInGameTz } from '../../day';

export const HD_FROM = '2026-12-27';
// A hole on real flight (the week of Dec 27 on) always has it, so practice and the preview show it early; everything
// else from that day. Mini golf's felt and the haunted grounds keep their own look.
export const hdFor = (h: Hole) => !h.putterOnly && h.theme !== 'haunted' && ((h.flight === 'real' && !h.plainLook) || todayInGameTz() >= HD_FROM);

// how much a device is asked to draw: stepped down by the engine's frame-rate guard (engine.ts loop)
export const hdQuality = { level: 2 as 0 | 1 | 2 };
