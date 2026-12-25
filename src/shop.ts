// The Pro Shop: flashy gear and swag bought with purse money (src/purse.ts) and club bonuses (src/bonus.ts). It's all
// looks, never performance, and it shows wherever your golfer does: on the course for other members, in the stands, on
// your member card. Career earnings never go down; what you spend comes out of your balance. Club Pro and Club Legend
// have racks of their own. Priced so a regular buys something in their first week and reaches Club Pro in a couple of
// months.
// The prices and racks are mirrored in supabase/schema.sql (shop_items), which checks every purchase.
import type { Player } from './api/types';
import type { GolferSpec } from './golf3d/golfer';

// ---------- rank, by career earnings ----------

export type Rack = 'member' | 'pro' | 'legend' | 'hof' | 'founders';
export const RANKS: { id: Rack; name: string; from: number }[] = [
  { id: 'member', name: 'Club Member', from: 0 },
  { id: 'pro', name: 'Club Pro', from: 5000 },
  { id: 'legend', name: 'Club Legend', from: 25000 },
  // past Legend (Nov 19): long chases for the club's biggest earners, money only (the title is already in)
  { id: 'hof', name: 'Hall of Fame', from: 75000 },
  { id: 'founders', name: "The Founders' Circle", from: 200000 },
];
// Club Legend and up need a weekly title as well as the earnings; without one, the best you are is Club Pro
const ORDER: Record<Rack, number> = { member: 0, pro: 1, legend: 2, hof: 3, founders: 4 };
export const rankOf = (earnings: number, titles = 0) => [...RANKS].reverse().find((r) => earnings >= r.from && (ORDER[r.id] < 2 || titles > 0))!;
export const nextRank = (earnings: number) => RANKS.find((r) => r.from > earnings) ?? null;
export const needsTitle = (rack: Rack) => ORDER[rack] >= 2;
export const canShop = (rack: Rack, earnings: number, titles = 0) => ORDER[rankOf(earnings, titles).id] >= ORDER[rack];

// career earnings: the purses (p.earnings, the board's money column) and the club bonuses
export const earningsOf = (p: Player) => (p.earnings ?? 0) + (p.bonus?.total ?? 0);
export const balanceOf = (p: Player) => Math.max(0, earningsOf(p) - (p.spent ?? 0));

// The badge: a shield in the rank's colours. Club Member is club green and cream, Club Pro gold with a star, Club Legend
// black and gold under a laurel.
export function badgeSvg(rack: Rack, size = 18) {
  const r = RANKS.find((x) => x.id === rack)!;
  const [fill, rim] =
    rack === 'founders' ? ['#f4ecd8', '#b8862a'] : rack === 'hof' ? ['#0f3d2a', '#e6c35c'] : rack === 'legend' ? ['#141414', '#e6c35c'] : rack === 'pro' ? ['#d6a940', '#7a5a14'] : ['#1f5c43', '#e6cf9f'];
  const mark =
    rack === 'member'
      ? `<path d="M11 16 L16 20 L21 16" fill="none" stroke="${rim}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M16 8.5 l1.9 3.9 4.3 .6 -3.1 3 .7 4.3 -3.8 -2 -3.8 2 .7 -4.3 -3.1 -3 4.3 -.6z" fill="${rim}"/>`;
  const laurel = ORDER[rack] >= 2 ? `<path d="M8.5 25 q-3.5 -6 0 -13 M23.5 25 q3.5 -6 0 -13" fill="none" stroke="${rim}" stroke-width="1.6"/>` : '';
  // the Founders' Circle wears a crown over the shield
  const crown = rack === 'founders' ? `<path d="M10.5 6 l2 -4 3.5 3 3.5 -3 2 4 z" fill="${rim}"/>` : '';
  return `<svg class="rank-badge rb-${rack}" width="${size}" height="${size}" viewBox="0 0 32 32" role="img" aria-label="${r.name}"><title>${r.name}</title><path d="M16 2.5 L27.5 6.5 V15.5 C27.5 23 22.5 27.5 16 30 C9.5 27.5 4.5 23 4.5 15.5 V6.5 Z" fill="${fill}" stroke="${rim}" stroke-width="1.6"/>${mark}${laurel}${crown}</svg>`;
}
export const badgeFor = (p: Player, size = 18) => (p.host ? '' : badgeSvg(rankOf(earningsOf(p), p.wins ?? 0).id, size));

// ---------- the catalogue ----------

