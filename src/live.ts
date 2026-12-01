// Live rounds (Dec 1, Robbie): two to four members out together. Each plays their own card (it counts as one of the
// day's cards), and the group's phones talk over a broadcast line (api.liveLink: Supabase Realtime, or a
// BroadcastChannel in local mode). What goes over it:
//   hi    every 8 seconds and whenever a hole is holed: who I am and my scores so far (so a phone that joins or comes
//         back late catches up; asking with sync gets everyone's at once)
//   shot  each stroke as it's struck, packed as a replay (src/replay.ts), so the others watch it fly as a ghost ball
// The rules, worked out the same way on every phone from those messages:
//   honors  the 1st tee in the order the host set; every tee after, the lowest score on the hole before goes first
//           (a tie keeps the order of the tee before). You can't tee off until everyone ahead of you has.
//   the green  nobody starts the next hole until everyone still on this one has holed out. Anyone gone quiet for 30
//           seconds isn't waited for on a tee, and the wait at a green gives up after two minutes: the group plays on,
//           and whoever dropped finishes their card on their own when they're back.
import { api } from './api';
import type { LiveLink } from './api/types';
import type { ReplayData } from './replay';

export const LIVE_WAIT = 120_000; // the longest the group waits at a green for someone
const QUIET = 30_000; // gone quiet: no message for this long
const BEAT = 8_000;

export type LivePlayer = { id: string; name: string };
type Msg = { t: 'hi'; who: string; scores: number[] } | { t: 'sync' } | { t: 'shot'; who: string; hole: number; d: ReplayData } | { t: 'go'; who: string };

export class LiveGroup {
  private link: LiveLink;
  private scores = new Map<string, number[]>();
  private seen = new Map<string, number>();
  private teed = new Set<string>(); // `${who}:${hole}`
  private beat = 0;
  private mine: number[] = [];
  // a shot from someone in the group, as it's struck; and anything that changes who's waiting on whom
  onShot: ((who: LivePlayer, hole: number, d: ReplayData) => void) | null = null;
  onChange: (() => void) | null = null;
  // the host has sent the group off from the lobby
  onGo: (() => void) | null = null;

  constructor(
    id: number,
    readonly me: string,
    readonly players: LivePlayer[],
    mine: number[],
  ) {
    this.mine = [...mine];
    for (const p of players) this.scores.set(p.id, p.id === me ? this.mine : []);
    this.link = api.liveLink(id, (m) => this.receive(m as Msg));
    this.link.send({ t: 'sync' } satisfies Msg);
    this.hello();
    this.beat = window.setInterval(() => this.hello(), BEAT);
  }

  close() {
    window.clearInterval(this.beat);
    this.link.close();
  }

  private hello() {
    this.link.send({ t: 'hi', who: this.me, scores: this.mine } satisfies Msg);
  }

  private receive(m: Msg) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'sync') return this.hello();
    const p = this.players.find((x) => x.id === m.who);
    if (!p || p.id === this.me) return;
    this.seen.set(p.id, Date.now());
    if (m.t === 'hi' && Array.isArray(m.scores)) {
      // scores only ever grow (a stale message never takes one back)
      if (m.scores.length >= (this.scores.get(p.id)?.length ?? 0)) this.scores.set(p.id, m.scores.map(Number));
    } else if (m.t === 'go') {
      if (p.id === this.players[0]?.id) this.onGo?.();
    } else if (m.t === 'shot' && typeof m.hole === 'number') {
      this.teed.add(`${p.id}:${m.hole}`);
      this.onShot?.(p, m.hole, m.d);
    }
    this.onChange?.();
  }

  // the host sends the group off
  go() {
    this.link.send({ t: 'go', who: this.me } satisfies Msg);
  }
  // my stroke, as it's struck
  shot(hole: number, d: ReplayData) {
    this.teed.add(`${this.me}:${hole}`);
    this.link.send({ t: 'shot', who: this.me, hole, d } satisfies Msg);
  }
  // my hole is in
  holed(scores: number[]) {
    this.mine = [...scores];
    this.scores.set(this.me, this.mine);
    this.hello();
    this.onChange?.();
  }

  present = (id: string) => id === this.me || Date.now() - (this.seen.get(id) ?? 0) < QUIET;
  // how many holes someone has finished
  done = (id: string) => this.scores.get(id)?.length ?? 0;
  name = (id: string) => this.players.find((p) => p.id === id)?.name ?? '?';

  // the order on a tee: the host's on the 1st, then lowest on the hole before first (a tie keeps the order before)
  honors(hole: number): string[] {
    let order = this.players.map((p) => p.id);
    for (let h = 1; h <= hole; h++) {
      const was = order;
      const on = (id: string) => this.scores.get(id)?.[h - 1] ?? Infinity;
      order = [...was].sort((a, b) => on(a) - on(b) || was.indexOf(a) - was.indexOf(b));
    }
    return order;
  }

  // who has to tee off before me on this hole and hasn't yet (only those on this hole, and still here)
  aheadOnTee(hole: number): string[] {
    const order = this.honors(hole);
    return order.slice(0, order.indexOf(this.me)).filter((id) => this.done(id) === hole && this.present(id) && !this.teed.has(`${id}:${hole}`));
  }

  // who's still playing this hole (and still here), so the group waits at the green
  stillOn(hole: number): string[] {
    return this.players.map((p) => p.id).filter((id) => id !== this.me && this.done(id) === hole && this.present(id));
  }
}
