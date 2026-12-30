// Party Night's four golf games, on the club's own engine: Longest Putt, Chip Roulette, Knockout and the Speed Hole.
// Each is one function that sets the course out and reports a score as it goes. The clock is the show's (night.ts), so
// nothing here decides when a game starts or ends; it's told.
import { sfx } from '../fx/sound';
import { CLUB_SWING, SCALE } from '../golf3d/clubs';
import { Course3D } from '../golf3d/engine';
import type { Result } from '../golf3d/physics';
import { heightAt } from '../golf3d/terrain';
import type { V2 } from '../golf3d/types';
import { makeRng } from '../seed';
import { chipSpots, greenWind, knockHole, partyGreen, puttFrom, REEL, speedHole } from './greens';
import { CHIP_LOST, chipScore, KNOCK_LOST, PUTTS, puttScore, speedScore, type Guest, type Score } from './night';

// a stroke, small enough to send as it's struck: x, y, z, t for each point
export type Flight = { f: number[]; holed: boolean };
export const packFlight = (r: Result): Flight => {
  const f: number[] = [];
  let last = -1;
  r.frames.forEach((x, i) => {
    if (i && i < r.frames.length - 1 && x.t - last < 0.08) return;
    last = x.t;
    f.push(Math.round(x.x * 10) / 10, Math.round(x.y * 10) / 10, Math.round(x.z * 10) / 10, Math.round(x.t * 100) / 100);
  });
  return { f, holed: r.holed };
};
export const openFlight = (d: Flight): Result => {
  const frames: Result['frames'] = [];
  if (Array.isArray(d?.f) && d.f.length < 4000) for (let i = 0; i + 3 < d.f.length; i += 4) frames.push({ x: +d.f[i], y: +d.f[i + 1], z: +d.f[i + 2], t: +d.f[i + 3] });
  const end = frames[frames.length - 1] ?? { x: 0, y: 0, z: 0, t: 0 };
  return { end: { x: end.x, y: end.y }, holed: !!d?.holed, penalty: false, zones: [], frames, sounds: [], duration: end.t };
};

export type Booth = {
  el: HTMLElement;
  day: string;
  g: number;
  me: Guest;
  field: Guest[];
  now: () => number; // the show's clock, ms
  opens: number; // when play starts
  score: (s: Score, done?: boolean) => void; // my score so far
  send: (part: number, f: Flight) => void; // my stroke, to everyone else's screen
  say: (line: string, sub?: string) => void; // the ribbon at the top
  quit: () => void;
};
export type Game = {
  engine: Course3D | null;
  shot?: (who: Guest, part: number, f: Flight) => void; // someone else's stroke
  tick?: () => void;
  round?: (r: number, alive: boolean) => void; // Knockout: the round is on
  destroy: () => void;
};

function course(b: Booth) {
  const g = new Course3D(b.el, { color: '#163b2c', equip: {}, golfer: b.me.spec }, b.quit);
  g.leaveText = 'Leave';
  g.howTo = 'none';
  g.meterStyle = 'vertical';
  g.clubSwing = CLUB_SWING;
  g.swingGate = () => (b.now() < b.opens ? 'Not yet' : null);
  return g;
}
const feet = (r: { ft: number | null; holed: boolean; lost: boolean }, lost: number) => (r.holed ? 0 : r.lost || r.ft === null ? lost : Math.min(lost, r.ft));
const shown = (ft: number) => (ft < 10 ? `${Math.round(ft * 10) / 10} ft` : `${Math.round(ft)} ft`);

export function longestPutt(b: Booth): Game {
  const g = course(b);
  const hole = partyGreen(b.day);
  let at = 0;
  let misses = 0;
  let best = 0;
  const stations = [{ name: `${PUTTS[0]} ft`, at: puttFrom(b.day, 0) }];
  const ribbon = () => b.say(`${PUTTS[at]} ft`, best ? `${best} ft holed · ${misses ? 'one miss left' : 'two misses left'}` : misses ? 'One miss left' : 'Two misses and you’re done');
  g.onStroke = null;
  g.practiceArea(hole, {
    title: 'Longest Putt',
    eyebrow: 'Party Night',
    stations,
    wind: greenWind(hole, b.day),
    advance: true,
    tag: () => 'Longest Putt',
    report: (r) => (r.holed ? `${PUTTS[at]} feet!` : misses ? 'That’s your lot' : 'Missed. One left'),
    onResult: (r) => {
      if (g.lastPlayed) b.send(at, packFlight(g.lastPlayed.r));
      if (r.holed) {
        best = PUTTS[at];
        g.burst(hole.cup, 5, 0xf2b705);
        at++;
      } else misses++;
      const over = misses >= 2 || at >= PUTTS.length;
      b.score(puttScore(best, misses), over);
      if (over) {
        b.say(best ? `${best} ft` : 'None holed', at >= PUTTS.length ? 'You holed the lot' : 'Your longest putt');
        return false;
      }
      stations[0] = { name: `${PUTTS[at]} ft`, at: puttFrom(b.day, at) };
      ribbon();
      return true;
    },
  });
  ribbon();
  return { engine: g, shot: (who, _p, f) => g.ghostShot(openFlight(f), who.name, 'Putt', who.id), destroy: () => g.destroy() };
}

