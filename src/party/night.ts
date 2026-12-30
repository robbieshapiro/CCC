// Party Night (Robbie, Dec 30, 2026): every night at 9:00 PM Eastern the doors open, at 9:05 they shut, and Reginald
// hosts four mini games in a row. This file is the rules: the clock, tonight's games, the club regulars who fill the
// empty places, and the points.
//
// Nobody's phone is in charge. The whole show runs off the time of day (the server's, so a phone with a wrong clock is
// put right), and tonight's games, wheel and regulars all come from the date, so every phone works out the same show and
// one that drops out comes back to where everyone else is. Scores go to the server (party_score in supabase/schema.sql),
// which adds up the points, crowns the winner and pays the purse.
import { GAME_TZ } from '../day';
import { DEFAULT_SPEC, HANK_SPEC, type GolferSpec } from '../golf3d/golfer';
import { makeRng } from '../seed';

export const PARTY_FROM = '2026-12-30'; // the first night
export const PURSE_EACH = 100; // the club puts this up for every member who plays
export const MIN_FIELD = 4; // regulars make it up to this many

export type GameId = 'putt' | 'chip' | 'knock' | 'speed' | 'demo';
export type PartyGame = { id: GameId; name: string; icon: string; color: string; rules: string[]; intro: string };
export const GAMES_OF: Record<GameId, PartyGame> = {
  putt: {
    id: 'putt', name: 'Longest Putt', icon: '⛳', color: '#1f8a5a',
    rules: ['Start at 10 feet. Hole it and move back.', 'Two misses and you’re done.', 'The longest putt holed wins.'],
    intro: 'A putting contest. Finally, something civilised.',
  },
  chip: {
    id: 'chip', name: 'Chip Roulette', icon: '🎰', color: '#7a3fb0',
    rules: ['The reels pick a horrid spot. Everyone gets the same one.', 'Three spots, one shot from each.', 'Lowest total distance from the pin wins.'],
    intro: 'I chose these spots personally. You are not going to enjoy them.',
  },
  knock: {
    id: 'knock', name: 'Knockout', icon: '🥊', color: '#c23b2e',
    rules: ['Everyone hits the same shot at once.', 'The farthest from the pin goes home.', 'Each round is longer. Last one left wins.'],
    intro: 'Somebody is going home early. I do hope it isn’t anyone I like.',
  },
  speed: {
    id: 'speed', name: 'Speed Hole', icon: '⚡', color: '#d98a12',
    rules: ['One hole, everybody at once.', 'Don’t wait. Hit it, find it, hit it again.', 'First ball in the cup wins.'],
    intro: 'Running is forbidden on club grounds. Tonight I shall look the other way.',
  },
  demo: {
    id: 'demo', name: 'Demolition', icon: '💥', color: '#1f5fae',
    rules: ['Pull back, aim, let go.', 'Five balls. Break as much as you can.', 'The biggest bill wins.'],
    intro: 'Wait. That’s my furniture. Why is my furniture out there?',
  },
};

// ---------- the clock, in seconds ----------
export const INTRO = 24;
export const SPIN = 9;
export const RULES = 10;
export const PLAY = 100;
export const SCORES = 13;
export const SLOT = SPIN + RULES + PLAY + SCORES;
export const NIGHT_GAMES = 4;
export const FINALE_AT = INTRO + NIGHT_GAMES * SLOT;
export const FINALE = 45;

// a time of day in New York as a moment (the clocks changing included)
export function eastern(day: string, h: number, m: number): number {
  const [y, mo, d] = day.split('-').map(Number);
  const hour = (t: number) => Number(new Intl.DateTimeFormat('en-US', { timeZone: GAME_TZ, hour: 'numeric', hourCycle: 'h23' }).format(t));
  for (const off of [4, 5]) {
    const t = Date.UTC(y, mo - 1, d, h + off, m);
    if (hour(t) === h) return t;
  }
  return Date.UTC(y, mo - 1, d, h + 5, m);
}
export const doorsAt = (day: string) => eastern(day, 21, 0);
export const startAt = (day: string) => eastern(day, 21, 5);
export const overAt = (day: string) => startAt(day) + (FINALE_AT + FINALE) * 1000;

