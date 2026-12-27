import { clubNews } from '../clubnews';
import { freshBeforeCard } from '../version';
// A full round: every hole of this period's course in one go, then the card goes up on the board. From Nov 8 that's
// today's card: one a day counts, locked at the first swing, and picked up where it left off if it's cut short.
// A preview round (the admin, every hole of a course still to come) and a practice round (any member: the first few
// holes of the next course, or the whole of the week's course once cards start) are played the same way but never posted.
import { face } from '../faces';
import { api } from '../api';
import type { PoleState, Snapshot } from '../api/types';
import { crest } from '../brand';
import { sfx } from '../fx/sound';
import { Course3D, planVisits, scoreName, type Ghost } from '../golf3d/engine';
import { cardsFor, cardsOn, openPurseOn, todayInGameTz } from '../day';
import { inPoly, isWater, surfaceAt } from '../golf3d/terrain';
import { BONUS, FIR_GIR_FROM, MONSTER_PUTT_FT, puttBonus, SECRET_FEATS, shotBonus, shotName } from '../bonus';
import type { CardToday, FieldRow, RoundShot, Spot } from '../api/types';
import { courseFor, type Course } from '../golf3d/courses';
import { conditionsFor, WIND_PER_MPH } from '../golf3d/conditions';
import { CLUB_SWING, SCALE } from '../golf3d/clubs';
import { shoutSheet } from './shoutouts';
import { store } from '../storage';
import { payTrophies } from './trophyroom';
import { bindPreviewControls, releaseNight, restoreNight } from './previewControls';
import { hostChip, REGINALD } from '../host';
import { myBest, toParLabel } from '../standings';
import { refresh, requireSession } from '../state';
import { esc, navigate, render } from '../ui';
import { toast } from '../nudges';
import { ask as confirm, tell } from '../dialog';
import { openFeedback } from './feedback';
import { joinPractice, leavePractice } from './practice';
import { range, TARGETS } from '../golf3d/practice/range';
import { shortgame, STATIONS } from '../golf3d/practice/shortgame';
import { scoreClass } from './home';
import { DAILY_TRIES, dailyShot } from '../daily';
import { aceShot } from '../acepot';
import { LIVE_WAIT, LiveGroup, type LivePlayer } from '../live';
import { HANK } from '../staff';
import { askReginald } from '../reginald';
import { DRIVES, driveYards, minigolfScore, type BarGame } from '../bar';
import { NET, netShot, RINGS, streakMult, TARGET_BALLS, TARGETS as RANGE_TARGETS, type Hit } from '../targets';
import { heightAt } from '../golf3d/terrain';
import { targetRange } from '../golf3d/practice/targets';
import { driveRange } from '../golf3d/practice/driverange';
import { HOLLOW_HILLS } from '../golf3d/minigolf';
import { MIDWAY } from '../golf3d/midway';
import { landCurses, pickPower } from './prizecounter';
import { buildHole } from '../designer/hole';
import { isHole } from '../designer/desk';
import type { Hole } from '../golf3d/types';
import { barSummary } from './bar';
import { poleSummary } from './northpole';
import { NORTH_POLE, POLE_FROM, POLE_ROUNDS, poleOffHole, poleOpen, poleShown } from '../golf3d/northpole';
import { board } from '../standings';
import { clubPurse, money, openPurse, openPurseOf, placeLabel, purseOf } from '../purse';
import { canShare, dailySummary, share, shotSummary } from './daily';
import { dailyHoles, isShotDay, SHOT_ALL, SHOT_HOLES, SHOT_TRIES, ftLabel, totalFt } from '../dailyholes';
import { aceWin, bigMoment } from './acewin';
import { scorePop } from './moments';
import { KIND_NAME, packShot, unpackShot, withHoleNo, type ReplayData, type ReplayHole, type ReplayKind } from '../replay';
import { courseHoles, tidyCourse, type DesignerMark } from '../designer/course';
import type { WhatsNew } from '../golf3d/courses';
import type { DuelResult, LiveCourse } from '../api/types';
import { golferThumb } from '../golf3d/golfer';
import { portrait, specOf } from '../avatar';
import { courseById } from '../golf3d/courses';
import { periodOf } from '../day';

// keep the shot just played as a replay (the server keeps your best of each kind today)
// Replays must play on the hole, and to the cup, they were hit on (THE RULE in src/replay.ts). keepShot checks the
// ReplayHole against the hole the engine is playing and won't save one that wouldn't replay true.
function keepShot(g: Course3D, kind: ReplayKind, score: number, hole: ReplayHole, label: string) {
  const p = g.lastPlayed;
  const playing = g.playing;
  if (!p || !playing) return;
  const target = replayHoleOf(hole);
  if (!target || target.id !== playing.id) {
    console.error(`Replay not kept: ${JSON.stringify(hole)} is ${target?.id ?? 'no hole'}, but the shot was played on ${playing.id}`);
    return;
  }
  const end = p.r.frames[p.r.frames.length - 1];
  if (p.r.holed && end && Math.hypot(end.x - playing.cup.x, end.y - playing.cup.y) > 2) {
    console.error(`Replay not kept: it went in, but its ball finishes ${Math.hypot(end.x - playing.cup.x, end.y - playing.cup.y).toFixed(1)} from the cup`);
    return;
  }
  void api.saveReplay(requireSession(), kind, score, packShot(p, hole, label, playing.cup)).catch(() => {});
}

// The one place a ReplayHole becomes a hole, for saving and for watching (THE RULE in src/replay.ts)
export function replayHoleOf(h: ReplayHole): Hole | undefined {
  return h.kind === 'card'
    ? courseById(h.course)?.holes[h.i]
    : h.kind === 'pole'
    ? poleOffHole(h.n)
    : h.kind === 'shot'
      ? dailyHoles(h.day).holes[h.n - 1]?.hole
      : h.kind === 'daily'
        ? dailyShot(h.day).hole
        : h.kind === 'ace'
          ? aceShot(h.day).hole
          : h.kind === 'drive'
            ? driveHole(courseFor(periodOf(h.day)))
            : targetRange;
}
import { cardStatus, elsewhereLine } from './cardnote';
import { earned, plaques } from '../trophies';

let game: Course3D | null = null;

// for screens elsewhere that run their own play on the course (the playoff): closeRound tidies it away too
export const useGame = (g: Course3D) => void (game = g);

export function closeRound() {
  leavePractice();
  game?.destroy();
  game = null;
  document.body.classList.remove('court-open');
}

// Everyone else who has played today: their best round of the day, on today's pins and wind.
function todaysField(snap: Snapshot): Ghost[] {
  const best = new Map<string, Snapshot['rounds'][number]>();
  for (const r of snap.rounds) {
    if (r.playerId === snap.me || !r.spots || todayInGameTz(new Date(r.createdAt)) !== snap.today) continue;
    const b = best.get(r.playerId);
    if (!b || r.total < b.total) best.set(r.playerId, r);
  }
  return [...best.values()].flatMap((r) => {
    const p = snap.players.find((x) => x.id === r.playerId);
    return p ? [{ id: p.id, pid: p.id, name: p.name, avatar: p.avatar, spots: r.spots!, holes: r.holes }] : [];
  });
}

// A made-up field for the Committee's rehearsal: up to four other members, each somewhere sensible on every hole with
// a believable score, so the course looks as it will with people out on it
function sampleField(snap: Snapshot, course: Course): Ghost[] {
  const others = snap.players.filter((p) => p.id !== snap.me).slice(0, 4);
  return others.map((p) => ({
    pid: p.id,
    name: p.name,
    avatar: p.avatar,
    holes: course.holes.map((h) => Math.max(2, h.par + [-1, 0, 0, 0, 1, 1, 2][Math.floor(Math.random() * 7)])),
    spots: course.holes.map((h) => {
      for (let t = 0; t < 12; t++) {
        const f = 0.45 + Math.random() * 0.4;
        const p = { x: h.tee.x + (h.cup.x - h.tee.x) * f + (Math.random() - 0.5) * 30, y: h.tee.y + (h.cup.y - h.tee.y) * f + (Math.random() - 0.5) * 30 };
        const s = surfaceAt(h, p);
        if ((s === 'fairway' || s === 'rough' || s === 'fringe') && !isWater(h, p) && inPoly(p, h.border)) return p;
      }
      return null;
    }),
  }));
}

