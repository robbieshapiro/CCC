// 3D golfers built from primitives: a body, an outfit, and a simple rig that swings a club.
// The golfer faces +z with the ball in front; the target is to their left (+x).
import * as THREE from 'three';
import type { ClubId } from './clubs';
import { kitByKey } from '../kits';
import { disposeGeo, faceZ, gripHand, shared, HEAD_R, HEAD_Y, headGeo, headLayer, joint, lathe, mergeStatic, shapeOf, shoe } from './body';

export type Build = 'slim' | 'regular' | 'broad';
export type HairStyle = 'short' | 'side' | 'curly' | 'long' | 'bun' | 'bald';
export type FaceHair = 'none' | 'stubble' | 'moustache' | 'beard';
// the last four tops and hats come from the Pro Shop (src/shop.ts)
export type Top = 'polo' | 'quarterzip' | 'vest' | 'cardigan' | 'cashmere' | 'blazer' | 'goldblazer' | 'tweed' | 'uniform' | 'hawaiian' | 'argyle' | 'tourpolo' | 'stripepolo' | 'mockneck' | 'retro' | 'rugby' | 'goldlame' | 'tourzip' | 'finalred' | 'hoodie' | 'crewneck' | 'maisonpolo' | 'atelierknit' | 'jerkin' | 'doublet';
export type Bottoms = 'trousers' | 'shorts' | 'plusfours' | 'tartan' | 'skirt' | 'checks' | 'whites' | 'leather' | 'goldpants' | 'joggers' | 'slimtour' | 'maison' | 'flannel';
export type Hat = 'none' | 'cap' | 'visor' | 'flatcap' | 'bucket' | 'printbucket' | 'tourcap' | 'goldvisor' | 'cowboy' | 'beanie' | 'straw' | 'fedora' | 'tophat' | 'rope' | 'flatbrim' | 'tourbucket' | 'panama' | 'homburg' | 'wizard' | 'circlet' | 'santa';

// the Wizarding School's four houses: the colour pairs of their scarves (and the lining of the robe)
export const HOUSE: Record<'scarlet' | 'emerald' | 'blue' | 'yellow', [string, string]> = {
  scarlet: ['#8e1b1b', '#d9a531'],
  emerald: ['#1b5a35', '#b9bec4'],
  blue: ['#1f3566', '#a8743a'],
  yellow: ['#e2b22a', '#1c1c1c'],
};

export type GolferSpec = {
  skin: string;
  build: Build;
  height: number; // 0.92 .. 1.08
  hair: HairStyle;
  hairColor: string;
  face: FaceHair;
  top: Top;
  topColor: string;
  accent: string; // vest, collar trim or sweater colour
  bottoms: Bottoms;
  bottomsColor: string;
  hat: Hat;
  hatColor: string;
  glove: boolean;
  shoes: 'white' | 'saddle' | 'black';
  bag: string;
  // longsword, axe: the Northern Reach (Dec 2); ice: the Ice King kit's own
  putter?: 'classic' | 'gold' | 'chrome' | 'mallet' | 'hickory' | 'blackout' | 'diamond' | 'blade' | 'founders' | 'longsword' | 'axe' | 'ice';
  crestBag?: boolean;
  // Pro Shop pieces (src/shop.ts)
  bagStyle?: 'goldstaff' | 'school' | 'pencil' | 'leather' | 'croc' | 'tourstaff' | 'stand' | 'maison' | 'trunk';
  // more Pro Shop pieces: a layer over the top, shoes, gloves, glasses, a watch's style, jewellery, the driver, headcovers
  outer?: 'windbreaker' | 'gilet' | 'rainjacket' | 'puffer' | 'velvet' | 'overcoat' | 'quiltvest' | 'hofblazer' | 'founders' | 'robe' | 'wolfparka' | 'snowparka' | 'furcloak' | 'crimsoncloak';
  // the Northern Reach's Ice King kit (Dec 2): frost armour, an ice crown and cloak, an ice-blade putter, all at once
  iceking?: boolean;
  // the Wizarding School's house scarf (Nov 19), in one of the four classic colour pairs
  scarf?: 'scarlet' | 'emerald' | 'blue' | 'yellow';
  // a broomstick (Nov 19): between shots the golfer sits on it and hovers, and hops off to swing
  broom?: 'school' | 'racer' | 'champion';
  shoeStyle?: 'sneaker' | 'spectator' | 'croc' | 'gold' | 'tourspike' | 'hightop' | 'maison' | 'atelier';
  gloveStyle?: 'black' | 'pair' | 'gold' | 'tour';
  eyewear?: 'sport' | 'round' | 'shield' | 'diamond' | 'halfrim' | 'wire';
  watchStyle?: 'gold' | 'sport' | 'diamond' | 'signet';
  chainStyle?: 'gold' | 'diamond';
  bracelet?: boolean;
  earring?: boolean;
  driver?: 'persimmon' | 'carbon' | 'gold' | 'matte' | 'platinum';
  // on the course (Nov 19, the Pro Shop): the ball, the line it draws in the air, and what happens when it drops
  ball?: 'yellow' | 'pink' | 'black' | 'pearl' | 'gold' | 'diamond' | 'molten' | 'winged';
  tracer?: 'green' | 'yours' | 'gold' | 'fire' | 'rainbow' | 'comet';
  celebrate?: 'fist' | 'rings' | 'fireworks' | 'goldrain' | 'founders';
  headcover?: 'pompom' | 'tiger';
  aviators?: boolean;
  chain?: boolean;
  watch?: boolean;
  caddie?: boolean; // the Club Legend's own caddie, standing by with the bag
  caddieBib?: string; // the name on the caddie's bib
  bowtie?: boolean;
  monocle?: boolean;
  kit?: string; // a school's fall kit (see kits.ts): a quarter-zip in its colours with its letters on the chest
  hand?: 'right' | 'left'; // which way they play: a righty's swing meter stands on the left of the screen
};

export const SKIN_TONES = ['#f6d7bf', '#eac09a', '#d29a6e', '#a8704a', '#7a4e33', '#563726'];
export const HAIR_COLOURS = ['#1e1611', '#4a3022', '#7b5232', '#b78a52', '#e3c48a', '#9c9c98', '#e8e6e0', '#8c3b22'];
export const CLOTH = ['#163b2c', '#f4f1e8', '#1f2d4a', '#7a1f2b', '#b8955a', '#6e8b74', '#d9c7a3', '#2b2b2b', '#8fb3d9', '#e9b9c2', '#c25b2a', '#4e5d3a'];

// Prestige pieces unlock with titles: October's monthly one and every weekly one since count the same. The steps
// are spaced for about four titles a month across the club.
export const PRESTIGE: { key: string; name: string; wins: number; apply: (s: GolferSpec) => void; has: (s: GolferSpec) => boolean }[] = [
  { key: 'tartan', name: 'Tartan plus-fours', wins: 1, apply: (s) => (s.bottoms = 'tartan'), has: (s) => s.bottoms === 'tartan' },
  { key: 'blazer', name: 'Club blazer', wins: 3, apply: (s) => (s.top = 'blazer'), has: (s) => s.top === 'blazer' },
  { key: 'cashmere', name: 'Cashmere quarter-zip', wins: 5, apply: (s) => (s.top = 'cashmere'), has: (s) => s.top === 'cashmere' },
  { key: 'goldputter', name: 'Gold putter', wins: 8, apply: (s) => (s.putter = s.putter === 'gold' ? 'classic' : 'gold'), has: (s) => s.putter === 'gold' },
  { key: 'crestbag', name: 'Crested tour bag', wins: 12, apply: (s) => (s.crestBag = !s.crestBag), has: (s) => !!s.crestBag },
  { key: 'goldblazer', name: "Members' blazer, gold trim", wins: 20, apply: (s) => (s.top = 'goldblazer'), has: (s) => s.top === 'goldblazer' },
];
export const LOCKED_TOPS: Partial<Record<Top, number>> = { blazer: 3, cashmere: 5, goldblazer: 20, tweed: 99, uniform: 99 };
export const LOCKED_BOTTOMS: Partial<Record<Bottoms, number>> = { tartan: 1, skirt: 0 };

export const DEFAULT_SPEC: GolferSpec = {
  hand: 'right',
  skin: SKIN_TONES[1],
  build: 'regular',
  height: 1,
  hair: 'short',
  hairColor: HAIR_COLOURS[1],
  face: 'none',
  top: 'polo',
  topColor: '#163b2c',
  accent: '#f4f1e8',
  bottoms: 'trousers',
  bottomsColor: '#d9c7a3',
  hat: 'cap',
  hatColor: '#f4f1e8',
  glove: true,
  shoes: 'white',
  bag: '#163b2c',
  putter: 'classic',
};

// Reginald, the Club Steward: in the welcome tour, and on the cart late in a round.
export const REGINALD_SPEC: GolferSpec = {
  ...DEFAULT_SPEC,
  skin: '#eac09a',
  hair: 'side',
  hairColor: '#cfd0cc',
  face: 'moustache',
  top: 'tweed',
  topColor: '#7a6a4f',
  bottoms: 'trousers',
  bottomsColor: '#4a4436',
  hat: 'none',
  shoes: 'black',
  glove: false,
  bowtie: true,
  monocle: true,
};

// Hank, the starter: on the first tee in a navy club blazer and a flat cap, sending each group off.
export const HANK_SPEC: GolferSpec = {
  ...DEFAULT_SPEC,
  skin: '#d29a6e',
  build: 'broad',
  hair: 'short',
  hairColor: '#9c9c98',
  face: 'stubble',
  top: 'blazer',
  topColor: '#1f2d4a',
  bottoms: 'trousers',
  bottomsColor: '#6b6a64',
  hat: 'flatcap',
  hatColor: '#7a6a4f',
  shoes: 'saddle',
  glove: false,
};

// ---------- materials and textures ----------

const mats = new Map<string, THREE.Material>();
function m(color: string, rough = 0.75, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = `${color}|${rough}|${JSON.stringify(extra)}`;
  let x = mats.get(key);
  if (!x) mats.set(key, (x = new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra })));
  return x;
}

// a school's letters, for the chest of a fall kit: transparent, so the top shows round them
function monoTex(text: string, color: string) {
  const key = `mono|${text}|${color}`;
  const hit = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 76;
  const x = c.getContext('2d')!;
  x.fillStyle = color;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `bold ${text.length > 3 ? 44 : text.length > 2 ? 54 : 68}px Georgia, serif`;
  x.fillText(text, 64, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  mats.set(key, mat);
  return mat;
}

function patternTex(kind: 'argyle' | 'tartan' | 'tweed' | 'hawaiian' | 'stripes' | 'hoops' | 'check' | 'quilt' | 'croc' | 'velvet' | 'lame', a: string, b: string) {
  const key = `${kind}|${a}|${b}`;
  const hit = mats.get(key) as THREE.MeshStandardMaterial | undefined;
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = a;
  x.fillRect(0, 0, 64, 64);
  if (kind === 'argyle') {
    x.fillStyle = b;
    x.beginPath();
    x.moveTo(32, 0);
    x.lineTo(64, 32);
    x.lineTo(32, 64);
    x.lineTo(0, 32);
    x.fill();
    x.strokeStyle = '#f4f1e8';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(64, 64);
    x.moveTo(64, 0);
    x.lineTo(0, 64);
    x.stroke();
  } else if (kind === 'hawaiian') {
    // hibiscus and palm fronds, loud
    const flower = (cx: number, cy: number, r: number, col: string) => {
      x.fillStyle = col;
      for (let k = 0; k < 5; k++) {
        x.beginPath();
        x.ellipse(cx + Math.cos((k * 2 * Math.PI) / 5) * r, cy + Math.sin((k * 2 * Math.PI) / 5) * r, r * 0.9, r * 0.6, (k * 2 * Math.PI) / 5, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = '#f6d046';
      x.beginPath();
      x.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
      x.fill();
    };
    x.strokeStyle = '#2f7d4a';
    x.lineWidth = 3;
    for (const [px, py] of [[8, 50], [40, 18], [58, 58]]) {
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + 10, py - 14, px + 20, py - 6);
      x.stroke();
    }
    flower(16, 16, 6, b);
    flower(46, 40, 7, b);
    flower(54, 8, 4, '#f4f1e8');
    flower(20, 48, 4, '#f4f1e8');
  } else if (kind === 'tartan') {
    x.globalAlpha = 0.55;
    x.fillStyle = b;
    x.fillRect(0, 20, 64, 14);
    x.fillRect(20, 0, 14, 64);
    x.fillStyle = '#e8c86a';
    x.fillRect(0, 46, 64, 3);
    x.fillRect(46, 0, 3, 64);
  } else if (kind === 'stripes' || kind === 'hoops') {
    // fine stripes on a polo, broad hoops on a rugby shirt
    x.fillStyle = b;
    const h = kind === 'stripes' ? 4 : 11;
    for (let y = 0; y < 64; y += h * 2) x.fillRect(0, y, 64, h);
  } else if (kind === 'check') {
    // a small houndstooth-ish check
    x.fillStyle = b;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 8, j * 8, 8, 8);
    x.globalAlpha = 0.35;
    x.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) x.fillRect(i * 8 + 3, 0, 1, 64);
  } else if (kind === 'quilt') {
    // a puffer's quilted channels
    const g = x.createLinearGradient(0, 0, 0, 16);
    g.addColorStop(0, b);
    g.addColorStop(0.5, a);
    g.addColorStop(1, b);
    x.fillStyle = g;
    for (let y = 0; y < 64; y += 16) {
      x.save();
      x.translate(0, y);
      x.fillRect(0, 0, 64, 16);
      x.restore();
    }
  } else if (kind === 'croc') {
    // scales: rows of rounded tiles
    x.strokeStyle = b;
    x.lineWidth = 2;
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 6; i++) {
        x.beginPath();
        x.roundRect((i + (j % 2) * 0.5) * 11 - 4, j * 8, 10, 7, 3);
        x.stroke();
      }
  } else if (kind === 'velvet' || kind === 'lame') {
    // a soft sheen (velvet) or a shimmer of gold thread (lamé)
    for (let i = 0; i < 600; i++) {
      x.fillStyle = kind === 'lame' ? (i % 3 ? '#fff3c4' : '#8a6514') : '#ffffff';
      x.globalAlpha = kind === 'lame' ? 0.5 : 0.05;
      x.fillRect(Math.random() * 64, Math.random() * 64, 1.5, 1.5);
    }
  } else {
    for (let i = 0; i < 400; i++) {
      x.fillStyle = Math.random() < 0.5 ? b : '#00000022';
      x.fillRect(Math.random() * 64, Math.random() * 64, 2, 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'lame' ? 0.3 : kind === 'croc' ? 0.35 : kind === 'velvet' ? 0.95 : 0.85, metalness: kind === 'lame' ? 0.7 : 0 });
  mats.set(key, mat);
  return mat;
}

