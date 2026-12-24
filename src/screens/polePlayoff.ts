// The North Pole's live playoff (Robbie, Dec 24, 2026): rounds close at 8 PM, and from 8:05 to midnight everyone tied for
// a prize plays it off, sudden death. The server says who's in, whose go it is and when it's over (northpole_playoff_* in
// supabase/schema.sql). Three things here:
//   poleLive   what the card on home shows while it's on
//   poleOff    #/northpole/playoff: playing it, the others' shots flying alongside yours
//   poleWatch  #/northpole/watch: the broadcast, every shot from both players as it's hit
import { api } from '../api';
import type { PolePlayer, PolePlayoff, Snapshot } from '../api/types';
import { CLUB_SWING } from '../golf3d/clubs';
import { conditionsFor } from '../golf3d/conditions';
import { Course3D } from '../golf3d/engine';
import { POLE_PRIZES, poleOffHole } from '../golf3d/northpole';
import { todayInGameTz } from '../day';
import { face } from '../faces';
import { money } from '../purse';
import { packShot, unpackShot, type ReplayData } from '../replay';
import { toast } from '../nudges';
import { requireSession } from '../state';
import { store } from '../storage';
import { esc, navigate, render } from '../ui';
import { closeRound, replayHoleOf, useGame } from './round';

const POLL = 3000;
const BALL = 'ccc-poleoff-ball';
const and = (n: string[]) => (n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`);
const wait = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));
const place = (n: number) => ['First', 'Second', 'Third'][n - 1] ?? `${n}th`;

// how someone's doing, in a few words
function doing(p: PolePlayer): string {
  if (p.now) return `${poleOffHole(p.now.hole).name} · ${p.now.shots ? `${p.now.shots} so far` : 'on the tee'}`;
  if (!p.in) return `${place(p.place)}${POLE_PRIZES[p.place - 1] ? ` · ${money(POLE_PRIZES[p.place - 1])}` : ''}`;
  return p.can ? `To play ${poleOffHole(p.next).name}` : 'In the clubhouse, waiting';
}

export function poleLive(s: PolePlayoff): string {
  const going = s.players.filter((p) => p.in);
  const me = s.players.find((p) => p.mine);
  const best = Math.min(...going.map((p) => p.place));
  const watchable = s.players.some((p) => p.flights.length);
  const mine = me && (me.now || me.can);
  return `<p class="np-eyebrow np-onair"><i></i>Live playoff</p>
    <h2>${going.length < 4 ? going.map((p) => esc(p.name)).join(' v ') : `${going.length} still level`}</h2>
    <p class="np-line">Sudden death for <b>${money(POLE_PRIZES[best - 1])}</b>. Done by midnight ET.</p>
    ${mine ? `<a class="btn big np-play" href="#/northpole/playoff">${me.now ? 'Finish your hole' : me.holes.length ? `Still level. Play hole ${me.next}` : 'Tee off'}</a>` : ''}
    ${watchable ? `<a class="${mine ? 'np-practice' : 'btn big np-play'}" href="#/northpole/watch">Watch live</a>` : mine ? '' : '<p class="np-lead">Waiting for the first tee shot.</p>'}
    <div class="np-board"><ol>${s.players
      .map((p) => `<li class="${p.mine ? 'me' : ''}"><span>${p.in ? '' : p.place}</span>${face(p, 34)}<b>${esc(p.name)}<small>${esc(doing(p))}</small></b><i></i><em>${p.holes.join(' ')}</em></li>`)
      .join('')}</ol></div>`;
}

// the 3D screen both use; null when this device can't draw it
function stage(avatar: PolePlayer['avatar'], back: () => void): { g: Course3D; el: HTMLElement } | null {
  render(`<div class="g3" id="g3"></div>`);
  document.body.classList.add('court-open');
  const el = document.getElementById('g3')!;
  try {
    const g = new Course3D(el, avatar, back);
    useGame(g);
    g.howTo = 'none';
    g.meterStyle = 'vertical';
    g.clubSwing = CLUB_SWING;
    return { g, el };
  } catch {
    closeRound();
    render(`<main class="narrow"><h1>This device can't draw the course</h1><p class="muted">The club needs WebGL. Try a recent Safari or Chrome.</p><a class="btn" href="#/">Back to the club</a></main>`);
    return null;
  }
}

