import './style.css';
import { inject, pageview } from '@vercel/analytics';
import { getSession, listSessions, switchClub } from './api';
import { endLoad, loadStep, startLoad } from './screens/loader';
import { setSound, soundOn } from './fx/sound';
import { admin } from './screens/admin';
import { golfer, leaveGolfer } from './screens/golfer';
import { home, newPeriod } from './screens/home';
import { invite } from './screens/invite';
import { join, landing } from './screens/join';
import { closeWelcome, welcome } from './intro/welcome';
import { card, leaveCard } from './screens/card';
import { leaveShop } from './screens/shop';
import { membersDuel, barRound, targetRound, watchReplay, closeRound, dailyRound, practice, practiceArea, round } from './screens/round';
import { liveGo, liveLobby, liveSetup } from './screens/liveround';
import { playoff } from './screens/playoff';
import { poleOff, poleWatch } from './screens/polePlayoff';
import { leaveParty, party } from './screens/party';
import { book } from './screens/book';
import { clubhouse, isAboutPart, isClubhouseTab } from './screens/clubhouse';
import { designDesk } from './screens/design';
import { facility } from './screens/practice';
import { classics, courseById, courseFor, nextCourse, practiceOpen } from './golf3d/courses';
import { todayInGameTz } from './day';
import { checkIn } from './screens/activity';
import { onSnapshot, passing, recent, refresh, startPolling } from './state';
import { store } from './storage';
import { esc, muteButton, navigate, render } from './ui';

// The height you can actually see: on a phone the browser's own bars can cover the bottom of 100vh, so the play
// screen (.g3) sizes itself to this instead. The canvases follow on the resize they hear. Never less than
// innerHeight: the visual viewport shrinks with the keyboard up (and in the Home Screen app can stay shrunk after it
// closes), which once left a practice round filling only the top two thirds of the phone (Nov 21).
function fitViewport() {
  const h = Math.max(window.innerHeight, window.visualViewport?.height ?? 0);
  document.documentElement.style.setProperty('--app-h', `${Math.round(h)}px`);
}
// refit, and tell the canvases if the height changed
function refit() {
  const before = document.documentElement.style.getPropertyValue('--app-h');
  fitViewport();
  if (document.documentElement.style.getPropertyValue('--app-h') !== before) window.dispatchEvent(new Event('resize'));
}
fitViewport();
window.addEventListener('resize', fitViewport);
window.addEventListener('pageshow', refit);
// the keyboard going away
document.addEventListener('focusout', () => window.setTimeout(refit, 350));
window.addEventListener('orientationchange', () => window.setTimeout(fitViewport, 300));
window.visualViewport?.addEventListener('resize', refit);

let route = '';
let routing = false; // the router draws the page itself; the refresh hook mustn't draw it a second time

// the routes that open a course (3D)
const COURSE = new Set(['round', 'practice', 'rehearse', 'preview', 'classic', 'daily', 'playoff', 'replay', 'northpole', 'party']);
// where a tap is headed, in members' words, for the loading card
function placeFor(page = '', arg = ''): string {
  if (page === 'round') return arg === 'practice' ? 'the practice round' : 'the first tee';
  if (page === 'practice' || page === 'rehearse' || page === 'preview' || page === 'classic') return 'the first tee';
  if (page === 'daily') return 'Closest to the Pin';
  if (page === 'playoff') return 'the playoff';
  if (page === 'replay') return 'the replay';
  if (page === 'northpole') return 'the North Pole';
  if (page === 'party') return 'Party Night';
  if (page === 'bar')
    return ({ ace: 'the Ace Pot', targets: 'the Target Range', drive: 'the long drive', midway: 'the Midway', members: 'the Members’ Course', book: 'Mo’s Book' } as Record<string, string>)[arg] ?? 'the bar';
  if (page === 'facility') return arg === 'range' ? 'the range' : arg === 'shortgame' ? 'the short game area' : 'the practice facility';
  if (page === 'clubhouse' || page === 'season') return 'the Clubhouse';
  if (page === 'locker' || page === 'card' || page === 'lockers') return 'your Locker';
  if (page === 'golfer' || page === 'member') return 'their card';
  if (page === 'design') return 'the Design Desk';
  if (page === 'admin') return 'the Committee Room';
  return 'the club';
}