export function chipRoulette(b: Booth): Game {
  const g = course(b);
  const hole = partyGreen(b.day);
  const spots = chipSpots(b.day);
  const ft: number[] = [];
  let spinning = true;
  let off = false;
  g.swingGate = () => (b.now() < b.opens || spinning ? 'Wait for the reels' : null);
  const stations = [{ name: spots[0].name, at: spots[0].at }];
  // the reels: three of them, stopping one after another on the spot
  const reels = document.createElement('div');
  reels.className = 'pn-reels';
  b.el.appendChild(reels);
  const timers: number[] = [];
  const spin = (i: number) => {
    spinning = true;
    const s = spots[i];
    reels.hidden = false;
    reels.innerHTML = `<div class="pn-slot">${[0, 1, 2].map((k) => `<span><i style="--n:${REEL.length};animation-duration:${0.32 + k * 0.05}s">${[...REEL, ...REEL].map((e) => `<b>${e}</b>`).join('')}</i></span>`).join('')}</div><p>Spot ${i + 1} of 3</p>`;
    [0, 1, 2].forEach((k) =>
      timers.push(
        window.setTimeout(() => {
          const c = reels.querySelectorAll('.pn-slot span')[k];
          if (!c || off) return;
          c.innerHTML = `<b class="stop">${s.icon}</b>`;
          sfx('peg');
          if (k === 2) {
            sfx('pin');
            reels.querySelector('p')!.textContent = s.name;
            timers.push(window.setTimeout(() => ((reels.hidden = true), (spinning = false)), 900));
          }
        }, 700 + k * 380),
      ),
    );
    b.say(`Spot ${i + 1} of 3`, s.name);
  };
  g.practiceArea(hole, {
    title: 'Chip Roulette',
    eyebrow: 'Party Night',
    stations,
    wind: greenWind(hole, b.day),
    advance: true,
    tag: () => spots[Math.min(2, ft.length - 1)]?.name ?? '',
    onResult: (r) => {
      if (g.lastPlayed) b.send(ft.length, packFlight(g.lastPlayed.r));
      ft.push(feet(r, CHIP_LOST));
      if (r.holed) g.burst(hole.cup, 6, 0xf2b705);
      const over = ft.length >= 3;
      b.score(chipScore(ft), over);
      if (over) {
        b.say(chipScore(ft).label, ft.map(shown).join(' · '));
        return false;
      }
      stations[0] = { name: spots[ft.length].name, at: spots[ft.length].at };
      timers.push(window.setTimeout(() => !off && spin(ft.length), 1300));
      spinning = true;
      return true;
    },
  });
  let begun = false;
  return {
    engine: g,
    tick: () => {
      if (begun || b.now() < b.opens) return;
      begun = true;
      spin(0);
    },
    shot: (who, _p, f) => g.ghostShot(openFlight(f), who.name, 'Chip', who.id),
    destroy: () => {
      off = true;
      timers.forEach((t) => window.clearTimeout(t));
      reels.remove();
      g.destroy();
    },
  };
}

// a regular's ball: a clean arc from where it was hit to where it's said to finish
export function madeUp(h: Parameters<typeof heightAt>[0], from: V2, to: V2, secs: number, high: number, holed = false): Result {
  const frames: Result['frames'] = [];
  const z0 = heightAt(h, from.x, from.y);
  const z1 = heightAt(h, to.x, to.y);
  const land = 0.82;
  for (let i = 0; i <= 44; i++) {
    const k = i / 44;
    const air = Math.min(1, k / land);
    // most of the way in the air, then a run that dies out
    const d = k < land ? air * 0.93 : 0.93 + 0.07 * (1 - (1 - (k - land) / (1 - land)) ** 2);
    const x = from.x + (to.x - from.x) * d;
    const y = from.y + (to.y - from.y) * d;
    frames.push({ x, y, z: k < land ? z0 + (z1 - z0) * d + 4 * high * air * (1 - air) : heightAt(h, x, y), t: k * secs });
  }
  return { end: to, holed, penalty: false, zones: [], frames, sounds: [], duration: secs };
}
const nearCup = (cup: V2, from: V2, ft: number, seed: string): V2 => {
  const rng = makeRng(seed);
  const a = Math.atan2(from.x - cup.x, from.y - cup.y) + (rng.next() - 0.5) * 4.4;
  const d = ft / SCALE;
  return { x: cup.x + Math.sin(a) * d, y: cup.y + Math.cos(a) * d };
};