export type Phase = { k: 'before' | 'doors' | 'intro' | 'spin' | 'rules' | 'play' | 'scores' | 'finale' | 'over'; g: number; t: number; left: number };
// where the show is: which game (g), how far into this part (t) and how long it has left, in seconds
export function phaseAt(start: number, now: number, doors = 300): Phase {
  const s = (now - start) / 1000;
  if (s < -doors) return { k: 'before', g: 0, t: 0, left: -doors - s };
  if (s < 0) return { k: 'doors', g: 0, t: s + doors, left: -s };
  if (s < INTRO) return { k: 'intro', g: 0, t: s, left: INTRO - s };
  if (s < FINALE_AT) {
    const g = Math.floor((s - INTRO) / SLOT);
    let t = s - INTRO - g * SLOT;
    for (const [k, n] of [['spin', SPIN], ['rules', RULES], ['play', PLAY], ['scores', SCORES]] as const) {
      if (t < n) return { k, g, t, left: n - t };
      t -= n;
    }
  }
  if (s < FINALE_AT + FINALE) return { k: 'finale', g: NIGHT_GAMES - 1, t: s - FINALE_AT, left: FINALE_AT + FINALE - s };
  return { k: 'over', g: NIGHT_GAMES - 1, t: 0, left: 0 };
}
export const playStarts = (start: number, g: number) => start + (INTRO + g * SLOT + SPIN + RULES) * 1000;

// tonight's four: three of the golf games in any order, and Demolition always last. The wheel lands on them.
export function lineup(day: string): GameId[] {
  const rng = makeRng(`party:${day}`);
  const pool: GameId[] = ['putt', 'chip', 'knock', 'speed'];
  const out: GameId[] = [];
  while (out.length < NIGHT_GAMES - 1) out.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  return [...out, 'demo'];
}

// ---------- who's playing ----------
export type Guest = { id: string; name: string; spec: GolferSpec; bot?: boolean };
const MO_SPEC: GolferSpec = { ...DEFAULT_SPEC, skin: '#a8704a', build: 'heavy', hair: 'bald', face: 'beard', hairColor: '#1e1611', top: 'vest', topColor: '#f4f1e8', accent: '#7a1f2b', bottomsColor: '#2b2b2b', hat: 'none', glove: false, shoes: 'black' };
const DAISY_SPEC: GolferSpec = { ...DEFAULT_SPEC, build: 'athletic', hair: 'ponytail', hairColor: '#b78a52', top: 'polo', topColor: '#e9b9c2', bottoms: 'skirt', bottomsColor: '#f4f1e8', hat: 'visor', glove: false };
export const REGULARS: Guest[] = [
  { id: 'bot:hank', name: 'Hank', spec: HANK_SPEC, bot: true },
  { id: 'bot:daisy', name: 'Daisy', spec: DAISY_SPEC, bot: true },
  { id: 'bot:mo', name: 'Mo', spec: MO_SPEC, bot: true },
];
export const withRegulars = (members: Guest[]): Guest[] => [...members, ...REGULARS.slice(0, Math.max(0, MIN_FIELD - members.length))];

// ---------- a score: more is always better (v), and how it reads ----------
export type Score = { v: number; label: string };
export const PUTTS = [10, 15, 20, 28, 36, 46, 58, 70, 84, 100]; // feet
export const puttScore = (best: number, misses: number): Score => ({ v: best ? best - misses / 10 : 0, label: best ? `${best} ft` : 'None holed' });
export const CHIP_LOST = 80; // feet, for a ball lost, or not hit in time
export const chipScore = (feet: number[]): Score => {
  const total = Math.round([0, 1, 2].reduce((a, i) => a + Math.min(CHIP_LOST, feet[i] ?? CHIP_LOST), 0) * 10) / 10;
  return { v: 1000 - total, label: `${total} ft in all` };
};
export const speedScore = (secs: number | null, away = 999): Score =>
  secs === null ? { v: Math.max(0, 400 - Math.min(400, away)) / 10, label: 'Still out there' } : { v: 1000 - Math.round(secs * 10) / 10, label: `${secs.toFixed(1)} s` };
export const demoScore = (bill: number): Score => ({ v: bill, label: `$${Math.round(bill).toLocaleString('en-US')}` });