// a little sponsor patch for the tour polo: made-up names, no real brands
function patchTex(text: string, bg: string, fg: string) {
  const key = `patch|${text}|${bg}|${fg}`;
  const hit = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const x = c.getContext('2d')!;
  x.fillStyle = bg;
  x.fillRect(0, 0, 128, 48);
  x.fillStyle = fg;
  x.font = '800 26px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText(text, 64, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  mats.set(key, mat);
  return mat;
}
const GOLD = () => m('#d4af37', 0.25, { metalness: 0.9 });
// a diamond: bright, faceted, with a little glow so it sparkles even in shade
const DIAMOND = () => m('#f4fbff', 0.02, { metalness: 0.4, emissive: '#bfe6ff', emissiveIntensity: 0.35, flatShading: true });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// the torso's shape, hips to the base of the neck (from y -0.12 to 1.95 on the spine): [share of the way, radius]
const TORSO_FROM = 0.02;
const TORSO_TO = 1.95;
const TORSO: [number, number][] = [[0, 0.455], [0.1, 0.45], [0.27, 0.43], [0.45, 0.47], [0.63, 0.52], [0.75, 0.55], [0.85, 0.53], [0.925, 0.45], [0.972, 0.32], [1, 0.2]];
function torsoR(y: number) {
  const t = (y - TORSO_FROM) / (TORSO_TO - TORSO_FROM);
  for (let i = 1; i < TORSO.length; i++)
    if (t <= TORSO[i][0]) {
      const [t0, r0] = TORSO[i - 1];
      const [t1, r1] = TORSO[i];
      return r0 + ((r1 - r0) * (t - t0)) / (t1 - t0);
    }
  return TORSO[TORSO.length - 1][1];
}
const smoothT = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// hair: matte, with fine strands combed through it so it doesn't shine like a helmet
function hairMat(color: string) {
  const key = `hair|${color}`;
  const hit = mats.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = color;
  x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 160; i++) {
    x.strokeStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)';
    x.lineWidth = 1;
    const px = (i * 37) % 64;
    x.beginPath();
    x.moveTo(px, 0);
    x.quadraticCurveTo(px + 6, 32, px - 2, 64);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  const mt = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 });
  mats.set(key, mt);
  return mt;
}

// a colour lighter (k > 0) or darker (k < 0)
function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  return '#' + (k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#ffffff'), k)).getHexString();
}
// lips: the skin, a little deeper and rosier
const lipOf = (skin: string) => '#' + new THREE.Color(skin).lerp(new THREE.Color('#9b4a44'), 0.38).getHexString();
// eyes: brown for most, blue or green for fair skin with light hair
function eyeOf(s: GolferSpec) {
  const fair = new THREE.Color(s.skin).getHSL({ h: 0, s: 0, l: 0 }).l > 0.72;
  if (!fair) return '#4a301e';
  const light = new THREE.Color(s.hairColor).getHSL({ h: 0, s: 0, l: 0 }).l > 0.45;
  return light ? '#4c7694' : '#5d6e3f';
}

const mesh = (g: THREE.BufferGeometry, mt: THREE.Material) => {
  const o = new THREE.Mesh(g, mt);
  o.castShadow = true;
  return o;
};

// a capsule from a to b
function limb(a: THREE.Vector3, b: THREE.Vector3, r: number, mt: THREE.Material, r2 = r) {
  const len = a.distanceTo(b);
  const g = r2 === r ? new THREE.CapsuleGeometry(r, Math.max(0.01, len), 4, 10) : new THREE.CylinderGeometry(r2, r, len, 10);
  const o = mesh(g, mt);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return o;
}

// ---------- the club ----------

export function buildClub(id: ClubId, finish: GolferSpec['putter'] = 'classic', wood?: GolferSpec['driver']) {
  const g = new THREE.Group();
  const len = id === 'driver' ? 3.7 : id === 'wood' ? 3.5 : id === 'longiron' ? 3.4 : id === 'iron' ? 3.3 : id === 'shortiron' ? 3.2 : id === 'wedge' || id === 'chip' ? 3.1 : 2.9;
  const putting = id === 'putter';
  // the shaft: hickory for the wooden putter, black for the blackout one, steel otherwise
  const shaftM = putting && finish === 'hickory' ? m('#8a5a32', 0.6) : putting && finish === 'founders' ? m('#2a1a12', 0.35) : putting && finish === 'blackout' ? m('#1a1a1a', 0.4) : wood === 'carbon' ? m('#2a2a2a', 0.3) : m('#c9ccd1', 0.25, { metalness: 0.8 });
  g.add(limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -len, 0), 0.035, shaftM));
  g.add(limb(new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0, -0.75, 0), 0.06, m(putting && finish === 'hickory' ? '#3a2416' : '#1b1b1b', 0.9)));
  let head: THREE.Mesh;
  if (id === 'driver' || id === 'wood') {
    // the head: black titanium, or persimmon, carbon weave, or gold
    const look = wood === 'matte' ? m('#121214', 0.9, { metalness: 0.1 }) : wood === 'persimmon' ? m('#7a3f1c', 0.25, { metalness: 0.1 }) : wood === 'carbon' ? patternTex('check', '#1c1c1c', '#3a3a3a') : wood === 'gold' ? m('#d4af37', 0.2, { metalness: 0.95 }) : wood === 'platinum' ? m('#e5e4e2', 0.08, { metalness: 1 }) : m('#1d1f24', 0.3, { metalness: 0.5 });
    head = mesh(new THREE.SphereGeometry(id === 'wood' ? 0.2 : 0.26, 16, 10), look);
    head.scale.set(1.35, 0.7, 1);
    head.position.set(0.2, -len, 0.04);
  } else if (putting) {
    const look =
      finish === 'gold' || finish === 'founders' ? m('#d4af37', 0.25, { metalness: 0.9 }) : finish === 'chrome' || finish === 'diamond' ? m('#eef2f6', 0.05, { metalness: 1 }) : finish === 'blackout' ? m('#141414', 0.5, { metalness: 0.3 }) : finish === 'hickory' ? m('#b08a3c', 0.3, { metalness: 0.8 }) : finish === 'blade' ? m('#cfd2d6', 0.5, { metalness: 0.85 }) : m('#b9bcc2', 0.25, { metalness: 0.9 });
    if (finish === 'longsword' || finish === 'axe' || finish === 'ice') {
      // the Northern Reach (Dec 2). The longsword: the shaft a steel blade with a fuller, a crossguard under the grip, a
      // pommel, and the point turned out flat as the face. The axe: an ash haft and a bearded iron head. The Ice King's:
      // the longsword in clear blue ice.
      const steel = finish === 'ice' ? m('#d8f2fc', 0.06, { metalness: 0.3, emissive: '#79cff4', emissiveIntensity: 0.5, flatShading: true }) : m('#d6d9de', 0.2, { metalness: 0.9 });
      if (finish === 'axe') {
        g.add(limb(new THREE.Vector3(0, -0.7, 0), new THREE.Vector3(0, -len, 0), 0.05, m('#8a6a44', 0.7)));
        head = mesh(new THREE.BoxGeometry(0.42, 0.13, 0.06), m('#5d6066', 0.45, { metalness: 0.8 }));
        head.position.set(0.15, -len, 0);
        const beard = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16, 1, false, 0, Math.PI), m('#5d6066', 0.45, { metalness: 0.8 }));
        beard.rotation.x = Math.PI / 2;
        beard.position.set(0.3, -len + 0.1, 0);
        g.add(beard);
      } else {
        const blade = mesh(new THREE.BoxGeometry(0.16, len - 0.85, 0.03), steel);
        blade.position.set(0, -0.85 - (len - 0.85) / 2, 0);
        g.add(blade);
        g.add(mesh(new THREE.BoxGeometry(0.02, len - 1, 0.03), m(finish === 'ice' ? '#9fdcf5' : '#a9adb3', 0.3, { metalness: 0.9 })).translateY(-0.85 - (len - 0.85) / 2));
        g.add(mesh(new THREE.BoxGeometry(0.56, 0.08, 0.08), finish === 'ice' ? steel : m('#7a6a4a', 0.35, { metalness: 0.7 })).translateY(-0.8));
        g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), finish === 'ice' ? steel : m('#7a6a4a', 0.35, { metalness: 0.7 })).translateY(0.1));
        head = mesh(new THREE.BoxGeometry(0.4, 0.1, 0.09), steel);
        head.position.set(0.14, -len, 0);
      }
    } else if (finish === 'mallet') {
      // a big half-moon mallet head, with a white sight line
      head = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 22), m('#c9ccd1', 0.2, { metalness: 0.9 }));
      head.scale.set(1.05, 1, 0.62);
      head.position.set(0.12, -len, -0.04);
      const line = mesh(new THREE.BoxGeometry(0.02, 0.005, 0.18), m('#ffffff', 0.4));
      line.position.set(0.12, -len + 0.07, 0.09);
      g.add(line);
    } else {
      head = mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), look);
      head.position.set(0.15, -len, 0);
    }
    if (finish === 'diamond')
      for (let k = 0; k < 6; k++) {
        const d = mesh(new THREE.IcosahedronGeometry(0.018, 0), DIAMOND());
        d.position.set(-0.02 + k * 0.07, -len + 0.075, 0.03);
        g.add(d);
      }
  } else {
    head = mesh(new THREE.BoxGeometry(0.36, 0.08, 0.2), m('#c9ccd1', 0.2, { metalness: 0.9 }));
    head.rotation.z = id === 'wedge' ? 0.9 : id === 'chip' ? 0.7 : 0.55;
    head.position.set(0.14, -len + 0.03, 0);
  }
  g.add(head);
  g.userData.len = len;
  return g;
}

// A broomstick, lying front to back (+z forward): a long handle, a binding, and a bundle of twigs at the back.
// The school broom is plain ash and birch; the racer sleek and dark with its twigs swept tight; the championship broom
// polished, bound in gold, with gold-tipped twigs.
function buildBroom(kind: NonNullable<GolferSpec['broom']>) {
  const g = new THREE.Group();
  const wood = kind === 'racer' ? m('#2a1a12', 0.3) : kind === 'champion' ? m('#5a2e14', 0.2) : m('#a07a4a', 0.75);
  const bind = kind === 'champion' ? GOLD() : kind === 'racer' ? m('#c9ccd1', 0.25, { metalness: 0.85 }) : m('#5a4630', 0.9);
  const twig = kind === 'champion' ? m('#d9b65a', 0.6, { metalness: 0.4 }) : kind === 'racer' ? m('#3a2c1e', 0.8) : m('#b8955a', 0.95);
  const handle = mesh(new THREE.CylinderGeometry(0.07, 0.085, 5.2, 8), wood);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.6;
  g.add(handle);
  // the binding, where the twigs meet the handle
  for (const z of [-1.95, -2.1]) g.add(mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 14), bind).translateZ(z));
  // the twigs: a cone flaring back (the racer's swept narrow, the others full)
  const flare = kind === 'racer' ? 0.32 : 0.48;
  const bundle = mesh(new THREE.CylinderGeometry(0.15, flare, 1.5, 12, 1, true), twig);
  bundle.rotation.x = -Math.PI / 2;
  bundle.position.z = -2.85;
  g.add(bundle);
  bundle.material = twig;
  // a little stirrup each side for the feet, and a gold tip on the championship broom
  for (const side of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.12, 0.025, 5, 10, Math.PI), bind).translateX(0.28 * side).translateY(-0.55).translateZ(-0.6).rotateZ(Math.PI));
  if (kind === 'champion') g.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), GOLD()).translateZ(3.22));
  return g;
}

function buildBag(color: string, crest: boolean, style?: GolferSpec['bagStyle'], kit?: { primary: string; secondary: string; mono: string }, cover?: GolferSpec['headcover']) {
  const g = new THREE.Group();
  const gold = style === 'goldstaff';
  const school = style === 'school';
  const slim = style === 'pencil';
  const big = gold || style === 'croc' || style === 'tourstaff' || style === 'maison' || style === 'trunk';
  const stand = style === 'stand';
  const bodyM = style === 'maison' ? patternTex('check', '#16432e', '#c9a24a') : style === 'trunk' ? m('#efe4cc', 0.4) : gold ? GOLD() : style === 'croc' ? patternTex('croc', '#1f3a2a', '#0f1f16') : style === 'leather' ? m('#6b3f22', 0.45) : slim ? m('#d9c7a3', 0.9) : m(school && kit ? kit.primary : color, 0.6);
  const r = slim ? 0.25 : big ? 0.44 : stand ? 0.32 : 0.38;
  const body = mesh(new THREE.CylinderGeometry(r, r - 0.04, 2.8, 16), bodyM);
  body.position.y = 1.5;
  g.add(body);
  g.add(mesh(new THREE.TorusGeometry(r, 0.05, 6, 16), style === 'croc' || style === 'leather' || style === 'maison' || style === 'trunk' ? GOLD() : m('#f4f1e8', 0.5)).translateY(2.9).rotateX(Math.PI / 2));
  // the tour staff bag: white bands top and bottom, and a white name panel down the front
  if (style === 'tourstaff') {
    for (const y of [0.35, 2.55]) g.add(mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.22, 16), m('#f7f7f4', 0.5)).translateY(y));
    g.add(mesh(new THREE.BoxGeometry(0.34, 1.2, 0.04), m('#f7f7f4', 0.5)).translateY(1.45).translateZ(r - 0.01));
  }
  // the Atelier trunk bag: oxblood leather straps round it, gold corners top and bottom
  if (style === 'trunk') {
    for (const y of [0.7, 2.2]) g.add(mesh(new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.12, 16), m('#5a1a1f', 0.35)).translateY(y));
    for (const y of [0.18, 2.78]) g.add(mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.1, 16), GOLD()).translateY(y));
  }
  // the Maison bag: gold bands and a gold crest plate
  if (style === 'maison') {
    for (const y of [0.3, 2.6]) g.add(mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.12, 16), GOLD()).translateY(y));
    g.add(mesh(new THREE.CircleGeometry(0.14, 16), GOLD()).translateY(1.6).translateZ(r + 0.01));
  }
  // the stand bag: two legs folded along its back
  if (stand) for (const x of [-0.14, 0.14]) {
    const leg = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), m('#2b2b2b', 0.4, { metalness: 0.6 }));
    leg.position.set(x, 1.6, -r - 0.03);
    leg.rotation.x = 0.06;
    g.add(leg);
  }
  // a leather or croc bag: brass-capped trim and a strap
  if (style === 'leather' || style === 'croc' || slim) {
    const trim = slim ? m('#6b3f22', 0.45) : GOLD();
    for (const y of [0.25, 2.7]) g.add(mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.16, 16), trim).translateY(y));
  }
  // the club heads, or their covers
  for (let i = 0; i < (slim ? 3 : 4); i++) {
    const at = new THREE.Vector3(Math.cos(i * 1.6) * r * 0.48, 3.15, Math.sin(i * 1.6) * r * 0.48);
    if (cover === 'pompom') {
      const knit = patternTex('hoops', ['#7a1f2b', '#163b2c', '#1f2d4a', '#b8955a'][i], '#f4f1e8');
      const sock = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.42, 10), knit);
      sock.position.copy(at).add(new THREE.Vector3(0, 0.05, 0));
      g.add(sock);
      g.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), m('#f4f1e8', 0.95)).translateX(at.x).translateY(at.y + 0.32).translateZ(at.z));
    } else if (cover === 'tiger') {
      // a striped big-cat head, with ears
      const fur = patternTex('hoops', '#e07a1f', '#1a1209');
      const hd = mesh(new THREE.SphereGeometry(0.2, 12, 10), fur);
      hd.scale.set(1, 0.95, 1.15);
      hd.position.copy(at).add(new THREE.Vector3(0, 0.1, 0));
      g.add(hd);
      for (const e of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.06, 0.1, 6), m('#e07a1f', 0.8)).translateX(at.x + e * 0.11).translateY(at.y + 0.3).translateZ(at.z));
    } else {
      const c = mesh(new THREE.SphereGeometry(0.16, 8, 6), m(['#7a1f2b', '#f4f1e8', '#1f2d4a', '#b8955a'][i], 0.7));
      c.position.copy(at);
      g.add(c);
    }
  }
  if (crest) {
    const s = mesh(new THREE.CircleGeometry(0.2, 16), m('#b8955a', 0.3, { metalness: 0.6 }));
    s.position.set(0, 1.9, 0.37);
    g.add(s);
  }
  // the gold staff bag: black bands top and bottom; the school bag: its colours, bands and letters
  if (gold || school) {
    const band = gold ? m('#141414', 0.4) : m(kit?.secondary ?? '#f4f1e8', 0.6);
    for (const y of [0.4, 2.55]) g.add(mesh(new THREE.CylinderGeometry(gold ? 0.45 : 0.39, gold ? 0.45 : 0.39, 0.22, 14), band).translateY(y));
    if (school && kit) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), monoTex(kit.mono, kit.secondary));
      p.position.set(0, 1.6, 0.36);
      g.add(p);
    }
  }
  g.rotation.z = 0.18;
  return g;
}