export type Kind = 'top' | 'outer' | 'bottoms' | 'shoes' | 'gloves' | 'hat' | 'eyewear' | 'bling' | 'putter' | 'driver' | 'bag' | 'caddie' | 'ball' | 'tracer' | 'celebrate';
// the order the racks and the fitting room's tabs go in
export const KINDS: Kind[] = ['top', 'outer', 'bottoms', 'shoes', 'gloves', 'hat', 'eyewear', 'bling', 'putter', 'driver', 'bag', 'caddie', 'ball', 'tracer', 'celebrate'];
export type Item = {
  id: string;
  name: string;
  kind: Kind;
  price: number;
  rack: Rack;
  what: string;
  wear: (s: GolferSpec) => void;
  off: (s: GolferSpec) => void;
  worn: (s: GolferSpec) => boolean;
  focus?: 'full' | 'head' | 'chest' | 'hands' | 'club' | 'feet' | 'bag';
  collection?: 'tour' | 'wizard' | 'north'; // the shop floor's Tour Collection (modern tour gear), the Wizarding School and the Northern Reach; the rest is Clubhouse Classics
};
const top = (id: string, name: string, price: number, rack: Rack, what: string, t: GolferSpec['top']): Item => ({ id, name, kind: 'top', price, rack, what, wear: (s) => (s.top = t), off: (s) => (s.top = 'polo'), worn: (s) => s.top === t });
const hat = (id: string, name: string, price: number, rack: Rack, what: string, h: GolferSpec['hat']): Item => ({ id, name, kind: 'hat', price, rack, what, wear: (s) => (s.hat = h), off: (s) => (s.hat = 'cap'), worn: (s) => s.hat === h });
const bag = (id: string, name: string, price: number, rack: Rack, what: string, b: GolferSpec['bagStyle']): Item => ({ id, name, kind: 'bag', price, rack, what, wear: (s) => (s.bagStyle = b), off: (s) => (s.bagStyle = undefined), worn: (s) => s.bagStyle === b });

// the Club Legend's one piece: their own caddie
const caddieItem: Item = {
  id: 'caddie',
  name: 'Personal caddie',
  kind: 'caddie',
  price: 50000,
  rack: 'legend',
  what: 'Your own caddie, in a white bib with your name across it, standing by with your bag. On the course, beside your ghost and on your member card. Dress them in your locker.',
  wear: (s) => (s.caddie = true),
  off: (s) => (s.caddie = false),
  worn: (s) => !!s.caddie,
};

// One slot per kind of piece: wearing a piece puts its value in the slot, taking it off puts the default back
function slot<K extends keyof GolferSpec>(id: string, name: string, price: number, rack: Rack, kind: Kind, what: string, key: K, v: GolferSpec[K], dflt: GolferSpec[K], focus?: Item['focus']): Item {
  return { id, name, kind, price, rack, what, focus, wear: (s) => void (s[key] = v), off: (s) => void (s[key] = dflt), worn: (s) => s[key] === v };
}
const watch = (id: string, name: string, price: number, rack: Rack, what: string, style: NonNullable<GolferSpec['watchStyle']>): Item => ({
  id, name, kind: 'bling', price, rack, what, focus: 'hands',
  wear: (s) => void ((s.watch = true), (s.watchStyle = style)),
  off: (s) => void (s.watch = false),
  worn: (s) => !!s.watch && (s.watchStyle ?? 'gold') === style,
});
const chain = (id: string, name: string, price: number, rack: Rack, what: string, style: NonNullable<GolferSpec['chainStyle']>): Item => ({
  id, name, kind: 'bling', price, rack, what, focus: 'chest',
  wear: (s) => void ((s.chain = true), (s.chainStyle = style)),
  off: (s) => void (s.chain = false),
  worn: (s) => !!s.chain && (s.chainStyle ?? 'gold') === style,
});
// glasses share one face: putting on a pair takes the aviators off, and the other way round
const specs = (id: string, name: string, price: number, rack: Rack, what: string, style: GolferSpec['eyewear'] | 'aviators'): Item => ({
  id, name, kind: 'eyewear', price, rack, what, focus: 'head',
  wear: (s) => void (style === 'aviators' ? ((s.aviators = true), (s.eyewear = undefined)) : ((s.eyewear = style), (s.aviators = false))),
  off: (s) => void (style === 'aviators' ? (s.aviators = false) : (s.eyewear = undefined)),
  worn: (s) => (style === 'aviators' ? !!s.aviators : s.eyewear === style),
});
const glove = (id: string, name: string, price: number, rack: Rack, what: string, style: NonNullable<GolferSpec['gloveStyle']>): Item => ({
  id, name, kind: 'gloves', price, rack, what, focus: 'hands',
  wear: (s) => void ((s.gloveStyle = style), (s.glove = true)),
  off: (s) => void (s.gloveStyle = undefined),
  worn: (s) => s.gloveStyle === style,
});
const flag2 = (id: string, name: string, price: number, rack: Rack, what: string, key: 'bracelet' | 'earring', focus: Item['focus']): Item => ({
  id, name, kind: 'bling', price, rack, what, focus, wear: (s) => void (s[key] = true), off: (s) => void (s[key] = false), worn: (s) => !!s[key],
});

