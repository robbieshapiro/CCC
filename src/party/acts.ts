// Reginald's turns as the host of Party Night (Golfer.act): each says where his body and hands are, t seconds in.
// Hands are in the spine's space: x out to his sides, y up from the waist, z in front; about 3 is over his head.
import type { Act, Free } from '../golf3d/golfer';

export type Turn = 'stand' | 'talk' | 'welcome' | 'bow' | 'pull' | 'dance' | 'point' | 'horror' | 'clap' | 'drum' | 'hat' | 'shrug' | 'crownit' | 'cower' | 'laugh';

const sin = Math.sin;
const at = (x: number, y: number, z: number, open = true): Free => ({ x, y, z, open });
const L = (x: number, y: number, z: number, open = true) => at(x, y, z, open);
const R = (x: number, y: number, z: number, open = true) => at(-x, y, z, open);
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

export const TURNS: Record<Turn, (t: number) => Act> = {
  // one hand behind his back, the other at his lapel, rocking on his heels
  stand: (t) => ({ sway: 0.05 * sin(t * 1.1), headTurn: 0.25 * sin(t * 0.6), headTilt: 0.03 * sin(t * 2), trail: R(0.3, 1.25, 0.55, false), lead: L(0.45, -0.1, -0.45, false) }),
  // big hands: first one makes the point, then the other
  talk: (t) => {
    const a = Math.max(0, sin(t * 2.6));
    const b = Math.max(0, -sin(t * 2.6));
    return {
      sway: 0.09 * sin(t * 1.3), twist: 0.14 * sin(t * 1.3), headTurn: 0.12 * sin(t * 1.9), headTilt: 0.07 * sin(t * 5.2), knee: 0.05 + 0.05 * Math.abs(sin(t * 2.6)),
      trail: R(0.6 + 0.5 * a, 0.5 + 1.3 * a, 0.7 + 0.2 * a), lead: L(0.6 + 0.5 * b, 0.5 + 1.3 * b, 0.7 + 0.2 * b),
    };
  },
  welcome: (t) => {
    const k = ease(t / 0.5);
    return { bend: -0.12 * k, sway: 0.06 * sin(t * 1.6), headTilt: -0.16 * k, trail: R(0.7 + 0.75 * k, 0.4 + 1.7 * k + 0.08 * sin(t * 3), 0.6), lead: L(0.7 + 0.75 * k, 0.4 + 1.7 * k + 0.08 * sin(t * 3 + 1), 0.6) };
  },
  bow: (t) => {
    const k = ease(t / 0.45) * (1 - ease((t - 1.5) / 0.5));
    return { bend: 1.05 * k, headTilt: 0.4 * k, knee: 0.12 * k, trail: R(0.1 - 0.05 * k, 0.75, 0.62, false), lead: L(0.75 + 0.5 * k, 0.1 + 0.7 * k, -0.4 * k) };
  },
  // up on his toes for the lever, then all his weight on it
  pull: (t) => {
    const up = ease(t / 0.5);
    const down = ease((t - 0.7) / 0.25);
    return { lift: 0.18 * up * (1 - down), knee: 0.75 * down, bend: 0.4 * down, headTilt: -0.35 * up + 0.4 * down, twist: 0.3 * up - 0.55 * down, trail: R(0.85, 3.2 * up - 2.9 * down, 0.55, false), lead: L(0.9, 0.6 + 0.4 * sin(t * 4), 0.3) };
  },
  // the night is his: hips, elbows, and one arm then the other to the ceiling
  dance: (t) => {
    const b = t * 6.2;
    const up = sin(b / 2) > 0;
    const pump = 0.35 * Math.abs(sin(b));
    return {
      sway: 0.3 * sin(b / 2), knee: 0.16 + 0.26 * Math.abs(sin(b)), twist: 0.4 * sin(b / 2), headTurn: -0.25 * sin(b / 2), headTilt: 0.13 * sin(b),
      trail: up ? R(0.95, 2.7 + pump, 0.35, false) : R(0.65, 0.35 + pump, 0.6, false), lead: up ? L(0.65, 0.35 + pump, 0.6, false) : L(0.95, 2.7 + pump, 0.35, false),
    };
  },
  point: (t) => ({ twist: -0.3, headTurn: -0.35, knee: 0.05, sway: -0.08, trail: R(1.35, 1.75 + 0.06 * sin(t * 6), 0.75, false), lead: L(0.55, 0.25, -0.25, false) }),
  // both hands to his head, shaking all over
  horror: (t) => ({ bend: 0.16 + 0.05 * sin(t * 21), knee: 0.28 + 0.1 * sin(t * 17), headTilt: -0.12, headTurn: 0.4 * sin(t * 11), sway: 0.05 * sin(t * 23), trail: R(0.46, 2.35 + 0.05 * sin(t * 19), 0.3), lead: L(0.46, 2.35 - 0.05 * sin(t * 19), 0.3) }),
  clap: (t) => {
    const k = Math.abs(sin(t * 8));
    return { sway: 0.05 * sin(t * 2), headTilt: 0.06 * sin(t * 4), trail: R(0.08 + 0.32 * k, 1.35, 0.85), lead: L(0.08 + 0.32 * k, 1.35, 0.85) };
  },
  // a drumroll on the air
  drum: (t) => ({ bend: 0.3, knee: 0.35, headTilt: -0.15, headTurn: 0.12 * sin(t * 3), trail: R(0.35, 0.55 + 0.28 * sin(t * 30), 0.95, false), lead: L(0.35, 0.55 - 0.28 * sin(t * 30), 0.95, false) }),
  // the hat, tipped
  hat: (t) => {
    const k = ease(t / 0.4) * (1 - ease((t - 1.6) / 0.4));
    return { bend: 0.22 * k, headTilt: 0.22 * k, trail: R(0.42, 0.4 + 2.35 * k, 0.6, false), lead: L(0.45, -0.1, -0.45, false) };
  },
  shrug: (t) => {
    const k = ease(t / 0.3) * (1 - ease((t - 1.6) / 0.5));
    return { lift: 0.05 * k, headTurn: 0.18 * k, headTilt: 0.08 * k, trail: R(0.75 + 0.35 * k, 0.4 + 0.75 * k, 0.55), lead: L(0.75 + 0.35 * k, 0.4 + 0.75 * k, 0.55) };
  },
  crownit: (t) => ({ headTilt: -0.3, bend: -0.08, trail: R(0.5, 3.1 + 0.05 * sin(t * 3), 0.55), lead: L(0.5, 3.1 + 0.05 * sin(t * 3), 0.55) }),
  // down behind his own arms
  cower: (t) => ({ bend: 0.75, knee: 0.95 + 0.05 * sin(t * 25), headTilt: 0.5, headTurn: 0.12 * sin(t * 14), trail: R(0.28, 2.1, 0.55), lead: L(0.28, 2.1, 0.55) }),
  laugh: (t) => ({ bend: -0.12 + 0.16 * Math.abs(sin(t * 8)), knee: 0.1 * Math.abs(sin(t * 8)), headTilt: -0.28 + 0.1 * sin(t * 16), trail: R(0.22, 0.65, 0.6), lead: L(0.85, 0.2, 0.35) }),
};
