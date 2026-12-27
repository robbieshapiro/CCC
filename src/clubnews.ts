// What's going on across the club while you play (Dec 27, 2026, Robbie: "updates like Marc just birdied 7, keeping it
// subtle, never during a swing"). Everyone's cards come from the same field the ghosts do; this says what changed since
// the last look. Only good news, and one line of it: the engine shows it between shots.
import type { FieldRow } from './api/types';

const first = (name: string) => name.trim().split(/\s+/)[0];
const WORD: Record<number, string> = { 1: 'birdied', 2: 'eagled', 3: 'made albatross on' };
const vs = (n: number) => (n === 0 ? 'even' : n < 0 ? `${-n} under` : `${n} over`);
const startOf = (r: FieldRow) => `${r.going}|${r.going ? r.at : ''}`;

export function clubNews(before: FieldRow[] | null, now: FieldRow[], pars: number[], clock = Date.now()): string[] {
  const out: string[] = [];
  const score = (h: number[]) => h.reduce((a, s, i) => a + s - (pars[i] ?? s), 0);
  if (!before) {
    // the first look: whoever's out there now and going well
    const out3 = now.filter((r) => !r.mine && r.going && r.holes.length >= 2 && r.holes.length < pars.length && clock - Date.parse(r.at) < 45 * 60_000 && score(r.holes) < 0);
    const best = out3.sort((a, b) => score(a.holes) - score(b.holes))[0];
    return best ? [`${first(best.name)} is ${vs(score(best.holes))} through ${best.holes.length}`] : [];
  }
  const was = new Map(before.map((r) => [r.playerId, r]));
  for (const r of now) {
    if (r.mine) continue;
    const old = was.get(r.playerId);
    const who = first(r.name);
    if (r.going && (!old || startOf(old) !== startOf(r)) && !r.holes.length) {
      out.push(`${who} just teed off`);
      continue;
    }
    if (!r.going) {
      // a card they were out on has gone in (what's shown is their best today, so only say so if it's this one)
      if (old?.going && old.holes.length && old.holes.every((s, i) => r.holes[i] === s) && r.holes.length >= pars.length) out.push(`${who} finished ${vs(score(r.holes))}`);
      continue;
    }
    const seen = old && startOf(old) === startOf(r) ? old.holes.length : 0;
    // the best of the holes they've played since, not every one of them
    let top: { i: number; under: number } | null = null;
    for (let i = seen; i < r.holes.length; i++) {
      const under = pars[i] - r.holes[i];
      if (r.holes[i] === 1) top = { i, under: 9 };
      else if (under > 0 && (!top || under >= top.under)) top = { i, under };
    }
    if (top) out.push(top.under === 9 ? `${who} made a hole in one on ${top.i + 1}!` : `${who} just ${WORD[top.under] ?? 'tore up'} ${top.i + 1}`);
  }
  return out;
}
