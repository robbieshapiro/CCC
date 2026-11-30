// The bag. Bigger clubs go farther but have a smaller sweet spot on the swing meter.
// The driver's needle also speeds up with power: a full rip is a lottery ticket.
// longiron, shortiron (Nov 24): the Powder Bowl splits the iron in two (a hole's own `bag`); every other course keeps one
export type ClubId = 'driver' | 'wood' | 'iron' | 'longiron' | 'shortiron' | 'wedge' | 'chip' | 'putter';

export type Club = {
  id: ClubId;
  name: string;
  carry: [number, number]; // ft carried at 0% and 100% power (putter: roll speed in ft/s)
  loft: number; // degrees
  keep: number; // share of speed kept when it lands
  sweet: number; // half-width of the meter's gold zone, as a share of the bar
  curve: number; // ft/s² of sideways pull for a full mishit
  push: number; // radians the start line moves for a full mishit
  check: number; // ft/s a full backspin strike takes off the ball when it lands (enough and it spins back)
  release: number; // extra share of speed a full topspin strike keeps when it lands
  bend: number; // ft/s² of sideways pull for a full draw or fade
};

export const CLUBS: Record<ClubId, Club> = {
  driver: { id: 'driver', name: 'Driver', carry: [110, 340], loft: 15, keep: 0.22, sweet: 0.05, curve: 26, push: 0.06, check: 5, release: 0.05, bend: 28 },
  // the fairway wood fills the gap between a full iron and the driver: about 110 to 220 yd, a touch more forgiving
  // than the driver
  wood: { id: 'wood', name: 'Wood', carry: [150, 300], loft: 20, keep: 0.2, sweet: 0.065, curve: 23, push: 0.05, check: 8, release: 0.06, bend: 22 },
  iron: { id: 'iron', name: 'Iron', carry: [50, 180], loft: 30, keep: 0.18, sweet: 0.08, curve: 20, push: 0.04, check: 12, release: 0.08, bend: 18 },
  // the split irons (Nov 24, the Powder Bowl): a long iron up to about 165 yd, a touch less forgiving, and a short iron
  // to about 125 yd for approaches, more forgiving and with more spin
  longiron: { id: 'longiron', name: 'Long iron', carry: [70, 225], loft: 24, keep: 0.19, sweet: 0.07, curve: 21, push: 0.045, check: 10, release: 0.07, bend: 19 },
  shortiron: { id: 'shortiron', name: 'Short iron', carry: [45, 170], loft: 34, keep: 0.16, sweet: 0.09, curve: 18, push: 0.035, check: 13, release: 0.09, bend: 16 },
  wedge: { id: 'wedge', name: 'Wedge', carry: [8, 90], loft: 52, keep: 0.08, sweet: 0.13, curve: 8, push: 0.02, check: 15, release: 0.14, bend: 9 },
  // the chipper: a low runner that lands soft and rolls out, with a quick needle and a forgiving gold zone
  chip: { id: 'chip', name: 'Chip', carry: [3, 32], loft: 30, keep: 0.24, sweet: 0.15, curve: 6, push: 0.02, check: 4, release: 0.18, bend: 6 },
  putter: { id: 'putter', name: 'Putter', carry: [1.5, 34], loft: 0, keep: 1, sweet: 1, curve: 0, push: 0.04, check: 0, release: 0, bend: 0 },
};

// The courses are scale models: 1 ft of course plays like 2.2 ft of the real thing. Distances on screen are scaled up
// by this, so a full driver reads about 250 yd. The physics and the holes stay in model feet.
export const SCALE = 2.2;

export const BAG: ClubId[] = ['driver', 'iron', 'wedge', 'chip', 'putter'];
// tour courses (the Caldera on) and the practice facility carry the wood too, so every distance has a club
export const TOUR_BAG: ClubId[] = ['driver', 'wood', 'iron', 'wedge', 'chip', 'putter'];
export const bagFor = (tour: boolean) => (tour ? TOUR_BAG : BAG);
// the Powder Bowl's bag (Nov 24): the iron split into a long and a short one
export const SPLIT_BAG: ClubId[] = ['driver', 'wood', 'longiron', 'shortiron', 'wedge', 'chip', 'putter'];
// The Powder Bowl's swing (Nov 24): the split irons, a meter a quarter slower, and the redrawn meter. From Nov 30 the
// club's other games swing this way too (the Daily Shot, the Ace Pot, the range, the bar's holes, the duel, the
// playoff: Robbie), through the engine's `swing`; the weekly courses keep their own.
export const CLUB_SWING: { bag: ClubId[]; meterPace: number; meterLook: 'clear' } = { bag: SPLIT_BAG, meterPace: 0.75, meterLook: 'clear' };
// a hole's own bag if it has one, else the course's
export const bagOf = (h: { tour?: boolean; bag?: ClubId[] }) => h.bag ?? bagFor(!!h.tour);
export const isIron = (c: ClubId) => c === 'iron' || c === 'longiron' || c === 'shortiron';
// the iron a bag plays out of sand or for a mid-length shot
export const ironIn = (bag: ClubId[]): ClubId => (bag.includes('shortiron') ? 'shortiron' : 'iron');

