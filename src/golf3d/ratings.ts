// The CCC Rating and Slope: our own measure of how hard a course plays, from the robot (npm run check-holes -- rate,
// with QUICK=1). For each hole the robot plays at member skill (SKILL 1.15, how members really swing) and as a strong
// player (0.6), and each counts 1.5 putts a hole (members average 1.3; the robot putts far worse).
//   Rating: what a member is expected to shoot, as a score (par plus the member robot over par).
//   Slope: how much harder the course is for the member than the strong player, against the average course, scaled so
//   the average is 113 and the range 55 to 155 (as golf's slope is). Higher means misses cost more.
// The Greenkeeper re-runs this weekly. A course with no numbers yet shows none.
import type { Course } from "./courses";

type Rated = {
  at: string;
  seeds: number;
  holes: { id: string; member: number; strong: number }[];
};
export const RATINGS: Record<string, Rated> = {
  highlands: {
    at: "2026-11-12",
    seeds: 4,
    holes: [
      { id: "summit", member: -1.2, strong: -1.5 },
      { id: "island", member: 3.3, strong: 0.8 },
      { id: "ridge", member: -0.2, strong: -0.2 },
    ],
  },
  caldera: {
    at: "2026-11-12",
    seeds: 4,
    holes: [
      { id: "blowhole", member: 1, strong: 0.5 },
      { id: "lavafield", member: 3.8, strong: 0.5 },
      { id: "caldera", member: 1, strong: 0.5 },
      { id: "lavalift", member: 1, strong: 0.3 },
      { id: "geyseralley", member: 0.8, strong: 0 },
      { id: "lavatube", member: 1, strong: 0.8 },
    ],
  },
  capepeninsula: {
    at: "2026-12-23",
    seeds: 6,
    holes: [
      { id: "apostles", member: 1.0, strong: 1.0 },
      { id: "boulders", member: 1.2, strong: 0.5 },
      { id: "chapmans", member: 1.2, strong: 1.2 },
      { id: "constantia", member: 1.7, strong: 1.2 },
      { id: "muizenberg", member: 0.2, strong: 0.0 },
      { id: "capepoint", member: 1.8, strong: 1.0 },
    ],
  },
  izusprings: {
    at: "2026-12-27",
    seeds: 8,
    holes: [
      { id: "sakura", member: 1.1, strong: 0.3 },
      { id: "teaterraces", member: 1.1, strong: 1.0 },
      { id: "hotspring", member: 1.0, strong: 0.3 },
      { id: "bamboopath", member: 1.1, strong: 0.8 },
      { id: "sevenfalls", member: 1.3, strong: 0.9 },
      { id: "hangingbridge", member: 0.4, strong: 0.4 },
      { id: "greattorii", member: 1.5, strong: 0.9 },
    ],
  },
  krugersafari: {
    at: "2026-12-31",
    seeds: 4,
    holes: [
      { id: "giraffecrossing", member: 1.5, strong: 2.0 },
      { id: "hippopool", member: 1.0, strong: 0.5 },
      { id: "elephantriver", member: 2.3, strong: 1.3 },
      { id: "leopardrock", member: 2.3, strong: 1.3 },
      { id: "thewaterhole", member: 1.3, strong: 0.0 },
      { id: "priderock", member: 1.5, strong: 0.5 },
    ],
  },
  southernlakes: {
    at: "2026-12-25",
    seeds: 8,
    holes: [
      { id: "steamer", member: 2.5, strong: 0.6 },
      { id: "keapoint", member: 1.9, strong: 1.0 },
      { id: "tepaki", member: -0.2, strong: -0.2 },
      { id: "shotover", member: 1.5, strong: 1.0 },
      { id: "theledge", member: 1.4, strong: 0.4 },
      { id: "cellardoor", member: 2.4, strong: 1.1 },
      { id: "skippers", member: 1.8, strong: 2.1 },
      { id: "tiritiri", member: 0.9, strong: 0.1 },
      { id: "bungy", member: 2.5, strong: 1.6 },
    ],
  },
  emeraldcoast: {
    at: "2026-12-06",
    seeds: 8,
    holes: [
      { id: "sugarsand", member: 0.8, strong: 0.4 },
      { id: "gatorslough", member: 2, strong: 0.8 },
      { id: "pelicanpoint", member: 1.3, strong: 0.6 },
      { id: "thebluffs", member: 1.6, strong: 1.4 },
      { id: "shellmound", member: 1.8, strong: 0.4 },
      { id: "thepier", member: 0.5, strong: 0.9 },
    ],
  },
  redrock: {
    at: "2026-11-29",
    seeds: 8,
    holes: [
      { id: "slickrock", member: 0, strong: 0.3 },
      { id: "theslot", member: 0.8, strong: 0.3 },
      { id: "riverbend", member: 2, strong: 0.4 },
      { id: "hoodoogarden", member: 1.6, strong: 0.6 },
      { id: "themesa", member: 0.8, strong: 0.6 },
      { id: "therim", member: 0.8, strong: 0.8 },
      { id: "thearch", member: 1.5, strong: 0.1 },
    ],
  },
  powderbowl: {
    at: "2026-11-24",
    seeds: 4,
    holes: [
      { id: "bunnyhill", member: 1, strong: -0.2 },
      { id: "blueridge", member: 0.5, strong: 0.8 },
      { id: "thebowl", member: -0.5, strong: -0.5 },
      { id: "blackdiamond", member: 1.3, strong: 0.5 },
      { id: "chairlift", member: 0.3, strong: 0.3 },
      { id: "iceberg", member: 1.5, strong: 1.8 },
      { id: "doubleblack", member: 1.3, strong: 2.5 },
      { id: "thelodge", member: 0.8, strong: 0.5 },
    ],
  },
  pacificbluffs: {
    at: "2026-11-17",
    seeds: 12,
    holes: [
      { id: "sealion", member: 1.2, strong: 0.9 },
      { id: "poppies", member: 0.7, strong: 0.5 },
      { id: "highwayone", member: 0.5, strong: 0.8 },
      { id: "gliderport", member: 2, strong: 0.8 },
      { id: "lighthouse", member: 1.7, strong: 0.7 },
      { id: "kelpcove", member: 1.2, strong: 0.7 },
      { id: "thecarry", member: 0.8, strong: 0.6 },
    ],
  },
  westernreserve: {
    at: "2026-11-12",
    seeds: 4,
    holes: [
      { id: "creekbend", member: 3, strong: 0.3 },
      { id: "theledges", member: 0.5, strong: 0 },
      { id: "maplelake", member: 1, strong: 0.3 },
      { id: "thequarry", member: 0.8, strong: 0.5 },
      { id: "thegorge", member: 2.3, strong: 0.5 },
    ],
  },
  windycity: {
    at: "2026-11-14",
    seeds: 4,
    holes: [
      { id: "lakefront", member: 1, strong: 0.5 },
      { id: "millennium", member: -0.2, strong: -0.2 },
      { id: "lincolnpark", member: 2.8, strong: 0.5 },
      { id: "river", member: 3.8, strong: 2 },
      { id: "wrigleyville", member: 2.5, strong: 0 },
      { id: "navypier", member: 0.8, strong: 1.8 },
    ],
  },
  atlanticlinks: {
    at: "2026-11-22",
    seeds: 4,
    holes: [
      { id: "sheepwalk", member: 0.9, strong: 0.3 },
      { id: "punchbowl", member: 1.25, strong: 0.5 },
      { id: "cliffroad", member: 1.75, strong: 0.5 },
      { id: "fairyfort", member: 0.25, strong: 0.3 },
      { id: "bogroad", member: 0.75, strong: 0.3 },
      { id: "castlestrand", member: 1.5, strong: 1 }, // Nov 22: the gorge and causeway (strong not re-run)
    ],
  },
};

const spread = (r: Rated) =>
  r.holes.reduce((a, h) => a + h.member - h.strong, 0);
// the average course's spread, over every rated course
const AVERAGE = () => {
  const all = Object.values(RATINGS);
  return all.length ? all.reduce((a, r) => a + spread(r), 0) / all.length : 1;
};

export function ratingOf(
  c: Course,
): {
  rating: number;
  slope: number;
  member: number;
  at: string;
  hardest: string | null;
} | null {
  const r = RATINGS[c.id];
  if (!r || r.holes.length !== c.holes.length) return null;
  const member = r.holes.reduce((a, h) => a + h.member, 0);
  const hard = [...r.holes].sort((a, b) => b.member - a.member)[0];
  const name = c.holes.find((h) => h.id === hard?.id)?.name ?? null;
  return {
    rating: Math.round((c.par + member) * 10) / 10,
    slope: Math.max(55, Math.min(155, Math.round((113 * spread(r)) / (AVERAGE() || 1)))),
    member: Math.round(member * 10) / 10,
    at: r.at,
    hardest: name,
  };
}