// a screen that settles without a course (a summary sheet, a notice) ends the loading card itself
async function router() {
  await routeTo();
  if (!document.getElementById('g3')) endLoad();
}

async function routeTo() {
  closeRound();
  leaveParty();
  leaveCard();
  leaveShop();
  leaveGolfer();
  closeWelcome();
  const hash = location.hash.replace(/^#\/?/, '');
  const [page, arg, extra] = hash.split('/');
  route = page || 'home';

  if (page === 'invite') return invite(arg ?? '');
  if (page === 'join' && arg) return join(decodeURIComponent(arg), decodeURIComponent(extra ?? ''));
  if (!getSession()) return landing();

  try {
    // the loading card until the screen (and on a 3D one, its course) is up (screens/loader.ts)
    const play = COURSE.has(page) || (page === 'bar' && !!arg && arg !== 'book') || (page === 'facility' && !!arg);
    // a course sizes itself to the screen as it is now, not to an earlier screen's keyboard-up height
    if (play) refit();
    startLoad(placeFor(page, arg), play);
    routing = true;
    // a screen to look at draws from the last half minute's data at once; anything you play waits for fresh data
    const s = await (play ? refresh() : recent()).finally(() => (routing = false));
    loadStep('data');
    const me = s.players.find((p) => p.id === s.me);
    // the admin's own comings and goings stay out of the activity log and Vercel's numbers
    if (s.admin) store.set('ccc-admin', '1');
    else {
      store.remove('ccc-admin');
      checkIn('visit');
      if (page === 'locker' || page === 'lockers') checkIn('locker');
    }
    // new members get the tour first; it lives at #/ for them, so mark the route or the minute-by-minute
    // refresh would redraw the home page over the top of it
    if (page === 'welcome' || (me && !me.avatar.onboarded && page !== 'card')) {
      route = 'welcome';
      // #/welcome/preview: the Committee watching the tour from Admin; nothing is saved
      return welcome(s, page === 'welcome' && arg === 'preview');
    }
    // the first open of a new period lands on the home page, where the new course and last period's champion are
    if (page && page !== 'round' && newPeriod(s)) {
      location.replace('#/');
      return;
    }
    // #/round is today's card (or any round, before daily cards); #/round/practice a practice round of the week's course
    if (page === 'round') return arg === 'practice' ? round(s, { course: courseFor(s.month), practice: true }) : round(s);
    // live rounds with friends (Dec 1)
    if (page === 'live') return !arg ? liveSetup(s) : extra === 'go' ? liveGo(s, Number(arg)) : liveLobby(s, Number(arg));
    // Party Night (Dec 30): the lobby and the show; #/party/rehearse, the Committee's run-through
    if (page === 'party') return party(s, arg === 'rehearse');
    if (page === 'daily') return dailyRound(s);
    if (page === 'playoff') return playoff(s);
    // blackjack, Pop-a-Shot, 8-ball and Ultimate Texas Hold'em are off for now (Nov 17): their screens stay in
    // src/screens, unrouted, and an old link lands on the bar
    // the Ace Pot is played on the Daily Shot now (Nov 20)
    if (page === 'bar' && arg === 'ace') return void location.replace('#/daily');
    if (page === 'bar' && arg === 'book') return book(s);
    if (page === 'bar' && arg === 'targets') return targetRound(s);
    if (page === 'replay') return watchReplay(s, Number(arg));
    if (page === 'northpole' && arg === 'playoff') return poleOff(s);
    if (page === 'northpole' && arg === 'watch') return poleWatch(s);
    if (page === 'northpole') return barRound(s, 'northpole', arg === 'practice');
    // the Members' Course is a duel with the designer (Nov 20)
    if (page === 'bar' && arg === 'members') return membersDuel(s);
    if (page === 'bar') return arg === 'drive' || arg === 'midway' ? barRound(s, arg) : clubhouse(s, 'bar');
    if (page === 'design') return designDesk(s, Number(arg) || undefined);
    // the old Clubs tab became the Season
    if (page === 'clubhouse') return isAboutPart(arg) ? clubhouse(s, 'about', arg) : clubhouse(s, arg === 'clubs' ? 'season' : isClubhouseTab(arg) ? arg : 'members', extra);
    // the admin's look at every hole of a course still to come
    // the Committee rehearses Sunday's card on next week's course: the member's card flow, nothing posted
    if (page === 'rehearse') {
      const c = nextCourse(s.month) ?? courseFor(s.month);
      if (s.admin) return round(s, { course: c, dry: true });
      location.hash = '#/';
      return;
    }
    if (page === 'preview') {
      const c = courseById(arg ?? '');
      // any course, this week's included: the Committee rehearses before members play
      if (s.admin && c) return round(s, { course: c });
      location.hash = '#/';
      return;
    }
    // the Season: FedEx Cup style points from every week's Open, a Clubhouse tab (the old page's link still lands there)
    if (page === 'season') return clubhouse(s, 'season');
    // any golfer's card, from any club, off the Season standings
    if (page === 'golfer' && arg) return arg === s.me && extra !== 'view' ? card(s) : golfer(s, arg);
    // a classic course, any member, any time: free play for the course record
    if (page === 'classic') {
      const c = classics(s.month).find((x) => x.id === arg);
      if (c) return round(s, { course: c, classic: true });
      location.hash = '#/';
      return;
    }
    // the practice facility, open to every member
    if (page === 'facility') {
      if (arg === 'range' || arg === 'shortgame') return practiceArea(s, arg);
      return facility();
    }
    // any member's practice on the first holes of the next course, before it counts
    if (page === 'practice') {
      const c = nextCourse(s.month);
      // from Thursday, or the course's own early practice (the Committee any time)
      if (c && c.id === arg && (s.admin || practiceOpen(c, todayInGameTz()))) return practice(s, c);
      location.hash = '#/';
      return;
    }
    // the Locker (the old Member Card and Locker Room links still land there)
    if (page === 'locker' || page === 'card' || page === 'lockers' || (page === 'member' && arg === s.me)) return card(s);
    // the old member card links land on the golfer card, the one card for anyone
    if (page === 'member' && arg) return golfer(s, arg);
    if (page === 'admin') {
      if (s.admin) return admin(s, arg, extra);
      location.hash = '#/';
      return;
    }
    return home(s);
  } catch (err) {
    endLoad();
    // slow or offline: say so plainly, with a button to try again (the invite link is no help here)
    if (passing(err)) {
      render('<main class="narrow"><h1>The club is slow to answer</h1><p class="muted">Nothing is lost. Give it a moment and try again.</p><button class="btn" data-again>Try again</button></main>');
      document.querySelector<HTMLButtonElement>('[data-again]')!.onclick = () => void router();
      return;
    }
    render(`<main class="narrow"><h1>Something went wrong</h1><p class="error">${esc((err as Error).message)}</p>
      <p class="muted">If your session expired, open your group's invite link again.</p></main>`);
  }
}

// Live-update the home page as polls come in; never interrupt a shot.
onSnapshot((s) => {
  if (route === 'home' && !routing) home(s);
});


// "Go to Kellogg": today's card is at another of the member's clubs, so take them there
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-go-club]');
  if (!a || !listSessions().some((x) => x.groupId === a.dataset.goClub)) return;
  e.preventDefault();
  switchClub(a.dataset.goClub!);
  navigate('#/');
});

// The admin's club switcher, in the header: a whole other club, so start again from its home page.
document.addEventListener('change', (e) => {
  const sel = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-club-switch]');
  if (!sel) return;
  switchClub(sel.value);
  // in the Committee Room, stay there: its club tools follow the club you switch to
  navigate(route === 'admin' ? '#/admin' : '#/');
});

// Sound toggle lives in the header on every screen.
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('[data-mute]');
  if (!btn) return;
  setSound(!soundOn());
  document.querySelectorAll('[data-mute]').forEach((b) => (b.outerHTML = muteButton()));
});

// Vercel Analytics: a page view for each screen. Invite and join links carry codes, so only the screen's name goes.
const screen = () => {
  const [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  return `/${page || ''}${page === 'facility' && arg ? `/${arg}` : ''}`;
};
inject({ disableAutoTrack: true, beforeSend: (e) => (store.get('ccc-admin') ? null : { ...e, url: location.origin + screen() }) });
const view = () => pageview({ route: screen(), path: screen() });
view();
window.addEventListener('hashchange', view);
window.addEventListener('hashchange', router);
startPolling();
router();
