// One course per game period (see src/day.ts): a month to begin with, a week from November 9. Each course opens on
// a period key ('2026-11-16' for the week starting that Monday) and stays until the next one opens, so a week without
// its own course keeps the most recent one. A draft course isn't on the calendar yet: only the admin can play it,
// from the preview.
import { CLUB_SWING } from './clubs';
import { blowhole } from './holes/blowhole';
import { caldera } from './holes/caldera';
import { creekbend } from './holes/creekbend';
import { geyseralley } from './holes/geyseralley';
import { island } from './holes/island';
import { lavafield } from './holes/lavafield';
import { lavalift } from './holes/lavalift';
import { lavatube } from './holes/lavatube';
import { lighthouse } from './holes/lighthouse';
import { maplelake } from './holes/maplelake';
import { ridge } from './holes/ridge';
import { sealion } from './holes/sealion';
import { summit } from './holes/summit';
import { thegorge } from './holes/thegorge';
import { theledges } from './holes/theledges';
import { thequarry } from './holes/thequarry';
import { thecarry } from './holes/thecarry';
import { poppies } from './holes/pacific/poppies';
import { highwayone } from './holes/pacific/highwayone';
import { gliderport } from './holes/pacific/gliderport';
import { kelpcove } from './holes/pacific/kelpcove';
import { sheepwalk } from './holes/atlantic/sheepwalk';
import { punchbowl } from './holes/atlantic/punchbowl';
import { cliffroad } from './holes/atlantic/cliffroad';
import { fairyfort } from './holes/atlantic/fairyfort';
import { bogroad } from './holes/atlantic/bogroad';
import { castlestrand } from './holes/atlantic/castlestrand';
import { bunnyhill } from './holes/powder/bunnyhill';
import { iceberg } from './holes/powder/iceberg';
import { blackdiamond } from './holes/powder/blackdiamond';
import { chairlift } from './holes/powder/chairlift';
import { thelodge } from './holes/powder/thelodge';
import { thebowl } from './holes/powder/thebowl';
import { blueridge } from './holes/powder/blueridge';
import { doubleblack } from './holes/powder/doubleblack';
import { slickrock } from './holes/redrock/slickrock';
import { theslot } from './holes/redrock/theslot';
import { riverbend } from './holes/redrock/riverbend';
import { hoodoogarden } from './holes/redrock/hoodoogarden';
import { themesa } from './holes/redrock/themesa';
import { therim } from './holes/redrock/therim';
import { thearch } from './holes/redrock/thearch';
import { sugarsand } from './holes/emerald/sugarsand';
import { gatorslough } from './holes/emerald/gatorslough';
import { pelicanpoint } from './holes/emerald/pelicanpoint';
import { thebluffs } from './holes/emerald/thebluffs';
import { shellmound } from './holes/emerald/shellmound';
import { thepier } from './holes/emerald/thepier';
import { lakefront } from './holes/chicago/lakefront';
import { lincolnpark } from './holes/chicago/lincolnpark';
import { millennium } from './holes/chicago/millennium';
import { navypier } from './holes/chicago/navypier';
import { river } from './holes/chicago/river';
import { wrigleyville } from './holes/chicago/wrigleyville';
import { steamer } from './holes/lakes/steamer';
import { keapoint } from './holes/lakes/keapoint';
import { shotover } from './holes/lakes/shotover';
import { cellardoor } from './holes/lakes/cellardoor';
import { theledge } from './holes/lakes/theledge';
import { skippers } from './holes/lakes/skippers';
import { tepaki } from './holes/lakes/tepaki';
import { tiritiri } from './holes/lakes/tiritiri';
import { bungy } from './holes/lakes/bungy';
import { apostles } from './holes/cape/apostles';
import { bouldersbeach } from './holes/cape/boulders';
import { chapmans } from './holes/cape/chapmans';
import { constantia } from './holes/cape/constantia';
import { muizenberg } from './holes/cape/muizenberg';
import { capepoint } from './holes/cape/capepoint';
import { giraffecrossing } from './holes/kruger/giraffecrossing';
import { hippopool } from './holes/kruger/hippopool';
import { elephantriver } from './holes/kruger/elephantriver';
import { leopardrock } from './holes/kruger/leopardrock';
import { thewaterhole } from './holes/kruger/thewaterhole';
import { priderock } from './holes/kruger/priderock';
import { sakura } from './holes/izu/sakura';
import { teaterraces } from './holes/izu/teaterraces';
import { hotspring } from './holes/izu/hotspring';
import { bamboopath } from './holes/izu/bamboopath';
import { sevenfalls } from './holes/izu/sevenfalls';
import { hangingbridge } from './holes/izu/hangingbridge';
import { greattorii } from './holes/izu/greattorii';
import { herons } from './holes/lab/herons';
import { hoodoogap } from './holes/lab/hoodoogap';
import { oldkeep } from './holes/lab/oldkeep';
import { summitrun } from './holes/lab/summitrun';
import { theloop } from './holes/lab/theloop';
import type { Hole, V2 } from './types';
import { applyTweak, type Tweaks } from './tweaks';
import { isWeek, nextShown, nextStart } from '../day';
import { FLIGHT_FROM, toughGreen } from './flight';
import { contoured } from './contour';