export const carryOf = (club: ClubId, power: number, boost = 1) => {
  const c = CLUBS[club].carry;
  return (c[0] + (c[1] - c[0]) * power) * boost;
};

// Drinks from the beverage cart and Reginald's tray. Since Nov 12 each has one clear job and a real cost, and lasts the
// rest of the hole (the fireball: one swing). `job` and `cost` are what the menu and the meter say.
//   sweet: the gold's width; needle: how fast it comes back; boost: distance; wind: how much the wind moves the ball;
//   clean: rough and sand play like fairway (no distance lost, nothing off the face)
export type Drink = 'palmer' | 'lager' | 'espresso' | 'transfusion' | 'water' | 'fireball';
export type DrinkFx = { name: string; job: string; cost: string; blurb: string; sweet: number; boost: number; needle: number; wind: number; clean?: boolean; swings?: number };
const drink = (name: string, job: string, cost: string, fx: Partial<DrinkFx> = {}): DrinkFx => ({
  name, job, cost, blurb: `${job}. ${cost} · ${fx.swings === 1 ? '1 swing' : 'this hole'}`, sweet: 1, boost: 1, needle: 1, wind: 1, ...fx,
});
export const DRINKS: Record<Drink, DrinkFx> = {
  // (about doubled on Nov 12, the day they came in: Robbie wanted them bolder)
  palmer: drink('Arnold Palmer', 'Slow hands: the needle moves at half speed', '12% shorter', { needle: 0.5, boost: 0.88 }),
  lager: drink('Clubhouse Lager', 'Long ball: 25% further', 'The wind moves it twice as much', { boost: 1.25, wind: 2 }),
  // (Nov 28, Robbie: no drink makes the needle quicker; the espresso and the fireball pay another way)
  espresso: drink('Espresso', 'Dialled in: the gold is twice as wide', '8% shorter', { sweet: 2, boost: 0.92 }),
  // the golfer's recovery drink (grape juice, ginger ale, a splash of vodka)
  transfusion: drink('Transfusion', 'Clean lie: rough and sand play like fairway', '8% shorter', { clean: true, boost: 0.92 }),
  water: drink('Sparkling Water', 'Cuts the wind: it moves the ball a quarter as much', '10% shorter', { wind: 0.25, boost: 0.9 }),
  // on the cart's late visit, and the long drive's: one swing only (unchanged, so the long drive board plays the same)
  fireball: drink('Fireball', 'One big one: 15% further', 'The gold is narrower', { boost: 1.15, sweet: 0.8, swings: 1 }),
};
// The drinks as they were until Nov 12: a nudge to the meter for two swings. The Western Reserve keeps them until its
// week closes (Nov 14), so the course in play doesn't change under the members mid-Open.
const old = (name: string, job: string, fx: Partial<DrinkFx>): DrinkFx => ({ name, job, cost: '', blurb: `${job} · ${fx.swings === 1 ? '1 swing' : '2 swings'}`, sweet: 1, boost: 1, needle: 1, wind: 1, swings: 2, ...fx });
const DRINKS_BEFORE: Record<Drink, DrinkFx> = {
  palmer: old('Arnold Palmer', 'Slower meter', { needle: 0.82 }),
  lager: old('Clubhouse Lager', '+10% distance', { boost: 1.1, needle: 1.12 }),
  espresso: old('Espresso', 'Quick needle, wide gold', { sweet: 1.35, needle: 1.2 }),
  transfusion: old('Transfusion', 'Steady hands, 5% shorter', { sweet: 1.2, boost: 0.95, needle: 0.9 }),
  water: { ...old('Sparkling Water', 'Does nothing', {}), blurb: 'Does nothing. Reginald approves.' },
  fireball: old('Fireball', '+15% distance', { boost: 1.15, needle: 1.2, swings: 1 }),
};
const RESERVE_HOLES = ['creekbend', 'theledges', 'maplelake', 'thequarry', 'thegorge'];
const RESERVE_CLOSES = Date.parse('2026-11-15T05:00:00Z'); // midnight ET, Saturday Nov 14
// which drinks a hole pours
export const drinksOn = (holeId: string, now = Date.now()): Record<Drink, DrinkFx> => (RESERVE_HOLES.includes(holeId) && now < RESERVE_CLOSES ? DRINKS_BEFORE : DRINKS);
