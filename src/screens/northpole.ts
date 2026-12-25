// Christmas at the North Pole (Dec 24, 2026; src/golf3d/northpole.ts): the card at the very top of home while it's
// on, the result for two days after, and the card after a round, with the Santa hat to put on.
import { api } from '../api';
import type { Avatar, PolePlayoff, PoleRow, Snapshot } from '../api/types';
import { scoreLabel } from '../bar';
import { face } from '../faces';
import { NORTH_POLE, NORTH_POLE_PAR, POLE_CARDS_IN, POLE_CLOSES, POLE_OFF_AT, POLE_OPENS, POLE_PRIZES, POLE_ROUNDS, POLE_SETTLES, poleOpen, poleShown, poleSoon } from '../golf3d/northpole';
import { DEFAULT_SPEC, type GolferSpec } from '../golf3d/golfer';
import { money } from '../purse';
import { itemById } from '../shop';
import { requireSession } from '../state';
import { todayInGameTz } from '../day';
import { esc } from '../ui';
import { poleLive } from './polePlayoff';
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
  const over = Date.now() >= POLE_SETTLES;
  const done = !soon && !poleOpen();
  if (!soon && over) return `<section class="np-card np-over" id="np-card" hidden>${scenery()}<div class="np-body" data-np-body></div></section>`;
  return `<section class="np-card" id="np-card">
    ${scenery()}
    <div class="np-body">
      <p class="np-eyebrow">Christmas special</p>
      <h2>The North Pole</h2>
      <p class="np-line">${done ? Date.now() < POLE_CARDS_IN ? 'Last cards coming in. <b>Playoff at 10:10 PM ET if it’s tied.</b>' : 'All the cards are in. <b>Live playoff at 10:10 PM ET.</b>' : 'Three holes. <b>Three rounds only.</b> Best one counts.'}</p>
      <p class="np-purse"><b>${money(PURSE)}</b> purse · Santa hat for all</p>
      ${soon ? `<p class="np-opens" data-countdown="${POLE_OPENS}" data-done="Open now">Opens in <em data-left>…</em></p>${admin ? '<a class="btn big np-play" href="#/northpole">Practice</a>' : ''}` : `${done ? `<p class="np-opens" data-countdown="${POLE_OFF_AT}" data-done="On now">Playoff in <em data-left>…</em></p>` : `<p class="np-cut"><b>Ends tonight at 10 PM ET</b><span data-countdown="${POLE_CLOSES}" data-done="Closed">Closes in <em data-left>…</em></span></p>
      <div class="np-pips" data-np-pips aria-hidden="true">${pips(0)}</div>
      <a class="btn big np-play" data-np-play href="#/northpole">Play</a>`}
      <a class="np-practice" href="#/northpole/practice">Practice, doesn't count</a>
      <div class="np-board" data-np-board></div>`}
    </div>
  </section>`;
}

const under = (score: number) => {
  const d = -score - NORTH_POLE_PAR;
  return d === 0 ? 'even' : d > 0 ? `+${d}` : `−${-d}`;
};

