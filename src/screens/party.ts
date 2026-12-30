// Party Night (Robbie, Dec 30, 2026): the card on home, the lobby from 9:00 PM Eastern, and the show from 9:05. The rules
// and the clock are src/party/night.ts; the stage and Reginald, stage.ts; the games, golf.ts and demolition.ts.
//
// The screen asks the clock where the show is, many times a second, and when the part changes it puts that part up. So a
// phone that reloads, wakes up or comes late lands wherever everyone else is.
import { api } from '../api';
import type { PartyState, Snapshot } from '../api/types';
import { specOf } from '../avatar';
import { face } from '../faces';
import { sfx, setSound, soundOn } from '../fx/sound';
import { demolition } from '../party/demolition';
import { chipRoulette, knockoutGame, longestPutt, speedGame, type Booth, type Flight, type Game } from '../party/golf';
import { playTune } from '../party/music';
import { botRound, botScore, crowned, doorsAt, GAMES_OF, knockout, knockScore, KNOCK_LOST, lineup, NIGHT_GAMES, overAt, PARTY_FROM, phaseAt, playStarts, pointsFor, PURSE_EACH, ROUND, RULES, SPIN, standings, startAt, TALLY, withRegulars, type Guest, type Phase, type Score, type ScoreRow } from '../party/night';
import { PartyStage } from '../party/stage';
import { money } from '../purse';
import { requireSession } from '../state';
import { toast } from '../nudges';
import { esc, navigate, render } from '../ui';

