// The swing meter's clock (Dec 29, 2026, Robbie: "The meter sometimes lags coming down or is choppy"). The power for how
// long the bar has been filling. The engine places the line once a frame from this, and a tap takes the line exactly where
// it was last drawn: one position, for the picture and the score. (For a few hours the browser glided the line by itself
// and a tap was timed by the clock. On a real iPhone the two disagreed: centred taps read as pushes and the line jumped.)
import type { ClubId } from './clubs';
import { fromMeter, OVERSWING, powerSpeed, stretched, stretchRate } from './swing';

const STEP = 1 / 240;

// The power bar's climb: the power at every STEP from 0 to the end of the overswing, where it stops on its own
export function fillCurve(club: ClubId, speed: number, fire: boolean): number[] {
  const out = [0];
  let p = 0;
  let d = 0;
  while (p < OVERSWING && out.length < 5000) {
    // with a lager or a fireball in you the overswing is the fire, and the bar slows right down in it so you can stop there
    const rate = speed * (fire && p > 1 ? 0.45 : 1) * STEP;
    // the chipper and the wedge climb their stretched scale at a steady pace (see meterPos); the rest fill by power
    if (stretched(club)) {
      d = Math.min(OVERSWING, d + stretchRate(club) * rate);
      p = d >= OVERSWING ? OVERSWING : fromMeter(club, d);
    } else p = Math.min(OVERSWING, p + powerSpeed(club, p) * rate);
    out.push(p);
  }
  return out;
}
export const curveSecs = (c: number[]) => (c.length - 1) * STEP;
export function curveAt(c: number[], secs: number) {
  const i = Math.max(0, Math.min(c.length - 1, secs / STEP));
  const a = Math.floor(i);
  return c[a] + ((c[a + 1] ?? c[a]) - c[a]) * (i - a);
}