// The catalogue: about 130 pieces on a wide ladder. The shop floor runs $100 to $1,500, so everyone buys something in
// their first week; the Club Pro rack $1,500 to $8,000; the Club Legend rack $10,000 to $30,000. Prices and racks are
// mirrored in supabase/schema.sql (shop_items), which checks every purchase.
// The Tour Collection, on the shop floor: what the pros wear now, under the club's own label (no outside brands).
// $1,000 to $4,000, so a piece is a real purchase and a full outfit takes a few good weeks.
const tourItems: Item[] = [
  top('tourzip', 'Tour quarter-zip', 1800, 'member', 'Light performance knit in your shirt colour, a contrast band across the chest and a matching zip.', 'tourzip'),
  top('finalred', 'Final Round mock', 2500, 'member', 'A deep red mock neck for the last day. Everyone knows what it means.', 'finalred'),
  top('hoodie', 'Tour hoodie', 1600, 'member', 'A brushed fleece hoodie in your shirt colour, the hood down, made to swing in.', 'hoodie'),
  top('crewneck', 'Clubhouse crewneck', 1200, 'member', 'Heavyweight cotton with CCC across the chest in your accent colour.', 'crewneck'),
  slot('quiltvest', 'Quilted tour vest', 2200, 'member', 'outer', 'A quilted vest in your accent colour over whatever you’re wearing.', 'outer', 'quiltvest', undefined, 'chest'),
  slot('joggers', 'Tour joggers', 1300, 'member', 'bottoms', 'Tapered to a ribbed cuff, in your trouser colour.', 'bottoms', 'joggers', 'trousers', 'full'),
  slot('slimtour', 'Tailored tour trousers', 1500, 'member', 'bottoms', 'Slim, sharply creased, cropped over the shoe, with a white belt.', 'bottoms', 'slimtour', 'trousers', 'full'),
  slot('tourspike', 'Tour spikes', 2000, 'member', 'shoes', 'White leather on a black sole, a blue lacing dial on the heel.', 'shoeStyle', 'tourspike', undefined, 'feet'),
  slot('hightop', 'High-top golf sneakers', 1700, 'member', 'shoes', 'Black high-tops on a white sole. Street, but spiked.', 'shoeStyle', 'hightop', undefined, 'feet'),
  hat('ropecap', 'Rope cap', 1000, 'member', 'A structured cap in your hat colour with a cream rope across the front.', 'rope'),
  hat('flatbrim', 'Flat-brim snapback', 1100, 'member', 'A tall front, a dead-flat brim, in your hat colour.', 'flatbrim'),
  hat('tourbucket', 'Tour bucket', 1200, 'member', 'A soft low bucket with a short brim and a darker band.', 'tourbucket'),
  specs('halfrims', 'Tour half-rims', 1400, 'member', 'A white brow bar over rose lenses. Reads every break.', 'halfrim'),
  glove('tourglove', 'Tour glove', 1000, 'member', 'Bright white cabretta leather with a navy wrist tab.', 'tour'),
  slot('tourstaff', 'Tour staff bag', 3500, 'member', 'bag', 'A full staff bag in your bag colour, white bands and a name panel down the front.', 'bagStyle', 'tourstaff', undefined, 'bag'),
  slot('standbag', 'Stand bag', 1500, 'member', 'bag', 'A light carry bag with fold-out legs, in your bag colour.', 'bagStyle', 'stand', undefined, 'bag'),
  slot('bladeputter', 'Forged blade putter', 2200, 'member', 'putter', 'A satin-finished forged blade. Soft off the face.', 'putter', 'blade', 'classic', 'club'),
  slot('mattedriver', 'Matte black driver', 2800, 'member', 'driver', 'A matte black tour head. No shine, all business.', 'driver', 'matte', undefined, 'club'),
].map((i) => ({ ...i, collection: 'tour' as const }));