const ALL = Object.values(GAMES_OF);
const nextDay = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const clockOf = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const and = (n: string[]) => (n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`);

// ---------- the card on home ----------
type When = 'soon' | 'doors' | 'on' | 'over';
const whenOf = (day: string, now = Date.now()): When => (now < doorsAt(day) ? 'soon' : now < startAt(day) ? 'doors' : now < overAt(day) ? 'on' : 'over');

const crownLine = (s: PartyState | null) => {
  const c = s?.crown;
  if (!c) return '<p class="pn-holder">No one’s won it yet. The crown’s going spare.</p>';
  return `<p class="pn-holder">${face({ avatar: c.avatar, playerId: c.id, name: c.name }, 34)}<span><b>👑 ${c.mine ? 'You have' : `${esc(c.name)} has`} the crown</b><small>${c.streak > 1 ? `${c.streak} nights running` : `Won ${money(c.amount)}`}</small></span></p>`;
};

function cardBody(day: string, s: PartyState | null): string {
  const w = whenOf(day);
  const names = s?.players.map((p) => (p.mine ? 'You' : p.name)) ?? [];
  const inIt = !!s?.players.some((p) => p.mine);
  if (w === 'soon' || w === 'over')
    return `<p class="pn-eyebrow">${w === 'over' ? 'Back tomorrow' : 'Tonight, live'}</p><h2>Party Night</h2>
      <p class="pn-line">Four mini games. Reginald hosts. Winner takes the crown.</p>
      <p class="pn-when" data-countdown="${doorsAt(w === 'over' ? nextDay(day) : day)}" data-done="Doors are open">Doors open 9 PM ET, in <em data-left>…</em></p>${crownLine(s)}`;
  if (w === 'doors')
    return `<p class="pn-eyebrow pn-live"><i></i>Doors are open</p><h2>Party Night</h2>
      <p class="pn-when" data-countdown="${startAt(day)}" data-done="Starting now">Starts in <em data-left>…</em></p>
      <p class="pn-line">${names.length ? `${esc(and(names))} ${names.length === 1 && names[0] !== 'You' ? 'is' : 'are'} in.` : 'Be the first one in.'}</p>
      <a class="btn big pn-go" href="#/party">${inIt ? 'Back to the party' : 'Join the party'}</a>`;
  return `<p class="pn-eyebrow pn-live"><i></i>On now</p><h2>Party Night</h2>
    <p class="pn-line">${names.length ? `${esc(and(names))} ${names.length === 1 && names[0] !== 'You' ? 'is' : 'are'} playing.` : 'The doors are shut for tonight.'}</p>
    ${names.length ? `<a class="btn big pn-go" href="#/party">${inIt ? 'Get back in there' : 'Watch live'}</a>` : crownLine(s)}`;
}

export function partyCard(day: string, admin = false) {
  if (day < PARTY_FROM) return '';
  return `<section class="pn-card" id="pn-card"><span class="pn-bulbs" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i % 3}"></i>`).join('')}</span>
    <div data-pn-body>${cardBody(day, null)}</div>${admin ? '<a class="pn-rehearse" href="#/party/rehearse">Rehearse it now (only you see this)</a>' : ''}</section>`;
}

let cardTimer = 0;
export async function bindParty(day: string) {
  window.clearInterval(cardTimer);
  if (!document.getElementById('pn-card')) return;
  let state: PartyState | null = null;
  let was = whenOf(day);
  let asked = 0;
  const draw = () => {
    const el = document.querySelector('[data-pn-body]');
    if (el) el.innerHTML = cardBody(day, state);
  };
  const ask = async () => {
    asked = Date.now();
    state = await api.partyState(requireSession()).catch(() => state);
    draw();
  };
  cardTimer = window.setInterval(() => {
    if (!document.getElementById('pn-card')) return window.clearInterval(cardTimer);
    const w = whenOf(day);
    // the doors opening, the show starting: put it up at once. While they're open, who's in, every ten seconds
    if (w !== was || (w === 'doors' && Date.now() - asked > 10_000 && !document.hidden)) {
      was = w;
      draw();
      void ask();
    }
  }, 1000);
  await ask();
}

// ---------- where the scores live: the server, or for a rehearsal just this phone ----------
type Back = { state(): Promise<PartyState>; join(): Promise<void>; score(g: number, s: Score, feet?: Record<string, number>, who?: string): Promise<void> };
function rehearsal(snap: Snapshot, day: string): Back {
  const me = snap.players.find((p) => p.id === snap.me)!;
  const scores: PartyState['scores'] = [];
  return {
    state: async () => ({ now: Date.now(), day, players: [{ id: me.id, name: me.name, avatar: me.avatar, mine: true }], scores: [...scores], crown: null }),
    join: async () => {},
    score: async (game, s, feet, who = me.id) => {
      const had = scores.find((x) => x.game === game && x.who === who);
      if (had && who.startsWith('bot:')) return;
      if (had) Object.assign(had, s, { feet: feet ?? had.feet });
      else scores.push({ game, who, ...s, feet });
    },
  };
}

// ---------- the show ----------
let show: Show | null = null;
export function leaveParty() {
  show?.end();
  show = null;
}

export async function party(snap: Snapshot, rehearse = false) {
  leaveParty();
  const session = requireSession();
  const live: Back = { state: () => api.partyState(session), join: () => api.partyJoin(session), score: (g, s, feet, who) => api.partyScore(session, g, s.v, s.label, feet, who) };
  const dry = rehearse && snap.admin;
  // a rehearsal is another day's games each time, so tonight's stay a surprise
  const back = dry ? rehearsal(snap, `2099-${String(1 + (Date.now() % 12)).padStart(2, '0')}-${String(1 + (Math.floor(Date.now() / 1000) % 28)).padStart(2, '0')}`) : live;
  const first = await back.state().catch(() => null);
  if (!first) return notNow('The club didn’t answer', 'Check your connection and try again.');
  if (dry) show = new Show(back, first, Date.now() + 12_000, true);
  else {
    const w = phaseAt(startAt(first.day), first.now).k;
    if (first.day < PARTY_FROM || w === 'before') return notNow('Party Night', 'Doors open at 9:00 PM Eastern. Games start at 9:05.');
    if (w === 'over') return notNow('That’s all for tonight', first.crown ? `${first.crown.mine ? 'You have' : `${first.crown.name} has`} the crown. Doors open again tomorrow at 9:00 PM Eastern.` : 'Doors open again tomorrow at 9:00 PM Eastern.');
    if (w !== 'doors' && !first.players.length) return notNow('Nobody came', 'Reginald has gone to bed. Doors open again tomorrow at 9:00 PM Eastern.');
    if (w === 'doors' && !first.players.some((p) => p.mine)) {
      try {
        await back.join();
      } catch (e) {
        toast((e as Error).message);
      }
    }
    show = new Show(back, (await back.state().catch(() => null)) ?? first, startAt(first.day), false);
  }
}

function notNow(title: string, line: string) {
  render(`<main class="narrow"><h1>${esc(title)}</h1><p class="muted">${esc(line)}</p><a class="btn" href="#/">Back to the club</a></main>`);
}

const GREET = ['Do come in. Wipe your feet.', 'The doors shut at five past. I am not a patient man.', 'Yes, I polished the wheel myself. No, you may not touch it.', 'There is a crown. It is real gold plate.', 'If anyone asks, my furniture is on the lawn for airing.'];
const AFTER = ['{w}! I had money on somebody else.', 'That one goes to {w}. Try to look pleased for them.', '{w} takes it. Extraordinary. Truly.', 'Ten points to {w}. I shall write it down.'];
const LAST = ['The chandelier. The Ming. GRANDFATHER.', '{w} did the most damage. {w} will be hearing from my solicitor.'];

class Show {
  private el: HTMLElement;
  private stage: PartyStage | null = null;
  private game: Game | null = null;
  private skew: number;
  private raf = 0;
  private key = '';
  private polled = 0;
  private asking = false;
  private lines: { at: number; run: () => void }[] = [];
  private phase!: Phase;
  private rows: PartyState['scores'];
  private mine = new Map<number, ScoreRow & { feet?: Record<string, number> }>(); // my scores as I know them, ahead of the server
  private sending: Promise<unknown> = Promise.resolve();
  private link: ReturnType<typeof api.liveLink> | null = null;
  private round = -1;
  private tallied = -1;
  private ribbon: [string, string] = ['', ''];
  private night;
  private gone = false;
  private lock: { release(): Promise<void> } | null = null;
  private back$ = () => {
    if (document.visibilityState === 'visible') {
      this.polled = 0;
      void this.awake();
    }
  };

  constructor(private back: Back, private s: PartyState, private start: number, private dry: boolean) {
    this.skew = s.now - Date.now();
    this.rows = s.scores;
    this.night = lineup(s.day);
    render(`<div class="pn" id="pn"><div class="pn-stage" data-stage></div><div class="pn-play" data-play hidden></div><div class="pn-ui" data-ui></div>
      <button class="pn-x" data-x aria-label="Leave">✕</button><button class="pn-sound" data-sound hidden>🔊 Turn the sound on</button></div>`);
    document.body.classList.add('court-open');
    this.el = document.getElementById('pn')!;
    (this.q('[data-x]') as HTMLElement).onclick = () => this.quit();
    const snd = this.q('[data-sound]') as HTMLElement;
    snd.hidden = soundOn();
    snd.onclick = () => {
      setSound(true);
      snd.hidden = true;
      sfx('fanfare');
    };
    document.addEventListener('visibilitychange', this.back$);
    void this.awake();
    // everyone's shots, phone to phone
    if (!dry && s.players.length) this.link = api.liveLink(Number(s.day.replace(/-/g, '')), (m) => this.heard(m));
    const loop = () => {
      if (this.gone) return;
      this.raf = requestAnimationFrame(loop);
      this.tick();
    };
    loop();
    if (import.meta.env.DEV) Object.assign(window, { __party: this });
  }

  end() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.back$);
    playTune(null);
    this.link?.close();
    this.game?.destroy();
    this.stage?.destroy();
    this.game = this.stage = null;
    void this.lock?.release().catch(() => {});
    document.body.classList.remove('court-open');
  }
  private quit() {
    navigate('#/');
  }
  // the phone stays awake for the show, where it can
  private async awake() {
    const w = (navigator as unknown as { wakeLock?: { request(k: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
    this.lock = (await w?.request('screen').catch(() => null)) ?? null;
  }

  private q = (s: string) => this.el.querySelector(s)!;
  private now = () => Date.now() + this.skew;
  private get me() {
    return this.s.players.find((p) => p.mine) ?? null;
  }
  private get members(): Guest[] {
    return this.s.players.map((p) => ({ id: p.id, name: p.name, spec: specOf(p.avatar) }));
  }
  private get field() {
    return withRegulars(this.members);
  }
  private name = (id: string) => (id === this.me?.id ? 'You' : (this.field.find((f) => f.id === id)?.name ?? '?'));

  // every score so far: the server's, my own newest, and the regulars', once it's time to know them
  private scores(upto = this.phase.k === 'scores' || this.phase.k === 'finale' || this.phase.k === 'over' ? this.phase.g : this.phase.g - 1): ScoreRow[] {
    const out = new Map<string, ScoreRow>();
    for (let g = 0; g <= upto; g++) for (const b of this.field.filter((f) => f.bot)) out.set(`${g}:${b.id}`, { game: g, who: b.id, ...this.botFinal(g, b.id) });
    for (const r of this.rows) out.set(`${r.game}:${r.who}`, r);
    for (const r of this.mine.values()) out.set(`${r.game}:${r.who}`, r);
    // Knockout's places are worked out from everyone's shots, not from what each phone last said
    return [...out.values()].filter((r) => r.game <= upto).map((r) => (this.night[r.game] === 'knock' && !r.who.startsWith('bot:') && !(this.phase.k === 'play' && this.phase.g === r.game) && (r as PartyState['scores'][number]).feet ? { ...r, ...this.knockFinal(r.game, r.who) } : r));
  }
  private feetFor(g: number): Record<string, number>[] {
    return [0, 1, 2].map((r) =>
      Object.fromEntries(
        this.field.map((f) => {
          if (f.bot) return [f.id, botRound(this.s.day, g, f.id, r)];
          const row = f.id === this.me?.id ? (this.mine.get(g) ?? this.rows.find((x) => x.game === g && x.who === f.id)) : this.rows.find((x) => x.game === g && x.who === f.id);
          return [f.id, row?.feet?.[r] ?? KNOCK_LOST];
        }),
      ),
    );
  }
  private knockFinal(g: number, id: string): Score {
    const ids = this.field.map((f) => f.id);
    const feet = this.feetFor(g);
    let out = 0;
    while (out < 3 && knockout(ids, feet, out + 1).includes(id)) out++;
    return knockScore(out, feet[Math.min(2, out)][id]);
  }
  private botFinal = (g: number, id: string): Score => (this.night[g] === 'knock' ? this.knockFinal(g, id) : botScore(this.s.day, g, this.night[g], id));

  private async poll() {
    if (this.asking) return;
    this.asking = true;
    this.polled = Date.now();
    const t0 = Date.now();
    const s = await this.back.state().catch(() => null);
    this.asking = false;
    if (!s || this.gone || s.day !== this.s.day) return;
    // the server's clock, less the time the answer took to get here
    if (!this.dry) this.skew = s.now + (Date.now() - t0) / 2 - Date.now();
    const more = s.players.length !== this.s.players.length;
    this.s = s;
    this.rows = s.scores;
    if (more && this.phase.k === 'doors') {
      this.stage?.setGuests(this.members);
      this.lobby();
    }
    if (this.phase.k === 'play' || this.phase.k === 'scores') this.board();
  }
  private send(g: number, s: Score, feet?: Record<string, number>, who?: string) {
    // one at a time and in order; tried again, as a score that doesn't land is a game lost
    this.sending = this.sending.then(async () => {
      for (let i = 0; i < 3 && !this.gone; i++) {
        try {
          return await this.back.score(g, s, feet, who);
        } catch (e) {
          if (/over|party/i.test((e as Error).message)) return;
          await new Promise((ok) => window.setTimeout(ok, 700));
        }
      }
    });
  }
  private heard(m: unknown) {
    const x = m as { who?: string; g?: number; p?: number; f?: Flight };
    const who = this.field.find((f) => f.id === x?.who && f.id !== this.me?.id);
    if (who && x.f && this.phase.k === 'play' && x.g === this.phase.g) this.game?.shot?.(who, Number(x.p) || 0, x.f);
  }

  // ---------- the clock ----------
  private tick() {
    const p = phaseAt(this.start, this.now(), this.dry ? 1e6 : 300);
    this.phase = p;
    const key = `${p.k}:${p.g}`;
    if (key !== this.key) {
      this.key = key;
      this.lines = [];
      this.enter(p);
      if (this.gone) return;
    }
    while (this.lines.length && this.lines[0].at <= p.t) this.lines.shift()!.run();
    const every = p.k === 'play' ? 2500 : p.k === 'scores' ? 1800 : p.k === 'doors' ? 4000 : 6000;
    if (Date.now() - this.polled > every) void this.poll();
    const left = this.el.querySelector('[data-t]');
    if (left) left.textContent = p.k === 'play' ? clockOf(Math.ceil(p.left)) : p.k === 'doors' ? clockOf(Math.ceil(p.left)) : String(Math.ceil(p.left));
    if (p.k === 'spin') this.stage?.spinWheel(this.night[p.g], p.t, SPIN);
    if (p.k === 'play') this.playing(p);
  }
  // do these at so many seconds into the part; on a late arrival only the last one due counts
  private cue(...list: [number, () => void][]) {
    const due = list.filter(([at]) => at <= this.phase.t);
    this.lines = [...(due.length ? [due[due.length - 1]] : []), ...list.filter(([at]) => at > this.phase.t)].map(([at, run]) => ({ at, run }));
  }

  private onStage(drop = false) {
    this.game?.destroy();
    this.game = null;
    (this.q('[data-play]') as HTMLElement).hidden = true;
    this.q('[data-play]').innerHTML = '';
    if (this.stage) return this.stage;
    try {
      this.stage = new PartyStage(this.q('[data-stage]') as HTMLElement, ALL, this.me?.id ?? '');
    } catch {
      notNow('This device can’t draw the party', 'The club needs WebGL. Try a recent Safari or Chrome.');
      this.end();
      return null;
    }
    this.stage.setGuests(this.phase.k === 'doors' ? this.members : this.field, drop);
    this.stage.setPoints(this.points(this.phase.k === 'scores' ? this.phase.g - 1 : undefined), true);
    return this.stage;
  }
  private points = (upto?: number) => new Map(standings(this.scores(upto), this.field).map((x) => [x.guest.id, x.points]));

  private ui(html: string) {
    this.q('[data-ui]').innerHTML = html;
  }
  private talk(line: string) {
    const b = this.el.querySelector('[data-talk]');
    if (!b) return;
    b.innerHTML = `<small>Reginald</small><p>${esc(line)}</p>`;
    b.classList.remove('in');
    void (b as HTMLElement).offsetWidth;
    b.classList.add('in');
    for (let i = 0; i < Math.min(9, line.split(' ').length); i++) window.setTimeout(() => !this.gone && sfx('mutter'), i * 105 + Math.random() * 40);
  }
  private bubble = '<div class="pn-talk" data-talk></div>';

  private enter(p: Phase) {
    const g = GAMES_OF[this.night[p.g]];
    const names = this.members.map((m) => this.name(m.id));
    if (p.k !== 'play') this.el.classList.remove('playing');
    if (p.k === 'doors') {
      const st = this.onStage(true);
      if (!st) return;
      playTune('lobby');
      this.lobby();
      st.view('field', true);
      st.goTo(0, 5, -14);
      st.act('welcome', 4, 'stand');
      this.cue(...Array.from({ length: 24 }, (_, i): [number, () => void] => [2 + i * 13, () => {
        this.talk(GREET[i % GREET.length]);
        st.act(i % 2 ? 'shrug' : 'talk', i % 2 ? 2 : 4, 'stand');
        st.view(i % 3 === 1 ? 'host' : 'field');
      }]));
    } else if (p.k === 'intro') {
      if (!this.members.length) {
        this.end();
        return notNow('Nobody came', 'Reginald has gone to bed. Doors open again tomorrow at 9:00 PM Eastern.');
      }
      const st = this.onStage();
      if (!st) return;
      playTune('show');
      this.ui(this.bubble);
      st.setGuests(this.field);
      st.view('wide');
      sfx('fanfare');
      this.cue(
        [0, () => (st.pop(), st.goTo(0, 6, -13), st.act('dance'))],
        [2.6, () => (st.act('welcome', 4.5, 'talk'), st.view('host'), this.talk('Good evening, and welcome to Party Night!'))],
        [8, () => (st.act('point', 3, 'talk'), st.view('field'), st.mood(() => 'cheer'), this.talk(`Tonight: ${and(names)}.${this.field.length === names.length ? '' : this.field.length === names.length + 1 ? ' And Hank, whom I found by the bar.' : ' And some regulars I found by the bar.'}`))],
        [14, () => (st.act('talk'), st.view('host'), st.mood(() => 'idle'), this.talk('Four games. Points for every one. Most points at the end wears the crown.'))],
        [19.5, () => (st.act('bow', 2.2, 'stand'), this.talk(`The club has put up ${money(PURSE_EACH * names.length)}. Shall we?`))],
      );
    } else if (p.k === 'spin') {
      const st = this.onStage();
      if (!st) return;
      playTune('show');
      st.mood(() => 'idle');
      st.setPoints(this.points(p.g - 1));
      this.ui(`<p class="pn-tag">Game ${p.g + 1} of ${NIGHT_GAMES}</p>${this.bubble}`);
      st.view('wheel');
      st.goTo(3.4, 5);
      this.cue(
        [0.1, () => (st.act('drum'), this.talk(p.g === NIGHT_GAMES - 1 ? 'The last spin of the night.' : 'Round and round it goes!'))],
        [0.9, () => st.act('pull', 1.7, 'drum')],
        [SPIN - 1.8, () => (sfx('fanfare'), st.act(g.id === 'demo' ? 'horror' : 'point'), st.mood(() => 'cheer'), this.talk(`${g.name}!`), this.q('[data-ui]').insertAdjacentHTML('afterbegin', `<h1 class="pn-big">${g.icon} ${g.name}</h1>`))],
      );
    } else if (p.k === 'rules') {
      this.rulesCard(p);
    } else if (p.k === 'play') {
      this.startGame(p);
    } else if (p.k === 'scores') {
      this.finishGame(p.g);
      const st = this.onStage();
      if (!st) return;
      st.hideWheel();
      st.goTo(0, 5, -9);
      st.act('clap');
      st.view('field', true);
      playTune('lobby');
      this.ui(`<div class="pn-panel"><p class="pn-eyebrow">${g.icon} ${g.name}</p><div data-board></div></div>${this.bubble}`);
      this.board();
      this.cue(
        [2.2, () => {
          const top = this.gameBoard(p.g)[0];
          st.mood((id) => (id === top?.who ? 'cheer' : 'idle'));
          sfx('cheer');
          const lines = g.id === 'demo' ? LAST : AFTER;
          this.talk(lines[p.g % lines.length].replace(/\{w\}/g, top ? this.name(top.who) : 'Nobody'));
          st.act(g.id === 'demo' ? 'horror' : 'point', 3, 'talk', 2.5, 'stand');
          this.board();
        }],
        [5, () => (st.setPoints(this.points(p.g)), sfx('whoosh'), this.board(true))],
      );
    } else if (p.k === 'finale') {
      const st = this.onStage();
      if (!st) return;
      st.setPoints(this.points(), true);
      const field = this.field;
      const win = () => crowned(this.scores(), field);
      this.ui(this.bubble);
      st.view('host', true);
      st.goTo(0, 5, -8);
      playTune(null);
      this.cue(
        [0.2, () => (st.act('talk'), this.talk('Four games. One crown. And what is left of my furniture.'))],
        [4, () => (st.act('drum'), st.view('field'), this.talk('Tonight’s winner is…'), Array.from({ length: 22 }, (_, i) => window.setTimeout(() => !this.gone && sfx('peg'), i * 120)))],
        [7.5, () => {
          const w = win();
          if (!w) return this.talk('Nobody. I shall keep it, then.');
          st.crownFor(w.id);
          st.view('winner');
          st.pop(true);
          sfx('fanfare');
          sfx('cheer');
          playTune('win');
          st.act('crownit', 3, 'clap', 4, 'dance');
          st.mood((id) => (id === w.id ? 'cheer' : 'dance'));
          this.talk(w.id === this.me?.id ? 'You! It’s YOU! Do stand up straight.' : `${w.name}! Take a bow, ${w.name}.`);
          this.q('[data-ui]').insertAdjacentHTML('afterbegin', `<h1 class="pn-big">👑 ${esc(this.name(w.id))}</h1>`);
          void this.poll();
        }],
        [13.5, () => {
          st.view('field');
          this.ui(`<div class="pn-panel"><p class="pn-eyebrow">Final standings</p>${this.table()}<p class="pn-purse">${this.purse(win())}</p><a class="btn big pn-go" href="#/">Back to the club</a></div>`);
        }],
      );
    } else {
      this.end();
      navigate('#/');
    }
  }
  private purse(w: Guest | null) {
    if (!w) return '';
    const n = new Set(this.scores().filter((r) => !r.who.startsWith('bot:')).map((r) => r.who)).size;
    const top = standings(this.scores(), this.field)[0].guest;
    return this.dry ? 'A rehearsal: nothing was saved or paid.' : `${top.bot ? `${top.name}’s a regular, so no crown for them. ` : ''}${esc(this.name(w.id))} ${w.id === this.me?.id ? 'take' : 'takes'} ${money(PURSE_EACH * n)} and the crown.`;
  }

  private lobby() {
    const n = this.members.length;
    this.ui(`<div class="pn-doors"><small>${this.dry ? 'Rehearsal' : 'Doors shut in'}</small><b data-t></b></div>${this.bubble}
      <div class="pn-panel"><p class="pn-eyebrow">${n ? `${n} in so far` : 'Nobody here yet'} · ${money(PURSE_EACH * Math.max(1, n))} purse</p>
      <div class="pn-in">${this.s.players.map((p) => `<span class="${p.mine ? 'me' : ''}">${face({ avatar: p.avatar, playerId: p.id, name: p.name }, 40)}<small>${p.mine ? 'You' : esc(p.name)}</small></span>`).join('')}</div>
      <p class="pn-fine">${this.me ? 'You’re in. Stay on this screen.' : 'You’re watching tonight.'} Regulars fill in if there are fewer than four.</p></div>`);
  }

  private rulesCard(p: Phase) {
    const g = GAMES_OF[this.night[p.g]];
    this.ui(`<div class="pn-rules" style="--c:${g.color}"><p class="pn-eyebrow">Game ${p.g + 1} of ${NIGHT_GAMES}</p><i>${g.icon}</i><h1>${g.name}</h1><ol>${g.rules.map((r) => `<li>${r}</li>`).join('')}</ol><p class="pn-quote">“${esc(g.intro)}”<small>Reginald</small></p><b class="pn-count" data-t></b></div>`);
    if (!this.playsIn(p.g)) return;
    // the stage comes down behind the card and the game goes up in its place
    this.cue(
      [0.5, () => (this.stage?.destroy(), (this.stage = null))],
      [0.9, () => this.setUp(p.g)],
      [RULES - 3, () => sfx('peg')],
      [RULES - 2, () => sfx('peg')],
      [RULES - 1, () => sfx('peg')],
    );
  }

  // ---------- a game ----------
  private startedKey = (g: number) => `ccc-party:${this.s.day}:${this.start}:${g}`;
  // in it: I'm one of tonight's players, and I haven't already had my go and reloaded (three games are one go each)
  private playsIn(g: number) {
    if (!this.me) return false;
    if (this.night[g] === 'speed' || this.night[g] === 'knock') return true;
    return !sessionStorage.getItem(this.startedKey(g));
  }
  private setUp(n: number) {
    if (this.game || !this.playsIn(n) || !this.me) return;
    // never the stage and a course at once: a phone hasn't the memory
    this.stage?.destroy();
    this.stage = null;
    const id = this.night[n];
    const el = this.q('[data-play]') as HTMLElement;
    el.hidden = false;
    el.innerHTML = '<div class="g3" data-g></div>';
    this.ribbon = ['', ''];
    const me = this.field.find((f) => f.id === this.me!.id)!;
    const booth: Booth = {
      el: el.querySelector('[data-g]')!,
      day: this.s.day,
      g: n,
      me,
      field: this.field,
      now: this.now,
      opens: playStarts(this.start, n),
      score: (s) => this.scored(n, s),
      send: (p, f) => this.link?.send({ who: me.id, g: n, p, f }),
      say: (a, b = '') => {
        this.ribbon = [a, b];
        this.board();
      },
      quit: () => this.quit(),
    };
    this.round = this.tallied = -1;
    try {
      this.game =
        id === 'putt' ? longestPutt(booth)
        : id === 'chip' ? chipRoulette(booth)
        : id === 'speed' ? speedGame(booth, (w) => { const s = botScore(this.s.day, n, 'speed', w); return s.v >= 200 ? 1000 - s.v : null; })
        : id === 'demo' ? demolition(booth)
        : knockoutGame(booth, (r, ft) => this.knocked(n, r, ft), (w, r) => (knockout(this.field.map((f) => f.id), this.feetFor(n), r).includes(w) ? botRound(this.s.day, n, w, r) : -1));
    } catch {
      this.game = null;
    }
  }
  private startGame(p: Phase) {
    const plays = this.playsIn(p.g);
    if (plays) {
      this.setUp(p.g);
      sessionStorage.setItem(this.startedKey(p.g), '1');
      this.el.classList.add('playing');
      sfx('fanfare');
      playTune(this.night[p.g] === 'speed' || this.night[p.g] === 'demo' ? 'play' : null);
      this.ui('<div class="pn-bar" data-bar></div>');
    } else {
      // watching: the stage, and the scores as they come
      const st = this.onStage();
      if (!st) return;
      st.hideWheel();
      st.view('field', true);
      st.goTo(0, 5, -8);
      st.act('stand');
      playTune('lobby');
      const g = GAMES_OF[this.night[p.g]];
      this.ui(`<div class="pn-panel"><p class="pn-eyebrow">${g.icon} ${g.name} · <span data-t></span></p><div data-board></div></div>${this.bubble}`);
      this.talk(this.me ? 'One go each, I’m afraid. Watch with me.' : 'The doors are shut, but the view is excellent.');
    }
    this.board();
  }
  private playing(p: Phase) {
    this.game?.tick?.();
    if (this.night[p.g] !== 'knock') return;
    const r = Math.min(2, Math.floor(p.t / ROUND));
    const into = p.t - r * ROUND;
    if (r !== this.round && into < TALLY) {
      this.round = r;
      const alive = this.alive(p.g, r).includes(this.me?.id ?? '');
      this.game?.round?.(r, alive);
      this.board();
    }
    // the hammer falls
    if (into >= TALLY && this.tallied < r) {
      this.tallied = r;
      const before = this.alive(p.g, r);
      const after = this.alive(p.g, r + 1);
      const out = before.filter((x) => !after.includes(x)).map(this.name);
      this.ribbon = [r === 2 ? `${this.name(after[0])} ${after[0] === this.me?.id ? 'win' : 'wins'} it` : `Out: ${and(out)}`, r === 2 ? 'Last one standing' : `${after.length} left`];
      sfx(after.includes(this.me?.id ?? '') ? 'cheer' : 'sad');
      this.board();
    }
  }
  private alive = (g: number, r: number) => knockout(this.field.map((f) => f.id), this.feetFor(g), r);

  private scored(g: number, s: Score, feet?: Record<string, number>) {
    if (!this.me) return;
    this.mine.set(g, { game: g, who: this.me.id, ...s, feet });
    this.send(g, s, feet);
    this.board();
  }
  private knocked(g: number, r: number, ft: number) {
    const feet = { ...(this.mine.get(g)?.feet ?? this.rows.find((x) => x.game === g && x.who === this.me?.id)?.feet ?? {}), [r]: ft };
    this.scored(g, knockScore(r, ft), feet);
  }
  // time's up: the last word on my score, and the regulars' cards handed in
  private finishGame(g: number) {
    if (!this.me) return;
    if (this.night[g] === 'knock') {
      // everyone's last shots first, then where that leaves me
      window.setTimeout(async () => {
        if (this.gone) return;
        await this.poll();
        const mine = this.mine.get(g) ?? this.rows.find((x) => x.game === g && x.who === this.me?.id);
        if (mine) this.scored(g, this.knockFinal(g, this.me!.id), mine.feet ?? undefined);
        for (const b of this.field.filter((f) => f.bot)) this.send(g, this.botFinal(g, b.id), undefined, b.id);
      }, 900);
    } else for (const b of this.field.filter((f) => f.bot)) this.send(g, this.botFinal(g, b.id), undefined, b.id);
  }

  // ---------- the boards ----------
  private gameBoard(g: number): (ScoreRow & { live?: boolean })[] {
    const upto = this.scores(g).filter((r) => r.game === g);
    if (this.phase.k !== 'play' || this.phase.g !== g) return upto.sort((a, b) => b.v - a.v);
    // while it's on, a regular's score turns up part way through, as if they'd played it
    return upto
      .filter((r) => {
        if (!r.who.startsWith('bot:')) return true;
        const s = this.night[g] === 'speed' && r.v >= 200 ? 1000 - r.v : 42 + (r.who.length * 7 + g * 11) % 38;
        return this.phase.t > s;
      })
      .sort((a, b) => b.v - a.v);
  }
  private board(totals = false) {
    if (!this.phase) return;
    const g = this.phase.g;
    const bar = this.el.querySelector('[data-bar]');
    if (bar) {
      const knock = this.night[g] === 'knock';
      const alive = knock ? this.alive(g, Math.max(this.round, this.tallied + 1)) : [];
      const chips = knock
        ? this.field.map((f) => `<span class="${f.id === this.me?.id ? 'me' : ''}${alive.includes(f.id) ? '' : ' gone'}">${esc(this.name(f.id))}</span>`)
        : this.gameBoard(g).map((r, i) => `<span class="${r.who === this.me?.id ? 'me' : ''}">${i + 1} ${esc(this.name(r.who))} <em>${esc(r.label)}</em></span>`);
      if (!bar.firstChild) bar.innerHTML = '<div><b class="pn-clock" data-t></b><p data-say></p></div><div class="pn-chips" data-chips></div>';
      bar.querySelector('[data-say]')!.innerHTML = `<b>${esc(this.ribbon[0])}</b><small>${esc(this.ribbon[1])}</small>`;
      bar.querySelector('[data-chips]')!.innerHTML = chips.join('') || '<span>No scores yet</span>';
      return;
    }
    const el = this.el.querySelector('[data-board]');
    if (!el) return;
    if (totals || (this.phase.k === 'scores' && this.phase.t > 5)) {
      el.innerHTML = this.table();
      return;
    }
    const rows = this.gameBoard(g);
    const pts = pointsFor(rows, g);
    el.innerHTML = `<ol class="pn-table">${rows.map((r, i) => `<li class="${r.who === this.me?.id ? 'me' : ''}"><span>${i + 1}</span><b>${esc(this.name(r.who))}</b><i>${esc(r.label)}</i><em>${this.phase.k === 'scores' ? `+${pts.get(r.who) ?? 0}` : ''}</em></li>`).join('') || '<li><b>No scores yet</b></li>'}</ol>`;
  }
  private table() {
    return `<ol class="pn-table">${standings(this.scores(), this.field)
      .map((x, i) => `<li class="${x.guest.id === this.me?.id ? 'me' : ''}"><span>${i + 1}</span><b>${esc(this.name(x.guest.id))}${x.guest.bot ? '<small>club regular</small>' : ''}</b><i></i><em>${x.points} pts</em></li>`)
      .join('')}</ol>`;
  }
}