const strip = (el: HTMLElement) => {
  const d = document.createElement('div');
  d.className = 'live-strip np-strip';
  el.appendChild(d);
  return (s: PolePlayoff) => {
    d.innerHTML = s.players
      .filter((p) => p.in || p.now || p.holes.length)
      .map((p) => `<span class="${p.mine ? 'me' : ''}">${p.mine ? 'You' : esc(p.name)} ${[...p.holes, ...(p.now ? [`(${p.now.shots})`] : [])].join(' ')}</span>`)
      .join('<i>v</i>');
  };
};

function sheet(html: string, buttons: string) {
  document.querySelector('.np-off')?.remove();
  const d = document.createElement('div');
  d.className = 'practice-notes daily-summary np-off';
  d.innerHTML = `<div class="notes-card"><div class="notes-body">${html}</div><div class="notes-foot daily-foot">${buttons}</div></div>`;
  document.body.appendChild(d);
  window.addEventListener('hashchange', () => d.remove(), { once: true });
  return d;
}

export async function poleOff(snap: Snapshot) {
  closeRound();
  const session = requireSession();
  const first = await api.polePlayoff(session).catch(() => null);
  const mine = first?.players.find((p) => p.mine);
  if (!first || !mine || !(mine.now || mine.can)) return navigate('#/');
  let on = true;
  const back = () => {
    on = false;
    closeRound();
    navigate('#/');
  };
  const at = stage(snap.players.find((p) => p.id === snap.me)!.avatar, back);
  if (!at) return;
  const { g, el } = at;
  window.addEventListener('hashchange', () => (on = false), { once: true });
  const draw = strip(el);
  draw(first);
  g.quitAsk = () => ({ title: 'Leave for now?', body: '<p>You can pick it up right here. Not holed out by midnight ET, you lose the hole.</p>', ok: 'Leave for now', cancel: 'Keep playing' });

  // everyone else's shots on this hole fly here as ghosts, as they're hit
  let hole = 0;
  const seen = new Map<string, number>();
  const look = async () => {
    const s = await api.polePlayoff(session).catch(() => null);
    if (!s || !on) return;
    draw(s);
    for (const p of s.players) {
      const n = p.flights[hole - 1] ?? 0;
      const key = `${p.playerId}:${hole}`;
      const had = seen.get(key) ?? Math.max(0, n - 1);
      if (p.mine || !hole || n <= had) continue;
      seen.set(key, n);
      const shots = await api.polePlayoffFlights(session, p.playerId, hole, n - 1).catch(() => [] as ReplayData[]);
      const d = shots[shots.length - 1];
      if (on && d && d.hole.kind === 'pole' && d.hole.n === hole) g.ghostShot(unpackShot(d), p.name, `Shot ${n}`, p.playerId);
    }
  };
  const ticker = window.setInterval(() => (on ? void look() : window.clearInterval(ticker)), POLL);

  while (on) {
    let st: { hole: number; shots: number };
    try {
      st = await api.polePlayoffStart(session);
    } catch (e) {
      if (!on) return;
      toast((e as Error).message || 'No connection. Try again.');
      return back();
    }
    if (!on) return;
    hole = st.hole;
    const h = poleOffHole(hole);
    let from: { pos: { x: number; y: number }; spot: { x: number; y: number } | null } | undefined;
    try {
      const k = JSON.parse(store.get(BALL) ?? 'null');
      if (k?.hole === hole && k.strokes === st.shots && st.shots > 0 && Number.isFinite(k.pos?.x) && Number.isFinite(k.pos?.y)) from = { pos: k.pos, spot: k.spot ?? null };
    } catch {
      /* nothing kept */
    }
    // each stroke and the shot itself go in order, one more try each
    let line = Promise.resolve();
    let flight: ReplayData | null = null;
    const n = hole;
    g.onShotLog = () => {
      if (g.lastPlayed) flight = packShot(g.lastPlayed, { kind: 'pole', n }, h.name, g.playing?.cup);
    };
    g.onStroke = (shots) => {
      const d = flight;
      flight = null;
      const send = () => api.polePlayoffSave(session, n, shots, d);
      line = line.then(() => send().catch(() => wait(800).then(send).catch(() => {})));
    };
    g.onAimStart = (k) => (k > 0 ? store.set(BALL, JSON.stringify({ hole: n, strokes: k, ...g.ballAt() })) : store.remove(BALL));
    g.leaveText = '';
    const r = await g.play(h, 1, { strokes: 0, par: 0 }, { of: 1, strokes: st.shots, from });
    if (!on) return;
    await line;
    // a dropped connection keeps trying: the hole is played, so it has to go in
    let refused = '';
    for (let t = 0; ; t++) {
      const err = await api.polePlayoffFinish(session, n, r.strokes).then(() => null, (e: Error) => e);
      if (!err) break;
      if (!on) return;
      if (t >= 20) {
        refused = err.message || 'No connection.';
        break;
      }
      await wait(1500);
    }
    if (refused) toast(refused);
    if (!(await next(r.strokes, h.name))) return;
  }

  // after a hole: level still, waiting on someone, or it's decided. True: play the next one
  function next(strokes: number, name: string): Promise<boolean> {
    return new Promise((ok) => {
      let was = '';
      let busy = false;
      const show = async () => {
        if (busy) return;
        busy = true;
        const s = await api.polePlayoff(session).catch(() => null);
        busy = false;
        if (!on) {
          window.clearInterval(iv);
          return ok(false);
        }
        const me = s?.players.find((p) => p.mine);
        if (!s || !me) return;
        const over = !me.in;
        const others = s.players.filter((p) => !p.mine && p.in && (p.now || p.can)).map((p) => esc(p.name));
        const now = over ? `over${me.place}` : me.can ? 'go' : `wait${others.join()}`;
        if (now === was) return;
        was = now;
        const prize = POLE_PRIZES[me.place - 1];
        const d = over
          ? sheet(
              `<p class="eyebrow">The playoff</p><h2>${me.place === 1 ? '🎅 You win the North Pole' : `${place(me.place)} at the North Pole`}</h2><p>${prize ? `${money(prize)} is yours.` : 'So close. Merry Christmas.'}</p>`,
              '<button class="btn" data-back>Home</button>',
            )
          : me.can
            ? sheet(`<p class="eyebrow">Playoff · ${strokes} on ${esc(name)}</p><h2>Still level</h2><p>On to ${esc(poleOffHole(me.next).name)}, par ${poleOffHole(me.next).par}.</p>`, '<button class="btn" data-go>Play on</button>')
            : sheet(`<p class="eyebrow">Playoff</p><h2>${strokes} on ${esc(name)}</h2><p>Waiting on ${and(others)}.</p>`, '<a class="btn" href="#/northpole/watch">Watch live</a><button class="btn ghost" data-back>Home</button>');
        const go = d.querySelector<HTMLButtonElement>('[data-go]');
        if (go)
          go.onclick = () => {
            window.clearInterval(iv);
            d.remove();
            ok(true);
          };
        const home = d.querySelector<HTMLButtonElement>('[data-back]');
        if (home)
          home.onclick = () => {
            window.clearInterval(iv);
            d.remove();
            ok(false);
            back();
          };
      };
      const iv = window.setInterval(() => void show(), POLL);
      window.setTimeout(() => void show(), 900);
    });
  }
}