// ---------- the caddie ----------

// A Club Legend's caddie: club-green shirt under a white bib with the member's name across it, a white cap, and the
// member's own bag at their side.
function caddie(owner: GolferSpec) {
  const spec: GolferSpec = {
    ...DEFAULT_SPEC,
    skin: '#c08a60',
    hair: 'short',
    hairColor: '#2b1d14',
    top: 'vest',
    topColor: '#163b2c',
    accent: '#f7f7f4',
    bottoms: 'trousers',
    bottomsColor: '#1f2d4a',
    hat: 'cap',
    hatColor: '#f7f7f4',
    glove: false,
    shoes: 'white',
    bag: owner.bag,
    crestBag: owner.crestBag,
    bagStyle: owner.bagStyle,
    headcover: owner.headcover,
    kit: owner.kit,
    height: 0.97,
    caddie: false,
  };
  const g = new Golfer(spec).group;
  const name = (owner.caddieBib ?? '').toUpperCase().slice(0, 12);
  if (name) {
    const bib = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), patchTex(name, '#f7f7f4', '#163b2c'));
    bib.position.set(0, 4.3, 0.43);
    g.add(bib);
  }
  return g;
}

// ---------- the golfer ----------

export type PoseName = 'idle' | 'address' | 'cheer' | 'groan' | 'wave' | 'clasp';
// what you do when the ball drops: an ace or an eagle (and better) is a backflip, a birdie a fist pump, a par a nod and
// a wave to the crowd, a bogey a kick at the turf, and anything worse the club goes into the ground
export type Reaction = 'ace' | 'flip' | 'pump' | 'nod' | 'kick' | 'mad';
const REACT_FOR: Record<Reaction, number> = { ace: 2.8, flip: 2.4, pump: 2.2, nod: 2.4, kick: 2.4, mad: 2.4 };
export const reactionFor = (strokes: number, par: number): Reaction =>
  strokes === 1 ? 'ace' : strokes <= par - 2 ? 'flip' : strokes === par - 1 ? 'pump' : strokes === par ? 'nod' : strokes === par + 1 ? 'kick' : 'mad';
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// 0 outside [a, b], rising to 1 and back over it
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

export class Golfer {
  readonly group = new THREE.Group();
  private hips = new THREE.Group();
  private spine = new THREE.Group();
  private head = new THREE.Group();
  private swing = new THREE.Group(); // arms + club, tilted toward the ball
  private plane = new THREE.Group(); // rotates in the swing plane
  private club: THREE.Group | null = null;
  private clubId: ClubId | null = null;
  private legs: THREE.Group[] = [];
  private broom: THREE.Group | null = null;
  private hover = 0; // 0 standing, 1 sat on the broom in the air
  private arms: { upper: THREE.Group; lower: THREE.Group; side: number }[] = [];
  private t = 0;
  private state: { pose: PoseName; hold?: number; react?: { kind: Reaction; t: number }; swing?: { t: number; back: number; dur: number; impact: () => void; done: () => void; hit: boolean } } = { pose: 'idle' };
  private cur = { tilt: 0, phi: 0, twist: 0, bend: 0, knee: 0, headTilt: 0 };