// The round as a text for the group chat: the course and day, the score, and a square for each hole
// (⭐ ace, 🟪 eagle or better, 🟩 birdie, ⬜ par, 🟨 bogey, 🟥 double or worse)
function scoreShare(course: Course, scores: number[], total: number, toPar: number, card: boolean, rehearsal: boolean) {
  const sq = (s: number | undefined, par: number) => (s === undefined ? '▫️' : s === 1 ? '⭐' : s <= par - 2 ? '🟪' : s === par - 1 ? '🟩' : s === par ? '⬜' : s === par + 1 ? '🟨' : '🟥');
  const day = new Date(`${todayInGameTz()}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const what = rehearsal ? 'Preview' : card ? "Today's card" : 'Round';
  return `⛳ Claude Country Club\n${course.name.replace(/ Course$/, '')} · ${day}\n${what}: ${total} (${toParLabel(toPar)})\n${course.holes.map((h, i) => sq(scores[i], h.par)).join('')}\n${location.origin}`;
}

// After a practice round, a nudge for the group chat: what you went round in, and a dig at everyone who hasn't
function practiceShare(course: Course, scores: number[], total: number, toPar: number, live: boolean) {
  const sq = (s: number | undefined, par: number) => (s === undefined ? '▫️' : s === 1 ? '⭐' : s <= par - 2 ? '🟪' : s === par - 1 ? '🟩' : s === par ? '⬜' : s === par + 1 ? '🟨' : '🟥');
  const name = course.name.replace(/ Course$/, '');
  const dig = live ? "Practice is open. Tomorrow's card won't play itself." : 'It opens Sunday. Some of us have practised. Have you?';
  return `⛳ Practised ${name}: ${total} (${toParLabel(toPar)})\n${course.holes.map((h, i) => sq(scores[i], h.par)).join('')}\n${dig}\n${location.origin}`;
}

// All of today's cards are in: practise as much as you like. In the Committee's rehearsal, the same screen, with a way
// to deal a fresh card and go again.
function cardIn(snap: Snapshot, dry?: Course, at?: CardToday) {
  const away = at?.club ? elsewhereLine(at) : null;
  render(`<main class="narrow card-in">
    <p class="eyebrow">${esc((dry ?? courseFor(snap.month)).name)}${dry ? ' · rehearsal' : ''}</p>
    <h1>${away ? away.head : "All of today's cards are in"}</h1>
    ${hostChip(away ? 'Five cards a day, whichever clubs you play them in. Practice here is open, and nobody counts it.' : 'Five cards a day, and your best one is on the board. The course is open for practice until midnight. Nobody counts those.', 'dry')}
    ${away && !at!.done ? `<div class="summary-actions"><a class="btn" href="#/" data-go-club="${esc(at!.clubId ?? '')}">${away.go}</a></div>` : ''}
    <div class="summary-actions"><a class="btn" href="${dry ? `#/preview/${dry.id}` : '#/round/practice'}">Practice round</a><a class="btn ghost" href="${dry ? '#/admin' : '#/'}">${dry ? 'Back to the Committee Room' : 'Back to the club'}</a></div>
    ${dry ? '<p class="fine">This is what a member sees after their card on Sunday. Nothing was posted. <button class="link" data-dry-reset>Deal a fresh card and rehearse again</button></p>' : ''}
  </main>`);
  const reset = document.querySelector<HTMLButtonElement>('[data-dry-reset]');
  if (reset)
    reset.onclick = () => {
      store.set(DRY_CARD, '');
      void round(snap, { course: dry, dry: true });
    };
}

// The Committee's rehearsal of Sunday's card: the member's card flow exactly (it locks at the first swing, saves after
// every stroke, picks up where it left off, and ends on the card-in screen), with the card kept on this device instead
// of the club's database, so nothing is posted or paid.
const DRY_CARD = 'ccc-dry-card';
export function dryToday(course: string): CardToday {
  try {
    const c = JSON.parse(store.get(DRY_CARD) || 'null') as (CardToday & { day: string }) | null;
    if (c && c.course === course && c.day === todayInGameTz()) return c;
  } catch {
    /* start a fresh one */
  }
  return { done: false, id: -1, course, scores: [], shots: 0, spots: [], feats: [] };
}
// the rehearsal's card thrown away: a fresh one next time
export const dryForget = () => store.set(DRY_CARD, '');
const drySave = (c: CardToday) => store.set(DRY_CARD, JSON.stringify({ ...c, day: todayInGameTz() }));

// classic: free play on a course of weeks gone by, for the course record (posted to free_rounds, never counted)
// live: a live round with friends (src/live.ts): today's card, with the group's shots flying as ghosts, honors on each
// tee and a wait at each green
export async function round(snap: Snapshot, opts: { course?: Course; holes?: number; practice?: boolean; dry?: boolean; classic?: boolean; notes?: WhatsNew; live?: { id: number; players: LivePlayer[] } } = {}) {
  closeRound();
  const preview = !!opts.course;
  // the Committee rehearsing a member's card (see dryToday)
  const dry = !!opts.dry && !!opts.course && !opts.practice;
  const full = opts.course ?? courseFor(snap.month);
  // a practice round of the week's own course (once cards start), rather than the next course's preview holes
  const livePractice = !!opts.practice && full.id === courseFor(snap.month).id;
  // today's card: null when it isn't a card (a preview, practice, before Nov 8, or a database without cards yet)
  let today: CardToday | null = null;
  let cardId: number | null = null;
  if (dry) {
    today = dryToday(full.id);
    if (today.done) return cardIn(snap, full);
    cardId = -1;
  } else if (!preview && cardsOn(snap.month)) {
    today = await api.cardToday(requireSession()).catch(() => null);
    if (today?.club) return cardIn(snap, undefined, today);
    if (today?.done) return cardIn(snap);
    if (today) {
      // an app on an out-of-date version reloads before the card opens, so nobody plays a card that can't count
      if (await freshBeforeCard()) return;
      try {
        cardId = await api.startRound(requireSession(), full.id, true, full.holes.map((h) => h.par));
      } catch (err) {
        if (/already in|cards are in|going at/i.test((err as Error).message)) return cardIn(snap);
        if (/course has changed/i.test((err as Error).message)) {
          render(`<main class="narrow"><h1>The course has changed</h1><p class="muted">It changed since your app opened. Reload to play today's card on the new course. Nothing has been played, and your card is still waiting.</p><button class="btn big" onclick="location.reload()">Reload</button></main>`);
          return;
        }
      }
    }
  }
  const card = !!today;
  // a card cut short picks up where it left off (on this course, today)
  const resume = card && today!.course === full.id && (today!.scores.length > 0 || today!.shots > 0) ? today! : null;
  // a practice round plays just the first few holes
  const holes = full.holes.slice(0, opts.holes ?? full.holes.length);
  const course: Course = { ...full, holes, par: holes.reduce((a, h) => a + h.par, 0) };
  const me = snap.players.find((p) => p.id === snap.me)!;
  const before = myBest(snap);
  // the Trophy Room as it stood before this round, so the summary can say what the round unlocked
  const shelfBefore = !preview && !opts.practice ? api.trophyProgress(requireSession()).catch(() => null) : Promise.resolve(null);
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let quit = false;
  try {
    game = new Course3D(el, me.avatar, () => {
      quit = true;
      closeRound();
      // leaving the rehearsal goes back to the Committee Room, where its Play tile now shows the card in progress
      navigate(dry ? '#/admin' : '#/');
    });
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/">Back to the club</a></main>`);
    return;
  }
  // a practice round is a practice session: joined here, ended when they leave or finish
  if (opts.practice) {
    game.leaveText = 'Leave';
    game.howTo = 'practice';
    game.onShot = joinPractice(livePractice ? 'course' : 'caldera').shot;
  }
  // today's players are on this period's course, not the preview: the club's at once, then everyone's from every club
  // (each person once) when it arrives, from the next hole the course is set out
  if (!preview) {
    game.setGhosts(todaysField(snap));
    const g = game;
    let seen: FieldRow[] | null = null;
    let asked = 0;
    const field = () => {
      if (Date.now() - asked < 90_000 || document.hidden) return;
      asked = Date.now();
      void api
        .courseField(requireSession(), course.id)
        .then((rows) => {
          if (game !== g) return;
          g.setGhosts(
            rows.filter((r) => !r.mine).map((r) => ({ id: r.localId ?? undefined, pid: r.localId ?? undefined, name: r.name, avatar: r.avatar, spots: r.spots, holes: r.holes, club: r.club, away: !r.localId, going: r.going })),
          );
          // who just did what, out there now: said quietly between shots
          // (not in a live round: the group's own strip is there)
          if (!opts.live) for (const line of clubNews(seen, rows, course.holes.map((h) => h.par))) g.news(line);
          seen = rows;
        })
        .catch(() => {});
    };
    field();
    // asked again only while you're walking up to a ball, and at most every minute and a half
    g.onLineUp = field;
  }
  // the rehearsal puts a few of the club's members out on the course, as Sunday's field would look
  else if (!opts.practice && !opts.classic) game.setGhosts(sampleField(snap, course));
  // tap another member out on the course: their card, and a kudos or a chirp to send them
  game.onGhostTap = (g) => shoutSheet(el, g, course, snap.players.find((p) => p.id === g.pid), g.club ?? snap.groupName);
  if (!store.get('ccc-shout-tip') && (preview ? !opts.practice : todaysField(snap).length)) {
    store.set('ccc-shout-tip', '1');
    const tip = document.createElement('p');
    tip.className = 'shout-tip';
    tip.textContent = 'Tap a member out on the course to see their card and send them kudos, or a chirp.';
    el.appendChild(tip);
    window.setTimeout(() => tip.remove(), 7000);
  }
  // a hole with a stadium fills its stands with everyone in the Open who has played it this period
  const standsAt = course.holes.findIndex((h) => h.decor.some((d) => d.kind === 'stands'));
  if (standsAt >= 0 && !preview) {
    const g = game;
    void api
      .openBoard(requireSession())
      .then((rows) =>
        g.setGallery(
          rows
            .filter((r) => r.holes[standsAt] !== undefined && r.holes[standsAt] !== null)
            .map((r) => ({ name: r.name, avatar: r.avatar, label: `${scoreName(r.holes[standsAt], course.holes[standsAt].par)} · ${r.club}` })),
        ),
      )
      .catch(() => {});
  }
  game.starter = HANK.firstTee(me.name, snap.today, course.holes[0]?.theme);
  const scores: number[] = resume ? [...resume.scores] : [];
  // who comes by with drinks, and on which holes: different every round
  // (none on a practice of next week's course: that's for Sunday)
  const visits = opts.practice && !livePractice ? [] : planVisits(course.holes.length);
  const spots: Spot[] = resume ? resume.scores.map((_, i) => (resume.spots?.[i] ?? null) as Spot) : [];
  // a counted round logs its start and each hole it reaches, so the Committee can see who stops and where (a card does
  // it as it saves itself)
  const started = preview || card ? Promise.resolve(null) : api.startRound(requireSession(), course.id).catch(() => null);
  const progress = (hole: number, finished = false) =>
    void started.then((id) => (id === null ? undefined : api.roundProgress(requireSession(), id, hole, finished).catch(() => {})));
  const feats = new Set<string>(resume?.feats ?? []);
  // every counted stroke, by hole, posted with the card. A real card keeps its log on the device as it goes, so one
  // picked up after leaving still posts the holes played before (they used to be lost: 4 of 29 cards in the week of Nov 8)
  const SHOTS_KEY = 'ccc-card-shots';
  const shotsFor = card && !dry ? `${snap.me}:${snap.today}:${full.id}` : '';
  const shotLog: RoundShot[] = [];
  if (shotsFor && resume)
    try {
      const kept = JSON.parse(store.get(SHOTS_KEY) ?? 'null') as { card: string; shots: RoundShot[] } | null;
      // only the strokes the card itself remembers: the holes finished, and those so far on the hole in play
      if (kept?.card === shotsFor && Array.isArray(kept.shots)) {
        const done = resume.scores.length;
        shotLog.push(...kept.shots.filter((x) => x.h < done), ...kept.shots.filter((x) => x.h === done).slice(0, resume.shots));
      }
    } catch {
      /* no log kept: the card posts what's played from here */
    }
  else if (shotsFor) store.remove(SHOTS_KEY);
  // and where the ball lies between shots, so a card picked up mid-hole (the phone put down long enough for the browser
  // to drop the page) carries on from there, not from the tee with the strokes still counted (Eli, Nov 29)
  const BALL_KEY = 'ccc-card-ball';
  type KeptBall = { card: string; h: number; strokes: number; pos: { x: number; y: number }; spot: { x: number; y: number } | null };
  let keptBall: KeptBall | null = null;
  if (shotsFor && resume)
    try {
      const k = JSON.parse(store.get(BALL_KEY) ?? 'null') as KeptBall | null;
      // only if it's this card, this hole, and the stroke the server has: a ball still in the air when the page went
      // has no resting place yet, so that one goes back to the tee as before
      if (k?.card === shotsFor && k.h === resume.scores.length && k.strokes === resume.shots && k.strokes > 0 && Number.isFinite(k.pos?.x) && Number.isFinite(k.pos?.y)) keptBall = k;
    } catch {
      /* nothing kept */
    }
  if (shotsFor) {
    if (!keptBall) store.remove(BALL_KEY);
    game.onAimStart = (k) => {
      if (!game) return;
      if (k > 0) store.set(BALL_KEY, JSON.stringify({ card: shotsFor, h: holeAt, strokes: k, ...game.ballAt() }));
      else store.remove(BALL_KEY);
    };
  }
  let holeAt = 0;
  // the Committee's preview is a rehearsal of next week: the reward moments fire as they will on a card, but nothing's paid
  const rehearsal = preview && !opts.practice && !opts.classic;
  const pops = card || rehearsal;
  const unpaid = dry ? 'rehearsal, not paid' : rehearsal ? 'preview, not paid' : '';
  const holeShots = new Map<number, number>();
  // a holed long putt or chip-in, kept until the ball has dropped (the shot is worked out the moment it's struck, and
  // a pop then gave it away: Nov 18)
  let pending: { title: string; amount: number; sub: string } | null = null;
  // fairways and greens in regulation: what this hole has used (penalties in), and the pops waiting for the ball to stop
  let reg = { used: 0, gir: false };
  let regPending: { tier: 'fir' | 'gir'; title: string; amount: number }[] = [];
  const flushReg = () => {
    const due = regPending;
    regPending = [];
    due.forEach((p, k) => window.setTimeout(() => scorePop(el, p.tier, p.title, p.amount, unpaid), k * 900));
  };
  if (!opts.practice && game) game.onRest = flushReg;
  // a course's notes on what's new (Nov 24, Robbie): in the how-to card over the first tee, once the practice has
  // loaded, not a page of their own before it
  if (opts.notes?.length && game) {
    game.whatsNew = opts.notes;
    game.notesFor = esc(course.name);
    game.notesIcon = course.holes[0]?.theme === 'alpine' ? '❄️' : '⛳';
  }
  // a big week's notes, once more on the first counted round of it, for anyone who skipped the practice (Dec 26)
  else if (game && !dry && !opts.practice && !opts.classic && course.whatsNew?.some((n) => typeof n !== 'string') && !localStorage.getItem(`ccc-new-${course.id}`)) {
    localStorage.setItem(`ccc-new-${course.id}`, '1');
    localStorage.setItem('ccc-flight-note', '1');
    game.whatsNew = course.whatsNew;
    game.notesFor = esc(course.name);
  }
  // the Emerald Coast took on the new ball flight mid-week (Dec 24): said once, on the first tee
  else if (game && !dry && !opts.classic && course.flight === 'real' && !localStorage.getItem('ccc-flight-note')) {
    localStorage.setItem('ccc-flight-note', '1');
    game.whatsNew = ['The ball flies like the North Pole now. Backspin bites.', 'Swing into the red to nuke a drive.', 'Tap Stock for a punch or a flop.'];
    game.notesFor = esc(course.name);
    game.notesIcon = '⛳';
  }
  if (!opts.practice)
    game.onShotLog = (s) => {
      // the moments worth a cheer, on a daily card only (practice and replays earn nothing)
      const first = !holeShots.get(holeAt);
      holeShots.set(holeAt, (holeShots.get(holeAt) ?? 0) + 1);
      if (first) pending = null;
      // a fairway or a green in regulation (Nov 24): worked out now, popped when the ball comes to rest
      if (first) reg = { used: 0, gir: false };
      const hole = course.holes[holeAt];
      if (pops && hole && todayInGameTz() >= FIR_GIR_FROM) {
        const rest = surfaceAt(hole, { x: s.t[0], y: s.t[1] });
        reg.used += 1 + s.x;
        if (first && hole.par >= 4 && !s.x && !s.i && rest === 'fairway') regPending.push({ tier: 'fir', title: 'Fairway', amount: BONUS.fir });
        if (!reg.gir && !s.x && (rest === 'green' || s.i) && reg.used <= hole.par - 2) {
          reg.gir = true;
          regPending.push({ tier: 'gir', title: 'Green in regulation', amount: BONUS.gir });
        }
      }
      if (pops && s.i) {
        const ft = Math.round(Math.hypot(s.t[0] - s.f[0], s.t[1] - s.f[1]));
        if (s.c === 'putter' && puttBonus(ft)) pending = { title: ft >= MONSTER_PUTT_FT ? 'Monster putt' : 'Long putt', amount: puttBonus(ft), sub: unpaid || `${ft} ft` };
        else if (s.c !== 'putter' && s.l !== 'green' && !first) pending = { title: 'Chip-in', amount: BONUS.chipin, sub: unpaid || 'from off the green' };
      }
      // the first time a swing past 100% goes badly wrong, say what the red zone is (once a device)
      if (s.p >= 1.05 && Math.abs(s.e) >= 0.5 && s.c !== 'putter' && !store.get('ccc-overswing-tip')) {
        store.set('ccc-overswing-tip', '1');
        const tip = document.createElement('p');
        tip.className = 'shout-tip';
        tip.textContent = `That was an overswing. Past the 100% line the gold is smaller and the needle quicker.${s.c === 'driver' ? ' Hit the gold there and you nuke it.' : ''} Stop the bar on the line for a full, safe swing.`;
        el.appendChild(tip);
        window.setTimeout(() => tip.remove(), 9000);
      }
      if (!preview && shotLog.length < 150) {
        shotLog.push({ ...s, h: holeAt });
        if (shotsFor) store.set(SHOTS_KEY, JSON.stringify({ card: shotsFor, shots: shotLog }));
      }
    };
  // secrets this member has found before (on any card), so only a first find pays
  const foundBefore = new Set(me.feats ?? []);
  // a card saves itself after every stroke, so a swing can't be taken back by leaving
  let here = resume?.shots ?? 0; // strokes on the hole being played, for Leave's summary
  const save = (shots: number) => {
    here = shots;
    if (dry) return drySave({ done: false, id: -1, course: full.id, scores: [...scores], shots, spots: scores.map((_, j) => spots[j] ?? null), feats: [...feats] });
    if (cardId !== null)
      void api.cardProgress(requireSession(), cardId, { scores: [...scores], shots, spots: scores.map((_, j) => spots[j] ?? null), feats: [...feats] }).catch(() => {});
  };
  if (card) game.onStroke = save;
  let carry = resume?.shots ?? 0;
  // Leave on a card: where it stands, and that it's forfeited at midnight if it isn't finished (before the first
  // swing nothing is locked yet, so nothing to lose)
  if (card)
    game.quitAsk = () =>
      !scores.length && !here
        ? { title: 'Leave for now?', body: "<p>You haven't swung yet, so today's card hasn't started. It'll be here when you come back.</p>", ok: 'Leave', cancel: 'Keep playing' }
        : {
            title: 'Leave for now?',
            body: `<p class="dlg-card">${esc(cardStatus(course, scores, here))}</p><p>Your card is saved. Come back and finish it <b>before midnight ET</b>, or this card is forfeited.</p>`,
            ok: 'Leave for now',
            cancel: 'Keep playing',
            // give this card up and start the next (Nov 30, Marc): not on the rehearsal
            alt: dry || cardId === null ? undefined : 'Forfeit this card',
          };
  // a card that's going badly: forfeit it, and the next of the day's cards starts straight away (or home, if it was the
  // last). It uses up a card and posts no score.
  if (card && !dry)
    game.quitAlt = async () => {
      if (cardId === null) return;
      const n = (today?.n ?? 0) + 1;
      const of = today?.of ?? 0;
      const last = !of || n >= of;
      const sure = await confirm({
        title: 'Forfeit this card?',
        body: `<p class="dlg-card">${esc(cardStatus(course, scores, here))}</p><p>It won't count, and it uses up card ${n}${of ? ` of ${of}` : ''} today. ${last ? 'It was your last card today.' : `Card ${n + 1} starts straight away.`}</p>`,
        ok: 'Forfeit',
        cancel: 'Keep playing',
        danger: true,
      });
      if (!sure || quit || !game) return;
      try {
        await api.forfeitCard(requireSession(), cardId);
      } catch (e) {
        void tell('Not just now', `<p>${esc((e as Error).message)}</p>`);
        return;
      }
      quit = true;
      store.remove(SHOTS_KEY);
      store.remove(BALL_KEY);
      closeRound();
      navigate(last ? '#/' : '#/round');
    };
  // a live round: my shots go to the group as they're struck, theirs fly here as ghosts on the hole I'm on, nobody tees
  // off out of turn, and the group waits for each other at the green (src/live.ts)
  const live = opts.live && card && !dry ? new LiveGroup(opts.live.id, snap.me, opts.live.players, scores) : null;
  const strip = document.createElement('div');
  strip.className = 'live-strip';
  let waiting = '';
  const drawStrip = () => {
    if (!live) return;
    if (waiting) {
      strip.innerHTML = waiting;
      return;
    }
    const order = live.honors(holeAt);
    strip.innerHTML = `<small>${holeAt ? 'Honors' : 'On the tee'}</small> ${order
      .map((id) => `<span class="${id === snap.me ? 'me' : ''}${live.present(id) ? '' : ' gone'}">${esc(id === snap.me ? 'You' : live.name(id))}${live.done(id) > holeAt ? ' ✓' : ''}</span>`)
      .join('<i>›</i>')}`;
  };
  if (live) {
    el.appendChild(strip);
    const shotsOn = new Map<string, number>();
    const log = game.onShotLog;
    game.onShotLog = (s) => {
      log?.(s);
      const p = game?.lastPlayed;
      if (p) live.shot(holeAt, packShot(p, { kind: 'card', course: course.id, i: holeAt }, me.name));
    };
    live.onShot = (who, hole, d) => {
      if (hole !== holeAt || !game) return;
      const k = `${who.id}:${hole}`;
      shotsOn.set(k, (shotsOn.get(k) ?? 0) + 1);
      game.ghostShot(unpackShot(d), who.name, `Shot ${shotsOn.get(k)}`, who.id);
    };
    live.onChange = drawStrip;
    game.swingGate = (strokes) => {
      if (strokes) return null;
      const ahead = live.aheadOnTee(holeAt);
      return ahead.length ? `${live.name(ahead[0])} has the honor` : null;
    };
    const tick = window.setInterval(() => (game && document.body.contains(strip) ? drawStrip() : (window.clearInterval(tick), live.close())), 1000);
    window.addEventListener('hashchange', () => live.close(), { once: true });
  }
  // at the green: nobody starts the next hole until the group has holed out, or two minutes have gone
  const waitGreen = (hole: number) =>
    new Promise<void>((res) => {
      if (!live || hole >= course.holes.length - 1) return res();
      const t0 = Date.now();
      const iv = window.setInterval(() => check(), 500);
      const check = () => {
        const left = live.stillOn(hole);
        const gone = Date.now() - t0;
        if (quit || !game || !left.length || gone >= LIVE_WAIT) {
          window.clearInterval(iv);
          waiting = '';
          drawStrip();
          return res();
        }
        const s = Math.ceil((LIVE_WAIT - gone) / 1000);
        waiting = `⏳ Waiting on ${esc(left.map((id) => live.name(id)).join(' and '))} to hole out <small>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</small>`;
        drawStrip();
      };
      check();
    });
  // the admin's preview can jump to any hole, or start the one they're on over
  let jump: ((i: number) => void) | null = null;
  if (preview && !opts.practice && !dry && !opts.classic) {
    game.setHoleMenu(course.holes.map((h) => `${h.name} · Par ${h.par}`), (i) => jump?.(i));
    // and a control centre: conditions, drinks, the cart, and moving the ball about (previewControls.ts)
    restoreNight();
    bindPreviewControls(game, el, (visit) => {
      if (visit) visits[holeAt] = visit;
      jump?.(holeAt);
    });
  } else releaseNight(); // a member's round follows the clock
  // a birdie or an eagle pops the moment it drops (an eagle in gold, with a burst at the cup); an albatross or a hole in
  // one waits for the engine's own replay and then gets the whole screen (below)
  game.onHoleDone = (strokes, par) => {
    const h = course.holes[holeAt];
    // an eagle or better on a real card is kept as a replay of the shot that holed it
    if (h && card && !preview && !dry && par - strokes >= 2 && game)
      keepShot(game, 'card', (par - strokes) * 100 + (strokes === 1 ? 500 : 0), { kind: 'card', course: course.id, i: holeAt }, `${strokes === 1 ? 'Hole in one' : shotName(strokes, par)} on ${h.name}`);
    // the ball has dropped: now the chip-in or long putt pops, and a birdie or eagle after it
    const held = pending;
    pending = null;
    // a green in regulation that went straight in (an eagle): it pops quietly first
    flushReg();
    if (held) scorePop(el, 'putt', held.title, held.amount, held.sub);
    const sb = pops && !opts.practice && h ? shotBonus(strokes, par) : 0;
    if (!sb || strokes === 1 || par - strokes >= 3 || !game) return;
    const g = game;
    const score = () => {
      if (par - strokes >= 2) g.burst(h.cup, 5, 0xf2b705);
      scorePop(el, par - strokes >= 2 ? 'eagle' : 'birdie', shotName(strokes, par), sb, unpaid || h.name);
    };
    if (held) window.setTimeout(score, 1400);
    else score();
  };
  for (let i = scores.length; i < course.holes.length; ) {
    const h = course.holes[i];
    holeAt = i;
    const par = course.holes.reduce((a, x, j) => a + (scores[j] === undefined ? 0 : x.par), 0);
    const jumped = new Promise<number>((res) => (jump = res));
    // picking a card up mid-hole: the strokes already played on it, from where the ball lay (or the tee, if this device
    // didn't keep that)
    const from = carry && keptBall ? { pos: keptBall.pos, spot: keptBall.spot } : undefined;
    const played = game.play(h, i + 1, { strokes: scores.reduce((a, b) => a + b, 0), par }, { cart: visits[i], of: course.holes.length, strokes: carry, from, cooler: i === 0 && !carry && !(opts.practice && !livePractice) });
    carry = 0;
    keptBall = null;
    const r = await Promise.race([played, jumped]);
    if (quit || !game) return;
    if (typeof r === 'number') {
      i = r;
      continue;
    }
    scores[i] = r.strokes;
    spots[i] = r.spot;
    // a birdie or better on a card pays (the card is the day's first round): the coins come as it drops
    const sb = pops && !opts.practice ? shotBonus(r.strokes, h.par) : 0;
    if (sb) {
      // a birdie pops; an eagle pops in gold with a burst at the cup; an albatross or a hole in one gets the whole screen
      const under = h.par - r.strokes;
      if (r.strokes === 1 || under >= 3) {
        await bigMoment({
          eyebrow: `${h.name} · Par ${h.par}`,
          title: r.strokes === 1 ? 'HOLE IN ONE!' : 'ALBATROSS!',
          sub: r.strokes === 1 ? 'In with one swing' : `${r.strokes} on a par ${h.par}`,
          amount: sb,
          fine: unpaid ? `A ${unpaid}.` : 'Added to your club bonus.',
          brag: () => `${r.strokes === 1 ? 'Hole in one' : 'Albatross'} on ${h.name} at the Claude Country Club ⛳\n${location.origin}`,
        }).closed;
        if (quit || !game) return;
      }
      // (a birdie or an eagle popped as the ball dropped: onHoleDone, above)
    }
    // a hole's secret, found for the first time on a card
    if (pops && h.secret && r.feats.includes(h.secret.zone) && (rehearsal || (SECRET_FEATS.includes(h.secret.zone) && !foundBefore.has(h.secret.zone)))) {
      foundBefore.add(h.secret.zone);
      coinPop(el, BONUS.secret, 'Secret found', unpaid || h.secret.name);
    }
    r.feats.forEach((f) => feats.add(f));
    if (live) {
      live.holed(scores.slice(0, i + 1));
      await waitGreen(i);
      if (quit || !game) return;
    }
    i++;
    if (card) save(0);
    else if (i < course.holes.length) progress(i + 1);
  }
  if (opts.practice) leavePractice();
  live?.close();
  // the rehearsal's card is in: next time it opens on the card-in screen
  if (dry) drySave({ done: true, id: -1, course: full.id, scores: [...scores], shots: 0, spots: scores.map((_, j) => spots[j] ?? null), feats: [...feats] });
  const total = scores.reduce((a, b) => a + b, 0);
  const toPar = total - course.holes.reduce((a, h, i) => a + (scores[i] === undefined ? 0 : h.par), 0);
  const best = !preview && (!before || toPar < before.total - before.par);
  let posted = true;
  let notPosted = "Couldn't post this round. Check your connection.";
  if (!preview)
    try {
      await api.submitRound(requireSession(), { course: course.id, holes: scores, pars: course.holes.map((h) => h.par), feats: [...feats], spots, card, shots: shotLog });
      progress(course.holes.length, true);
      // a plaque this round earned pays now (trophy money, from Nov 12)
      if (!preview && !dry) void payTrophies(el);
      if (shotsFor) store.remove(SHOTS_KEY);
    } catch (err) {
      posted = false;
      // a round begun before midnight can't count on the new day: say so, rather than blame the connection
      if (/before midnight/i.test((err as Error).message)) notPosted = (err as Error).message;
    }
  // the summary's ledger: one plain row each for the Open, the bonus, the record and any new plaques
  const row = (k: string, v: string, id = '', hidden = false) => `<div class="sl-row"${id ? ` id="${id}"` : ''}${hidden ? ' hidden' : ''}><dt>${k}</dt><dd>${v}</dd></div>`;
  // a classic course: the round goes in for the course record, and the record says where it stands
  let classicLine = '';
  if (opts.classic) {
    const records = await api
      .submitFreeRound(requireSession(), course.id, scores, course.holes.map((h) => h.par))
      .then(() => api.courseRecords(requireSession()))
      .catch(() => null);
    const rec = records?.find((r) => r.course === course.id);
    if (rec)
      classicLine =
        toPar <= rec.toPar && rec.holders?.some((h) => h.name === snap.players.find((p) => p.id === snap.me)?.name)
          ? row('Record', `<b>${toPar < rec.toPar ? 'New course record' : 'Ties the record'}</b> <small>${rec.rounds} rounds ever played on it</small>`)
          : row('Record', `<b>${toParLabel(rec.toPar)}</b> <small>${(rec.holders ?? []).map((h) => esc(h.name)).join(' & ')}${rec.mine !== null ? ` · your best ${toParLabel(rec.mine)}` : ''}</small>`);
  }
  // the club bonus this round earned: the day's first finished round pays, with its birdies or better (src/bonus.ts).
  // The Committee's rehearsal shows it as a card would earn it, not paid.
  const bonus = (() => {
    if (rehearsal) return { first: true };
    if (preview || !posted) return null;
    return { first: !snap.rounds.some((x) => x.playerId === snap.me && todayInGameTz(new Date(x.createdAt)) === todayInGameTz()) };
  })();
  const bonusSum = (() => {
    if (!bonus?.first) return { sum: 0, line: '' };
    const kinds = new Map<string, { n: number; v: number }>();
    scores.forEach((s, i) => {
      const v = shotBonus(s, course.holes[i].par);
      if (!v) return;
      const k = s === 1 ? 'ace' : shotName(s, course.holes[i].par).toLowerCase();
      const x = kinds.get(k) ?? { n: 0, v: 0 };
      kinds.set(k, { n: x.n + 1, v: x.v + v });
    });
    const parts = [`round ${money(BONUS.round)}`, ...[...kinds].map(([k, x]) => `${x.n > 1 ? `${x.n} ${k}s` : `${k}`} ${money(x.v)}`)];
    const sum = BONUS.round + [...kinds.values()].reduce((a, x) => a + x.v, 0);
    return { sum, line: row('Bonus', `<b>+${money(sum)}</b> <small>${parts.join(' · ')}${rehearsal ? ' · preview, not paid' : ''}</small>`) };
  })();
  const bonusLine = bonusSum.line;
  // a counted round ends on Reginald's one question; the answer goes in with the rest of the feedback
  const asking = !opts.practice && !preview && posted;
  // a practice round of the week's course: is today's card in yet? (Reginald's line says which card is next)
  const cardsInToday = snap.rounds.filter((r) => r.playerId === snap.me && r.month === snap.month && todayInGameTz(new Date(r.createdAt)) === snap.today).length;
  const cardInToday = cardsInToday >= (today?.of ?? cardsFor(todayInGameTz()));
  // a card just posted: which of today's it was, and the better of them so far
  const cardNo = (today?.n ?? 0) + 1;
  const dayBest = Math.min(today?.best ?? Infinity, toPar);
  const another = card && posted && !rehearsal && cardNo < (today?.of ?? cardsFor(todayInGameTz()));
  const sheet = document.createElement('div');
  sheet.className = 'summary';
  sheet.innerHTML = `
    <div class="summary-card">
      ${crest(44, 'sum')}
      <p class="eyebrow">${esc(course.name)}${opts.practice ? ' · practice' : ''}</p>
      <h1>${total} <small>${toParLabel(toPar)}</small></h1>
      ${best ? '<p class="pb">Personal best</p>' : ''}
      ${opts.practice ? '' : `<table class="scorecard"><thead><tr>${course.holes.map((_, i) => `<th class="num">${i + 1}</th>`).join('')}<th class="num">Tot</th></tr></thead>
        <tbody><tr class="par">${course.holes.map((h) => `<td class="num">${h.par}</td>`).join('')}<td class="num">${course.par}</td></tr>
        <tr>${course.holes.map((_, i) => scores[i]).map((s, i) => s === undefined ? '<td class="num">–</td>' : `<td class="num" title="${scoreName(s, course.holes[i].par)}"><span class="sc ${scoreClass(s, course.holes[i].par)}">${s}</span></td>`).join('')}<td class="num tot">${total}</td></tr></tbody></table>`}
      ${
        opts.practice
          ? hostChip(!livePractice ? "Nobody's counting. It counts once it opens." : !cardsOn(snap.month) ? "Nobody's counting." : cardInToday ? "Nobody's counting. Today's cards are in; tomorrow brings three more." : cardsInToday ? "Nobody's counting. Your next card is still waiting." : "Nobody's counting. Today's cards are still waiting.", 'dry')
          : preview
            ? hostChip('A private look before the members get at it. I shall say nothing.', 'dry')
            : hostChip(REGINALD.round(toParLabel(toPar), best), best ? 'pleased' : 'dry', 'reg-note')
      }
      <dl class="sum-ledger">
        ${!preview && posted ? row('Open', '', 'purse-line', true) : ''}
        ${bonusLine}${classicLine}
        ${!preview && posted && !opts.practice ? row('Trophies', '', 'trophy-line', true) : ''}
      </dl>
      ${opts.practice ? '' : `<p class="fine">${opts.classic ? 'Free play on a classic course: it counts for the course record only.' : dry ? 'A rehearsal: nothing posted or paid.' : rehearsal ? 'A rehearsal of the card: nothing posted or paid.' : preview ? 'Preview round, not counted.' : posted ? (card ? (another ? `Card ${cardNo} of ${today?.of ?? cardsFor(todayInGameTz())} posted. ${(today?.of ?? cardsFor(todayInGameTz())) - cardNo === 1 ? 'One more' : `${(today?.of ?? cardsFor(todayInGameTz())) - cardNo} more`} today: your best card counts.` : `Card ${cardNo} of ${today?.of ?? cardsFor(todayInGameTz())} posted. Your best card counts today: ${toParLabel(dayBest)}.`) : 'Posted to the board.') : esc(notPosted)}</p>`}
      <div class="summary-actions pair"><button class="btn" data-back>Done</button><button class="btn ghost" data-again>${another ? `Card ${cardNo + 1}` : card ? 'Practice' : opts.practice ? 'Again' : 'Play again'}</button></div>
      <p class="sum-links"><button class="link" data-share-score>${opts.practice ? (canShare() ? 'Send to the group' : 'Copy for the group chat') : canShare() ? 'Share score' : 'Copy score'}</button><span aria-hidden="true">·</span>${asking ? '<button class="link" data-reg-open>Tell Reginald how it played</button>' : '<button class="link" data-feedback>Leave feedback</button>'}</p>
      ${
        asking
          ? `<form class="reg-ask" id="reg-ask" hidden>
        <label for="reg-ask-body"><b>Reginald</b> How did that one play? What would you change?</label>
        <textarea id="reg-ask-body" maxlength="2000" rows="3" required placeholder="Say what you like."></textarea>
        <p class="error" id="reg-ask-err" role="alert"></p>
        <button class="btn" type="submit">Send</button>
      </form>`
          : ''
      }
    </div>`;
  el.appendChild(sheet);
  // any plaque this round unlocked, named quietly under the card
  if (!preview && posted && !opts.practice)
    void shelfBefore
      .then(async (was) => {
        if (!was) return;
        const now = await api.trophyProgress(requireSession());
        if (!now) return;
        const fresh = plaques().filter((pl) => !earned(pl, was) && earned(pl, now));
        const line = sheet.querySelector<HTMLElement>('#trophy-line');
        if (!line || !fresh.length) return;
        line.querySelector('dd')!.innerHTML = `<a href="#/clubhouse/trophies"><b>${fresh.map((pl) => esc(pl.name)).join(' · ')}</b> <small>new ›</small></a>`;
        line.hidden = false;
      })
      .catch(() => {});
  // where this leaves you on the board, and what the purse would pay you if the week ended now
  if (!preview && posted)
    void refresh()
      .then(async (s) => {
        // from Nov 8 the Open pays: your place on it, across every club
        if (openPurseOn(s.month)) {
          const open = await api.openBoard(requireSession());
          const purse = openPurse(open, s.month);
          const meRow = open.find((r) => r.mine);
          const line = sheet.querySelector<HTMLElement>('#purse-line');
          const mine = meRow && purse.pay.get(meRow.playerId);
          if (!line || !mine) return;
          line.querySelector('dd')!.innerHTML = `<b>${placeLabel(mine.place, mine.tied)} of ${open.length}</b> <small>${mine.payout ? `${money(mine.payout)} if it ended now` : `top 10 paid from ${money(openPurseOf(purse.field, s.month))}`}</small>`;
          line.hidden = false;
          return;
        }
        const rows = board(s).filter((r) => r.best);
        const away = !!s.players.find((x) => x.id === s.me)?.away;
        const purse = clubPurse(rows, (id) => !!s.players.find((x) => x.id === id)?.away);
        const mine = purse.pay.get(s.me);
        const line = sheet.querySelector<HTMLElement>('#purse-line');
        if (!line) return;
        // playing from another club: your place here, but no money (your home club pays you)
        if (away) {
          const me = rows.find((r) => r.playerId === s.me);
          if (!me) return;
          const at = rows.filter((r) => r.toPar < me.toPar).length + 1;
          line.querySelector('dt')!.textContent = 'Here';
          line.querySelector('dd')!.innerHTML = `<b>${placeLabel(at, rows.filter((r) => r.toPar === me.toPar).length > 1)} of ${rows.length}</b> <small>paid at ${esc(s.homeName ?? 'your home club')}</small>`;
          line.hidden = false;
          return;
        }
        if (!mine) return;
        line.querySelector('dt')!.textContent = 'Club';
        line.querySelector('dd')!.innerHTML = `<b>${placeLabel(mine.place, mine.tied)} of ${rows.length}</b> <small>${mine.payout ? `${money(mine.payout)} if it ended now` : `top 10 paid from ${money(purseOf(purse.field))}`}</small>`;
        line.hidden = false;
      })
      .catch(() => {});
  // Reginald reads the card (Claude) and his note replaces the stock line when it comes
  if (!preview && posted) {
    const note = sheet.querySelector<HTMLElement>('#reg-note p');
    note?.classList.add('reg-thinking');
    void askReginald('round', full, snap.today).then((text) => {
      note?.classList.remove('reg-thinking');
      if (text && note) {
        note.innerHTML = `<b>Reginald</b> ${esc(text)}`;
        note.classList.add('reg-fresh');
      }
    });
  }
  // a result to text the group, Wordle style: one square a hole
  const shareBtn = sheet.querySelector<HTMLButtonElement>('[data-share-score]');
  if (shareBtn) shareBtn.onclick = () => void share(opts.practice ? practiceShare(course, scores, total, toPar, livePractice) : scoreShare(course, scores, total, toPar, card, rehearsal), shareBtn);
  // after today's card, play again is practice on the same course
  sheet.querySelector<HTMLButtonElement>('[data-again]')!.onclick = async () => (dry ? navigate('#/rehearse') : another ? round(await refresh(), opts) : card ? navigate('#/round/practice') : round(await refresh(), opts));
  const context = `After a ${total} (${toParLabel(toPar)}) on ${course.name}`;
  const fb = sheet.querySelector<HTMLButtonElement>('[data-feedback]');
  if (fb) fb.onclick = () => openFeedback(context, el);
  const ask = sheet.querySelector<HTMLFormElement>('#reg-ask');
  // Reginald's question stays folded until they ask for it
  const askOpen = sheet.querySelector<HTMLButtonElement>('[data-reg-open]');
  if (ask && askOpen)
    askOpen.onclick = () => {
      ask.hidden = false;
      askOpen.disabled = true;
      sheet.querySelector<HTMLTextAreaElement>('#reg-ask-body')!.focus();
    };
  if (ask)
    ask.onsubmit = async (e) => {
      e.preventDefault();
      const btn = ask.querySelector('button')!;
      btn.disabled = true;
      try {
        await api.submitFeedback(requireSession(), sheet.querySelector<HTMLTextAreaElement>('#reg-ask-body')!.value, `Reginald asked. ${context}`);
        ask.innerHTML = '<p class="reg-ask-done">Noted, with thanks. I shall see the Committee reads it.</p>';
      } catch (err) {
        sheet.querySelector('#reg-ask-err')!.textContent = (err as Error).message;
        btn.disabled = false;
      }
    };
  sheet.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => {
    closeRound();
    navigate(dry ? '#/admin' : '#/');
  };
}