export type WhatsNew = string[] | { head: string; lines: [string, string][] }[];

// previewHoles: before it opens, members can practise this many of its holes (all of them if unset); the admin can
// play them all. whatsNew: a few words a line (Dec 23, Robbie: nine lines was way too much), shown in the card on the
// first tee when its practice starts (Nov 24). A plain list is three lines at most; a big week groups them under short
// headings (Dec 26, Robbie: graphics and gameplay), seven lines at most in all, and shows them once more on the first
// counted round, for anyone who skipped the practice.
// playoff: the hole a tie for the week's title is played off on, and where the closest-to-the-pin decider is hit from
// A course's own colours on home (Nov 19): the Play hero, its board and countdown in its week, next week's preview band,
// the practice notes, its classic tile later and the Committee's tiles. Every course from Nov 22 has one, different from
// the week before (check-holes holds it to that). colors: dark to light, the hero's gradient; glow: the light in the
// corner; accent and ink: the buttons and eyebrows; soft: the small print; pattern: a faint line along the bottom.
export type CourseLook = {
  colors: [string, string, string];
  glow: string;
  accent: string;
  ink: string;
  soft: string;
  icon: string;
  pattern: 'waves' | 'dunes' | 'skyline' | 'peaks' | 'stars' | 'mesas' | 'none';
};

export type Course = {
  id: string;
  look?: CourseLook;
  opens: string;
  name: string;
  tagline: string;
  holes: Hole[];
  par: number;
  draft?: boolean;
  previewHoles?: number;
  whatsNew?: WhatsNew;
  // practice opens early on this day (the usual is the last three days before it opens, nextShown in src/day.ts)
  practiceFrom?: string;
  // real ball flight on a course from before Dec 27: how the ball behaves only, not the rolling ground or the new graphics
  flight?: 'real';
  playoff?: { hole: Hole; from: V2; label: string };
  // the Hole Lab: a test hole in a new look, never on the calendar; only the admin plays it, from the Committee Room
  lab?: boolean;
};

const par = (holes: Hole[]) => holes.reduce((a, h) => a + h.par, 0);

// Every course swings the club's way (Dec 1, Robbie: the Powder Bowl's long and short irons and its slower, redrawn
// meter on every course, old and new, and on every course built from now on). A hole that sets its own keeps it.
function withClubSwing(c: Course): Course {
  // real ball flight (flight.ts) on every course from the week of Dec 27, 2026 and the Hole Lab. The ones before it keep
  // the flight they were played with, so their course records stand
  const fresh = c.opens >= FLIGHT_FROM;
  const flight = fresh || c.flight === 'real' ? ('real' as const) : ('classic' as const);
  // (and the lie of the land with it: contour.ts)
  return withHoles(c, (h) => ({ ...CLUB_SWING, flight, ...(fresh ? contoured(toughGreen(h)) : flight === 'real' ? { ...h, plainLook: true } : h) }));
}
// a course with every hole changed, its playoff hole with them
function withHoles(c: Course, fn: (h: Hole) => Hole): Course {
  const holes = c.holes.map(fn);
  const at = c.playoff ? c.holes.indexOf(c.playoff.hole) : -1;
  return { ...c, holes, ...(c.playoff && at >= 0 ? { playoff: { ...c.playoff, hole: holes[at] } } : {}) };
}

