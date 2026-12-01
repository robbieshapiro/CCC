// Live rounds with friends (Dec 1, src/live.ts; not ./live.ts, which is home's who's-out-now). Three screens:
//   #/live           pick one to three friends from the club, and send the tee time (it shows on their home)
//   #/live/<id>      the 1st tee: who's here, live; the host sends the group off once someone's with them
//   #/live/<id>/go   out on the course: today's card, with the group (src/screens/round.ts)
import { api } from '../api';
import type { LiveInvite, Snapshot } from '../api/types';
import { courseFor } from '../golf3d/courses';
import { LiveGroup } from '../live';
import { requireSession } from '../state';
import { esc, header, navigate, render } from '../ui';
import { portrait } from '../avatar';
import { round } from './round';

const back = '<a class="btn ghost" href="#/">Back to the club</a>';

// cards left today: a live round is one of them
async function cardsLeft(): Promise<boolean> {
  const t = await api.cardToday(requireSession()).catch(() => null);
  return !t?.done;
}

export async function liveSetup(snap: Snapshot) {
  const others = snap.players.filter((p) => p.id !== snap.me);
  const course = courseFor(snap.month);
  if (!(await cardsLeft())) {
    render(`${header(snap.groupName, 'play')}<main class="narrow"><h1>All of today's cards are in</h1><p class="muted">A live round is one of your cards. New ones at midnight.</p>${back}</main>`);
    return;
  }
  render(`${header(snap.groupName, 'play')}
    <main class="narrow live-setup">
      <p class="eyebrow">${esc(course.name)}</p>
      <h1>Play live</h1>
      <p class="muted">Out together, each on your own card. You watch each other's shots, take honors on the tee, and wait for each other at the green.</p>
      <div class="live-pick" role="group" aria-label="Who's playing">${others
        .map((p) => `<label><input type="checkbox" value="${esc(p.id)}"><span>${portrait(p.avatar, 28)}${esc(p.name)}</span></label>`)
        .join('')}</div>
      <p class="error" id="live-err" role="alert"></p>
      <button class="btn big" id="live-go" disabled>Send the tee time</button>
      <p class="fine">Pick one to three. It counts as one of your cards today, and theirs.</p>
      ${back}
    </main>`);
  const boxes = [...document.querySelectorAll<HTMLInputElement>('.live-pick input')];
  const go = document.getElementById('live-go') as HTMLButtonElement;
  const picked = () => boxes.filter((b) => b.checked).map((b) => b.value);
  boxes.forEach(
    (b) =>
      (b.onchange = () => {
        if (picked().length > 3) b.checked = false;
        go.disabled = !picked().length;
      }),
  );
  go.onclick = async () => {
    go.disabled = true;
    try {
      const id = await api.liveCreate(requireSession(), course.id, picked());
      navigate(`#/live/${id}`);
    } catch (e) {
      document.getElementById('live-err')!.textContent = (e as Error).message;
      go.disabled = false;
    }
  };
}

async function find(id: number): Promise<LiveInvite | null> {
  return (await api.liveMine(requireSession()).catch(() => [] as LiveInvite[])).find((l) => l.id === id) ?? null;
}

// the 1st tee: who's here, and Tee off for the host
export async function liveLobby(snap: Snapshot, id: number) {
  const l = await find(id);
  if (!l) {
    render(`${header(snap.groupName, 'play')}<main class="narrow"><h1>That tee time has gone</h1><p class="muted">Live rounds last a few hours. Start a new one from home.</p>${back}</main>`);
    return;
  }
  if (l.started) return navigate(`#/live/${id}/go`);
  if (!(await cardsLeft())) {
    render(`${header(snap.groupName, 'play')}<main class="narrow"><h1>All of today's cards are in</h1><p class="muted">A live round is one of your cards, so you can't join this one. New cards at midnight.</p>${back}</main>`);
    return;
  }
  const host = l.hostId === snap.me;
  const g = new LiveGroup(id, snap.me, l.players, []);
  render(`${header(snap.groupName, 'play')}
    <main class="narrow live-lobby">
      <p class="eyebrow">${esc(courseFor(snap.month).name)} · the 1st tee</p>
      <h1>${host ? 'Your group' : `${esc(l.host)}'s group`}</h1>
      <ul class="live-who" id="live-who"></ul>
      ${host ? '<button class="btn big" id="live-tee" disabled>Tee off</button><p class="fine" id="live-hint">Waiting for someone to join. They\'ll see your tee time on their home.</p>' : `<p class="muted">${esc(l.host)} sends the group off. Stay here.</p>`}
      <a class="btn ghost" href="#/">Leave</a>
    </main>`);
  const draw = () => {
    const ul = document.getElementById('live-who');
    if (!ul) return;
    ul.innerHTML = l.players
      .map((p) => `<li class="${g.present(p.id) ? 'here' : ''}">${p.avatar ? portrait(p.avatar, 32) : ''}<b>${esc(p.id === snap.me ? 'You' : p.name)}</b><small>${g.present(p.id) ? 'On the tee' : 'Not here yet'}</small></li>`)
      .join('');
    const tee = document.getElementById('live-tee') as HTMLButtonElement | null;
    const here = l.players.filter((p) => p.id !== snap.me && g.present(p.id)).length;
    if (tee) tee.disabled = !here;
    const hint = document.getElementById('live-hint');
    if (hint) hint.textContent = here ? (here < l.players.length - 1 ? "Tee off now, or wait for the rest. Anyone late can still join." : 'Everyone is here.') : "Waiting for someone to join. They'll see your tee time on their home.";
  };
  g.onChange = draw;
  draw();
  const tick = window.setInterval(() => (document.getElementById('live-who') ? draw() : (window.clearInterval(tick), g.close())), 1000);
  const off = () => {
    window.clearInterval(tick);
    g.close();
    navigate(`#/live/${id}/go`);
  };
  g.onGo = off;
  const tee = document.getElementById('live-tee') as HTMLButtonElement | null;
  if (tee)
    tee.onclick = async () => {
      tee.disabled = true;
      await api.liveStart(requireSession(), id).catch(() => {});
      g.go();
      // a moment for the message to get out before this phone's line closes
      window.setTimeout(off, 400);
    };
}

// out on the course with the group
export async function liveGo(snap: Snapshot, id: number) {
  const l = await find(id);
  if (!l) return navigate('#/');
  return round(snap, { live: { id, players: l.players.map((p) => ({ id: p.id, name: p.name })) } });
}

// on home: a live round I'm in, to join (or get back to)
export async function liveInviteStrip(snap: Snapshot) {
  const el = document.getElementById('live-invite');
  if (!el) return;
  const l = (await api.liveMine(requireSession()).catch(() => [] as LiveInvite[]))[0];
  if (!l || !document.getElementById('live-invite')) return;
  const others = l.players.filter((p) => p.id !== snap.me).map((p) => p.name);
  const host = l.hostId === snap.me;
  el.hidden = false;
  el.innerHTML = `<span aria-hidden="true">⛳</span><div><b>${host ? 'Your live round' : `${esc(l.host)} is on the 1st tee`}</b><small>with ${esc(others.join(', '))}</small></div>
    <a class="btn small" href="#/live/${l.id}${l.started ? '/go' : ''}">${l.started ? 'Back to it' : host ? 'Open' : 'Join'}</a>`;
}
