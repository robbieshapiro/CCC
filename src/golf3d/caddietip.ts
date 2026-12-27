// What your caddie would play (Dec 27, 2026, Robbie: "if you have a caddie, you can tap it for a swing tip based on that
// upcoming shot"). Worked out on the real hole with the real wind: a few clubs, lines and powers are flown, each judged on
// where it finishes and on what a slightly crooked one would cost, and the best is put in a sentence. The numbers are
// rounded, so it's advice, not an autopilot. The work is done in short slices, so the picture never stutters.
import { SCALE, type ClubId } from './clubs';
import { simulate } from './physics';
import { gradAt, surfaceAt } from './terrain';
import type { Hole, Shot, V2 } from './types';

export type TipAsk = { hole: Hole; pos: V2; wind?: V2; putt: boolean; clubs: ClubId[]; want: ClubId; boost: number; cleanLie: boolean };
const NAME: Record<ClubId, string> = { driver: 'Driver', wood: 'Wood', iron: 'Iron', longiron: 'Long iron', shortiron: 'Short iron', wedge: 'Wedge', chip: 'Chip', putter: 'Putter' };
const LONGEST: ClubId[] = ['driver', 'wood', 'longiron', 'iron', 'shortiron', 'wedge', 'chip'];

// a breather every few milliseconds of flying balls
function slicer() {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < 7) return;
    await new Promise((r) => setTimeout(r, 0));
    since = performance.now();
  };
}

export async function caddieTip(a: TipAsk): Promise<string> {
  return a.putt ? puttTip(a) : shotTip(a);
}

async function shotTip({ hole: h, pos, wind, clubs, want, boost, cleanLie }: TipAsk): Promise<string> {
  const rest = slicer();
  const cup = h.cup;
  const toPin = Math.atan2(cup.x - pos.x, cup.y - pos.y);
  const out = Math.hypot(cup.x - pos.x, cup.y - pos.y);
  const cost = (angle: number, power: number, club: ClubId, spin: number) => {
    const shot: Shot = { angle, power, club, error: 0, clock: 0, spin, wind, boost, cleanLie };
    const r = simulate(h, pos, shot, false);
    if (r.holed) return { c: 0, end: r.end };
    const d = Math.hypot(r.end.x - cup.x, r.end.y - cup.y);
    if (r.penalty) return { c: d + 260, end: r.end };
    const s = surfaceAt(h, r.end);
    // a real caddie hands you the club that wants a proper swing, not a driver to tap along
    const soft = club === 'wedge' || club === 'chip' ? 0 : Math.max(0, 0.72 - power) * 70;
    return { c: soft + d + (s === 'sand' ? 34 : s === 'rough' ? 22 : s === 'green' ? -12 : 0), end: r.end };
  };
  const order = LONGEST.filter((c) => clubs.includes(c));
  const at = Math.max(0, order.indexOf(want));
  const bag = order.slice(Math.max(0, at - 1), at + 2);
  type Pick = { c: number; club: ClubId; angle: number; power: number; spin: number; end: V2 };
  const found: Pick[] = [];
  for (const club of bag)
    for (const deg of [-24, -16, -8, 0, 8, 16, 24])
      for (const power of [0.55, 0.7, 0.85, 1]) {
        const angle = toPin + (deg * Math.PI) / 180;
        const r = cost(angle, power, club, 0);
        found.push({ ...r, club, angle, power, spin: 0 });
        await rest();
      }
  found.sort((x, y) => x.c - y.c);
  let best: Pick | null = null;
  for (const f of found.slice(0, 3))
    for (const deg of [-3, 0, 3])
      for (const dp of [-0.08, 0, 0.08])
        for (const spin of f.club === 'driver' ? [0] : [0, 0.6]) {
          const angle = f.angle + (deg * Math.PI) / 180;
          const power = Math.max(0.1, Math.min(1, f.power + dp));
          const mid = cost(angle, power, f.club, spin);
          if (best && mid.c * 0.5 > best.c) continue;
          // what a touch left and a touch right would leave
          const c = mid.c * 0.5 + cost(angle - 0.045, power, f.club, spin).c * 0.25 + cost(angle + 0.045, power, f.club, spin).c * 0.25;
          if (!best || c < best.c) best = { c, end: mid.end, club: f.club, angle, power, spin };
          await rest();
        }
  if (!best) return 'Trust your swing.';
  const pct = Math.round(best.power * 20) * 5;
  const how = pct >= 98 ? 'full' : `about ${pct}%`;
  const off = Math.sin(best.angle - toPin) * out * (SCALE / 3);
  const yds = Math.round(Math.abs(off));
  const side = off < 0 ? 'left' : 'right';
  const line = yds < 3 ? 'Straight at the flag.' : yds > 60 ? `Aim well ${side} of the flag.` : `Aim ${yds < 12 ? yds : Math.round(yds / 5) * 5} yards ${side} of the flag.`;
  const left = Math.round((Math.hypot(best.end.x - cup.x, best.end.y - cup.y) * SCALE) / 3);
  const then = left > 45 ? ` That leaves ${Math.round(left / 5) * 5}.` : best.spin ? ' Low on the ball, so it bites.' : '';
  // no better than that from here
  return `${NAME[best.club]}, ${how}. ${line}${then}`;
}

async function puttTip({ hole: h, pos }: TipAsk): Promise<string> {
  const rest = slicer();
  const cup = h.cup;
  const d = Math.hypot(cup.x - pos.x, cup.y - pos.y);
  const base = Math.atan2(cup.x - pos.x, cup.y - pos.y);
  if (d * SCALE < 4) return 'Knock it in.';
  // every line and pace that drops; the middle of them is the putt
  let best = { miss: Infinity, a: 0 };
  const ins: number[] = [];
  const top = Math.min(1, Math.sqrt(d / 100) * 1.6 + 0.12);
  for (let i = -9; i <= 9; i++) {
    const a = i * 1.5 * Math.min(0.03, 0.9 / d + 0.008);
    for (let k = 0; k < 7; k++) {
      const power = top * (0.3 + (0.7 * k) / 6);
      const r = simulate(h, pos, { angle: base + a, power, club: 'putter', error: 0, clock: 0 }, false);
      if (r.holed) ins.push(a);
      const miss = Math.hypot(r.end.x - cup.x, r.end.y - cup.y);
      if (miss < best.miss) best = { miss, a };
      await rest();
    }
  }
  const a = ins.length ? ins.sort((x, y) => x - y)[Math.floor(ins.length / 2)] : best.a;
  const ft = Math.tan(a) * d * SCALE;
  const side = ft < 0 ? 'left' : 'right';
  const by = Math.abs(ft);
  const aim = by < 0.4 ? 'Straight in.' : by < 1.3 ? `Just outside the ${side} edge.` : `Start it ${Math.round(by)} ft ${side} of the hole.`;
  // the slope along the way
  let up = 0;
  for (let i = 0; i <= 10; i++) {
    const g = gradAt(h, pos.x + ((cup.x - pos.x) * i) / 10, pos.y + ((cup.y - pos.y) * i) / 10);
    up += (g.x * (cup.x - pos.x) + g.y * (cup.y - pos.y)) / d / 11;
  }
  const deg = (Math.atan(up) * 180) / Math.PI;
  return `${aim} ${deg > 0.6 ? 'Uphill, so give it more.' : deg < -0.6 ? 'Downhill. Be gentle.' : 'Fairly flat.'}`;
}

