// The 3D course: one renderer for the whole round, a fresh world per hole.
// Pick a club, drag sideways to aim, pick a strike point for spin and shape, pull down to plan your power,
// then the three-tap swing: tap to start, tap to set power on your plan, tap in the gold for accuracy.
import * as THREE from 'three';
import type { Avatar } from '../api/types';
import { specOf } from '../avatar';
import { sfx } from '../fx/sound';
import { buzz } from '../fx/buzz';
import { todayInGameTz } from '../day';
import { choose, type AskOpts } from '../dialog';
import { CartGirl, type Visitor } from './cartgirl';
import { ReginaldTray } from './reginaldtray';
import { conditionsFor, tempestOn, WIND_PER_MPH, withPin, type Conditions } from './conditions';
import { SNOW_LOOK } from './snowfall';
import { bagFor, carryOf, CLUB_SWING, CLUBS, drinksOn, ironIn, isIron, SCALE, type ClubId, type Drink } from './clubs';
import { MAGNET_FT } from '../powerups';
import { pour } from './drinks';
import { caddieTip } from './caddietip';
import { caddieLookOf, Golfer, golferThumb, HANK_SPEC, reactionFor, type GolferSpec, type Reaction } from './golfer';
import type { WhatsNew } from './courses';
import { FLIGHT_FROM, isFlier, TYPES, typesFor } from './flight';
import { BALL_R, cupR, dropPoint, escapeLoft, G, launch, lieFactor, lieScatter, planFlight, simulate, slopeLie, TOUR_GREEN, type Frame, type Result } from './physics';
import * as stands from './stands';
import * as props from './props';
import { buildWorld, w3, type HdScene, type World } from './scene';
import { hdFor, hdQuality } from './hd';
import { skyDome, skyEnvironment, skyUniforms, type SkyUniforms } from './hd/sky';
import { gradAt, heightAt, inPoly, surfaceAt, wetIn } from './terrain';
import { accuracyError, drive, goldHalf, meterPos, NUKE, NUKE_FROM, OVERSWING, PURE, returnSpeed, stretched, strikeWord, windGrows, type MeterStyle } from './swing';
import { curveAt, curveSecs, fillCurve } from './meter';
import { Still } from './still';
import type { Hole, Shot, ShotType, Surface, V2 } from './types';
import { KITS, nightFor, type Kit } from './kits';
import { gallery } from './looks/chicago';
import { BITE } from './looks/crocs';

export const MAX_OVER = 3; // pick up at par + 3
const TRAIL = 60;
// a soft round glow, for sparks and the comet's head (drawn once)
let sparkTexture: THREE.Texture | null = null;
function sparkTex() {
  if (sparkTexture) return sparkTexture;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  sparkTexture = new THREE.CanvasTexture(cv);
  return sparkTexture;
}

// A practice area: the stations you can hit from (the short game), and the flags out on the range.
export type Drill = {
  title: string;
  stations: { name: string; at: V2 }[];
  targets?: { label: string; at: V2 }[];
  at: number;
  // the Daily Shot: its own wind, a tag on the result callout, and a say after each try (false: that was the last)
  wind?: Conditions;
  tag?: () => string;
  eyebrow?: string;
  onResult?: (r: { ft: number | null; holed: boolean; lost: boolean; from: V2; end: V2 }) => boolean;
  // the Daily Shot (Nov 21): the ball rolls right to its stop and stays there, a line to the pin, until you tap Next
  // (or 5 s pass); after a last try (onResult said false), onNext moves the game on
  hold?: boolean;
  onNext?: () => void;
  nextLabel?: () => string;
  // bar games: move on to the next spot after each shot, and say how it went in your own words
  advance?: boolean;
  report?: (r: { holed: boolean; lost: boolean; from: V2; end: V2 }) => string;
  // a live read while the ball moves (the long drive's yards from the tee, Closest to the Pin's feet to the pin)
  ticker?: (from: V2, at: V2) => string;
  // the day's best, marked on the ground (see Mark)
  mark?: Mark | null;
  // the Target Range: rings drawn round each target (radii, inner first), in the target's colour
  rings?: { center: V2; r: number[]; color: number }[];
  // and its back net: a wall of netting across the range at y, with a gold window in the middle (half-width, height)
  net?: { y: number; x0: number; x1: number; top: number; x: number; half: number; h: number; label: string };
  // the nets catch the ball: the shot as simulated, cut off where a net takes it (src/targets.ts netShot)
  catch?: (r: Result) => Result;
};
// The day's best on the ground: a band of tape across the fairway at the longest drive's distance from the tee (an arc,
// r from center, either side of aim), or a gold ring round the pin at the closest shot's distance (it circles the flag,
// never covers it). The tag says whose it is.
export type Mark = { kind: 'arc' | 'ring'; center: V2; r: number; aim?: number; label: string; sub: string };
// One counted stroke: the club, the power and the swing's error off the meter, where it was hit from and where it came to
// rest (hole feet, rounded), the lie it was hit from, and whether it cost a penalty (x) or went in (i).
// Real flight (from Dec 27) adds, on full shots: s the spin asked for (-1 topspin .. 1 backspin), y the shot type if not
// stock, j a flier out of the rough, r how far it ran after landing (ft as shown; under 0 it zipped back)
export type ShotLog = { c: ClubId; p: number; e: number; f: [number, number]; t: [number, number]; l: string; x: 0 | 1; i: 0 | 1; s?: number; y?: ShotType; j?: 1; r?: number };
export type HoleResult = { strokes: number; feats: string[]; spot: V2 | null }; // spot: where the tee shot came to rest
// A member who played today, standing where their tee shot finished on each hole.
// id: their player id, to send them a kudos or a chirp (a made-up member in the Committee's rehearsal has none)
// pid: who they are, for their card (set for the rehearsal's sample members too, who have no id to send to)
// id/pid: their seat in your club (none for someone from another club: away); going: a card still being played
export type Ghost = { id?: string; pid?: string; name: string; avatar: Avatar; spots: (V2 | null)[]; holes: number[]; club?: string; away?: boolean; going?: boolean };
// someone in the stands on a hole that has them: a member who has played it, with their score on it
export type Spectator = { name: string; avatar: Avatar; label: string };
type Mode = 'fly' | 'aim' | 'meter' | 'swing' | 'roll' | 'done' | 'cart';

// the ace's replay runs at this share of real time
const REPLAY_SPEED = 0.4;
// a drink that lasts the rest of the hole (not a count of swings)
const HOLE_LONG = 99;

// A floating name card over another member: their name, and what they made on this hole.
function nameTag(name: string, score: string) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 84;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(22,59,44,0.88)';
  x.beginPath();
  x.roundRect(4, 4, 248, 76, 18);
  x.fill();
  x.strokeStyle = '#e6cf9f';
  x.lineWidth = 3;
  x.stroke();
  x.fillStyle = '#f3ecdc';
  x.textAlign = 'center';
  x.font = '700 30px Georgia, serif';
  x.fillText(name.length > 12 ? `${name.slice(0, 11)}…` : name, 128, 40);
  x.fillStyle = '#e6cf9f';
  x.font = '600 22px system-ui, sans-serif';
  x.fillText(score, 128, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false, sizeAttenuation: false }));
  // the same size on screen near or far, so you can read who's down the fairway
  s.scale.set(0.15, 0.05, 1);
  s.renderOrder = 10;
  return s;
}

// who brings drinks to a hole's tee: the cart, the late cart with the shots tray, or Reginald with his
export type Visit = 'drinks' | 'shots' | 'reginald';
// Different every round, never on the first two holes: the cart once; on a round of five or more a late cart with the
// shots tray near the end; and about every other round Reginald walks out with his tray on a hole of his own.
export function planVisits(n: number, r: () => number = Math.random): (Visit | undefined)[] {
  const plan: (Visit | undefined)[] = Array(n).fill(undefined);
  // never on the 1st or 2nd tee (Nov 30, Robbie): the cooler is on the 1st, and the cart came too soon
  if (n < 3) return plan;
  const free = () => [...Array(n).keys()].filter((i) => i > 1 && !plan[i]);
  const pickFrom = (xs: number[]) => xs[Math.floor(r() * xs.length)];
  const early = free().filter((i) => n < 6 || i < n - 2);
  plan[pickFrom(early)] = 'drinks';
  if (n >= 5) {
    const late = free().filter((i) => i >= n - 2);
    if (late.length) plan[pickFrom(late)] = 'shots';
  }
  if (r() < 0.5 && free().length) plan[pickFrom(free())] = 'reginald';
  return plan;
}

type Look = string;
// How far this device has had to be eased off (see setEase), kept between visits. tried: the day it last tried a step better
const EASE = 'ccc-g3-ease';
const ease: { step: number; tried: string } = { step: 0, tried: '' };
try {
  const was = JSON.parse(localStorage.getItem(EASE) ?? '{}');
  if (was.step >= 0 && was.step <= 6) Object.assign(ease, { step: Math.round(was.step), tried: String(was.tried ?? '') });
} catch {
  // (no storage: it works it out afresh)
}
const saveEase = () => {
  try {
    localStorage.setItem(EASE, JSON.stringify(ease));
  } catch {
    // (private browsing)
  }
};

// A shadow's soft edge, worked out from 4 points of the shadow map and not 16. On a phone's screen it looks the same, and
// it's asked of nearly every dot of the ground
let quick = false;
function quickShadows() {
  if (quick) return;
  quick = true;
  const k = 'shadowmap_pars_fragment' as const;
  const src = THREE.ShaderChunk[k];
  const from = src.indexOf('shadow = (', src.indexOf('SHADOWMAP_TYPE_PCF_SOFT )'));
  const end = '* ( 1.0 / 9.0 );';
  const to = src.indexOf(end, from);
  if (from < 0 || to < 0) return;
  const c = (at: string) => `texture2DCompare( shadowMap, ${at}, shadowCoord.z )`;
  THREE.ShaderChunk[k] = src.slice(0, from) + `shadow = mix( mix( ${c('uv')}, ${c('uv + vec2( dx, 0.0 )')}, f.x ), mix( ${c('uv + vec2( 0.0, dy )')}, ${c('uv + texelSize')}, f.x ), f.y );` + src.slice(to + end.length);
}

// the sky's colours (overhead, mid, horizon) and where its sun is, for the looks that aren't kits (see sky())
const SKIES: Record<string, [string, string, string]> = { day: ['#3f7fbe', '#a3c8e6', '#e6ecea'], night: ['#05030b', '#1c1033', '#3d2452'], links: ['#7f8f9c', '#aab5bc', '#d9dcd6'], desert: ['#2f7fcf', '#8fc1e8', '#f1dcb4'], autumn: ['#4f86c0', '#9fc0de', '#efd9b0'], coastal: ['#3474ac', '#a6cbe0', '#ffcc8e'], storm: ['#6c7378', '#9aa2a6', '#c3c7c4'], tempest: ['#474c57', '#6c717d', '#86685f'] };
const SUNS: Record<string, [number, number, number] | undefined> = { day: [-900, 700, 1200], links: [-900, 620, 1200], desert: [-700, 900, 1100], autumn: [-1000, 420, 1100], coastal: [1250, 230, -900] };
const LOOKS: Record<Look, { sky: string; ground: string; hemi: number; sunColor: string; sun: number; fog: string; near: number; far: number; env: number }> = {
  day: { sky: '#d6e8f5', ground: '#46612f', hemi: 1.25, sunColor: '#ffeccc', sun: 2.6, fog: '#e3ebe2', near: 420, far: 1300, env: 1 },
  night: { sky: '#6f63a8', ground: '#231a33', hemi: 1.1, sunColor: '#aebcff', sun: 1.5, fog: '#24163a', near: 90, far: 620, env: 0.35 },
  links: { sky: '#c9d3d8', ground: '#7a7350', hemi: 1.45, sunColor: '#f1ede2', sun: 1.7, fog: '#cfd5d3', near: 300, far: 1150, env: 0.8 },
  desert: { sky: '#d9ecf8', ground: '#a07a4a', hemi: 1.2, sunColor: '#ffe2b0', sun: 3.0, fog: '#efe0c4', near: 450, far: 1500, env: 1 },
  autumn: { sky: '#d3e1ee', ground: '#6b5a2e', hemi: 1.2, sunColor: '#ffd59a', sun: 2.5, fog: '#e7dcc8', near: 400, far: 1300, env: 0.9 },
  // an autumn storm: a low grey sky, flat light, and the rain closing the far woods in
  // a volcanic storm: a heavy slate sky, a faint red glow low down, the far haze closing in (dim, but the course reads)
  tempest: { sky: '#9298a4', ground: '#4a3a30', hemi: 1.2, sunColor: '#d3d8e2', sun: 1.2, fog: '#757a85', near: 240, far: 1000, env: 0.65 },
  storm: { sky: '#b4bcc2', ground: '#5a5236', hemi: 1.15, sunColor: '#d9dde0', sun: 1.1, fog: '#a9b0b3', near: 160, far: 820, env: 0.6 },
  // the California coast at golden hour: warm low light, a soft sea haze, and you can see a long way out
  coastal: { sky: '#e3e6e6', ground: '#7a7444', hemi: 1.35, sunColor: '#ffc88a', sun: 3.2, fog: '#f6dcb8', near: 650, far: 2100, env: 1.15 },
  // the look kits bring their own (src/golf3d/kits.ts)
  ...Object.fromEntries(Object.entries(KITS).map(([k, kit]) => [k, kit.light])),
};

// a soft round glow, for the moon's halo
function glowTexture(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const html = (s: string) => {
  const t = document.createElement('template');
  t.innerHTML = s.trim();
  return t.content.firstElementChild as HTMLElement;
};

export function scoreName(strokes: number, par: number) {
  if (strokes === 1) return 'Hole in one';
  const d = strokes - par;
  return d <= -3 ? 'Albatross' : d === -2 ? 'Eagle' : d === -1 ? 'Birdie' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : d === 2 ? 'Double bogey' : 'Triple bogey';
}

// how fast a shot runs while the speed-up button is held
const HURRY = 3.5;
// Distances on screen: real-world yards (the course is a scale model, see SCALE), except a putt, which is feet.
// a bomb carries this much further: about 300 yd instead of 250. On real flight you swing into the red for it (drive()
// in swing.ts); on the old flight it's any full-power driver, dead centre
const BOMB = NUKE;
const yd = (ft: number) => `${Math.round((ft * SCALE) / 3)} yd`;
const away = (ft: number, putt: boolean) => (putt ? `${Math.round(ft * SCALE)} ft` : yd(ft));

const LABEL: Record<ClubId, string> = { driver: 'Driver', wood: 'Wood', iron: 'Iron', longiron: 'Long iron', shortiron: 'Short iron', wedge: 'Wedge', chip: 'Chip', putter: 'Putter' };

// The swing bar: the impact point sits near the left end; power runs from there to the right, overswing last.
const IMPACT = 0.12;
const barX = (p: number) => IMPACT + 0.04 + (p / OVERSWING) * (1 - IMPACT - 0.04);

// The nuke's marker: one thin red ring and a faint beam, so it never passes for the real target
function nukeMarker() {
  const g = new THREE.Group();
  const flat = (r0: number, r1: number, color: string, opacity: number) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    g.add(m);
  };
  flat(2.9, 3.9, '#2a0d0a', 0.45);
  flat(3.05, 3.75, '#ff5a3a', 0.95);
  flat(0, 0.55, '#ff5a3a', 0.95);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 12, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ff8a6a', transparent: true, opacity: 0.35, depthWrite: false, fog: false }),
  );
  beam.position.y = 6;
  g.add(beam);
  return g;
}

const CUPS: Record<number, string> = { 1: '½ cup', 2: '1 cup', 3: '1½ cups' };

function targetMarker() {
  const g = new THREE.Group();
  const flat = (geo: THREE.BufferGeometry, color: string, opacity: number) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    g.add(m);
    return m;
  };
  // spread ring at radius 1 (scaled to the club), a dark edge so it reads on any grass, and a solid centre
  flat(new THREE.RingGeometry(0.9, 1.08, 48), '#13261c', 0.55);
  flat(new THREE.RingGeometry(0.93, 1.03, 48), '#ffd23f', 1);
  flat(new THREE.RingGeometry(0.44, 0.5, 40), '#ffd23f', 0.8);
  flat(new THREE.CircleGeometry(0.16, 24), '#ffd23f', 1);
  // a thin beam of light straight up, so the spot shows from the tee
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.55, depthWrite: false, fog: false }),
  );
  beam.name = 'beam';
  g.add(beam);
  return g;
}

// When the ball has as good as stopped: the first moment after which it moves less than half a foot.
// A holed or lost ball plays out in full.
// how far a shot ran on after it landed, in ft as shown, along the way it was going (under 0: it came back)
const runOf = (r: Result, from: V2) => {
  if (!r.data) return 0;
  const { land } = r.data;
  const d = Math.hypot(land.x - from.x, land.y - from.y) || 1;
  const end = r.penalty ? (r.frames[r.frames.length - 1] ?? r.end) : r.end;
  return (((end.x - land.x) * (land.x - from.x) + (end.y - land.y) * (land.y - from.y)) / d) * SCALE;
};
const GROUND: Record<Surface, string> = { green: 'Green', fairway: 'Fairway', fringe: 'Fringe', rough: 'Rough', path: 'Path', stone: 'Stone', wood: 'Boards', sand: 'Sand', rock: 'Rock', cinder: 'Cinders' };

function settleTime(r: Result) {
  const f = r.frames;
  if (r.holed || r.penalty || f.length < 2) return r.duration;
  const end = f[f.length - 1];
  let i = f.length - 1;
  while (i > 0 && Math.hypot(f[i - 1].x - end.x, f[i - 1].y - end.y) < 0.5) i--;
  return Math.min(r.duration, f[i].t);
}