// A practice round on the next course. A course with notes on what's new shows them in a small sheet on the first tee.
export function practice(snap: Snapshot, next: Course) {
  const n = Math.min(next.previewHoles ?? next.holes.length, next.holes.length);
  void round(snap, { course: next, holes: n, practice: true, notes: next.whatsNew });
}

// The range or the short game area at the practice facility: a session from the moment you step on to when you leave.
export function practiceArea(snap: Snapshot, kind: 'range' | 'shortgame') {
  closeRound();
  const me = snap.players.find((p) => p.id === snap.me)!;
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  try {
    game = new Course3D(el, me.avatar, () => {
      closeRound();
      navigate('#/facility');
    });
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/">Back to the club</a></main>`);
    return;
  }
  game.leaveText = 'Leave';
  game.howTo = 'practice';
  game.onShot = joinPractice(kind).shot;
  if (kind === 'range') game.practiceArea(range, { title: 'Driving range', stations: [{ name: 'From the mat', at: range.tee }], targets: TARGETS });
  else game.practiceArea(shortgame, { title: 'Short game', stations: STATIONS });
}

// The Daily Shot: today's shot, with whatever tries you have left. Each try posts as it lands; after the last, how it
// went and the board.
export async function dailyRound(snap: Snapshot) {
  closeRound();
  const day = snap.today;
  if (isShotDay(day)) return shotRound(snap);
  const state = await api.dailyState(requireSession(), day).catch(() => null);
  if (!state) {
    navigate('#/');
    return;
  }
  const done = [...state.mine];
  const back = () => {
    closeRound();
    navigate('#/');
  };
  if (done.length >= DAILY_TRIES) return void dailySummary(day, back);
  const me = snap.players.find((p) => p.id === snap.me)!;
  const shot = dailyShot(day);
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  try {
    game = new Course3D(el, me.avatar, back);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/">Back to the club</a></main>`);
    return;
  }
  game.leaveText = 'Leave';
  game.howTo = 'daily';
  // today's closest, as a gold ring round the pin (a holed shot has nothing to circle)
  const cup = shot.hole.cup;
  const ring = (name: string, ft: number | null) => (ft ? { kind: 'ring' as const, center: cup, r: ft / SCALE, label: name, sub: `${ft} ft today` } : null);
  const top = state.board[0];
  let bestFt = top && !top.holed ? top.ft : null;
  const g = game;
  game.practiceArea(shot.hole, {
    mark: top && !top.holed ? ring(top.mine ? 'You' : top.name, top.ft) : null,
    ticker: (_from, at) => `${Math.round(Math.hypot(at.x - cup.x, at.y - cup.y) * SCALE)} ft`,
    title: `Closest to the Pin #${shot.number}`,
    stations: [{ name: shot.label, at: shot.from }],
    wind: shot.wind,
    eyebrow: 'Three tries · closest wins',
    tag: () => `Try ${done.length + 1} of ${DAILY_TRIES}`,
    onResult: (r) => {
      const t = { try: done.length + 1, ...r };
      done.push(t);
      // a new closest of the day moves the ring (holed: the ring goes, nothing beats it)
      if (r.holed) g.setMark(null);
      else if (r.ft !== null && (bestFt === null || r.ft < bestFt) && !(top?.holed)) {
        bestFt = r.ft;
        g.setMark(ring('You', r.ft));
      }
      void api.submitDaily(requireSession(), day, t).catch(() => {});
      if (done.length < DAILY_TRIES) return true;
      window.setTimeout(() => void dailySummary(day, back), 1900);
      return false;
    },
  });
}