// Knockout: three rounds, each this long. A shot has to be away by SWING_BY; at TALLY the round is settled.
export const ROUND = 33;
export const SWING_BY = 19;
export const TALLY = 28;
export const KNOCK_LOST = 400;
// how many are left after each round
export const keepAfter = (field: number): number[] => {
  const one = Math.max(3, Math.ceil(field * 0.6));
  return [Math.min(one, Math.max(2, field - 1)), 2, 1];
};
// who's still in after a round, from the feet each finished from the pin (level: whoever's listed first)
export function knockout(field: string[], feet: Record<string, number>[], rounds: number): string[] {
  let left = field;
  const keep = keepAfter(field.length);
  for (let r = 0; r < rounds; r++) {
    const f = (id: string) => feet[r]?.[id] ?? KNOCK_LOST;
    left = [...left].sort((a, b) => f(a) - f(b) || field.indexOf(a) - field.indexOf(b)).slice(0, keep[r]);
  }
  return left;
}
// out: the round (0 to 2) someone went out in, or 3 for the winner
export const knockScore = (out: number, ft: number): Score => ({ v: out * 1000 + Math.max(0, 500 - ft), label: out >= 3 ? 'Last one standing' : `Out in round ${out + 1}` });

// ---------- the regulars' play: worked out from the date, the same on every phone ----------
const round1 = (n: number) => Math.round(n * 10) / 10;
export function botRound(day: string, g: number, who: string, r: number): number {
  const rng = makeRng(`party:${day}:${g}:${who}:k${r}`);
  if (rng.next() < 0.07) return KNOCK_LOST;
  // the middle of three goes: mostly 20 to 60 feet, a little wider each round
  const three = [rng.next(), rng.next(), rng.next()].sort((a, b) => a - b)[1];
  return round1(6 + three * (75 + r * 18));
}
export function botScore(day: string, g: number, game: GameId, who: string): Score {
  const rng = makeRng(`party:${day}:${g}:${who}`);
  const u = () => rng.next();
  if (game === 'putt') {
    let best = 0;
    let misses = 0;
    for (const ft of PUTTS) {
      const odds = Math.max(0.12, 1.02 - ft / 62);
      while (misses < 2 && u() > odds) misses++;
      if (misses >= 2) break;
      best = ft;
    }
    return puttScore(best, misses);
  }
  if (game === 'chip') return chipScore([0, 1, 2].map(() => round1(5 + (u() * 0.6 + u() * 0.4) * 38)));
  if (game === 'speed') return u() < 0.1 ? speedScore(null, 60) : speedScore(38 + (u() * 0.5 + u() * 0.5) * 48);
  if (game === 'demo') return demoScore(Math.round((9000 + (u() * 0.5 + u() * 0.5) * 34000) / 50) * 50);
  return knockScore(0, KNOCK_LOST); // (Knockout is played out round by round: see botRound)
}

// ---------- points: as party_points in schema.sql ----------
export const POINTS = [10, 7, 5, 4, 3, 2];
export type ScoreRow = { game: number; who: string; v: number; label: string };
// each game's points: by place, a tie sharing the better one; nothing for no score
export function pointsFor(rows: ScoreRow[], game: number): Map<string, number> {
  const on = rows.filter((r) => r.game === game);
  return new Map(on.map((r) => [r.who, POINTS[on.filter((x) => x.v > r.v).length] ?? 1]));
}
export function standings(rows: ScoreRow[], field: Guest[], games = NIGHT_GAMES): { guest: Guest; points: number; last: number }[] {
  const per = Array.from({ length: games }, (_, g) => pointsFor(rows, g));
  return field
    .map((guest) => ({ guest, points: per.reduce((a, m) => a + (m.get(guest.id) ?? 0), 0), last: per[games - 1]?.get(guest.id) ?? 0 }))
    .sort((a, b) => b.points - a.points || b.last - a.last || a.guest.name.localeCompare(b.guest.name));
}
// the night's winner: a regular can top the table, but the crown and the purse are for members
export const crowned = (rows: ScoreRow[], field: Guest[]) => standings(rows, field).find((s) => !s.guest.bot && s.points > 0)?.guest ?? null;
