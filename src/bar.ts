// The Nineteenth Hole's games, on the wall behind Mo's bar. Two weekly contests (Monday to Sunday, Eastern), best
// score of the week counts, play as often as you like:
//   Mini golf: the six holes of Hollow Hills, putter only. Fewest strokes wins.
//   Long drive: three swings off the tee of the week's longest hole, in the day's wind, the last two with a fireball.
//   Longest ball that stays in play. A daily board (Nov 17): only today's swings count.
//   The Target Range: ten balls at six ringed targets, streaks multiply (src/targets.ts). One counted game a day, a
//   daily board.
//   The Midway (Eli's game): three carnival holes, one counting round a day, fewest strokes. Any more are for fun.
import { SCALE } from './golf3d/clubs';
import { HOLLOW_HILLS_PAR } from './golf3d/minigolf';
import { MIDWAY_PAR } from './golf3d/midway';
import { NORTH_POLE_PAR } from './golf3d/northpole';
import type { V2 } from './golf3d/types';

export type BarGame = 'minigolf' | 'drive' | 'members' | 'midway' | 'targets' | 'northpole';
// the daily boards (only today's scores count); the rest run Monday to Sunday
export const DAILY_BOARD: BarGame[] = ['drive', 'targets'];
export const DRIVES = 3;

// Monday of this week, Eastern, as YYYY-MM-DD
export function weekOf(today: string) {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// mini golf: fewest strokes, kept as minus the strokes so higher is better on every board on the wall
export const minigolfScore = (strokes: number) => -strokes;
const minigolfLabel = (score: number) => {
  const strokes = -score;
  const d = strokes - HOLLOW_HILLS_PAR;
  return `${strokes} strokes (${d === 0 ? 'E' : d > 0 ? `+${d}` : `−${-d}`})`;
};

export const driveYards = (from: V2, end: V2) => Math.round((Math.hypot(end.x - from.x, end.y - from.y) * SCALE) / 3);
// the Midway and the North Pole: strokes, and against par
const parLabel = (score: number, par: number) => {
  const d = -score - par;
  return `${-score} (${d === 0 ? 'E' : d > 0 ? `+${d}` : `−${-d}`})`;
};
export const scoreLabel = (game: BarGame, score: number) =>
  game === 'drive' ? `${Math.round(score)} yd` : game === 'targets' ? `${Math.round(score)} pts` : game === 'members' ? `${-score} strokes` : game === 'midway' ? parLabel(score, MIDWAY_PAR) : game === 'northpole' ? parLabel(score, NORTH_POLE_PAR) : minigolfLabel(score);
export const gameName = (game: BarGame) => (game === 'drive' ? 'Long drive' : game === 'targets' ? 'The Target Range' : game === 'members' ? "Members' Course" : game === 'midway' ? 'The Midway' : game === 'northpole' ? 'The North Pole' : 'Hollow Hills Mini Golf');