// The Daily Shot, three holes (from Nov 20, src/dailyholes.ts): today's three par 3s in three worlds, one try on each,
// in order. Each try posts as it lands, and is a swing at the Ace Pot too: a hole in one gets the whole screen and the
// pot. The pot rides along at the top of the screen, live, with your running total. After the third: the summary.
async function shotRound(snap: Snapshot) {
  const day = snap.today;
  const s = requireSession();
  const back = () => {
    closeRound();
    navigate('#/');
  };
  let failed = '';
  const board = await api.dailyBoard(s, day).catch((e) => ((failed = (e as Error).message), null));
  // say why rather than bounce home without a word
  if (!board) return void tell("The Daily Shot didn't load", `<p>${esc(failed || 'Try again in a minute.')}</p>`).then(back);
  if (board.tries.length >= SHOT_ALL) return void shotSummary(day, snap.groupName, back);
  const me = snap.players.find((p) => p.id === snap.me)!;
  const set = dailyHoles(day);
  const done = [...board.tries];
  let pot = board.pot;
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  try {
    game = new Course3D(el, me.avatar, back);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/">Back to the club</a></main>`);
    return;
  }
  game.leaveText = 'Leave';
  game.howTo = 'daily';
  // the pot to chase and your running total, always on screen; the pot refreshes as others play
  const hud = document.createElement('div');
  hud.className = 'shot-hud';
  el.appendChild(hud);
  const drawHud = () => {
    hud.innerHTML = `<span class="sh-pot"><small>Pot</small><b>${money(pot)}</b></span><span class="sh-total"><small>Total</small><b>${done.length ? ftLabel(totalFt(done)) : '–'}</b></span>`;
  };
  drawHud();
  const tick = window.setInterval(() => {
    if (!document.body.contains(hud)) return window.clearInterval(tick);
    void api.dailyBoard(s, day).then((b) => {
      pot = b.pot;
      drawHud();
    }).catch(() => {});
  }, 20_000);
  const g = game;
  // an ace's whole-screen moment, still up: the game moves on once it's closed
  let win: ReturnType<typeof aceWin> | null = null;
  const next = () =>
    done.length >= SHOT_ALL ? (window.clearInterval(tick), void shotSummary(day, snap.groupName, back)) : playHole(Math.floor(done.length / SHOT_TRIES));
  const playHole = (i: number) => {
    const x = set.holes[i];
    const cup = x.hole.cup;
    g.practiceArea(x.hole, {
      ticker: (_from, at) => `${Math.round(Math.hypot(at.x - cup.x, at.y - cup.y) * SCALE)} ft`,
      title: `Hole ${i + 1} of ${SHOT_HOLES}`,
      eyebrow: 'The Daily Shot',
      stations: [{ name: `${x.yards} yd`, at: x.from }],
      wind: x.wind,
      tag: () => `Shot ${(done.length % SHOT_TRIES) + 1} of ${SHOT_TRIES}`,
      // the ball stays where it stopped, a line to the pin, until Next (Robbie, Nov 21: it went back too fast to see)
      hold: true,
      nextLabel: () => (done.length >= SHOT_ALL ? 'See your day ›' : done.length % SHOT_TRIES === 0 ? 'Next hole ›' : 'Next shot ›'),
      onNext: () => {
        const w = win;
        win = null;
        void (w ? w.closed : Promise.resolve()).then(() => window.setTimeout(next, w ? 300 : 0));
      },
      report: (r) => (r.holed ? 'In the hole!' : r.lost ? 'Wet' : ftLabel(Math.hypot(r.end.x - cup.x, r.end.y - cup.y) * SCALE)),
      onResult: (r) => {
        const t = { hole: i + 1, try: (done.length % SHOT_TRIES) + 1, ft: r.ft, holed: r.holed, lost: r.lost };
        done.push(t);
        drawHud();
        // saved with its own hole (Nov 23): an 'ace' hole replays on the Ace Pot game's hole, where this one misses
        if (r.holed) keepShot(g, 'ace', 1000, { kind: 'shot', day, n: i + 1 }, `Ace for ${money(pot)} on hole ${i + 1}`);
        // an ace: the whole screen goes to it straight away, with the pot as it stood; the server's figure follows
        win = r.holed ? aceWin(pot, x.hole.name) : null;
        const aced = win;
        api
          .dailySubmit(s, day, t)
          .then((res) => {
            pot = res.pot;
            drawHud();
            if (res.holed) {
              aced?.setPot(res.payout);
              void refresh().catch(() => {});
            }
          })
          .catch((e) => void tell("That shot didn't count", `<p>${esc((e as Error).message)}</p>`).then(back));
        // three shots on each hole: the first two go back to the same tee; after the third (or an ace), onNext moves on
        return done.length % SHOT_TRIES !== 0 && !aced;
      },
    });
  };
  playHole(Math.floor(done.length / SHOT_TRIES));
}