  constructor(readonly spec: GolferSpec) {
    const kit = spec.top === 'quarterzip' ? kitByKey(spec.kit) : undefined;
    if (kit) spec = { ...spec, topColor: kit.primary };
    // the Ice King's hair and beard go white with frost
    if (spec.iceking) spec = { ...spec, hairColor: '#dcedf5' };
    const s = spec;
    const w = s.build === 'slim' ? 0.88 : s.build === 'broad' ? 1.16 : 1;
    // the Ice King's skin goes pale as frost
    const skin = s.iceking ? m('#b7d6e3', 0.4, { emissive: '#4fa6d4', emissiveIntensity: 0.12 }) : m(s.skin, 0.6);
    const shirtMat =
      s.top === 'stripepolo'
        ? patternTex('stripes', s.topColor, '#f4f1e8')
        : s.top === 'rugby'
          ? patternTex('hoops', s.topColor, s.accent)
          : s.top === 'goldlame'
            ? patternTex('lame', '#c9a24a', '#8a6514')
            : s.top === 'maisonpolo'
              ? patternTex('check', '#16432e', '#c9a24a')
              : s.top === 'atelierknit'
                ? patternTex('tweed', '#f1e8d2', '#00000012')
                : s.top === 'jerkin'
                  ? m('#5a3a22', 0.55)
                  : s.top === 'doublet'
                    ? patternTex('quilt', '#8e1b1b', '#5e0f14')
            : s.top === 'retro'
              ? m(s.accent, 0.7)
              : null;
    const OUTER: Record<string, THREE.Material> = {
      windbreaker: m('#2b6d84', 0.35),
      rainjacket: m('#e2b43a', 0.3),
      puffer: patternTex('quilt', '#1f2d4a', '#121a2c'),
      velvet: patternTex('velvet', '#5a1a2a', '#ffffff'),
      overcoat: m('#b8906a', 0.9),
      gilet: m('#2b2b2b', 0.5),
      quiltvest: patternTex('quilt', s.accent, shade(s.accent, -0.18)),
      hofblazer: m('#1a4a33', 0.75),
      robe: m('#141416', 0.85),
      founders: patternTex('tweed', '#efe6cf', '#00000018'),
      wolfparka: patternTex('quilt', '#6f6a63', '#57524c'),
      snowparka: patternTex('quilt', '#eef1f4', '#d6dde4'),
    };
    // the Ice King: frost armour over everything
    const ICE = () => m('#cdeaf6', 0.12, { metalness: 0.35, emissive: '#5fb8e6', emissiveIntensity: 0.28 });
    // a jacket over the top: its own material, long sleeves (a gilet leaves the shirt's sleeves showing)
    // (a cloak hangs from the shoulders behind: the shirt's sleeves still show)
    const outer = s.iceking ? ICE() : s.outer && s.outer !== 'gilet' && s.outer !== 'quiltvest' && s.outer !== 'furcloak' && s.outer !== 'crimsoncloak' ? OUTER[s.outer] : null;
    const topMat =
      outer ??
      shirtMat ??
      (s.top === 'tweed'
        ? patternTex('tweed', s.topColor, '#00000033')
        : s.top === 'hawaiian'
          ? patternTex('hawaiian', '#1f8a9e', '#f0603f')
          : s.top === 'argyle'
            ? patternTex('argyle', s.topColor, s.accent)
            : m(s.top === 'cashmere' ? '#eadfc8' : s.top === 'tourpolo' ? '#f7f7f4' : s.top === 'finalred' ? '#b3121f' : s.topColor, s.top === 'cardigan' || s.top === 'cashmere' || s.top === 'hoodie' || s.top === 'crewneck' ? 0.95 : 0.7));
    // short sleeves and an open collar
    const shortSleeve = !outer && (s.top === 'maisonpolo' || s.top === 'polo' || s.top === 'vest' || s.top === 'uniform' || s.top === 'hawaiian' || s.top === 'tourpolo' || s.top === 'stripepolo' || s.top === 'retro' || s.top === 'goldlame');
    const bottomMat = s.iceking
      ? m('#8fb6c9', 0.2, { metalness: 0.3, emissive: '#2f7fb0', emissiveIntensity: 0.18 })
      : s.bottoms === 'tartan'
        ? patternTex('tartan', s.bottomsColor, '#163b2c')
        : s.bottoms === 'checks'
          ? patternTex('check', '#2b2b2b', '#e8dcc6')
          : s.bottoms === 'whites'
            ? m('#f7f6f0', 0.75)
            : s.bottoms === 'leather'
              ? m('#161616', 0.28, { metalness: 0.15 })
              : s.bottoms === 'goldpants'
                ? m('#d4af37', 0.3, { metalness: 0.75 })
                : s.bottoms === 'maison'
                  ? m('#173f2c', 0.8)
                  : s.bottoms === 'flannel'
                    ? patternTex('tweed', '#4a4a4e', '#00000020')
                : m(s.bottomsColor, s.bottoms === 'joggers' ? 0.9 : 0.8);
    const shoeMat =
      s.shoeStyle === 'maison'
        ? m('#1d4a33', 0.95)
        : s.shoeStyle === 'atelier'
          ? m('#5a1a1f', 0.3)
          : s.shoeStyle === 'gold'
        ? GOLD()
        : s.shoeStyle === 'croc'
          ? patternTex('croc', '#3a2a1c', '#1a120a')
          : s.shoeStyle === 'spectator'
            ? m('#f4f2ec', 0.4)
            : s.shoeStyle === 'sneaker' || s.shoeStyle === 'tourspike'
              ? m('#f7f7f7', 0.55)
              : s.shoeStyle === 'hightop'
                ? m('#1c1c1c', 0.5)
              : m(s.shoes === 'white' ? '#f4f2ec' : s.shoes === 'saddle' ? '#7b4a2a' : '#1c1c1c', 0.4);
    this.group.add(this.hips);
    this.hips.position.y = 3.05;
    const tw = Math.sqrt(w); // limbs thicken less than the torso widens
    const lipM = m(lipOf(s.skin), 0.55);
    const sockM = m('#f4f2ec', 0.9);

    // the pelvis, in the bottoms (a skirt goes over it)
    const pelvis = mesh(lathe(V(0, -0.36, 0), V(0, 0.2, 0), [[0, 0.32], [0.25, 0.44], [0.6, 0.47], [1, 0.45]], 18), bottomMat);
    pelvis.scale.set(w * 1.02, 1, 0.66 * w);
    this.hips.add(pelvis);

    // legs: hip joint -> knee -> ankle, shaped: a thigh, a knee, a calf, a tapered ankle
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(0.24 * side * w, 0, 0);
      this.hips.add(hip);
      const top = V(0, 0.1, 0);
      const ankle = V(0, -2.78, 0);
      // a bare leg: thigh, knee, calf, ankle
      const LEG: [number, number][] = [[0, 0.24 * tw], [0.18, 0.225 * tw], [0.45, 0.16 * tw], [0.5, 0.155 * tw], [0.62, 0.175 * tw], [0.8, 0.135 * tw], [1, 0.09]];
      if (s.bottoms === 'shorts') {
        const hem = V(0, -0.98, 0.015);
        hip.add(mesh(lathe(top, hem, [[0, 0.27 * tw], [0.8, 0.255 * tw], [1, 0.25 * tw]], 16), bottomMat));
        hip.add(mesh(lathe(top, ankle, LEG, 14), skin));
        hip.add(mesh(lathe(V(0, -2.42, 0), ankle.clone().add(V(0, -0.05, 0)), [[0, 0.14], [1, 0.128]], 12), sockM));
      } else if (s.bottoms === 'plusfours' || s.bottoms === 'tartan') {
        const cuff = V(0, -1.8, 0.04);
        hip.add(mesh(lathe(top, cuff, [[0, 0.27 * tw], [0.55, 0.32 * tw], [0.9, 0.27 * tw], [1, 0.17 * tw]], 16), bottomMat));
        hip.add(mesh(lathe(cuff, ankle, [[0, 0.17], [0.3, 0.165], [1, 0.11]], 12), patternTex('argyle', '#1f2d4a', '#7a1f2b')));
      } else if (s.bottoms === 'skirt') {
        hip.add(mesh(lathe(top, ankle, LEG, 14), skin));
        hip.add(mesh(lathe(V(0, -2.5, 0), ankle.clone().add(V(0, -0.05, 0)), [[0, 0.135], [1, 0.125]], 12), sockM));
      } else if (s.bottoms === 'joggers') {
        // tour joggers: tapered all the way down to a ribbed cuff at the ankle
        const cuffAt = V(0, -2.62, 0.01);
        hip.add(mesh(lathe(top, cuffAt, [[0, 0.29 * tw], [0.2, 0.26 * tw], [0.5, 0.2 * tw], [1, 0.14 * tw]], 16), bottomMat));
        hip.add(mesh(lathe(cuffAt, V(0, -2.8, 0.01), [[0, 0.145 * tw], [1, 0.14 * tw]], 14), m(shade(s.bottomsColor, -0.12), 0.95)));
      } else if (s.bottoms === 'slimtour') {
        // tailored tour trousers: slim through the leg, a sharp crease, cropped just over the shoe
        hip.add(mesh(lathe(top, ankle.clone().add(V(0, -0.02, 0.01)), [[0, 0.28 * tw], [0.2, 0.25 * tw], [0.48, 0.195 * tw], [0.9, 0.17 * tw], [1, 0.17 * tw]], 16), bottomMat));
        hip.add(mesh(new THREE.BoxGeometry(0.012, 2.5, 0.012), m(shade(s.bottomsColor, 0.12), 0.6)).translateY(-1.35).translateZ(0.2 * tw));
      } else {
        // trousers: a straight leg, a little fuller at the thigh, breaking over the shoe
        hip.add(mesh(lathe(top, ankle.clone().add(V(0, -0.06, 0.01)), [[0, 0.29 * tw], [0.2, 0.27 * tw], [0.48, 0.215 * tw], [0.9, 0.2 * tw], [1, 0.205 * tw]], 16), bottomMat));
      }
      if (s.bottoms === 'skirt' && side < 0) {
        const sk = mesh(lathe(V(0, -1.15, 0), V(0, 0.22, 0), [[0, 0.66], [0.5, 0.56], [1, 0.46]], 22), bottomMat);
        sk.scale.set(w, 1, 0.8 * w);
        sk.position.x = -0.24 * side * w;
        hip.add(sk);
      }
      const sole = s.shoeStyle === 'sneaker' ? m('#2fa36b', 0.5) : s.shoeStyle === 'gold' || s.shoeStyle === 'tourspike' ? m('#141414', 0.4) : s.shoeStyle === 'hightop' ? m('#f4f2ec', 0.5) : m(s.shoes === 'black' || s.shoeStyle === 'croc' ? '#2a2a2a' : '#f7f6f2', 0.5);
      const trim = s.shoeStyle === 'maison' || s.shoeStyle === 'atelier' ? GOLD() : s.shoeStyle === 'spectator' || s.shoeStyle === 'tourspike' ? m('#141414', 0.35) : s.shoeStyle === 'hightop' ? m('#f4f2ec', 0.5) : !s.shoeStyle && s.shoes === 'saddle' ? m('#3a2416', 0.4) : undefined;
      const sh = shoe(shoeMat, sole, trim);
      sh.position.set(0, -2.93, 0.02);
      sh.rotation.y = 0.08 * side;
      hip.add(sh);
      // the tour spike's lacing dial on the heel; the high-top's collar up the ankle
      if (s.shoeStyle === 'tourspike') hip.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), m('#2b6cd4', 0.35)).translateY(-2.78).translateZ(-0.13).rotateX(Math.PI / 2));
      // the Maison loafer's gold bit across the top of the foot
      if (s.shoeStyle === 'maison') hip.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), GOLD()).translateY(-2.86).translateZ(0.2));
      // the trousers' side stripe: gold down the outside of the Maison trousers
      if (s.bottoms === 'maison') hip.add(mesh(new THREE.BoxGeometry(0.02, 2.6, 0.03), GOLD()).translateX(side * 0.27 * tw).translateY(-1.3));
      if (s.shoeStyle === 'hightop') hip.add(mesh(lathe(V(0, -2.9, 0.0), V(0, -2.6, 0.0), [[0, 0.16], [1, 0.15]], 14), shoeMat));
      this.legs.push(hip);
    }

    // torso: hips, waist, chest and shoulders in one shaped piece, flatter front to back
    this.hips.add(this.spine);
    const torso = mesh(lathe(V(0, TORSO_FROM, 0), V(0, TORSO_TO, 0), TORSO, 22), topMat);
    torso.scale.set(w * 1.05, 1, 0.66 * w);
    this.spine.add(torso);
    // where the front of the chest is at a height, for things worn on it
    const frontZ = (y: number) => torsoR(y) * 0.66 * w + 0.012;
    // belt
    if (!outer && (s.top === 'polo' || s.top === 'quarterzip' || s.top === 'vest' || s.top === 'uniform' || s.top === 'hawaiian' || s.top === 'tourpolo' || s.top === 'argyle' || s.top === 'stripepolo' || s.top === 'retro' || s.top === 'goldlame' || s.top === 'tourzip' || s.top === 'finalred'))
      {
      const belt = mesh(new THREE.CylinderGeometry(1, 1, 0.13, 22), m(s.bottoms === 'slimtour' ? '#f4f2ec' : '#2a1d14', 0.5));
      belt.scale.set(torsoR(0.1) * 1.05 * w + 0.02, 1, torsoR(0.1) * 0.66 * w + 0.02);
      belt.position.y = 0.1;
      this.spine.add(belt);
      const buckle = mesh(new THREE.BoxGeometry(0.12, 0.09, 0.03), m('#c9a24a', 0.3, { metalness: 0.8 }));
      buckle.position.set(0, 0.1, torsoR(0.1) * 0.66 * w + 0.025);
      this.spine.add(buckle);
    }
    if (s.top === 'vest') {
      // a sweater vest over the shirt: the torso's own shape, a touch bigger, waist to chest
      const v = mesh(lathe(V(0, 0.18, 0), V(0, 1.78, 0), TORSO.slice(1, 8).map(([t, r]) => [(t * (TORSO_TO - TORSO_FROM) + TORSO_FROM - 0.18) / 1.6, r + 0.03] as [number, number]).filter(([t]) => t >= 0 && t <= 1), 22), m(s.accent, 0.95));
      v.scale.set(w * 1.05, 1, 0.66 * w);
      this.spine.add(v);
    }
    if (!outer && (s.top === 'mockneck' || s.top === 'rugby' || s.top === 'finalred' || s.top === 'atelierknit')) {
      // a mock neck rolls up the neck; a rugby shirt has a white collar and placket
      if (s.top === 'mockneck' || s.top === 'finalred' || s.top === 'atelierknit') this.spine.add(mesh(lathe(V(0, 1.82, 0.01), V(0, 2.12, 0.0), [[0, 0.24], [1, 0.2]], 18, 0.92), topMat));
      else {
        const rc = mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 20), m('#f7f6f0', 0.6));
        rc.rotation.x = Math.PI / 2 - 0.3;
        rc.scale.set(w, 1, 0.9);
        rc.position.set(0, 1.9, 0.03);
        this.spine.add(rc);
        this.spine.add(mesh(new THREE.BoxGeometry(0.12, 0.34, 0.03), m('#f7f6f0', 0.6)).translateY(1.68).translateZ(frontZ(1.68)));
      }
    }
    if (!outer && (s.top === 'maisonpolo' || s.top === 'polo' || s.top === 'vest' || s.top === 'uniform' || s.top === 'hawaiian' || s.top === 'tourpolo' || s.top === 'argyle' || s.top === 'stripepolo' || s.top === 'retro' || s.top === 'goldlame')) {
      const collar = mesh(new THREE.TorusGeometry(s.top === 'retro' ? 0.24 : 0.21, s.top === 'retro' ? 0.075 : 0.055, 8, 20), s.top === 'hawaiian' || s.top === 'goldlame' ? topMat : s.top === 'maisonpolo' ? m('#c9a24a', 0.3, { metalness: 0.6 }) : m(s.top === 'vest' || s.top === 'argyle' || s.top === 'stripepolo' ? '#f4f1e8' : s.top === 'tourpolo' ? '#141414' : s.top === 'retro' ? s.topColor : s.accent, 0.7));
      collar.rotation.x = Math.PI / 2 - 0.3;
      collar.scale.set(w, 1, 0.9);
      collar.position.set(0, 1.9, 0.03);
      this.spine.add(collar);
    }
    if (s.top === 'quarterzip' || s.top === 'cashmere' || s.top === 'tourzip') {
      this.spine.add(mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.3, 14), kit ? m(kit.secondary, 0.8) : topMat).translateY(1.8));
      this.spine.add(mesh(new THREE.BoxGeometry(0.04, 0.5, 0.02), s.top === 'tourzip' ? m(s.accent, 0.4) : m('#b8955a', 0.3, { metalness: 0.7 })).translateY(1.55).translateZ(0.4));
    }
    // the tour zip: a contrast band across the chest, in the accent colour
    if (s.top === 'tourzip' && !outer) {
      const band = mesh(lathe(V(0, 1.36, 0), V(0, 1.46, 0), [[0, torsoR(1.36) + 0.012], [1, torsoR(1.46) + 0.012]], 22), m(s.accent, 0.6));
      band.scale.set(w * 1.05, 1, 0.66 * w);
      this.spine.add(band);
    }
    // the hoodie: the hood lying at the back of the neck, a front pocket and the drawstrings
    if (s.top === 'hoodie' && !outer) {
      const hood = mesh(new THREE.TorusGeometry(0.26, 0.11, 8, 18, Math.PI * 1.3), topMat);
      hood.rotation.set(Math.PI / 2, 0, Math.PI * 0.85);
      hood.position.set(0, 1.95, -0.07);
      this.spine.add(hood);
      this.spine.add(mesh(new THREE.BoxGeometry(0.62 * w, 0.3, 0.04), topMat).translateY(0.62).translateZ(frontZ(0.62) + 0.01));
      for (const x of [-0.08, 0.08]) this.spine.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), m('#f4f2ec', 0.6)).translateX(x).translateY(1.7).translateZ(frontZ(1.7) + 0.02));
    }
    // the crewneck: a ribbed round collar and the club's letters across the chest
    if (s.top === 'crewneck' && !outer) {
      const rib = mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 20), m(shade(s.topColor, -0.1), 0.95));
      rib.rotation.x = Math.PI / 2 - 0.3;
      rib.scale.set(w, 1, 0.9);
      rib.position.set(0, 1.9, 0.03);
      this.spine.add(rib);
      const word = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), patchTex('CCC', s.topColor, s.accent));
      word.position.set(0, 1.42, frontZ(1.42) + 0.012);
      this.spine.add(word);
    }
    // the kit's letters, on the left of the chest
    if (kit && !outer) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.25), monoTex(kit.mono, kit.secondary));
      patch.position.set(0.2 * w, 1.5, frontZ(1.5) - 0.01);
      patch.rotation.y = 0.3;
      this.spine.add(patch);
    }
    // the tour polo: sponsor patches on the chest and both sleeves (made-up names)
    if (s.top === 'tourpolo' && !outer) {
      const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.15), patchTex('CLAUDE', '#163b2c', '#e6cf9f'));
      chest.position.set(0.2 * w, 1.5, frontZ(1.5) - 0.01);
      chest.rotation.y = 0.3;
      this.spine.add(chest);
      const left = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), patchTex('BIRDIE', '#e2543d', '#ffffff'));
      left.position.set(-0.2 * w, 1.52, frontZ(1.52) - 0.01);
      left.rotation.y = -0.3;
      this.spine.add(left);
      const belly = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.13), patchTex('CCC TOUR', '#141414', '#d4af37'));
      belly.position.set(0, 1.18, frontZ(1.18) + 0.01);
      this.spine.add(belly);
    }
    // the jackets and layers from the Pro Shop
    if (s.outer) {
      const om = OUTER[s.outer];
      const zip = m('#c9ccd1', 0.3, { metalness: 0.8 });
      if (s.outer === 'gilet' || s.outer === 'quiltvest') {
        // a gilet: the torso's shape a touch bigger, sleeveless, zipped
        const g = mesh(lathe(V(0, 0.06, 0), V(0, 1.86, 0), TORSO.slice(0, 8).map(([t, r]) => [t / TORSO[7][0], r + 0.045] as [number, number]), 22), om);
        g.scale.set(w * 1.05, 1, 0.66 * w);
        this.spine.add(g);
      }
      if (s.outer === 'puffer') torso.scale.multiplyScalar(1.07);
      if (s.outer === 'windbreaker' || s.outer === 'rainjacket' || s.outer === 'puffer' || s.outer === 'gilet' || s.outer === 'quiltvest') {
        // a stand-up collar and a zip down the front
        this.spine.add(mesh(lathe(V(0, 1.8, 0.02), V(0, 2.05, 0.01), [[0, 0.27], [1, 0.25]], 18, 0.92), om));
        this.spine.add(mesh(new THREE.BoxGeometry(0.035, 1.6, 0.02), zip).translateY(1.1).translateZ(frontZ(1.1) + 0.03));
      }
      if (s.outer === 'rainjacket') {
        // the hood, rolled at the back of the neck
        const hood = mesh(new THREE.TorusGeometry(0.24, 0.1, 8, 18, Math.PI * 1.3), om);
        hood.rotation.set(Math.PI / 2, 0, Math.PI * 0.85);
        hood.position.set(0, 1.98, -0.05);
        this.spine.add(hood);
      }
      if (s.outer === 'windbreaker' || s.outer === 'rainjacket') {
        // the elastic hem at the waist
        const hem = mesh(lathe(V(0, 0.02, 0), V(0, 0.16, 0), [[0, torsoR(0.05) + 0.03], [1, torsoR(0.12) + 0.03]], 20), m('#f4f1e8', 0.6));
        hem.scale.set(w * 1.05, 1, 0.66 * w);
        this.spine.add(hem);
      }
      if (s.outer === 'robe') {
        // the school robe: down to the ankle, wide, a hood lying at the back of the neck
        const tail = mesh(lathe(V(0, -2.55, 0), V(0, 0.25, 0), [[0, 0.78], [0.5, 0.62], [1, 0.5]], 22), om);
        tail.scale.set(w * 1.06, 1, 0.78 * w);
        this.hips.add(tail);
        const hood = mesh(new THREE.TorusGeometry(0.27, 0.12, 8, 18, Math.PI * 1.3), om);
        hood.rotation.set(Math.PI / 2, 0, Math.PI * 0.85);
        hood.position.set(0, 1.97, -0.08);
        this.spine.add(hood);
      }
      if (s.outer === 'wolfparka' || s.outer === 'snowparka') {
        // a parka for the north: puffed, a fur ruff round the neck and a fur-trimmed hood down the back, a short skirt
        torso.scale.multiplyScalar(1.08);
        const fur = m(s.outer === 'snowparka' ? '#d8cfc2' : '#9a9188', 1);
        const ruff = mesh(new THREE.TorusGeometry(0.31, 0.12, 8, 20), fur);
        ruff.rotation.x = Math.PI / 2 - 0.15;
        ruff.scale.set(w, 1, 0.95);
        ruff.position.set(0, 1.9, 0);
        this.spine.add(ruff);
        const hood = mesh(new THREE.TorusGeometry(0.28, 0.13, 8, 18, Math.PI * 1.3), om);
        hood.rotation.set(Math.PI / 2, 0, Math.PI * 0.85);
        hood.position.set(0, 1.98, -0.1);
        this.spine.add(hood);
        this.spine.add(mesh(new THREE.BoxGeometry(0.035, 1.5, 0.02), zip).translateY(1.15).translateZ(frontZ(1.15) + 0.04));
        const skirt = mesh(lathe(V(0, -0.75, 0), V(0, 0.25, 0), [[0, 0.56], [1, 0.5]], 22), om);
        skirt.scale.set(w * 1.06, 1, 0.76 * w);
        this.hips.add(skirt);
      }
      if (s.outer === 'furcloak' || s.outer === 'crimsoncloak') {
        // a cloak from the shoulders to the back of the knee; the north's with a thick black fur mantle, the capital's
        // crimson with a gold clasp at each shoulder
        const cloth = s.outer === 'furcloak' ? m('#1c1917', 0.95) : m('#8e1b1b', 0.65);
        const cape = mesh(new THREE.CylinderGeometry(0.5 * w, 0.78 * w, 2.9, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76), cloth);
        (cape.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
        cape.scale.set(1, 1, 0.75);
        cape.position.set(0, 0.55, -0.04);
        this.spine.add(cape);
        if (s.outer === 'furcloak') {
          const mantle = mesh(new THREE.TorusGeometry(0.36 * w, 0.16, 8, 22), m('#2a2622', 1));
          mantle.rotation.x = Math.PI / 2 - 0.1;
          mantle.scale.set(1.05, 1, 0.8);
          mantle.position.set(0, 1.86, -0.02);
          this.spine.add(mantle);
        } else
          for (const side of [-1, 1]) {
            const clasp = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14), GOLD());
            clasp.rotation.x = Math.PI / 2;
            clasp.position.set(0.3 * side * w, 1.8, frontZ(1.8) - 0.02);
            this.spine.add(clasp);
          }
      }
      if (s.outer === 'overcoat') {
        // the coat's skirt, down past the knee
        const tail = mesh(lathe(V(0, -1.55, 0), V(0, 0.25, 0), [[0, 0.62], [0.6, 0.55], [1, 0.5]], 22), om);
        tail.scale.set(w * 1.04, 1, 0.74 * w);
        this.hips.add(tail);
      }
    }
    if (s.top === 'retro' && !outer) {
      // the 70s band across the chest, in the shirt colour
      const band = mesh(lathe(V(0, 1.22, 0), V(0, 1.45, 0), [[0, torsoR(1.22) + 0.012], [1, torsoR(1.45) + 0.012]], 22), m(s.topColor, 0.7));
      band.scale.set(w * 1.05, 1, 0.66 * w);
      this.spine.add(band);
    }
    if (s.top === 'cardigan' || s.top === 'blazer' || s.top === 'goldblazer' || s.top === 'tweed' || s.outer === 'velvet' || s.outer === 'overcoat' || s.outer === 'hofblazer' || s.outer === 'founders' || s.outer === 'robe') {
      // shirt and tie showing at the open front, and lapels
      this.spine.add(mesh(new THREE.BoxGeometry(0.34, 0.75, 0.05), m('#f6f3ea', 0.6)).translateY(1.45).translateZ(frontZ(1.45)));
      if (s.top !== 'cardigan' && s.outer !== 'founders' && !s.bowtie) this.spine.add(mesh(new THREE.BoxGeometry(0.1, 0.6, 0.03), m(s.top === 'goldblazer' ? '#b8955a' : '#7a1f2b', 0.5)).translateY(1.4).translateZ(frontZ(1.4) + 0.02));
      const trim = (s.top === 'goldblazer' && !outer) || s.outer === 'hofblazer' ? m('#c9a24a', 0.3, { metalness: 0.6 }) : s.outer === 'robe' ? m(HOUSE[s.scarf ?? 'scarlet'][0], 0.6) : s.outer === 'velvet' ? m('#141414', 0.2) : topMat;
      for (const side of [-1, 1]) {
        const lap = mesh(new THREE.BoxGeometry(0.14, 0.7, 0.04), trim);
        lap.position.set(0.17 * side, 1.45, frontZ(1.45) + 0.02);
        lap.rotation.z = 0.25 * side;
        this.spine.add(lap);
      }
      if (s.top === 'blazer' || s.top === 'goldblazer' || s.outer === 'hofblazer' || s.outer === 'founders') {
        const badge = mesh(new THREE.CircleGeometry(s.outer === 'hofblazer' || s.outer === 'founders' ? 0.11 : 0.08, 12), m('#d4af37', 0.25, { metalness: 0.8 }));
        badge.position.set(-0.3, 1.35, frontZ(1.35) + 0.03);
        this.spine.add(badge);
      }
      if (s.outer === 'hofblazer' || s.outer === 'founders') {
        // gold buttons down the front
        for (const y of [1.0, 0.8, 0.6]) this.spine.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), m('#d4af37', 0.25, { metalness: 0.9 })).translateY(y).translateZ(frontZ(y) + 0.03));
      }
    }
    // the Northern Reach's tops (Dec 2): the northman's leather jerkin, laced at the front over a belt; the capital's
    // crimson doublet, quilted, with a gold collar and gold buttons
    if (s.top === 'jerkin' && !outer) {
      const lace = m('#2a1a10', 0.8);
      for (let k = 0; k < 4; k++) this.spine.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), lace).translateY(1.25 + k * 0.14).translateZ(frontZ(1.25 + k * 0.14) + 0.01));
      const belt = mesh(lathe(V(0, 0.08, 0), V(0, 0.2, 0), [[0, torsoR(0.1) + 0.02], [1, torsoR(0.18) + 0.02]], 20), m('#2a1a10', 0.5));
      belt.scale.set(w * 1.05, 1, 0.66 * w);
      this.spine.add(belt);
      this.spine.add(mesh(new THREE.BoxGeometry(0.14, 0.1, 0.03), m('#9a8a6a', 0.35, { metalness: 0.7 })).translateY(0.14).translateZ(frontZ(0.14) + 0.03));
    }
    if (s.top === 'doublet' && !outer) {
      const collar = mesh(lathe(V(0, 1.82, 0.02), V(0, 2.0, 0.01), [[0, 0.27], [1, 0.25]], 18, 0.92), GOLD());
      this.spine.add(collar);
      for (const y of [1.6, 1.4, 1.2, 1.0, 0.8]) this.spine.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), GOLD()).translateY(y).translateZ(frontZ(y) + 0.02));
    }
    // the Ice King (Dec 2): spiked ice pauldrons, an ice cloak behind, a frost glow round the chest
    if (s.iceking) {
      const ice = ICE();
      for (const side of [-1, 1]) {
        const pad = mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), ice);
        pad.scale.set(1.2, 0.8, 1);
        pad.position.set(0.42 * side * w, 1.86, 0);
        this.spine.add(pad);
        for (let k = 0; k < 3; k++) {
          const spike = mesh(new THREE.ConeGeometry(0.05, 0.32 - k * 0.06, 6), ice);
          spike.position.set((0.36 + k * 0.08) * side * w, 2.02, -0.05 + k * 0.05);
          spike.rotation.z = -0.5 * side;
          this.spine.add(spike);
        }
      }
      const frost = m('#dff3fb', 0.3, { transparent: true, opacity: 0.75, emissive: '#6fc4ee', emissiveIntensity: 0.2, side: THREE.DoubleSide });
      const cloak = mesh(new THREE.CylinderGeometry(0.5 * w, 0.85 * w, 3.1, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76), frost);
      cloak.scale.set(1, 1, 0.75);
      cloak.position.set(0, 0.45, -0.05);
      this.spine.add(cloak);
      // a cold light on the chest
      this.spine.add(mesh(new THREE.OctahedronGeometry(0.1, 0), m('#e9fbff', 0.05, { emissive: '#7fd6ff', emissiveIntensity: 1.2 })).translateY(1.45).translateZ(frontZ(1.45) + 0.05));
    }
    // the house scarf: wound round the neck, both ends hanging down the front, in its two colours
    if (s.scarf) {
      const [c1, c2] = HOUSE[s.scarf];
      const knit = patternTex('stripes', c1, c2);
      const wrap = mesh(new THREE.TorusGeometry(0.27, 0.09, 8, 20), knit);
      wrap.rotation.x = Math.PI / 2 - 0.2;
      wrap.scale.set(w, 1, 0.92);
      wrap.position.set(0, 1.88, 0.02);
      this.spine.add(wrap);
      for (const [x, len, tilt] of [[-0.1, 0.9, 0.05], [0.12, 0.7, -0.08]] as [number, number, number][]) {
        const end = mesh(new THREE.BoxGeometry(0.17, len, 0.05), knit);
        end.position.set(x, 1.82 - len / 2, frontZ(1.82 - len / 2) + 0.06);
        end.rotation.z = tilt;
        this.spine.add(end);
      }
    }
    // a gold chain round the neck, with a little club-head pendant
    if (s.chain) {
      const ice = s.chainStyle === 'diamond';
      const c = mesh(new THREE.TorusGeometry(0.25, ice ? 0.042 : 0.03, 8, 28), ice ? DIAMOND() : GOLD());
      c.rotation.x = Math.PI / 2 - 0.75;
      c.scale.set(w, 1, 1);
      c.position.set(0, 1.76, 0.12);
      this.spine.add(c);
      this.spine.add(mesh(ice ? new THREE.OctahedronGeometry(0.07, 0) : new THREE.BoxGeometry(0.12, 0.06, 0.05), ice ? DIAMOND() : GOLD()).translateY(1.6).translateZ(frontZ(1.6) + 0.02));
    }
    if (s.bowtie) this.spine.add(mesh(new THREE.BoxGeometry(0.26, 0.09, 0.05), m('#163b2c', 0.5)).translateY(1.84).translateZ(frontZ(1.84) + 0.03));

    // head: a sculpted skull and face on a neck
    this.spine.add(this.head);
    this.head.position.y = 1.95;
    this.head.add(mesh(lathe(V(0, -0.25, -0.02), V(0, 0.3, -0.03), [[0, 0.21], [0.4, 0.175], [1, 0.17]], 14, 0.92), skin));
    this.head.add(mesh(headGeo(), skin));
    const eyeY = HEAD_Y + 0.07 * HEAD_R;
    const eyeX = 0.3 * HEAD_R;
    const brow = s.hair === 'bald' ? '#9a8a78' : s.hairColor === '#e8e6e0' || s.hairColor === '#9c9c98' ? '#8f8f8a' : s.hairColor;
    for (const side of [-1, 1]) {
      const ex = eyeX * side;
      const ez = faceZ(ex, eyeY);
      const eye = new THREE.Group();
      eye.position.set(ex, eyeY, ez - 0.024);
      eye.add(mesh(shared('eyeball', () => new THREE.SphereGeometry(0.052, 12, 8)), m('#f7f3ec', 0.35)));
      const iris = mesh(new THREE.CircleGeometry(0.03, 18), m(eyeOf(s), 0.3));
      iris.position.z = 0.0515;
      eye.add(iris);
      const pupil = mesh(new THREE.CircleGeometry(0.014, 14), m('#0c0a09', 0.2));
      pupil.position.z = 0.052;
      eye.add(pupil);
      const glint = mesh(new THREE.CircleGeometry(0.0055, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      glint.position.set(0.009, 0.01, 0.0525);
      eye.add(glint);
      // the lids: the upper one over the top of the eye, a softer lower one
      const lid = mesh(shared('lid', () => new THREE.SphereGeometry(0.057, 12, 5, 0, Math.PI * 2, 0, 0.95)), skin);
      lid.rotation.x = 0.12;
      eye.add(lid);
      const low = mesh(shared('lowlid', () => new THREE.SphereGeometry(0.055, 12, 4, 0, Math.PI * 2, 2.55, 0.6)), skin);
      low.rotation.x = -0.25;
      eye.add(low);
      this.head.add(eye);
      // the brow, a soft arch
      const by = eyeY + 0.07;
      const bz = faceZ(ex, by) + 0.008;
      const arch = new THREE.CatmullRomCurve3([V(ex - 0.065 * side, by - 0.008, bz - 0.012), V(ex - 0.005 * side, by + 0.012, bz + 0.004), V(ex + 0.06 * side, by - 0.004, bz - 0.022)]);
      this.head.add(mesh(new THREE.TubeGeometry(arch, 8, 0.0135, 6, false), m(brow, 0.9)));
      // the ears: a shell with a darker hollow
      const ear = mesh(new THREE.SphereGeometry(1, 14, 10), skin);
      ear.scale.set(0.032, 0.088, 0.062);
      ear.position.set(0.348 * side, HEAD_Y + 0.01, -0.03);
      ear.rotation.y = -0.35 * side;
      this.head.add(ear);
      const hollow = mesh(new THREE.SphereGeometry(1, 10, 8), m(shade(s.skin, -0.18), 0.7));
      hollow.scale.set(0.012, 0.05, 0.034);
      hollow.position.set(0.37 * side, HEAD_Y, -0.025);
      hollow.rotation.y = -0.35 * side;
      this.head.add(hollow);
    }
    // the nose: a bridge, a rounded tip and the wings either side
    const ny = HEAD_Y - 0.11 * HEAD_R;
    const nz = faceZ(0, ny);
    this.head.add(mesh(lathe(V(0, eyeY + 0.01, faceZ(0, eyeY) - 0.01), V(0, ny + 0.015, nz + 0.045), [[0, 0.026], [0.6, 0.03], [1, 0.034]], 10, 0.8), skin));
    this.head.add(mesh(joint(V(0, ny + 0.005, nz + 0.042), 0.033), skin));
    for (const side of [-1, 1]) this.head.add(mesh(joint(V(0.03 * side, ny - 0.006, nz + 0.018), 0.022), skin));
    // the mouth: upper and lower lips, a slight smile at the corners
    const my = HEAD_Y - 0.46 * HEAD_R;
    const mz = faceZ(0, my) + (s.face === 'beard' ? 0.03 : 0.002);
    const lip = (y: number, r: number, curve: number) =>
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.055, y + curve, mz - 0.018), V(0, y, mz + 0.004), V(0.055, y + curve, mz - 0.018)]), 10, r, 8, false), lipM);
    this.head.add(lip(my + 0.012, 0.014, 0.006));
    this.head.add(lip(my - 0.012, 0.017, 0.01));
    this.head.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.058, my + 0.008, mz - 0.016), V(0, my, mz + 0.006), V(0.058, my + 0.008, mz - 0.016)]), 10, 0.005, 5, false), m(shade(lipOf(s.skin), -0.35), 0.6)));
    this.addHair(s);
    this.addFaceHair(s);
    this.addHat(s);
    if (s.aviators) {
      const lens = m('#1d2a33', 0.05, { metalness: 0.6 });
      for (const side of [-1, 1]) {
        const l = mesh(new THREE.SphereGeometry(0.1, 12, 8), lens);
        l.scale.set(1.1, 0.85, 0.35);
        l.position.set(0.14 * side, 0.54, 0.42);
        this.head.add(l);
      }
      this.head.add(mesh(new THREE.BoxGeometry(0.42, 0.02, 0.02), GOLD()).translateY(0.6).translateZ(0.44));
    }
    // glasses from the Pro Shop, across the eyes
    if (s.eyewear) {
      const ey = HEAD_Y + 0.07 * HEAD_R;
      const ez = faceZ(0, ey) + 0.035;
      if (s.eyewear === 'halfrim') {
        // tour half-rims: a white brow bar over a pair of rose lenses
        const lens = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 24, 1, true, -Math.PI * 0.25, Math.PI * 0.5), m('#d86a7a', 0.05, { metalness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
        lens.position.set(0, ey - 0.01, ez - 0.4);
        this.head.add(lens);
        const brow = mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.035, 24, 1, true, -Math.PI * 0.26, Math.PI * 0.52), m('#f7f7f4', 0.4, { side: THREE.DoubleSide }));
        brow.position.set(0, ey + 0.055, ez - 0.4);
        this.head.add(brow);
      } else if (s.eyewear === 'sport' || s.eyewear === 'shield') {
        // one curved lens wrapping round the face
        const lens = mesh(new THREE.CylinderGeometry(0.4, 0.4, s.eyewear === 'shield' ? 0.17 : 0.11, 24, 1, true, -Math.PI * 0.27, Math.PI * 0.54), m(s.eyewear === 'shield' ? '#b8741f' : '#e2602a', 0.05, { metalness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
        lens.position.set(0, ey + (s.eyewear === 'shield' ? 0.02 : 0), ez - 0.4);
        this.head.add(lens);
        const bar = mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.025, 24, 1, true, -Math.PI * 0.27, Math.PI * 0.54), s.eyewear === 'shield' ? GOLD() : m('#141414', 0.4, { side: THREE.DoubleSide }));
        bar.position.set(0, ey + (s.eyewear === 'shield' ? 0.105 : 0.06), ez - 0.4);
        this.head.add(bar);
      } else {
        // round frames: tortoiseshell, or gold set with diamonds
        const frame = s.eyewear === 'diamond' || s.eyewear === 'wire' ? GOLD() : m('#6b4a2a', 0.35);
        for (const side of [-1, 1]) {
          const ring = mesh(new THREE.TorusGeometry(s.eyewear === 'wire' ? 0.066 : 0.058, s.eyewear === 'wire' ? 0.006 : 0.011, 6, 20), frame);
          ring.position.set(0.126 * side, ey, faceZ(0.126 * side, ey) + 0.03);
          this.head.add(ring);
          const glass = mesh(new THREE.CircleGeometry(0.056, 18), new THREE.MeshStandardMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.25, roughness: 0.05 }));
          glass.position.copy(ring.position);
          this.head.add(glass);
          if (s.eyewear === 'diamond')
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const d = mesh(shared('gem', () => new THREE.IcosahedronGeometry(0.012, 0)), DIAMOND());
              d.position.copy(ring.position).add(V(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.008));
              this.head.add(d);
            }
        }
        this.head.add(mesh(new THREE.BoxGeometry(0.07, 0.012, 0.012), frame).translateY(ey).translateZ(faceZ(0, ey) + 0.035));
      }
    }
    if (s.earring) {
      const stud = mesh(new THREE.IcosahedronGeometry(0.036, 0), DIAMOND());
      stud.position.set(0.392, HEAD_Y - 0.075, -0.02);
      this.head.add(stud);
    }
    if (s.monocle) {
      const mono = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), m('#b8955a', 0.3, { metalness: 0.8 }));
      mono.position.set(-0.14, 0.55, 0.42);
      this.head.add(mono);
    }

    // arms and club live in the swing rig, pivoting at the chest
    this.spine.add(this.swing);
    this.swing.position.set(0, 1.45, 0.05);
    this.swing.add(this.plane);
    // the hands on the grip: the lead hand (the target side, +x) above the trail hand
    const grip = V(0, -2.05, 0.3);
    for (const side of [-1, 1]) {
      const lead = side > 0;
      const hand = grip.clone().add(V(0, lead ? -0.02 : -0.26, 0));
      const shoulder = V(0.6 * side * w, 0.12, 0);
      const wrist = hand.clone().add(V(0.05 * side, 0.08, -0.03));
      const elbow = shoulder.clone().lerp(wrist, 0.5).add(V(0.1 * side, 0, 0.07));
      // each arm on its own: the upper arm pivots at the shoulder and carries the forearm, which pivots at the elbow
      // (still for the swing, so it plays as one rig; free for the reactions after a hole)
      const upper = new THREE.Group();
      upper.position.copy(shoulder);
      this.plane.add(upper);
      const lower = new THREE.Group();
      lower.position.copy(elbow).sub(shoulder);
      upper.add(lower);
      this.arms.push({ upper, lower, side });
      const toU = (o: THREE.Object3D) => (o.position.sub(shoulder), upper.add(o));
      const toL = (o: THREE.Object3D) => (o.position.sub(elbow), lower.add(o));
      toU(mesh(joint(shoulder, 0.19 * w, 0.85), topMat));
      // the arm under the sleeve: an upper arm with some shape to it, a forearm narrowing to the wrist
      toU(mesh(lathe(shoulder, elbow, [[0, 0.16 * tw], [0.35, 0.165 * tw], [0.8, 0.13 * tw], [1, 0.12 * tw]], 14, 0.9), skin));
      toL(mesh(joint(elbow, 0.126 * tw), skin));
      toL(mesh(lathe(elbow, wrist, [[0, 0.118 * tw], [0.3, 0.125 * tw], [0.8, 0.088], [1, 0.072]], 14, 0.82), skin));
      if (shortSleeve) {
        const hem = shoulder.clone().lerp(elbow, 0.58);
        toU(mesh(lathe(shoulder, hem, [[0, 0.205 * tw], [0.85, 0.185 * tw], [1, 0.18 * tw]], 16, 0.92), topMat));
      } else {
        const cuff = elbow.clone().lerp(wrist, 0.86);
        toU(mesh(lathe(shoulder, elbow, [[0, 0.205 * tw], [1, 0.165 * tw]], 16, 0.92), topMat));
        toL(mesh(joint(elbow, 0.175 * tw, 0.92), topMat));
        toL(mesh(lathe(elbow, cuff, [[0, 0.165 * tw], [0.85, 0.125], [1, 0.13]], 16, 0.88), topMat));
      }
      // the hand itself, fingers wrapped round the grip (the glove on the lead hand)
      const gloveM = s.gloveStyle === 'gold' ? GOLD() : s.gloveStyle === 'black' ? m('#1a1a1a', 0.5) : s.gloveStyle === 'tour' ? m('#ffffff', 0.45) : m('#f6f4ee', 0.65);
      const gloved = (s.glove && lead) || s.gloveStyle === 'pair';
      const h = mesh(gripHand(side), gloved ? gloveM : skin);
      h.position.copy(hand);
      toL(h);
      // the tour glove's navy wrist tab
      if (gloved && s.gloveStyle === 'tour') {
        const tab = mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 14), m('#1f2d4a', 0.5));
        tab.position.copy(wrist.clone().lerp(hand, 0.25));
        tab.quaternion.setFromUnitVectors(V(0, 0, 1), elbow.clone().sub(wrist).normalize());
        toL(tab);
      }
      // the gold watch, on the lead wrist, its face turned out where it catches the light
      if (s.watch && lead) {
        const at = wrist.clone().lerp(elbow, 0.12);
        const axis = elbow.clone().sub(wrist).normalize();
        const ws = s.watchStyle ?? 'gold';
        const metal = ws === 'sport' ? m('#1c1c1c', 0.6) : ws === 'diamond' ? m('#e8ecf0', 0.15, { metalness: 0.95 }) : ws === 'signet' ? m('#d49a7a', 0.15, { metalness: 0.95 }) : GOLD();
        const band = mesh(new THREE.TorusGeometry(0.086, 0.022, 8, 18), metal);
        band.position.copy(at);
        band.quaternion.setFromUnitVectors(V(0, 0, 1), axis);
        toL(band);
        const outward = V(1, 0.15, 0.5).normalize();
        const face = new THREE.Group();
        face.position.copy(at).addScaledVector(outward, 0.09);
        face.quaternion.setFromUnitVectors(V(0, 1, 0), outward);
        face.add(mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 20), metal));
        const dial = mesh(new THREE.CircleGeometry(0.044, 20), ws === 'sport' ? m('#14201a', 0.3) : ws === 'diamond' ? m('#1f2d4a', 0.2) : m('#f4efe2', 0.3));
        dial.rotation.x = -Math.PI / 2;
        dial.position.y = 0.0155;
        face.add(dial);
        const hands = mesh(new THREE.BoxGeometry(0.006, 0.002, 0.034), m('#1a1a1a', 0.4));
        hands.position.set(0, 0.017, -0.012);
        face.add(hands);
        if (ws === 'sport') {
          const ring = mesh(new THREE.TorusGeometry(0.046, 0.006, 6, 20), m('#2fa36b', 0.4));
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.017;
          face.add(ring);
        }
        if (ws === 'diamond')
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            const d = mesh(shared('gem', () => new THREE.IcosahedronGeometry(0.012, 0)), DIAMOND());
            d.position.set(Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05);
            face.add(d);
          }
        toL(face);
      }
      // a silver bracelet on the trail wrist
      if (s.bracelet && !lead) {
        const b = mesh(new THREE.TorusGeometry(0.082, 0.016, 6, 18), m('#dfe3e8', 0.15, { metalness: 0.95 }));
        b.position.copy(wrist.clone().lerp(elbow, 0.1));
        b.quaternion.setFromUnitVectors(V(0, 0, 1), elbow.clone().sub(wrist).normalize());
        toL(b);
      }
    }

    // the broomstick, out of sight until the golfer sits on it (see update)
    if (s.broom) {
      const b = buildBroom(s.broom);
      b.name = 'broom';
      b.visible = false;
      this.broom = b;
      this.group.add(b);
    }
    // bag at the side
    // the bag at the side, or for a Club Legend, their caddie standing by with it
    if (s.caddie) {
      const c = caddie(s);
      c.position.set(2.9, 0, -1.1);
      c.rotation.y = -0.3;
      c.name = 'bag';
      this.group.add(c);
    } else {
      const bag = buildBag(s.bag, !!s.crestBag, s.bagStyle, kitByKey(s.kit), s.headcover);
      bag.position.set(0.6, 0, -2.4);
      bag.name = 'bag';
      this.group.add(bag);
    }

    this.group.scale.setScalar(s.height);
    // a few draw calls per golfer, not a hundred: there can be dozens in the stands
    mergeStatic(this.group);
    this.group.traverse((o) => (o.castShadow = true));
    this.setPose('idle');
  }

  private addHair(s: GolferSpec) {
    if (s.hair === 'bald') return;
    // under a hat, hair only shows below the hat's line (head units): nothing pokes through the crown
    const HAT_LINE: Partial<Record<Hat, number>> = { cap: 0.1, tourcap: 0.1, beanie: 0.28, santa: 0.28, flatcap: 0.2, bucket: 0.36, printbucket: 0.36, cowboy: 0.38, straw: 0.52, fedora: 0.52, tophat: 0.5, panama: 0.52, homburg: 0.52, wizard: 0.36 };
    const hatLine = HAT_LINE[s.hat];
    const under = (p: THREE.Vector3) => (hatLine === undefined ? 1 : 1 - smoothT(hatLine - 0.06, hatLine, p.y + 0.12 * Math.max(0, -p.z)));
    const hm = hairMat(s.hairColor);
    // the hairline: high at the forehead, above the ears at the sides, low at the nape (longer hair, lower still)
    const nape = s.hair === 'long' ? -0.75 : -0.42;
    const line = (p: THREE.Vector3) => {
      const front = 0.5 - 0.12 * Math.abs(p.x);
      let hl = nape + (front - nape) * smoothT(-0.45, 0.55, p.z);
      // clear of the ears, with a short sideburn in front of them
      const ear = Math.abs(p.x) > 0.55 && p.z > -0.35 && p.z < 0.3;
      if (ear) hl = Math.max(hl, p.z > 0.12 ? -0.1 : 0.14);
      return smoothT(hl - 0.04, hl + 0.04, p.y);
    };
    const full = s.hair === 'curly' ? 1.05 : s.hair === 'short' ? 1.055 : 1.07;
    this.head.add(mesh(headLayer(`hair|${s.hair}|${hatLine ?? 'none'}`, full, (p) => line(p) * under(p)), hm));
    if (s.hair === 'side' && hatLine === undefined) {
      // a side parting: the hair swept up and over from one side
      this.head.add(mesh(headLayer('sweep', 1.12, (p) => line(p) * smoothT(0.3, 0.55, p.y) * smoothT(-0.3, 0.3, p.z) * smoothT(-0.5, 0.2, p.x)), hm));
    } else if (s.hair === 'curly') {
      const curl = shared('curl', () => new THREE.SphereGeometry(0.09, 7, 5));
      for (let i = 0; i < 56; i++) {
        // spread over the top of the head on a golden-angle spiral
        const t = i / 56;
        const yy = 1 - t * 1.25;
        const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
        const a = i * 2.39996;
        const dir = V(Math.cos(a) * rr, yy, Math.sin(a) * rr);
        const p = new THREE.Vector3();
        const sp = shapeOf(dir);
        if (line(sp) < 0.5 || under(sp) < 0.5) continue;
        p.copy(sp).multiplyScalar(HEAD_R * 1.05).add(V(0, HEAD_Y, 0));
        const c = mesh(curl, hm);
        c.position.copy(p);
        c.scale.setScalar(0.85 + ((i * 7) % 5) * 0.08);
        this.head.add(c);
      }
    } else if (s.hair === 'long') {
      // falling behind the shoulders
      const back = mesh(lathe(V(0, HEAD_Y + 0.05, -0.12), V(0, -0.55, -0.3), [[0, 0.33], [0.4, 0.34], [0.85, 0.3], [1, 0.2]], 18, 0.55), hm);
      this.head.add(back);
    } else if (s.hair === 'bun' && hatLine === undefined) {
      this.head.add(mesh(new THREE.SphereGeometry(0.15, 14, 10), hm).translateY(HEAD_Y + 0.36).translateZ(-0.3));
    }
  }

  private addFaceHair(s: GolferSpec) {
    if (s.face === 'none') return;
    const hm = hairMat(s.hairColor);
    // the beard line: along the jaw, up in front of the ears, clear of the mouth and cheeks
    const beard = (p: THREE.Vector3) => smoothT(-0.05, -0.25, p.y + 0.2 * Math.max(0, p.z - 0.3)) * smoothT(-0.45, -0.15, p.z) * (Math.abs(p.x) > 0.5 && p.y > -0.1 ? smoothT(0.25, -0.05, p.y) : 1);
    if (s.face === 'beard') {
      this.head.add(mesh(headLayer('beard', 1.08, (p) => Math.max(beard(p), smoothT(-0.5, -0.65, p.y) * smoothT(-0.2, 0.1, p.z))), hm));
    } else if (s.face === 'stubble') {
      this.head.add(mesh(headLayer('stubble', 1.012, beard), new THREE.MeshStandardMaterial({ color: s.hairColor, transparent: true, opacity: 0.32, roughness: 1 })));
    }
    if (s.face === 'moustache' || s.face === 'beard') {
      const my = HEAD_Y - 0.36 * HEAD_R;
      const z = faceZ(0, my) + (s.face === 'beard' ? 0.035 : 0.012);
      for (const side of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([V(0, my + 0.008, z + 0.004), V(0.04 * side, my, z - 0.004), V(0.075 * side, my - 0.02, z - 0.03)]);
        this.head.add(mesh(new THREE.TubeGeometry(curve, 8, s.face === 'beard' ? 0.022 : 0.026, 8, false), hm));
      }
    }
  }

  private addHat(s: GolferSpec) {
    // the Ice King's crown, in place of any hat but the Santa hat (you can only have that on by choosing it, and it's
    // Christmas): a ring of icicles, the tallest at the front
    if (s.iceking && s.hat !== 'santa') {
      const ice = m('#e4f6fd', 0.08, { metalness: 0.3, emissive: '#7fd0f5', emissiveIntensity: 0.45, flatShading: true });
      const band = mesh(new THREE.TorusGeometry(0.43, 0.04, 6, 24), ice);
      band.rotation.x = Math.PI / 2 - 0.08;
      band.position.y = HEAD_Y + 0.22;
      this.head.add(band);
      for (let k = 0; k < 11; k++) {
        const a = (k / 11) * Math.PI * 2;
        const front = (Math.cos(a - Math.PI / 2) + 1) / 2; // 1 at the front of the head
        const h = 0.18 + 0.32 * front;
        const spike = mesh(new THREE.ConeGeometry(0.045, h, 5), ice);
        spike.position.set(Math.sin(a) * 0.43, HEAD_Y + 0.24 + h / 2, Math.cos(a) * 0.43);
        spike.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25);
        this.head.add(spike);
      }
      return;
    }
    if (s.hat === 'none') return;
    const hm = m(s.hatColor, 0.8);
    if (s.hat === 'cap' || s.hat === 'visor' || s.hat === 'tourcap' || s.hat === 'goldvisor' || s.hat === 'rope' || s.hat === 'flatbrim') {
      const cap = s.hat === 'cap' || s.hat === 'tourcap' || s.hat === 'rope' || s.hat === 'flatbrim';
      if (cap) this.head.add(mesh(headLayer('cap', 1.13, (p) => smoothT(0.08, 0.16, p.y + 0.22 * Math.max(0, -p.z) - 0.1 * Math.max(0, p.z - 0.5))), hm));
      else {
        // the visor's band, round the head at the brow
        const band = mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 24), s.hat === 'goldvisor' ? GOLD() : hm);
        band.rotation.x = Math.PI / 2 - 0.12;
        band.scale.set(0.93, 1, 1);
        band.position.set(0, HEAD_Y + 0.2, 0.0);
        this.head.add(band);
      }
      // the tour cap's gold button, and a little crest on the front
      if (s.hat === 'tourcap') {
        this.head.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), GOLD()).translateY(1.01));
        this.head.add(mesh(new THREE.CircleGeometry(0.09, 12), GOLD()).translateY(0.78).translateZ(0.44));
      }
      // the brim: curved down at the sides, the way a broken-in cap is
      const bg = new THREE.CylinderGeometry(0.3, 0.3, 0.035, 20, 1, false, -Math.PI / 2, Math.PI);
      const bp = bg.attributes.position as THREE.BufferAttribute;
      // a flat-brim stays dead flat
      if (s.hat !== 'flatbrim') for (let i = 0; i < bp.count; i++) bp.setY(i, bp.getY(i) - 0.55 * bp.getX(i) ** 2 + 0.25 * bp.getZ(i) * 0.3);
      bg.computeVertexNormals();
      const brim = mesh(bg, s.hat === 'goldvisor' ? GOLD() : hm);
      brim.position.set(0, HEAD_Y + 0.17, faceZ(0, HEAD_Y + 0.17) - 0.07);
      brim.scale.set(s.hat === 'flatbrim' ? 1.2 : 1.15, 1, s.hat === 'flatbrim' ? 1.3 : 1.2);
      this.head.add(brim);
      // the rope cap's cream rope across the front, where the brim meets the crown
      if (s.hat === 'rope') {
        const rope = mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 20, Math.PI * 0.75), m('#efe6cf', 0.8));
        rope.rotation.set(Math.PI / 2 - 0.15, 0, Math.PI * 0.125);
        rope.position.set(0, HEAD_Y + 0.21, faceZ(0, HEAD_Y + 0.21) - 0.3);
        this.head.add(rope);
      }
      // the flat-brim's tall structured front panel
      if (s.hat === 'flatbrim') this.head.add(mesh(new THREE.CircleGeometry(0.1, 14), m(shade(s.hatColor, 0.25), 0.6)).translateY(0.8).translateZ(0.46));
    } else if (s.hat === 'flatcap') {
      const c = mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, 1.2), s.hatColor === '#f4f1e8' ? patternTex('tweed', '#8a7a5a', '#00000044') : hm);
      c.position.set(0, 0.58, 0.06);
      c.scale.set(1, 0.65, 1.15);
      this.head.add(c);
    } else if (s.hat === 'cowboy') {
      // a tall pinched crown and a wide brim curling up at the sides
      const crown = mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.55, 16), hm);
      crown.position.y = 0.95;
      crown.scale.z = 1.04;
      this.head.add(crown);
      this.head.add(mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 18), m('#3a2a1c', 0.5)).translateY(0.74).rotateX(Math.PI / 2));
      // the brim: flat by the crown, curling up at the edges
      const profile = [new THREE.Vector2(0.4, 0), new THREE.Vector2(0.62, 0.0), new THREE.Vector2(0.78, 0.05), new THREE.Vector2(0.9, 0.17), new THREE.Vector2(0.9, 0.2), new THREE.Vector2(0.78, 0.09), new THREE.Vector2(0.62, 0.04), new THREE.Vector2(0.4, 0.04)];
      const brim = mesh(new THREE.LatheGeometry(profile, 28), hm);
      brim.position.y = 0.7;
      brim.scale.set(1, 1, 0.82);
      this.head.add(brim);
    } else if (s.hat === 'beanie') {
      // a knitted beanie with a turned-up cuff and a bobble on top
      const knit = patternTex('hoops', s.hatColor, shade(s.hatColor, -0.12));
      this.head.add(mesh(headLayer('beanie', 1.14, (p) => smoothT(0.3, 0.38, p.y + 0.25 * Math.max(0, -p.z))), knit));
      const cuff = mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 24), knit);
      cuff.rotation.x = Math.PI / 2 - 0.1;
      cuff.scale.set(0.95, 1, 1.05);
      cuff.position.y = HEAD_Y + 0.17;
      this.head.add(cuff);
      this.head.add(mesh(new THREE.SphereGeometry(0.12, 10, 8), m('#f4f1e8', 0.95)).translateY(HEAD_Y + 0.52));
    } else if (s.hat === 'santa') {
      // red felt, a thick white fur band, and a tip that flops over to one side with a bobble on the end
      const felt = m('#c3202b', 0.95);
      const fur = m('#fbf8f1', 1);
      this.head.add(mesh(headLayer('beanie', 1.14, (p) => smoothT(0.3, 0.38, p.y + 0.25 * Math.max(0, -p.z))), felt));
      const band = mesh(new THREE.TorusGeometry(0.41, 0.095, 10, 28), fur);
      band.rotation.x = Math.PI / 2 - 0.1;
      band.scale.set(0.96, 1.05, 1.05);
      band.position.y = HEAD_Y + 0.18;
      this.head.add(band);
      // one tube, narrowing along a curve that rises, tips over and hangs down behind the ear
      const curve = new THREE.CatmullRomCurve3([[0, 0.2, 0], [0, 0.42, 0], [0.04, 0.62, -0.06], [0.14, 0.72, -0.24], [0.26, 0.6, -0.44], [0.33, 0.36, -0.54]].map(([x, y, z]) => new THREE.Vector3(x, HEAD_Y + y, z)));
      const [rings, sides] = [28, 18];
      const cone = new THREE.TubeGeometry(curve, rings, 1, sides);
      const cp = cone.attributes.position as THREE.BufferAttribute;
      const v = new THREE.Vector3();
      for (let k = 0; k <= rings; k++) {
        const c = curve.getPointAt(k / rings);
        const r = 0.07 + 0.35 * (1 - k / rings) ** 1.15;
        for (let q = 0; q <= sides; q++) {
          const n = k * (sides + 1) + q;
          v.fromBufferAttribute(cp, n).sub(c).multiplyScalar(r).add(c);
          cp.setXYZ(n, v.x, v.y, v.z);
        }
      }
      cone.computeVertexNormals();
      this.head.add(mesh(cone, felt));
      this.head.add(mesh(new THREE.SphereGeometry(0.13, 14, 10), fur).translateX(0.34).translateY(HEAD_Y + 0.3).translateZ(-0.56));
    } else if (s.hat === 'circlet') {
      // the capital's gold circlet: a thin band with five small points
      const band = mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 28), GOLD());
      band.rotation.x = Math.PI / 2 - 0.08;
      band.position.y = HEAD_Y + 0.2;
      this.head.add(band);
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.42;
        const pt = mesh(new THREE.ConeGeometry(0.04, 0.16, 6), GOLD());
        pt.position.set(Math.cos(a) * 0.44, HEAD_Y + 0.29, -Math.sin(a) * 0.44);
        this.head.add(pt);
      }
    } else if (s.hat === 'wizard') {
      // the pointed wizard hat: a tall cone with a bend at the tip, on a wide soft brim, scattered with gold stars
      const felt = m('#3b2a5c', 0.9);
      this.head.add(mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.035, 28), felt).translateY(HEAD_Y + 0.25));
      const cone = mesh(new THREE.ConeGeometry(0.42, 1.2, 20), felt);
      cone.position.y = HEAD_Y + 0.84;
      this.head.add(cone);
      const tip = mesh(new THREE.ConeGeometry(0.12, 0.42, 12), felt);
      tip.position.set(0, HEAD_Y + 1.48, -0.12);
      tip.rotation.x = -0.7;
      this.head.add(tip);
      for (let k = 0; k < 6; k++) {
        const a = k * 1.1;
        const y = 0.45 + (k % 3) * 0.25;
        const r = 0.42 * (1 - (y - 0.24) / 1.2) + 0.01;
        this.head.add(mesh(new THREE.OctahedronGeometry(0.045, 0), GOLD()).translateX(Math.sin(a) * r).translateY(HEAD_Y + y).translateZ(Math.cos(a) * r));
      }
    } else if (s.hat === 'straw' || s.hat === 'fedora' || s.hat === 'tophat' || s.hat === 'panama' || s.hat === 'homburg') {
      // a crown with a pinch, a band, and a brim (a top hat stands tall and straight)
      const mat = s.hat === 'straw' ? patternTex('tweed', '#e6d3a3', '#a8874f') : s.hat === 'panama' ? patternTex('tweed', '#f3ead2', '#c9b88a') : s.hat === 'homburg' ? m('#121212', 0.8) : s.hat === 'fedora' ? m('#3a3330', 0.85) : m('#111111', 0.25);
      const tall = s.hat === 'tophat';
      const crown = mesh(new THREE.CylinderGeometry(tall ? 0.37 : 0.31, 0.41, tall ? 0.78 : 0.3, 20), mat);
      crown.position.y = HEAD_Y + (tall ? 0.62 : 0.4);
      crown.scale.z = 1.04;
      this.head.add(crown);
      if (!tall) {
        const dent = mesh(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat);
        dent.scale.set(1, 0.25, 1.4);
        dent.position.y = HEAD_Y + 0.54;
        this.head.add(dent);
      }
      const band = mesh(new THREE.CylinderGeometry(0.412, 0.412, 0.09, 20), s.hat === 'tophat' || s.hat === 'homburg' ? GOLD() : s.hat === 'panama' ? patternTex('stripes', '#16432e', '#c9a24a') : m(s.hat === 'straw' ? '#141414' : '#7a1f2b', 0.5));
      band.position.y = HEAD_Y + 0.3;
      band.scale.z = 1.04;
      this.head.add(band);
      const wide = s.hat === 'straw' || s.hat === 'panama';
      const brim = mesh(new THREE.CylinderGeometry(wide ? 0.66 : 0.6, wide ? 0.66 : 0.6, 0.03, 26), mat);
      brim.position.y = HEAD_Y + 0.25;
      brim.scale.z = 1.02;
      this.head.add(brim);
    } else if (s.hat === 'tourbucket') {
      // the tour bucket: a soft low crown, a short brim angled down, a band and vents
      this.head.add(mesh(new THREE.CylinderGeometry(0.37, 0.43, 0.32, 18), hm).translateY(0.84));
      this.head.add(mesh(new THREE.CylinderGeometry(0.432, 0.432, 0.06, 18), m(shade(s.hatColor, -0.2), 0.6)).translateY(0.72));
      this.head.add(mesh(new THREE.CylinderGeometry(0.43, 0.58, 0.1, 22, 1, true), m(s.hatColor, 0.8, { side: THREE.DoubleSide })).translateY(0.66));
      for (const a of [-0.6, 0.6]) this.head.add(mesh(new THREE.CircleGeometry(0.025, 8), m('#d9d9d9', 0.3, { metalness: 0.6 })).translateX(Math.sin(a) * 0.4).translateY(0.88).translateZ(Math.cos(a) * 0.4));
    } else {
      const mat = s.hat === 'printbucket' ? patternTex('hawaiian', s.hatColor, '#e2543d') : hm;
      this.head.add(mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.38, 16), mat).translateY(0.86));
      this.head.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 20), mat).translateY(0.7));
    }
  }

  holdClub(id: ClubId | null) {
    if (this.clubId === id) return;
    if (this.club) this.plane.remove(this.club);
    this.club = null;
    this.clubId = id;
    if (!id) return;
    this.club = buildClub(id, id === 'putter' ? (this.spec.iceking ? 'ice' : this.spec.putter) : 'classic', id === 'driver' || id === 'wood' ? this.spec.driver : undefined);
    this.club.position.set(0, -2.05, 0.3);
    this.plane.add(this.club);
  }

  // slide the club up or down in the hands (the fitting room rests a putter's head on its plinth)
  shiftClub(dy: number) {
    if (this.club) this.club.position.y += dy;
  }

  // On a plinth or a stage, a held club would sink below the floor (on the course it sits in the grass): settle the
  // pose, then slide the club up so its head rests at the soles of the shoes. Returns where the head is (world).
  restClub(): THREE.Vector3 | null {
    const club = this.club;
    if (!club) return null;
    for (let i = 0; i < 80; i++) this.update(0.05);
    this.group.updateMatrixWorld(true);
    this.plane.remove(club);
    const soles = new THREE.Box3().setFromObject(this.group).min.y;
    this.plane.add(club);
    club.updateMatrixWorld(true);
    const lowest = new THREE.Box3().setFromObject(club).min.y;
    const gap = soles - lowest;
    if (gap > 0) {
      // how far up the world one step along the club's own shaft goes (the swing tilts it)
      const q = club.getWorldQuaternion(new THREE.Quaternion());
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q).y * this.group.scale.y;
      if (up > 0.2) club.position.y += gap / up;
      club.updateMatrixWorld(true);
    }
    return club.localToWorld(new THREE.Vector3(0.15, -(club.userData.len as number), 0));
  }


  setPose(p: PoseName) {
    this.state = { pose: p };
  }

  // Play a reaction (see Reaction), then settle back to standing
  react(kind: Reaction) {
    this.state = { pose: 'idle', react: { kind, t: 0 } };
  }

  get reacting() {
    return !!this.state.react;
  }

  // the middle of the face in the world, wherever it's got to (a broom's hover, a jump, anything that lifts the body):
  // what a portrait or a close-up frames
  faceCenter() {
    this.group.updateMatrixWorld(true);
    return this.head.localToWorld(new THREE.Vector3(0, HEAD_Y, 0));
  }
  // how far the body is lifted off its feet right now (the broom's hover), in world units
  get rise() {
    return this.hover * 1.5 * this.group.scale.y;
  }

  // the middle of the body in the world (it rises with a jump), for a camera to keep framed
  center() {
    return this.hips.getWorldPosition(new THREE.Vector3());
  }

  get swinging() {
    return !!this.state.swing;
  }

  // How far back the club goes for this much power.
  private reach(club: ClubId, power: number) {
    return club === 'putter' ? 0.08 + power * 0.85 : club === 'chip' ? 0.4 + power * 0.9 : club === 'wedge' ? 0.8 + power * 1.4 : 1.2 + power * 1.5;
  }

  // The vertical meter: the club follows the meter back and down, and waits wherever it is.
  // share: how much of that backswing has happened (0 at address, 1 at the top).
  takeBack(club: ClubId, power: number, share = 1) {
    if (this.state.swing) return;
    this.state = { pose: 'address', hold: -this.reach(club, power) * Math.max(0, Math.min(1, share)) };
  }

  // Back, down through impact, follow through. `impact` fires as the club meets the ball.
  // from 'impact': the meter has already taken the club back and down; strike it and follow through.
  // from 'top': the club is already back (a putt pulled back); bring it through from there.
  swingClub(club: ClubId, power: number, impact: () => void, done: () => void = () => {}, from: 'start' | 'top' | 'impact' = 'start') {
    this.holdClub(club);
    const dur = club === 'putter' ? (from === 'top' ? 1.4 : 0.9) : 1.25;
    const t = from === 'impact' ? dur * 0.72 : from === 'top' ? dur * 0.55 : 0;
    this.state = { pose: 'address', swing: { t, back: -this.reach(club, power), dur, impact, done, hit: false } };
  }

  update(dt: number) {
    this.t += dt;
    const target = { tilt: 0, phi: 0, twist: 0, bend: 0, knee: 0, headTilt: 0 };
    const p = this.state.pose;
    const putting = this.clubId === 'putter';
    if (p === 'idle') {
      // hands resting on the club in front, where they can be seen
      target.tilt = -0.2;
    } else if (p === 'clasp') {
      target.tilt = -0.16;
    } else if (p === 'address') {
      // arms hang from a bent-over spine, so the tilt toward the ball has to cancel the bend
      target.bend = putting ? 0.55 : 0.4;
      target.tilt = -(putting ? 0.3 : 0.48) - target.bend;
      target.knee = 0.22;
      target.headTilt = 0.35;
      if (this.state.hold !== undefined) {
        target.phi = this.state.hold;
        target.twist = putting ? 0 : this.state.hold * 0.32;
      }
    } else if (p === 'cheer') {
      target.tilt = Math.PI * 0.95;
      target.phi = Math.sin(this.t * 7) * 0.25;
      target.headTilt = -0.2;
    } else if (p === 'wave') {
      target.tilt = 2.2;
      target.phi = 0.6 + Math.sin(this.t * 8) * 0.35;
    } else if (p === 'groan') {
      target.tilt = 0.05;
      target.bend = 0.45;
      target.headTilt = 0.6;
      target.knee = 0.15;
    }
    // the reactions: arm by arm, and the odd move of the whole body
    const arm = this.arms.map(() => ({ ux: 0, uz: 0, lx: 0, lz: 0 }));
    const trail = this.arms.findIndex((a) => a.side < 0);
    const lead = this.arms.findIndex((a) => a.side > 0);
    let flip = 0;
    let lift = 0;
    let nod = 0;
    let shake = 0;
    let kick = 0;
    const rc = this.state.react;
    if (rc) {
      rc.t += dt;
      const t = rc.t;
      const k = rc.kind;
      const tr = arm[trail];
      // the club hangs from the lead hand, just in front
      target.tilt = -0.08;
      // side: -1 for the trail arm (the golfer's right), +1 for the lead. A turn of side * a about z swings an arm out
      // and up its own side; about x, a negative turn brings it forward and up.
      const ts = trail >= 0 ? this.arms[trail].side : -1;
      if (k === 'pump') {
        // up, then the elbow yanked down to the ribs, twice, the second one held: the fist pump
        const pull = t < 0.28 ? 0 : t < 0.48 ? 1 : t < 0.66 ? 0 : t < 1.7 ? 1 : 0;
        // the arm comes up bent in front, the fist level with the head; held, then let go
        if (t < 1.7) {
          tr.ux = pull ? -0.5 : -1.15;
          tr.uz = ts * 0.3;
          tr.lx = pull ? -2.1 : -1.6;
        }
        target.knee = pull ? 0.32 : 0.12;
        target.bend = pull ? 0.16 : 0.04;
        target.headTilt = pull ? 0.12 : -0.12;
        target.twist = pull ? -0.18 : 0;
      } else if (k === 'nod') {
        // a nod, then a hand up to the crowd
        nod = t < 0.9 ? 0.2 * Math.sin(t * 7) ** 2 : 0;
        const up = smooth((t - 0.6) / 0.35) * (1 - smooth((t - 2.05) / 0.3));
        // the arm straight up and out, waving from the shoulder (an elbow only bends one way)
        tr.uz = ts * (2.55 + 0.22 * Math.sin(t * 9)) * up;
        target.headTilt = -0.05;
      } else if (k === 'kick') {
        // head down, a kick at the turf, a shake of the head
        target.headTilt = 0.5;
        target.bend = 0.22;
        kick = -0.95 * bump(t, 0.45, 0.95);
        shake = t > 1.05 && t < 2.05 ? 0.28 * Math.sin((t - 1.05) * 9) : 0;
      } else if (k === 'mad') {
        // the club up over the head and into the ground, then bent over it
        target.tilt = t < 0.38 ? 2.5 : t < 1.6 ? -0.55 : -0.08;
        target.knee = t > 0.38 && t < 0.7 ? 0.38 : 0.12;
        target.bend = t > 0.38 && t < 1.9 ? 0.34 : 0;
        target.headTilt = t > 0.38 ? 0.55 : -0.2;
        shake = t > 1.0 && t < 1.9 ? 0.22 * Math.sin((t - 1.0) * 10) : 0;
      } else {
        // the backflip: crouch, up and over, stick it, then both arms up (still, no sway)
        const air = (t - 0.28) / 0.82;
        if (t < 0.28) target.knee = 0.55;
        else if (air < 1) {
          lift = Math.sin(air * Math.PI) * 2.7;
          flip = -Math.PI * 2 * smooth(air);
          target.knee = 0.95 * Math.sin(air * Math.PI);
          target.tilt = 2.4;
        } else if (t < 1.4) target.knee = 0.45;
        else {
          this.arms.forEach((a, i) => {
            arm[i].uz = a.side * 2.8;
          });
          target.headTilt = k === 'ace' ? -0.35 : -0.2;
        }
      }
      if (t > REACT_FOR[k]) this.state = { pose: 'idle' };
    }
    if (lead >= 0 && rc?.kind === 'pump') arm[lead] = { ux: 0, uz: 0, lx: 0, lz: 0 };
    // on a broom: sat on it and floating while standing about or lining up, down to the ground for the swing
    const aloft = !!this.broom && !rc && !this.state.swing && this.state.hold === undefined && (p === 'idle' || p === 'address' || p === 'clasp');
    this.hover += ((aloft ? 1 : 0) - this.hover) * (1 - Math.exp(-dt * (aloft ? 2.5 : 9)));
    if (this.hover > 0.01) {
      const h = this.hover;
      // sat up straight on it, not bent over a ball
      target.bend *= 1 - h;
      target.tilt += (-0.35 - target.tilt) * h;
      target.knee *= 1 - h;
      target.headTilt *= 1 - h;
      lift += h * (1.5 + 0.18 * Math.sin(this.t * 2.2));
    }
    const sw = this.state.swing;
    if (sw) {
      sw.t += dt;
      const k = sw.t / sw.dur;
      const follow = putting ? -sw.back * 0.9 : 2.5;
      let phi: number;
      if (k < 0.55) phi = sw.back * Math.sin((k / 0.55) * (Math.PI / 2));
      else if (k < 0.72) phi = sw.back * (1 - ((k - 0.55) / 0.17) ** 2);
      else phi = Math.min(follow, ((k - 0.72) / 0.28) * follow * 1.15);
      if (!sw.hit && k >= 0.72) {
        sw.hit = true;
        sw.impact();
      }
      target.phi = phi;
      target.twist = putting ? 0 : phi * 0.32;
      if (k > 1.35) {
        this.state = { pose: 'address' };
        sw.done();
      }
      this.cur.phi = phi;
    }
    const ease = 1 - Math.exp(-dt * 10);
    const cur = this.cur;
    for (const key of Object.keys(cur) as (keyof typeof cur)[]) {
      if (key === 'phi' && sw) continue;
      this.cur[key] += (target[key] - this.cur[key]) * ease;
    }
    if (sw) this.cur.twist = target.twist;
    const c = this.cur;
    this.swing.rotation.x = c.tilt;
    this.plane.rotation.z = c.phi;
    this.spine.rotation.x = c.bend;
    this.spine.rotation.y = c.twist;
    this.head.rotation.x = c.headTilt - c.bend * 0.6;
    this.head.rotation.y = -c.twist * 0.7;
    this.head.rotation.x += nod;
    this.head.rotation.y += shake;
    this.hips.position.y = 3.05 - c.knee * 0.5 + lift;
    this.hips.rotation.x = -c.bend * 0.25 + flip;
    this.legs.forEach((l, i) => {
      // astride the broom: legs hanging either side of it, a little forward and apart
      l.rotation.x = c.knee * 0.4 + (i === 0 ? kick : 0) - 0.4 * this.hover;
      l.rotation.z = (i === 0 ? -1 : 1) * 0.3 * this.hover;
    });
    if (this.broom) {
      // the broom under the seat, nose up a touch, rocking with the hover
      this.broom.visible = this.hover > 0.03;
      this.broom.position.y = this.hips.position.y - 0.42;
      this.broom.rotation.x = -0.08 + 0.04 * Math.sin(this.t * 2.2 + 0.6);
      this.broom.scale.setScalar(Math.max(0.001, Math.min(1, this.hover * 1.4)));
    }
    // the arms ease to where the reaction wants them (all at rest for the swing)
    const armEase = 1 - Math.exp(-dt * 16);
    this.arms.forEach((a, i) => {
      const g = arm[i];
      a.upper.rotation.x += (g.ux - a.upper.rotation.x) * armEase;
      a.upper.rotation.z += (g.uz - a.upper.rotation.z) * armEase;
      // an elbow only bends forward: the forearm never goes past straight, and never sideways
      a.lower.rotation.x += (Math.min(0, g.lx) - a.lower.rotation.x) * armEase;
      a.lower.rotation.z = 0;
    });
    this.spine.scale.y = 1 + Math.sin(this.t * 1.6) * 0.006;
  }

  showBag(on: boolean) {
    const b = this.group.getObjectByName('bag');
    if (b) b.visible = on;
  }

  dispose() {
    this.group.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (g) disposeGeo(g);
    });
  }
}