export class Course3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(55, 1, 0.5, 2600);
  private sun = new THREE.DirectionalLight('#ffeccc', 2.6);
  private hemi = new THREE.HemisphereLight('#d6e8f5', '#46612f', 1.25);
  // the sky for each kind of country: day (the courses), night (the haunted mini golf), an overcast links and a hot
  // desert: sky, sun or moon, light and fog
  private skies: Record<Look, THREE.Object3D[]> = {};
  private look: Look | null = null;
  private night = false;
  private world: World | null = null;
  private hole!: Hole;
  private number = 1;
  private overlay: HTMLElement;
  private raf = 0;
  private glLost = false; // the graphics have been dropped and not yet given back
  private letGo = () => {};
  private last = performance.now();
  private clock = 0; // hole clock: drives movers, matches the physics
  private slow = 0; // seconds spent below a smooth frame rate, for the automatic quality drop
  private smooth = 0; // and seconds at a full one, for trying a step back up
  private touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  private easeOff = false; // this swing: the phone's struggling, so the course is drawn less often behind the meter
  private lastDraw = 0;
  private still!: Still; // the course held as a picture behind the meter (still.ts)
  private fading = false; // a tree is part way to see-through, or back
  private shadowTurn = 0;
  private frameAvg = 1 / 60; // a running average of frame time, in seconds

  private ballSink = 0; // how far the drawn ball is lowered to sit a smaller ball on the ground
  // after the ball drops: the shot that went in (for an ace's replay), the replay as it plays, and until when the camera
  // stays close on your golfer for their reaction
  private holedFrames: Frame[] | null = null;
  private replay: { frames: Frame[]; t: number; end: number } | null = null;
  private closeUntil = 0;
  // the green read on a tour green while you putt: dots streaming downhill, quicker where it's steeper
  // the green read on a tour green, Golden Tee style: how much it climbs or falls and breaks between the ball and cup
  private read: { slope: number; brk: number } | null = null;
  private holesInRound = 3;
  private ball = props.mesh(new THREE.SphereGeometry(BALL_R, 18, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
  private golfer: Golfer;
  private dots: THREE.InstancedMesh;
  private ring = targetMarker(); // where the shot comes down: a bullseye with a beam you can see from the tee
  private trail: THREE.Line;
  private trailPts: THREE.Vector3[] = [];
  // a bomb: a full-power driver struck dead centre. The downswing goes to slow motion, then the strike flashes, the
  // camera shakes and the ball goes off in gold, and about 20% further (BOMB).
  private bombSwing = false;
  private bombShake = 0;
  private pinShake = 0;
  private nukeRing = nukeMarker(); // where a nuked driver would come down
  private clouds: THREE.Object3D[] = [];
  private birds: THREE.Object3D[] = [];
  private petals: THREE.Points | null = null;
  private puffs: { m: THREE.Mesh; t: number }[] = [];
  private cart: Visitor | null = null;
  private ghosts: Ghost[] = [];
  private onCourse: { golfer: Golfer; objs: THREE.Object3D[]; at: THREE.Vector3; keep?: boolean; ghost?: Ghost; ball?: THREE.Object3D; tag?: THREE.Object3D }[] = [];
  // the rest of a full stadium: simple figures, two instanced meshes for the lot
  private crowd: THREE.InstancedMesh[] = [];
  private spot: V2 | null | undefined; // the tee shot's resting place, once it has one

  private mode: Mode = 'fly';
  private pos: V2 = { x: 0, y: 0 };
  private aim = 0;
  private power = 0;
  private club: ClubId = 'driver';
  // the swing in progress: the power bar fills, then the needle comes back for the accuracy tap
  private meter = { phase: 'power' as 'power' | 'accuracy', p: 0, d: 0, x: 0, speed: 0, half: 0, taps: 0, tapped: 0, at: 0, from: 0, curve: [0] }; // taps: yours, not the bar running out; tapped: when it last moved on
  private wind: Conditions | null = null; // the wind for this shot
  private dayWind: Conditions | null = null; // the day's wind on this hole
  private type: ShotType = 'stock'; // stock, punch or flop (real flight only)
  private spin = 0; // -1 topspin .. 1 backspin, from where you strike the ball
  private shape = 0; // -1 draw .. 1 fade
  private strokes = 0;
  private zones = new Set<string>();
  private drink: { kind: Drink; shots: number } | null = null;
  private cooler: THREE.Group | null = null;
  // the hole's hidden après-ski deck, if it has one: an unseen target over its decor, there until it's used
  private apres: THREE.Object3D | null = null;
  // the Midway's power-ups and curses for the hole being played (set by the round before each hole): the Magnet drops
  // a ball that stops on the green within MAGNET_FT; the Express Lane sends a tee shot that finishes in its circle to the
  // green; the Short Pour caps the power; Irons Only takes the driver and wood out of the bag
  mods: { magnet?: boolean; express?: { x: number; y: number; r: number; to: V2 }; powerCap?: number; noWoods?: boolean } = {};
  // settle: when the ball has as good as stopped (the last creep down a slope isn't worth waiting for)
  // slow: the slow-motion window on a pure strike, in shot time
  private shot: {
    r: Result;
    t: number;
    from: V2;
    club: ClubId;
    next: number;
    practice: boolean;
    clock: number;
    settle: number;
    bite?: { t: number; level: number; heard?: boolean; shut?: boolean }; // taken by a crocodile, from this moment
    slow: { from: number; to: number } | null;
    flier?: boolean; // it jumped out of the rough
    marked?: boolean; // its pitch mark is on the green
  } | null = null;
  private practice = false; // warm-up swings on the first tee: they don't count
  private fly: { curve: THREE.CatmullRomCurve3; t: number; dur: number; pin: THREE.Vector3 | null } | null = null;
  private follow = new THREE.Vector3(0, 0, -1);
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private view: 'play' | 'target' = 'play'; // one tap flips to a look at where the shot lands
  private landing = new THREE.Vector3();
  private orbit = 0;
  private resolve: ((r: HoleResult) => void) | null = null;
  // the admin's list of holes, for jumping about a preview round
  private menu: { names: string[]; pick: (i: number) => void } | null = null;
  // the practice facility: no score, the ball comes back after every shot, to the station you're working from
  private drill: Drill | null = null;
  // practice of any kind: the Leave button says so and doesn't ask
  leaveText = '';
  // which how-to card this game shows (first time, then on the ? button)
  // a course's notes on what's new, shown once in the how-to card on the first tee (the practice before it opens)
  whatsNew: WhatsNew | null = null;
  notesFor = '';
  notesIcon = '⛳';
  howTo: 'round' | 'practice' | 'daily' | 'playoff' | 'minigolf' | 'midway' | 'northpole' | 'members' | 'drive' | 'targets' | 'none' = 'round';
  // the last shot struck: what a replay keeps (src/replay.ts)
  lastPlayed: { club: ClubId; power: number; aim: number; from: V2; r: Result } | null = null;
  // the hole being played, as the engine has it (its pin moved for the day): a replay is checked against it (src/replay.ts)
  get playing(): Hole | null {
    return this.hole ?? null;
  }
  // a replay: the next swing plays these frames rather than a new shot
  private scripted: Result | null = null;
  // a hole just built: tell the loading card (screens/loader.ts) once its first frame is drawn
  private firstFrame = false;
  private kept = new WeakSet<object>(); // shaders held from one hole to the next
  // Hank the Starter's word on the first tee of a round
  starter = '';
  // told after every swing, for the practice log
  onShot: (() => void) | null = null;
  // after every counted stroke, with the hole's count so far (a daily card saves itself on each one)
  onLineUp: (() => void) | null = null; // every time you're over a ball, ready to play
  onStroke: ((strokes: number) => void) | null = null;
  // every counted stroke, for the Committee's hole report and tuning the hole checks (see ShotLog)
  onShotLog: ((s: ShotLog) => void) | null = null;
  // a tap on another member out on the course (their figure or their name card), instead of a swing
  onGhostTap: ((g: Ghost) => void) | null = null;
  // what Leave asks before it lets you go (a counted round's default when unset)
  quitAsk: (() => AskOpts) | null = null;
  // the Leave sheet's third choice, when quitAsk offers one (alt): a card's Forfeit
  quitAlt: (() => void) | null = null;
  private drag: { id: number; at: number; far: number; x: number; y: number; aim: number; power: number; kind: '' | 'aim' | 'power'; shut: boolean } | null = null;
  private miniBase: HTMLCanvasElement | null = null;
  private faded = new Map<THREE.Object3D, number>();
  private onResize = () => this.resize();
  private onKey = (e: KeyboardEvent) => this.key(e);

  constructor(private host: HTMLElement, avatar: Avatar, private onQuit: () => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.ratioNow());
    hdQuality.level = Math.max(0, 2 - ease.step) as 0 | 1 | 2;
    if (this.touch) quickShadows();
    this.renderer.shadowMap.enabled = true;
    // asking whether each shader built makes the phone stop and wait for it, so only while developing
    this.renderer.debug.checkShaderErrors = !import.meta.env.PROD;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.still = new Still(this.renderer);
    host.appendChild(this.renderer.domElement);
    this.overlay = html(`<div class="g3-ui"></div>`);
    host.appendChild(this.overlay);
    // If the device drops the graphics (low memory, on iPhones and iPads), ask for them back (Nov 26, Hunter: the
    // screen went black and stayed black: without preventDefault the browser never restores them) and hold the
    // drawing until they're back; three.js uploads the course again on its own. If they don't come back in a few
    // seconds, say so: a reload picks a card up where it was (it saves after every stroke).
    const dark = html(`<div class="g3-dark" hidden><p>The course went dark.</p><button class="btn">Tap to pick it back up</button></div>`);
    dark.querySelector('button')!.addEventListener('click', () => location.reload());
    host.appendChild(dark);
    let darkTimer = 0;
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.glLost = true;
      darkTimer = window.setTimeout(() => (dark.hidden = false), 4000);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      clearTimeout(darkTimer);
      this.glLost = false;
      dark.hidden = true;
      this.still.end();
      // the shadow map is rebuilt with everything else
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    });

    this.sky();
    this.scene.add(this.hemi);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.5;
    this.scene.add(this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog('#e3ebe2', 420, 1300);
    // soft reflections from the sky
    const pm = new THREE.PMREMGenerator(this.renderer);
    const env = new THREE.Scene();
    env.add(this.skyMesh(0.6));
    this.scene.environment = pm.fromScene(env, 0.04).texture;
    pm.dispose();

    this.ball.castShadow = true;
    this.scene.add(this.ball);
    this.gear = specOf(avatar);
    this.dressBall();
    this.golfer = new Golfer(this.gear);
    this.golfer.holdClub('driver');
    this.scene.add(this.golfer.group);

    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#f3ecdc', transparent: true, opacity: 0.9 }), 80);
    this.dots.frustumCulled = false;
    this.scene.add(this.dots);
    this.scene.add(this.ring);
    this.scene.add(this.nukeRing);
    this.nukeRing.visible = false;
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 3).fill(1), 3));
    tg.setDrawRange(0, 0);
    // the tracer: white as it always was, or the colours bought in the Pro Shop
    this.trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: this.gear.tracer ? 0.92 : 0.55, fog: false, toneMapped: !this.gear.tracer }));
    this.trail.frustumCulled = false;
    this.scene.add(this.trail);
    // a bought tracer is drawn bold: soft glowing points along the same path, in the tracer's colours
    if (this.gear.tracer) {
      const band = new THREE.Points(tg, new THREE.PointsMaterial({ size: this.gear.tracer === 'comet' ? 2 : 1.5, map: sparkTex(), vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, fog: false, toneMapped: false }));
      band.frustumCulled = false;
      this.scene.add(band);
    }
    this.glow.visible = false;
    this.scene.add(this.glow);

    for (let i = 0; i < 8; i++) {
      const c = props.cloud();
      c.position.set(-700 + i * 190, 190 + (i % 3) * 40, -300 - (i % 4) * 160);
      this.clouds.push(c);
      this.scene.add(c);
    }
    for (let i = 0; i < 5; i++) {
      const b = props.bird();
      this.birds.push(b);
      this.scene.add(b);
    }

    this.bindInput();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKey);
    this.resize();
    this.loop();
    if (import.meta.env.DEV) Object.assign(window, { __g3: this }); // for browser tests
  }

  destroy() {
    this.clearHold();
    this.letGo();
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKey);
    this.world?.dispose();
    this.cart?.dispose();
    this.clearGhosts();
    this.clearRead();
    this.still.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.host.innerHTML = '';
  }

  // The range or the short game area. Plays like a hole that never ends: leave when you're done.
  practiceArea(hole: Hole, drill: Omit<Drill, 'at'>) {
    this.clearHold();
    // the range, the short game, the Daily Shot, the Ace Pot, the targets, the long drive and the playoff's shot all
    // swing the club's way (Nov 30)
    this.clubSwing ??= CLUB_SWING;
    this.drill = { ...drill, at: 0 };
    void this.play(hole, 1, { strokes: 0, par: 0 }, { of: 1 });
  }

  // A replay (src/screens/replay.ts): the golfer lines up and swings, and the ball flies the saved frames. Call it once
  // the practice area is ready to aim.
  playScripted(club: ClubId, power: number, aim: number, r: Result) {
    if (this.mode !== 'aim') return false;
    this.club = club;
    this.aim = aim;
    this.power = power;
    this.scripted = r;
    this.swing(0, 'start');
    return true;
  }
  get ready() {
    return this.mode === 'aim';
  }
  // someone else's go, for people watching (the North Pole's playoff): their golfer over the ball where it lies. Call it
  // when ready, then playScripted
  showPlayer(avatar: Avatar, name: string, at: V2, aim: number, club: ClubId) {
    if (this.mode !== 'aim' || !this.drill) return;
    this.scene.remove(this.golfer.group);
    this.golfer.dispose();
    this.gear = specOf(avatar);
    this.golfer = new Golfer(this.gear);
    this.scene.add(this.golfer.group);
    this.dressBall();
    this.drill.stations = [{ name, at: { ...at } }];
    this.drill.at = 0;
    this.pos = { ...at };
    this.placeBall();
    this.toAim();
    this.setClub(club);
    this.golfer.setPose('address');
    this.aim = aim;
    const el = this.overlay.querySelector('[data-station-name]');
    if (el) el.textContent = name;
    this.snapCamera();
  }

  // ---------- the Target Range's rings, and the burst when a ball scores in one ----------
  private ringLine(center: V2, r: number, color: number, width: number) {
    const steps = 72;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = center.x + Math.sin(a) * r;
      const y = center.y + Math.cos(a) * r;
      pts.push(w3(x, y, heightAt(this.hole, x, y) + 0.1));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), steps * 2, width, 6, true), new THREE.MeshBasicMaterial({ color, fog: false }));
    tube.renderOrder = 2;
    return tube;
  }
  private drawRings(t: { center: V2; r: number[]; color: number }) {
    if (!this.world) return;
    // the inner ring bold, the middle white, the outer the target's colour again
    t.r.forEach((r, i) => this.world!.root.add(this.ringLine(t.center, r, i === 1 ? 0xffffff : t.color, i === 0 ? 0.55 : 0.32)));
  }
  private drawNet(n: NonNullable<Drill['net']>) {
    if (!this.world) return;
    const g = heightAt(this.hole, n.x, n.y);
    const w = n.x1 - n.x0;
    // the netting: dark and see-through, with the window cut out of it (left, right and above the window)
    const mat = new THREE.MeshBasicMaterial({ color: 0x14201a, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
    const panel = (x0: number, x1: number, z0: number, z1: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
      m.position.copy(w3((x0 + x1) / 2, n.y, g + (z0 + z1) / 2));
      this.world!.root.add(m);
    };
    panel(n.x0, n.x - n.half, 0, n.top);
    panel(n.x + n.half, n.x1, 0, n.top);
    panel(n.x - n.half, n.x + n.half, n.h, n.top);
    // posts at the ends and every 40 or so
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6 });
    const posts = Math.max(2, Math.round(w / 40) + 1);
    for (let i = 0; i < posts; i++) {
      const x = n.x0 + (w * i) / (posts - 1);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, n.top + 2, 8), postMat);
      p.position.copy(w3(x, n.y, heightAt(this.hole, x, n.y) + (n.top + 2) / 2));
      this.world.root.add(p);
    }
    // the window: a glowing gold frame with a faint fill, and its name over it
    const corners = [
      [n.x - n.half, 0],
      [n.x - n.half, n.h],
      [n.x + n.half, n.h],
      [n.x + n.half, 0],
    ].map(([x, z]) => w3(x, n.y - 0.3, g + z));
    const frame = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(corners, false, 'catmullrom', 0), 48, 0.6, 6, false), new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(n.half * 2, n.h), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    fill.position.copy(w3(n.x, n.y - 0.2, g + n.h / 2));
    const [label, sub] = n.label.split('|');
    const tag = nameTag(label, sub ?? '');
    tag.position.copy(w3(n.x, n.y, g + n.h + 5));
    this.world.root.add(frame, fill, tag);
  }
  private bursts: { o: THREE.Mesh; t0: number; r: number }[] = [];
  // a ball scored: a flat ring of light swells out from the ring it landed in and fades, twice
  burst(center: V2, r: number, color: number) {
    if (!this.world) return;
    const z = heightAt(this.hole, center.x, center.y) + 0.3;
    for (let k = 0; k < 2; k++) {
      const o = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false, depthWrite: false }));
      o.rotation.x = -Math.PI / 2;
      o.position.copy(w3(center.x, center.y, z));
      o.renderOrder = 3;
      this.world.root.add(o);
      this.bursts.push({ o, t0: performance.now() + k * 260, r });
    }
  }
  private stepBursts(now: number) {
    this.bursts = this.bursts.filter((b) => {
      const k = (now - b.t0) / 900;
      if (k < 0) return true;
      if (k >= 1) {
        b.o.parent?.remove(b.o);
        b.o.geometry.dispose();
        (b.o.material as THREE.Material).dispose();
        return false;
      }
      const s = b.r * (0.6 + 1.4 * k);
      b.o.scale.set(s, s, s);
      (b.o.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k);
      return true;
    });
  }

  // ---------- the day's best, marked on the ground (Mark) ----------
  private markObjs: THREE.Object3D[] = [];
  setMark(m: Mark | null) {
    for (const o of this.markObjs) {
      o.parent?.remove(o);
      o.traverse((x) => {
        const mesh = x as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | undefined;
        mat?.dispose();
      });
    }
    this.markObjs = [];
    if (this.drill) this.drill.mark = m;
    if (!m || !this.world || m.r <= 0) return;
    const ring = m.kind === 'ring';
    const steps = ring ? 64 : 48;
    const span = ring ? Math.PI * 2 : 0.5; // the tape runs about 14 degrees either side of the line
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = ring ? (i / steps) * span : (m.aim ?? 0) - span / 2 + (i / steps) * span;
      const x = m.center.x + Math.sin(a) * m.r;
      const y = m.center.y + Math.cos(a) * m.r;
      pts.push(w3(x, y, heightAt(this.hole, x, y) + 0.12));
    }
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, ring), steps * 2, ring ? 0.12 : 1, 6, ring),
      new THREE.MeshBasicMaterial({ color: ring ? 0xffd23f : 0xffffff, fog: false }),
    );
    tube.renderOrder = 2;
    // the tape's posts, so it reads from the tee 300 yards back
    if (!ring)
      for (const a of [(m.aim ?? 0) - span / 2, (m.aim ?? 0) + span / 2]) {
        const x = m.center.x + Math.sin(a) * m.r;
        const y = m.center.y + Math.cos(a) * m.r;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 9, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
        post.position.copy(w3(x, y, heightAt(this.hole, x, y) + 4.5));
        this.world.root.add(post);
        this.markObjs.push(post);
      }
    // the tag: over the middle of the tape; for the ring, off to the side of the pin as you look at it (well clear of
    // the flagstick), low to the ground
    const from = this.drill?.stations[this.drill.at]?.at ?? this.hole.tee;
    const a = ring ? Math.atan2(from.x - m.center.x, from.y - m.center.y) + Math.PI / 2 : (m.aim ?? 0);
    const off = ring ? m.r + 9 : m.r;
    const tx = m.center.x + Math.sin(a) * off;
    const ty = m.center.y + Math.cos(a) * off;
    const tag = nameTag(m.label, m.sub);
    tag.position.copy(w3(tx, ty, heightAt(this.hole, tx, ty) + (ring ? 0.6 : 6)));
    this.world.root.add(tube, tag);
    this.markObjs.push(tube, tag);
  }

  // ---------- the Committee's preview controls (src/screens/previewControls.ts) ----------
  // wind and pin to play the next hole started with (null: the day's own)
  lab: { wind?: { mph: number; toward: number } | null; pin?: number | null } = {};
  private openControls: (() => void) | null = null;
  private lastShot: { pos: V2; strokes: number } | null = null;
  private dropping = false;
  // a Controls button beside Holes
  setControls(open: () => void) {
    this.openControls = open;
  }
  // what the controls need to show
  labState() {
    return { hole: this.hole, wind: this.wind, canAct: this.mode === 'aim', canRetake: this.mode === 'aim' && !!this.lastShot, drink: this.drink?.kind ?? null };
  }
  // any drink, now: for the rest of the hole (the fireball: one swing)
  pourNow(kind: Drink | null) {
    this.drink = kind ? { kind, shots: drinksOn(this.hole?.id ?? '')[kind].swings ?? HOLE_LONG } : null;
    this.showDrink();
    if (this.mode === 'aim') this.toAim();
  }
  // put the ball back where the last shot was played from, and take the stroke off
  retake() {
    if (this.mode !== 'aim' || !this.lastShot) return;
    this.pos = { ...this.lastShot.pos };
    this.strokes = this.lastShot.strokes;
    this.lastShot = null;
    const el = this.overlay.querySelector('[data-strokes]');
    if (el) el.textContent = String(this.strokes);
    this.placeBall();
    this.toAim();
  }
  // the next tap on the map drops the ball there
  dropOnMap() {
    if (this.mode !== 'aim') return;
    this.dropping = true;
    this.callout('Tap the map', 'The ball drops where you tap', 2600);
    this.overlay.querySelector('.g3-mini')?.classList.add('dropping');
  }
  private dropAt(e: PointerEvent) {
    const c = this.overlay.querySelector('.g3-mini') as HTMLCanvasElement | null;
    if (!c || !this.dropping) return;
    e.stopPropagation();
    e.preventDefault();
    this.dropping = false;
    c.classList.remove('dropping');
    const r = c.getBoundingClientRect();
    const { x0, y0, x1, y1 } = this.hole.bounds;
    const s = Math.min((c.width - 12) / (x1 - x0), (c.height - 12) / (y1 - y0));
    const ox = (c.width - (x1 - x0) * s) / 2, oy = (c.height - (y1 - y0) * s) / 2;
    const cx = ((e.clientX - r.left) / r.width) * c.width, cy = ((e.clientY - r.top) / r.height) * c.height;
    const p = { x: x0 + (cx - ox) / s, y: y0 + (c.height - oy - cy) / s };
    if (this.mode !== 'aim' || !inPoly(p, this.hole.border) || wetIn(this.hole, p)) return this.callout('Not there', 'Pick a dry spot inside the hole', 1600);
    this.pos = p;
    this.lastShot = null;
    this.placeBall();
    this.toAim();
  }

  setHoleMenu(names: string[], pick: (i: number) => void) {
    this.menu = { names, pick };
  }

  // Plays one hole to completion. The beverage cart may stop by on the tee.
  // opts.strokes: a card picked up mid-hole keeps the strokes already played on it, and opts.from puts the ball back where
  // it lay (with the tee shot's resting spot), or it starts again from the tee when the device didn't keep that
  play(
    hole: Hole,
    number: number,
    total: { strokes: number; par: number },
    opts: { cart?: Visit; of?: number; strokes?: number; cooler?: boolean; from?: { pos: V2; spot: V2 | null } } = {},
  ): Promise<HoleResult> {
    this.clearGhostBall();
    this.showcaseAnim = [];
    this.holesInRound = opts.of ?? this.holesInRound;
    // a drink lasts the hole it was poured on
    if (this.drink && this.drink.shots >= HOLE_LONG) this.drink = null;
    this.clearRead();
    this.replay = null;
    this.closeUntil = 0;
    this.holedFrames = null;
    if (this.world) {
      // the next hole draws with the same shaders: hold on to them, or the phone builds every one again (Dec 27)
      for (const p of (this.renderer.info.programs ?? []) as unknown as { usedTimes: number }[])
        if (!this.kept.has(p)) {
          this.kept.add(p);
          p.usedTimes++;
        }
      this.scene.remove(this.world.root);
      this.world.dispose();
      // three.js sends a shape to the graphics chip at most once a frame, and goes by this number. A shape the last hole and
      // this one share (an animal's body, a clump of leaves) was let go just now, and would be taken for still there: the
      // zebras on the safari were only eyes from the second hole on (Jan 2)
      this.renderer.info.render.frame++;
    }
    this.cart?.dispose();
    this.cart = null;
    // today's pin and wind, the same for every member
    const calm = { pin: hole.cup, mph: 0, toward: 0, accel: { x: 0, y: 0 } };
    // no wind on the felt: mini golf putts never leave the ground
    this.wind = this.drill ? (this.drill.wind ?? calm) : hole.putterOnly ? calm : conditionsFor(hole, todayInGameTz());
    // the Committee's preview can set its own wind and pin (see lab)
    if (this.lab.wind) {
      const { mph, toward } = this.lab.wind;
      this.wind = { pin: this.wind.pin, mph, toward, accel: { x: Math.sin(toward) * mph * WIND_PER_MPH, y: Math.cos(toward) * mph * WIND_PER_MPH } };
    }
    if (this.lab.pin != null && hole.pins?.[this.lab.pin]) this.wind = { ...this.wind, pin: hole.pins[this.lab.pin] };
    this.dayWind = this.wind;
    hole = withPin(hole, this.wind);
    // real ball flight (flight.ts): a course says for itself; every other game plays it from Dec 27
    if (!hole.flight) hole = { ...hole, flight: todayInGameTz() >= FLIGHT_FROM ? 'real' : 'classic' };
    this.hole = hole;
    this.number = number;
    this.hd = hdFor(hole);
    const look = this.lookOf(hole);
    if (this.look !== look || this.hdLook !== this.hd) this.setLook(look);
    if (this.hdSky) this.hdBlow.value.set(this.wind.accel.x * 0.4 || 0.6, -this.wind.accel.y * 0.4 || 0.3);
    // the clouds too, a little quicker on a breezy day
    if (this.hdSky && this.wind.mph) this.hdSky.u.uDrift.value.set(Math.sin(this.wind.toward), -Math.cos(this.wind.toward)).multiplyScalar(0.0005 + 0.00015 * this.wind.mph);
    this.world = buildWorld(hole, number, this.hdSky ? this.hdScene() : undefined);
    this.scene.add(this.world.root);
    window.dispatchEvent(new Event('g3:built'));
    this.firstFrame = true;
    this.markObjs = [];
    if (this.drill?.mark) this.setMark(this.drill.mark);
    for (const t of this.drill?.rings ?? []) this.drawRings(t);
    if (this.drill?.net) this.drawNet(this.drill.net);
    // the flag streams the way the wind blows
    const pin = this.world.root.getObjectByName('pin');
    if (pin && this.wind.mph) pin.rotation.y = Math.PI / 2 - this.wind.toward;
    this.faded.clear();
    this.clock = 0;
    this.strokes = opts.strokes ?? 0;
    this.spot = undefined;
    this.practice = !!this.drill;
    this.zones = new Set();
    this.pos = this.drill ? { ...this.drill.stations[this.drill.at].at } : { ...hole.tee };
    if (opts.from && this.strokes > 0 && !this.drill && inPoly(opts.from.pos, hole.border)) {
      this.pos = { ...opts.from.pos };
      this.spot = opts.from.spot ? { ...opts.from.spot } : null;
    }
    // off the tee, the hole's own line; from anywhere else (a practice station, the Daily Shot's approach) at the pin
    const offTee = this.pos.x !== hole.tee.x || this.pos.y !== hole.tee.y;
    this.aim = offTee ? Math.atan2(hole.cup.x - this.pos.x, hole.cup.y - this.pos.y) : hole.aim;
    this.power = 0;
    this.shot = null;
    this.setView('play');
    this.trailPts = [];
    this.drawTrail();
    this.placeBall();
    this.sharpen(!!hole.tour);
    // the Caldera challenge's last days: a storm over the volcano (see tempestOn)
    const tempest = tempestOn(hole);
    this.fitShadows();
    this.petalsFor(hole);
    this.snowFor(hole);
    this.rainFor(hole, tempest);
    // clear air on the long drive's summit, and a camera that sees to the peaks beyond the lake (the run alone is longer
    // than it usually reaches)
    this.camera.far = hole.summit ? 9000 : 2600;
    this.camera.updateProjectionMatrix();
    if (hole.summit && this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = 1600;
      this.scene.fog.far = 9500;
    }
    this.hud(total);
    this.setStrokes();
    this.miniBase = null;
    this.placeGhosts();
    const diff = total.strokes - total.par;
    const mood = total.par && diff < 0 ? 'hot' : diff > 2 ? 'cold' : 'even';
    if (opts.cart && !hole.noCart && !hole.putterOnly)
      this.cart = opts.cart === 'reginald' ? new ReginaldTray(this.scene, hole, (k, said) => this.order(k, said), mood) : new CartGirl(this.scene, hole, (k, said) => this.order(k, said), opts.cart === 'shots', mood);
    // the 1st tee's cooler (Nov 20): there for whoever finds it, never offered
    this.cooler = null;
    if (opts.cooler && !opts.cart && !hole.noCart && !hole.putterOnly && this.world) this.placeCooler();
    // the après-ski deck (Nov 22): tap it between shots, once a hole, and Reginald brings the tray
    this.apres = null;
    if (hole.apres && !hole.putterOnly && this.world) {
      const hit = new THREE.Mesh(new THREE.SphereGeometry(16, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.copy(w3(hole.apres.x, hole.apres.y, heightAt(hole, hole.apres.x, hole.apres.y) + 4));
      hit.name = 'apres-hit';
      this.world.root.add(hit);
      this.apres = hit;
    }
    this.startFlyover();
    // the practice areas skip the flyover and get straight to it
    if (this.drill) this.endFlyover();
    return new Promise((res) => (this.resolve = res));
  }

  // ---------- setup ----------

  private skyMesh(scale = 1, colors = ['#6fa3d0', '#bcd5e8', '#f1ecdc']) {
    const geo = new THREE.SphereGeometry(2000 * scale, 32, 16);
    const col: number[] = [];
    const top = new THREE.Color(colors[0]);
    const mid = new THREE.Color(colors[1]);
    const low = new THREE.Color(colors[2]);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = p.getY(i) / (2000 * scale);
      const c = k > 0.2 ? mid.clone().lerp(top, Math.min(1, (k - 0.2) / 0.6)) : low.clone().lerp(mid, Math.max(0, k / 0.2));
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  }

  private sky() {
    const day = this.skyMesh();
    const sun = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }));
    sun.position.set(-900, 700, 1200);
    // night: a purple dusk at the horizon going to black, a big low moon up ahead with a halo, and stars
    const night = this.skyMesh(1, ['#05030b', '#1c1033', '#3d2452']);
    const moon = new THREE.Group();
    moon.add(new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), new THREE.MeshBasicMaterial({ color: '#f3edd6', fog: false })));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('#d9d2ff'), transparent: true, opacity: 0.55, fog: false, depthWrite: false }));
    halo.scale.setScalar(420);
    moon.add(halo);
    moon.position.set(-380, 420, -1500);
    const n = 500;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = 0.12 + Math.random() * 0.85;
      pos.set([Math.cos(a) * 1800 * Math.cos(up), 1800 * Math.sin(up), Math.sin(a) * 1800 * Math.cos(up)], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }));
    // links: a low grey sky, the sun a pale disc behind the cloud. Desert: a hard blue sky, a white-hot sun
    const links = this.skyMesh(1, ['#7f8f9c', '#aab5bc', '#d9dcd6']);
    const pale = new THREE.Mesh(new THREE.SphereGeometry(46, 16, 10), new THREE.MeshBasicMaterial({ color: '#e9e6da', fog: false, transparent: true, opacity: 0.55 }));
    pale.position.set(-900, 620, 1200);
    const desert = this.skyMesh(1, ['#2f7fcf', '#8fc1e8', '#f1dcb4']);
    const hot = new THREE.Mesh(new THREE.SphereGeometry(44, 16, 10), new THREE.MeshBasicMaterial({ color: '#fffbea', fog: false }));
    hot.position.set(-700, 900, 1100);
    // autumn: a crisp blue October sky warming to gold at the horizon, the sun low and amber
    const autumn = this.skyMesh(1, ['#4f86c0', '#9fc0de', '#efd9b0']);
    const low = new THREE.Mesh(new THREE.SphereGeometry(42, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffe3b0', fog: false }));
    low.position.set(-1000, 420, 1100);
    // the coast: deep Pacific blue overhead going to peach at the horizon, and a big warm sun low over the water
    // with a glow round it
    const coastal = this.skyMesh(1, ['#3474ac', '#a6cbe0', '#ffcc8e']);
    const evening = new THREE.Group();
    evening.add(new THREE.Mesh(new THREE.SphereGeometry(50, 20, 12), new THREE.MeshBasicMaterial({ color: '#fff0c8', fog: false })));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('#ffd08a'), transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
    glow.scale.setScalar(620);
    evening.add(glow);
    evening.position.set(1250, 230, -900);
    // storm: heavy grey overhead, a little paler at the horizon, no sun
    const storm = this.skyMesh(1, ['#6c7378', '#9aa2a6', '#c3c7c4']);
    // tempest: black overhead, bruised grey lower down, the volcano's red glow along the horizon
    const tempest = this.skyMesh(1, ['#474c57', '#6c717d', '#86685f']);
    this.skies = { day: [day, sun], night: [night, moon, stars], links: [links, pale], desert: [desert, hot], autumn: [autumn, low], coastal: [coastal, evening], storm: [storm], tempest: [tempest] };
    // each look kit's sky, and its sun with a glow if it has one
    for (const [k, kit] of Object.entries(KITS)) this.skies[k] = this.kitSky(kit);
    for (const o of Object.values(this.skies).flat()) this.scene.add(o);
    this.setLook('day');
  }

  private kitSky(kit: Kit) {
    const objs: THREE.Object3D[] = [this.skyMesh(1, kit.skyColors)];
    if (kit.sun) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(kit.sun.size, 20, 12), new THREE.MeshBasicMaterial({ color: kit.sun.color, fog: false })));
      if (kit.sun.glow) {
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(kit.sun.glow), transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
        halo.scale.setScalar(kit.sun.size * 12);
        g.add(halo);
      }
      g.position.set(...kit.sun.at);
      objs.push(g);
    }
    return objs;
  }

  // Sky, light and fog for the country the hole is in. The haunted mini golf is played by moonlight: cold blue light,
  // a purple fog close in, no clouds, bats not birds. Links: soft grey light and sea haze. Desert: hard warm light.
  private lookOf(hole: Hole): Look {
    return tempestOn(hole) ? 'tempest' : hole.theme && KITS[hole.theme] ? (KITS[`${hole.theme}@night`] && nightFor(hole) ? `${hole.theme}@night` : hole.theme) : hole.theme === 'haunted' ? 'night' : hole.theme === 'links' ? 'links' : hole.theme === 'desert' ? 'desert' : hole.theme === 'autumn' ? (hole.wet ? 'storm' : 'autumn') : hole.theme === 'coastal' ? 'coastal' : 'day';
  }

  // ---------- the realistic look (hd/) ----------
  private hd = false;
  private hdLook: boolean | null = null; // the look as last set was the realistic one
  private hdSky: { u: SkyUniforms; dome: THREE.Mesh; env: THREE.WebGLRenderTarget } | null = null;
  private hdBlow = { value: new THREE.Vector2(0.6, 0.3) };
  private plainEnv: THREE.Texture | null = null;
  private hdScene = (): HdScene => ({ sky: this.hdSky!.u, fog: this.scene.fog as THREE.Fog, reach: this.hdReach, blow: this.hdBlow });
  private hdReach = { value: new THREE.Vector2(420, 1300) };

  private setHdSky(look: Look, L: (typeof LOOKS)[Look]) {
    if (this.hdSky) {
      this.scene.remove(this.hdSky.dome);
      this.hdSky.dome.geometry.dispose();
      (this.hdSky.dome.material as THREE.Material).dispose();
      this.hdSky.env.dispose();
      this.hdSky = null;
    }
    this.plainEnv ??= this.scene.environment;
    this.scene.environment = this.plainEnv;
    this.renderer.toneMappingExposure = 1.08;
    if (!this.hd) return;
    const kit = KITS[look];
    const colors = kit?.skyColors ?? SKIES[look] ?? SKIES.day;
    // the painted sun, and the light comes from it (never so low that the course is all shadow)
    const seen = kit?.sun?.at ?? SUNS[look];
    const at = new THREE.Vector3(...(seen ?? SUNS.day!)).normalize();
    const cover = look === 'storm' || look === 'tempest' ? 1.5 : look === 'links' ? 1.15 : look === 'desert' || look === 'canyon' ? 0.3 : kit && !kit.clouds ? 0.35 : 0.72;
    const u = skyUniforms({ top: colors[0], mid: colors[1], low: L.fog, sun: at, sunColor: kit?.sun?.color ?? L.sunColor, clouds: this.night || kit?.stars || look.endsWith('@night') ? 0.2 : cover, glow: seen ? 1 : 0 });
    const dome = skyDome(u);
    this.scene.add(dome);
    const env = skyEnvironment(this.renderer, u, new THREE.Color(L.ground).multiplyScalar(0.5));
    this.scene.environment = env.texture;
    this.hdSky = { u, dome, env };
    // the old painted sky and its puffs step aside (the moon and the stars stay)
    this.skies[look]?.forEach((o, i) => (o.visible = i > 0 && !seen));
    this.clouds.forEach((c) => (c.visible = false));
    // less flat fill, more sun: shape comes from the light
    this.hemi.intensity = L.hemi * 0.42;
    this.sun.intensity = L.sun * 1.3;
    this.scene.environmentIntensity = L.env * 0.62;
    const flat = Math.hypot(at.x, at.z) || 1;
    const up = Math.min(0.95, Math.max(0.5, at.y / flat));
    this.hdSun.set(at.x / flat, up, at.z / flat).normalize();
  }
  private hdSun = new THREE.Vector3(-0.45, 0.68, 0.58);

  // Sharp shadows where you're looking: the sun's shadow map covers the ground round the camera's subject and moves with
  // it, in whole texels so edges don't crawl
  private hdShadows() {
    const c = this.sun.shadow.camera;
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const gy = this.ball.position.y;
    const high = Math.max(0, this.camera.position.y - gy);
    const r = [110, 165, 250, 380][high < 30 ? 0 : high < 60 ? 1 : high < 110 ? 2 : 3];
    const f = Math.hypot(dir.x, dir.z) || 1;
    const at = this.camera.position.clone().add(new THREE.Vector3((dir.x / f) * r * 0.7, 0, (dir.z / f) * r * 0.7));
    const texel = (2 * r) / this.sun.shadow.mapSize.x;
    // snap across the light's own axes
    const right = new THREE.Vector3(0, 1, 0).cross(this.hdSun).normalize();
    const upv = this.hdSun.clone().cross(right);
    const a = Math.round(at.dot(right) / texel) * texel;
    const b = Math.round(at.dot(upv) / texel) * texel;
    const d = at.dot(this.hdSun);
    at.set(0, 0, 0).addScaledVector(right, a).addScaledVector(upv, b).addScaledVector(this.hdSun, d);
    this.sun.target.position.copy(at);
    this.sun.position.copy(at).addScaledVector(this.hdSun, 700);
    if (c.right !== r) {
      c.left = c.bottom = -r;
      c.right = c.top = r;
      c.near = 10;
      c.far = 1500;
      c.updateProjectionMatrix();
      this.sun.shadow.normalBias = r * 0.0022;
    }
  }

  private setLook(look: Look) {
    // a kit made after the engine started (a member's world): its sky is made the first time it's needed
    if (!this.skies[look] && KITS[look]) {
      this.skies[look] = this.kitSky(KITS[look]);
      for (const o of this.skies[look]) this.scene.add(o);
    }
    this.look = look;
    this.night = look === 'night';
    for (const [k, objs] of Object.entries(this.skies)) objs.forEach((o) => (o.visible = k === look));
    this.clouds.forEach((c) => (c.visible = look === 'day' || look === 'links' || look === 'autumn' || look === 'coastal' || look === 'storm' || !!KITS[look]?.clouds));
    // a member's world under the stars
    if (KITS[look]?.stars) this.skies.night[2].visible = true;
    const L = LOOKS[look] ?? KITS[look]?.light ?? LOOKS.day;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemi;
    this.sun.color.set(L.sunColor);
    this.sun.intensity = L.sun;
    this.scene.fog = new THREE.Fog(L.fog, L.near, L.far);
    this.scene.environmentIntensity = L.env;
    this.hdLook = this.hd;
    this.setHdSky(look, L);
  }

  // Tour courses draw at the phone's full resolution, with finer shadows. The frame-rate guard in the loop still
  // steps the resolution down on a phone that can't keep up.
  private sharp: boolean | null = null;
  private sharpen(on: boolean) {
    if (this.sharp === on) return;
    this.sharp = on;
    // phones and tablets (a touch screen) get the standard shadow detail and never more than 2x resolution: the extra
    // is hard to see on a small screen and costs their graphics chips dearly
    this.baseRatio = Math.min(window.devicePixelRatio, on && !this.touch ? 3 : 2);
    this.renderer.setPixelRatio(this.ratioNow());
    const size = on && !this.touch ? 4096 : 2048;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.resize();
  }

  // How much this device is asked to draw, in steps: 0 everything; 1 and 2 thin the grass; each one after that softens the
  // picture by half a point. It's remembered, so a phone that needs step 2 starts there, not with ten choppy seconds on
  // every hole while it finds out again (Jan 2, Robbie: "Game play is very slow right now").
  private baseRatio = Math.min(window.devicePixelRatio, 2);
  private ratioNow = () => Math.max(Math.min(1, this.baseRatio), this.baseRatio - 0.5 * Math.max(0, ease.step - 2));
  private easedFrom?: { step: number; avg: number }; // where it was before it was eased off, until that's seen to work
  private capped = false; // nothing more to gain this visit
  private setEase(step: number) {
    ease.step = step;
    hdQuality.level = Math.max(0, 2 - step) as 0 | 1 | 2;
    this.slow = this.smooth = 0;
    if (this.renderer.getPixelRatio() === this.ratioNow()) return;
    this.renderer.setPixelRatio(this.ratioNow());
    this.resize();
  }

  private fitShadows() {
    if (this.hdSky) {
      this.sun.shadow.camera.right = 0; // fitted afresh as the camera moves (hdShadows)
      return;
    }
    this.sun.shadow.normalBias = 0.5;
    const { x0, y0, x1, y1 } = this.hole.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const r = Math.hypot(x1 - x0, y1 - y0) / 2 + 20;
    this.sun.position.set(cx - 170, 260, -cy + 220);
    this.sun.target.position.set(cx, 0, -cy);
    const c = this.sun.shadow.camera;
    c.left = -r;
    c.right = r;
    c.top = r;
    c.bottom = -r;
    c.near = 10;
    c.far = 900;
    c.updateProjectionMatrix();
  }

  private petalsFor(h: Hole) {
    if (this.petals) {
      this.scene.remove(this.petals);
      this.petals.geometry.dispose();
      this.petals = null;
    }
    const blooms = h.decor.filter((d) => d.kind === 'azalea');
    const n = blooms.length ? 260 : 80;
    const arr = new Float32Array(n * 3);
    const { x0, y0, x1, y1 } = h.bounds;
    for (let i = 0; i < n; i++) {
      arr[i * 3] = x0 + Math.random() * (x1 - x0);
      arr[i * 3 + 1] = Math.random() * 24;
      arr[i * 3 + 2] = -(y0 + Math.random() * (y1 - y0));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    this.petals = new THREE.Points(geo, new THREE.PointsMaterial({ color: blooms.length ? '#f4a7c3' : '#fff6d8', size: blooms.length ? 0.5 : 0.3, transparent: true, opacity: 0.85 }));
    this.scene.add(this.petals);
  }

  // Rain on a wet day: streaks falling in a box that travels with the camera, so it's always raining where you look
  private rain: THREE.LineSegments | null = null;
  private snow: THREE.Points | null = null;

  // Something drifting down round the camera (a look kit's drift: autumn leaves, snow), blown by the day's wind
  private snowFor(h: Hole) {
    if (this.snow) {
      this.scene.remove(this.snow);
      this.snow.geometry.dispose();
      this.snow = null;
    }
    const base = h.theme ? KITS[h.theme]?.drift : undefined;
    if (!base) return;
    // the day's snowfall on the mountain (snowfall.ts): more of it, bigger and faster on a heavy day
    const fx = this.dayWind?.snow ? SNOW_LOOK[this.dayWind.snow] : null;
    const d = fx ? { ...base, count: Math.round(base.count * fx.count), size: base.size * fx.size, fall: base.fall * fx.fall } : base;
    // and the fog closes in with it
    if (fx && this.scene.fog instanceof THREE.Fog) {
      const L = (this.look && (LOOKS[this.look as keyof typeof LOOKS] ?? KITS[this.look]?.light)) || LOOKS.day;
      this.scene.fog.near = L.near * fx.near;
      this.scene.fog.far = L.far * fx.far;
      this.scene.fog.color.set(fx.fogColor ?? L.fog);
    }
    const arr = new Float32Array(d.count * 3);
    const col = new Float32Array(d.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < d.count; i++) {
      arr.set([(Math.random() - 0.5) * 160, Math.random() * 70, (Math.random() - 0.5) * 160], i * 3);
      c.set(d.colors[i % d.colors.length]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.snow = new THREE.Points(geo, new THREE.PointsMaterial({ size: d.size, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
    this.snow.userData.fall = d.fall;
    this.snow.frustumCulled = false;
    this.scene.add(this.snow);
  }
  private rainHeavy = false;
  private rainSoft = false;
  private rainFor(h: Hole, tempest = false) {
    if (this.rain) {
      this.scene.remove(this.rain);
      this.rain.geometry.dispose();
      this.rain = null;
    }
    this.rainHeavy = tempest;
    this.rainSoft = !tempest && !h.wet && !!h.drizzle;
    if (!h.wet && !tempest && !h.drizzle) return;
    // a tempest: light rain at a slant, there without getting in the way. A soft day: a fine, slow drizzle
    const soft = this.rainSoft;
    const n = tempest ? 600 : soft ? 320 : 900;
    const slant = tempest ? 0.6 : soft ? 0.12 : 0.25;
    const len = soft ? 1.1 : 2.4;
    const arr = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 120;
      const y = Math.random() * 60;
      const z = (Math.random() - 0.5) * 120;
      arr.set([x, y, z, x + slant, y - len, z], i * 6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: tempest ? '#c6ccd8' : '#dfe7ec', transparent: true, opacity: tempest ? 0.2 : soft ? 0.3 : 0.45 }));
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
  }

  // Lightning in a tempest: every 15 to 35 seconds the sky brightens in a soft flicker, and the thunder follows a
  // moment later. Only the light changes; it's for looking at.
  private nextBolt = 6;
  private bolt = -1;
  private lightning(dt: number) {
    if (this.look !== 'tempest') return;
    this.nextBolt -= dt;
    if (this.nextBolt <= 0) {
      this.nextBolt = 15 + Math.random() * 20;
      this.bolt = 0;
      window.setTimeout(() => sfx('thunder'), 300 + Math.random() * 1400);
    }
    const L = LOOKS.tempest;
    if (this.bolt < 0) return;
    this.bolt += dt;
    // a soft flicker: brighter, a dip, brighter again, then gone
    const t = this.bolt;
    const on = t < 0.08 || (t > 0.16 && t < 0.3);
    this.hemi.intensity = on ? 2 : L.hemi;
    this.sun.intensity = on ? 1.8 : L.sun;
    (this.scene.fog as THREE.Fog).color.set(on ? '#8d93a0' : L.fog);
    if (t > 0.35) {
      this.bolt = -1;
      this.hemi.intensity = L.hemi;
      this.sun.intensity = L.sun;
      (this.scene.fog as THREE.Fog).color.set(L.fog);
    }
  }

  private resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.still.end(); // its picture is the old size
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 66 : 52;
    this.camera.updateProjectionMatrix();
    this.fitHud();
  }

  // The wind pill and the green read sit just under the hole's title, however many lines the title wraps to on a
  // narrow phone (--hud-top; the stylesheet's 76px until it's measured)
  private canvasDown: () => boolean = () => false; // shuts the menu, the bag and the tip; true if one was open
  private fitHud() {
    const title = this.overlay?.querySelector('.g3-title');
    if (!title) return;
    const below = Math.round(title.getBoundingClientRect().bottom - this.overlay.getBoundingClientRect().top + 8);
    this.overlay.style.setProperty('--hud-top', `${Math.max(below, 70)}px`);
  }

  // ---------- HUD ----------

  private hud(total: { strokes: number; par: number }) {
    const h = this.hole;
    const diff = total.strokes - total.par;
    // tour courses tuck the strike ball up out of the thumb's way, on the far side from the hand you hit with
    this.overlay.classList.toggle('tour', !!h.tour);
    this.overlay.classList.toggle('lefty', this.golfer.spec.hand === 'left');
    // the HUD takes on the course's colours
    this.overlay.dataset.theme = h.theme ?? '';
    this.overlay.innerHTML = `
      <div class="g3-focus" data-focus aria-hidden="true"></div>
      <div class="g3-flash" data-flash aria-hidden="true"></div>
      <div class="g3-top">
        <div class="g3-left"><button class="g3-menu" data-menu aria-label="Menu" aria-expanded="false"><i></i><i></i><i></i></button><div class="g3-sheet" data-sheet hidden><button class="g3-pill" data-quit>${this.leaveText || 'Leave'}</button><button class="g3-pill g3-help" data-help >How to play</button>${this.menu ? '<button class="g3-pill" data-holes>Holes</button>' : ''}${this.drill ? '' : '<button class="g3-pill" data-practice aria-pressed="false" hidden>Practice swings</button><button class="g3-pill" data-flyover>Flyover</button>'}${this.openControls ? '<button class="g3-pill g3-controls" data-controls>Controls</button>' : ''}</div></div>
        ${
          this.drill
            ? `<div class="g3-title"><small>${this.drill.eyebrow ?? 'Practice facility'}</small><b>${this.drill.title}</b><span><em data-station-name>${this.drill.stations[this.drill.at].name}</em>${this.drill.stations.length > 1 ? ' · <i data-dist></i>' : ''}</span></div>
        <div class="g3-score"><small>Shots</small><b data-shots>0</b><span></span></div>`
            : `<div class="g3-title"><small>${this.holesInRound > 1 ? `Hole ${this.number} · ` : ''}Par ${h.par}</small><b>${h.name}</b></div>
        <div class="g3-dist"><b data-dist></b><span data-rise></span></div>
        <div class="g3-score">${this.holesInRound > 1 ? `<small>Score</small><b>${diff === 0 ? 'E' : diff > 0 ? `+${diff}` : `−${-diff}`}</b>` : '<small>Shots</small><b data-strokes>0</b>'}<span data-shot-no></span></div>`
        }
      </div>
      <canvas class="g3-mini" width="264" height="336" aria-hidden="true"></canvas>
      <div class="g3-drink" data-drink hidden></div>
      <div class="g3-power" aria-hidden="true"><i data-power></i></div>
      <div class="g3-strike" data-strike hidden>
        <small class="t">Top</small><small class="l">Draw</small>
        <div class="g3-ball" data-ball role="slider" aria-label="Strike point: spin and shape" tabindex="0"><i data-dot></i></div>
        <small class="r">Fade</small><small class="b">Back</small>
        <b data-strike-label>${this.real ? 'Center' : 'Stock'}</b>
        ${this.real ? '<button class="g3-type" data-type aria-label="Shot type">Stock</button>' : ''}
      </div>
      <div class="g3-wind" data-wind><i data-wind-arrow aria-hidden="true">↑</i><b data-wind-speed></b><span data-wind-does></span></div>
      <div class="g3-news" data-news aria-live="polite" hidden></div>
      <div class="g3-swing" data-swing hidden>
        <small class="g3-swing-tag" data-swing-tag hidden></small>
        <div class="g3-swing-track">
          <b class="g3-swing-pct" data-pct></b>
          <div class="g3-swing-ticks" aria-hidden="true"><i data-full style="--at:${barX(1) * 100}%">100</i><i class="nuke" data-nuke style="--at:${barX(1.08) * 100}%" hidden>nuke</i><i class="aim" data-planmark></i></div>
          <div class="g3-swing-bar">
            <span class="over"></span><span class="fill" data-fill></span>
            <span class="gold" data-gold></span><span class="pure" data-pure></span>
            <span class="plan" data-plan></span><span class="ride" data-needle><i class="needle"></i></span>
          </div>
        </div>
      </div>
      <p class="g3-tap" data-swing-tip></p>
      <button class="g3-caddie" data-caddie hidden></button>
      <div class="g3-tip" data-tip hidden></div>
      <div class="g3-callout" data-callout></div>
      <div class="g3-ticker" data-ticker hidden></div>
      <div class="g3-intro" data-intro aria-live="polite"></div>
      <div class="g3-hint" data-hint></div>
      <div class="g3-read" data-read hidden></div>
      <div class="g3-land" data-land hidden></div>
      <div class="g3-cart" data-cart hidden></div>
      <div class="g3-bottom">
        <div class="g3-bag" role="group" aria-label="Pick a club">
          ${this.bag.map((c) => `<button data-club="${c}" ${this.hole?.putterOnly && c !== 'putter' ? 'hidden' : ''}><b>${LABEL[c]}</b><small>${c === 'putter' ? 'roll' : yd(CLUBS[c].carry[1])}</small></button>`).join('')}
        </div>
        ${this.drill && this.drill.stations.length > 1 ? '<button class="g3-pill" data-station>Next spot</button>' : ''}
        <button class="g3-view" data-view aria-pressed="false" aria-label="See the target"><span>Target</span></button>
        <button class="g3-hurry" data-hurry aria-label="Hold to speed up the ball"><i aria-hidden="true">»</i><small>Hold</small></button>
      </div>
      <button class="g3-skip" data-skip>Skip flyover</button>`;
    const q = (s: string) => this.overlay.querySelector(s) as HTMLElement;
    // everything that isn't the shot lives behind one menu button; a tap anywhere shuts it again
    const sheet = q('[data-sheet]');
    const openMenu = (on: boolean) => {
      sheet.hidden = !on;
      q('[data-menu]').setAttribute('aria-expanded', String(on));
    };
    q('[data-menu]').onclick = () => {
      openMenu(sheet.hidden);
      sfx('tick');
    };
    sheet.addEventListener('click', () => openMenu(false));
    q('[data-caddie]').onclick = () => this.askCaddie();
    q('[data-tip]').onclick = () => this.showTip('');
    this.canvasDown = () => {
      const open = !q('[data-tip]').hidden || !sheet.hidden;
      openMenu(false);
      this.showTip('');
      return open;
    };
    q('[data-quit]').onclick = async () => {
      if (this.leaveText) return this.onQuit();
      const o = this.quitAsk?.() ?? { title: 'Leave the round?', body: "<p>An unfinished round doesn't count.</p>", ok: 'Leave', cancel: 'Keep playing' };
      const v = await choose(o);
      if (v === 'ok') this.onQuit();
      else if (v === 'alt') this.quitAlt?.();
    };
    if (this.drill && this.drill.stations.length > 1) q('[data-station]').onclick = () => this.nextStation();
    if (this.menu) q('[data-holes]').onclick = () => this.holeMenu();
    // fly the hole again, any time you're lining up a shot
    if (!this.drill)
      q('[data-flyover]').onclick = () => {
        if (this.mode === 'aim') this.startFlyover();
      };
    if (this.openControls) {
      q('[data-controls]').onclick = () => this.openControls?.();
      // the map takes a tap only while a drop is waiting for one
      q('.g3-mini').addEventListener('pointerdown', (e) => this.dropAt(e as PointerEvent));
    }
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-club]').forEach((b) => {
      b.onclick = () => {
        if (this.mode !== 'aim' || b.disabled) return;
        this.setClub(b.dataset.club as ClubId);
        sfx('tick');
      };
    });
    // speed up: held under the right thumb while the ball's on its way, back to normal the moment it's let go
    const hurry = q('[data-hurry]');
    hurry.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hurry.setPointerCapture?.(e.pointerId);
      this.hurrying = true;
    });
    hurry.addEventListener('contextmenu', (e) => e.preventDefault());
    // it stops however the finger comes off: a lift anywhere, a cancel, or the app going to the background
    const stopHold = () => {
      this.hurrying = false;
    };
    for (const ev of ['pointerup', 'pointercancel', 'blur'] as const) window.addEventListener(ev, stopHold);
    document.addEventListener('visibilitychange', stopHold);
    this.letGo = () => {
      stopHold();
      for (const ev of ['pointerup', 'pointercancel', 'blur'] as const) window.removeEventListener(ev, stopHold);
      document.removeEventListener('visibilitychange', stopHold);
    };
    const view = q('[data-view]');
    view.onclick = () => this.setView(this.view === 'play' ? 'target' : 'play');
    const practice = q('[data-practice]');
    if (practice) practice.onclick = () => {
      if (this.mode !== 'aim' || this.strokes > 0) return;
      this.practice = !this.practice;
      practice.textContent = this.practice ? 'Practice swings: on' : 'Practice swings';
      practice.setAttribute('aria-pressed', String(this.practice));
      practice.classList.toggle('on', this.practice);
      this.hint(this.practice ? "Practice swings don't count. Switch it off to start your round." : '');
      sfx('tick');
    };
    q('[data-skip]').onclick = () => this.endFlyover();
    q('[data-help]').onclick = () => this.showHowTo();
    const w = this.wind!;
    q('[data-wind-speed]').textContent = w.mph ? `${w.mph} mph` : 'Calm';
    q('[data-wind-arrow]').hidden = !w.mph;
    q('[data-wind]').hidden = !!this.hole.putterOnly;
    this.bindStrike(q('[data-ball]'));
    const type = q('[data-type]');
    if (type) type.onclick = () => this.nextType();
    this.landKey = this.planKey = '';
    this.showDrink();
  }

  // The strike point: low on the ball for backspin, high for topspin; left bends it left (draw), right for a fade.
  private bindStrike(ball: HTMLElement) {
    let down = false;
    const set = (e: PointerEvent) => {
      const r = ball.getBoundingClientRect();
      let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const d = Math.hypot(x, y);
      if (d > 1) {
        x /= d;
        y /= d;
      }
      this.setStrike(y, x);
    };
    // a tap puts the dot there; a drag moves it from where it is
    let from = { x: 0, y: 0, shape: 0, spin: 0 };
    ball.onpointerdown = (e) => {
      if (this.mode !== 'aim') return;
      down = true;
      ball.setPointerCapture(e.pointerId);
      set(e);
      from = { x: e.clientX, y: e.clientY, shape: this.shape, spin: this.spin };
    };
    ball.onpointermove = (e) => {
      if (!down || this.mode !== 'aim') return;
      let x = from.shape + (e.clientX - from.x) / 46;
      let y = from.spin + (e.clientY - from.y) / 46;
      const d = Math.max(1, Math.hypot(x, y));
      x /= d;
      y /= d;
      this.setStrike(y, x);
    };
    ball.onpointerup = ball.onpointercancel = () => {
      if (down) sfx('tick');
      down = false;
    };
  }

  private setStrike(spin: number, shape: number) {
    // a dead-centre strike snaps to stock
    const snap = (v: number) => (Math.abs(v) < 0.2 ? 0 : Math.max(-1, Math.min(1, v)));
    this.spin = snap(spin);
    this.shape = snap(shape);
    const dot = this.overlay.querySelector('[data-dot]') as HTMLElement | null;
    if (dot) dot.style.cssText = `left:${50 + this.shape * 34}%;top:${50 + this.spin * 34}%`;
    const label = this.overlay.querySelector('[data-strike-label]');
    if (label) {
      const parts = [this.spin > 0 ? 'Backspin' : this.spin < 0 ? 'Topspin' : '', this.shape < 0 ? 'Draw' : this.shape > 0 ? 'Fade' : ''].filter(Boolean);
      label.classList.toggle('long', parts.length > 1);
      label.textContent = parts.join(' · ') || (this.real ? 'Center' : 'Stock');
    }
  }

  // real ball flight on this hole (flight.ts)
  private get real() {
    return this.hole?.flight === 'real';
  }

  // Stock, punch (low, under the wind, runs) or flop (high and soft, a narrower gold). The plan is worked out again.
  private setType(t: ShotType) {
    this.type = this.real && typesFor(this.club).includes(t) ? t : 'stock';
    const b = this.overlay.querySelector('[data-type]') as HTMLElement | null;
    if (!b) return;
    b.textContent = TYPES[this.type].name;
    b.hidden = typesFor(this.club).length < 2;
    b.classList.toggle('on', this.type !== 'stock');
  }
  private nextType() {
    if (this.mode !== 'aim' || !this.real || this.club === 'putter') return;
    const all = typesFor(this.club);
    if (all.length < 2) return;
    this.setType(all[(all.indexOf(this.type) + 1) % all.length]);
    this.power = this.planFor(this.club);
    sfx('tick');
  }

  // How far the wind will move the planned shot, in shown feet: + is right, + is longer. The marker is the shot in still
  // air, so this is what to allow for.
  private windMoves(plan: Shot, still: V2): { side: number; along: number } {
    const path = planFlight(this.hole, this.pos, plan, this.shotWind());
    const at = path[path.length - 1] ?? still;
    const x = (at.x - still.x) * SCALE;
    const y = (at.y - still.y) * SCALE;
    return { side: x * Math.cos(plan.angle) - y * Math.sin(plan.angle), along: x * Math.sin(plan.angle) + y * Math.cos(plan.angle) };
  }
  // the wind on your ball: the day's, by what the drink in your hand does to it
  private shotWind(): V2 | undefined {
    const k = this.fx()?.wind ?? 1;
    return this.wind ? { x: this.wind.accel.x * k, y: this.wind.accel.y * k } : undefined;
  }

  // What the planned shot will do: how far the wind moves it, your lie, the ground it's going to, and how the ball takes
  // it. No slopes in it: those are yours to judge.
  private landKey = '';
  // the wind's read, kept until the plan changes. more: it moves the ball a good deal further on the ground (null: not
  // worked out yet)
  private breeze: { key: string; since: number; says: string; air: number; more: boolean | null } = { key: '', since: 0, says: '', air: 0, more: null };
  private readLanding(plan: Shot, at: V2) {
    const el = this.overlay.querySelector('[data-land]') as HTMLElement | null;
    if (!el) return;
    const lie = surfaceAt(this.hole, this.pos);
    // the slope you're standing on, when it's enough to move the ball: the marker has it in already
    const lean = slopeLie(this.hole, this.pos, this.aim, this.club);
    const side = !lean || Math.abs(lean.across) < 0.04 ? '' : lean.across > 0 ? 'left' : 'right';
    const tilt = !lean || Math.abs(lean.along) < 0.05 ? '' : lean.along > 0 ? 'Uphill, shorter' : 'Downhill, longer';
    let breeze = '';
    if (this.wind?.mph) {
      const key = `${this.planKey}:${this.fx()?.wind ?? 1}`;
      const now = performance.now();
      if (key !== this.breeze.key) {
        const w = this.windMoves(plan, at);
        const [side, along] = [Math.abs(w.side), Math.abs(w.along)];
        const bits = [side < 1 ? '' : `${Math.round(side)} ft ${w.side > 0 ? 'right' : 'left'}`, along < 1 ? '' : `${along < 3 ? `${Math.round(along)} ft` : `${Math.round(along / 3)} yd`} ${w.along > 0 ? 'long' : 'short'}`].filter(Boolean);
        this.breeze = { key, since: now, says: bits.join(', ') || 'under 1 ft', air: Math.hypot(side, along), more: null };
      } else if (this.breeze.more === null && now - this.breeze.since > 180) {
        // once you've stopped moving the aim: the whole shot out, with the wind and without. A foot in the air can be
        // twenty on a sloping green, and it says so
        const still = simulate(this.hole, this.pos, plan, false);
        const blown = simulate(this.hole, this.pos, { ...plan, wind: this.shotWind() }, false);
        const rest = Math.hypot(blown.end.x - still.end.x, blown.end.y - still.end.y) * SCALE;
        this.breeze.more = !still.penalty && !blown.penalty && !still.holed && !blown.holed && windGrows(this.breeze.air, rest);
      }
      breeze = this.breeze.says;
    }
    const does = this.overlay.querySelector('[data-wind-does]');
    if (does && does.textContent !== breeze) does.textContent = breeze;
    // only what's wrong with the lie, in one short line up by the wind: a clean one says nothing (Dec 27, Robbie)
    const off = plan.cleanLie || (lie !== 'rough' && lie !== 'sand') ? 1 : lieFactor(this.hole, this.pos, this.club);
    const bits: string[] = [];
    if (!plan.cleanLie && (lie === 'rough' || lie === 'sand')) bits.push(`<b>${GROUND[lie]}</b> ${off < 0.97 ? `${Math.round((1 - off) * 100)}% shorter` : 'less spin'}`);
    if (side) bits.push(`Slope curves it ${side}`);
    else if (tilt) bits.push(tilt);
    if (this.wind?.mph && this.breeze.more) bits.push('Wind moves it more once it lands');
    const words = bits.join(' · ');
    if (words === this.landKey) return;
    this.landKey = words;
    el.innerHTML = words;
  }

  // a pitch mark where a ball came down on the green
  private pitchMark(at: V2) {
    if (!this.world) return;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), new THREE.MeshBasicMaterial({ color: '#24401f', transparent: true, opacity: 0.55, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(w3(at.x, at.y, heightAt(this.hole, at.x, at.y) + 0.07));
    this.world.root.add(m);
  }

  private setView(v: 'play' | 'target') {
    this.view = v;
    const b = this.overlay.querySelector('[data-view]');
    if (!b) return;
    b.querySelector('span')!.textContent = v === 'target' ? 'Back' : 'Target';
    b.setAttribute('aria-pressed', String(v === 'target'));
    b.classList.toggle('on', v === 'target');
  }

  private setClub(c: ClubId) {
    this.club = c;
    this.setType(this.type);
    this.power = c === 'putter' ? 0 : this.planFor(c);
    this.golfer.holdClub(c);
    if (c === 'putter' && this.hole.tour) this.readGreen();
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-club]').forEach((x) => x.classList.toggle('on', x.dataset.club === c));
  }

  // The planned power that would carry this club about to the pin, before wind and slopes: a starting point.
  private planFor(c: ClubId) {
    const [lo, hi] = CLUBS[c].carry;
    const d = Math.hypot(this.hole.cup.x - this.pos.x, this.hole.cup.y - this.pos.y);
    const reach = d / (this.boost() * (this.fx()?.clean ? 1 : lieFactor(this.hole, this.pos, c)));
    if (!this.hole.tour) return Math.max(0.15, Math.min(1, (reach - lo) / (hi - lo)));
    // on tour courses the plan is where the ball stops, not where it lands: on quick greens a chip runs out two or
    // three times its carry. The plan goes all the way down, so even a short chip can be aimed at the hole.
    const drop = Math.round((heightAt(this.hole, this.hole.cup.x, this.hole.cup.y) - heightAt(this.hole, this.pos.x, this.pos.y)) / 2) * 2;
    const stops = this.stopTable(c, drop);
    if (reach <= stops[0]) return 0;
    for (let i = 1; i < stops.length; i++)
      if (reach <= stops[i]) return (i - 1 + (reach - stops[i - 1]) / Math.max(1e-6, stops[i] - stops[i - 1])) / (stops.length - 1);
    return 1;
  }

  // How far each club's ball ends up on tour green, at power 0, 0.05 .. 1, when the green sits `rise` ft above (or
  // below) where you're standing: a shot down into a crater flies a long way further than the same swing on the level.
  // Worked out once per club and height (to the nearest 2 ft) and kept.
  private stops = new Map<string, number[]>();
  private stopTable(c: ClubId, rise = 0) {
    const key = `${this.hole.id}:${c}:${rise}:${this.type}`;
    let t = this.stops.get(key);
    if (t) return t;
    // level ground where you stand, then a step up or down to the green's height a few feet out
    const terrain: Hole['terrain'] = rise ? [{ kind: 'box', x0: -2000, y0: 8, x1: 2000, y1: 9000, h: rise, edge: 6, op: 'set' }] : [];
    const flat: Hole = { ...this.hole, terrain, water: [], movers: [], pushes: [], walls: [], posts: [], regions: [], roofs: [], ceilings: [], portals: [], base: 'green', greenFirm: this.hole.greenFirm, cup: { x: 0, y: 5000 }, bounds: { x0: -100, y0: -50, x1: 100, y1: 9000 }, border: [{ x: -100, y: -50 }, { x: 100, y: -50 }, { x: 100, y: 9000 }, { x: -100, y: 9000 }] };
    t = [];
    for (let i = 0; i <= 20; i++) t.push(simulate(flat, { x: 0, y: 0 }, { angle: 0, power: i / 20, club: c, type: this.type, error: 0, clock: 0 }, false).end.y);
    // never shorter than the last: a plan that goes up with the power
    for (let i = 1; i < t.length; i++) t[i] = Math.max(t[i], t[i - 1] + 0.01);
    this.stops.set(key, t);
    return t;
  }

  // Which clubs this lie allows, and a sensible default for the distance.
  private lie() {
    const s = surfaceAt(this.hole, this.pos);
    if (this.hole.putterOnly) return { allowed: ['putter'] as ClubId[], want: 'putter' as ClubId, d: Math.hypot(this.hole.cup.x - this.pos.x, this.hole.cup.y - this.pos.y) };
    const iron = ironIn(this.bag);
    const allowed: ClubId[] = s === 'sand' ? ['wedge', iron] : s === 'green' ? ['putter', 'chip', 'wedge'] : this.bag;
    const d = Math.hypot(this.hole.cup.x - this.pos.x, this.hole.cup.y - this.pos.y);
    // off the tee of a par 4 or 5 it's the driver, whatever the distance: Hank says when less is better (Dec 23, Eli)
    if (this.real && this.strokes === 0 && !this.drill && this.hole.par >= 4 && s !== 'green' && allowed.includes('driver')) return { allowed, want: 'driver' as ClubId, d };
    const want: ClubId = s === 'green' ? 'putter' : this.hole.tour && s !== 'sand' && d >= 26 ? this.reachFor(d, s, allowed) : s === 'sand' ? (d > 110 ? iron : 'wedge') : d < 26 && s !== 'rough' ? 'putter' : d < 40 && s !== 'rough' ? 'chip' : d < 95 ? 'wedge' : d < 215 || s === 'rough' ? iron : 'driver';
    return { allowed, want, d };
  }

  // On tour courses: the shortest club that gets there, going by how far each one really goes from here with the
  // climb or drop to the pin (the same table the power plan uses). Out of the rough, never the chip.
  private reachFor(d: number, s: string, allowed: ClubId[]): ClubId {
    const drop = Math.round((heightAt(this.hole, this.hole.cup.x, this.hole.cup.y) - heightAt(this.hole, this.pos.x, this.pos.y)) / 2) * 2;
    for (const c of ['chip', 'wedge', 'shortiron', 'iron', 'longiron', 'wood', 'driver'] as ClubId[]) {
      if (!allowed.includes(c) || (c === 'chip' && (s === 'rough' || d > 60))) continue;
      const t = this.stopTable(c, drop);
      if (t[t.length - 1] * this.boost() >= d * 1.02) return c;
    }
    return allowed.includes('driver') ? 'driver' : allowed.includes('iron') ? 'iron' : (allowed.find(isIron) ?? allowed[0]);
  }

  private setStrokes() {
    const el = this.overlay.querySelector('[data-strokes]');
    if (el) el.textContent = String(this.strokes);
    const no = this.overlay.querySelector('[data-shot-no]');
    if (no) no.textContent = this.holesInRound > 1 ? `Shot ${this.strokes + (this.mode === 'aim' || this.mode === 'fly' || this.mode === 'cart' ? 1 : 0)}` : '';
  }

  // The how-to card: three picture steps and a button. Shown the first time on this device for each kind of game,
  // then whenever the ? is tapped.
  private showHowTo(auto = false) {
    if (this.howTo === 'none') return;
    const key = `ccc-howto-${this.howTo}`;
    // a course's notes on what's new (Nov 24, Robbie): on the first tee, in this card, every time its practice starts
    // (three at most, or seven under headings, and no tip from Hank under them: he says it on the tee anyway)
    const groups = auto && this.whatsNew
      ? (this.whatsNew as (string | { head: string; lines: [string, string][] })[]).some((n) => typeof n === 'string')
        ? [{ head: '', lines: (this.whatsNew as string[]).slice(0, 3).map((t): [string, string] => [this.notesIcon, t]) }]
        : (this.whatsNew as { head: string; lines: [string, string][] }[])
      : null;
    const notes = groups?.flatMap((g) => g.lines);
    this.whatsNew = null;
    if (notes?.length) {
      try {
        localStorage.setItem(key, '1');
      } catch {
        /* fine */
      }
    } else if (auto) {
      try {
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
      } catch {
        return;
      }
    }
    // each game says only what matters for it, in a few short lines (Nov 18: the same four controls on every card read
    // as noise)
    const SWING = ['👆', 'Drag to aim. Tap to swing, tap again in the gold.'];
    const PUTT = ['🟢', 'On the green: drag down, let go.'];
    const cards: Record<string, [string, string[][]]> = {
      round: ['The course', [['🏌️', 'Fewest shots wins.'], SWING, PUTT, ['🍹', 'Wave the cart down. Every drink helps one way.']]],
      practice: ['Practice', [['🆓', 'Nothing counts. Hit all you like.'], SWING, PUTT]],
      daily: ['The Daily Shot', [['⛳', 'Three holes, three shots each.'], ['📏', 'Best on each hole counts. Lowest total wins.'], ['💰', 'An ace takes the pot.']]],
      playoff: ['The playoff', [['🎯', 'One shot at the pin.'], ['🏆', 'Closest takes the title.']]],
      minigolf: ['Hollow Hills', [['👻', 'Six holes. Fewest strokes wins the week.'], PUTT, ['⏱️', 'Things move. Wait for the gap.']]],
      midway: ['The Midway', [['🎪', 'Three carnival holes. Fewest strokes wins.'], ['📅', 'One counted round a day. Best of the week takes it.'], ['⏱️', 'Things move. Wait for the gap.']]],
      northpole: ['The North Pole', [['3️⃣', 'You get three rounds. Only three. Your best one counts.'], ['⛸️', 'Ice slides. Open water is a penalty.'], ['🏆', '$25,000 for the top three.']]],
      members: ["The duel", [['👻', 'The designer’s ghost plays alongside you, stroke for stroke.'], ['💰', 'Beat their score: $300. Tie it: $100.'], ['🃏', 'Three cards a day. Each counts from its first swing.']]],
      drive: ['Long drive', [['💨', 'Three swings, wind at your back.'], ['🔥', 'The last two come with a Fireball.'], ['📏', 'Longest ball in play wins. Top three paid.']]],
      targets: ['The Target Range', [['🎯', 'Ten balls, six netted targets.'], ['🪂', 'Land in a ring on the fly. A roll-in only gets the outer ring.'], ['✖️', 'Score again next ball: double, then triple.'], ['🥅', 'Drive through the back net’s window for 40.']]],
    };
    const [title, lines] = notes?.length ? ["What's new", notes] : cards[this.howTo];
    const card = document.createElement('div');
    card.className = 'g3-howto';
    card.innerHTML = `<div class="g3-howto-card" role="dialog" aria-label="${title}">
      <h2>${title}</h2>
      ${notes?.length ? `<p class="g3-howto-sub">${this.notesFor}${this.howTo === 'practice' ? ' · practice, nothing counts' : ''}</p>` : ''}
      ${(notes?.length ? groups! : [{ head: '', lines }]).map((g) => `${g.head ? `<h3>${g.head}</h3>` : ''}<ul>${g.lines.map(([i, t]) => `<li><i>${i}</i><span>${t}</span></li>`).join('')}</ul>`).join('')}
      ${!notes?.length && !this.drill && this.hole?.teeTip ? `<p class="g3-howto-tip"><b>Hank on this hole:</b> ${this.hole.teeTip}</p>` : ''}
      <button class="btn" data-go>${notes?.length ? 'Tee it up' : "Let's go"}</button>
    </div>`;
    this.overlay.appendChild(card);
    // taps on the card are for the card, not the swing underneath
    for (const ev of ['pointerdown', 'pointerup', 'pointermove'] as const) card.addEventListener(ev, (e) => e.stopPropagation());
    const go = () => card.remove();
    card.querySelector<HTMLButtonElement>('[data-go]')!.onclick = go;
    card.onclick = (e) => e.target === card && go();
  }

  // A line under the play: Hank's word on the tee, a first-shot tip. It shows for a few seconds after the flyover, then
  // fades so the swing has the room (the ? button shows the tee's word again).
  private hint(text: string) {
    const el = this.overlay.querySelector('[data-hint]') as HTMLElement | null;
    if (!el) return;
    window.clearTimeout(this.hintTimer);
    el.classList.remove('gone');
    el.textContent = text;
    if (text) this.hintTimer = window.setTimeout(() => el.classList.add('gone'), 4500);
  }
  private hintTimer = 0;

  callout(text: string, sub = '', ms = 1800) {
    const el = this.overlay.querySelector('[data-callout]') as HTMLElement | null;
    if (!el) return;
    el.innerHTML = `<b>${text}</b>${sub ? `<span>${sub}</span>` : ''}`;
    el.classList.remove('show', 'bomb');
    void el.offsetWidth;
    el.classList.add('show');
    // only the latest callout's timer may hide it, or an old one cuts a new one short
    window.clearTimeout(this.calloutTimer);
    this.calloutTimer = window.setTimeout(() => el.classList.remove('show'), ms);
  }
  private calloutTimer = 0;

  // a drink handed over with no cart (the long drive's fireballs): good for the next swing; null clears it
  // the clubhouse's drink names whatever the course (the long drive pours a Fireball every week, not the course's own)
  houseMenu = false;
  pour(kind: Drink | null) {
    this.drink = kind ? { kind, shots: 1 } : null;
    this.showDrink();
  }

  private showDrink() {
    const el = this.overlay.querySelector('[data-drink]') as HTMLElement | null;
    if (!el) return;
    el.hidden = !this.drink || (this.drink.kind === 'water' && drinksOn(this.hole?.id ?? '').water.wind === 1);
    if (this.drink) el.innerHTML = `<b>${pour(this.drink.kind, this.hole, this.houseMenu).name}</b><span>${this.drink.shots >= HOLE_LONG ? 'this hole' : `${this.drink.shots} ${this.drink.shots === 1 ? 'swing' : 'swings'} left`}</span>`;
  }

  // ---------- news from round the club ----------
  // A line at the top while you're between shots ("Marc birdied 7"), one at a time, never during a swing (Dec 27, Robbie)
  private newsLine: string[] = [];
  private newsUntil = 0;
  private newsNext = 0;
  news(text: string) {
    if (!this.newsLine.includes(text)) this.newsLine.push(text);
    // an old story isn't news: the last few only
    this.newsLine = this.newsLine.slice(-4);
  }
  private stepNews() {
    const el = this.overlay.querySelector('[data-news]') as HTMLElement | null;
    if (!el) return;
    const now = performance.now();
    const quiet = this.mode === 'aim' && !this.drag?.kind;
    if (!el.hidden && (!quiet || now > this.newsUntil)) {
      el.hidden = true;
      this.newsNext = now + 6000;
    } else if (el.hidden && quiet && now > this.newsNext && this.newsLine.length) {
      el.textContent = this.newsLine.shift()!;
      el.hidden = false;
      this.newsUntil = now + 4500;
    }
  }

  // ---------- the caddie ----------
  // With a caddie on your bag, tap them (or their button) for how they'd play the shot in front of you. Without one
  // there's only Hank, on the tee, with his word on the hole.
  private showCaddie() {
    const b = this.overlay.querySelector('[data-caddie]') as HTMLElement | null;
    if (!b) return;
    this.advice = null;
    const mine = !!this.golfer.mate && !this.hole.putterOnly;
    const hank = !mine && !this.drill && this.strokes === 0 && !!(this.hole.teeTip || (this.number === 1 && this.starter));
    b.hidden = !(mine || hank);
    if (b.hidden) return;
    const who = mine ? 'Caddie' : 'Hank';
    if (b.dataset.who !== who) {
      b.dataset.who = who;
      const face = golferThumb(mine ? caddieLookOf(this.golfer.spec) : HANK_SPEC, 96);
      b.innerHTML = `${face ? `<img src="${face}" alt="">` : ''}<span>${who}</span>`;
      b.setAttribute('aria-label', mine ? 'Ask your caddie' : "Hank's tip");
    }
  }
  private caddieAt(cx: number, cy: number) {
    const mate = this.golfer.mate;
    if (!mate || this.hole.putterOnly) return false;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    return ray.intersectObject(mate.group, true).length > 0;
  }
  private showTip(text: string, who = '') {
    const el = this.overlay.querySelector('[data-tip]') as HTMLElement | null;
    if (!el) return;
    el.hidden = !text;
    if (text) {
      el.innerHTML = `<small>${who}</small><p>${text}</p>`;
      this.hint('');
    }
  }
  private advice: { key: string; text: string } | null = null;
  private async askCaddie() {
    if (this.mode !== 'aim') return;
    const el = this.overlay.querySelector('[data-tip]') as HTMLElement;
    if (!el.hidden) return this.showTip('');
    sfx('tick');
    if (!this.golfer.mate) return this.showTip(this.hole.teeTip ?? this.starter ?? '', 'Hank');
    const key = `${this.hole.id}:${this.strokes}:${this.pos.x.toFixed(1)}:${this.pos.y.toFixed(1)}`;
    if (this.advice?.key === key) return this.showTip(this.advice.text, 'Your caddie');
    this.showTip('Let me look...', 'Your caddie');
    const wind = this.shotWind();
    const putt = this.club === 'putter';
    const { allowed, want } = this.lie();
    const text = await caddieTip({ hole: this.hole, pos: { ...this.pos }, wind, putt, clubs: allowed, want, boost: this.boost(), cleanLie: !!this.fx()?.clean });
    // only if they're still standing over the same ball
    if (this.mode !== 'aim' || key !== `${this.hole.id}:${this.strokes}:${this.pos.x.toFixed(1)}:${this.pos.y.toFixed(1)}`) return;
    this.advice = { key, text };
    if (!el.hidden) this.showTip(text, 'Your caddie');
  }

  // ---------- the beverage cart ----------

  private order(kind: Drink | null, said = '') {
    this.overlay.classList.remove('carting');
    if (kind) {
      // a fireball is good for one swing; the other drinks for the rest of the hole
      this.drink = { kind, shots: drinksOn(this.hole?.id ?? '')[kind].swings ?? HOLE_LONG };
      try {
        const k = 'ccc-drinks';
        const had = new Set<string>(JSON.parse(localStorage.getItem(k) || '[]'));
        // the Nineteenth Hole feat is the cart's three original drinks; the newer ones and the fireball don't count
        if (kind === 'palmer' || kind === 'lager' || kind === 'water') had.add(kind);
        localStorage.setItem(k, JSON.stringify([...had]));
        if (had.size === 3) this.zones.add('nineteenth');
      } catch {
        /* private mode: no trophy tracking */
      }
      sfx('pop');
    }
    this.showDrink();
    this.toAim();
    // a word from them as they go
    if (said) this.hint(said);
  }

  private mini() {
    const c = this.overlay.querySelector('.g3-mini') as HTMLCanvasElement | null;
    if (!c) return;
    const x = c.getContext('2d')!;
    const { x0, y0, x1, y1 } = this.hole.bounds;
    const k2 = c.width / 132; // drawn at twice its size, so it's sharp on a phone
    const s = Math.min((c.width - 12) / (x1 - x0), (c.height - 12) / (y1 - y0));
    const ox = (c.width - (x1 - x0) * s) / 2;
    const oy = (c.height - (y1 - y0) * s) / 2;
    const px = (p: V2) => [ox + (p.x - x0) * s, c.height - oy - (p.y - y0) * s] as const;
    if (!this.miniBase) {
      const b = document.createElement('canvas');
      b.width = c.width;
      b.height = c.height;
      const g = b.getContext('2d')!;
      const step = k2 / s;
      for (let yy = y0; yy < y1; yy += step * 2)
        for (let xx = x0; xx < x1; xx += step * 2) {
          const p = { x: xx, y: yy };
          if (!inPoly(p, this.hole.border)) continue;
          const surf = surfaceAt(this.hole, p);
          const wet = wetIn(this.hole, p);
          g.fillStyle = wet
            ? wet.look === 'lava'
              ? Math.sin(p.x * 12.9898 + p.y * 78.233) * 43758.5453 % 1 > 0.7 ? '#a8381a' : '#2e1510'
              : '#4d8193'
            : ({ green: '#86c977', fairway: '#62a957', fringe: '#4f8f47', rough: '#3a6533', path: '#cbb88f', wood: '#a77a4e', stone: '#d8cfbd', sand: '#e8d8a8', rock: '#3b3633', cinder: '#6a4436' } as Record<string, string>)[surf];
          const [a, bb] = px(p);
          g.fillRect(a, bb - 2 * k2, 2.2 * k2, 2.2 * k2);
        }
      g.strokeStyle = '#1e3a26';
      g.lineWidth = 1.2 * k2;
      for (const w of this.hole.walls) {
        g.beginPath();
        g.moveTo(...px(w.a));
        g.lineTo(...px(w.b));
        g.stroke();
      }
      g.fillStyle = '#20402a';
      for (const p of this.hole.posts) {
        if (p.r < 1) continue;
        const [a, bb] = px(p);
        g.beginPath();
        g.arc(a, bb, 1.6 * k2, 0, Math.PI * 2);
        g.fill();
      }
      this.miniBase = b;
    }
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(this.miniBase, 0, 0);
    const [cx, cy] = px(this.hole.cup);
    x.fillStyle = '#b8955a';
    x.beginPath();
    x.arc(cx, cy, 3 * k2, 0, Math.PI * 2);
    x.fill();
    const b = this.shot ? { x: this.ball.position.x, y: -this.ball.position.z } : this.pos;
    const [bx, by] = px(b);
    if (this.mode === 'aim' || this.mode === 'meter') {
      const reach = this.club === 'putter' ? 30 : carryOf(this.club, Math.max(this.power, 0.6), this.boost());
      x.strokeStyle = 'rgba(255,255,255,.85)';
      x.lineWidth = k2;
      x.setLineDash([3 * k2, 3 * k2]);
      x.beginPath();
      x.moveTo(bx, by);
      x.lineTo(bx + Math.sin(this.aim) * reach * s, by - Math.cos(this.aim) * reach * s);
      x.stroke();
      x.setLineDash([]);
    }
    x.fillStyle = '#fff';
    x.strokeStyle = '#163b2c';
    x.beginPath();
    x.arc(bx, by, 3.2 * k2, 0, Math.PI * 2);
    x.fill();
    x.stroke();
  }

  // ---------- flyover ----------

  private startFlyover() {
    // the coast gets the long version: up high over the water for the opening shot, down the hole, then a slow swing
    // round the green with the camera on the flag
    const cine = this.hole.theme === 'coastal' && !this.drill;
    const cup = this.hole.cup;
    let src = this.hole.flyover;
    if (cine) {
      const last = src[src.length - 2];
      const a0 = Math.atan2(last.x - cup.x, last.y - cup.y);
      src = [...src.slice(0, -1), ...[0, 0.5, 1].map((t) => ({ x: cup.x + Math.sin(a0 + t * 1.8) * 70, y: cup.y + Math.cos(a0 + t * 1.8) * 70 }))];
    }
    const pts = src.map((p, i, a) => {
      const k = i / (a.length - 1);
      return w3(p.x, p.y, heightAt(this.hole, p.x, p.y) + (cine ? 130 - k * 92 : 70 - k * 34));
    });
    this.fly = { curve: new THREE.CatmullRomCurve3(pts), t: 0, dur: cine ? 9 : 6, pin: cine ? w3(cup.x, cup.y, heightAt(this.hole, cup.x, cup.y) + 2) : null };
    this.mode = 'fly';
    this.overlay.querySelector('[data-skip]')?.classList.add('show');
    if (this.drill) this.callout(this.hole.name, this.drill.title, 3200);
    else this.introCard();
    this.hint('');
    this.golfer.setPose('idle');
    sfx('whoosh');
  }

  // The hole's card while the camera flies it: its number, name, par and length, a line on how to play it, and a bar
  // that runs with the flyover.
  private introCard() {
    const el = this.overlay.querySelector('[data-intro]') as HTMLElement | null;
    if (!el) return;
    const h = this.hole;
    const yards = h.yards ?? Math.round((Math.hypot(h.cup.x - h.tee.x, h.cup.y - h.tee.y) * SCALE) / 3);
    el.innerHTML = `
      <div class="g3-intro-num"><small>Hole</small><b>${this.number}</b><small>of ${this.holesInRound}</small></div>
      <div class="g3-intro-body">
        <b>${h.name}</b>
        <span>Par ${h.par}${h.putterOnly ? '' : ` · ${yards} yd`}${this.wind?.mph ? ` · wind ${this.wind.mph} mph` : ''}</span>
        ${h.blurb ? `<p>${h.blurb}</p>` : ''}
      </div>
      <i class="g3-intro-bar"><i data-intro-bar></i></i>`;
    el.classList.add('show');
  }

  private endFlyover() {
    if (this.mode !== 'fly') return;
    this.fly = null;
    this.overlay.querySelector('[data-skip]')?.classList.remove('show');
    this.overlay.querySelector('[data-intro]')?.classList.remove('show');
    if (this.cart && !this.cart.visited) {
      this.mode = 'cart';
      this.overlay.classList.add('carting');
      this.cart.arrive(this.pos, this.aim, this.overlay.querySelector('[data-cart]') as HTMLElement);
    } else {
      this.toAim();
      this.showHowTo(true);
    }
    this.snapCamera();
  }

  // The line a shot starts on: the pin if nothing tall stands between, else the furthest point on the hole's flyover
  // line ahead of here that's in clear sight.
  private openLine() {
    const h = this.hole;
    const p = this.pos;
    const at = (q: V2) => Math.atan2(q.x - p.x, q.y - p.y);
    // walls a building's height: a fence or a cart's side doesn't count
    const tall = h.walls.filter((w) => w.h >= 12);
    const cross = (a: V2, b: V2, c: V2, d: V2) => {
      const o = (p1: V2, p2: V2, p3: V2) => (p2.x - p1.x) * (p3.y - p1.y) - (p2.y - p1.y) * (p3.x - p1.x);
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };
    const clear = (q: V2) => !tall.some((w) => cross(p, q, w.a, w.b));
    if (!tall.length || clear(h.cup)) return at(h.cup);
    const toCup = Math.hypot(h.cup.x - p.x, h.cup.y - p.y);
    const ahead = h.flyover.filter((q) => Math.hypot(h.cup.x - q.x, h.cup.y - q.y) < toCup && clear(q));
    return ahead.length ? at(ahead.reduce((a, b) => (Math.hypot(h.cup.x - b.x, h.cup.y - b.y) < Math.hypot(h.cup.x - a.x, h.cup.y - a.y) ? b : a))) : at(h.cup);
  }

  private toAim() {
    // the tide (or the lava) has come up over the ball: a free drop uphill, somewhere it stays dry
    const over = wetIn(this.hole, this.pos, this.clock);
    if (over) {
      const flooded = (p: V2) => this.hole.water.some((w) => inPoly(p, w.poly) && heightAt(this.hole, p.x, p.y) < w.level + (w.tide?.amp ?? 0));
      let p = { ...this.pos };
      for (let i = 0; i < 120 && flooded(p); i++) {
        const g = gradAt(this.hole, p.x, p.y);
        const m = Math.hypot(g.x, g.y) || 1;
        p = { x: p.x + g.x / m, y: p.y + g.y / m };
      }
      this.pos = p;
      this.placeBall();
      this.callout(over.look === 'lava' ? "The lava's come up" : "The tide's in", 'Free drop, uphill', 1800);
    }
    // practice is only on offer before the first counted stroke of the round
    // the Flyover button is for the tee shot only
    const fly = this.overlay.querySelector('[data-flyover]') as HTMLElement | null;
    if (fly) fly.hidden = this.strokes > 0;
    const practice = this.overlay.querySelector('[data-practice]') as HTMLElement | null;
    if (practice) practice.hidden = !!this.drill || !(this.number === 1 && this.strokes === 0);
    this.mode = 'aim';
    this.aimSince = performance.now();
    this.power = 0;
    this.onAimStart?.(this.strokes);
    this.onRest?.();
    this.onLineUp?.();
    // after the tee shot, every shot starts lined up on the pin, unless a building stands in the way (a dogleg round a
    // city block): then down the hole, at the furthest point of its flyover line you can see from here
    if (this.strokes > 0) this.aim = this.openLine();
    const { allowed, want, d } = this.lie();
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-club]').forEach((b) => {
      b.disabled = !allowed.includes(b.dataset.club as ClubId);
      // mini golf: the putter's the only club, so the rest aren't shown
      b.hidden = !!this.hole.putterOnly && b.disabled;
    });
    this.setClub(want);
    const dist = this.overlay.querySelector('[data-dist]');
    const putt = surfaceAt(this.hole, this.pos) === 'green';
    // the climb or drop to the pin, when it's enough to matter: it changes how far a shot has to fly
    const rise = (heightAt(this.hole, this.hole.cup.x, this.hole.cup.y) - heightAt(this.hole, this.pos.x, this.pos.y)) * SCALE;
    const slope = !putt && Math.abs(rise) >= 6 ? ` · ${Math.round(Math.abs(rise))} ft ${rise < 0 ? 'down' : 'up'}` : '';
    if (dist && this.drill) dist.textContent = `${away(d, putt)}${slope}`;
    else if (dist) {
      const [n, unit] = away(d, putt).split(' ');
      dist.innerHTML = `${n}<small>${unit}</small>`;
      this.overlay.querySelector('[data-rise]')!.textContent = slope ? `${Math.round(Math.abs(rise))} ft ${rise < 0 ? 'down' : 'up'}` : 'to the pin';
    }
    this.setStrokes();
    this.showCaddie();
    this.fitHud();
    const first = this.number === 1 && this.strokes === 0 && !this.drill;
    const tip = this.number === 1 && this.strokes === 1 && want !== 'putter';
    this.hint(
      // (what Hank thinks of the hole waits behind his button, so it's never in the way: showCaddie)
      first
        ? 'Drag to aim. Tap to swing.'
        : tip
          ? this.real ? 'Drag the dot on the ball for spin. Tap Stock for a punch or a flop.' : 'Drag the dot on the ball for spin, or to bend the shot. Mind the wind.'
          : '',
    );
    this.golfer.setPose('address');
  }

  // ---------- input ----------

  private bindInput() {
    const el = this.renderer.domElement;
    for (const ev of ['pointerdown', 'pointerup'] as const) this.overlay.addEventListener(ev, () => (this.lastButton = performance.now()), true);
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => {
      // a swing's on: straight to it, nothing else first
      if (this.mode === 'meter') {
        const m = this.meter;
        const at = performance.now();
        // (a finger bouncing: no one sets their power in the first quarter second, or strikes it an instant after; and a
        // touch on the way back into the app)
        if (at - m.tapped < (m.phase === 'power' ? 250 : 120) || at - this.last > 1000) return;
        m.taps++;
        return this.tapSwing();
      }
      // a tap away from an open menu or tip only shuts it: it's never a swing
      const shut = this.canvasDown() || !this.meantAsTap(e);
      if (this.mode === 'fly') return this.endFlyover();
      // the hole's over: a tap skips the replay, then the close-up
      if (this.mode === 'done') {
        if (this.replay) this.endReplay();
        else this.closeUntil = 0;
        return;
      }
      if (this.mode !== 'aim') return;
      // a second finger while the first is still down: two on the screen is a grip, not a tap
      if (this.drag) {
        this.drag.shut = true;
        return;
      }
      el.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, at: performance.now(), far: 0, x: e.clientX, y: e.clientY, aim: this.aim, power: this.power, kind: '', shut };
    });
    el.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId || this.mode !== 'aim') return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.far = Math.max(d.far, Math.hypot(dx, dy));
      if (!d.kind && Math.hypot(dx, dy) > 10) d.kind = Math.abs(dx) > Math.abs(dy) ? 'aim' : 'power';
      if (d.kind === 'aim') this.aim = d.aim + dx * (this.club === 'putter' ? 0.0025 : 0.004);
      if (d.kind === 'power') {
        const full = Math.min(window.innerHeight * 0.42, 340);
        // putts pull back from nothing; full swings nudge the plan up (pull down) or down (push up)
        this.power = Math.max(0, Math.min(1, (this.club === 'putter' ? 0 : d.power) + dy / full));
        // the putter goes back as far as you pull
        if (this.club === 'putter') this.golfer.takeBack('putter', this.power);
      }
    });
    const up = (e: PointerEvent) => {
      const d = this.drag;
      if (d && d.id !== e.pointerId) return;
      this.drag = null;
      if (!d || this.mode !== 'aim') return;
      // a thumb left resting, or a small nudge at the aim that never got going, isn't a tap either
      const held = performance.now() - d.at;
      if (!d.kind && (d.shut || held > 700 || (held > 250 && d.far > 5))) {
        if (this.club === 'putter') this.golfer.setPose('address');
        return;
      }
      // a tap on your caddie: what they'd play
      if (!d.kind && this.caddieAt(e.clientX, e.clientY)) {
        if (this.club === 'putter') this.golfer.setPose('address');
        return this.askCaddie();
      }
      // a tap on the 1st tee's cooler: Reginald and the tray, not a swing
      if (!d.kind && this.coolerAt(e.clientX, e.clientY)) {
        if (this.club === 'putter') this.golfer.setPose('address');
        return this.openCooler();
      }
      // a tap on the après deck: the tray comes out to the ball, before the next shot
      if (!d.kind && this.apresAt(e.clientX, e.clientY)) {
        if (this.club === 'putter') this.golfer.setPose('address');
        return this.openApres();
      }
      // a tap on another member: their card, not a swing
      if (!d.kind && this.onGhostTap) {
        const g = this.ghostAt(e.clientX, e.clientY);
        if (g) {
          if (this.club === 'putter') this.golfer.setPose('address');
          return this.onGhostTap(g);
        }
      }
      // putts go on release; full swings keep the plan and start with a tap
      if (this.club === 'putter') {
        if (d.kind === 'power' && this.power > 0.03) this.putt();
        else {
          this.power = 0;
          this.golfer.setPose('address');
        }
      } else if (!d.kind) this.startSwing();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', (e) => {
      if (this.drag && this.drag.id !== e.pointerId) return;
      this.drag = null;
      if (this.club === 'putter' && this.mode === 'aim') {
        this.power = 0;
        this.golfer.setPose('address');
      }
    });
  }

  // Is a touch on the course meant to swing? Tap anywhere still does, but not a touch in the first moment after the ball
  // stops (you were tapping at the last shot), one right after a button (a double tap), or one that just missed a button,
  // the ball or the map. (Dec 28, Hunter: "incidental screen taps")
  private aimSince = 0;
  private lastButton = 0;
  private meantAsTap(e: PointerEvent) {
    const now = performance.now();
    if (now - this.aimSince < 450 || now - this.lastButton < 350) return false;
    for (const o of this.overlay.querySelectorAll<HTMLElement>('button, .g3-ball, .g3-mini, .g3-title, .g3-wind, .g3-land')) {
      const r = o.getBoundingClientRect();
      const st = getComputedStyle(o);
      if (r.width && st.visibility !== 'hidden' && st.opacity !== '0' && e.clientX > r.left - 10 && e.clientX < r.right + 10 && e.clientY > r.top - 10 && e.clientY < r.bottom + 10) return false;
    }
    return true;
  }

  private key(e: KeyboardEvent) {
    // typing in a box on top of the course isn't playing it
    if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
    if (this.mode === 'fly' && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) return this.endFlyover();
    if (this.mode === 'meter' && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      this.meter.taps++;
      return this.tapSwing();
    }
    if (this.mode !== 'aim') return;
    const bag = this.bag;
    const idx = bag.indexOf(this.club);
    if (e.key === 'ArrowLeft') this.aim -= e.shiftKey ? 0.003 : 0.012;
    else if (e.key === 'ArrowRight') this.aim += e.shiftKey ? 0.003 : 0.012;
    else if (e.key === 'ArrowUp') this.power = Math.min(1, this.power + 0.02);
    else if (e.key === 'ArrowDown') this.power = Math.max(0, this.power - 0.02);
    else if ('wasdx'.includes(e.key) && this.club !== 'putter')
      this.setStrike(
        e.key === 'x' ? 0 : this.spin + (e.key === 's' ? 0.5 : e.key === 'w' ? -0.5 : 0),
        e.key === 'x' ? 0 : this.shape + (e.key === 'd' ? 0.5 : e.key === 'a' ? -0.5 : 0),
      );
    else if (e.key === 'p') this.nextType();
    else if (e.key === 'c') this.overlay.querySelector<HTMLButtonElement>(`[data-club="${bag[(idx + 1) % bag.length]}"]:not(:disabled)`)?.click();
    else if (e.key === ' ' && this.club !== 'putter') this.startSwing();
    else if (e.key === ' ' && this.power > 0.03) this.putt();
    else return;
    e.preventDefault();
  }

  private boost() {
    return this.drink ? drinksOn(this.hole?.id ?? '')[this.drink.kind].boost : 1;
  }
  // what the drink in hand does, if there's one
  private fx() {
    return this.drink ? drinksOn(this.hole?.id ?? '')[this.drink.kind] : null;
  }

  // ---------- the swing ----------

  // The vertical meter (tour courses) stands beside the golfer: power fills
  // upward and the club goes back with it, then the needle and the club come down together to the strike.
  // the clubs in the bag: tour courses and the practice facility carry the wood as well
  private get bag() {
    // a hole's own bag first (the Powder Bowl splits the iron)
    const bag = this.hole.bag ?? this.clubSwing?.bag ?? bagFor(!!this.hole.tour || !!this.drill);
    return this.mods.noWoods ? bag.filter((c) => c !== 'driver' && c !== 'wood') : bag;
  }

  // the clubs and meter for a hole that doesn't set its own (the weekly courses do, or keep the old ones): the club's
  // swing in its games (CLUB_SWING, set by practiceArea and the games that play holes), else none
  // (from Dec 1 the club's swing by default everywhere, Robbie: every course and game, old and new)
  clubSwing: { bag?: ClubId[]; meterPace?: number; meterLook?: 'clear' | 'plain' } | null = CLUB_SWING;
  private get pace() {
    return this.hole.meterPace ?? this.clubSwing?.meterPace ?? 1;
  }
  private get clearMeter() {
    return (this.hole.meterLook ?? this.clubSwing?.meterLook) === 'clear';
  }

  // the swing meter: the vertical one on tour courses, or wherever it's asked for (the members' own holes play the
  // weekly course's meter); the classic one otherwise
  meterStyle: MeterStyle | null = null;
  private style(): MeterStyle {
    return this.meterStyle ?? (this.hole.tour ? 'vertical' : 'classic');
  }

  // a stretch of the bar (from, size as shares of it), across or up depending on the meter
  private span(el: HTMLElement, from: number, size: number) {
    el.style.cssText = this.style() === 'vertical' ? `bottom:${from * 100}%;height:${size * 100}%` : `left:${from * 100}%;width:${size * 100}%`;
  }

  // one point on the bar
  private mark(el: HTMLElement, at: number) {
    el.style.cssText = this.style() === 'vertical' ? `bottom:${at * 100}%` : `left:${at * 100}%`;
  }

  // Where a power sits on the meter: the chipper's stretched scale (on every course since Nov 6), straight otherwise
  private meterAt(p: number) {
    return meterPos(this.club, p);
  }

  // the 100% mark, where full power sits for this club (the wedge and chip read on a stretched scale)
  private markFull() {
    (this.overlay.querySelector('[data-nuke]') as HTMLElement).hidden = !(this.real && this.club === 'driver') || !!this.mods.powerCap;
    (this.overlay.querySelector('[data-full]') as HTMLElement).style.setProperty('--at', `${barX(this.meterAt(1)) * 100}%`);
  }
  private resultTimer = 0;

  // After the strike the clear meter holds a moment with the power you hit, and lights up for a pure strike (gold) or
  // one past 100% (red hot), then fades
  private showResult(box: HTMLElement, p: number, pure: boolean) {
    const pct = this.overlay.querySelector('[data-pct]') as HTMLElement;
    pct.textContent = `${Math.round(p * 100)}%`;
    box.classList.remove('accuracy');
    box.classList.add('result');
    box.classList.toggle('pure', pure);
    box.classList.toggle('overpow', p > 1);
    (this.overlay.querySelector('[data-swing-tip]') as HTMLElement).textContent = '';
    window.clearTimeout(this.resultTimer);
    this.resultTimer = window.setTimeout(() => {
      box.classList.add('fade');
      this.resultTimer = window.setTimeout(() => {
        this.clearResult();
        box.hidden = true;
      }, 350);
    }, 1400);
  }
  private clearResult() {
    window.clearTimeout(this.resultTimer);
    this.resultTimer = 0;
    const box = this.overlay.querySelector('[data-swing]') as HTMLElement;
    box.classList.remove('result', 'pure', 'overpow', 'fade');
  }

  // Tap 1: the power bar starts to fill. Your plan is the gold line on it.
  // a live round's tee (src/live.ts): who you're waiting on before you can tee off, or null to swing
  swingGate: ((strokes: number) => string | null) | null = null;
  private startSwing() {
    if (this.mode !== 'aim' || this.club === 'putter') return;
    const wait = this.swingGate?.(this.strokes);
    if (wait) {
      this.callout(wait, 'Wait for them to tee off', 1800);
      return;
    }
    const drink = this.drink ? drinksOn(this.hole?.id ?? '')[this.drink.kind] : null;
    this.mode = 'meter';
    // a drink can slow the needle, never quicken it (Nov 28, Robbie)
    this.meter = { phase: 'power', p: 0, d: 0, x: barX(0), speed: Math.min(1, drink?.needle ?? 1), half: 0, taps: 0, tapped: performance.now(), at: performance.now(), from: 0, curve: [0] };
    const kind0 = this.drink?.kind;
    this.meter.curve = fillCurve(this.club, this.meter.speed * this.pace, !!kind0 && drinksOn(this.hole?.id ?? '')[kind0].boost > 1);
    this.easeOff = this.frameAvg > 1 / 52;
    const m = this.overlay.querySelector('[data-swing]') as HTMLElement;
    m.hidden = false;
    this.clearResult();
    m.classList.remove('accuracy', 'over');
    m.classList.toggle('vertical', this.style() === 'vertical');
    // the redrawn meter (the Powder Bowl, Nov 24): taller, a mark at 100%, a brighter strike zone, the % after the strike
    m.classList.toggle('clear', this.clearMeter);
    // (the wedge and chip read on a stretched scale: the 100% mark moves for them, see markFull)
    m.classList.toggle('stretched', stretched(this.club));
    this.markFull();
    // what you're drinking shows on the meter: for the lager or Reginald's fireball the
    // overswing at the top of the bar turned to fire (swing into it: that's the extra distance), and a tag saying which
    const kind = this.drink?.kind;
    m.classList.toggle('boost', kind === 'lager' || kind === 'fireball');
    m.classList.toggle('fireball', kind === 'fireball');
    const tag = this.overlay.querySelector('[data-swing-tag]') as HTMLElement;
    tag.hidden = !drink || (kind === 'water' && drink.wind === 1);
    if (drink && kind) tag.textContent = `${pour(kind, this.hole, this.houseMenu).name} · ${drink.job.split(':')[0]}${drink.boost > 1 ? ' · swing into the fire' : ''}`;
    // righties have the meter on the left, out of the way of the golfer; lefties on the right
    m.classList.toggle('lefty', this.golfer.spec.hand === 'left');
    this.mark(this.overlay.querySelector('[data-plan]') as HTMLElement, barX(this.meterAt(this.power)));
    const goal = this.overlay.querySelector('[data-planmark]') as HTMLElement;
    goal.style.setProperty('--at', `${barX(this.meterAt(this.power)) * 100}%`);
    goal.textContent = `${Math.round(this.power * 100)}%`;
    // the 100 mark makes way for the plan's when they'd sit on each other
    (this.overlay.querySelector('[data-full]') as HTMLElement).hidden = barX(this.meterAt(1)) - barX(this.meterAt(this.power)) < 0.07;
    (this.overlay.querySelector('[data-gold]') as HTMLElement).style.cssText = 'display:none';
    (this.overlay.querySelector('[data-pure]') as HTMLElement).style.cssText = 'display:none';
    (this.overlay.querySelector('[data-swing-tip]') as HTMLElement).textContent = 'Tap at the gold mark';
    this.hint('');
    this.showTip('');
    sfx('tick');
    this.meter.at = this.last;
    this.span(this.overlay.querySelector('[data-fill]') as HTMLElement, barX(0), 1 - barX(0));
    this.drawMeter();
  }

  // A swing nobody finished: back to lining it up, no stroke
  private standDown() {
    this.mode = 'aim';
    this.aimSince = performance.now();
    (this.overlay.querySelector('[data-swing]') as HTMLElement).hidden = true;
    (this.overlay.querySelector('[data-swing-tip]') as HTMLElement).textContent = '';
    this.golfer.holdClub(this.club);
    this.golfer.setPose('address');
    this.callout('No swing', 'No stroke. Tap when you’re ready', 1500);
  }

  // How far along the meter is at a moment, onto this.meter (p, x). Returns how long ago it ran out, in ms (under 0: it hasn't).
  private readMeter(at: number) {
    const m = this.meter;
    const secs = Math.max(0, (at - m.at) / 1000);
    if (m.phase === 'power') {
      m.p = curveAt(m.curve, secs);
      m.x = barX(this.meterAt(m.p));
      return (secs - curveSecs(m.curve)) * 1000;
    }
    const end = IMPACT - m.half - 0.15;
    const speed = m.speed * this.pace;
    m.x = Math.max(end, m.from - speed * secs);
    return (secs - (m.from - end) / speed) * 1000;
  }

  // where the needle is on the bar, as a transform (it's as long as the bar, so its own size is the bar's)
  private along(x: number) {
    const at = Math.max(0, x) * 100;
    return this.style() === 'vertical' ? `translate3d(0, ${-at}%, 0)` : `translate3d(${at}%, 0, 0)`;
  }

  // Put the line and the fill where this.meter says: by transform only, so the page is never laid out again for it
  private drawMeter() {
    const m = this.meter;
    const needle = this.overlay.querySelector('[data-needle]') as HTMLElement;
    const fill = this.overlay.querySelector('[data-fill]') as HTMLElement;
    needle.style.transform = this.along(m.x);
    fill.style.transform = `${this.style() === 'vertical' ? 'scaleY' : 'scaleX'}(${(barX(this.meterAt(m.p)) - barX(0)) / (1 - barX(0))})`;
  }

  // Tap 2 sets the power; tap 3 strikes it.
  // Both take the line exactly where it was last drawn (m.p, m.x): what you saw is what you get. Never work it out again here.
  private tapSwing() {
    if (this.mode !== 'meter') return;
    const m = this.meter;
    if (m.phase === 'power') {
      const drink = this.drink ? drinksOn(this.hole?.id ?? '')[this.drink.kind] : null;
      // the Short Pour (a Midway curse): however far you take it back, it's capped
      if (this.mods.powerCap && this.club !== 'putter') m.p = Math.min(m.p, this.mods.powerCap);
      m.phase = 'accuracy';
      const fire = (drink?.boost ?? 1) > 1;
      m.half = goldHalf(this.club, m.p, (drink?.sweet ?? 1) * TYPES[this.type].sweet, this.style(), fire);
      m.speed = returnSpeed(this.club, m.p, Math.min(1, drink?.needle ?? 1), this.style(), fire);
      m.from = m.x;
      m.at = this.last;
      m.tapped = performance.now();
      const box = this.overlay.querySelector('[data-swing]') as HTMLElement;
      box.classList.add('accuracy');
      this.span(this.overlay.querySelector('[data-gold]') as HTMLElement, IMPACT - m.half, m.half * 2);
      this.span(this.overlay.querySelector('[data-pure]') as HTMLElement, IMPACT - m.half * PURE, m.half * PURE * 2);
      (this.overlay.querySelector('[data-swing-tip]') as HTMLElement).textContent = m.p > 1 ? (fire ? 'In the fire! Tap in the gold' : this.real && this.club === 'driver' && m.p >= NUKE_FROM ? 'In the red! Hit the gold to nuke it' : 'Overswing! Tap in the gold') : 'Tap in the gold';
      sfx('tick');
      return;
    }
    const miss = m.x - IMPACT;
    const error = accuracyError(miss, m.half);
    const box = this.overlay.querySelector('[data-swing]') as HTMLElement;
    (this.overlay.querySelector('[data-swing-tip]') as HTMLElement).textContent = '';
    if (this.clearMeter) this.showResult(box, m.p, error === 0);
    else box.hidden = true;
    const off = Math.round((m.p - this.power) * 100);
    const power = `${Math.round(m.p * 100)}%${Math.abs(off) >= 4 ? (off > 0 ? ' · long' : ' · short') : ''}`;
    // a bomb: full power, and the inner part of the bright heart (the vertical meter's gold is wider, the heart isn't)
    // on real flight only a swing into the red is nuked; a pure one short of that goes to the marker
    const real = this.real && this.club === 'driver' ? drive(m.p, error) : null;
    const bomb = real ? real.nuked : this.club === 'driver' && Math.abs(miss) <= m.half * PURE * 0.7 && m.p >= 0.97;
    if (bomb) this.bombSwing = true;
    else if (this.real) {
      const s = strikeWord(this.club, this.type, m.p, error);
      this.callout(s.word, s.way ? `${Math.round(m.p * 100)}% · ${s.way}` : power, error === 0 ? 1100 : 900);
    } else if (error === 0) this.callout('Pure', power, 900);
    else if (Math.abs(error) <= 0.12) this.callout('Good', power, 800);
    else this.callout(Math.abs(error) > 0.5 ? (error > 0 ? 'Slice' : 'Hook') : error > 0 ? 'Push' : 'Pull', power, 900);
    this.power = real ? real.power : m.p;
    // on the vertical meter the club is already back down at the ball: straight into the strike
    // a bomb starts from the top so you see the whole downswing in slow motion
    this.swing(error, this.bombSwing ? 'top' : this.style() === 'vertical' ? 'impact' : 'start');
  }

  // A putt goes where you aim it, as hard as you pulled it back.
  // The putter is already back where you pulled it to: let go and it comes through.
  private putt() {
    this.swing(0, 'top');
  }

  private swing(error: number, from: 'start' | 'top' | 'impact' = 'start') {
    this.mode = 'swing';
    this.setView('play');
    const power = this.power;
    const club = this.club;
    this.golfer.swingClub(club, Math.min(1, power), () => this.hit(club, power, error), undefined, from);
    if (club !== 'putter') window.setTimeout(() => sfx('whoosh'), from === 'impact' ? 0 : 500);
  }

  private hit(club: ClubId, power: number, error: number) {
    const full = club !== 'putter';
    // the swing's own error, before the lie adds any (the shot log keeps this one)
    const swingError = error;
    // out of thick rough a mishit goes further astray; one in the gold doesn't
    this.lastShot = { pos: { ...this.pos }, strokes: this.strokes };
    const fx = full ? this.fx() : null;
    if (!fx?.clean) error += lieScatter(this.hole, this.pos, club, Math.random(), error);
    const flier = full && this.real && !fx?.clean && !this.scripted && isFlier(surfaceAt(this.hole, this.pos), club, power, Math.random());
    if (flier && !this.bombSwing) this.callout('Flyer', 'It jumped out of the rough', 1400);
    const type = full ? this.type : 'stock';
    const shot: Shot = { type, flier, angle: this.aim, power, club, error, clock: this.clock, boost: full ? this.boost() * (this.bombSwing ? BOMB : 1) : 1, spin: full ? this.spin : 0, shape: full ? this.shape : 0, wind: full ? this.shotWind() : undefined, cleanLie: !!fx?.clean };
    let r = this.scripted ?? simulate(this.hole, this.pos, shot);
    if (this.drill?.catch && !this.scripted) r = this.drill.catch(r);
    this.scripted = null;
    this.lastPlayed = { club, power, aim: this.aim, from: { ...this.pos }, r };
    if (!this.practice && !this.drill)
      this.onShotLog?.({ c: club, p: Math.round(power * 100) / 100, e: Math.round(swingError * 100) / 100, f: [Math.round(this.pos.x), Math.round(this.pos.y)], t: [Math.round(r.end.x), Math.round(r.end.y)], l: surfaceAt(this.hole, this.pos), x: r.penalty ? 1 : 0, i: r.holed ? 1 : 0, ...(r.data ? { s: Math.round(shot.spin! * 10) / 10, ...(type !== 'stock' ? { y: type } : {}), ...(flier ? { j: 1 as const } : {}), r: Math.round(runOf(r, this.pos)) } : {}) });
    // every shot starts from a stock strike
    this.setStrike(0, 0);
    this.setType('stock');
    const practice = this.practice;
    if (this.drill) {
      const el = this.overlay.querySelector('[data-shots]');
      if (el) el.textContent = String(Number(el.textContent) + 1);
    }
    this.onShot?.();
    if (this.drink && club !== 'putter' && !practice) {
      if (this.drink.shots < HOLE_LONG) this.drink.shots--;
      if (this.drink.shots <= 0) this.drink = null;
      this.showDrink();
    }
    if (!practice) {
      this.strokes++;
      this.setStrokes();
      r.zones.forEach((z) => this.zones.add(z));
      this.onStroke?.(this.strokes);
    }
    this.mode = 'roll';
    // on tour courses, an approach that might go in gets the slow-motion treatment as it tracks toward the hole:
    // one that drops, or one that comes within a couple of feet of it
    let slow: { from: number; to: number } | null = null;
    if (full && !r.penalty && this.hole.tour && !this.drill) {
      let near = r.frames[0];
      let gap = Infinity;
      for (const f of r.frames) {
        const d = Math.hypot(f.x - this.hole.cup.x, f.y - this.hole.cup.y);
        if (d < gap) {
          gap = d;
          near = f;
        }
      }
      const at = r.holed ? r.duration : near.t;
      if (r.holed || gap < 2.5) slow = { from: Math.max(0.1, at - 1.6), to: at + 0.3 };
    }
    this.shot = { r, t: 0, from: { ...this.pos }, club, next: 0, practice, clock: shot.clock, settle: settleTime(r), slow, flier };
    this.trailPts = [];
    this.power = 0;
    const trail = this.trail.material as THREE.LineBasicMaterial;
    trail.color.set(this.bombSwing ? '#ffcf4a' : '#ffffff');
    trail.opacity = this.bombSwing ? 0.95 : 0.55;
    if (this.bombSwing) {
      this.bombSwing = false;
      this.bombShake = 0.6;
      sfx('bomb');
      const flash = this.overlay.querySelector('[data-flash]') as HTMLElement | null;
      flash?.classList.remove('go');
      void flash?.offsetWidth;
      flash?.classList.add('go');
      // the first moments off the face in slow motion, then let it fly
      if (!this.shot!.slow) this.shot!.slow = { from: 0, to: 0.9 };
      const land = r.sounds.find((x) => x.s === 'land' || x.s === 'splash');
      const at = land ? r.frames.find((f) => f.t >= land.t) : null;
      const carry = at ? Math.hypot(at.x - this.shot!.from.x, at.y - this.shot!.from.y) : 0;
      this.callout('Absolutely nuked 🚀', carry ? `${yd(carry)} carry` : 'Pure', 3000);
      (this.overlay.querySelector('[data-callout]') as HTMLElement).classList.add('bomb');
    } else sfx(club === 'putter' ? 'tick' : club === 'driver' ? 'crack' : 'thump');
    this.follow.set(Math.sin(this.aim), 0, -Math.cos(this.aim));
  }

  // The speed-up button (Dec 26, Robbie): there only while there's some of the shot left worth skipping
  private hurrying = false;
  private rate = 1;
  private showHurry(rolling: boolean) {
    const s = this.shot;
    const on = rolling && !!s && (this.hurrying || (s.t > 0.4 && s.settle - s.t > 0.8));
    const el = this.overlay.querySelector('[data-hurry]');
    if (!el || (el.classList.contains('show') === on && el.classList.contains('on') === this.hurrying)) return;
    el.classList.toggle('show', on);
    el.classList.toggle('on', this.hurrying);
  }

  private stepShot(dt: number) {
    const s = this.shot!;
    const slow = !this.hurrying && !!s.slow && s.t >= s.slow.from && s.t < s.slow.to;
    this.focus(slow);
    s.t += dt * (slow ? 0.4 : 1);
    const f = s.r.frames;
    while (s.next < s.r.sounds.length && s.r.sounds[s.next].t <= s.t) {
      const k = s.r.sounds[s.next++].s;
      if (k === 'wall') sfx('clank');
      else if (k === 'post') sfx('board');
      else if (k === 'pin') {
        // off the flagstick: it rattles, and the pole shivers
        sfx('pin');
        buzz([35, 50, 20]);
        this.pinShake = 1;
        if (!s.r.holed) this.callout('Off the stick', '', 1100);
      }
      else if (k === 'land') {
        sfx('bounce');
        this.puff(this.ball.position);
        if (s.r.data?.surf === 'green' && !s.marked) {
          s.marked = true;
          this.pitchMark(s.r.data.land);
        }
      } else if (k === 'sand') {
        sfx('thump');
        this.puff(this.ball.position, '#e9dcb2');
      } else if (k === 'splash') {
        const lava = wetIn(this.hole, { x: this.ball.position.x, y: -this.ball.position.z }, this.shot!.clock)?.look === 'lava';
        sfx(lava ? 'fire' : 'swish');
        const level = this.world?.bite?.(this.ball.position, this.follow);
        if (level != null) {
          // Crocodile Island: the shot isn't over until they've had it
          s.bite = { t: s.t, level };
          s.settle = Math.max(s.settle, s.t + BITE.over - 0.3);
        } else this.splash(this.ball.position, lava);
      } else if (k === 'lip') {
        sfx('doink');
        this.callout('Lipped out', '', 1000);
      } else if (k === 'hop') {
        sfx('doink');
        this.callout('Too firm', 'It hopped the hole', 1100);
      } else if (k === 'vent') {
        sfx('whoosh');
        this.puff(this.ball.position, '#f1efe9');
      } else if (k === 'portal') {
        sfx('thump');
        this.callout(this.hole.theme === 'haunted' ? 'Into the coffin…' : 'Down the tunnel', '', 1400);
      }
    }
    // down a tunnel: out of sight until it rolls out of the far end
    const tunnel = s.r.sounds.find((x) => x.s === 'portal');
    this.ball.visible = (!tunnel || s.t < tunnel.t || s.t >= s.r.duration) && !(s.bite && s.t > s.bite.t + BITE.snap);
    let i = 0;
    while (i < f.length - 1 && f[i + 1].t < s.t) i++;
    const a = f[i];
    const b = f[Math.min(i + 1, f.length - 1)];
    const k = b.t > a.t ? Math.min(1, (s.t - a.t) / (b.t - a.t)) : 1;
    const x = a.x + (b.x - a.x) * k;
    const y = a.y + (b.y - a.y) * k;
    const z = a.z + (b.z - a.z) * k;
    const prev = this.ball.position.clone();
    this.ball.position.copy(w3(x, y, z + BALL_R));
    if (s.practice && this.drill?.ticker) {
      const tk = this.overlay.querySelector('[data-ticker]') as HTMLElement | null;
      if (tk) {
        tk.hidden = false;
        tk.textContent = this.drill.ticker(s.from, { x, y });
      }
    }
    if (s.bite) {
      // bobbing there, for a moment
      const k = s.t - s.bite.t;
      this.ball.position.y = s.bite.level + 0.2 + Math.sin(k * 11) * 0.18;
      if (!s.bite.heard && k > BITE.up - 0.05) {
        s.bite.heard = true;
        sfx('chomp');
      }
      if (!s.bite.shut && k > BITE.snap) {
        s.bite.shut = true;
        this.bombShake = 0.55;
        buzz([60, 40, 90]);
      }
    }
    this.ballSink = 0;
    const mv = this.ball.position.clone().sub(prev);
    mv.y = 0;
    // a ball zipping back toward you doesn't swing the camera round with it
    const back = !!s.r.data && mv.dot(this.follow) < 0 && mv.length() < 12 * dt;
    if (mv.lengthSq() > 1e-4 && !back) this.follow.lerp(mv.normalize(), Math.min(1, dt * 2.5)).normalize();
    const dist = Math.hypot(b.x - a.x, b.y - a.y) * (dt / Math.max(1e-3, b.t - a.t));
    this.ball.rotateOnWorldAxis(new THREE.Vector3(this.follow.z, 0, -this.follow.x).normalize(), -dist / BALL_R);
    this.trailPts.push(this.ball.position.clone());
    if (this.trailPts.length > TRAIL) this.trailPts.shift();
    this.drawTrail();
    // a held finish waits for the very last of the roll, so a check, a zip back or a release is all seen
    if (s.t >= (s.practice && this.drill?.hold ? s.r.duration + 0.25 : s.settle + 0.3)) {
      this.focus(false);
      this.endShot();
    }
  }

  // Tiger vision: the edges of the screen fall into shadow
  private focus(on: boolean) {
    this.overlay.querySelector('[data-focus]')?.classList.toggle('on', on);
  }

  // back to the tee (or the next spot) for another go
  private backToStation() {
    // a contest moves you on to the next spot, lined up on the pin
    if (this.drill?.advance) {
      this.drill.at = (this.drill.at + 1) % this.drill.stations.length;
      const el = this.overlay.querySelector('[data-station-name]');
      if (el) el.textContent = this.drill.stations[this.drill.at].name;
      const at = this.drill.stations[this.drill.at].at;
      this.aim = Math.atan2(this.hole.cup.x - at.x, this.hole.cup.y - at.y);
    }
    this.pos = this.drill ? { ...this.drill.stations[this.drill.at].at } : { ...this.hole.tee };
    this.placeBall();
    this.trailPts = [];
    this.drawTrail();
    window.setTimeout(() => this.mode === 'roll' && this.toAim(), 1200);
  }

  // the Daily Shot's held finish: the ball where it came to rest, a line from it to the pin, and Next
  private hold: { line: THREE.Line; btn: HTMLElement; timer: number } | null = null;
  private holdFinish(last: { x: number; y: number; z: number }, end: boolean, noLine = false) {
    this.ball.position.copy(w3(last.x, last.y, last.z + BALL_R));
    const cup = this.hole.cup;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 24; k++) {
      const x = last.x + ((cup.x - last.x) * k) / 24;
      const y = last.y + ((cup.y - last.y) * k) / 24;
      pts.push(w3(x, y, heightAt(this.hole, x, y) + 0.12));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.85, fog: false, toneMapped: false }));
    line.frustumCulled = false;
    line.visible = !noLine; // in the water, or in the cup: nothing to measure
    this.scene.add(line);
    const btn = document.createElement('button');
    btn.className = 'g3-next';
    btn.textContent = this.drill?.nextLabel?.() ?? 'Next shot ›';
    this.overlay.appendChild(btn);
    const go = () => {
      if (!this.hold) return;
      this.clearHold();
      if (end) {
        this.mode = 'done';
        this.drill?.onNext?.();
      } else this.backToStation();
    };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      go();
    });
    this.hold = { line, btn, timer: window.setTimeout(go, 5000) };
  }
  private clearHold() {
    if (!this.hold) return;
    window.clearTimeout(this.hold.timer);
    this.scene.remove(this.hold.line);
    this.hold.line.geometry.dispose();
    this.hold.btn.remove();
    this.hold = null;
  }

  private endShot() {
    const s = this.shot!;
    this.shot = null;
    if (s.bite) this.ball.visible = true;
    const tk = this.overlay.querySelector('[data-ticker]') as HTMLElement | null;
    if (tk) tk.hidden = true;
    const r = s.r;
    if (s.practice) {
      // tell them how it went, then put the ball back on the tee
      const last = r.frames[r.frames.length - 1];
      const d = Math.hypot(last.x - this.hole.cup.x, last.y - this.hole.cup.y);
      const lost = r.penalty ? this.lost(last, s.clock + r.duration) : '';
      if (this.drill?.targets) this.rangeReport(s.from, r, lost);
      else {
        const said = this.drill?.report?.({ holed: r.holed, lost: r.penalty, from: s.from, end: last });
        this.callout(said ?? (r.holed ? 'In the hole!' : lost || `${away(d, surfaceAt(this.hole, last) === 'green')} from the pin`), this.drill?.tag?.() ?? 'Practice', this.drill?.hold ? 5000 : 1600);
      }
      const more = this.drill?.onResult?.({ ft: r.penalty || r.holed ? (r.holed ? 0 : null) : Math.round(Math.hypot(last.x - this.hole.cup.x, last.y - this.hole.cup.y) * SCALE * 10) / 10, holed: r.holed, lost: r.penalty, from: s.from, end: { x: last.x, y: last.y } });
      if (this.drill?.hold) return this.holdFinish(last, more === false, r.penalty || r.holed);
      if (more === false) {
        this.mode = 'done';
        return;
      }
      this.backToStation();
      return;
    }
    if (this.spot === undefined) this.spot = r.holed ? { ...this.hole.cup } : r.penalty ? null : { ...r.end };
    if (r.holed) {
      sfx('pop');
      // quiet: the cup's own sound, and a soft clap only for an ace
      if (this.strokes === 1) window.setTimeout(() => sfx('clap'), 250);
      this.holedFrames = r.frames;
      // a chip-in, a birdie or better, or anything holed in a bar game: the celebration bought in the Pro Shop
      if (this.drill || s.club !== 'putter' || this.strokes < this.hole.par) this.celebrate();
      const feats = [...this.zones];
      if (this.strokes === 1) feats.push('ace');
      if (s.club === 'wedge' || s.club === 'chip') feats.push('chipin');
      return this.finish(feats);
    }
    // the Magnet: close enough on the green and it drops
    if (!r.penalty && this.mods.magnet && surfaceAt(this.hole, r.end) === 'green' && Math.hypot(r.end.x - this.hole.cup.x, r.end.y - this.hole.cup.y) * SCALE <= MAGNET_FT) {
      sfx('pop');
      this.callout('The Magnet', 'Pulled it in', 1600);
      this.pos = { ...this.hole.cup };
      return this.finish([...this.zones], 1600);
    }
    // the Express Lane: a tee shot into the circle goes to the front of the green
    const lane = this.mods.express;
    if (!r.penalty && lane && this.strokes === 1 && Math.hypot(r.end.x - lane.x, r.end.y - lane.y) <= lane.r) {
      this.callout('Express Lane', 'Straight to the green', 1800);
      this.pos = { ...lane.to };
      this.placeBall();
      this.trailPts = [];
      this.drawTrail();
      window.setTimeout(() => this.mode === 'roll' && this.toAim(), 900);
      return;
    }
    if (r.penalty) {
      this.strokes++;
      this.setStrokes();
      this.onStroke?.(this.strokes);
      const last = r.frames[r.frames.length - 1];
      const roof = this.hole.roofs?.some((rf) => inPoly(last, rf.poly)) || this.hole.stuck?.some((p) => inPoly(last, p));
      // tour courses: drop beside where it went in, as the real game does; classic courses play it again
      const drop = this.hole.tour && !roof ? dropPoint(this.hole, r.frames, s.from) : null;
      if (drop) this.pos = drop;
      this.callout(roof ? 'On the roof' : s.bite ? 'Eaten by a crocodile' : this.lost(last, s.clock + r.duration), drop ? (this.hole.drops?.some((d) => d.x === drop.x && d.y === drop.y) ? 'Penalty stroke. Drop on the island.' : this.hole.dropAcross ? (drop.x === this.hole.drop?.x ? 'Penalty stroke. Drop on the bank.' : 'Penalty stroke. Play it again.') : 'Penalty stroke. Drop where it went in.') : 'Penalty stroke. Play it again.', 1800);
      sfx('sad');
      this.golfer.setPose('groan');
    } else this.pos = r.end;
    if (this.strokes >= this.hole.par + MAX_OVER) {
      this.callout('Picked up', `Par + ${MAX_OVER} is the limit`, 2200);
      this.strokes = this.hole.par + MAX_OVER;
      this.setStrokes();
      return this.finish([], 2200);
    }
    this.placeBall();
    this.trailPts = [];
    this.drawTrail();
    window.setTimeout(() => this.mode === 'roll' && this.toAim(), r.penalty ? 1000 : 250);
  }

  // where a lost ball went: the drink, the sea, the lava, or just out of bounds
  private lost(at: V2, clock: number) {
    const w = wetIn(this.hole, at, clock);
    return !w ? 'Out of bounds' : w.look === 'lava' ? 'Into the lava' : w.look === 'sea' ? 'In the sea' : 'In the drink';
  }

  // the moment a hole is done, before the reaction and the pause (round.ts pops a birdie or better here)
  onHoleDone?: (strokes: number, par: number) => void;
  private finish(feats: string[], delay = 0) {
    this.mode = 'done';
    this.onHoleDone?.(this.strokes, this.hole.par);
    const name = scoreName(this.strokes, this.hole.par);
    // the reaction to the score; a hole in one is shown again first, in slow motion from down by the cup
    const kind = reactionFor(this.strokes, this.hole.par);
    const frames = this.holedFrames;
    this.holedFrames = null;
    let extra = 0;
    if (kind === 'ace' && frames && frames.length > 1) {
      const end = frames[frames.length - 1].t;
      this.replay = { frames, t: 0, end };
      extra = 1200;
    } else this.startReaction(kind);
    const count = `${this.strokes} ${this.strokes === 1 ? 'stroke' : 'strokes'}`;
    if (this.strokes < this.hole.par + MAX_OVER || delay === 0) this.callout(name, count, 2400);
    const pin = this.world?.root.getObjectByName('pin');
    if (pin) pin.position.y += 1.2;
    this.orbit = 0;
    // a hole the admin jumped away from never reports
    const done = this.resolve;
    // on to the card once the moment's over: the usual pause, and never in the middle of the replay or the reaction
    // (a slow phone plays them slower than the clock on the wall); a tap skips both
    const started = performance.now();
    const wait = () => {
      if (this.resolve !== done) return;
      const busy = !!this.replay || this.clock < this.closeUntil - 0.3;
      if (busy || performance.now() - started < 2800 + delay + extra) return void window.setTimeout(wait, 150);
      done?.({ strokes: this.strokes, feats: [...new Set(feats)], spot: this.spot ?? null });
    };
    window.setTimeout(wait, 2800 + delay);
  }

  // your golfer reacts, with the camera close on them for it
  private startReaction(kind: Reaction) {
    this.golfer.react(kind);
    this.closeUntil = this.clock + (kind === 'ace' ? 2.9 : 2.5);
    // a cut to them, as on television, not a long pan across the course
    this.snapCamera();
  }

  // the ace's replay: the ball along its path again, slowed right down, then the reaction
  private stepReplay(dt: number) {
    const rp = this.replay;
    if (!rp) return;
    rp.t += dt * REPLAY_SPEED;
    const f = rp.frames;
    let i = 0;
    while (i < f.length - 1 && f[i + 1].t < rp.t) i++;
    const a = f[i];
    const b = f[Math.min(i + 1, f.length - 1)];
    const k = b.t > a.t ? Math.min(1, (rp.t - a.t) / (b.t - a.t)) : 1;
    this.ball.visible = true;
    this.ball.position.copy(w3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k + BALL_R));
    if (rp.t >= rp.end) this.endReplay();
  }

  private endReplay() {
    const rp = this.replay;
    if (!rp) return;
    this.replay = null;
    const last = rp.frames[rp.frames.length - 1];
    this.ball.position.copy(w3(last.x, last.y, last.z + BALL_R));
    sfx('clap');
    this.startReaction('ace');
  }

  // On the range: how far it carried, how far it went, and which flag it finished by.
  private rangeReport(from: V2, r: Result, lost: string) {
    const last = r.frames[r.frames.length - 1];
    const land = r.sounds.find((x) => x.s === 'land' || x.s === 'sand' || x.s === 'splash');
    const at = land ? (r.frames.find((f) => f.t >= land.t) ?? last) : last;
    const carry = Math.round(Math.hypot(at.x - from.x, at.y - from.y));
    const total = Math.round(Math.hypot(last.x - from.x, last.y - from.y));
    if (lost) return this.callout(`${yd(carry)} carry`, lost, 2200);
    const near = this.drill!.targets!.map((t) => ({ t, d: Math.hypot(last.x - t.at.x, last.y - t.at.y) })).sort((a, b) => a.d - b.d)[0];
    this.callout(`${yd(carry)} carry`, `${yd(total)} total${near && near.d < 30 ? ` · ${yd(near.d)} from the ${near.t.label}` : ''}`, 2200);
  }

  // The short game: on to the next spot round the practice green.
  private nextStation() {
    const d = this.drill;
    if (!d || this.mode !== 'aim') return;
    d.at = (d.at + 1) % d.stations.length;
    this.pos = { ...d.stations[d.at].at };
    this.aim = Math.atan2(this.hole.cup.x - this.pos.x, this.hole.cup.y - this.pos.y);
    this.placeBall();
    const el = this.overlay.querySelector('[data-station-name]');
    if (el) el.textContent = d.stations[d.at].name;
    this.toAim();
    this.snapCamera();
    sfx('tick');
  }

  // any hole, any time: the one you're on starts over
  private holeMenu() {
    const m = this.menu!;
    const sheet = document.createElement('div');
    sheet.className = 'g3-holes';
    const row = (n: string, i: number) =>
      `<button data-i="${i}"${i + 1 === this.number ? ' class="on"' : ''}><b>${i + 1}</b>${n}${i + 1 === this.number ? '<em>Restart</em>' : ''}</button>`;
    sheet.innerHTML = `<div class="g3-holes-card admin"><small>Go to hole</small>${m.names.map(row).join('')}</div>`;
    sheet.onclick = (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-i]');
      sheet.remove();
      if (b) m.pick(Number(b.dataset.i));
    };
    this.overlay.appendChild(sheet);
  }

  private drawTrail() {
    const attr = this.trail.geometry.attributes.position as THREE.BufferAttribute;
    this.trailPts.forEach((p, i) => attr.setXYZ(i, p.x, p.y, p.z));
    attr.needsUpdate = true;
    this.trail.geometry.setDrawRange(0, this.trailPts.length);
    // the tracer's colours, from the tail (0) to the ball (1)
    const tr = this.gear.tracer;
    if (tr) {
      const col = this.trail.geometry.attributes.color as THREE.BufferAttribute;
      const n = this.trailPts.length;
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) : 1;
        if (tr === 'fire') c.set('#c4200a').lerp(new THREE.Color('#ff8a1a'), Math.min(1, t * 1.4)).lerp(new THREE.Color('#ffe14a'), Math.max(0, t - 0.8) * 5);
        else if (tr === 'rainbow') c.setHSL((1 - t) * 0.8, 1, 0.55);
        else if (tr === 'comet') c.set('#2a5fb0').lerp(new THREE.Color('#ffffff'), t * t);
        else c.set(tr === 'green' ? '#3fbf6a' : tr === 'gold' ? '#f2d06a' : this.gear.topColor);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    // the comet's glowing head, and the molten ball's halo, ride with the ball while it flies
    this.glow.visible = (tr === 'comet' && this.trailPts.length > 2) || this.gear.ball === 'molten';
    if (this.glow.visible) {
      this.glow.position.copy(this.ball.position);
      this.glow.scale.setScalar(tr === 'comet' && this.trailPts.length > 2 ? 4.2 : 1.6);
      (this.glow.material as THREE.SpriteMaterial).color.set(tr === 'comet' && this.trailPts.length > 2 ? '#bfe4ff' : '#ff8a2a');
    }
  }

  // ---------- the Members' Course duel (Nov 20): the designer's ghost ball, shot for shot, and their showcase ----------
  // called each time the golfer comes to address a ball, with the strokes taken on the hole so far
  onAimStart: ((stroke: number) => void) | null = null;
  // where the ball lies now, and where the tee shot came to rest (a card keeps both so it can be picked up mid-hole)
  ballAt(): { pos: V2; spot: V2 | null } {
    return { pos: { ...this.pos }, spot: this.spot ?? null };
  }
  // the ball has come to rest and the next shot is up (the round's fairway and green pops wait for this)
  onRest: (() => void) | null = null;
  // ghost balls, one per key: the duel's designer, or each member of a live round (src/live.ts)
  private ghostBalls = new Map<string, { ball: THREE.Mesh; tag: THREE.Sprite; line: THREE.Line; pts: THREE.Vector3[]; frames: Frame[]; holed: boolean; t: number }>();
  private showcaseAnim: ((clock: number, dt: number) => void)[] = [];
  // a ghost's stroke flies as a pale gold ball with its own tracer and their name over it, then rests there
  ghostShot(r: Result, name: string, label: string, key = 'ghost') {
    if (!this.world) return;
    let gb = this.ghostBalls.get(key);
    if (!gb) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R * 1.15, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.8, fog: false }));
      const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.7, fog: false, toneMapped: false }));
      line.frustumCulled = false;
      const tag = nameTag(name, label);
      this.scene.add(ball, line, tag);
      gb = { ball, tag, line, pts: [], frames: [], holed: false, t: 0 };
      this.ghostBalls.set(key, gb);
    }
    gb.frames = r.frames;
    gb.holed = r.holed;
    gb.t = 0;
    gb.pts = [];
    gb.ball.visible = true;
    gb.tag.visible = true;
    const old = gb.tag.material.map;
    gb.tag.material.map = (nameTag(name, label).material as THREE.SpriteMaterial).map;
    old?.dispose();
  }
  clearGhostBall() {
    for (const gb of this.ghostBalls.values()) {
      this.scene.remove(gb.ball, gb.tag, gb.line);
      gb.ball.geometry.dispose();
      gb.line.geometry.dispose();
    }
    this.ghostBalls.clear();
  }
  private stepGhost(dt: number) {
    for (const gb of this.ghostBalls.values()) {
      if (!gb.frames.length) continue;
      const end = gb.frames[gb.frames.length - 1];
      gb.t = Math.min(gb.t + dt, end.t);
      let i = 0;
      while (i < gb.frames.length - 1 && gb.frames[i + 1].t <= gb.t) i++;
      const a = gb.frames[i];
      const b = gb.frames[Math.min(i + 1, gb.frames.length - 1)];
      const k = b.t > a.t ? (gb.t - a.t) / (b.t - a.t) : 1;
      const p = w3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k + BALL_R);
      gb.ball.position.copy(p);
      if (!gb.pts.length || gb.pts[gb.pts.length - 1].distanceTo(p) > 0.4) {
        gb.pts.push(p.clone());
        gb.line.geometry.dispose();
        gb.line.geometry = new THREE.BufferGeometry().setFromPoints(gb.pts.slice(-80));
      }
      gb.tag.position.copy(p).add(new THREE.Vector3(0, 3.2, 0));
      // in the hole: the ball goes, the tag stays at the cup
      if (gb.t >= end.t && gb.holed) gb.ball.visible = false;
    }
  }
  // the designer's showcase on this hole: a banner over the tee with their course's name, and by the green a scoreboard
  // with their face and their score here, and a small crowd of members watching
  showcase(o: { course: string; name: string; face: string | null; score: number; par: number }) {
    if (!this.world) return;
    const h = this.hole;
    const root = this.world.root;
    const board = (w: number, ht: number, draw: (x: CanvasRenderingContext2D, c: HTMLCanvasElement) => void) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = Math.round((512 * ht) / w);
      const x = c.getContext('2d')!;
      draw(x, c);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, ht), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, fog: false }));
      return { m, t, x, c };
    };
    const poles = (g: THREE.Group, w: number, ht: number) => {
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, ht, 8), new THREE.MeshStandardMaterial({ color: '#2b2b2b', metalness: 0.6, roughness: 0.4 }));
        pole.position.set((side * w) / 2, ht / 2, -0.1);
        g.add(pole);
      }
    };
    // the banner: out ahead on the left of the drive, facing back to the tee (behind the tee it filled the camera)
    const back = { x: h.tee.x + Math.sin(h.aim) * 75 - Math.cos(h.aim) * 22, y: h.tee.y + Math.cos(h.aim) * 75 + Math.sin(h.aim) * 22 };
    const banner = new THREE.Group();
    const bn = board(26, 5, (x, c) => {
      const grd = x.createLinearGradient(0, 0, c.width, 0);
      grd.addColorStop(0, '#163b2c');
      grd.addColorStop(1, '#1f5a3e');
      x.fillStyle = grd;
      x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = '#e6c35c';
      x.lineWidth = 8;
      x.strokeRect(6, 6, c.width - 12, c.height - 12);
      x.fillStyle = '#ffe08a';
      x.textAlign = 'center';
      x.font = '700 46px Georgia, serif';
      x.fillText(o.course, c.width / 2, c.height * 0.56, c.width - 40);
      x.font = '800 20px system-ui, sans-serif';
      x.fillStyle = '#cdeedd';
      x.fillText(`DESIGNED BY ${o.name.toUpperCase()}`, c.width / 2, c.height * 0.86, c.width - 40);
    });
    bn.m.position.y = 12;
    banner.add(bn.m);
    poles(banner, 26, 14.5);
    banner.position.copy(w3(back.x, back.y, heightAt(h, back.x, back.y)));
    banner.lookAt(w3(h.tee.x, h.tee.y, banner.position.y));
    root.add(banner);
    // the scoreboard: off the right of the green, facing back toward the tee
    const right = { x: Math.cos(h.aim), y: -Math.sin(h.aim) };
    const at = { x: h.cup.x + right.x * 34, y: h.cup.y + right.y * 34 };
    const sb = new THREE.Group();
    const score = board(12, 8, (x, c) => {
      x.fillStyle = '#14231c';
      x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = '#e6c35c';
      x.lineWidth = 10;
      x.strokeRect(5, 5, c.width - 10, c.height - 10);
      x.fillStyle = '#e6c35c';
      x.font = '800 30px system-ui, sans-serif';
      x.textAlign = 'center';
      x.fillText('THE DESIGNER', c.width / 2, 58);
      x.fillStyle = '#fff';
      x.font = '700 52px Georgia, serif';
      x.fillText(o.name, c.width * 0.62, 190, c.width * 0.6);
      x.font = '800 40px system-ui, sans-serif';
      x.fillStyle = '#ffe08a';
      x.fillText(`${o.score} here · par ${o.par}`, c.width * 0.62, 260, c.width * 0.6);
    });
    if (o.face) {
      const img = new Image();
      img.onload = () => {
        const x = score.x;
        x.save();
        x.beginPath();
        x.arc(100, 205, 76, 0, Math.PI * 2);
        x.clip();
        x.fillStyle = '#e8e1cf';
        x.fillRect(24, 129, 152, 152);
        x.drawImage(img, 24, 129, 152, 152);
        x.restore();
        score.t.needsUpdate = true;
      };
      img.src = o.face;
    }
    score.m.position.y = 9;
    sb.add(score.m);
    poles(sb, 12, 13);
    sb.position.copy(w3(at.x, at.y, heightAt(h, at.x, at.y)));
    sb.lookAt(w3(h.tee.x, h.tee.y, sb.position.y));
    root.add(sb);
    // a few members by the scoreboard, watching
    const g = gallery(16, 12, 2, Math.round(at.x + at.y), this.showcaseAnim);
    g.position.copy(w3(at.x + right.x * 10, at.y + right.y * 10, heightAt(h, at.x + right.x * 10, at.y + right.y * 10)));
    g.lookAt(w3(h.cup.x, h.cup.y, g.position.y));
    root.add(g);
  }

  // ---------- the Pro Shop on the course: the ball, the tracer and the celebrations (Nov 19) ----------
  private gear: GolferSpec;
  private glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  private dressBall() {
    const m = this.ball.material as THREE.MeshStandardMaterial;
    const b = this.gear.ball;
    const set = (color: string, rough: number, metal = 0, glow = '#000000', gi = 0) => {
      m.color.set(color);
      m.roughness = rough;
      m.metalness = metal;
      m.emissive.set(glow);
      m.emissiveIntensity = gi;
    };
    if (b === 'yellow') set('#e8f53a', 0.35, 0, '#3a3d00', 0.4);
    else if (b === 'pink') set('#ff4fa3', 0.55, 0, '#3d0018', 0.4);
    else if (b === 'black') set('#1b1b1d', 0.75);
    else if (b === 'pearl') set('#fbf7ff', 0.12, 0.35, '#e6dcff', 0.12);
    else if (b === 'gold') set('#e8c34a', 0.25, 0.55, '#6a4a00', 0.45);
    else if (b === 'diamond') set('#e8f6ff', 0.04, 0.7, '#9fd4ff', 0.35);
    else if (b === 'molten') set('#ff7a1a', 0.5, 0, '#ff4a00', 1.3);
    else if (b === 'winged') {
      // a polished gold ball with two fine silver wings that beat as it flies
      set('#f5cf4f', 0.25, 0.5, '#9a6c00', 0.75);
      const wing = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.25, 0.32, 0.95, 0.42);
      shape.quadraticCurveTo(0.7, 0.16, 0.85, 0.02);
      shape.quadraticCurveTo(0.45, 0.04, 0, 0);
      const geo = new THREE.ShapeGeometry(shape);
      this.wings = [-1, 1].map((side) => {
        const pivot = new THREE.Group();
        const w = new THREE.Mesh(geo, wing);
        w.scale.set(side * BALL_R * 2.4, BALL_R * 2.4, 1);
        pivot.add(w);
        pivot.position.set(side * BALL_R * 0.6, BALL_R * 0.3, 0);
        this.ball.add(pivot);
        return pivot;
      });
    }
  }
  // the diamond ball glitters as it goes
  private wings: THREE.Group[] = [];
  private shimmer(clock: number) {
    // the winged ball's wings beat, fast in flight, slow at rest
    if (this.wings.length) {
      const flying = this.trailPts.length > 2;
      const beat = Math.sin(clock * (flying ? 38 : 7)) * (flying ? 0.9 : 0.35);
      this.wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * beat));
    }
    if (this.gear.ball !== 'diamond') return;
    (this.ball.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + 0.3 * Math.max(0, Math.sin(clock * 11)) ** 3;
  }

  private sparks: { pts: THREE.Points; vel: Float32Array; t: number; life: number; fall: number }[] = [];
  // a burst of light: n sparks from a point, flung out and falling, fading as they go
  private spray(at: THREE.Vector3, n: number, color: string, speed: number, fall: number, life: number, size: number, rain = 0) {
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      if (rain) {
        // rain: spread over a disc high above, drifting down
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * rain;
        pos.set([at.x + Math.cos(a) * r, at.y + Math.random() * 14, at.z + Math.sin(a) * r], i * 3);
        vel.set([(Math.random() - 0.5) * 2, -speed * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * 2], i * 3);
      } else {
        const u = Math.random() * 2 - 1;
        const a = Math.random() * Math.PI * 2;
        const k = Math.sqrt(1 - u * u) * speed * (0.75 + Math.random() * 0.25);
        pos.set([at.x, at.y, at.z], i * 3);
        vel.set([Math.cos(a) * k, u * speed, Math.sin(a) * k], i * 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    pts.frustumCulled = false;
    this.scene.add(pts);
    this.sparks.push({ pts, vel, t: 0, life, fall });
  }
  private stepSparks(dt: number) {
    this.sparks = this.sparks.filter((s) => {
      s.t += dt;
      const attr = s.pts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        s.vel[i * 3 + 1] -= s.fall * dt;
        attr.setXYZ(i, attr.getX(i) + s.vel[i * 3] * dt, attr.getY(i) + s.vel[i * 3 + 1] * dt, attr.getZ(i) + s.vel[i * 3 + 2] * dt);
      }
      attr.needsUpdate = true;
      (s.pts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - (s.t / s.life) ** 2);
      if (s.t < s.life) return true;
      this.scene.remove(s.pts);
      s.pts.geometry.dispose();
      (s.pts.material as THREE.Material).dispose();
      return false;
    });
  }
  // The celebration bought in the Pro Shop, when a ball drops: a fist pump, rings of gold, fireworks, gold rain, or the lot
  private celebrate() {
    const c = this.gear.celebrate;
    if (!c) return;
    window.setTimeout(() => this.golfer.setPose('cheer'), 350);
    // after the camera has settled over the cup, so the show is in frame
    window.setTimeout(() => this.showtime(c), 900);
  }
  private showtime(c: NonNullable<GolferSpec['celebrate']>) {
    if (!this.hole) return;
    // the camera is on the golfer for the reaction: the show goes up in the sky just behind them, rings at their feet
    const me = this.golfer.group.position.clone().add(new THREE.Vector3(0, 6, 0));
    const back = me.clone().sub(this.camera.position).setY(0);
    const away = Math.max(6, Math.min(40, back.length()));
    const top = me.clone().add(back.normalize().multiplyScalar(away * 0.9)).add(new THREE.Vector3(0, away * 0.45, 0));
    const feet = { x: this.golfer.group.position.x, y: -this.golfer.group.position.z };
    const rings = () => [0, 450, 900].forEach((ms) => window.setTimeout(() => this.burst(feet, 2.5 + ms / 300, 0xf2c94c), ms));
    const fireworks = () => {
      const colours = ['#ff4d4d', '#ffd84a', '#4dd2ff', '#b06bff', '#6bff8a', '#ffffff'];
      for (let k = 0; k < 6; k++)
        window.setTimeout(() => {
          const at = top.clone().add(new THREE.Vector3((Math.random() - 0.5) * away * 0.6, (Math.random() - 0.5) * away * 0.3, (Math.random() - 0.5) * away * 0.6));
          this.spray(at, 90, colours[k % colours.length], away * 0.22, away * 0.1, 1.7, away * 0.035);
          sfx('pop');
        }, k * 380);
    };
    const rain = () => {
      this.spray(top.clone().add(new THREE.Vector3(0, away * 0.3, 0)), 220, '#ffd65a', away * 0.18, away * 0.03, 3.2, away * 0.028, away * 0.6);
      window.setTimeout(() => sfx('cheer'), 300);
    };
    if (c === 'rings' || c === 'founders') rings();
    if (c === 'fireworks' || c === 'founders') fireworks();
    if (c === 'goldrain' || c === 'founders') rain();
    if (c === 'founders') window.setTimeout(() => sfx('cheer'), 1600);
  }

  // ---------- today's players ----------

  setGhosts(g: Ghost[]) {
    this.ghosts = g;
  }

  private gallery: Spectator[] = [];
  setGallery(g: Spectator[]) {
    this.gallery = g;
  }

  // The stadium: members who have played the hole in the front rows with their score on a card overhead, and patrons
  // in the rest. A few dozen at most, so a phone can keep up.
  private seatCrowd() {
    const banks = this.hole.decor.filter((d) => d.kind === 'stands');
    if (!banks.length) return;
    const all = banks.flatMap((d, b) => stands.seats(d).map((s, j) => ({ ...s, d, row: Math.floor(j / stands.COLS), k: (j % stands.COLS) * banks.length + b })));
    // front rows first, alternating banks, so members sit where the cameras can see them
    all.sort((a, b) => a.row - b.row || a.k - b.k);
    const named = this.gallery.slice(0, 18);
    const filled = Math.min(all.length, 34);
    for (let i = 0; i < filled; i++) {
      const s = all[i];
      const who = named[i];
      const golfer = new Golfer(who ? specOf(who.avatar) : stands.patron(`${this.hole.id}:${i}`), 'crowd');
      golfer.holdClub(null);
      golfer.showBag(false);
      golfer.setPose(i % 4 === 0 ? 'cheer' : 'idle');
      golfer.group.position.copy(w3(s.x, s.y, heightAt(this.hole, s.x, s.y) + s.lift));
      const f = stands.facing(s.d);
      golfer.group.rotation.y = Math.PI / 2 - Math.atan2(f.y, f.x);
      const objs: THREE.Object3D[] = [golfer.group];
      if (who) {
        const tag = nameTag(who.name, who.label);
        tag.position.copy(golfer.group.position).add(new THREE.Vector3(0, 8.5 * golfer.spec.height, 0));
        objs.push(tag);
      }
      this.scene.add(...objs);
      this.onCourse.push({ golfer, objs, at: golfer.group.position.clone() });
    }
    this.crowd = stands.crowd(all.slice(filled).map((s) => ({ x: s.x, y: s.y, z: heightAt(this.hole, s.x, s.y) + s.lift })), this.hole.id);
    this.scene.add(...this.crowd);
  }

  private greenBalls: THREE.Object3D[] = []; // balls on the green whose owner had nowhere to stand
  private clearGhosts() {
    for (const m of this.crowd) {
      this.scene.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.crowd = [];
    for (const o of this.onCourse) {
      o.objs.forEach((x) => this.scene.remove(x));
      o.golfer.dispose();
    }
    this.onCourse = [];
    for (const b of this.greenBalls) this.scene.remove(b);
    this.greenBalls = [];
  }

  // Places to stand round the green (Dec 26, Robbie: on a par 3 the whole field stood on it, in the way of the putt and
  // the hole): a couple of paces off its edge, on ground you can stand on, never on the side the hole is played from.
  private greenside(): V2[] {
    const h = this.hole;
    const c = h.cup;
    const front = Math.atan2(h.tee.y - c.y, h.tee.x - c.x);
    const out: V2[] = [];
    for (let k = 0; k < 36; k++) {
      const a = front + (k / 36) * Math.PI * 2;
      if (Math.cos(a - front) > 0.5) continue;
      let edge = 0;
      for (let d = 2; d < 140 && d - edge < 14; d += 2) if (surfaceAt(h, { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }) === 'green') edge = d;
      const p = { x: c.x + Math.cos(a) * (edge + 6), y: c.y + Math.sin(a) * (edge + 6) };
      const on = surfaceAt(h, p);
      const g = gradAt(h, p.x, p.y);
      if (edge && ['fringe', 'fairway', 'rough'].includes(on) && !wetIn(h, p) && inPoly(p, h.border) && Math.hypot(g.x, g.y) < 0.6) out.push(p);
    }
    return out;
  }

  // Each one stands beside their ball, facing the flag, with their name and score on this hole overhead. Those whose
  // ball is on the green wait beside it instead, spread out, and only the three nearest the pin have their names up.
  private placeGhosts() {
    this.clearGhosts();
    this.seatCrowd();
    const i = this.number - 1;
    // Hank, the starter, stands across the tee on the first hole and sees you off
    if (this.number === 1 && !this.drill && this.starter) {
      const a = this.aim;
      const hx = this.pos.x + 4.5 * Math.cos(a) + 5 * Math.sin(a);
      const hy = this.pos.y - 4.5 * Math.sin(a) + 5 * Math.cos(a);
      const hank = new Golfer(HANK_SPEC);
      hank.holdClub(null);
      hank.showBag(false);
      hank.setPose('wave');
      window.setTimeout(() => hank.setPose('clasp'), 2600);
      hank.group.position.copy(w3(hx, hy, heightAt(this.hole, hx, hy)));
      hank.group.rotation.y = Math.PI / 2 - a + Math.PI;
      const tag = nameTag('Hank', 'The starter');
      tag.position.copy(hank.group.position).add(new THREE.Vector3(0, 8.5 * hank.spec.height, 0));
      this.scene.add(hank.group, tag);
      this.onCourse.push({ golfer: hank, objs: [hank.group, tag], at: hank.group.position.clone(), keep: true });
    }
    const fromPin = (s: V2) => Math.hypot(s.x - this.hole.cup.x, s.y - this.hole.cup.y);
    const onGreen = (s: V2) => surfaceAt(this.hole, s) === 'green' || fromPin(s) < 25;
    const putters = this.ghosts.filter((g) => g.spots[i] && onGreen(g.spots[i]!)).sort((a, b) => fromPin(a.spots[i]!) - fromPin(b.spots[i]!));
    let free = putters.length ? this.greenside() : [];
    for (const g of [...putters, ...this.ghosts.filter((x) => !putters.includes(x))]) {
      const s = g.spots[i];
      if (!s) continue;
      const place = putters.indexOf(g);
      const toCup = Math.atan2(this.hole.cup.y - s.y, this.hole.cup.x - s.x);
      const ball = props.mesh(new THREE.SphereGeometry(BALL_R, 12, 10), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.4 }));
      ball.position.copy(w3(s.x, s.y, heightAt(this.hole, s.x, s.y) + BALL_R));
      const golfer = new Golfer(specOf(g.avatar));
      golfer.holdClub(g.holes[i] === 1 ? 'putter' : 'iron');
      golfer.setPose('idle');
      // a pace back and to the side, so they don't stand on the line
      let sx = s.x - Math.cos(toCup) * 2.5 + Math.sin(toCup) * 2.5;
      let sy = s.y - Math.sin(toCup) * 2.5 - Math.cos(toCup) * 2.5;
      let faces = toCup;
      if (place >= 0) {
        // the nearest free place beside the green; with none left, just their ball
        const at = free.reduce<V2 | null>((b, p) => (!b || Math.hypot(p.x - s.x, p.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? p : b), null);
        if (!at) {
          golfer.dispose();
          this.scene.add(ball);
          this.greenBalls.push(ball);
          continue;
        }
        free = free.filter((p) => Math.hypot(p.x - at.x, p.y - at.y) >= 10);
        sx = at.x;
        sy = at.y;
        faces = Math.atan2(this.hole.cup.y - sy, this.hole.cup.x - sx);
      }
      golfer.group.position.copy(w3(sx, sy, heightAt(this.hole, sx, sy)));
      golfer.group.rotation.y = Math.PI / 2 - faces;
      const n = g.holes[i];
      const tag = nameTag(g.name, n === 1 ? 'Hole in one' : `Made ${n} · ${scoreName(n, this.hole.par)}`);
      tag.position.copy(golfer.group.position).add(new THREE.Vector3(0, 8.5 * golfer.spec.height, 0));
      // stack the cards of players who finished close together, so both names read
      const named = place < 3;
      const k = this.onCourse.filter((o) => o.tag && o.at.distanceTo(golfer.group.position) < (place >= 0 ? 60 : 30)).length;
      tag.center.set(0.5, -k * 1.1);
      this.scene.add(ball, golfer.group);
      if (named) this.scene.add(tag);
      this.onCourse.push({ golfer, objs: named ? [ball, golfer.group, tag] : [ball, golfer.group], at: golfer.group.position.clone(), ghost: g, ball, tag: named ? tag : undefined });
    }
  }

  // A drinks cooler on the 1st tee, a few steps to the golfer's left: tap it before the first swing and Reginald brings
  // the tray (the drink lasts the hole, as the cart's does). Nothing says it's there.
  private placeCooler() {
    const g = new THREE.Group();
    if (this.hole.theme === 'linksland') {
      // on the links (Nov 22): a wicker hamper, two leather straps, a tartan rug folded on the lid
      const wicker = props.mesh(new THREE.BoxGeometry(2.6, 1.4, 1.6), props.mat('#a5783e'));
      wicker.position.y = 0.7;
      g.add(wicker);
      for (let k = 0; k < 5; k++) g.add(props.mesh(new THREE.BoxGeometry(2.64, 0.08, 1.64), props.mat('#7a5428'), false).translateY(0.2 + k * 0.26));
      const lid = props.mesh(new THREE.BoxGeometry(2.7, 0.22, 1.7), props.mat('#8e6532'));
      lid.position.y = 1.5;
      g.add(lid);
      for (const x of [-0.7, 0.7]) g.add(props.mesh(new THREE.BoxGeometry(0.18, 1.62, 1.72), props.mat('#4a2e18'), false).translateX(x).translateY(0.82));
      const rug = props.mesh(new THREE.BoxGeometry(1.5, 0.16, 1.2), props.mat('#9a2a2a'));
      rug.position.set(0.3, 1.69, 0);
      g.add(rug);
      for (let k = 0; k < 3; k++) g.add(props.mesh(new THREE.BoxGeometry(1.52, 0.17, 0.08), props.mat('#1f4a3a'), false).translateX(0.3).translateY(1.69).translateZ(-0.4 + k * 0.4));
    } else {
      const box = props.mesh(new THREE.BoxGeometry(2.4, 1.5, 1.5), props.mat('#2f6fb5', { rough: 0.5 }));
      box.position.y = 0.75;
      const lid = props.mesh(new THREE.BoxGeometry(2.5, 0.3, 1.6), props.mat('#f4f1ea', { rough: 0.5 }));
      lid.position.y = 1.62;
      g.add(box, lid);
    }
    // bottles in the ice (or the hamper), necks up
    const glass = ['#7a3f1c', '#e8c86a', '#2f6b3a'];
    for (let i = 0; i < 3; i++) {
      const b = props.mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 8), props.mat(glass[i], { rough: 0.2 }));
      b.position.set(-0.6 + i * 0.6, 2.1, 0.15 - (i % 2) * 0.3);
      b.rotation.z = (i - 1) * 0.15;
      g.add(b);
    }
    // a bigger, unseen target round it, so a thumb finds it
    const hit = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 1.2;
    hit.name = 'cooler-hit';
    g.add(hit);
    // labelled, so it reads as something to tap (Nov 30, Robbie)
    const tag = nameTag('Cooler', 'Tap for a drink');
    tag.position.y = 4.2;
    g.add(tag);
    // just across the ball from the golfer, where the camera sees it whichever way you aim (it was on the golfer's
    // side, hidden behind them unless you aimed right)
    const side = { x: Math.cos(this.aim), y: -Math.sin(this.aim) };
    const fwd = { x: Math.sin(this.aim), y: Math.cos(this.aim) };
    const s = this.golfer.spec.hand === 'left' ? -1 : 1;
    const at = { x: this.pos.x + s * side.x * 3.4 + fwd.x * 0.5, y: this.pos.y + s * side.y * 3.4 + fwd.y * 0.5 };
    g.position.copy(w3(at.x, at.y, heightAt(this.hole, at.x, at.y)));
    g.rotation.y = -this.aim - s * 0.5;
    this.world!.root.add(g);
    this.cooler = g;
  }

  private coolerAt(cx: number, cy: number) {
    if (!this.cooler || this.strokes > 0 || this.cart) return false;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    return ray.intersectObject(this.cooler, true).length > 0;
  }

  private apresAt(cx: number, cy: number) {
    if (!this.apres || this.cart || this.drink) return false;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), this.camera);
    return ray.intersectObject(this.apres, false).length > 0;
  }

  private openApres() {
    this.apres?.parent?.remove(this.apres);
    this.apres = null;
    this.cart = new ReginaldTray(this.scene, this.hole, (k, said) => this.order(k, said));
    this.mode = 'cart';
    this.overlay.classList.add('carting');
    this.cart.arrive(this.pos, this.aim, this.overlay.querySelector('[data-cart]') as HTMLElement);
  }

  private openCooler() {
    this.cooler?.parent?.remove(this.cooler);
    this.cooler = null;
    this.cart = new ReginaldTray(this.scene, this.hole, (k) => this.order(k));
    this.mode = 'cart';
    this.overlay.classList.add('carting');
    this.cart.arrive(this.pos, this.aim, this.overlay.querySelector('[data-cart]') as HTMLElement);
  }

  // Which member (if any) is under a tap: their figure or the name card over them
  private ghostAt(cx: number, cy: number): Ghost | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    let best: { g: Ghost; d: number } | null = null;
    for (const o of this.onCourse) {
      if (!o.ghost) continue;
      const shown = o.objs.filter((x) => x.visible);
      const hit = ray.intersectObjects(shown, true)[0];
      if (hit && (!best || hit.distance < best.d)) best = { g: o.ghost, d: hit.distance };
    }
    return best?.g ?? null;
  }

  // Step aside when your own ball comes to rest beside theirs. Round the green nobody stands between you and the hole,
  // or behind the flag, their names come down and their balls are lifted.
  private updateGhosts(dt: number) {
    const cup = w3(this.hole.cup.x, this.hole.cup.y, 0);
    const me = this.ball.position;
    const close = !this.drill && Math.hypot(me.x - cup.x, me.z - cup.z) < 80;
    // straight on past the flag, to the back of the green and beyond
    const [ux, uz] = [cup.x - me.x, cup.z - me.z];
    const past = cup.clone().add(new THREE.Vector3(ux, 0, uz).setLength(50));
    // how far p is, on the ground, from the line a to b
    const off = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => {
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
    };
    for (const o of this.onCourse) {
      const near = !o.keep && (o.at.distanceTo(me) < 7 || o.at.distanceTo(this.golfer.group.position) < 5);
      const inWay = close && !!o.ghost && (off(o.at, this.camera.position, cup) < 7 || off(o.at, me, past) < 9);
      const show = !near && !inWay;
      o.objs.forEach((x) => (x.visible = show));
      if (o.ghost && close) {
        if (o.tag) o.tag.visible = false;
        if (o.ball) o.ball.visible = false;
      }
      if (show) o.golfer.update(dt);
    }
    for (const b of this.greenBalls) b.visible = !close;
  }

  private placeBall() {
    const z = heightAt(this.hole, this.pos.x, this.pos.y);
    this.ball.position.copy(w3(this.pos.x, this.pos.y, z + BALL_R));
    this.ballSink = 0;
  }

  // On a tour green the ball is drawn smaller while you putt, so it doesn't look like a beach ball up close.
  // It still sits on the ground: the drop is kept separate from the position the shot sets each frame.
  private sizeBall() {
    const putting = !!this.hole?.tour && (this.shot ? this.shot.club === 'putter' : this.club === 'putter' && (this.mode === 'aim' || this.mode === 'swing'));
    const k = putting ? 0.6 : 1;
    this.ball.scale.setScalar(k);
    const sink = -BALL_R * (1 - k);
    this.ball.position.y += sink - this.ballSink;
    this.ballSink = sink;
  }

  // The golfer stands side-on to the line, ball in front, target to their left.
  private placeGolfer() {
    const a = this.aim;
    const front = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const reach = this.club === 'putter' ? 3 : this.club === 'driver' ? 3.1 : 2.7;
    // the putter's face sits just behind the ball, on the line
    const back = this.club === 'putter' ? 0.42 : 0;
    const along = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a));
    const at = w3(this.pos.x, this.pos.y, 0)
      .addScaledVector(front, -reach * this.golfer.spec.height)
      .addScaledVector(along, -back * this.golfer.spec.height);
    at.y = heightAt(this.hole, at.x, -at.z);
    this.golfer.group.position.copy(at);
    this.golfer.group.rotation.y = Math.PI / 2 - a;
  }

  // ---------- effects ----------

  private puff(at: THREE.Vector3, color = '#e9f1df') {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.7, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(at).add(new THREE.Vector3(0, -0.4, 0));
    this.scene.add(m);
    this.puffs.push({ m, t: 0 });
  }

  private splash(at: THREE.Vector3, lava = false) {
    for (let i = 0; i < 4; i++) window.setTimeout(() => this.puff(at.clone().add(new THREE.Vector3(0, -0.2, 0)), lava ? (i % 2 ? '#ff8a3d' : '#59524d') : '#dff0f4'), i * 150);
  }

  // Anything standing between the camera and the golfer or ball turns see-through. So does anything crowding the
  // camera itself: a ball that only just clears a tree leaves the camera under its crown, or right beside it, and the
  // top of the tree hung across the view of the next shot (a member's note, Nov 14). So the line that's checked starts
  // well behind the camera and runs on a little past the ball, a crown counts as wider than its trunk's footprint, and
  // anything within a few feet of the camera goes whether it's on that line or not.
  private fadeOccluders(dt: number) {
    const occ = this.world?.occluders ?? [];
    const cam = this.camera.position;
    const ball = this.ball.position;
    const dx = ball.x - cam.x;
    const dz = ball.z - cam.z;
    const dl = Math.hypot(dx, dz) || 1;
    const ux = dx / dl;
    const uz = dz / dl;
    const from = { x: cam.x - ux * 16, z: cam.z - uz * 16 };
    const targets = [
      { x: ball.x + ux * 22, z: ball.z + uz * 22 },
      { x: this.golfer.group.position.x, z: this.golfer.group.position.z },
    ];
    const want = new Set<THREE.Object3D>();
    if (this.mode !== 'fly')
      for (const o of occ) {
        const reach = o.r * 1.5 + 4;
        if (Math.hypot(cam.x - o.x, cam.z - o.z) < o.r + 14) {
          want.add(o.obj);
          continue;
        }
        for (const t of targets) {
          // closest approach of the line to the occluder, in plan view
          const bx = t.x - from.x;
          const bz = t.z - from.z;
          const len2 = bx * bx + bz * bz || 1;
          const k = Math.max(0, Math.min(1, ((o.x - from.x) * bx + (o.z - from.z) * bz) / len2));
          const d = Math.hypot(from.x + bx * k - o.x, from.z + bz * k - o.z);
          if (d < reach) {
            want.add(o.obj);
            break;
          }
        }
      }
    this.fading = false;
    for (const o of occ) {
      const cur = this.faded.get(o.obj) ?? 1;
      const goal = want.has(o.obj) ? 0.14 : 1;
      if (cur === goal) continue;
      const next = cur + (goal - cur) * Math.min(1, dt * 8);
      const v = Math.abs(next - goal) < 0.02 ? goal : next;
      this.faded.set(o.obj, v);
      if (v !== goal) this.fading = true;
      o.obj.traverse((m) => {
        const mm = (m as THREE.Mesh).material as THREE.Material | undefined;
        if (!mm) return;
        // a material built opaque draws opaque whatever its opacity says until it's rebuilt: this was why a faded
        // tree still blocked the view
        if (mm.transparent !== v < 1) mm.needsUpdate = true;
        mm.transparent = v < 1;
        mm.opacity = v;
        mm.depthWrite = v >= 1;
      });
    }
  }

  // ---------- aim guide ----------

  // Reading the green, the way Golden Tee does it: along the line from the ball to the cup, how many degrees it climbs
  // or falls, and how many it breaks left or right. The last third counts double: that's where the putt is slowest and
  // the break bites.
  private readGreen() {
    const from = this.pos;
    const cup = this.hole.cup;
    const len = Math.hypot(cup.x - from.x, cup.y - from.y);
    if (len < 1) return this.clearRead();
    const d = { x: (cup.x - from.x) / len, y: (cup.y - from.y) / len };
    let along = 0;
    let across = 0;
    let w = 0;
    const n = Math.max(2, Math.ceil(len));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const g = gradAt(this.hole, from.x + (cup.x - from.x) * t, from.y + (cup.y - from.y) * t);
      const k = t > 2 / 3 ? 2 : 1;
      along += (g.x * d.x + g.y * d.y) * k;
      // positive: the ground is higher on the right of the line, so the putt falls away to the left
      across += (g.x * d.y - g.y * d.x) * k;
      w += k;
    }
    const deg = (v: number) => (Math.atan(v / w) * 180) / Math.PI;
    this.read = { slope: deg(along), brk: deg(across) };
    const el = this.overlay.querySelector('[data-read]') as HTMLElement | null;
    if (!el) return;
    const half = (v: number) => Math.round(Math.abs(v) * 2) / 2;
    const s = half(this.read.slope);
    const b = half(this.read.brk);
    const slope = s < 0.5 ? '<b>Flat</b>' : `<i>${this.read.slope > 0 ? '↑' : '↓'}</i><b>${this.read.slope > 0 ? 'Up' : 'Down'} ${s}°</b>`;
    const cups = b < 0.5 && this.real ? this.cupsOff() : 0;
    const brk = cups ? `<i>${cups > 0 ? '→' : '←'}</i><b>${CUPS[Math.abs(cups)] ?? '2 cups'} ${cups > 0 ? 'right' : 'left'}</b>` : b < 0.5 ? '<b>Straight</b>' : `<i>${this.read.brk > 0 ? '←' : '→'}</i><b>Breaks ${b}° ${this.read.brk > 0 ? 'left' : 'right'}</b>`;
    el.innerHTML = `<small>The read</small><span>${slope}</span><span>${brk}</span>`;
  }

  // How far a putt sent dead at the cup wanders by the time it gets there, at a soft pace (it would stop a foot or so
  // past): in half cups, + for right. The read only says Straight when even that one goes in (Dec 23, Hunter: "straight"
  // putts missed by up to a cup). Rolled for real, on the same ground, with the cup too small to fall in.
  private cupsOff() {
    const from = { ...this.pos };
    const cup = this.hole.cup;
    const d = Math.hypot(cup.x - from.x, cup.y - from.y);
    const ux = (cup.x - from.x) / d;
    const uy = (cup.y - from.y) / d;
    const open: Hole = { ...this.hole, cupScale: 0.01 };
    const roll = (power: number) => simulate(open, from, { club: 'putter', power, error: 0, angle: Math.atan2(ux, uy), clock: 0 });
    const along = (p: V2) => (p.x - from.x) * ux + (p.y - from.y) * uy;
    let lo = 0;
    let hi = 1.2;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      if (along(roll(mid).end) > d + 0.5) hi = mid;
      else lo = mid;
    }
    const at = roll(hi).frames.find((f) => along(f) >= d);
    if (!at) return 0;
    const off = (at.x - from.x) * uy - (at.y - from.y) * ux;
    const half = cupR(this.hole);
    // inside three quarters of the hole's edge it still falls
    if (Math.abs(off) < half * 0.75) return 0;
    return Math.sign(off) * Math.max(1, Math.round(Math.abs(off) / half));
  }

  private clearRead() {
    this.read = null;
    const el = this.overlay?.querySelector('[data-read]') as HTMLElement | null;
    if (el) el.hidden = true;
  }

  private planKey = '';
  private nukeKey = '';
  private nukeAt: V2 | null = null;
  private planPath: { x: number; y: number; z: number }[] = [];
  private guide() {
    const m = new THREE.Matrix4();
    let n = 0;
    const show = this.mode === 'aim' || this.mode === 'meter';
    const read = this.overlay.querySelector('[data-read]') as HTMLElement | null;
    if (read) read.hidden = !(this.read && this.mode === 'aim' && this.club === 'putter');
    // no wind on a putt, so it isn't shown
    const blow = this.overlay.querySelector('[data-wind]') as HTMLElement | null;
    if (blow) blow.hidden = !!this.hole.putterOnly || (this.mode === 'aim' && this.club === 'putter');
    this.ring.visible = false;
    this.nukeRing.visible = false;
    const land = this.overlay.querySelector('[data-land]') as HTMLElement | null;
    if (land) land.hidden = !(this.real && this.mode === 'aim' && this.club !== 'putter');
    if (show) {
      const dx = Math.sin(this.aim);
      const dy = Math.cos(this.aim);
      if (this.club === 'putter') {
        // a dotted line that hugs the ground; longer as you pull back. On tour greens it starts from nothing and runs
        // out as far as the putt would roll on a flat green: the break you read for yourself
        // On tour greens there's no line at all: you judge the pace yourself and play the read.
        const v = carryOf('putter', this.power);
        const len = this.hole.tour ? 0 : 8 + this.power * 30;
        for (let d = 1.5; d < len && n < 80; d += 1.1) {
          const x = this.pos.x + dx * d;
          const y = this.pos.y + dy * d;
          m.setPosition(w3(x, y, heightAt(this.hole, x, y) + 0.2));
          this.dots.setMatrixAt(n++, m);
        }
        const end = this.hole.tour ? Math.max(6, (v * v) / (2 * TOUR_GREEN)) : len;
        this.landing.copy(w3(this.pos.x + dx * end, this.pos.y + dy * end, heightAt(this.hole, this.pos.x + dx * end, this.pos.y + dy * end)));
      } else {
        // the flight arc and a landing ring sized to the club's spread
        // the ring shows where the plan carries: on tour courses that's the real plan, however short
        const power = this.hole.tour ? this.power : Math.max(this.power, 0.6);
        const plan: Shot = { type: this.type, angle: this.aim, power, club: this.club, error: 0, clock: 0, boost: this.boost(), spin: this.spin, shape: this.shape, cleanLie: !!this.fx()?.clean };
        // out of a bunker the arc shows the opened face the shot will really use
        const v = launch({ ...plan, loft: escapeLoft(this.hole, this.pos, plan), boost: (plan.boost ?? 1) * lieFactor(this.hole, this.pos, this.club) });
        const z0 = heightAt(this.hole, this.pos.x, this.pos.y);
        let landed: V2 | null = null;
        const T = (2 * v.vz) / G + 1;
        if (this.real) {
          // the plan as it would really fly in still air
          const key = [plan.type, plan.angle.toFixed(4), power.toFixed(3), plan.club, plan.boost, plan.spin, plan.shape, plan.cleanLie, this.pos.x, this.pos.y].join();
          if (key !== this.planKey) {
            this.planKey = key;
            this.planPath = planFlight(this.hole, this.pos, plan);
          }
          const path = this.planPath;
          const every = Math.max(1, Math.ceil(path.length / 48));
          for (let i = every - 1; i < path.length - 1 && n < 80; i += every) {
            m.setPosition(w3(path[i].x, path[i].y, path[i].z + BALL_R));
            this.dots.setMatrixAt(n++, m);
          }
          landed = path[path.length - 1] ?? null;
          if (landed) this.readLanding(plan, landed);
          // with the driver, a second, fainter marker: where it comes down if you swing into the red and nuke it
          if (this.club === 'driver' && !this.mods.powerCap) {
            const nkey = `${key}:nuke`;
            if (nkey !== this.nukeKey) {
              this.nukeKey = nkey;
              const far = planFlight(this.hole, this.pos, { ...plan, power: 1, boost: (plan.boost ?? 1) * NUKE });
              this.nukeAt = far[far.length - 1] ?? null;
            }
            const at = this.nukeAt;
            if (at) {
              this.nukeRing.position.copy(w3(at.x, at.y, Math.max(heightAt(this.hole, at.x, at.y), wetIn(this.hole, at)?.level ?? -Infinity) + 0.2));
              this.nukeRing.rotation.y = -this.aim;
              this.nukeRing.visible = true;
            }
          }
        }
        for (let i = 1; !this.real && i < 200 && n < 80; i++) {
          const t = (i / 200) * T;
          const x = this.pos.x + v.vx * t + 0.5 * v.ax * t * t;
          const y = this.pos.y + v.vy * t + 0.5 * v.ay * t * t;
          const z = z0 + v.vz * t - 0.5 * G * t * t;
          if (z < heightAt(this.hole, x, y)) {
            landed = { x, y };
            break;
          }
          if (i % 4 === 0) {
            m.setPosition(w3(x, y, z + BALL_R));
            this.dots.setMatrixAt(n++, m);
          }
        }
        const carry = carryOf(this.club, power, this.boost());
        const p = landed ?? { x: this.pos.x + dx * carry, y: this.pos.y + dy * carry };
        const spread = 2 + CLUBS[this.club].curve * 0.35 * (1 - Math.min(1, CLUBS[this.club].sweet * 4));
        this.landing.copy(w3(p.x, p.y, heightAt(this.hole, p.x, p.y)));
        this.ring.position.copy(this.landing).add(new THREE.Vector3(0, 0.15, 0));
        this.ring.scale.setScalar(spread);
        this.ring.rotation.y = -this.aim;
        this.ring.visible = true;
        const beam = this.ring.getObjectByName('beam')!;
        beam.scale.set(1 / spread, 16 / spread, 1 / spread);
        beam.position.y = 8 / spread;
      }
    }
    this.dots.count = n;
    this.dots.instanceMatrix.needsUpdate = true;
    const bar = this.overlay.querySelector('[data-power]') as HTMLElement | null;
    if (bar) {
      bar.style.height = `${Math.round(this.power * 100)}%`;
      bar.parentElement!.classList.toggle('show', this.mode === 'aim' && this.drag?.kind === 'power');
      // a full-power driver warns you the needle will be wild
      bar.parentElement!.classList.toggle('hot', this.club === 'driver' && this.power > 0.85);
    }
    const arrow = this.overlay.querySelector('[data-wind-arrow]') as HTMLElement | null;
    if (arrow && this.wind) arrow.style.transform = `rotate(${((this.wind.toward - this.aim) * 180) / Math.PI}deg)`;
    const strike = this.overlay.querySelector('[data-strike]') as HTMLElement | null;
    if (strike) strike.hidden = this.mode !== 'aim' || this.club === 'putter';
  }

  // ---------- camera ----------

  private snapCamera() {
    this.cameraTarget();
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private cameraTarget() {
    const ball = this.ball.position;
    if (this.view === 'target' && (this.mode === 'aim' || this.mode === 'meter')) {
      // high over the landing spot, looking down the line at it
      const back = new THREE.Vector3(Math.sin(this.aim), 0, -Math.cos(this.aim));
      const far = this.landing.distanceTo(ball);
      const height = Math.max(26, Math.min(70, far * 0.35)) * (this.camera.aspect < 1 ? 1.3 : 1);
      this.camPos.copy(this.landing).addScaledVector(back, -height * 0.75).add(new THREE.Vector3(0, height, 0));
      this.camLook.copy(this.landing);
      return;
    }
    if (this.mode === 'done' && this.replay) {
      // down by the cup at grass height, looking back up the line the ball came in on
      const c = w3(this.hole.cup.x, this.hole.cup.y, heightAt(this.hole, this.hole.cup.x, this.hole.cup.y));
      const f = this.replay.frames;
      const from = f[Math.max(0, f.length - 40)];
      const dir = new THREE.Vector3(this.hole.cup.x - from.x, 0, -(this.hole.cup.y - from.y));
      if (dir.lengthSq() < 1e-3) dir.set(0, 0, -1);
      dir.normalize();
      this.camPos.copy(c).addScaledVector(dir, 7).add(new THREE.Vector3(0, 1.1, 0));
      this.camLook.copy(this.ball.position).lerp(c, 0.25);
      return;
    }
    if (this.mode === 'done' && this.clock < this.closeUntil) {
      // close on your golfer, a little to one side of square on, for the reaction
      const g = this.golfer.group;
      const fwd = new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y));
      const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
      const portrait = this.camera.aspect < 1;
      this.camPos.copy(g.position).addScaledVector(fwd, portrait ? 13 : 10.5).addScaledVector(side, -3.5).add(new THREE.Vector3(0, 4.6, 0));
      const ground = heightAt(this.hole, this.camPos.x, -this.camPos.z);
      this.camPos.y = Math.max(this.camPos.y, ground + 2.5);
      // the waist, so a backflip stays in frame
      this.camLook.copy(this.golfer.center()).add(new THREE.Vector3(0, 0.6, 0));
      return;
    }
    if (this.mode === 'done') {
      this.orbit += 0.004;
      const c = w3(this.hole.cup.x, this.hole.cup.y, heightAt(this.hole, this.hole.cup.x, this.hole.cup.y));
      this.camPos.set(c.x + Math.cos(this.orbit) * 16, c.y + 8, c.z + Math.sin(this.orbit) * 16);
      this.camLook.copy(c).add(new THREE.Vector3(0, 1.5, 0));
      return;
    }
    if (this.mode === 'cart' && this.cart) {
      const close = this.cart.closeUp(this.camera.aspect);
      if (close) {
        this.camPos.copy(close.pos);
        this.camLook.copy(close.look);
        return;
      }
      const c = this.cart.focus();
      const dir = new THREE.Vector3(Math.sin(this.aim), 0, -Math.cos(this.aim));
      this.camPos.copy(c).addScaledVector(dir, -14).add(new THREE.Vector3(6, 7, 0));
      this.camLook.copy(c).add(new THREE.Vector3(0, 3, 0));
      return;
    }
    if (this.mode === 'roll' && this.shot?.bite) {
      // down low and close for the crocodile, with the whole of it in frame
      const tall = this.camera.aspect < 1;
      const at = this.ball.position.clone().setY(this.shot.bite.level);
      this.camPos.copy(at).addScaledVector(this.follow, tall ? -34 : -27).add(new THREE.Vector3(0, 9, 0));
      this.camPos.y = Math.max(this.camPos.y, heightAt(this.hole, this.camPos.x, -this.camPos.z) + 3.5);
      this.camLook.copy(at).add(new THREE.Vector3(0, 3.5, 0));
      return;
    }
    const flying = this.mode === 'roll' && this.shot && this.shot.club !== 'putter';
    const dir = this.mode === 'roll' ? this.follow.clone() : new THREE.Vector3(Math.sin(this.aim), 0, -Math.cos(this.aim));
    const long = this.club === 'driver' || this.club === 'wood' || isIron(this.club);
    const back = this.mode === 'roll' ? (flying ? 34 : 20) : long ? 20 : this.club === 'wedge' ? 17 : 14;
    // lining up: down behind the golfer, about head height and a bit (lowered Nov 14: it sat high, looking down on them)
    const up = this.mode === 'roll' ? (flying ? 20 : 12) : long ? 8.5 : 7;
    this.camPos.copy(ball).addScaledVector(dir, -back).add(new THREE.Vector3(0, up + this.power * 2, 0));
    const ground = heightAt(this.hole, this.camPos.x, -this.camPos.z);
    this.camPos.y = Math.max(this.camPos.y, ground + 3.5);
    this.camLook.copy(ball).addScaledVector(dir, long && this.mode !== 'roll' ? 40 : 16).add(new THREE.Vector3(0, this.mode === 'roll' ? -2 : 0, 0));
    // on a tour course with the green far below (the summit tee), look down at the pin rather than out at the far wall
    if (this.hole.tour && this.mode !== 'roll') {
      const cupZ = heightAt(this.hole, this.hole.cup.x, this.hole.cup.y);
      // (only when the pin is roughly down the line you're aiming: off a high tee at a dogleg, Wrigleyville's roof, it
      // swung the view round across the buildings to the green)
      const toCup = Math.atan2(this.hole.cup.x - this.pos.x, this.hole.cup.y - this.pos.y);
      const off = Math.abs(Math.atan2(Math.sin(toCup - this.aim), Math.cos(toCup - this.aim)));
      // (Nov 23: and not on a dogleg off a high tee, Blue Ridge: within about 8 degrees, it was 23, which swung the view
      // from the fairway round into the corner trees)
      // (Nov 30: and only with the pin within 300 yd. Off the Bunny Hill's tee, 513 yd and 120 ft above the green, the
      // pin was so far out that the view looked almost level from 24 ft up: the golfer, the ball and the cooler were
      // all below the frame unless you aimed off the line)
      const near = Math.hypot(this.hole.cup.x - this.pos.x, this.hole.cup.y - this.pos.y) * SCALE <= 900;
      if (this.hole.downView && this.strokes === 0) {
        // the long drive's summit (Dec 3): from just behind the golfer, about head height (Robbie: the golfer's view, not
        // from above), looking out and down the mountain, the run below and the valley beyond
        const at = { x: this.pos.x + Math.sin(this.aim) * 1500, y: this.pos.y + Math.cos(this.aim) * 1500 };
        this.camPos.copy(ball).addScaledVector(dir, -14).add(new THREE.Vector3(0, 12, 0));
        this.camLook.copy(w3(at.x, at.y, heightAt(this.hole, at.x, at.y)));
      } else if (ball.y - cupZ > 30 && off < 0.14 && near) {
        if (ball.y - cupZ > 100) {
          // a skyscraper tee (the River): high behind the golfer, looking steeply down the drop, so the golfer is at the
          // foot of the frame and the hole, the water and the pin far below fill the rest
          // (Nov 15: closer to level with the golfer, 12 ft up and 16 back, tilted about 20 degrees down: still enough to
          // see over the roof's edge to the fairways below)
          this.camPos.copy(ball).addScaledVector(dir, -16).add(new THREE.Vector3(0, 12, 0));
          this.camLook.copy(ball).addScaledVector(dir, 150).add(new THREE.Vector3(0, -48, 0));
        } else {
          // up over the golfer's shoulder, high enough to see over the lip
          // (Dec 27: on real flight a little lower and further back, so your golfer and the ball are in the frame, clear of the
          // buttons, with the green below)
          if (this.real) this.camPos.copy(ball).addScaledVector(dir, -20).add(new THREE.Vector3(0, 14, 0));
          else this.camPos.copy(ball).addScaledVector(dir, -12).add(new THREE.Vector3(0, 24, 0));
          this.camLook.copy(w3(this.hole.cup.x, this.hole.cup.y, cupZ)).lerp(ball, 0.2);
        }
      }
    }
  }

  // ---------- frame loop ----------

  // Can the course be held still for this swing? Not until the camera and the trees have settled, and never on a hole with
  // something on it you'd be timing (a gate, a lift, a geyser, a big tide), or while a cart or another ball is on the move.
  // (A tide of inches is fine: the hole's clock waits with the picture, so the water you see is the water the shot meets.)
  private canHold() {
    const h = this.hole;
    if (this.still.broken) return false;
    if (h.movers.some((m) => !m.calm) || h.pushes.length || h.lift || h.water.some((w) => (w.tide?.amp ?? 0) > 1) || this.look === 'tempest') return false;
    if (this.fading || this.sparks.length || this.bursts.length || this.cart?.moving) return false;
    for (const g of this.ghostBalls.values()) if (g.frames.length && g.t < g.frames[g.frames.length - 1].t) return false;
    if (this.camera.position.distanceTo(this.camPos) > 0.05) return false;
    const want = this.camLook.clone().sub(this.camera.position).normalize();
    return this.camera.getWorldDirection(new THREE.Vector3()).dot(want) > 0.999999;
  }

  // at: when this frame is for, from the browser. Frames are evenly spaced by it, where the clock when the code gets to
  // run is a few ms early or late, which showed as a wobble in the meter's line.
  private loop = (at = performance.now()) => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.glLost) return;
    const now = Math.max(at, this.last);
    const raw = (now - this.last) / 1000;
    const dt = Math.min(0.05, raw);
    this.last = now;
    if (!this.hole) return;
    // drop the pixel ratio if the device is struggling: when the running average falls below about 54 frames a second
    // for two seconds (a one-off hitch, or a stretch in a background tab, doesn't count)
    // (held frames are cheap, and say nothing about how the course itself is running)
    if (raw < 0.25 && !this.still.stage) this.frameAvg += (raw - this.frameAvg) * 0.1;
    this.slow = this.frameAvg > 1 / 54 ? this.slow + Math.min(raw, 0.1) : Math.max(0, this.slow - raw);
    // in half steps, so a struggling phone gets a little softer, not suddenly blurry
    // (never mid-swing: changing it is itself a hitch)
    const swinging = this.mode === 'meter' || this.mode === 'swing';
    // (the grass thins out first, then the picture softens; sooner when it's really struggling)
    // (the first seconds of a hole are always rough, while it's sent to the graphics chip: they say nothing)
    if (this.clock < 3) this.slow = 0;
    if (!swinging && !this.capped && this.slow > (this.frameAvg > 1 / 36 ? 1 : 2)) {
      const down = this.hdSky && ease.step < 2 ? ease.step + 1 : this.renderer.getPixelRatio() > 1 ? Math.max(2, ease.step) + 1 : 0;
      this.easedFrom ??= { step: ease.step, avg: this.frameAvg };
      if (down) this.setEase(down);
      else {
        // as far as it goes. If none of it helped, it isn't the drawing: an iPhone saving its battery is held to 30 frames a
        // second whatever's on the screen. Then it may as well look its best.
        const { step, avg } = this.easedFrom;
        this.capped = true;
        if (this.frameAvg > avg * 0.9) this.setEase(step);
        else saveEase();
      }
    }
    // remembered only once it's been seen to work
    if (this.smooth > 4 && this.easedFrom) {
      this.easedFrom = undefined;
      saveEase();
    }
    // once a day, a device that's been running smoothly for a while tries one step better: it may only have been hot, or
    // saving its battery
    this.smooth = !this.still.stage && this.frameAvg < 1 / 57 ? this.smooth + Math.min(raw, 0.1) : this.still.stage ? this.smooth : 0;
    if (this.mode === 'aim' && ease.step > 0 && this.smooth > 20 && ease.tried !== todayInGameTz()) {
      ease.tried = todayInGameTz();
      this.setEase(ease.step - 1);
      saveEase();
    }
    // speeding up the shot: the ball, the camera after it and everything that moves on the hole go together, so a lift
    // or a gate is still where the shot met it
    const rolling = this.mode === 'roll' && !!this.shot;
    if (!rolling) this.hurrying = false;
    this.rate = rolling ? this.rate + ((this.hurrying ? HURRY : 1) - this.rate) * Math.min(1, dt * 12) : 1;
    this.showHurry(rolling);
    if (this.mode !== 'meter') this.still.end();
    // held behind the meter, the hole's clock waits with it, so everything carries on from where it was
    const go = this.still.stage ? 0 : dt * this.rate;
    if (!this.still.stage) {
      this.clock += go;
      this.world?.update(this.clock, go);
      this.stepBursts(now);
      this.stepGhost(dt);
      for (const a of this.showcaseAnim) a(this.clock, dt);
      this.stepSparks(dt);
      this.shimmer(now / 1000);
      if (this.replay) this.stepReplay(dt);
      this.cart?.update(dt);
    }

    // nothing but the meter and the ball while a swing's on; the news waits
    const busy = this.mode === 'meter' || this.mode === 'swing' || this.mode === 'roll';
    if (busy !== this.overlay.classList.contains('swinging')) this.overlay.classList.toggle('swinging', busy);
    this.stepNews();
    if (this.mode === 'meter') {
      const m = this.meter;
      // a long stall (or the app was away): the line carries on from where it was, it doesn't leap ahead
      if (raw > dt) {
        m.at += (raw - dt) * 1000;
        m.tapped += (raw - dt) * 1000;
      }
      const over = this.readMeter(now);
      this.drawMeter();
      if (this.clearMeter && m.phase === 'power') {
        const box = this.overlay.querySelector('[data-swing]') as HTMLElement;
        if (box.classList.contains('over') !== m.p > 1) box.classList.toggle('over', m.p > 1);
      }
      // the club rides the vertical meter: back as the power fills, down as the needle drops
      if (this.style() === 'vertical') {
        const p = Math.min(1, m.p);
        if (m.phase === 'power') this.golfer.takeBack(this.club, p, Math.min(1, m.p * 1.6));
        else this.golfer.takeBack(this.club, p, (m.x - IMPACT) / Math.max(0.01, barX(this.meterAt(m.p)) - IMPACT));
      }
      // it ran out: the top of the overswing, or right past the gold (a full hook)
      if (over >= 0) {
        // nobody touched it from start to finish: it was set off by accident, so it never happened
        if (m.phase === 'accuracy' && !m.taps) this.standDown();
        else this.tapSwing();
      }
    }

    if (this.mode === 'meter' && this.still.stage) {
      this.golfer.update(dt);
      this.effects(dt);
      this.drawHeld();
      return;
    }
    this.still.end(); // (the strike came in this very frame)

    if (this.mode === 'fly' && this.fly) {
      this.fly.t += dt / this.fly.dur;
      const k = Math.min(1, this.fly.t);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const p = this.fly.curve.getPoint(e);
      const ahead = this.fly.curve.getPoint(Math.min(1, e + 0.12));
      this.camera.position.copy(p);
      const look = new THREE.Vector3(ahead.x, ahead.y - 34, ahead.z);
      // the long flyover turns to hold the flag as it swings round the green
      if (this.fly.pin) look.lerp(this.fly.pin, Math.min(1, Math.max(0, (e - 0.55) / 0.25)));
      this.camera.lookAt(look);
      const bar = this.overlay.querySelector('[data-intro-bar]') as HTMLElement | null;
      if (bar) bar.style.transform = `scaleX(${k})`;
      if (k >= 1) this.endFlyover();
    } else {
      if (this.mode === 'roll' && this.shot) this.stepShot(go);
      this.cameraTarget();
      const k = 1 - Math.exp(-go * (this.mode === 'roll' ? 3 : 6));
      this.camera.position.lerp(this.camPos, k);
      const look = new THREE.Vector3();
      this.camera.getWorldDirection(look);
      const want = this.camLook.clone().sub(this.camera.position).normalize();
      look.lerp(want, Math.min(1, k * 1.4));
      this.camera.lookAt(this.camera.position.clone().add(look));
      // the bomb's shockwave: a short, sharp shake that dies away
      if (this.bombShake > 0) {
        const a = this.bombShake * this.bombShake * 0.5;
        this.camera.position.x += (Math.random() - 0.5) * a;
        this.camera.position.y += (Math.random() - 0.5) * a;
        this.bombShake = Math.max(0, this.bombShake - dt);
      }
    }

    // the flagstick shivers after a ball hits it, and settles straight
    if (this.pinShake > 0) {
      this.pinShake = Math.max(0, this.pinShake - dt);
      const pin = this.world?.root.getObjectByName('pin');
      if (pin) pin.rotation.z = Math.sin(this.pinShake * 48) * 0.07 * this.pinShake * this.pinShake;
    }

    if (this.mode === 'aim' || this.mode === 'meter' || this.mode === 'cart' || this.mode === 'fly') this.placeGolfer();
    // you're the one talking to Daisy, so you step out of her close-up
    this.golfer.group.visible = !(this.mode === 'cart' && this.cart?.closeUp(this.camera.aspect));
    this.golfer.update(this.bombSwing ? dt * 0.3 : dt);
    if (this.bombSwing) this.focus(true);
    this.updateGhosts(dt);

    this.sizeBall();
    this.guide();
    this.fadeOccluders(dt);
    this.effects(dt);
    // the map's still while the meter's on
    if (this.mode !== 'meter') this.mini();
    if (this.hdSky) {
      this.hdSky.u.uSkyT.value = this.clock;
      const fog = this.scene.fog as THREE.Fog;
      this.hdReach.value.set(fog.near, fog.far);
      this.hdSky.dome.position.copy(this.camera.position);
      this.hdShadows();
      const dir = this.camera.getWorldDirection(new THREE.Vector3());
      this.world?.turf?.update(this.clock, this.camera.position, dir, this.ball.position, this.wind?.accel ?? { x: 0, y: 0 });
    }
    // behind the meter, when the course can't be held: the shadows are drawn every third frame, and a struggling phone draws the
    // course every other one, so the needle has the room it needs
    const meter = this.mode === 'meter';
    if (this.mode === 'aim') this.still.fit();
    if (meter && this.canHold()) return this.drawHeld();
    // (only on a hole that can't be held)
    if (meter && this.easeOff && now - this.lastDraw < 28) return;
    this.lastDraw = now;
    // (on a phone, every other frame the rest of the time: nobody can see a shadow move at 30 a second, and it's a whole
    // second drawing of everything near you)
    this.shadowTurn = this.firstFrame ? 0 : meter ? (this.shadowTurn + 1) % 3 : this.touch ? (this.shadowTurn + 1) % 2 : 0;
    this.renderer.shadowMap.autoUpdate = this.shadowTurn === 0;
    this.renderer.render(this.scene, this.camera);
    if (this.firstFrame) {
      this.firstFrame = false;
      window.dispatchEvent(new Event('g3:frame'));
    }
  };

  private drawHeld() {
    this.still.draw(this.scene, this.camera, [this.golfer.group, this.rain, this.snow, this.petals]);
  }

  private effects(dt: number) {
    for (const c of this.clouds) {
      c.position.x += dt * 4;
      if (c.position.x > 900) c.position.x = -900;
    }
    const cx = (this.hole.bounds.x0 + this.hole.bounds.x1) / 2;
    const cy = (this.hole.bounds.y0 + this.hole.bounds.y1) / 2;
    if (this.night) {
      // bats: small, low, quick, flitting round the hole
      const c = this.hole.cup;
      this.birds.forEach((b, i) => {
        const a = this.clock * (0.5 + i * 0.07) + i * 1.9;
        const r = 16 + i * 7 + Math.sin(this.clock * 1.3 + i) * 4;
        b.position.set(c.x + Math.cos(a) * r, heightAt(this.hole, c.x, c.y) + 12 + i * 2.5 + Math.sin(this.clock * 3 + i) * 1.5, -(c.y + Math.sin(a) * r * 0.8));
        b.rotation.y = -a;
        b.scale.setScalar(0.5);
        const flap = Math.sin(this.clock * 22 + i) * 0.9;
        (b.getObjectByName('l') as THREE.Object3D).rotation.z = flap;
        (b.getObjectByName('r') as THREE.Object3D).rotation.z = -flap;
      });
    } else
    this.birds.forEach((b, i) => {
      b.scale.setScalar(1);
      const a = this.clock * (0.1 + i * 0.012) + i * 1.3;
      const r = 110 + i * 24;
      b.position.set(cx + Math.cos(a) * r, 70 + i * 7 + Math.sin(this.clock + i) * 3, -(cy + Math.sin(a) * r));
      b.rotation.y = -a;
      const flap = Math.sin(this.clock * 9 + i) * 0.6;
      (b.getObjectByName('l') as THREE.Object3D).rotation.z = flap;
      (b.getObjectByName('r') as THREE.Object3D).rotation.z = -flap;
    });
    this.lightning(dt);
    if (this.rain) {
      this.rain.position.set(this.camera.position.x, this.camera.position.y - 30, this.camera.position.z);
      const a = this.rain.geometry.attributes.position as THREE.BufferAttribute;
      const arr = a.array as Float32Array;
      const fall = this.rainHeavy ? 60 : this.rainSoft ? 26 : 55;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= dt * fall;
        arr[i + 4] -= dt * fall;
        if (arr[i + 4] < 0) {
          arr[i + 1] += 60;
          arr[i + 4] += 60;
        }
      }
      a.needsUpdate = true;
    }
    if (this.snow) {
      this.snow.position.set(this.camera.position.x, this.camera.position.y - 35, this.camera.position.z);
      const a = this.snow.geometry.attributes.position as THREE.BufferAttribute;
      const arr = a.array as Float32Array;
      // the wind carries it: x is across the hole, three's z is down it (flipped)
      const wx = (this.wind?.accel.x ?? 0) * 0.35;
      const wz = -(this.wind?.accel.y ?? 0) * 0.35;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += dt * (wx + Math.sin(this.clock * 1.3 + i) * 1.2);
        arr[i + 1] -= dt * (this.snow.userData.fall ?? 4.5);
        arr[i + 2] += dt * wz;
        if (arr[i + 1] < 0) arr[i + 1] += 70;
        else if (arr[i + 1] > 70) arr[i + 1] -= 70; // embers and bubbles rise
        if (arr[i] > 80) arr[i] -= 160;
        else if (arr[i] < -80) arr[i] += 160;
        if (arr[i + 2] > 80) arr[i + 2] -= 160;
        else if (arr[i + 2] < -80) arr[i + 2] += 160;
      }
      a.needsUpdate = true;
    }
    if (this.petals) {
      const a = this.petals.geometry.attributes.position as THREE.BufferAttribute;
      const arr = a.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += dt * (1.2 + Math.sin(this.clock + i) * 0.8);
        arr[i + 1] -= dt * 0.9;
        if (arr[i + 1] < heightAt(this.hole, arr[i], -arr[i + 2])) {
          arr[i + 1] = 16 + (i % 9);
          arr[i] -= 30;
        }
      }
      a.needsUpdate = true;
    }
    for (const p of this.puffs) {
      p.t += dt;
      p.m.scale.setScalar(1 + p.t * 6);
      (p.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 - p.t * 1.6);
    }
    this.puffs = this.puffs.filter((p) => {
      if (p.t < 0.6) return true;
      this.scene.remove(p.m);
      p.m.geometry.dispose();
      return false;
    });
  }
}