// The Members' Course: the approved holes from the Design Desk, each flying its designer's name on the flag
// The money a moment earned: a small note under the hole title.
export function coinPop(host: HTMLElement, amount: number, title: string, sub = '') {
  // quiet: a small note under the hole title, the money and what it was for, in and gone (no coins, no sound)
  const el = document.createElement('div');
  el.className = 'money-note';
  el.innerHTML = `<b>+${money(amount)}</b><span>${esc(title)}${sub ? ` · ${esc(sub)}` : ''}</span>`;
  host.appendChild(el);
  window.setTimeout(() => el.remove(), 3600);
}

async function membersHoles(): Promise<Hole[]> {
  const list = (await api.membersCourse(requireSession()).catch(() => [])).filter(isHole);
  return list.map((m) => buildHole(m.spec, `members-${m.id}`, m.by.slice(0, 9)).hole);
}

// The Members' Course duel (Nov 20): the newest approved course, against its designer. Each card is its hole (three on the first courses); the
// designer's ghost plays their publishing round alongside you, stroke for stroke, and the match stands after every
// hole ("1 up after 2"). Beat their mark: $300; tie it: $100 (your best card of the day). Three cards a day, each taken
// at the first swing. The designer's banner over each tee, their face on the scoreboard by each green.
export async function membersDuel(snap: Snapshot) {
  closeRound();
  const me = snap.players.find((p) => p.id === snap.me)!;
  const s = requireSession();
  const back = () => {
    closeRound();
    navigate('#/bar');
  };
  const live = await api.liveMemberCourse(s).catch(() => null);
  if (!live) {
    void tell("No member's course on yet", '<p>Design one at the Desk. Play it to publish, and once the Committee approves it, everyone plays you.</p>').then(back);
    return;
  }
  const course = tidyCourse(live.spec);
  const holes = courseHoles(course, `duel-${live.id}`, live.by);
  const mark = live.mark;
  if (live.cardsToday >= 3) return void duelSummary(live, null, back);
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let g: Course3D;
  try {
    g = new Course3D(el, me.avatar, back);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/bar">Back to the bar</a></main>`);
    return;
  }
  game = g;
  g.leaveText = 'Leave';
  g.howTo = 'members';
  g.clubSwing = CLUB_SWING;
  g.starter = live.mine ? `Your own course, ${me.name}. Can you beat your ${mark.total}?` : `${course.name}. ${live.by} went round in ${mark.total}. Beat it and it's $300.`;
  const faceUrl = golferThumb(specOf(live.avatar), 128);
  // the match, shown all the way round
  const hud = document.createElement('div');
  hud.className = 'duel-hud';
  el.appendChild(hud);
  const scores: number[] = [];
  const standing = () => {
    let up = 0;
    scores.forEach((x, i) => (up += Math.sign(mark.holes[i] - x)));
    const left = 3 - scores.length;
    const who = live.mine ? 'your mark' : live.by;
    // one signature hole: no match play, just the result
    if (mark.holes.length === 1) return up > 0 ? 'You beat the mark' : up < 0 ? `${who} holds` : 'Level with the mark';
    return up === 0 ? 'All square' : Math.abs(up) > left && left > 0 ? (up > 0 ? `You're ${up} up: it's yours` : `${who} is ${-up} up: it's theirs`) : up > 0 ? `You're ${up} up` : `${who} ${-up} up`;
  };
  const drawHud = () => {
    const sum = scores.reduce((a, b) => a + b, 0);
    const theirs = mark.holes.slice(0, scores.length).reduce((a, b) => a + b, 0);
    hud.innerHTML = `<span class="dh-face">${portrait(live.avatar, 26)}</span><b>${scores.length ? standing() : `vs ${live.mine ? 'your mark' : esc(live.by)}`}</b><small>You ${sum || '–'} · ${live.mine ? 'Mark' : esc(live.by)} ${scores.length ? theirs : '–'} · mark ${mark.total}</small>`;
  };
  drawHud();
  let card: number;
  try {
    card = await api.startMemberCard(s, live.id);
  } catch (e) {
    closeRound();
    void tell('Not just now', `<p>${esc((e as Error).message)}</p>`).then(back);
    return;
  }
  void (async () => {
    for (let i = 0; i < holes.length; i++) {
      const shots = (mark.shots[i] ?? []).map(unpackShot);
      let shown = 0;
      // the designer's stroke flies as you come to each of yours
      g.onAimStart = (k) => {
        if (k !== shown || k >= shots.length) return;
        g.ghostShot(shots[k], live.mine ? 'Your mark' : live.by, `Stroke ${k + 1}${k === shots.length - 1 ? ` · ${mark.holes[i]}` : ''}`);
        shown++;
      };
      const par = holes.slice(0, i).reduce((a, h) => a + h.par, 0);
      const play = g.play(holes[i], i + 1, { strokes: scores.reduce((a, b) => a + b, 0), par }, { of: holes.length });
      g.showcase({ course: course.name, name: live.by, face: faceUrl, score: mark.holes[i], par: holes[i].par });
      const r = await play;
      if (game !== g) return;
      scores.push(r.strokes);
      drawHud();
      const diff = mark.holes[i] - r.strokes;
      g.callout(diff > 0 ? 'Hole won' : diff < 0 ? 'Hole lost' : 'Halved', standing(), 2200);
    }
    g.onAimStart = null;
    const res = await api.finishMemberCard(s, card, scores).catch(() => null);
    if (game !== g) return;
    window.setTimeout(() => {
      closeRound();
      void duelSummary(live, res, back);
    }, 1400);
  })();
}