// where everyone stands: place, face, name, rounds in, what the place pays and the score. A tie shares a place, and one
// for a prize goes to a live playoff (Robbie, Dec 24)
function boardRows(b: PoleRow[]) {
  const done = b.filter((r) => r.score !== null);
  const rows = b.map((r) => {
    const level = done.filter((x) => x.score === r.score);
    const at = done.findIndex((x) => x.score === r.score);
    const pays = r.score === null ? 0 : (POLE_PRIZES[at] ?? 0);
    const tied = r.score !== null && level.length > 1;
    const rounds = `${r.rounds} round${r.rounds === 1 ? '' : 's'}${r.out ? ' · out now' : ''}`;
    return `<li class="${r.mine ? 'me' : ''}"><span>${r.score === null ? '' : `${tied ? 'T' : ''}${at + 1}`}</span>${face(r, 34)}<b>${esc(r.name)}<small>${r.rounds ? rounds : 'On the first round'}</small></b><i>${pays ? `${tied ? 'for ' : ''}${money(pays)}` : ''}</i><em>${r.score === null ? '' : under(r.score)}</em></li>`;
  });
  const playoff = done.some((r) => done.filter((x) => x.score === r.score).length > 1 && done.findIndex((x) => x.score === r.score) < POLE_PRIZES.length);
  return `<ol>${rows.join('')}</ol>${playoff ? '<p class="np-tie">Ties for a prize go to a live playoff tonight, 10:10 PM ET.</p>' : ''}`;
}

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
  // the card changes by itself when the rounds close, and when it's settled
  const next = [POLE_CLOSES, POLE_CARDS_IN, POLE_OFF_AT, POLE_SETTLES].find((t) => t > Date.now());
  if (next && !card.dataset.timed) {
    card.dataset.timed = '1';
    window.setTimeout(() => {
      if (!card.isConnected) return;
      const now = todayInGameTz();
      card.outerHTML = poleCard(now);
      void bindPole(now);
    }, next - Date.now() + 1000);
  }
  const [b, st] = await Promise.all([
    api.poleBoard(requireSession()).catch(() => null),
    poleOpen() ? api.poleState(requireSession()).catch(() => null) : null,
  ]);
  const el = document.getElementById('np-card');
  const play = el?.querySelector<HTMLAnchorElement>('[data-np-play]');
  if (el && st && play) {
    el.querySelector('[data-np-pips]')!.innerHTML = pips(st.done);
    if (st.done >= POLE_ROUNDS && !st.now) play.outerHTML = '<p class="np-spent">All three rounds played</p>';
    else play.textContent = st.now ? `Finish round ${st.done + 1} of ${POLE_ROUNDS}` : `Play round ${st.done + 1} of ${POLE_ROUNDS}`;
  }
  if (!b || !el) return;
  const top = b.find((r) => r.score !== null);
  // from 10:10 the cards are in: no tie, the podium; a tie, the board and a countdown until POLE_OFF_AT, then the live playoff,
  // redrawn as it goes, and the podium as soon as it's settled
  let off: PolePlayoff | null = null;
  if (Date.now() >= POLE_CARDS_IN) {
    const got = await api.polePlayoff(requireSession()).catch(() => undefined);
    if (!el.isConnected) return;
    if (got === undefined && Date.now() < POLE_SETTLES) return void window.setTimeout(() => el.isConnected && void bindPole(day), 4000);
    off = got ?? null;
  }
  const waiting = !!off && !off.settled && Date.now() < POLE_OFF_AT;
  if (off && !off.settled && !waiting) {
    const html = poleLive(off);
    const body = el.querySelector<HTMLElement>('.np-body')!;
    if (body.dataset.was !== html) {
      body.innerHTML = html;
      body.dataset.was = html;
    }
    window.setTimeout(() => el.isConnected && void bindPole(day), document.hidden ? 15000 : 4000);
    return;
  }
  if (Date.now() >= POLE_CARDS_IN && !waiting) {
    if (!top) return;
    el.querySelector('.np-body')!.innerHTML = `<p class="np-eyebrow">${off?.players.some((p) => p.playerId === top.playerId) ? 'Won in a playoff' : 'The North Pole'}</p><h2>${esc(top.name)} wins Christmas</h2>
      <ol class="np-podium">${b.filter((r) => r.score !== null).slice(0, 3).map((r, i) => `<li>${face(r, 30)}<b>${esc(r.name)}</b><em>${under(r.score!)} · ${money(POLE_PRIZES[i])}</em></li>`).join('')}</ol>`;
    el.hidden = false;
    return;
  }
  const board = el.querySelector('[data-np-board]');
  if (board) board.innerHTML = b.length ? boardRows(b) : '<p class="np-lead">Nobody yet. First tracks are yours.</p>';
}

// after a round: the score, the board with what each place pays, the hat, and another go
export async function poleSummary(snap: Snapshot, score: number, holes: number[], failed: string, nth: number | null, again: () => void, back: () => void) {
  // nth: which of the three rounds it was; null, practice
  const practice = nth === null;
  const left = practice ? POLE_ROUNDS : POLE_ROUNDS - nth;
  const me = snap.players.find((p) => p.id === snap.me)!;
  const b = await api.poleBoard(requireSession()).catch(() => null);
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
        ${b?.length ? `<div class="np-board np-sheet">${boardRows(b)}</div>` : ''}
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