// Knockout: one shot a round, all at once. `result` is told how far each of mine finished from the pin
export function knockoutGame(b: Booth, result: (r: number, ft: number) => void, botFt: (who: string, r: number) => number): Game {
  const g = course(b);
  const { hole, wind, from, yards } = knockHole(b.day);
  const stations = [{ name: `${yards[0]} yd`, at: from[0] }];
  let r = -1; // the round that's on
  let played = -1; // the last one I've hit in
  let mayHit = false;
  g.swingGate = () => (mayHit && played < r ? null : r < 0 ? 'Not yet' : 'Wait for the next round');
  g.practiceArea(hole, {
    title: 'Knockout',
    eyebrow: 'Party Night',
    stations,
    wind,
    advance: true,
    tag: () => `Round ${played + 1}`,
    onResult: (x) => {
      const ft = feet(x, KNOCK_LOST);
      if (g.lastPlayed) b.send(played, packFlight(g.lastPlayed.r));
      result(played, ft);
      b.say(ft >= KNOCK_LOST ? 'Lost' : x.holed ? 'In the hole' : shown(ft), 'Waiting on everyone else');
      if (played < 2) stations[0] = { name: `${yards[played + 1]} yd`, at: from[played + 1] };
      return true;
    },
  });
  // the engine tells us as a shot is struck, so the round it belongs to is fixed there and then
  g.onShot = () => (played = r);
  return {
    engine: g,
    round: (n, alive) => {
      r = n;
      mayHit = alive;
      g.clearGhostBall();
      if (n && played < n - 1) {
        // sat the last one out, or the clock beat them: up to this round's mark all the same
        stations[0] = { name: `${yards[n]} yd`, at: from[n] };
        played = n - 1;
        if (alive) g.moveTo(from[n]);
      }
      b.say(`Round ${n + 1} · ${yards[n]} yd`, alive ? 'Closest stays. Farthest goes' : 'You’re out. Enjoy the show');
      // the regulars hit too, each in their own time
      b.field.filter((f) => f.bot).forEach((f, k) => {
        const ft = botFt(f.id, n);
        window.setTimeout(() => {
          if (r !== n || ft < 0) return;
          const to = nearCup(hole.cup, from[n], Math.min(ft, 130), `party:${b.day}:${f.id}:${n}`);
          g.ghostShot(madeUp(hole, from[n], to, 4.6, 42), f.name, ft >= KNOCK_LOST ? 'Lost it' : shown(ft), f.id);
        }, 4500 + k * 2300);
      });
    },
    shot: (who, p, f) => p === r && g.ghostShot(openFlight(f), who.name, `Round ${p + 1}`, who.id),
    destroy: () => {
      r = 99;
      g.destroy();
    },
  };
}

export function speedGame(b: Booth, botSecs: (who: string) => number | null): Game {
  const g = course(b);
  const hole = speedHole(b.day);
  let off = false;
  g.rush = true;
  g.quitAsk = null;
  let done = false;
  const away = () => {
    const p = g.ballAt().pos;
    return Math.hypot(p.x - hole.cup.x, p.y - hole.cup.y) * SCALE;
  };
  g.onShotLog = () => {
    if (g.lastPlayed) b.send(0, packFlight(g.lastPlayed.r));
  };
  g.onRest = () => !done && b.score(speedScore(null, away()));
  g.onHoleDone = (strokes) => {
    if (done) return;
    done = true;
    const secs = (b.now() - b.opens) / 1000;
    const holed = !!g.lastPlayed?.r.holed;
    const s = holed ? speedScore(secs) : speedScore(null, away());
    b.score(s, true);
    b.say(holed ? s.label : 'Picked up', holed ? `In the cup in ${strokes}` : 'Too many. The hole wins this one');
  };
  void g.play(hole, 1, { strokes: 0, par: 0 }, { of: 1 });
  b.say('Go, go, go', 'First ball in the cup wins');
  // the regulars race too: on the green about half way through their time, then the putts
  let sent = false;
  const timers: number[] = [];
  return {
    engine: g,
    tick: () => {
      if (sent || b.now() < b.opens) return;
      sent = true;
      b.field.filter((f) => f.bot).forEach((f) => {
        const secs = botSecs(f.id) ?? 97;
        const on = nearCup(hole.cup, hole.tee, 38, `party:${b.day}:s:${f.id}`);
        const close = nearCup(hole.cup, hole.tee, 7, `party:${b.day}:s2:${f.id}`);
        const go = (at: number, r: Result, label: string) => timers.push(window.setTimeout(() => !off && g.ghostShot(r, f.name, label, f.id), at * 1000));
        go(secs * 0.12, madeUp(hole, hole.tee, on, 4.5, 40), 'Off the tee');
        go(secs * 0.6, madeUp(hole, on, close, 2.4, 0), 'Putting');
        if (botSecs(f.id) !== null) go(secs - 1, madeUp(hole, close, hole.cup, 1, 0, true), `${secs.toFixed(0)} s`);
      });
    },
    shot: (who, _p, f) => g.ghostShot(openFlight(f), who.name, 'Racing', who.id),
    destroy: () => {
      off = true;
      timers.forEach((t) => window.clearTimeout(t));
      g.destroy();
    },
  };
}