// after a duel card (or with today's three used): the result, the money, and today's board on the course
async function duelSummary(live: LiveCourse, res: DuelResult | null, back: () => void) {
  const fresh = (await api.liveMemberCourse(requireSession()).catch(() => null)) ?? live;
  const left = 3 - fresh.cardsToday;
  const head = !res
    ? `That's your three cards today`
    : res.designer
      ? `${res.total} on your own course`
      : res.beat
        ? `You beat ${live.by}! +${money(300)}`
        : res.tie
          ? `Tied with ${live.by}. +${money(100)}`
          : `${live.by} holds`;
  const line = !res
    ? 'New cards at midnight. The course stays until the next member’s course is approved.'
    : res.designer
      ? 'Your own cards don’t pay, but the club sees them.'
      : res.beat || res.tie
        ? `You went round in ${res.total} to ${live.by}’s ${res.mark}. Paid on your best card of the day.`
        : `${res.total} to ${live.by}’s ${res.mark}. ${live.by} earns ${money(50)} for holding.`;
  render(`<main class="narrow duel-sum">
    <section class="panel duel-card">
      <p class="eyebrow">${esc(tidyCourse(live.spec).name)} · the Members' Course</p>
      <div class="duel-vs">${portrait(live.avatar, 64)}<div><h1>${esc(head)}</h1><p>${esc(line)}</p></div></div>
      <h3>Today on ${esc(live.by)}’s course <small>mark ${live.mark.total}</small></h3>
      ${
        fresh.board.length
          ? `<ol class="daily-board">${fresh.board
              .map((r, i) => `<li class="${r.mine ? 'me' : ''}"><span>${i + 1}</span>${face(r, 24)}<b>${esc(r.name)}</b><small>${r.total < live.mark.total ? 'beat it' : r.total === live.mark.total ? 'tied' : ''}</small><em>${r.total}</em></li>`)
              .join('')}</ol>`
          : '<p class="muted">Nobody yet today.</p>'
      }
      <div class="duel-acts">${left > 0 ? `<a class="btn" href="#/bar/members">Play again · ${left} ${left === 1 ? 'card' : 'cards'} left</a>` : ''}<button class="btn ghost" data-back>Back to the bar</button></div>
    </section></main>`);
  document.querySelector<HTMLButtonElement>('[data-back]')!.onclick = back;
}