const COURSES: Course[] = ([
  {
    id: 'highlands',
    opens: '2026-10',
    name: 'The Highlands Course',
    tagline: 'Three holes in the mountains.',
    holes: [summit, island, ridge],
    par: par([summit, island, ridge]),
  },
  {
    id: 'caldera',
    // the Caldera challenge: all six holes, from midnight Eastern as October closes early (Friday 30 October) to the
    // first Sunday week
    opens: '2026-10-30',
    name: 'The Caldera Course',
    tagline: 'Six holes on a volcanic island. Lava, geysers and quick greens.',
    holes: [blowhole, lavafield, caldera, lavalift, geyseralley, lavatube],
    par: par([blowhole, lavafield, caldera, lavalift, geyseralley, lavatube]),
    playoff: { hole: lavatube, from: { x: -8, y: 530 }, label: 'Down the hill' },
  },
  {
    id: 'pacificbluffs',
    // a draft again (Nov 29, Robbie): on the back burner since Nov 22, its week went to the Atlantic Links. Off the
    // calendar, the practice band and the classics; the Committee can play it, and it goes live only when Robbie picks
    // it a week in Admin > Course > "The weeks ahead" (a pick plays even a draft)
    draft: true,
    // golden hour on the California cliffs: dusk blue into a coral sunset, a poppy-orange light, the Pacific's swell
    look: { colors: ['#1c2747', '#7a3b4a', '#e07a4a'], glow: 'rgba(255, 190, 110, 0.5)', accent: '#ffb347', ink: '#2a1a2e', soft: '#ffe2c4', icon: '🌅', pattern: 'waves' },
    // the California coast at golden hour. Robbie's pick for the week of Nov 22; grown from three holes to seven on
    // Nov 17, to the Architect's brief, and released
    opens: '2026-11-22',
    whatsNew: [
      'Seven holes on the California cliffs, at golden hour.',
      'The Pacific runs down one side of nearly every hole. Wet is a penalty.',
      'Canyons cross and line the fairways. A ball in one is hard work.',
      'The Glider Port is the hard one. A bogey there is no disgrace.',
      'Every hole has a secret.',
    ],
    name: 'The Pacific Bluffs',
    tagline: 'Seven holes on the California cliffs. Torrey pines, poppies, the coast road, a glider port, a kelp cove and a lighthouse.',
    holes: [sealion, poppies, highwayone, gliderport, lighthouse, kelpcove, thecarry],
    par: par([sealion, poppies, highwayone, gliderport, lighthouse, kelpcove, thecarry]),
    playoff: { hole: thecarry, from: { x: -80, y: 120 }, label: 'Off the cliff top' },
  },
  {
    id: 'westernreserve',
    // northeast Ohio in the fall, the first weekly course: the week of Nov 8. Members can practise all five holes until
    // then; it never counts.
    opens: '2026-11-08',
    whatsNew: [
      'Three cards a day count, and the best one is your score for the day. Each locks at its first swing.',
      'Thick rough. Find the fairway.',
      'Quick, tiered greens.',
      'Light wind, never more than 9 mph.',
      'A calmer chip meter.',
      'Drinks now suit the hole.',
      'Tap a member to send kudos or a chirp.',
      'Deer in the rough.',
    ],
    name: 'The Western Reserve',
    tagline: 'Five holes through the Ohio woods in autumn colour. Creeks, ledges, a lake, a flooded quarry and a river gorge.',
    holes: [creekbend, theledges, maplelake, thequarry, thegorge],
    par: par([creekbend, theledges, maplelake, thequarry, thegorge]),
    playoff: { hole: thegorge, from: { x: -4, y: 720 }, label: 'Up from the river' },
  },
  {
    id: 'windycity',
    // Chicago at dusk (Nov 19): navy over the lake into a violet-pink sky above the skyline, the flag's red star and sky blue
    look: { colors: ['#0e1838', '#3a3f86', '#c0558a'], glow: 'rgba(255, 120, 150, 0.4)', accent: '#ff3b4e', ink: '#ffffff', soft: '#b3ddf2', icon: '🌆', pattern: 'skyline' },
    // Chicago in late November, built from the Hole Lab's city. Released for the week of Nov 15 (Robbie picked it for
    // that week in Admin on Nov 12, and played it through); no longer a draft, so its plaques show.
    opens: '2026-11-15',
    whatsNew: [
      'Chicago in November. Bring a coat.',
      'A light wind off the lake, never more than 9 mph.',
      'Buildings are in play. Most roofs drop a ball to the street; on Wrigleyville, a ball that stops on the roof is a penalty.',
      'Six holes, with Lincoln Park Zoo: the animals are in play.',
      'Greens tilt: up to two and a half degrees.',
    ],
    name: 'The Windy City Classic',
    tagline: 'Six holes through Chicago in November: the lakefront, Millennium Park, Lincoln Park, the river, Wrigleyville and Navy Pier.',
    // Lincoln Park added Nov 14 (the zoo since Nov 15); Evanston was added with it and taken out Nov 15
    holes: [lakefront, millennium, lincolnpark, river, wrigleyville, navypier],
    par: par([lakefront, millennium, lincolnpark, river, wrigleyville, navypier]),
    playoff: { hole: navypier, from: { x: 0, y: 640 }, label: 'Off the end of the pier' },
  },
  {
    id: 'atlanticlinks',
    // the grey-green Atlantic into the dunes, gorse gold, a sea mist, a shamrock
    // Nov 22: emerald and gold, into the Atlantic blue (the moss and slate read boring)
    look: { colors: ['#0f5c3a', '#1f8a52', '#2f7a8c'], glow: 'rgba(242, 201, 76, 0.45)', accent: '#f2c94c', ink: '#0f3a26', soft: '#d6f5e2', icon: '☘️', pattern: 'dunes' },
    // the west coast of Ireland, in the Hole Lab's links look: six holes, played the week of Nov 22 (Robbie's pick)
    opens: '2026-11-22',
    name: 'The Atlantic Links',
    tagline: 'Six holes on the west coast of Ireland. Dunes, a cliff road, a fairy fort, a bog, and a castle over the sea.',
    holes: [sheepwalk, punchbowl, cliffroad, fairyfort, bogroad, castlestrand],
    par: par([sheepwalk, punchbowl, cliffroad, fairyfort, bogroad, castlestrand]),
    playoff: { hole: castlestrand, from: { x: 40, y: 780 }, label: 'Over the gorge' },
  },
  {
    id: 'powderbowl',
    // a ski resort in December: a night-blue sky over the peaks into glacier ice, and the lodge's red for the button
    look: { colors: ['#0c1f3f', '#2c5d9a', '#8cc7ea'], glow: 'rgba(220, 240, 255, 0.5)', accent: '#e8453c', ink: '#ffffff', soft: '#dcefff', icon: '⛷️', pattern: 'peaks' },
    // a Colorado ski resort, in the Hole Lab's alpine look: built by the Architect for Dec 6, then moved up to Nov 29
    // and taken up the mountain at Robbie's request (Nov 22): eight holes, each a trail, big drops and side-hill runs,
    // snow always falling, skiers and Colorado wildlife all round, and a hidden après-ski deck. Plays Dec 6 too.
    opens: '2026-11-29',
    // practice opens early (Nov 24, Robbie): a two-week tournament deserves a long run-up
    practiceFrom: '2026-11-24',
    whatsNew: [
      'Two weeks: Nov 29 to Dec 12. One board, one purse.',
      'New meter: slower, a mark at 100, your % after the strike.',
      'Long iron and short iron.',
      '$10 a fairway, $15 a green in regulation.',
      'Ride the chairlift to the green.',
    ],
    name: 'The Powder Bowl',
    tagline: 'A two-week tournament: eight holes down a Colorado mountain in the snow, a running chairlift, a double black and a green on an iceberg.',
    holes: [bunnyhill, blueridge, thebowl, blackdiamond, chairlift, iceberg, doubleblack, thelodge],
    par: par([bunnyhill, blueridge, thebowl, blackdiamond, chairlift, iceberg, doubleblack, thelodge]),
    playoff: { hole: thelodge, from: { x: -4, y: 530 }, label: 'Down to the lodge' },
  },
  {
    id: 'redrock',
    // (Dec 13, Robbie: the teal made no sense, more rocky desert) deep canyon red to a sunset on sandstone, gold for the
    // buttons, a skyline of mesas, buttes and hoodoos, and dust and a tumbleweed drifting across (home.ts)
    look: { colors: ['#2a0e0a', '#8e2f1a', '#e2894a'], glow: 'rgba(255, 196, 110, 0.55)', accent: '#f4b860', ink: '#2b1208', soft: '#ffe0c2', icon: '🏜️', pattern: 'mesas' },
    // southern Utah in December, built by the Architect for the week of Dec 13: red rock canyon country late on a clear
    // afternoon, in the Hole Lab's canyon look. Seven holes, each a trail (easy, moderate, strenuous): off mesas, over a
    // slot canyon, along the Colorado and the rim, through a hoodoo garden and a great arch to a waterfall. Bighorn,
    // coyotes, ravens and hikers about, and a hidden river camp.
    opens: '2026-12-13',
    // a draft for now (Nov 30, Robbie): it rated a member +1.07 a hole, just under the +1.2 floor. Playable from Admin;
    // it goes live when Robbie puts it on a week
    draft: true,
    whatsNew: [
      'Seven holes in the Utah canyons, late on a December afternoon.',
      'A light wind, the same on every hole.',
      'Off the grass is scrub and slickrock. Both cost.',
      'Cliffs on the Mesa and the Rim: over the edge is out of bounds.',
      'The rafters camp somewhere on the river.',
    ],
    name: 'The Red Rock Canyons',
    tagline: 'Seven holes in the Utah canyons: off the mesa, over a slot, along the Colorado and the rim, through the hoodoos and a great arch to a waterfall.',
    holes: [slickrock, theslot, riverbend, hoodoogarden, themesa, therim, thearch],
    par: par([slickrock, theslot, riverbend, hoodoogarden, themesa, therim, thearch]),
    playoff: { hole: thearch, from: { x: 0, y: 600 }, label: 'Through the arch' },
  },
  {
    id: 'emeraldcoast',
    // the Gulf at sunset: deep emerald water into a pink Christmas sky, palm green, and a flamingo-pink button
    look: { colors: ['#06343f', '#0f8a7e', '#f08aa0'], glow: 'rgba(255, 214, 150, 0.5)', accent: '#ff5f8f', ink: '#ffffff', soft: '#d7fbf2', icon: '🌴', pattern: 'waves' },
    // the Florida Panhandle the week before Christmas, built by the Architect for the week of Dec 20, in the Hole Lab's
    // Florida look: six holes off white dunes and red clay bluffs, round a cypress slough, over a bayou and out to a
    // shell mound, to a green by a fishing pier lit for Christmas. Gators, pelicans, dolphins and egrets about, a
    // shrimp boat on the Gulf, and an oyster shack to find.
    opens: '2026-12-20',
    // the new ball flight from Dec 24, mid-week (Robbie): nukes, chips that check, wedges that hold. The look is as it was
    flight: 'real',
    whatsNew: [
      'Six holes on the Florida Gulf coast, the week before Christmas.',
      'A December norther: 11 to 17 mph, the same way all round, gusting.',
      'Water on every hole. Wet is a penalty.',
      'Gator Slough is the hard one.',
      'The palms are lit. So is the pier.',
    ],
    name: 'The Emerald Coast',
    tagline: 'Six holes on the Florida Gulf coast at Christmas: white dunes, a gator slough, a bayou, clay bluffs, a shell mound and a pier lit up for the holidays.',
    holes: [sugarsand, gatorslough, pelicanpoint, thebluffs, shellmound, thepier],
    par: par([sugarsand, gatorslough, pelicanpoint, thebluffs, shellmound, thepier]),
    playoff: { hole: thepier, from: { x: 60, y: 720 }, label: 'Up from the beach' },
  },
  {
    id: 'southernlakes',
    // the tile's own colours (nztile.ts): deep blue into turquoise, a golden button
    look: { colors: ['#0a3a6b', '#12a5b8', '#e8cf8f'], glow: 'rgba(255, 226, 160, 0.5)', accent: '#ffb627', ink: '#1d2a33', soft: '#e6f6f8', icon: '🏞️', pattern: 'peaks' },
    // New Zealand's South Island, the week after Christmas (Dec 27, Robbie: "based on the South Island", like the tile;
    // the northern coast until then): the Southern Alps over glacier lakes, from Takapo to Queenstown (looks/lakes.ts and
    // southisland.ts), 6, 7 and 9 all on land. Every fairway, green and tree is where it was when the week opened.
    // out for practice early, so there's time to get used to real flight (Dec 22, Robbie)
    practiceFrom: '2026-12-22',
    opens: '2026-12-27',
    whatsNew: [
      { head: 'Graphics', lines: [['🌅', 'Lifelike light, water, grass and trees.'], ['🏌️', 'New golfers. Restyle yours in the locker.']] },
      { head: 'Gameplay', lines: [['🌀', 'Backspin bites. Topspin runs.'], ['🚀', 'Swing into the red to nuke a drive.'], ['🎯', 'Tap Stock for a punch or a flop.'], ['⛳', 'Hit the flagstick and it bounces off.'], ['🕳️', 'Smaller hole, faster greens.']] },
    ],
    name: 'The New Zealand Invitational',
    tagline: 'Nine holes on the South Island at midsummer: glacier lakes, lupins and sheep under the Southern Alps, from Takapō to Queenstown.',
    holes: [steamer, keapoint, tepaki, shotover, theledge, cellardoor, skippers, tiritiri, bungy],
    par: par([steamer, keapoint, tepaki, shotover, theledge, cellardoor, skippers, tiritiri, bungy]),
    playoff: { hole: bungy, from: { x: -28, y: 592 }, label: 'Along the harbour to the point' },
  },
  {
    id: 'capepeninsula',
    // Cape Town in high summer: the deep Atlantic into a protea pink, a bright pink button, Table Mountain along the foot
    look: { colors: ['#0c2340', '#1d5f86', '#c9567a'], glow: 'rgba(255, 176, 196, 0.45)', accent: '#ff6f91', ink: '#2a0f1a', soft: '#ffe3ea', icon: '🐧', pattern: 'mesas' },
    // the Cape Peninsula, South Africa, the week after New Year, built by the Architect for the week of Jan 3: high
    // summer, a bright clear afternoon with the southeaster blowing and the tablecloth pouring off Table Mountain, in its
    // own cape look (looks/cape.ts). Six holes from the Twelve Apostles down the coast: the penguins' cove, the cliff
    // road, an old wine farm, the beach huts and a green on the very tip of the point under the lighthouse. Penguins,
    // baboons, ostriches, dassies and seals about, kitesurfers in the wind, and a fish and chips shack to find.
    opens: '2027-01-03',
    // its week went to the Kruger Safari (Dec 31, Robbie: too like New Zealand, and too easy). Still a draft, playable from
    // Admin; on the calendar only once Robbie puts it on a week (a pick plays even a draft)
    draft: true,
    whatsNew: [
      'The southeaster blows, the same on every hole.',
      'Fynbos off the grass. It grabs.',
      'Somewhere there are fish and chips.',
    ],
    name: 'The Cape Peninsula',
    tagline: "Six holes round Cape Town in high summer: Table Mountain's tablecloth, a penguin cove, the cliff road, an old wine farm, the beach huts and the lighthouse on the point.",
    holes: [apostles, bouldersbeach, chapmans, constantia, muizenberg, capepoint],
    par: par([apostles, bouldersbeach, chapmans, constantia, muizenberg, capepoint]),
    playoff: { hole: capepoint, from: { x: -40, y: 640 }, label: 'Out along the point' },
  },
  {
    id: 'krugersafari',
    // the last light on the bush: dark umber into red earth and gold, a lion-gold button, and rolling plains along the foot
    look: { colors: ['#2b1710', '#9a3f1e', '#efa83c'], glow: 'rgba(255, 196, 110, 0.55)', accent: '#ffc22e', ink: '#2b1710', soft: '#ffeed2', icon: '🦁', pattern: 'dunes' },
    // the Kruger, South Africa (Dec 31, Robbie: the Cape Peninsula "isn't different enough from this week", so "way more of
    // a South African safari experience", with all the animals, and hard: the club was going 10 under). Six holes in the
    // lowveld at sundown, in its own look (looks/safari.ts, bushbeasts.ts, bushtrees.ts). The big animals walk about on the
    // holes and are in play: a ball comes off them. Later that day, also Robbie: par 4s nobody needs two drivers on, narrow
    // winding fairways that turn, cupcake greens, and an island green ringed by hundreds of crocodiles (looks/crocs.ts).
    opens: '2027-01-03',
    whatsNew: ['Cupcake greens. A miss rolls off the side.', 'Hole 5 is an island. The crocodiles are hungry.', 'The animals are in play. Balls bounce off.'],
    name: 'The Kruger Safari',
    tagline: 'Six holes in the South African bush at sundown: giraffes, hippos, an elephant river, a leopard’s rock, an island of crocodiles and a pride of lions. Hard.',
    holes: [giraffecrossing, hippopool, elephantriver, leopardrock, thewaterhole, priderock],
    par: par([giraffecrossing, hippopool, elephantriver, leopardrock, thewaterhole, priderock]),
    playoff: { hole: priderock, from: { x: -26, y: 440 }, label: 'Over the lions to Pride Rock' },
  },
  {
    id: 'izusprings',
    // a January morning in Izu: deep pine and tea green into cherry blossom, a torii-red button, and the bay's waves
    look: { colors: ['#12281f', '#3f6b45', '#cf7f98'], glow: 'rgba(255, 214, 226, 0.5)', accent: '#ff6a45', ink: '#ffffff', soft: '#f3f0dc', icon: '⛩️', pattern: 'waves' },
    // the Izu Peninsula, south-west of Tokyo, built by the Architect for the week of Jan 10: a still, clear winter
    // morning, hot springs steaming and the first cherry trees in Japan in blossom, in its own look (looks/izu.ts).
    // Seven holes: a river road of cherry trees, tea terraces, a hot spring gorge, a bamboo grove, a valley of
    // waterfalls, a hanging bridge on the lava coast, and round the bay past a great red gate standing in the sea.
    // Capybaras in the bath, monkeys, deer, herons and kites about, Fuji over everything, and a bath house to find.
    opens: '2027-01-10',
    // a draft for now (Dec 27, the Architect): it rated a member +1.07 a hole, just under the +1.2 floor. Playable from
    // Admin; on the calendar only once Robbie puts it on a week (a pick plays even a draft)
    draft: true,
    whatsNew: [
      'Japan in January. The cherry trees are early.',
      'Bamboo grass off the fairway. It grabs.',
      'Somewhere there is warm sake.',
    ],
    name: 'The Izu Springs',
    tagline: 'Seven holes under Mount Fuji: cherry blossom, tea terraces, a hot spring, a bamboo grove, seven waterfalls and a great red gate in the sea.',
    holes: [sakura, teaterraces, hotspring, bamboopath, sevenfalls, hangingbridge, greattorii],
    par: par([sakura, teaterraces, hotspring, bamboopath, sevenfalls, hangingbridge, greattorii]),
    playoff: { hole: greattorii, from: { x: -100, y: 660 }, label: 'Round the bay to the point' },
  },
  // ---------- the Hole Lab: one test hole in each new look, for the Committee to play (Admin > Course) ----------
  ...(
    [
      ['lab-florida', 'Lab · Heron Bay', 'Gulf coast Florida: lakes, white waste sand, palms, gators and a pink sunset.', herons],
      ['lab-city', 'Lab · The Loop', 'Downtown: through the towers, under the el, over the river to the ballpark.', theloop],
      ['lab-canyon', 'Lab · Hoodoo Gap', 'Red rock canyon: all carry over the slot to a green between two hoodoos.', hoodoogap],
      ['lab-alpine', 'Lab · Summit Run', 'Ski resort in peak season: 90 feet down the run to the lodge, deep snow either side.', summitrun],
      ['lab-links', 'Lab · The Old Keep', 'Irish links: dunes, pot bunkers, a stone wall and a ruined castle by the sea.', oldkeep],
    ] as [string, string, string, Hole][]
  ).map(([id, name, tagline, hole]): Course => ({ id, opens: '2099-01-01', draft: true, lab: true, name, tagline, holes: [hole], par: hole.par })),
] as Course[]).map(withClubSwing);