// ---------- 2D app portraits rendered from the 3D golfer ----------

let thumbRenderer: THREE.WebGLRenderer | null = null;
const thumbs = new Map<string, string>();

export function golferThumb(spec: GolferSpec, size = 96): string | null {
  const key = JSON.stringify([spec, size]);
  const hit = thumbs.get(key);
  if (hit) return hit;
  try {
    // a phone can take the drawing context away (after a few rounds, say): start again, or every face comes out blank
    if (thumbRenderer?.getContext().isContextLost()) {
      thumbRenderer.dispose();
      thumbRenderer = null;
    }
    thumbRenderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    const r = thumbRenderer;
    r.setPixelRatio(2);
    r.setSize(size, size, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#fff8ec', '#a89a88', 2.6));
    const key1 = new THREE.DirectionalLight('#ffffff', 1.6);
    key1.position.set(2, 4, 5);
    scene.add(key1);
    const g = new Golfer(spec);
    g.showBag(false);
    g.setPose('clasp');
    for (let i = 0; i < 40; i++) g.update(0.05);
    scene.add(g.group);
    const cam = new THREE.PerspectiveCamera(13.5, 1, 0.1, 50);
    // close on the face, so you can tell who it is at 24 px (Dec 24: it was head to waist, and all shirt), and framed on it, so a golfer lifted off the ground (on a broom, say) stays in the picture
    const face = g.faceCenter();
    cam.position.set(0.9, face.y + 0.1, 6.2);
    cam.lookAt(face.x, face.y + 0.06, 0);
    r.setClearColor(0x000000, 0);
    r.render(scene, cam);
    const url = r.domElement.toDataURL('image/png');
    g.dispose();
    if (r.getContext().isContextLost()) return null; // blank: draw the 2D one, and don't keep it
    thumbs.set(key, url);
    return url;
  } catch {
    return null;
  }
}