// The Wizarding School, on the shop floor for everyone (Nov 19): robes, house scarves in the four classic colour pairs,
// a pointed hat and round spectacles. Our own plain names: no outside school, houses or brands.
const wizardItems: Item[] = [
  slot('wizrobe', 'Wizarding school robe', 3500, 'member', 'outer', 'A long black robe over everything, a hood at the back, lined in your house colours.', 'outer', 'robe', undefined, 'full'),
  slot('scarfscarlet', 'Scarlet and gold house scarf', 1200, 'member', 'outer', 'Wound twice round the neck in scarlet and gold. Brave, they say.', 'scarf', 'scarlet', undefined, 'chest'),
  slot('scarfemerald', 'Emerald and silver house scarf', 1200, 'member', 'outer', 'Emerald and silver. Ambitious, and a little cunning on the greens.', 'scarf', 'emerald', undefined, 'chest'),
  slot('scarfblue', 'Blue and bronze house scarf', 1200, 'member', 'outer', 'Blue and bronze, for the golfer who reads every break.', 'scarf', 'blue', undefined, 'chest'),
  slot('scarfyellow', 'Yellow and black house scarf', 1200, 'member', 'outer', 'Yellow and black. Loyal, patient, never three-putts in anger.', 'scarf', 'yellow', undefined, 'chest'),
  hat('wizhat', 'Pointed wizard hat', 2000, 'member', 'A tall purple hat with a bent tip and gold stars. Mind the low branches.', 'wizard'),
  specs('wirespecs', 'Round wire spectacles', 900, 'member', 'Thin gold round frames. Very studious.', 'wire'),
  // broomsticks: sat on between shots, hovering a few feet up, and off to swing (looks only: the ball doesn't know)
  slot('ballwinged', 'Winged golden ball', 3500, 'member', 'ball', 'A small gold ball with fine silver wings that beat as it flies. Catch it if you can.', 'ball', 'winged', undefined),
  slot('broomschool', 'School broom', 2000, 'member', 'bag', 'Plain ash and birch twigs. Your golfer hovers on it between shots.', 'broom', 'school', undefined, 'full'),
  slot('broomracer', 'Racing broom', 5500, 'member', 'bag', 'Dark polished handle, twigs swept tight, a steel binding. Built for speed between shots.', 'broom', 'racer', undefined, 'full'),
  slot('broomchamp', 'Championship broom', 12000, 'member', 'bag', 'Bound in gold with gold-tipped twigs. The broom of champions.', 'broom', 'champion', undefined, 'full'),
].map((i) => ({ ...i, collection: 'wizard' as const }));

// The Northern Reach, on the shop floor for everyone (Dec 2, Robbie): the cold north and the gilded capital. Sword and
// axe putters, parkas and fur for the north, crimson and gold for the capital, and the Ice King kit, the most of it at
// $15,000. Our own plain names: no outside show, houses or characters.
const northItems: Item[] = [
  slot('swordputter', 'Longsword putter', 2400, 'member', 'putter', 'A steel longsword with a crossguard and pommel, the point turned flat to strike. Heavy in the hands.', 'putter', 'longsword', 'classic', 'club'),
  slot('axeputter', 'Bearded axe putter', 2200, 'member', 'putter', 'An ash haft and a bearded iron head. Splits greens and kindling.', 'putter', 'axe', 'classic', 'club'),
  slot('wolfparka', 'Wolf-pelt parka', 3000, 'member', 'outer', 'Grey and quilted, a fur ruff and a fur-trimmed hood. Made for the long night.', 'outer', 'wolfparka', undefined, 'chest'),
  slot('snowparka', 'Snowfield parka', 2600, 'member', 'outer', 'White as the drifts, a cream fur hood. Invisible on the fairway.', 'outer', 'snowparka', undefined, 'chest'),
  slot('furcloak', "Northman's fur cloak", 2800, 'member', 'outer', 'A black cloak to the knee under a heavy fur mantle. The wind has to go round you.', 'outer', 'furcloak', undefined, 'full'),
  top('jerkin', "Northman's leather jerkin", 1800, 'member', 'Worn brown leather, laced at the front, a belt with an iron buckle.', 'jerkin'),
  top('doublet', 'Capital crimson doublet', 2800, 'member', 'Quilted crimson with a gold collar and gold buttons. Court dress for the back nine.', 'doublet'),
  slot('crimsoncloak', 'Capital crimson cloak', 3200, 'member', 'outer', 'A crimson cloak pinned at both shoulders with gold. Everyone stands when you walk on the tee.', 'outer', 'crimsoncloak', undefined, 'full'),
  hat('circlet', 'Capital gold circlet', 4000, 'member', 'A thin gold band with five small points. Not a crown. Not yet.', 'circlet'),
  <Item>{
    id: 'iceking',
    name: 'The Ice King kit',
    kind: 'outer',
    price: 15000,
    rack: 'member',
    what: 'The whole look at once: frost armour with spiked ice pauldrons, a crown of icicles, a cloak of frost and a sword putter of clear blue ice. Winter came.',
    focus: 'full',
    wear: (s: GolferSpec) => void (s.iceking = true),
    off: (s: GolferSpec) => void (s.iceking = false),
    worn: (s: GolferSpec) => !!s.iceking,
  },
].map((i): Item => ({ ...i, collection: 'north' }));