export async function poleWatch(_snap: Snapshot) {
  closeRound();
  const session = requireSession();
  const first = await api.polePlayoff(session).catch(() => null);
  if (!first) return navigate('#/');
  let on = true;
  const back = () => {
    on = false;
    closeRound();
    navigate('#/');
  };
  const at = stage(first.players[0].avatar, back);
  if (!at) return;
  const { g, el } = at;
  window.addEventListener('hashchange', () => (on = false), { once: true });
  g.leaveText = 'Back';
  // it's a broadcast: nothing here swings but them
  el.classList.add('watching');
  const draw = strip(el);
  const say = document.createElement('p');
  say.className = 'np-say';
  el.appendChild(say);
  let state = first;
  const queue: { p: PolePlayer; hole: number; n: number; d: ReplayData }[] = [];
  const seen = new Map<string, number>();
  let started = false;
  const look = async () => {
    const s = await api.polePlayoff(session).catch(() => null);
    if (!s || !on) return;
    state = s;
    for (const p of s.players)
      for (let i = 0; i < p.flights.length; i++) {
        const key = `${p.playerId}:${i + 1}`;
        // just in: pick up from the last shot of the hole they're on, not the whole playoff
        if (!seen.has(key)) seen.set(key, started ? 0 : i === p.flights.length - 1 ? Math.max(0, p.flights[i] - 1) : p.flights[i]);
        const had = seen.get(key)!;
        if (p.flights[i] <= had) continue;
        const shots = await api.polePlayoffFlights(session, p.playerId, i + 1, had).catch(() => [] as ReplayData[]);
        if (!on) return;
        shots.forEach((d, k) => queue.push({ p, hole: i + 1, n: had + k + 1, d }));
        seen.set(key, had + shots.length);
      }
    started = true;
  };

  let loaded = 0;
  let landed: (() => void) | null = null;
  const load = (n: number) => {
    const h = replayHoleOf({ kind: 'pole', n });
    if (!h) return;
    loaded = n;
    g.practiceArea(h, {
      title: h.name,
      eyebrow: `Live playoff · Hole ${n}`,
      stations: [{ name: 'The tee', at: h.tee }],
      wind: conditionsFor(h, todayInGameTz()),
      tag: () => 'Live playoff',
      onResult: () => {
        landed?.();
        return true;
      },
    });
  };
  const ready = async () => {
    for (let t = 0; on && !g.ready && t < 200; t++) await wait(150);
    return on && g.ready;
  };
  draw(first);
  load(Math.max(1, ...first.players.map((p) => p.now?.hole ?? (p.can ? p.next : p.holes.length))));
  await look();
  const ticker = window.setInterval(() => (on ? void look() : window.clearInterval(ticker)), POLL);
  let quiet = '';
  while (on) {
    const shot = queue.shift();
    if (!shot) {
      // caught up: the scores as they stand, and who everyone's waiting for
      draw(state);
      if (state.settled) {
        window.clearInterval(ticker);
        const [w] = state.players;
        const d = sheet(`<p class="eyebrow">The North Pole</p><h2>🎅 ${esc(w.name)} ${w.place === 1 ? 'wins Christmas' : `takes ${place(w.place).toLowerCase()}`}</h2><p>${money(POLE_PRIZES[w.place - 1])} in a playoff.</p>`, '<button class="btn" data-back>Home</button>');
        d.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => {
          d.remove();
          back();
        };
        return;
      }
      const up = state.players.filter((p) => p.now || p.can);
      const msg = up.length ? `${and(up.map((p) => p.name))} to play` : '';
      if (msg !== quiet) say.textContent = quiet = msg;
      await wait(400);
      continue;
    }
    // fallen a long way behind: only the latest from each of them
    if (queue.length > 5) for (let i = queue.length - 1, had = new Set<string>(); i >= 0; i--) had.has(queue[i].p.playerId) ? queue.splice(i, 1) : had.add(queue[i].p.playerId);
    if (shot.hole !== loaded) load(shot.hole);
    if (!(await ready())) continue;
    const from = { x: shot.d.from[0], y: shot.d.from[1] };
    say.textContent = quiet = `${shot.p.name} · shot ${shot.n}`;
    g.showPlayer(shot.p.avatar, shot.p.name, from, shot.d.aim, shot.d.club);
    await wait(1100);
    if (!(await ready())) continue;
    const down = new Promise<void>((ok) => (landed = ok));
    g.playScripted(shot.d.club, shot.d.power, shot.d.aim, unpackShot(shot.d));
    await Promise.race([down, wait(30000)]);
    landed = null;
    await wait(1500);
  }
}
