// The swing meter's clock (Dec 29, 2026, Robbie: "The meter sometimes lags coming down or is choppy"). Where the needle is
// depends only on how long ago it set off, never on how many frames were drawn since, and the browser glides it along by
// itself (a transform animation, off the thread that draws the course). A slow frame can't stall it, and a tap is scored
// where the line is seen to stop.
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

// Send a piece of the meter along: values at even steps over secs, having set off at `at` (performance.now's clock)
export function glide(el: HTMLElement, at: number, secs: number, values: string[]) {
  // (it waits at the start: resting it at the end showed the line there for a frame before it set off)
  still(el, values[0]);
  const a = el.animate(values.map((transform) => ({ transform })), { duration: Math.max(1, secs * 1000), fill: 'both' });
  a.startTime = at;
}
export function still(el: HTMLElement, transform: string) {
  for (const a of el.getAnimations()) a.cancel();
  el.style.transform = transform;
}

// When a tap counts: where the line is on the screen as the game hears of it, so it stops where you saw it and scores
// there. (Dec 29: for a few hours it went by when the finger touched, a few hundredths of a second sooner. A centred tap
// read as a push and the line hopped back.) Only when the phone stalled does the touch's own time come in: news of a tap
// is never taken to be more than LATE behind it.
const LATE = 40;
export function tappedAt(e: { timeStamp: number }) {
  const now = performance.now();
  const drawn = Number(document.timeline.currentTime ?? now);
  const shown = now - drawn >= 0 && now - drawn < LATE ? drawn : now;
  const late = now - e.timeStamp;
  return late >= 0 && late < 1000 ? Math.min(shown, e.timeStamp + LATE) : shown;
}