export const ITEMS: Item[] = [
  ...tourItems,
  ...wizardItems,
  ...northItems,
  // tops
  top('stripepolo', 'Striped polo', 300, 'member', 'Fine stripes in your shirt colour and cream, collar out.', 'stripepolo'),
  top('hawaiian', 'Hawaiian shirt', 400, 'member', 'Pacific teal with coral hibiscus and palm fronds. Loud.', 'hawaiian'),
  top('mockneck', 'Mock neck', 450, 'member', 'A clean roll neck in your shirt colour. Very tour.', 'mockneck'),
  top('retro', 'Seventies polo', 650, 'member', 'A wide collar and a band across the chest, in your two colours.', 'retro'),
  top('argyle', 'Argyle sweater', 750, 'member', 'Diamonds in your shirt and accent colours, collar out.', 'argyle'),
  top('rugby', 'Rugby shirt', 900, 'member', 'Broad hoops in your shirt and accent colours, a white collar.', 'rugby'),
  top('tourpolo', 'Tour polo', 1500, 'pro', 'Crisp white, sponsor patches on the chest and sleeves.', 'tourpolo'),
  top('goldlame', 'Gold lamé polo', 12000, 'legend', 'Woven with gold thread. It shimmers when you walk.', 'goldlame'),
  // outerwear
  slot('windbreaker', 'Windbreaker', 500, 'member', 'outer', 'Petrol blue, half zip, an elastic hem. For the links.', 'outer', 'windbreaker', undefined, 'chest'),
  slot('gilet', 'Gilet', 700, 'member', 'outer', 'A black zipped gilet over whatever you’re wearing.', 'outer', 'gilet', undefined, 'chest'),
  slot('rainjacket', 'Rain jacket', 1100, 'member', 'outer', 'Storm yellow, the hood rolled at the collar. The Western Reserve’s favourite.', 'outer', 'rainjacket', undefined, 'chest'),
  slot('puffer', 'Puffer jacket', 3500, 'pro', 'outer', 'Quilted navy down, a stand-up collar. Winter rounds sorted.', 'outer', 'puffer', undefined, 'chest'),
  slot('velvet', 'Velvet smoking jacket', 6000, 'pro', 'outer', 'Burgundy velvet with black satin lapels. For the nineteenth hole.', 'outer', 'velvet', undefined, 'chest'),
  slot('overcoat', 'Camel overcoat', 14000, 'legend', 'outer', 'Long camel wool, down past the knee. Arrives before you do.', 'outer', 'overcoat', undefined, 'full'),
  // trousers
  slot('whites', 'Tour whites', 600, 'member', 'bottoms', 'Crisp white trousers. Brave on a wet day.', 'bottoms', 'whites', 'trousers', 'full'),
  slot('checks', 'Check trousers', 800, 'member', 'bottoms', 'A small black and cream check. Very old course.', 'bottoms', 'checks', 'trousers', 'full'),
  slot('leather', 'Leather trousers', 4000, 'pro', 'bottoms', 'Black leather. They creak on the backswing.', 'bottoms', 'leather', 'trousers', 'full'),
  slot('goldpants', 'Gold trousers', 10000, 'legend', 'bottoms', 'Metallic gold from the belt to the shoe.', 'bottoms', 'goldpants', 'trousers', 'full'),
  // shoes
  slot('sneaker', 'Tour sneakers', 300, 'member', 'shoes', 'Spikeless white sneakers with a green sole.', 'shoeStyle', 'sneaker', undefined, 'feet'),
  slot('spectator', 'Spectator brogues', 700, 'member', 'shoes', 'Black and white two-tones. A classic for a reason.', 'shoeStyle', 'spectator', undefined, 'feet'),
  slot('crocshoes', 'Croc leather shoes', 3000, 'pro', 'shoes', 'Dark croc leather, polished to a shine.', 'shoeStyle', 'croc', undefined, 'feet'),
  slot('goldshoes', 'Gold spikes', 11000, 'legend', 'shoes', 'Solid gold shoes on black soles. Mind the greens.', 'shoeStyle', 'gold', undefined, 'feet'),
  // gloves
  glove('blackglove', 'Black glove', 150, 'member', 'Black leather on the lead hand.', 'black'),
  glove('pairgloves', 'A pair of gloves', 350, 'member', 'White on both hands, like the old pros.', 'pair'),
  glove('goldglove', 'Gold glove', 2000, 'pro', 'Gold leather on the lead hand. Grip it and grin.', 'gold'),
  // headwear
  hat('beanie', 'Bobble beanie', 200, 'member', 'Knitted in your hat colour with a cream bobble.', 'beanie'),
  hat('printbucket', 'Loud bucket hat', 250, 'member', 'Hawaiian print, in your hat colour.', 'printbucket'),
  hat('tourcap', 'Tour cap', 500, 'member', 'A gold button on top and a gold crest on the front.', 'tourcap'),
  hat('straw', 'Straw hat', 600, 'member', 'A woven straw hat with a black band. Summer at the club.', 'straw'),
  hat('cowboy', 'Cowboy hat', 1200, 'pro', 'Tall crown, wide brim. Nobody asked.', 'cowboy'),
  hat('goldvisor', 'Gold visor', 2000, 'pro', 'A visor with a solid gold band and brim.', 'goldvisor'),
  hat('fedora', 'Fedora', 2500, 'pro', 'Charcoal felt, a burgundy band, the brim snapped down.', 'fedora'),
  hat('tophat', 'Top hat', 10000, 'legend', 'Black silk, tall, a gold band. Absolutely not regulation.', 'tophat'),
  // eyewear
  specs('sportshades', 'Sport wraparounds', 300, 'member', 'Mirrored orange lenses wrapping round the face.', 'sport'),
  specs('aviators', 'Aviators', 350, 'member', 'Gold-rimmed, mirrored. On at all times.', 'aviators'),
  specs('roundspecs', 'Tortoiseshell specs', 450, 'member', 'Round frames for reading greens and the newsletter.', 'round'),
  specs('shieldshades', 'Shield shades', 2200, 'pro', 'One big amber lens under a gold bar.', 'shield'),
  specs('diamondframes', 'Diamond frames', 18000, 'legend', 'Round gold frames set with diamonds.', 'diamond'),
  // watches and jewellery
  watch('sportwatch', 'Sport watch', 250, 'member', 'Black rubber strap, a green ring round the dial.', 'sport'),
  flag2('bracelet', 'Silver bracelet', 500, 'member', 'A silver bangle on the trail wrist.', 'bracelet', 'hands'),
  watch('watch', 'Gold watch', 900, 'member', 'On the lead wrist, where it catches the light on the backswing.', 'gold'),
  chain('chain', 'Gold chain', 2500, 'pro', 'A heavy gold chain with a little club-head pendant.', 'gold'),
  flag2('earring', 'Diamond stud', 4500, 'pro', 'One diamond, in the left ear.', 'earring', 'head'),
  watch('diamondwatch', 'Diamond watch', 25000, 'legend', 'Platinum, a navy dial, a ring of diamonds round the bezel.', 'diamond'),
  chain('icedchain', 'Diamond chain', 30000, 'legend', 'An iced-out chain with a diamond pendant. The whole course will know.', 'diamond'),
  // putters
  slot('chrome', 'Chrome putter', 600, 'member', 'putter', 'A mirror-polished head.', 'putter', 'chrome', 'classic', 'club'),
  slot('mallet', 'Mallet putter', 800, 'member', 'putter', 'A big half-moon head with a white sight line.', 'putter', 'mallet', 'classic', 'club'),
  slot('hickory', 'Hickory putter', 1200, 'member', 'putter', 'A hickory shaft and a brass blade, the way it used to be.', 'putter', 'hickory', 'classic', 'club'),
  slot('blackout', 'Blackout putter', 2500, 'pro', 'putter', 'Matte black head and shaft. Menacing.', 'putter', 'blackout', 'classic', 'club'),
  slot('diamondputter', 'Diamond putter', 20000, 'legend', 'putter', 'A chrome blade with a row of diamonds along the top.', 'putter', 'diamond', 'classic', 'club'),
  // drivers and headcovers
  slot('persimmon', 'Persimmon driver', 700, 'member', 'driver', 'A glossy wooden head, like your grandfather’s.', 'driver', 'persimmon', undefined, 'club'),
  slot('carbon', 'Carbon driver', 3000, 'pro', 'driver', 'A carbon-weave crown and shaft.', 'driver', 'carbon', undefined, 'club'),
  slot('golddriver', 'Gold driver', 12000, 'legend', 'driver', 'A solid gold head. Heavy, in every sense.', 'driver', 'gold', undefined, 'club'),
  slot('pompoms', 'Bobble headcovers', 250, 'member', 'driver', 'Knitted covers with bobbles on every club in the bag.', 'headcover', 'pompom', undefined, 'bag'),
  slot('tigers', 'Tiger headcovers', 2000, 'pro', 'driver', 'Striped big-cat heads, ears and all, on your woods.', 'headcover', 'tiger', undefined, 'bag'),
  // bags
  slot('pencil', 'Pencil bag', 300, 'member', 'bag', 'A slim canvas carry bag with leather trim.', 'bagStyle', 'pencil', undefined, 'bag'),
  bag('schoolbag', 'School bag', 1000, 'member', 'A bag in your school kit’s colours with its letters (pick a school in the Locker).', 'school'),
  bag('goldstaff', 'Gold staff bag', 3000, 'pro', 'A big tour staff bag in gold, banded in black.', 'goldstaff'),
  slot('leatherbag', 'Vintage leather bag', 4000, 'pro', 'bag', 'Tan leather and brass, worn in just right.', 'bagStyle', 'leather', undefined, 'bag'),
  slot('crocbag', 'Croc staff bag', 16000, 'legend', 'bag', 'Bottle-green croc with gold trim. The bag of the year.', 'bagStyle', 'croc', undefined, 'bag'),
  caddieItem,
  // ---------- on the course (Nov 19): the ball, the line it draws, and what happens when it drops ----------
  // seen on every shot by everyone watching (and in Shots of the day), so they're priced as the big chases
  slot('ballyellow', 'Optic yellow ball', 200, 'member', 'ball', 'A bright yellow ball. You will never lose it in the rough again. You will, but less.', 'ball', 'yellow', undefined),
  slot('ballpink', 'Hot pink ball', 250, 'member', 'ball', 'Matte hot pink. Visible from space.', 'ball', 'pink', undefined),
  slot('ballblack', 'Matte black ball', 900, 'member', 'ball', 'Stealth. Black as a bunker at night.', 'ball', 'black', undefined),
  slot('ballpearl', 'Pearl ball', 4000, 'pro', 'ball', 'A pearlescent finish that catches every colour of the sky.', 'ball', 'pearl', undefined),
  slot('ballgold', 'Gold ball', 18000, 'legend', 'ball', 'Polished gold. It flashes in the sun all the way down the fairway.', 'ball', 'gold', undefined),
  slot('balldiamond', 'Diamond ball', 60000, 'hof', 'ball', 'Faceted and glittering. It sparkles in flight.', 'ball', 'diamond', undefined),
  slot('ballmolten', 'Molten ball', 150000, 'founders', 'ball', 'It glows like a coal fresh from the fire. Mind your fingers.', 'ball', 'molten', undefined),
  slot('tracegreen', 'Club green tracer', 400, 'member', 'tracer', 'The line your ball draws in the air, in club green.', 'tracer', 'green', undefined),
  slot('traceyours', 'Your colours tracer', 1200, 'member', 'tracer', 'Your shot drawn in your shirt colour, so everyone knows whose it was.', 'tracer', 'yours', undefined),
  slot('tracegold', 'Gold tracer', 6000, 'pro', 'tracer', 'A line of gold across the sky.', 'tracer', 'gold', undefined),
  slot('tracefire', 'Fire tracer', 20000, 'legend', 'tracer', 'Yellow at the ball, burning to red behind it.', 'tracer', 'fire', undefined),
  slot('tracerainbow', 'Rainbow tracer', 80000, 'hof', 'tracer', 'Every colour, all the way from the club to where it lands.', 'tracer', 'rainbow', undefined),
  slot('tracecomet', 'Comet tracer', 175000, 'founders', 'tracer', 'A glowing head and a long bright tail. The sky remembers.', 'tracer', 'comet', undefined),
  slot('celfist', 'Fist pump', 600, 'member', 'celebrate', 'Hole out from off the green, or make birdie or better, and give it a fist pump.', 'celebrate', 'fist', undefined),
  slot('celspot', 'Golden rings', 3000, 'pro', 'celebrate', 'Arms up, and rings of gold ripple out from the cup.', 'celebrate', 'rings', undefined),
  slot('celfireworks', 'Fireworks over the cup', 25000, 'legend', 'celebrate', 'The cup erupts in fireworks. The whole course looks round.', 'celebrate', 'fireworks', undefined),
  slot('celgoldrain', 'Gold rain', 90000, 'hof', 'celebrate', 'A shower of gold falls over the green, and the crowd roars.', 'celebrate', 'goldrain', undefined),
  slot('celfounders', 'Founders’ salute', 220000, 'founders', 'celebrate', 'Fireworks, gold rain, rings of light and the crowd on its feet. All of it.', 'celebrate', 'founders', undefined),
  // ---------- the Hall of Fame rack: Maison Reginald, the club's own couture house (deep green and gold) ----------
  top('maisonpolo', 'Maison Reginald polo', 75000, 'hof', 'A fine green and gold check, a gold collar. Made to measure by Maison Reginald.', 'maisonpolo'),
  slot('maisontrousers', 'Maison Reginald trousers', 78000, 'hof', 'bottoms', 'Deep green wool with a gold stripe down the side.', 'bottoms', 'maison', 'trousers', 'full'),
  slot('maisonloafers', 'Maison Reginald loafers', 80000, 'hof', 'shoes', 'Green suede with a gold bit across the top.', 'shoeStyle', 'maison', undefined, 'feet'),
  hat('maisonpanama', 'Maison Reginald Panama', 76000, 'hof', 'A fine straw Panama with a green and gold band.', 'panama'),
  slot('maisonbag', 'Maison Reginald staff bag', 95000, 'hof', 'bag', 'Green and gold check, gold bands and a gold crest plate.', 'bagStyle', 'maison', undefined, 'bag'),
  // ---------- the Founders' Circle rack: Atelier CCC (cream, charcoal, oxblood, rose gold) ----------
  top('atelierknit', 'Atelier CCC cashmere rollneck', 200000, 'founders', 'Cream cashmere, rolled at the neck. Atelier CCC makes six a year.', 'atelierknit'),
  slot('atelierflannels', 'Atelier CCC flannels', 205000, 'founders', 'bottoms', 'Charcoal flannel, sharply creased.', 'bottoms', 'flannel', 'trousers', 'full'),
  slot('atelierbrogues', 'Atelier CCC brogues', 215000, 'founders', 'shoes', 'Oxblood leather, gold eyelets, polished to a mirror.', 'shoeStyle', 'atelier', undefined, 'feet'),
  hat('atelierhomburg', 'Atelier CCC homburg', 225000, 'founders', 'Black felt with a gold band. Statesmanlike.', 'homburg'),
  watch('signetwatch', 'Atelier CCC signet watch', 240000, 'founders', 'Rose gold, a cream dial. Engraved with your initials on the back.', 'signet'),
  slot('ateliertrunk', 'Atelier CCC trunk bag', 260000, 'founders', 'bag', 'Cream leather, oxblood straps and gold corners. It has its own porter.', 'bagStyle', 'trunk', undefined, 'bag'),
  // ---------- and the first pieces on the two top racks ----------
  slot('hofblazer', 'Hall of Fame blazer', 85000, 'hof', 'outer', 'Deep green wool, gold buttons and the Hall of Fame crest. Worn by very few.', 'outer', 'hofblazer', undefined, 'chest'),
  slot('platdriver', 'Platinum driver', 70000, 'hof', 'driver', 'A platinum head. Cold, bright and very expensive.', 'driver', 'platinum', undefined, 'club'),
  slot('founderscardi', 'Founders’ cardigan', 210000, 'founders', 'outer', 'Cream cable knit with the founders’ crest in gold. The club began with this cardigan.', 'outer', 'founders', undefined, 'chest'),
  slot('foundersputter', 'Founders’ putter', 190000, 'founders', 'putter', 'A gold head on an ebony shaft. Made for one hand at a time.', 'putter', 'founders', 'classic', 'club'),
];
// a little picture of the on-course pieces for the rack (the fitting room can't show a ball in flight)
export const SWATCH: Record<string, string> = {
  ballyellow: 'radial-gradient(circle at 35% 35%, #fbff8a, #d7e61c 70%)',
  ballpink: 'radial-gradient(circle at 35% 35%, #ff9ccc, #e8338a 70%)',
  ballblack: 'radial-gradient(circle at 35% 35%, #4a4a4a, #111 70%)',
  ballpearl: 'radial-gradient(circle at 35% 35%, #ffffff, #f2e6f6 45%, #cfe3ef 75%)',
  ballgold: 'radial-gradient(circle at 35% 35%, #fff2b0, #d4af37 55%, #8a6a14)',
  balldiamond: 'conic-gradient(#e8f6ff, #a7d8ff, #ffffff, #c8b6ff, #e8f6ff)',
  ballmolten: 'radial-gradient(circle at 40% 40%, #fff3a0, #ff8a1c 50%, #b3200c)',
  ballwinged: 'radial-gradient(circle at 35% 35%, #fff6c2, #f0c84a 50%, #a07a14)',
  tracegreen: 'linear-gradient(90deg, transparent, #2f8a52)',
  traceyours: 'linear-gradient(90deg, transparent, #4f6d8f)',
  tracegold: 'linear-gradient(90deg, transparent, #e6c35c)',
  tracefire: 'linear-gradient(90deg, #b3200c, #ff6a00, #ffe14a)',
  tracerainbow: 'linear-gradient(90deg, #e53935, #fb8c00, #fdd835, #43a047, #1e88e5, #8e24aa)',
  tracecomet: 'linear-gradient(90deg, transparent, #8fd3ff 70%, #ffffff)',
};
// given, never sold: they're in your locker once you have them, and nowhere in the shop (their shop_items rows are priced
// out of reach). The Santa hat went to everyone who finished a round at the North Pole, Christmas 2026.
export const GIFTS: Item[] = [hat('santahat', 'Santa hat', 0, 'member', 'From the North Pole, Christmas 2026.', 'santa')];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id) ?? GIFTS.find((i) => i.id === id);
export const KIND_NAME: Record<Kind, string> = { ball: 'Balls', tracer: 'Tracers', celebrate: 'Celebrations', top: 'Tops', outer: 'Outerwear', bottoms: 'Trousers', shoes: 'Shoes', gloves: 'Gloves', hat: 'Headwear', eyewear: 'Eyewear', bling: 'Watches & jewellery', putter: 'Putters', driver: 'Drivers', bag: 'Bags', caddie: 'Service' };
export const KIND_ICON: Record<Kind, string> = { ball: '⚪', tracer: '☄️', celebrate: '🎆', top: '👕', outer: '🧥', bottoms: '👖', shoes: '👟', gloves: '🧤', hat: '🧢', eyewear: '🕶️', bling: '⌚', putter: '⛳', driver: '🏌️', bag: '🎒', caddie: '🤵' };

// where the fitting room's camera goes for a piece: the face for hats and glasses, the hands for watches, gloves,
// putters and drivers, round the back for a bag
export function focusOf(i: Item): 'full' | 'head' | 'chest' | 'hands' | 'club' | 'feet' | 'bag' {
  if (i.focus) return i.focus;
  if (i.kind === 'hat' || i.kind === 'eyewear') return 'head';
  if (i.kind === 'top' || i.kind === 'outer') return 'chest';
  if (i.kind === 'putter' || i.kind === 'driver') return 'club';
  if (i.kind === 'gloves') return 'hands';
  if (i.kind === 'shoes') return 'feet';
  if (i.kind === 'bag') return 'bag';
  return 'full';
}
