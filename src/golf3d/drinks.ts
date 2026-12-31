// What the cart and Reginald's tray pour, by course. The effects are the same everywhere (see DRINKS in clubs.ts: slow
// hands, the long ball, dialled in, a clean lie, cutting the wind, and the late cart's one big swing); each
// course names them after where it is, so the Windy City pours Malört, the Highlands a dram and the Atlantic Links a pint of stout.
import { drinksOn, type Drink } from './clubs';
import type { Hole } from './types';

type Pour = { name: string; colour: string; note?: string };
type Menu = Record<Drink, Pour>;

const CLUBHOUSE: Menu = {
  palmer: { name: 'Arnold Palmer', colour: '#c98a3a' },
  lager: { name: 'Clubhouse Lager', colour: '#e8c86a' },
  espresso: { name: 'Espresso', colour: '#3b2418' },
  transfusion: { name: 'Transfusion', colour: '#8e2f4a' },
  water: { name: 'Sparkling Water', colour: '#bfe3ec' },
  fireball: { name: 'Fireball', colour: '#c4361b' },
};

const MENUS: Record<string, Menu> = {
  highlands: {
    palmer: { name: 'Tea and shortbread', colour: '#b9773a', note: 'Calming' },
    lager: { name: 'A pint of heavy', colour: '#7a3f1c' },
    espresso: { name: 'Builder’s tea, strong', colour: '#5a3a22' },
    transfusion: { name: 'Hot toddy', colour: '#c98a3a' },
    water: { name: 'Burn water', colour: '#cfe6ea', note: 'Straight off the hill' },
    fireball: { name: 'A wee dram', colour: '#b5651d', note: 'Peaty' },
  },
  volcanic: {
    palmer: { name: 'Coconut water', colour: '#f2efe4' },
    lager: { name: 'Island lager', colour: '#e8c86a' },
    espresso: { name: 'Kona coffee', colour: '#3b2418' },
    transfusion: { name: 'Mai tai', colour: '#d9772b' },
    water: { name: 'Spring water', colour: '#bfe3ec' },
    fireball: { name: 'Lava shot', colour: '#c4361b', note: 'Cinnamon' },
  },
  autumn: {
    palmer: { name: 'Hot cider', colour: '#b5651d' },
    lager: { name: 'Lake Erie lager', colour: '#e1b84f' },
    espresso: { name: 'Diner coffee', colour: '#3b2418', note: 'Bottomless' },
    transfusion: { name: 'Pumpkin spice latte', colour: '#d08a45' },
    water: { name: 'Well water', colour: '#cfe6ea' },
    fireball: { name: 'Apple pie moonshine', colour: '#e9d29a' },
  },
  coastal: {
    palmer: { name: 'Meyer lemonade', colour: '#f2e27a' },
    lager: { name: 'West Coast IPA', colour: '#d9a441' },
    espresso: { name: 'Cortado', colour: '#6b4429' },
    transfusion: { name: 'Glass of cab', colour: '#5e1a2c' },
    water: { name: 'Sparkling water', colour: '#bfe3ec' },
    fireball: { name: 'Mezcal shot', colour: '#e8e2c8', note: 'Smoky' },
  },
  linksland: {
    palmer: { name: 'Tea and brown bread', colour: '#b9773a', note: 'Settling' },
    lager: { name: 'A pint of stout', colour: '#1c1412' },
    espresso: { name: 'Irish coffee', colour: '#4a2e1c', note: 'Cream on top' },
    transfusion: { name: 'Hot whiskey', colour: '#c98a3a', note: 'Cloves and lemon' },
    water: { name: 'Red lemonade', colour: '#c8452e' },
    fireball: { name: 'A drop of poitín', colour: '#eef0ea', note: 'Go easy' },
  },
  alpine: {
    palmer: { name: 'Hot cocoa, with a splash', colour: '#6b3f24', note: 'Peppermint schnapps' },
    lager: { name: 'Coors Banquet', colour: '#e1b84f', note: 'Straight from Golden' },
    espresso: { name: 'Mountain espresso', colour: '#3b2418' },
    transfusion: { name: 'Hot buttered rum', colour: '#c98a3a' },
    water: { name: 'Snowmelt', colour: '#e6f2fa', note: 'Off the peak' },
    fireball: { name: 'The après shot', colour: '#c4361b', note: 'Fireball, obviously' },
  },
  canyon: {
    palmer: { name: 'Prickly pear lemonade', colour: '#d6457a', note: 'Calming' },
    lager: { name: 'Red rock pale ale', colour: '#d9a441' },
    espresso: { name: 'Cowboy coffee', colour: '#3b2418', note: 'Grounds and all' },
    transfusion: { name: 'Prickly pear margarita', colour: '#e0567e', note: 'Salt rim' },
    water: { name: 'Canteen water', colour: '#cfe6ea', note: 'From the spring' },
    fireball: { name: 'Rattlesnake whiskey', colour: '#b5651d', note: 'It bites' },
  },
  florida: {
    palmer: { name: 'Sweet tea', colour: '#9a5a22', note: 'Calming' },
    lager: { name: 'Gulf coast lager, ice cold', colour: '#efd27a' },
    espresso: { name: 'Cuban coffee', colour: '#3b2418', note: 'A cafecito' },
    transfusion: { name: 'Bushwacker', colour: '#a8774e', note: 'The Panhandle classic' },
    water: { name: 'Coconut water', colour: '#f2efe4', note: 'Straight from the shell' },
    fireball: { name: 'Coquito shot', colour: '#efe2c8', note: 'It is Christmas' },
  },
  lakes: {
    palmer: { name: 'Feijoa lemonade', colour: '#c9d97a', note: 'Calming' },
    lager: { name: 'Southern pale ale', colour: '#e3b54a', note: 'Brewed by the lake' },
    espresso: { name: 'Flat white', colour: '#b98a5e', note: 'Invented here, they say' },
    transfusion: { name: 'Central Otago pinot noir', colour: '#7a1f35', note: 'From the cellar door' },
    water: { name: 'Glacier water', colour: '#d6f2f2', note: 'Off the Remarkables' },
    fireball: { name: 'Mānuka honey whisky', colour: '#d08a2a', note: 'Sweet and smoky' },
  },
  cape: {
    palmer: { name: 'Rooibos iced tea', colour: '#b8562a', note: 'Calming' },
    lager: { name: 'Cape lager, ice cold', colour: '#e8c25a', note: 'Off the boat' },
    espresso: { name: 'Moerkoffie', colour: '#3b2418', note: 'Strong, from the pot' },
    transfusion: { name: 'Rock shandy', colour: '#e8a07a', note: 'Lemonade, soda, bitters' },
    water: { name: 'Table Mountain spring water', colour: '#d6eef2', note: 'From the tap at the foot' },
    fireball: { name: 'Springbokkie shot', colour: '#3f8a3a', note: 'Mint and cream' },
  },
  safari: {
    palmer: { name: 'Mango and granadilla cooler', colour: '#f0a030', note: 'Calming' },
    lager: { name: 'Bushveld lager, ice cold', colour: '#e8c25a', note: 'From the cooler box' },
    espresso: { name: 'Campfire coffee', colour: '#3b2418', note: 'With a rusk to dunk' },
    transfusion: { name: 'Sundowner gin and tonic', colour: '#e6f0d8', note: 'Keeps the mosquitoes off' },
    water: { name: 'Canteen water', colour: '#d6eef2', note: 'Not from the waterhole' },
    fireball: { name: 'Marula cream', colour: '#c9a27a', note: 'The elephants like it too' },
  },
  izu: {
    palmer: { name: 'Hot green tea', colour: '#9cb84a', note: 'Calming' },
    lager: { name: 'Shizuoka lager, ice cold', colour: '#e6c25c' },
    espresso: { name: 'Canned coffee, hot', colour: '#4a2e1c', note: 'From the machine by the bus stop' },
    transfusion: { name: 'Yuzu highball', colour: '#f0dc7a', note: 'Whisky, soda, yuzu' },
    water: { name: 'Mountain spring water', colour: '#d8eef0', note: 'Off Mount Amagi' },
    fireball: { name: 'Warm sake', colour: '#f2ead2', note: 'It goes down too easily' },
  },
  chicago: {
    palmer: { name: 'Italian beef, dipped', colour: '#8a5a33', note: 'Heavy' },
    lager: { name: 'Old Style tallboy', colour: '#e1b84f' },
    espresso: { name: 'Cold brew', colour: '#2e1c12' },
    transfusion: { name: 'The glizzy', colour: '#d23b2a', note: 'A Chicago dog. No ketchup' },
    water: { name: 'Lake Michigan tap', colour: '#9fd0e6' },
    fireball: { name: 'Malört shot', colour: '#e6d77a', note: 'Tastes like regret' },
  },
};

// the Highlands holes predate themes, so they're named here
const HIGHLANDS = new Set(['summit', 'island', 'ridge']);
const menuOf = (h: Hole | null | undefined): Menu => {
  const t = (h?.theme ?? '').split('@')[0];
  return MENUS[t] ?? (h && HIGHLANDS.has(h.id) ? MENUS.highlands : CLUBHOUSE);
};

// a drink as this hole's course pours it: its name, what it does, and its colour on the tray. house: the clubhouse's
// own names whatever the course (the long drive: a Fireball every week, Nov 17)
export function pour(kind: Drink, h: Hole | null | undefined, house = false) {
  const p = (house ? CLUBHOUSE : menuOf(h))[kind];
  return { name: p.name, colour: p.colour, blurb: p.note ? `${p.note} · ${drinksOn(h?.id ?? '')[kind].blurb}` : drinksOn(h?.id ?? '')[kind].blurb };
}
