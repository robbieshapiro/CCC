// Party Night's band: a small jazz loop played on the club's own synth (src/fx/sound.ts), a bar at a time. Silent while
// sound is off.
import { drum, note, soundOn } from '../fx/sound';

export type Tune = 'lobby' | 'show' | 'play' | 'win';
// bpm, the bass line's chords (roots, as semitones from A2) and the lead's scale steps
const TUNES: Record<Tune, { bpm: number; roots: number[]; lead: (number | null)[][]; busy: boolean }> = {
  lobby: { bpm: 104, roots: [0, 5, 7, 5], lead: [[12, null, 16, null, 19, null, 16, null], [null, 17, null, 21, null, 17, 14, null], [19, null, 23, null, 26, null, 23, null], [null, 21, null, 17, null, 12, null, null]], busy: false },
  show: { bpm: 126, roots: [0, 0, 5, 7], lead: [[12, 16, 19, null, 21, 19, 16, null], [12, 16, 19, null, 24, null, 21, null], [17, 21, 24, null, 26, 24, 21, null], [19, 23, 26, 23, 19, null, null, null]], busy: true },
  play: { bpm: 146, roots: [0, 3, 5, 7], lead: [[12, null, null, 12, null, 15, null, null], [15, null, null, 15, null, 19, null, null], [17, null, null, 17, null, 20, null, null], [19, null, 19, null, 22, null, 19, null]], busy: true },
  win: { bpm: 132, roots: [0, 5, 0, 7], lead: [[12, 16, 19, 24, 19, 24, 28, null], [17, 21, 24, 29, 24, 29, 33, null], [28, null, 24, null, 19, null, 24, null], [19, 23, 26, 31, 26, 23, 19, null]], busy: true },
};
const hz = (semi: number) => 110 * 2 ** (semi / 12);

let timer = 0;
let on: Tune | null = null;
export function playTune(t: Tune | null) {
  if (t === on) return;
  on = t;
  window.clearInterval(timer);
  if (!t) return;
  const { bpm, roots, lead, busy } = TUNES[t];
  const half = 60 / bpm / 2; // an eighth
  let n = 0;
  let next = performance.now() + 60;
  // look a little ahead, one eighth at a time, so a slow frame doesn't trip the band
  timer = window.setInterval(() => {
    // a phone that slept picks the tune up here, not everything it missed
    if (performance.now() - next > 400) next = performance.now() + 60;
    while (next < performance.now() + 220) {
      const at = Math.max(0, (next - performance.now()) / 1000);
      const bar = Math.floor(n / 8) % roots.length;
      const e = n % 8;
      if (soundOn()) {
        const swing = e % 2 ? half * 0.22 : 0;
        if (e % 2 === 0) note('triangle', hz(roots[bar] + [0, 7, 4, 7][e / 2]), at, half * 1.7, 0.13);
        const l = lead[bar][e];
        if (l !== null) note('square', hz(l), at + swing, half * 1.1, 0.022);
        if (e === 0 || (busy && e === 4)) drum('kick', at);
        if (e === 2 || e === 6) drum('snare', at, busy ? 1 : 0.5);
        drum('hat', at + swing);
      }
      n++;
      next += half * 1000;
    }
  }, 60);
}