// The designer plays their own course to publish it (Nov 20): its hole (or three), played as a card is, every stroke kept as
// it flew (packShot) for the challengers' ghost. Finishing hands back the mark; leaving part way keeps nothing.
export function designerRound(snap: Snapshot, holes: Hole[], done: (mark: DesignerMark) => void, back: () => void) {
  closeRound();
  const me = snap.players.find((p) => p.id === snap.me)!;
  const leave = () => {
    closeRound();
    back();
  };
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let g: Course3D;
  try {
    g = new Course3D(el, me.avatar, leave);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p></main>`);
    return;
  }
  game = g;
  g.leaveText = 'Leave';
  g.howTo = 'round';
  g.clubSwing = CLUB_SWING;
  g.starter = `Your course, ${me.name}. Whatever you score is the mark the members have to beat.`;
  const scores: number[] = [];
  const shots: ReplayData[][] = holes.map(() => []);
  let at = 0;
  g.onShotLog = () => {
    const p = g.lastPlayed;
    if (p) shots[at].push(packShot(p, { kind: 'card', course: 'members', i: at }, ''));
  };
  void (async () => {
    for (at = 0; at < holes.length; at++) {
      const par = holes.slice(0, at).reduce((a, h) => a + h.par, 0);
      const r = await g.play(holes[at], at + 1, { strokes: scores.reduce((a, b) => a + b, 0), par }, { of: holes.length });
      if (game !== g) return;
      scores.push(r.strokes);
    }
    if (game !== g) return;
    closeRound();
    done({ holes: scores, total: scores.reduce((a, b) => a + b, 0), shots });
  })();
}

// Try a hole from the Design Desk (or the Committee's queue): one hole, nothing counts, then back
export function testHole(snap: Snapshot, hole: Hole, back: () => void) {
  closeRound();
  const me = snap.players.find((p) => p.id === snap.me)!;
  const leave = () => {
    closeRound();
    back();
  };
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let g: Course3D;
  try {
    g = new Course3D(el, me.avatar, leave);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p></main>`);
    return;
  }
  game = g;
  g.leaveText = 'Back';
  g.howTo = hole.putterOnly ? 'minigolf' : 'round';
  // trying a hole from the Design Desk: the same meter it'll be played on
  if (!hole.putterOnly) {
    g.meterStyle = 'vertical';
    g.clubSwing = CLUB_SWING;
  }
  const go = async () => {
    const r = await g.play(hole, 1, { strokes: 0, par: 0 }, { of: 1 });
    if (game !== g) return;
    const sheet = document.createElement('div');
    sheet.className = 'practice-notes daily-summary';
    sheet.innerHTML = `<div class="notes-card"><div class="notes-body"><p class="eyebrow">Test round · nothing counts</p><h2>${r.strokes} on ${esc(hole.name)}</h2><p>Par ${hole.par}.</p></div>
      <div class="notes-foot daily-foot"><button class="btn" data-again>Again</button><button class="btn ghost" data-back>Back</button></div></div>`;
    el.appendChild(sheet);
    sheet.querySelector<HTMLButtonElement>('[data-again]')!.onclick = () => {
      sheet.remove();
      void go();
    };
    sheet.querySelector<HTMLButtonElement>('[data-back]')!.onclick = leave;
  };
  void go();
}

// The Target Range (src/targets.ts): ten balls at six ringed targets. Each ball scores where it stops, with the streak
// on top; a scoring ball sets off a burst of light round its ring and a points pop. The day's first game counts (it's
// sent when the tenth ball stops); any more that day are for fun.
export async function targetRound(snap: Snapshot) {
  closeRound();
  const me = snap.players.find((p) => p.id === snap.me)!;
  const back = () => {
    closeRound();
    navigate('#/bar');
  };
  const fun = !!(await api.barBoard(requireSession(), 'targets').catch(() => null))?.playedToday;
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let g: Course3D;
  try {
    g = new Course3D(el, me.avatar, back);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/bar">Back to the bar</a></main>`);
    return;
  }
  game = g;
  g.leaveText = 'Leave';
  g.howTo = 'targets';
  const hole = targetRange;
  // what the nets made of the last ball (netShot), and whether it rolled in rather than landing in the ring
  let last: Hit | null = null;
  let lastNet: 'window' | 'net' | null = null;
  const rolled = (h: Hit) => !!h.rolled;
  let n = 0;
  let run = 0;
  let total = 0;
  // the scoreboard, top left under the title: points, balls left, and the streak when there is one
  const hud = document.createElement('div');
  hud.className = 'tr-hud';
  el.appendChild(hud);
  const drawHud = () => {
    const next = streakMult(run + 1);
    hud.innerHTML = `<div><small>Points</small><b>${total}</b></div><div><small>Ball</small><b>${Math.min(n + 1, TARGET_BALLS)}<i>/${TARGET_BALLS}</i></b></div>${run ? `<div class="hot"><small>Streak ${run}</small><b>×${next}</b></div>` : ''}`;
  };
  drawHud();
  const pop = (pts: number, mult: number, ring: number, color: number) => {
    const p = document.createElement('div');
    p.className = `tr-pop r${ring}`;
    p.style.setProperty('--c', `#${color.toString(16).padStart(6, '0')}`);
    p.innerHTML = `<b>+${pts}</b>${mult > 1 ? `<span>×${mult} streak</span>` : ''}<small>${ring < 0 ? 'The window' : ['Bullseye', 'Middle ring', 'Outer ring'][ring]}</small>`;
    el.appendChild(p);
    window.setTimeout(() => p.remove(), 1900);
  };
  g.starter = fun ? `Today's game is in, ${me.name}. These ten are for fun.` : `Ten balls, ${me.name}. Stop it in a ring to score, and keep the streak going.`;
  g.practiceArea(hole, {
    title: 'The Target Range',
    eyebrow: fun ? 'The Nineteenth Hole · for fun' : 'The Nineteenth Hole · today counts',
    wind: conditionsFor(hole, todayInGameTz()),
    stations: [{ name: `${TARGET_BALLS} balls from the bay`, at: hole.tee }],
    rings: RANGE_TARGETS.map((t) => ({ center: t.at, r: RINGS, color: t.color })),
    net: { ...NET, label: `Window · ${NET.points}|${NET.yards} yd` },
    // the nets catch it: what this ball scored is settled as it's simulated
    catch: (r) => {
      const c = netShot(r, (x, y) => heightAt(hole, x, y));
      last = c.hit;
      lastNet = c.net;
      return c.r;
    },
    ticker: (from, at) => `${driveYards(from, at)} yd`,
    tag: () => `Ball ${n + 1} of ${TARGET_BALLS}`,
    report: (r) => {
      const hit = r.lost ? null : last;
      if (hit && hit.target < 0) return 'Through the window!';
      if (lastNet === 'net') return 'Back net · missed the window';
      return hit ? `${RANGE_TARGETS[hit.target].yards} yd target · ${hit.ring === 2 && rolled(hit) ? 'rolled into the outer ring' : ['bullseye', 'middle ring', 'outer ring'][hit.ring]}` : r.lost ? 'Out of play' : `${driveYards(r.from, r.end)} yd · no ring`;
    },
    onResult: (r) => {
      n++;
      const hit = r.lost ? null : last;
      if (hit) {
        run++;
        const mult = streakMult(run);
        const pts = hit.points * mult;
        total += pts;
        if (hit.target < 0) {
          g.burst({ x: NET.x, y: NET.y - 1 }, NET.half * 1.6, NET.color);
          pop(pts, mult, -1, NET.color);
        } else {
          const t = RANGE_TARGETS[hit.target];
          g.burst(t.at, RINGS[hit.ring], t.color);
          pop(pts, mult, hit.ring, t.color);
        }
        sfx(hit.ring === 0 || mult > 1 ? 'cheer' : 'clap');
      } else {
        if (run >= 2) sfx('ooh');
        run = 0;
      }
      drawHud();
      if (n < TARGET_BALLS) return true;
      const done = () => window.setTimeout(() => void barSummary('targets', total, () => void targetRound(snap), back, fun), 1600);
      if (fun) done();
      else void api.submitBar(requireSession(), 'targets', total).catch(() => {}).finally(done);
      return false;
    },
  });
}

// A replay (#/replay/<id>, src/replay.ts): the hole the shot was played on, the player's own golfer lining up and
// swinging, and the ball flying the saved frames, with the usual camera. Then watch it again, or back home.
export async function watchReplay(snap: Snapshot, id: number) {
  closeRound();
  const back = () => {
    closeRound();
    navigate('#/');
  };
  const rep = await api.replay(requireSession(), id).catch(() => null);
  if (!rep) return back();
  const d = rep.data;
  const h = d.hole;
  const found = replayHoleOf(h);
  if (!found) return back();
  // to the cup it was played to (saved from Nov 23): a moved pin can't make it miss
  const cup = d.cup ? { x: d.cup[0], y: d.cup[1] } : null;
  const hole: Hole = cup ? { ...found, cup, pins: [cup] } : found;
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let g: Course3D;
  try {
    g = new Course3D(el, rep.avatar, back);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/">Back to the club</a></main>`);
    return;
  }
  game = g;
  g.leaveText = 'Back';
  g.howTo = 'none';
  const from = { x: d.from[0], y: d.from[1] };
  // a card's shot names its hole: "Eagle on hole 5, Wrigleyville"
  const label = h.kind === 'card' ? withHoleNo(d.label, h.i, hole.name) : d.label;
  g.practiceArea(hole, {
    title: `${rep.name} · ${label}`,
    eyebrow: `Replay · ${KIND_NAME[rep.kind]}`,
    stations: [{ name: label, at: from }],
    // a card's shot is played to that day's pin (and in its wind), as it was
    ...(h.kind === 'card' ? { wind: cup ? { ...conditionsFor(hole, rep.day ?? todayInGameTz()), pin: cup } : conditionsFor(hole, rep.day ?? todayInGameTz()) } : {}),
    ...(h.kind === 'targets' ? { rings: RANGE_TARGETS.map((t) => ({ center: t.at, r: RINGS, color: t.color })), net: { ...NET, label: `Window · ${NET.points}|${NET.yards} yd` } } : {}),
    tag: () => 'Replay',
    report: () => label,
    onResult: () => {
      window.setTimeout(() => {
        if (game !== g) return;
        const sheet = document.createElement('div');
        sheet.className = 'practice-notes daily-summary';
        sheet.innerHTML = `<div class="notes-card"><div class="notes-body"><p class="eyebrow">Replay · ${esc(KIND_NAME[rep.kind])}</p><h2>${esc(rep.name)}</h2><p>${esc(label)}</p></div>
          <div class="notes-foot daily-foot"><button class="btn" data-again>Watch again</button><button class="btn ghost" data-back>Back to the club</button></div></div>`;
        document.body.appendChild(sheet);
        sheet.querySelector<HTMLButtonElement>('[data-again]')!.onclick = () => {
          sheet.remove();
          void watchReplay(snap, id);
        };
        sheet.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => {
          sheet.remove();
          back();
        };
        window.addEventListener('hashchange', () => sheet.remove(), { once: true });
      }, 1800);
      return false;
    },
  });
  // once the golfer is on the spot, they swing and the ball flies as it did
  const r = unpackShot(d);
  const start = performance.now();
  const go = () => {
    if (game !== g) return;
    if (g.ready && performance.now() - start > 1200) g.playScripted(d.club, d.power, d.aim, r);
    else if (performance.now() - start < 30000) window.setTimeout(go, 200);
  };
  window.setTimeout(go, 600);
}

