// Christmas at the North Pole (Dec 24 and 25, 2026; src/golf3d/northpole.ts): the card at the very top of home while it's
// on, the result for two days after, and the card after a round, with the Santa hat to put on.
import { api } from '../api';
import type { Avatar, BarBoard, Snapshot } from '../api/types';
import { scoreLabel } from '../bar';
import { face } from '../faces';
import { NORTH_POLE, NORTH_POLE_PAR, POLE_CLOSES, POLE_OPENS, POLE_PRIZES, POLE_ROUNDS, poleOpen, poleShown, poleSoon } from '../golf3d/northpole';
import { DEFAULT_SPEC, type GolferSpec } from '../golf3d/golfer';
import { money } from '../purse';
import { itemById } from '../shop';
import { requireSession } from '../state';
import { todayInGameTz } from '../day';
import { esc } from '../ui';
import { payTrophies } from './trophyroom';

const PURSE = POLE_PRIZES.reduce((a, b) => a + b, 0);
const HAT = 'santahat';

// the string of bulbs along the top, and the sky: snow, the northern lights, the sleigh going over the treetops
const scenery = () => `
  <span class="np-sky" aria-hidden="true">
    <i class="np-aurora"></i><i class="np-aurora b"></i>
    <svg class="np-sleigh" viewBox="0 0 150 40"><g fill="#0b1330" stroke="#0b1330" stroke-width="1.6" stroke-linecap="round">
      <path d="M4 20c4 10 10 13 30 12l4-9H22l-6-10H5z"/><path d="M2 37h36c5 0 6-3 6-6" fill="none"/><circle cx="24" cy="13" r="5"/><path d="M20 10l7-7 1 6z"/>
      ${[58, 86, 114].map((x) => `<path d="M${x} 22c6-4 12-4 17-2l5-7 5 1-2 4-4 1-3 7-16 1z"/><path d="M${x + 2} 25l-5 7M${x + 6} 26l-1 8M${x + 14} 26l5 6M${x + 17} 24l8 4M${x + 23} 13l-3-7M${x + 24} 13l3-7" fill="none"/>`).join('')}
      <path d="M40 24h100" fill="none" stroke-width=".8"/></g><circle class="np-nose" cx="143" cy="15" r="2.2"/></svg>
    ${Array.from({ length: 26 }, (_, i) => `<b style="--x:${(i * 37) % 100}%;--d:${4 + (i % 5) * 0.9}s;--w:${-((i * 0.83) % 6)}s;--s:${2 + (i % 3) * 1.5}px"></b>`).join('')}
    <svg class="np-hills" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 60V34c60-22 110-14 170-2s130 6 230-18v46z" fill="#dfe9f8"/><path d="M0 60V46c90-14 150-4 220 0s120 0 180-10v24z" fill="#fff"/></svg>
    <span class="np-trees">${[4, 11, 86, 94].map((x, i) => `<em style="left:${x}%;font-size:${[30, 22, 24, 34][i]}px">🎄</em>`).join('')}</span>
  </span>
  <span class="np-bulbs" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i % 4}"></i>`).join('')}</span>`;

// three baubles, one for each round: lit once it's played
const pips = (done: number) => Array.from({ length: POLE_ROUNDS }, (_, i) => `<i class="${i < done ? 'on' : ''}">${i < done ? '✓' : i + 1}</i>`).join('');

export function poleCard(day: string, admin = false) {
  if (!poleShown(day)) return '';
  const soon = poleSoon(day);
  if (!soon && !poleOpen(day)) return `<section class="np-card np-over" id="np-card" hidden>${scenery()}<div class="np-body" data-np-body></div></section>`;
  return `<section class="np-card" id="np-card">
    ${scenery()}
    <div class="np-body">
      <p class="np-eyebrow">Christmas special</p>
      <h2>The North Pole</h2>
      <p class="np-line">Three holes. <b>Three rounds only.</b> Best one counts.</p>
      <p class="np-purse"><b>${money(PURSE)}</b> purse · Santa hat for all</p>
      ${soon ? `<p class="np-opens" data-countdown="${POLE_OPENS}" data-done="Open now">Opens in <em data-left>…</em></p>${admin ? '<a class="btn big np-play" href="#/northpole">Practice</a>' : ''}` : `<div class="np-pips" data-np-pips aria-hidden="true">${pips(0)}</div>
      <a class="btn big np-play" data-np-play href="#/northpole">Play</a>
      <a class="np-practice" href="#/northpole/practice">Practice, doesn't count</a>
      <p class="np-lead" data-np-lead></p>
      <p class="np-ends" data-countdown="${POLE_CLOSES}" data-done="Closed">Closes in <em data-left>…</em></p>`}
    </div>
  </section>`;
}

const under = (score: number) => {
  const d = -score - NORTH_POLE_PAR;
  return d === 0 ? 'even' : d > 0 ? `+${d}` : `−${-d}`;
};

export async function bindPole(day: string) {
  const card = document.getElementById('np-card');
  if (!card) return;
  if (poleSoon(day)) {
    // at midnight the countdown becomes the open card, for anyone sitting on home
    window.setTimeout(() => {
      if (!card.isConnected) return;
      const now = todayInGameTz();
      card.outerHTML = poleCard(now);
      void bindPole(now);
    }, Math.max(0, POLE_OPENS - Date.now()) + 1000);
    return;
  }
  const [b, st] = await Promise.all([
    api.barBoard(requireSession(), 'northpole').catch(() => null),
    poleOpen(day) ? api.poleState(requireSession()).catch(() => null) : null,
  ]);
  const el = document.getElementById('np-card');
  const play = el?.querySelector<HTMLAnchorElement>('[data-np-play]');
  if (el && st && play) {
    el.querySelector('[data-np-pips]')!.innerHTML = pips(st.done);
    if (st.done >= POLE_ROUNDS && !st.now) play.outerHTML = '<p class="np-spent">All three rounds played</p>';
    else play.textContent = st.now ? `Finish round ${st.done + 1} of ${POLE_ROUNDS}` : `Play round ${st.done + 1} of ${POLE_ROUNDS}`;
  }
  if (!b || !el) return;
  const top = b.board[0];
  if (!poleOpen(day)) {
    if (!top) return;
    el.querySelector('[data-np-body]')!.innerHTML = `<p class="np-eyebrow">The North Pole</p><h2>${esc(top.name)} wins Christmas</h2>
      <ol class="np-podium">${b.board.slice(0, 3).map((r, i) => `<li>${face(r, 30)}<b>${esc(r.name)}</b><em>${under(r.score)} · ${money(POLE_PRIZES[i])}</em></li>`).join('')}</ol>`;
    el.hidden = false;
    return;
  }
  const me = b.board.findIndex((r) => r.mine);
  const lead = el.querySelector('[data-np-lead]');
  if (lead) lead.innerHTML = !top ? 'Nobody yet. First tracks are yours.' : `Leader: <b>${top.mine ? 'you' : esc(top.name)}</b>, ${under(top.score)}${me > 0 ? ` · You: ${under(b.board[me].score)}, ${ordinal(me + 1)}` : ''}`;
}
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

// after a round: the score, the board with what each place pays, the hat, and another go
export async function poleSummary(snap: Snapshot, score: number, holes: number[], failed: string, nth: number | null, again: () => void, back: () => void) {
  // nth: which of the three rounds it was; null, practice
  const practice = nth === null;
  const left = practice ? POLE_ROUNDS : POLE_ROUNDS - nth;
  const me = snap.players.find((p) => p.id === snap.me)!;
  const b: BarBoard | null = await api.barBoard(requireSession(), 'northpole').catch(() => null);
  void payTrophies();
  const hat = itemById(HAT)!;
  const wearing = !!me.avatar.golfer && hat.worn(me.avatar.golfer);
  const sheet = document.createElement('div');
  sheet.className = 'practice-notes daily-summary np-summary';
  sheet.innerHTML = `
    <div class="notes-card">
      <div class="notes-body">
        <p class="eyebrow">${practice ? 'The North Pole · Practice' : `The North Pole · Round ${nth} of ${POLE_ROUNDS}`}</p>
        <h2>${esc(scoreLabel('northpole', score))}</h2>
        <p class="fine">${NORTH_POLE.map((h, i) => `${esc(h.name)} ${holes[i]}`).join(' · ')}</p>
        ${practice ? '<p class="fine">Just practice. Your three rounds are untouched.</p>' : ''}
        ${!practice && !failed ? `<p class="np-left">${left ? `${left} round${left > 1 ? 's' : ''} left` : 'That was your last round'}</p>` : ''}
        ${failed ? `<p class="error">That didn't save: ${esc(failed)}</p>` : ''}
        ${!failed && !practice && !wearing ? '<button class="btn np-hat" data-hat>🎅 Put on your Santa hat</button>' : ''}
        ${b?.board.length ? `<ol class="daily-board">${b.board
          .slice(0, 10)
          .map((r, i) => `<li class="${r.mine ? 'me' : ''}"><span>${i + 1}</span>${face(r, 24)}<b>${esc(r.name)}</b><small>${POLE_PRIZES[i] ? money(POLE_PRIZES[i]) : ''}</small><em>${under(r.score)}</em></li>`)
          .join('')}</ol>` : ''}
      </div>
      <div class="notes-foot daily-foot">${failed ? '<button class="btn" data-again>Send it again</button>' : practice ? '<button class="btn" data-again>Practice again</button>' : left ? `<button class="btn" data-again>Play round ${nth + 1} of ${POLE_ROUNDS}</button>` : ''}<button class="btn ghost" data-back>Home</button></div>
    </div>`;
  document.body.appendChild(sheet);
  const wear = sheet.querySelector<HTMLButtonElement>('[data-hat]');
  if (wear)
    wear.onclick = async () => {
      wear.disabled = true;
      const golfer: GolferSpec = { ...DEFAULT_SPEC, ...me.avatar.golfer };
      hat.wear(golfer);
      const avatar: Avatar = { ...me.avatar, golfer };
      try {
        await api.saveAvatar(requireSession(), avatar);
        me.avatar = avatar;
        wear.textContent = '🎅 On your head';
      } catch {
        wear.disabled = false;
        wear.textContent = 'Couldn’t put it on. Try again';
      }
    };
  const more = sheet.querySelector<HTMLButtonElement>('[data-again]');
  if (more) more.onclick = () => {
    sheet.remove();
    again();
  };
  sheet.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => {
    sheet.remove();
    back();
  };
  window.addEventListener('hashchange', () => sheet.remove(), { once: true });
}