// The Committee's schedule (course_schedule in supabase/schema.sql): a week's course picked in the Committee Room,
// period -> course id. A picked week plays that course whatever the calendar says; the rest follow `opens`.
let schedule: Record<string, string> = {};
export const setSchedule = (s: Record<string, string> | null | undefined) => {
  schedule = s ?? {};
};
export const scheduleOf = () => schedule;

// The Committee's dials on the holes (course_tweaks, src/golf3d/tweaks.ts), applied to every course as it's handed out
let tweaks: Tweaks = {};
export const setTweaks = (t: Tweaks | null | undefined) => {
  if (JSON.stringify(t ?? {}) === JSON.stringify(tweaks)) return;
  tweaks = t ?? {};
  live = null;
};
export const tweaksOf = () => tweaks;
const tweakCourse = (c: Course): Course => {
  const t = tweaks[c.id];
  if (!t) return c;
  const holes = c.holes.map((h, i) => applyTweak(h, t[String(i + 1)]));
  const at = c.playoff ? c.holes.indexOf(c.playoff.hole) : -1;
  return { ...c, holes, ...(c.playoff && at >= 0 ? { playoff: { ...c.playoff, hole: holes[at] } } : {}) };
};
let live: Course[] | null = null;
// an older course brought back for a week from Dec 27 plays that week with real flight, like every other week's
const reals = new WeakMap<Course, Course>();
const inFlight = (c: Course, period: string): Course => {
  if (period < FLIGHT_FROM || !c.holes.some((h) => h.flight !== 'real')) return c;
  let r = reals.get(c);
  if (!r) reals.set(c, (r = withHoles(c, (h) => ({ ...toughGreen(h), flight: 'real' }))));
  return r;
};
const all = () => (live ??= COURSES.map(tweakCourse));
// a course as built, without the dials (the Committee Room shows both)
export const asBuilt = (id: string) => COURSES.find((c) => c.id === id);