// The week's long drive tee: the longest hole on the week's course (The Gorge on the Western Reserve)
export const driveHole = (course: Course) => [...course.holes].sort((a, b) => Math.hypot(b.cup.x - b.tee.x, b.cup.y - b.tee.y) - Math.hypot(a.cup.x - a.tee.x, a.cup.y - a.tee.y))[0];

// The bar's weekly contests: the six holes of haunted mini golf, or three swings off the tee of the week's longest hole
// (the last two with a fireball). The week's best counts; play as often as you like.
// practice: the North Pole's, as often as you like; nothing is kept or sent
export function barRound(snap: Snapshot, kind: BarGame, practiceOnly = false) {
  closeRound();
  const me = snap.players.find((p) => p.id === snap.me)!;
  // Christmas at the North Pole (Dec 24 and 25, 2026) is played from home, not the bar; the Committee can look any time
  const pole = kind === 'northpole';
  const out = pole ? '#/' : '#/bar';
  if (pole && !snap.admin && !(practiceOnly ? poleShown(todayInGameTz()) : poleOpen())) return navigate('#/');
  const back = () => {
    closeRound();
    navigate(out);
  };
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  let g: Course3D;
  try {
    g = new Course3D(el, me.avatar, back);
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="${out}">Back</a></main>`);
    return;
  }
  game = g;
  g.leaveText = 'Leave';
  g.howTo = 'practice';
  const again = () => barRound(snap, kind, practiceOnly);
  if (kind === 'minigolf' || kind === 'members' || kind === 'midway' || pole) {
    // six holes of Hollow Hills, the members' own holes (up to nine), or the Midway's three: fewest strokes counts
    g.howTo = kind === 'minigolf' ? 'minigolf' : kind;
    // the members' holes and the Midway swing on the weekly course's meter
    if (kind !== 'minigolf') {
      g.meterStyle = 'vertical';
      g.clubSwing = CLUB_SWING;
    }
    g.starter =
      pole ? `Merry Christmas, ${me.name}. Three holes. Do mind the elves.` : kind === 'minigolf' ? `Six holes, ${me.name}. Mind the scythe.` : kind === 'midway' ? `Eli's Midway, ${me.name}. Three holes. Reginald is pretending this isn't happening.` : `Your fellow members built these, ${me.name}. Blame them.`;
    void (async () => {
      const holes = kind === 'minigolf' ? HOLLOW_HILLS : kind === 'midway' ? MIDWAY : pole ? NORTH_POLE : await membersHoles();
      // the Midway counts one round a day: after that it's for fun, and nothing is sent
      const fun = kind === 'midway' && !!(await api.barBoard(requireSession(), 'midway').catch(() => null))?.playedToday;
      // the day's counting Midway round: the locker's power-ups, offered on each tee
      let locker = kind === 'midway' && !fun ? (await api.powerupState(requireSession()).catch(() => ({ locker: [] }))).locker : [];
      if (game !== g) return;
      // the curses waiting for you land now: one a hole, in order; the Bouncer keeps your locker shut this round
      const curses = kind === 'midway' && !fun ? await landCurses(snap) : [];
      if (game !== g) return;
      if (curses.some((c) => c.kind === 'bouncer')) locker = [];
      const holeCurses = curses.filter((c) => c.kind !== 'bouncer').map((c) => c.kind);
      if (!holes.length) return back();
      // the North Pole: three rounds each, saved after every stroke and carried on from where it was left. Before it
      // opens it's the Committee's practice, and nothing is kept
      const practice = pole && (practiceOnly || todayInGameTz() < POLE_FROM);
      if (practice) g.starter = `Practice, ${me.name}. This one doesn't count.`;
      let round: PoleState | null = null;
      if (pole && !practice)
        try {
          round = await api.poleStart(requireSession());
        } catch (e) {
          if (game !== g) return;
          back();
          return toast((e as Error).message || 'No connection. Try again.');
        }
      if (game !== g) return;
      const scores: number[] = [...(round?.now?.holes ?? [])];
      let carry = round?.now?.shots ?? 0;
      let from: { pos: { x: number; y: number }; spot: { x: number; y: number } | null } | undefined;
      const POLE_BALL = 'ccc-pole-ball';
      if (round?.now) {
        const { id } = round.now;
        const nth = `Round ${round.done + 1} of ${POLE_ROUNDS}`;
        g.starter = `${nth}, ${me.name}. ${round.done + 1 === POLE_ROUNDS ? 'Your last one.' : 'Best one counts.'}`;
        try {
          const k = JSON.parse(store.get(POLE_BALL) ?? 'null');
          if (k?.id === id && k.h === scores.length && k.strokes === carry && carry > 0 && Number.isFinite(k.pos?.x) && Number.isFinite(k.pos?.y)) from = { pos: k.pos, spot: k.spot ?? null };
        } catch {
          /* nothing kept */
        }
        g.onStroke = (shots) => void api.poleSave(requireSession(), id, [...scores], shots).catch(() => {});
        g.onAimStart = (k) => (k > 0 ? store.set(POLE_BALL, JSON.stringify({ id, h: scores.length, strokes: k, ...g.ballAt() })) : store.remove(POLE_BALL));
        g.leaveText = '';
        g.quitAsk = () => ({ title: 'Leave for now?', body: `<p>${nth} is saved. You'll pick it up right here, and every stroke so far counts.</p>`, ok: 'Leave for now', cancel: 'Keep playing' });
      }
      const sum = () => scores.reduce((a, b) => a + b, 0);
      for (let i = scores.length; i < holes.length; i++) {
        const par = holes.slice(0, i).reduce((a, h) => a + h.par, 0);
        g.mods = {};
        // this hole's curse, if one landed on it
        const curse = holeCurses[i];
        const hole = curse === 'lid' ? { ...holes[i], cupScale: 0.5 } : holes[i];
        if (locker.length) {
          const pick = await pickPower(locker, holes[i]);
          if (game !== g) return;
          if (pick) {
            const used = await api.usePowerup(requireSession(), pick.id).catch(() => null);
            locker = locker.filter((l) => l.id !== pick.id);
            if (used === 'magnet') g.mods = { magnet: true };
            if (used === 'express' && holes[i].express) g.mods = { express: holes[i].express };
          }
        }
        if (curse === 'shortpour') g.mods.powerCap = 0.5;
        if (curse === 'ironsonly') g.mods.noWoods = true;
        el.classList.toggle('goggles', curse === 'goggles');
        const r = await g.play(hole, i + 1, { strokes: sum(), par }, { of: holes.length, strokes: carry, from });
        carry = 0;
        from = undefined;
        el.classList.remove('goggles');
        g.mods = {};
        if (game !== g) return; // they left
        scores.push(r.strokes);
        if (round?.now) void api.poleSave(requireSession(), round.now.id, [...scores], 0).catch(() => {});
        if (r.strokes === 1) sfx(pole ? 'bells' : 'cackle');
        // a member's own hole, finished by someone else: its designer is paid (once each a week)
        const design = kind === 'members' ? Number(/^members-(\d+)$/.exec(holes[i].id)?.[1]) : NaN;
        if (design) void api.recordDesignPlay(requireSession(), design).then((paid) => paid && coinPop(el, BONUS.designPlay, `To the designer of ${holes[i].name}`, 'for playing their hole'));
      }
      const score = minigolfScore(sum());
      if (pole) {
        // a dropped connection gets one more try; a real refusal is said plainly on the card, and the round is still there
        const send = () => (round?.now ? api.poleFinish(requireSession(), round.now.id, scores).then(() => '', (e: Error) => e.message || 'No connection.') : Promise.resolve(''));
        const failed = (await send()) && (await new Promise((ok) => window.setTimeout(ok, 1500)).then(send));
        g.quitAsk = null;
        g.leaveText = 'Leave';
        if (game === g) window.setTimeout(() => void poleSummary(snap, score, scores, failed || '', practice ? null : round!.done + 1, again, back), 600);
        return;
      }
      if (!fun) await api.submitBar(requireSession(), kind, score).catch(() => {});
      if (game === g) window.setTimeout(() => void barSummary(kind, score, again, back, fun), 600);
    })();
  } else {
    // off the tee of the week's longest hole, the wind always at your back (today's strength, at least 8 mph): the first
    // swing as you are, the last two with a fireball (the overswing is live: only a perfect strike carries 375). The
    // yards count up as it flies and rolls, and today's longest is a line of tape across the fairway.
    // (Dec 3) on its own range built from that hole: a straight fairway that keeps going, narrowing, and flattens out
    const hole = driveRange(driveHole(courseFor(snap.month)));
    let best: number | null = null;
    let n = 0;
    const day = conditionsFor(hole, todayInGameTz());
    const mph = Math.max(8, day.mph);
    const behind = { pin: day.pin, mph, toward: hole.aim, accel: { x: Math.sin(hole.aim) * mph * WIND_PER_MPH, y: Math.cos(hole.aim) * mph * WIND_PER_MPH } };
    let lead: { name: string; yards: number } | null = null;
    const tape = (name: string, yards: number, you = false) =>
      g.setMark({ kind: 'arc', center: hole.tee, aim: hole.aim, r: (yards * 3) / SCALE, label: you ? 'You' : name, sub: `${yards} yd today` });
    void api
      .barBoard(requireSession(), 'drive')
      .then((b) => {
        const top = b.board[0];
        if (!top || game !== g) return;
        lead = { name: top.name, yards: Math.round(top.score) };
        tape(top.mine ? 'You' : top.name, lead.yards, top.mine);
      })
      .catch(() => {});
    g.starter = `${hole.name}, ${me.name}. Three swings. Reginald's pouring the fireballs for the last two.`;
    g.howTo = 'drive';
    g.houseMenu = true;
    g.pour(null);
    g.practiceArea(hole, {
      title: 'Long drive',
      eyebrow: `The Nineteenth Hole · ${hole.name}`,
      wind: behind,
      stations: [{ name: `${DRIVES} swings, longest in play`, at: hole.tee }],
      ticker: (from, at) => `${driveYards(from, at)} yd`,
      tag: () => `Swing ${n + 1} of ${DRIVES}${n >= DRIVES - 2 ? ' · Fireball' : ''}`,
      report: (r) => (r.lost ? 'Out of play' : `${driveYards(r.from, r.end)} yd`),
      onResult: (r) => {
        n++;
        if (!r.lost) best = Math.max(best ?? 0, driveYards(r.from, r.end));
        // a new longest of the day moves the tape
        if (best !== null && (!lead || best > lead.yards)) {
          lead = { name: 'You', yards: best };
          tape('You', best, true);
        }
        // the last two swings come with a fireball
        g.pour(n >= DRIVES - 2 && n < DRIVES ? 'fireball' : null);
        if (n < DRIVES) return true;
        let failed = '';
        const done = () => window.setTimeout(() => void barSummary('drive', best, again, back, false, failed), 1200);
        if (best === null) done();
        else
          void api
            .submitBar(requireSession(), 'drive', best)
            .catch((e) => (failed = (e as Error).message))
            .finally(done);
        return false;
      },
    });
  }
}