const playable = () => all().filter((c) => !c.lab);
// the calendar alone: the latest course (not a draft) to open by this period
export function calendarFor(period: string): Course {
  const sorted = playable()
    .filter((c) => !c.draft)
    .sort((a, b) => a.opens.localeCompare(b.opens));
  return [...sorted].reverse().find((c) => c.opens <= period) ?? sorted[0];
}

// A week plays its pick, or else carries on with the latest course to start by then: the last pick or the last
// course to open on the calendar, whichever came later. own: false leaves out this week's own pick (what the week
// would play without one).
export function courseFor(period: string, own = true): Course {
  const cal = calendarFor(period);
  const key = Object.keys(schedule)
    .filter((k) => (own ? k <= period : k < period) && playable().some((c) => c.id === schedule[k]))
    .sort()
    .pop();
  return inFlight(key && key >= cal.opens ? playable().find((c) => c.id === schedule[key])! : cal, period);
}

export const courseById = (id: string) => all().find((c) => c.id === id);
// can members practise this upcoming course today?
export const practiceOpen = (c: Course, today: string) => nextShown(today) || (!!c.practiceFrom && today >= c.practiceFrom);
// Next week's course, if it's a different one: members can practise its first holes. Without a pick for next week,
// the next course to open on the calendar.
export function nextCourse(period: string): Course | undefined {
  const now = courseFor(period);
  if (isWeek(period)) {
    const next = courseFor(nextStart(period));
    if (next.id !== now.id) return next;
  }
  return playable()
    .filter((c) => !c.draft && c.opens > period && c.id !== now.id)
    .sort((a, b) => a.opens.localeCompare(b.opens))[0];
}

// Classic courses: the ones of weeks gone by, newest first, open to anyone any time for the course record. Only a
// course that really had a period counts (Nov 29: the Pacific Bluffs, whose week went to the Atlantic Links, showed as
// a classic it had never been); periods walked from the first, '2026-10'.
export const classics = (period: string) => {
  const now = courseFor(period);
  const played = new Set<string>();
  for (let p = '2026-10'; p < period; p = nextStart(p)) played.add(courseFor(p).id);
  return playable()
    .filter((c) => c.id !== now.id && played.has(c.id))
    .sort((a, b) => b.opens.localeCompare(a.opens));
};

// Courses not yet being played: anything still a draft, or on the calendar for a later period. The admin can play them.
export const upcoming = (period: string) => playable().filter((c) => c.id !== courseFor(period).id && (c.draft || c.opens > period || Object.values(schedule).includes(c.id)));
// Every course a week can play (not the lab's test holes), oldest first
export const tourCourses = () => playable().sort((a, b) => a.opens.localeCompare(b.opens));
// The Hole Lab's test holes
export const labHoles = () => all().filter((c) => c.lab);
