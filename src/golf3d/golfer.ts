// 3D golfers built from primitives: a body, an outfit, and a simple rig that swings a club.
// The golfer faces +z with the ball in front; the target is to their left (+x).
import * as THREE from 'three';
import type { ClubId } from './clubs';
import { kitByKey } from '../kits';
import { disposeGeo, gripHand, openHand, shared, HEAD_R, HEAD_Y, headLayer, lathe, mergeStatic, shoe } from './body';
import { HEAD_AT, HIP_Y, LEG, SHAPE, bandGeo, bottomGeo, cloakGeo, coatSkirt, collarGeo, hoodGeo, skinGeo, skirtGeo, sockGeo, topField, topGeo, type Cut } from './person/figure';
import { ball, frontOf, smax, smin, strip, surface } from './person/field';
import { beardGeo, brow, ear, EYE, eyeBall, eyeMat, EYE_R, faceZ, hairCap, hairTail, headSkin, lashes, lid, moustacheGeo, wrapLens } from './person/head';
import { brimmed, capBrim, capCrown, capFront, capRope, capTop, flatCap, hatBand, visorBand, wizardCone } from './person/hats';
import { Rig } from './person/rig';

export type Build = 'slim' | 'regular' | 'athletic' | 'curvy' | 'broad' | 'heavy';
export type HairStyle = 'short' | 'buzz' | 'fade' | 'side' | 'slick' | 'waves' | 'curly' | 'afro' | 'bob' | 'long' | 'ponytail' | 'braid' | 'bun' | 'bald';
export type FaceHair = 'none' | 'stubble' | 'moustache' | 'goatee' | 'beard';
export type FaceShape = 'oval' | 'round' | 'square' | 'long';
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
  jaw?: FaceShape; // the shape of the face (Dec 25); none saved is oval
  eyes?: string; // none saved: brown, or lighter on fair skin with light hair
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
  caddieLook?: Partial<GolferSpec>; // how you've dressed your caddie (caddieLookOf fills in the rest)
  // on a caddie's own spec only, set as they're made: the name across the bib, and the member's school for the bag
  bibName?: string;
  bagKit?: string;
  bowtie?: boolean;
  monocle?: boolean;
  kit?: string; // a school's fall kit (see kits.ts): a quarter-zip in its colours with its letters on the chest
  hand?: 'right' | 'left'; // which way they play: a righty's swing meter stands on the left of the screen
};

export const SKIN_TONES = ['#f6d7bf', '#eac09a', '#d29a6e', '#a8704a', '#7a4e33', '#563726'];
export const HAIR_COLOURS = ['#1e1611', '#4a3022', '#7b5232', '#b78a52', '#e3c48a', '#9c9c98', '#e8e6e0', '#8c3b22'];
export const EYE_COLOURS = ['#4a301e', '#7a5230', '#5d6e3f', '#4c7694', '#7f8f96', '#2a1c14'];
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
  x.fillText(text, 64, 34, 120);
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
  t.repeat.set(6, 1);
  const mt = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.8, roughness: 0.6, vertexColors: true, side: THREE.DoubleSide });
  mats.set(key, mt);
  return mt;
}

// the same material seen from both sides (a collar, a skirt's hem)
const twoSided = new Map<string, THREE.Material>();
function sided(of: THREE.Material) {
  let hit = twoSided.get(of.uuid);
  if (!hit) {
    hit = of.clone();
    hit.side = THREE.DoubleSide;
    twoSided.set(of.uuid, hit);
  }
  return hit;
}

// a colour lighter (k > 0) or darker (k < 0)
function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  return '#' + (k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#ffffff'), k)).getHexString();
}
// eyes: brown for most, blue or green for fair skin with light hair
function eyeOf(s: GolferSpec) {
  if (s.eyes) return s.eyes;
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

// cloth: a woven grain, a soft edge to the light, and the creases' own shade
let weave: THREE.Texture | null = null;
function weaveTex() {
  if (weave) return weave;
  const n = 32;
  const px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const over = (Math.floor(x / 4) + Math.floor(y / 4)) % 2;
      const i = (y * n + x) * 4;
      px[i] = 128 + (over ? 34 * Math.sin((x / 4) * Math.PI * 2) : 0);
      px[i + 1] = 128 + (over ? 0 : 34 * Math.sin((y / 4) * Math.PI * 2));
      px[i + 2] = 245;
      px[i + 3] = 255;
    }
  weave = new THREE.DataTexture(px, n, n);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.magFilter = THREE.LinearFilter;
  weave.minFilter = THREE.LinearMipmapLinearFilter;
  weave.generateMipmaps = true;
  weave.repeat.set(46, 46);
  weave.needsUpdate = true;
  return weave;
}
const cloths = new Map<string, THREE.MeshStandardMaterial>();
function clothOf(of: THREE.Material, plain = false): THREE.MeshStandardMaterial {
  let hit = cloths.get(of.uuid + plain);
  if (hit) return hit;
  const a = of as THREE.MeshStandardMaterial;
  const hard = a.metalness > 0.2 || a.roughness < 0.4;
  const look = { color: a.color, map: a.map, roughness: a.roughness, metalness: a.metalness, emissive: a.emissive, emissiveIntensity: a.emissiveIntensity, transparent: a.transparent, opacity: a.opacity, vertexColors: true };
  hit = plain
    ? new THREE.MeshStandardMaterial(look)
    : new THREE.MeshPhysicalMaterial({
        ...look,
        normalMap: hard ? null : weaveTex(), normalScale: new THREE.Vector2(0.22, 0.22),
        sheen: hard ? 0 : 0.5, sheenRoughness: 0.55, sheenColor: a.color.clone().lerp(new THREE.Color('#ffffff'), 0.35),
      });
  cloths.set(of.uuid + plain, hit);
  return hit;
}
// skin: soft, with a little warmth where the light grazes it
const skins = new Map<string, THREE.MeshPhysicalMaterial>();
function skinMat(color: string) {
  let hit = skins.get(color);
  if (hit) return hit;
  hit = new THREE.MeshPhysicalMaterial({ color, roughness: 0.52, vertexColors: true, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ff7a5a'), 0.45) });
  skins.set(color, hit);
  return hit;
}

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
  // piping at the foot, pockets with their zips, and the strap
  g.add(mesh(new THREE.TorusGeometry(r - 0.035, 0.035, 8, 24), m('#1b1b1b', 0.6)).translateY(0.13).rotateX(Math.PI / 2));
  if (!slim && style !== 'trunk') {
    const pocketM = style ? bodyM : m(shade(color, -0.12), 0.65);
    const front = style === 'tourstaff' ? [] : [[0, 0.75, 0.2, 0.34]];
    for (const [a, y, wd, ht] of [...front, [1.35, 0.95, 0.2, 0.52], [-1.35, 0.95, 0.2, 0.52], [1.35, 2.1, 0.16, 0.24]]) {
      const p = mesh(shared(`pocket|${wd}|${ht}`, () => surface((x, py, z) => smax(Math.max(Math.abs(x) - wd, Math.abs(py) - ht), Math.abs(z) - 0.085, 0.09), [-wd - 0.1, -ht - 0.1, -0.2, wd + 0.1, ht + 0.1, 0.2], 0.05)), pocketM);
      p.position.set(Math.sin(a) * (r - 0.02), y, Math.cos(a) * (r - 0.02));
      p.rotation.y = a;
      g.add(p);
      const zip = mesh(new THREE.TorusGeometry(wd * 0.82, 0.008, 5, 16, Math.PI), m('#c9ccd1', 0.35, { metalness: 0.7 }));
      zip.scale.y = 0.35;
      zip.position.set(Math.sin(a) * (r + 0.068), y + ht * 0.45, Math.cos(a) * (r + 0.068));
      zip.rotation.y = a;
      g.add(zip);
    }
  }
  const strapM = m(style === 'leather' || style === 'croc' || slim ? '#4a2a16' : '#22252a', 0.75);
  const strap = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-r * 0.7, 2.65, r * 0.75], [-r * 0.95, 2.3, r * 1.25], [-r * 1.05, 1.7, r * 1.3], [-r * 0.7, 1.15, r * 0.72]].map(([x, y, z]) => V(x, y, z))), 24, 0.035, 6), strapM);
  g.add(strap);
  // the irons, standing in their slots
  const steel = m('#b9bec4', 0.25, { metalness: 0.9 });
  for (let i = 0; i < (slim ? 3 : 6); i++) {
    const a = i * 1.05 + 0.4;
    const [x, z] = [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62];
    g.add(mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 6), steel).translateX(x).translateY(3.02).translateZ(z));
    const head = mesh(shared('bagiron', () => surface((px, py, pz) => smax(ball(px, py, pz, 0, 0, 0, 0.12, 0.075, 0.05), pz - 0.012, 0.02), [-0.16, -0.12, -0.1, 0.16, 0.12, 0.1], 0.03)), steel);
    head.position.set(x + Math.cos(a + 0.6) * 0.06, 3.22 + (i % 3) * 0.04, z + Math.sin(a + 0.6) * 0.06);
    head.rotation.set(0, -a - 0.6, 0.35);
    g.add(head);
  }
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
      // a leather headcover: a full head on a ribbed sock, tipped its own way
      const c = new THREE.Group();
      const hue = ['#7a1f2b', '#f4f1e8', '#1f2d4a', '#b8955a'][i];
      c.add(mesh(shared('cover', () => surface((x, y, z) => smin(ball(x, y, z, 0.03, 0.2, 0, 0.17, 0.125, 0.145), Math.max(Math.hypot(x, z) - 0.075 - 0.008 * Math.sin(y * 70), Math.abs(y + 0.02) - 0.17), 0.08), [-0.22, -0.24, -0.2, 0.26, 0.38, 0.2], 0.036)), m(hue, 0.55)));
      c.add(mesh(new THREE.TorusGeometry(0.088, 0.014, 6, 16), m(i % 2 ? '#7a1f2b' : '#f4f1e8', 0.6)).translateY(0.05).rotateX(Math.PI / 2));
      c.position.copy(at).add(new THREE.Vector3(0, -0.02 + (i % 2) * 0.09, 0));
      c.rotation.set(0.1 * Math.sin(i * 2), i * 1.9, 0.14 * Math.cos(i * 3));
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

// A Club Legend's caddie, dressed as their golfer likes (the locker's Caddie side): out of the box a club-green shirt
// under a white bib with the member's name across it and a white cap. The bag is the member's own.
export const CADDIE_LOOK: GolferSpec = {
  ...DEFAULT_SPEC,
  skin: '#c08a60',
  hairColor: '#2b1d14',
  top: 'vest',
  accent: '#f7f7f4',
  bottomsColor: '#1f2d4a',
  hatColor: '#f7f7f4',
  glove: false,
  height: 0.97,
};
export const caddieLookOf = (owner: GolferSpec): GolferSpec => ({ ...CADDIE_LOOK, ...owner.caddieLook });
function caddie(owner: GolferSpec) {
  return new Golfer({
    ...caddieLookOf(owner),
    bag: owner.bag,
    crestBag: owner.crestBag,
    bagStyle: owner.bagStyle,
    headcover: owner.headcover,
    kit: undefined,
    bagKit: owner.kit,
    bibName: owner.caddieBib,
    broom: undefined,
    caddie: false,
    caddieLook: undefined,
  });
}

// ---------- the golfer ----------

export type PoseName = 'tray' | 'idle' | 'address' | 'cheer' | 'groan' | 'wave' | 'clasp';
// what you do when the ball drops: an ace or an eagle (and better) is a backflip, a birdie a fist pump, a par a nod and
// a wave to the crowd, a bogey a kick at the turf, and anything worse the club goes into the ground
export type Reaction = 'ace' | 'flip' | 'pump' | 'nod' | 'kick' | 'mad';
const REACT_FOR: Record<Reaction, number> = { ace: 2.8, flip: 2.4, pump: 2.2, nod: 2.4, kick: 2.4, mad: 2.4 };
export const reactionFor = (strokes: number, par: number): Reaction =>
  strokes === 1 ? 'ace' : strokes <= par - 2 ? 'flip' : strokes === par - 1 ? 'pump' : strokes === par ? 'nod' : strokes === par + 1 ? 'kick' : 'mad';
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// 0 outside [a, b], rising to 1 and back over it
// where the wrist is from the middle of a hand on the club (x is out to that hand's side)
const WRIST = { x: 0.07, y: 0.1, z: -0.05 };
const GRIP = -2.05; // the hands' place below the chest
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

// a turn of someone's own (Party Night's host, src/party/acts.ts): where the body and the hands go, at this moment
export type Free = { x: number; y: number; z: number; open: boolean };
export type Act = { bend?: number; twist?: number; headTilt?: number; headTurn?: number; knee?: number; lift?: number; sway?: number; trail?: Free; lead?: Free };

export class Golfer {
  readonly group = new THREE.Group();
  stride: number | null = null; // walking: how far through the steps they are, in radians (null: standing)
  mate: Golfer | null = null; // your caddie, if you have one
  act: ((t: number) => Act) | null = null; // plays in place of the pose while it's set, t in seconds
  private hips = new THREE.Group();
  private spine = new THREE.Group();
  private head = new THREE.Group();
  private swing = new THREE.Group(); // arms + club, tilted toward the ball
  private plane = new THREE.Group(); // rotates in the swing plane
  private club: THREE.Group | null = null;
  private clubId: ClubId | null = null;
  private grip = new THREE.Group(); // where the hands are on the club; it hinges here
  private rig: Rig;
  private hands: { at: THREE.Group; fist: THREE.Object3D; open: THREE.Object3D; side: number; free: number; wrist: THREE.Vector3; to: THREE.Vector3; flat: boolean }[] = [];
  private feet: THREE.Group[] = [];
  private broom: THREE.Group | null = null;
  private hover = 0; // 0 standing, 1 sat on the broom in the air
  private t = 0;
  private state: { pose: PoseName; hold?: number; held?: { t: number; phi: number }; react?: { kind: Reaction; t: number }; swing?: { t: number; back: number; dur: number; impact: () => void; done: () => void; hit: boolean } } = { pose: 'idle' };
  private cur = { tilt: 0, phi: 0, twist: 0, bend: 0, knee: 0, headTilt: 0, stance: 0.3, sway: 0 };

  // detail: the same golfer from fewer points, for a small picture of a face, or for someone in the crowd
  constructor(readonly spec: GolferSpec, detail: 'full' | 'face' | 'crowd' = 'full') {
    const coarse = detail !== 'full';
    const far = detail === 'crowd';
    const cloth = (of: THREE.Material) => clothOf(of, coarse);
    const kit = spec.top === 'quarterzip' ? kitByKey(spec.kit) : undefined;
    if (kit) spec = { ...spec, topColor: kit.primary };
    // the Ice King's hair and beard go white with frost
    if (spec.iceking) spec = { ...spec, hairColor: '#dcedf5' };
    const s = spec;
    const w = SHAPE[s.build] ? SHAPE[s.build].chest : 1;
    const build: Build = SHAPE[s.build] ? s.build : 'regular';
    const jaw: FaceShape = s.jaw ?? 'oval';
    // the Ice King's skin goes pale as frost
    const skin = s.iceking ? skinMat('#b7d6e3') : skinMat(s.skin);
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
    this.hips.position.y = HIP_Y;
    this.hips.add(this.spine);
    this.spine.add(this.head);
    this.head.position.y = HEAD_AT;
    this.head.scale.set(1, 1.06, 1.04);
    this.rig = new Rig(build, this.hips, this.spine, this.head);
    // one piece of skin or cloth, over the skeleton
    const wear = (g: THREE.BufferGeometry, mt: THREE.Material) => {
      const o = new THREE.SkinnedMesh(g, mt);
      o.name = 'worn'; // (left alone by mergeStatic)
      o.bind(this.rig.skeleton, new THREE.Matrix4().makeTranslation(0, HIP_Y, 0));
      o.frustumCulled = false;
      this.group.add(o);
      return o;
    };
    const sockM = m('#f4f2ec', 0.9);
    const shins = s.bottoms === 'shorts' || s.bottoms === 'skirt';
    wear(skinGeo(build, shins, coarse), skin);
    const ankleY = -LEG.thigh - LEG.shin;
    if (s.bottoms === 'skirt') this.hips.add(mesh(skirtGeo(build), sided(cloth(bottomMat))));
    // (a skort has its shorts underneath)
    wear(bottomGeo(build, s.bottoms, coarse), cloth(bottomMat));
    if (shins) wear(sockGeo(build, ankleY + 0.36, coarse), cloth(sockM));
    if (s.bottoms === 'plusfours' || s.bottoms === 'tartan') wear(sockGeo(build, -1.78, coarse), cloth(patternTex('argyle', '#1f2d4a', '#7a1f2b')));
    // the shoes, planted on their own: the legs reach for them
    for (const side of [-1, 1]) {
      const foot = new THREE.Group();
      const sole = s.shoeStyle === 'sneaker' ? m('#2fa36b', 0.5) : s.shoeStyle === 'gold' || s.shoeStyle === 'tourspike' ? m('#141414', 0.4) : s.shoeStyle === 'hightop' ? m('#f4f2ec', 0.5) : m(s.shoes === 'black' || s.shoeStyle === 'croc' ? '#2a2a2a' : '#f7f6f2', 0.5);
      const trim = s.shoeStyle === 'maison' || s.shoeStyle === 'atelier' ? GOLD() : s.shoeStyle === 'spectator' || s.shoeStyle === 'tourspike' ? m('#141414', 0.35) : s.shoeStyle === 'hightop' ? m('#f4f2ec', 0.5) : !s.shoeStyle && s.shoes === 'saddle' ? m('#3a2416', 0.4) : undefined;
      const sh = shoe(shoeMat, sole, trim, s.shoeStyle !== 'maison' && s.shoeStyle !== 'croc', far);
      sh.position.set(0, -0.145, 0.02);
      foot.add(sh);
      // the tour spike's lacing dial on the heel; the high-top's collar up the ankle; the Maison loafer's gold bit
      if (s.shoeStyle === 'tourspike') foot.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), m('#2b6cd4', 0.35)).translateY(0.01).translateZ(-0.2).rotateX(Math.PI / 2));
      if (s.shoeStyle === 'maison') foot.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), GOLD()).translateY(-0.045).translateZ(0.2));
      if (s.shoeStyle === 'hightop') foot.add(mesh(lathe(V(0, -0.12, 0), V(0, 0.16, 0), [[0, 0.17], [1, 0.155]], 16), shoeMat));
      foot.userData.side = side;
      this.group.add(foot);
      this.feet.push(foot);
    }
    if (s.bottoms === 'maison')
      // gold down the outside of the Maison trousers
      for (const side of [-1, 1]) {
        const i = side < 0 ? 9 : 11;
        for (const [bone, len, r0, r1] of [[i, LEG.thigh, 0.236, 0.186], [i + 1, LEG.shin, 0.184, 0.178]] as const) this.rig.bones[bone].add(mesh(new THREE.BoxGeometry(0.02, len, 0.04), GOLD()).translateX((side * (r0 + r1)) / 2).translateY(-len / 2).rotateZ(-side * Math.atan((r0 - r1) / len)));
      }

    // the top: how loose, what sleeves, tucked in or not
    const jacket = s.top === 'cardigan' || s.top === 'blazer' || s.top === 'goldblazer' || s.top === 'tweed' || s.outer === 'velvet' || s.outer === 'overcoat' || s.outer === 'hofblazer' || s.outer === 'founders' || s.outer === 'robe';
    const knit = s.top === 'hoodie' || s.top === 'crewneck' || s.top === 'jerkin' || s.top === 'doublet' || s.top === 'mockneck' || s.top === 'atelierknit' || s.top === 'rugby';
    const puffed = s.outer === 'puffer' || s.outer === 'wolfparka' || s.outer === 'snowparka';
    const cut: Cut = outer
      ? { ease: puffed ? 0.11 : s.iceking ? 0.06 : 0.085, sleeve: 'long', tucked: false, puff: puffed ? 0.045 : 0, hem: jacket ? -0.5 : -0.16, crease: puffed || s.iceking ? 0.3 : 1 }
      : { ease: jacket ? 0.075 : knit ? 0.07 : 0.045, sleeve: shortSleeve ? 'short' : 'long', tucked: !jacket && !knit, neck: s.top === 'mockneck' || s.top === 'finalred' || s.top === 'atelierknit' ? 'high' : 'open', hem: jacket ? -0.46 : knit ? -0.14 : undefined };
    wear(topGeo(build, cut, coarse), cloth(topMat));
    // the outside of whatever's on the chest: things worn there are laid on it
    let chestCut = cut;
    const over = (extra: Partial<Cut>, mt: THREE.Material) => {
      chestCut = { ...chestCut, sleeve: 'none', ...extra };
      wear(topGeo(build, chestCut, coarse), cloth(mt));
    };
    const lay = (pts: [number, number, number][], mt: THREE.Material, lift = 0.012, cols = 4) => {
      const o = mesh(strip(topField(build, chestCut), pts, lift, cols), mt);
      this.spine.add(o);
      return o;
    };
    const frontZ = (y: number, x = 0) => frontOf(topField(build, chestCut), x, y) + 0.004;
    const band = (from: number, to: number, out: number, mt: THREE.Material) => wear(bandGeo(build, chestCut, from, to, out, coarse), cloth(mt));
    // belt
    if (cut.tucked) {
      band(0.05, 0.17, 0.022, m(s.bottoms === 'slimtour' ? '#f4f2ec' : '#2a1d14', 0.45));
      const buckle = mesh(new THREE.BoxGeometry(0.12, 0.095, 0.03), m('#c9a24a', 0.3, { metalness: 0.8 }));
      buckle.position.set(0, 0.11, frontOf(topField(build, { ...chestCut, sleeve: 'none', hem: -1 }), 0, 0.11) + 0.025);
      this.hips.add(buckle);
    }
    // a sweater vest over the shirt
    if (s.top === 'vest' && !outer) over({ ease: 0.105, tucked: false, hem: 0.03 }, m(s.accent, 0.95));
    // a folded collar, and the buttons under it
    const foldCollar = (mt: THREE.Material, long = 1) => {
      const g = mesh(collarGeo(build, chestCut, long), sided(mt));
      this.spine.add(g);
    };
    const buttons = (ys: number[], mt: THREE.Material) => {
      for (const y of ys) this.spine.add(mesh(shared('button', () => new THREE.CylinderGeometry(0.017, 0.017, 0.012, 10).rotateX(Math.PI / 2)), mt).translateY(y).translateZ(frontZ(y) + 0.014));
    };
    if (!outer && s.top === 'rugby') {
      foldCollar(m('#f7f6f0', 0.7));
      lay([[0, 1.3, 0.055], [0, 1.74, 0.055]], m('#f7f6f0', 0.7));
      buttons([1.42, 1.56, 1.7], m('#cfcac0', 0.4));
    }
    if (!outer && (s.top === 'maisonpolo' || s.top === 'polo' || s.top === 'vest' || s.top === 'uniform' || s.top === 'hawaiian' || s.top === 'tourpolo' || s.top === 'argyle' || s.top === 'stripepolo' || s.top === 'retro' || s.top === 'goldlame')) {
      const cm = s.top === 'hawaiian' || s.top === 'goldlame' ? topMat : s.top === 'maisonpolo' ? m('#c9a24a', 0.3, { metalness: 0.6 }) : m(s.top === 'vest' || s.top === 'argyle' || s.top === 'stripepolo' ? '#f4f1e8' : s.top === 'tourpolo' ? '#141414' : s.top === 'retro' ? s.topColor : s.accent, 0.75);
      foldCollar(cm, s.top === 'retro' ? 1.8 : 1);
      if (s.top !== 'argyle' && s.top !== 'vest') {
        lay([[0, 1.36, 0.042], [0, 1.74, 0.042]], s.top === 'maisonpolo' ? cm : topMat, 0.01);
        buttons([1.44, 1.58, 1.71], m('#f1ede2', 0.35));
      }
    }
    if (!outer && (s.top === 'quarterzip' || s.top === 'cashmere' || s.top === 'tourzip')) {
      // a stand-up collar, a short zip, and a little pull on it
      this.spine.add(mesh(lathe(V(0, 1.66, 0.02), V(0, 1.98, -0.02), [[0, 0.2], [0.35, 0.25], [0.65, 0.23], [0.97, 0.222], [1, 0.212]], 32, 0.94), kit ? m(kit.secondary, 0.8) : topMat));
      const zm = s.top === 'tourzip' ? m(s.accent, 0.4) : m('#b8955a', 0.3, { metalness: 0.7 });
      lay([[0, 1.3, 0.014], [0, 1.76, 0.014]], zm, 0.01, 2);
      this.spine.add(mesh(new THREE.BoxGeometry(0.03, 0.075, 0.014), zm).translateY(1.68).translateZ(frontZ(1.68) + 0.022));
    }
    // the tour zip: a contrast band across the chest, in the accent colour
    if (s.top === 'tourzip' && !outer) band(1.2, 1.31, 0.008, m(s.accent, 0.6));
    // the hoodie: the hood lying at the back of the neck, a front pocket and the drawstrings
    if (s.top === 'hoodie' && !outer) {
      this.spine.add(mesh(hoodGeo(), cloth(topMat)));
      lay([[0, 0.42, 0.33 * w], [0, 0.6, 0.31 * w], [0, 0.78, 0.2 * w]], topMat, 0.03, 8);
      for (const x of [-0.08, 0.08]) this.spine.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), m('#f4f2ec', 0.6)).translateX(x).translateY(1.7).translateZ(frontZ(1.7) + 0.02));
    }
    // the crewneck: a ribbed round collar and the club's letters across the chest
    if (s.top === 'crewneck' && !outer) {
      const rib = mesh(new THREE.TorusGeometry(0.212, 0.034, 10, 32), m(shade(s.topColor, -0.1), 0.95));
      rib.rotation.x = Math.PI / 2 + 0.16;
      rib.position.set(0, 1.85, 0.0);
      this.spine.add(rib);
      lay([[0, 1.25, 0.3], [0, 1.45, 0.3]], patchTex('CCC', s.topColor, s.accent), 0.006, 8);
    }
    // the caddie's bib: the member's name across it, in whichever of green or white reads on it
    if (s.top === 'vest' && s.bibName && !outer) {
      const pale = new THREE.Color(s.accent).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;
      lay([[0, 1.18, 0.33], [0, 1.4, 0.33]], patchTex(s.bibName.toUpperCase().slice(0, 12), s.accent, pale ? '#163b2c' : '#f7f7f4'), 0.012, 8);
    }
    // the kit's letters, on the left of the chest
    if (kit && !outer) {
      lay([[0.2 * w, 1.26, 0.17], [0.2 * w, 1.46, 0.17]], monoTex(kit.mono, kit.secondary), 0.008, 6);
    }
    // the tour polo: sponsor patches on the chest and both sleeves (made-up names)
    if (s.top === 'tourpolo' && !outer) {
      lay([[0.22 * w, 1.33, 0.14], [0.22 * w, 1.44, 0.14]], patchTex('CLAUDE', '#163b2c', '#e6cf9f'), 0.007, 6);
      lay([[-0.22 * w, 1.33, 0.13], [-0.22 * w, 1.43, 0.13]], patchTex('BIRDIE', '#e2543d', '#ffffff'), 0.007, 6);
      lay([[0, 0.94, 0.21], [0, 1.06, 0.21]], patchTex('CCC TOUR', '#141414', '#d4af37'), 0.007, 6);
    }
    // the jackets and layers from the Pro Shop
    if (s.outer) {
      const om = OUTER[s.outer];
      const zip = m('#c9ccd1', 0.3, { metalness: 0.8 });
      if (s.outer === 'gilet' || s.outer === 'quiltvest') {
        // a gilet: sleeveless, padded, zipped
        over({ ease: chestCut.ease + 0.055, tucked: false, puff: 0.03, hem: -0.08, crease: 0.4 }, om);
      }
      if (s.outer === 'windbreaker' || s.outer === 'rainjacket' || s.outer === 'puffer' || s.outer === 'gilet' || s.outer === 'quiltvest') {
        // a stand-up collar and a zip down the front
        this.spine.add(mesh(lathe(V(0, 1.72, 0.0), V(0, 2.03, -0.01), [[0, 0.3], [0.5, 0.25], [1, 0.24]], 28, 0.94), om));
        lay([[0, 0.02, 0.016], [0, 1.78, 0.016]], zip, 0.01, 2);
      }
      if (s.outer === 'rainjacket') {
        // the hood, rolled at the back of the neck
        this.spine.add(mesh(hoodGeo(), cloth(om)));
      }
      if (s.outer === 'windbreaker' || s.outer === 'rainjacket') {
        // the elastic hem at the waist
        band(-0.17, -0.05, 0.028, m('#f4f1e8', 0.6));
      }
      if (s.outer === 'robe') {
        // the school robe: down to the ankle, wide, a hood lying at the back of the neck
        this.hips.add(mesh(coatSkirt(build, cut, -0.36, -2.62, 0.3, 0.035), sided(om)));
        this.spine.add(mesh(hoodGeo(), cloth(om)));
      }
      if (s.outer === 'wolfparka' || s.outer === 'snowparka') {
        // a parka for the north: puffed, a fur ruff round the neck and a fur-trimmed hood down the back, a short skirt
        const fur = m(s.outer === 'snowparka' ? '#d8cfc2' : '#9a9188', 1);
        const ruff = mesh(new THREE.TorusGeometry(0.31, 0.12, 8, 20), fur);
        ruff.rotation.x = Math.PI / 2 - 0.15;
        ruff.scale.set(w, 1, 0.95);
        ruff.position.set(0, 1.9, 0);
        this.spine.add(ruff);
        this.spine.add(mesh(hoodGeo(), cloth(om)));
        lay([[0, 0.0, 0.018], [0, 1.74, 0.018]], zip, 0.012, 2);
        this.hips.add(mesh(coatSkirt(build, cut, -0.1, -0.78, 0.09, 0.012), sided(om)));
      }
      if (s.outer === 'furcloak' || s.outer === 'crimsoncloak') {
        // a cloak from the shoulders to the back of the knee; the north's with a thick black fur mantle, the capital's
        // crimson with a gold clasp at each shoulder
        this.spine.add(mesh(cloakGeo(build, -1.25), sided(s.outer === 'furcloak' ? m('#1c1917', 0.95) : m('#8e1b1b', 0.65))));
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
        this.hips.add(mesh(coatSkirt(build, cut, -0.36, -1.7, 0.13), sided(om)));
      }
    }
    // the 70s band across the chest, in the shirt colour
    if (s.top === 'retro' && !outer) band(1.08, 1.3, 0.008, m(s.topColor, 0.7));
    if (jacket) {
      // shirt and tie showing at the open front, the shirt's collar, and lapels rolled back from it
      const low = s.top === 'cardigan' ? 0.95 : 0.82;
      const tie = s.top !== 'cardigan' && s.outer !== 'founders' && !s.bowtie;
      lay([[0, low, 0.012], [0, 1.3, 0.12], [0, 1.7, 0.18], [0, 1.83, 0.18]], m('#f6f3ea', 0.7), 0.018, 12);
      if (tie) lay([[0, low + 0.06, 0.02], [0, 1.05, 0.062], [0, 1.62, 0.036], [0, 1.72, 0.052], [0, 1.8, 0.04]], m(s.top === 'goldblazer' ? '#b8955a' : '#7a1f2b', 0.45), 0.03);
      foldCollar(m('#f6f3ea', 0.7));
      const trim = (s.top === 'goldblazer' && !outer) || s.outer === 'hofblazer' ? m('#c9a24a', 0.3, { metalness: 0.6 }) : s.outer === 'robe' ? m(HOUSE[s.scarf ?? 'scarlet'][0], 0.6) : s.outer === 'velvet' ? m('#141414', 0.2) : topMat;
      for (const side of [-1, 1]) {
        if (s.top === 'cardigan' && !outer) lay([[0.02 * side, low - 0.02, 0.035], [0.15 * side, 1.35, 0.035], [0.22 * side, 1.76, 0.03]], topMat, 0.036, 3);
        else lay([[0.03 * side, low - 0.02, 0.02], [0.17 * side, 1.25, 0.075], [0.235 * side, 1.5, 0.095], [0.225 * side, 1.56, 0.05], [0.2 * side, 1.78, 0.05]], trim, 0.026, 4);
      }
      if (s.outer !== 'hofblazer' && s.outer !== 'founders') for (const y of [low - 0.1, low - 0.36]) this.spine.add(mesh(shared('coatbutton', () => new THREE.CylinderGeometry(0.03, 0.03, 0.016, 14).rotateX(Math.PI / 2)), s.top === 'goldblazer' || s.top === 'blazer' ? GOLD() : m('#2a1d14', 0.4)).translateY(y).translateZ(frontZ(y) + 0.012));
      if (s.top === 'blazer' || s.top === 'goldblazer') lay([[0.3, 1.02, 0.08], [0.3, 1.05, 0.08]], topMat, 0.016);
      if (s.top === 'blazer' || s.top === 'goldblazer' || s.outer === 'hofblazer' || s.outer === 'founders') {
        const badge = mesh(new THREE.CircleGeometry(s.outer === 'hofblazer' || s.outer === 'founders' ? 0.11 : 0.08, 12), m('#d4af37', 0.25, { metalness: 0.8 }));
        badge.position.set(0.31, 1.2, frontZ(1.2, 0.31) + 0.014);
        badge.rotation.y = 0.3;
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
      for (let k = 0; k < 4; k++) this.spine.add(mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), lace).translateY(1.2 + k * 0.14).translateZ(frontZ(1.2 + k * 0.14) + 0.01));
      band(0.1, 0.23, 0.018, m('#2a1a10', 0.5));
      this.spine.add(mesh(new THREE.BoxGeometry(0.14, 0.1, 0.03), m('#9a8a6a', 0.35, { metalness: 0.7 })).translateY(0.14).translateZ(frontZ(0.14) + 0.03));
    }
    if (s.top === 'doublet' && !outer) {
      const collar = mesh(lathe(V(0, 1.82, 0.02), V(0, 2.0, 0.01), [[0, 0.27], [1, 0.25]], 18, 0.92), GOLD());
      this.spine.add(collar);
      for (const y of [1.6, 1.4, 1.2, 1.0, 0.8, 0.6]) this.spine.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), GOLD()).translateY(y).translateZ(frontZ(y) + 0.02));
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
      this.spine.add(mesh(cloakGeo(build, -1.4), frost));
      // a cold light on the chest
      this.spine.add(mesh(new THREE.OctahedronGeometry(0.1, 0), m('#e9fbff', 0.05, { emissive: '#7fd6ff', emissiveIntensity: 1.2 })).translateY(1.45).translateZ(frontZ(1.45) + 0.05));
    }
    // the house scarf: wound round the neck, both ends hanging down the front, in its two colours
    if (s.scarf) {
      const [c1, c2] = HOUSE[s.scarf];
      const knit = patternTex('stripes', c1, c2);
      const wrap = mesh(new THREE.TorusGeometry(0.235, 0.085, 12, 32), knit);
      wrap.rotation.x = Math.PI / 2 + 0.12;
      wrap.scale.set(1.04, 1, 1.2);
      wrap.position.set(0, 1.87, 0.0);
      this.spine.add(wrap);
      lay([[-0.06, 1.0, 0.085], [-0.09, 1.45, 0.08], [-0.05, 1.8, 0.07]], knit, 0.05, 5);
      lay([[0.13, 1.18, 0.085], [0.1, 1.5, 0.08], [0.04, 1.8, 0.07]], knit, 0.075, 5);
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

    // the head: a sculpted face, eyes under their lids, brows and ears
    const shadow = s.face === 'stubble' ? 'stubble' : s.face === 'beard' || s.face === 'goatee' ? 'beard' : 'none';
    this.head.add(mesh(headSkin(jaw, shadow, far), skin));
    const browC = s.hair === 'bald' && s.face === 'none' ? '#6b5a4a' : s.hairColor === '#e8e6e0' || s.hairColor === '#9c9c98' ? '#8f8f8a' : s.hairColor;
    const eyeY = HEAD_Y + EYE.y * HEAD_R;
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      const ex = EYE.x * HEAD_R * side;
      eye.position.set(ex, eyeY, faceZ(ex, eyeY) - EYE_R * 0.66);
      eye.rotation.y = 0.12 * side;
      const ball = mesh(eyeBall(), eyeMat(eyeOf(s)));
      ball.rotation.y = -0.1 * side;
      eye.add(ball, mesh(lid(true), skin), mesh(lid(false), skin), mesh(lashes(), m('#1a1210', 0.9)));
      this.head.add(eye, mesh(brow(side), m(shade(browC, -0.25), 0.95)));
      const e = mesh(ear(side), skin);
      e.position.set(0.345 * side, HEAD_Y - 0.01, -0.035);
      e.rotation.y = 0.25 * side;
      this.head.add(e);
    }
    this.addHair(s, far);
    this.addFaceHair(s, jaw);
    this.addHat(s);
    if (s.aviators) {
      const lens = m('#1d2a33', 0.05, { metalness: 0.6 });
      for (const side of [-1, 1]) {
        const l = mesh(new THREE.SphereGeometry(0.1, 18, 12), lens);
        l.scale.set(1.06, 0.9, 0.22);
        l.position.set(0.14 * side, HEAD_Y - 0.005, 0.428);
        l.rotation.y = 0.24 * side;
        this.head.add(l);
        this.head.add(mesh(new THREE.BoxGeometry(0.011, 0.014, 0.42), GOLD()).translateX(0.31 * side).translateY(HEAD_Y + 0.05).translateZ(0.21).rotateY(-0.28 * side));
      }
      this.head.add(mesh(new THREE.BoxGeometry(0.3, 0.014, 0.014), GOLD()).translateY(HEAD_Y + 0.062).translateZ(0.436));
    }
    // glasses from the Pro Shop, across the eyes
    if (s.eyewear) {
      const ey = HEAD_Y + 0.07 * HEAD_R;
      const lensOf = (c: string, metalness: number, opacity: number) => m(c, 0.05, { metalness, side: THREE.DoubleSide, transparent: true, opacity });
      if (s.eyewear === 'halfrim') {
        // tour half-rims: a white brow bar over a pair of rose lenses
        this.head.add(mesh(wrapLens(ey - 0.065, ey + 0.045, 0.03), lensOf('#d86a7a', 0.6, 0.8)), mesh(wrapLens(ey + 0.035, ey + 0.068, 0.03, 0.014), m('#f7f7f4', 0.4)));
      } else if (s.eyewear === 'sport' || s.eyewear === 'shield') {
        // one curved lens wrapping round the face
        const tall = s.eyewear === 'shield';
        this.head.add(
          mesh(wrapLens(ey - (tall ? 0.085 : 0.065), ey + (tall ? 0.085 : 0.05), 0.03), lensOf(tall ? '#b8741f' : '#e2602a', 0.9, 0.88)),
          mesh(wrapLens(ey + (tall ? 0.075 : 0.042), ey + (tall ? 0.1 : 0.066), 0.03, 0.013), tall ? GOLD() : m('#141414', 0.4)),
        );
      } else {
        // round frames: tortoiseshell, or gold set with diamonds
        const frame = s.eyewear === 'diamond' || s.eyewear === 'wire' ? GOLD() : m('#6b4a2a', 0.35);
        for (const side of [-1, 1]) {
          const ring = mesh(new THREE.TorusGeometry(s.eyewear === 'wire' ? 0.084 : 0.078, s.eyewear === 'wire' ? 0.006 : 0.011, 8, 28), frame);
          ring.position.set(0.138 * side, ey - 0.012, 0.425);
          ring.rotation.y = 0.16 * side;
          this.head.add(ring);
          const glass = mesh(new THREE.CircleGeometry(0.076, 22), new THREE.MeshStandardMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.25, roughness: 0.05 }));
          glass.position.copy(ring.position);
          glass.rotation.copy(ring.rotation);
          // the arm, back to the ear
          this.head.add(mesh(new THREE.BoxGeometry(0.011, 0.014, 0.42), frame).translateX(0.292 * side).translateY(ey).translateZ(0.2).rotateY(-0.33 * side));
          this.head.add(glass);
          if (s.eyewear === 'diamond')
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const d = mesh(shared('gem', () => new THREE.IcosahedronGeometry(0.012, 0)), DIAMOND());
              d.position.copy(ring.position).add(V(Math.cos(a) * 0.078, Math.sin(a) * 0.078, 0.008));
              this.head.add(d);
            }
        }
        this.head.add(mesh(new THREE.BoxGeometry(0.13, 0.012, 0.012), frame).translateY(ey + 0.012).translateZ(0.438));
      }
    }
    if (s.earring) {
      const stud = mesh(new THREE.IcosahedronGeometry(0.036, 0), DIAMOND());
      stud.position.set(0.392, HEAD_Y - 0.075, -0.02);
      this.head.add(stud);
    }
    if (s.monocle) {
      const mono = mesh(new THREE.TorusGeometry(0.084, 0.012, 8, 26), m('#b8955a', 0.3, { metalness: 0.8 }));
      mono.position.set(-0.138, HEAD_Y + 0.01, 0.428);
      mono.rotation.y = -0.16;
      this.head.add(mono);
    }

    // the club swings from the chest; the hands go with it, and the arms follow the hands (see pose)
    this.spine.add(this.swing);
    this.swing.position.set(0, 1.45, 0.05);
    this.swing.add(this.plane);
    this.plane.add(this.grip);
    this.grip.position.set(0, GRIP, 0.3);
    for (const side of [-1, 1]) {
      const lead = side > 0;
      const gloveM = s.gloveStyle === 'gold' ? GOLD() : s.gloveStyle === 'black' ? m('#1a1a1a', 0.5) : s.gloveStyle === 'tour' ? m('#ffffff', 0.45) : m('#f6f4ee', 0.65);
      const gloved = (s.glove && lead) || s.gloveStyle === 'pair';
      const at = new THREE.Group();
      const fist = mesh(gripHand(side, far), gloved ? gloveM : skin);
      const open = mesh(shared(`open|${side}|${far}`, () => openHand(side, far)), gloved ? gloveM : skin);
      fist.name = open.name = 'hand';
      open.visible = false;
      at.add(fist, open);
      this.spine.add(at);
      this.hands.push({ at, fist, open, side, free: 0, wrist: V(0, 0, 0), to: V(0, 0, 0), flat: false });
      // what's worn at the wrist rides on the forearm
      const fore = this.rig.fore(side);
      const axis = this.rig.onFore(side, 1).normalize();
      const at2 = (share: number, o: THREE.Object3D) => {
        o.position.copy(this.rig.onFore(side, share));
        fore.add(o);
        return o;
      };
      const round = (o: THREE.Object3D) => (o.quaternion.setFromUnitVectors(V(0, 0, 1), axis), o);
      // the glove's cuff: the tour glove's is navy
      if (gloved) at2(0.985, round(mesh(new THREE.TorusGeometry(0.066, 0.017, 6, 16), s.gloveStyle === 'tour' ? m('#1f2d4a', 0.5) : gloveM)));
      // the gold watch, on the lead wrist, its face turned out where it catches the light
      if (s.watch && lead) {
        const ws = s.watchStyle ?? 'gold';
        const metal = ws === 'sport' ? m('#1c1c1c', 0.6) : ws === 'diamond' ? m('#e8ecf0', 0.15, { metalness: 0.95 }) : ws === 'signet' ? m('#d49a7a', 0.15, { metalness: 0.95 }) : GOLD();
        const wy = shortSleeve ? 0.88 : 0.95;
        at2(wy, round(mesh(new THREE.TorusGeometry(0.084, 0.02, 8, 18), metal)));
        const outward = V(Math.cos(0.72), Math.sin(0.72), 0.25).normalize();
        const face = new THREE.Group();
        face.quaternion.setFromUnitVectors(V(0, 1, 0), outward);
        at2(wy, face).position.addScaledVector(outward, 0.088);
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
      }
      // a silver bracelet on the trail wrist
      if (s.bracelet && !lead) at2(shortSleeve ? 0.9 : 0.955, round(mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 18), m('#dfe3e8', 0.15, { metalness: 0.95 }))));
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
    if (coarse) {
      // (nobody in the stands, or in a picture of a face, has theirs with them)
    } else if (s.caddie) {
      this.mate = caddie(s);
      const c = this.mate.group;
      c.position.set(2.9, 0, -1.1);
      c.rotation.y = -0.3;
      c.name = 'bag';
      this.group.add(c);
    } else {
      const bag = buildBag(s.bag, !!s.crestBag, s.bagStyle, kitByKey(s.bagKit ?? s.kit), s.headcover);
      bag.position.set(0.6, 0, -2.4);
      bag.name = 'bag';
      this.group.add(bag);
    }

    this.group.scale.setScalar(s.height);
    // a few draw calls per golfer, not a hundred: there can be dozens in the stands
    mergeStatic(this.group);
    this.group.traverse((o) => {
      o.castShadow = true;
      // skin and cloth carry their own shading; a plain piece in the same material has none, so give it full light
      const g = (o as THREE.Mesh).geometry;
      const mt = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (g && mt && !Array.isArray(mt) && mt.vertexColors && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    });
    this.setPose('idle');
    this.update(0);
  }

  private addHair(s: GolferSpec, far: boolean) {
    if (s.hair === 'bald') return;
    // under a hat, hair only shows below the hat's line (skull units): nothing pokes through the crown
    const HAT_LINE: Partial<Record<Hat, number>> = { cap: 0.3, tourcap: 0.3, rope: 0.3, flatbrim: 0.3, beanie: 0.28, santa: 0.28, flatcap: 0.3, bucket: 0.28, printbucket: 0.28, tourbucket: 0.28, cowboy: 0.28, straw: 0.28, fedora: 0.28, tophat: 0.28, panama: 0.28, homburg: 0.28, wizard: 0.28 };
    const line = HAT_LINE[s.hat];
    const hm = hairMat(s.hairColor);
    const cap = hairCap(s.hair, line, far);
    if (cap) this.head.add(mesh(cap, hm));
    const tail = hairTail(s.hair, line !== undefined);
    if (tail) this.head.add(mesh(tail, hm));
    // the tie round a ponytail
    if (s.hair === 'ponytail') this.head.add(mesh(new THREE.TorusGeometry(0.058, 0.022, 8, 16), m('#1c1c1c', 0.8)).translateY(HEAD_Y + (line !== undefined ? 0.05 : 0.2) + 0.02).translateZ(-0.44).rotateX(0.35));
  }

  private addFaceHair(s: GolferSpec, jaw: FaceShape) {
    const hm = hairMat(s.hairColor);
    if (s.face === 'beard' || s.face === 'goatee') this.head.add(mesh(beardGeo(jaw, s.face === 'goatee'), hm));
    if (s.face === 'moustache' || s.face === 'beard' || s.face === 'goatee') this.head.add(mesh(moustacheGeo(jaw, s.face === 'moustache'), hm));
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
      if (cap) {
        this.head.add(mesh(capCrown(s.hat === 'flatbrim'), sided(clothOf(hm))));
        this.head.add(mesh(new THREE.SphereGeometry(0.026, 10, 8), hm).translateY(capTop(s.hat === 'flatbrim') + 0.002).translateZ(-0.03));
      }
      else {
        // the visor's band, round the head at the brow
        this.head.add(mesh(visorBand(), s.hat === 'goldvisor' ? GOLD() : hm));
      }
      // the tour cap's gold button, and a little crest on the front
      if (s.hat === 'tourcap') {
        this.head.add(mesh(new THREE.SphereGeometry(0.034, 10, 8), GOLD()).translateY(capTop(false) + 0.004).translateZ(-0.03));
        this.head.add(capFront(mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.014, 20).rotateX(Math.PI / 2), GOLD()), false));
      }
      // the brim: curved down at the sides, the way a broken-in cap is (a flat-brim stays dead flat)
      this.head.add(mesh(capBrim(s.hat === 'flatbrim', !cap), s.hat === 'goldvisor' ? GOLD() : sided(hm)));
      // the rope cap's cream rope across the front, where the brim meets the crown
      if (s.hat === 'rope') {
        this.head.add(mesh(capRope(), m('#efe6cf', 0.8)));
      }
      // the flat-brim's tall structured front panel
      if (s.hat === 'flatbrim') this.head.add(capFront(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 20).rotateX(Math.PI / 2), m(shade(s.hatColor, 0.25), 0.6)), true));
    } else if (s.hat === 'flatcap') {
      const mt = clothOf(s.hatColor === '#f4f1e8' ? patternTex('tweed', '#8a7a5a', '#00000044') : hm);
      this.head.add(mesh(flatCap(), mt), mesh(new THREE.SphereGeometry(0.028, 10, 8), mt).translateY(HEAD_Y + 0.485).translateZ(0.02));
    } else if (s.hat === 'cowboy') {
      this.head.add(mesh(brimmed('cowboy'), sided(hm)), mesh(hatBand('cowboy', 0.075), m('#3a2a1c', 0.5)));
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
      this.head.add(mesh(brimmed('wizard'), sided(felt)), mesh(wizardCone(), felt), mesh(hatBand('wizard', 0.09), m('#c9a24a', 0.35, { metalness: 0.7 })));
      const at = new THREE.Vector3();
      const cone = wizardCone().attributes.position;
      for (const i of [300, 640, 960, 1220, 1500, 420]) this.head.add(mesh(new THREE.OctahedronGeometry(0.045, 0), GOLD()).translateX(at.fromBufferAttribute(cone, i).x * 1.02).translateY(at.y).translateZ(at.z * 1.02));
    } else if (s.hat === 'straw' || s.hat === 'fedora' || s.hat === 'tophat' || s.hat === 'panama' || s.hat === 'homburg') {
      // a crown with a pinch, a band, and a brim (a top hat stands tall and straight)
      const mat = s.hat === 'straw' ? patternTex('tweed', '#e6d3a3', '#a8874f') : s.hat === 'panama' ? patternTex('tweed', '#f3ead2', '#c9b88a') : s.hat === 'homburg' ? m('#121212', 0.8) : s.hat === 'fedora' ? m('#3a3330', 0.85) : m('#111111', 0.25);
      this.head.add(mesh(brimmed(s.hat), sided(mat)), mesh(hatBand(s.hat, 0.085), s.hat === 'tophat' || s.hat === 'homburg' ? GOLD() : s.hat === 'panama' ? patternTex('stripes', '#16432e', '#c9a24a') : m(s.hat === 'straw' ? '#141414' : '#7a1f2b', 0.5)));
    } else {
      // bucket hats: a soft low crown and a brim that drops all the way round (the tour's has a band and vents)
      const tour = s.hat === 'tourbucket';
      const kind = tour ? 'tourbucket' : 'bucket';
      this.head.add(mesh(brimmed(kind), sided(s.hat === 'printbucket' ? patternTex('hawaiian', s.hatColor, '#e2543d') : hm)));
      if (tour) {
        this.head.add(mesh(hatBand(kind, 0.055), m(shade(s.hatColor, -0.2), 0.6)));
        for (const a of [-1, 1]) this.head.add(mesh(new THREE.SphereGeometry(0.018, 8, 6), m('#d9d9d9', 0.3, { metalness: 0.6 })).translateX(a * 0.372).translateY(HEAD_Y + 0.33).translateZ(0.08));
      }
    }
  }

  holdClub(id: ClubId | null) {
    if (this.clubId === id) return;
    if (this.club) this.grip.remove(this.club);
    this.club = null;
    this.clubId = id;
    if (!id) return;
    this.club = buildClub(id, id === 'putter' ? (this.spec.iceking ? 'ice' : this.spec.putter) : 'classic', id === 'driver' || id === 'wood' ? this.spec.driver : undefined);
    this.grip.add(this.club);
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
    this.grip.remove(club);
    const soles = new THREE.Box3().setFromObject(this.group).min.y;
    this.grip.add(club);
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
    const target = { tilt: 0, phi: 0, twist: 0, bend: 0, knee: 0, headTilt: 0, stance: 0, sway: 0 };
    const p = this.state.pose;
    const putting = this.clubId === 'putter';
    const T = this.t;
    // where a hand goes when it's off the club: a place by the body (the spine's space), and how it's held
    let trailTo: Free | null = null;
    let leadTo: Free | null = null;
    let sway = 0; // the whole body, side to side
    let stance = 0.3;
    if (p === 'idle') {
      // hands resting on the club in front, or at the sides without one; the weight goes from foot to foot
      target.tilt = -0.2;
      sway = 0.05 * Math.sin(T * 0.55);
      target.headTilt = 0.03 * Math.sin(T * 0.8);
      if (!this.clubId) {
        const drift = 0.03 * Math.sin(T * 1.1);
        trailTo = { x: -0.76, y: -0.5 + drift, z: 0.2, open: true };
        leadTo = { x: 0.76, y: -0.5 - drift, z: 0.2, open: true };
      }
    } else if (p === 'clasp') {
      target.tilt = -0.16;
      // with nothing in them, one hand folded in the other
      if (!this.clubId) {
        trailTo = { x: -0.085, y: 0.02, z: 0.52, open: false };
        leadTo = { x: 0.09, y: 0.05, z: 0.6, open: false };
      }
    } else if (p === 'tray') {
      // both hands out in front, under a tray
      const level = 0.012 * Math.sin(T * 1.3);
      trailTo = { x: -0.5, y: -0.48 + level, z: 0.72, open: true };
      leadTo = { x: 0.5, y: -0.48 + level, z: 0.72, open: true };
    } else if (p === 'address') {
      // arms hang from a bent-over spine, so the tilt toward the ball has to cancel the bend
      target.bend = putting ? 0.55 : 0.4;
      target.tilt = -(putting ? 0.3 : 0.48) - target.bend;
      target.knee = 0.22;
      target.headTilt = 0.35;
      stance = putting ? 0.3 : this.clubId === 'driver' || this.clubId === 'wood' ? 0.52 : 0.42;
      if (this.state.hold !== undefined) target.phi = this.state.hold;
      else if (this.state.held) {
        // hold the finish, then come down out of it
        const h = this.state.held;
        h.t -= dt;
        if (h.t > 0) target.phi = h.phi;
        else this.state.held = undefined;
      } else sway = 0.018 * Math.sin(T * 1.7);
    } else if (p === 'cheer') {
      target.headTilt = -0.2;
      target.knee = 0.12 + 0.12 * Math.abs(Math.sin(T * 5));
      const up = 0.16 * Math.sin(T * 7);
      trailTo = { x: -0.72, y: 3.15 + up, z: 0.25, open: true };
      // a club goes up in the air with the other hand
      if (this.clubId) target.tilt = Math.PI * 0.95;
      else leadTo = { x: 0.72, y: 3.15 - up, z: 0.25, open: true };
    } else if (p === 'wave') {
      target.tilt = -0.12;
      target.headTilt = -0.06;
      trailTo = { x: -1.02 + 0.22 * Math.sin(T * 8), y: 2.85, z: 0.4, open: true };
      if (!this.clubId) leadTo = { x: 0.76, y: -0.5, z: 0.2, open: true };
    } else if (p === 'groan') {
      // a hand to the head
      target.tilt = 0.05;
      target.bend = 0.3;
      target.headTilt = 0.42;
      target.knee = 0.15;
      trailTo = { x: -0.4, y: 2.42, z: 0.42, open: true };
      if (!this.clubId) leadTo = { x: 0.4, y: 2.42, z: 0.42, open: true };
    }
    let flip = 0;
    let lift = 0;
    let nod = 0;
    let shake = 0;
    let kick = 0;
    let tuck = 0;
    const rc = this.state.react;
    if (rc) {
      rc.t += dt;
      const t = rc.t;
      const k = rc.kind;
      sway = 0;
      trailTo = null;
      leadTo = null;
      // the club hangs from the lead hand, just in front
      target.tilt = -0.08;
      if (k === 'pump') {
        // up, then the elbow yanked down to the ribs, twice, the second one held: the fist pump
        const pull = t < 0.28 ? 0 : t < 0.48 ? 1 : t < 0.66 ? 0 : 1;
        if (t < 1.8) trailTo = pull ? { x: -0.62, y: 1.32, z: 0.72, open: false } : { x: -0.62, y: 2.35, z: 0.72, open: false };
        target.knee = pull ? 0.42 : 0.12;
        target.bend = pull ? 0.2 : 0.02;
        target.headTilt = pull ? 0.12 : -0.14;
        target.twist = pull ? -0.24 : 0.05;
      } else if (k === 'nod') {
        // a nod, then a hand up to the crowd
        nod = t < 0.9 ? 0.2 * Math.sin(t * 7) ** 2 : 0;
        if (t > 0.6 && t < 2.05) trailTo = { x: -0.98 + 0.2 * Math.sin(t * 9), y: 2.9, z: 0.35, open: true };
        target.headTilt = -0.05;
      } else if (k === 'kick') {
        // head down, a kick at the turf, a shake of the head
        target.headTilt = 0.5;
        target.bend = 0.22;
        kick = bump(t, 0.45, 0.95);
        shake = t > 1.05 && t < 2.05 ? 0.28 * Math.sin((t - 1.05) * 9) : 0;
      } else if (k === 'mad') {
        // the club up over the head and into the ground, then bent over it
        target.tilt = t < 0.38 ? 2.5 : t < 1.6 ? -0.55 : -0.08;
        target.knee = t > 0.38 && t < 0.7 ? 0.38 : 0.12;
        target.bend = t > 0.38 && t < 1.9 ? 0.34 : 0;
        target.headTilt = t > 0.38 ? 0.55 : -0.2;
        shake = t > 1.0 && t < 1.9 ? 0.22 * Math.sin((t - 1.0) * 10) : 0;
      } else {
        // the backflip: crouch, up and over, stick it, then both arms up
        const air = (t - 0.28) / 0.82;
        const wide = (y: number, z: number): [Free, Free] => [{ x: -0.95, y, z, open: true }, { x: 0.95, y, z, open: false }];
        if (t < 0.28) {
          target.knee = 0.9;
          target.bend = 0.3;
          trailTo = { x: -0.9, y: -0.2, z: -0.5, open: true };
        } else if (air < 1) {
          lift = Math.sin(air * Math.PI) * 2.7;
          flip = -Math.PI * 2 * smooth(air);
          tuck = Math.sin(air * Math.PI);
          target.tilt = 0.8;
          trailTo = { x: -0.62, y: 0.2 + tuck * 0.4, z: 0.95, open: false };
        } else if (t < 1.4) {
          target.knee = 0.6;
          trailTo = wide(1.5, 0.4)[0];
        } else {
          target.tilt = Math.PI * 0.93;
          trailTo = { x: -0.8, y: 3.3, z: 0.1, open: true };
          target.headTilt = k === 'ace' ? -0.35 : -0.2;
        }
      }
      if (t > REACT_FOR[k]) this.state = { pose: 'idle' };
    }
    const act = !rc && !this.state.swing ? this.act?.(T) : undefined;
    if (act) {
      target.tilt = -0.16;
      target.bend = act.bend ?? 0;
      target.twist = act.twist ?? 0;
      target.headTilt = act.headTilt ?? 0;
      target.knee = act.knee ?? 0;
      lift += act.lift ?? 0;
      sway = act.sway ?? 0;
      shake = act.headTurn ?? 0;
      trailTo = act.trail ?? { x: -0.76, y: -0.5, z: 0.2, open: true };
      leadTo = act.lead ?? (this.clubId ? null : { x: 0.76, y: -0.5, z: 0.2, open: true });
    }
    // on a broom: sat on it and floating while standing about or lining up, down to the ground for the swing
    const aloft = !!this.broom && !rc && !this.state.swing && !this.state.held && this.state.hold === undefined && (p === 'idle' || p === 'address' || p === 'clasp');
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
    let late: number | null = null; // the wrists, coming down after the arms
    if (sw) {
      sw.t += dt;
      const k = sw.t / sw.dur;
      const follow = putting ? -sw.back * 0.9 : Math.min(2.5, -sw.back * 1.05);
      let phi: number;
      if (k < 0.55) phi = sw.back * Math.sin((k / 0.55) * (Math.PI / 2));
      else if (k < 0.72) {
        phi = sw.back * (1 - ((k - 0.55) / 0.17) ** 2);
        late = sw.back * (1 - ((k - 0.55) / 0.17) ** 5);
      } else {
        const f = Math.min(1, ((k - 0.72) / 0.42) * 1.0);
        phi = follow * (1 - (1 - f) ** 2.2);
      }
      if (!sw.hit && k >= 0.72) {
        sw.hit = true;
        sw.impact();
      }
      target.phi = phi;
      if (k > 1.35) {
        this.state = { pose: 'address', held: { t: putting ? 0.7 : 1.5, phi: follow } };
        sw.done();
      }
      this.cur.phi = phi;
    }
    const ease = dt ? 1 - Math.exp(-dt * 10) : 1;
    const cur = this.cur;
    for (const key of Object.keys(cur) as (keyof typeof cur)[]) {
      if ((key === 'phi' && sw) || key === 'stance' || key === 'sway') continue;
      // out of a finish the club comes down gently
      const e = key === 'phi' && cur.phi > 0.4 && target.phi === 0 && dt ? 1 - Math.exp(-dt * 4) : ease;
      this.cur[key] += (target[key] - this.cur[key]) * e;
    }
    this.cur.stance += (stance - this.cur.stance) * ease;
    this.cur.sway += (sway - this.cur.sway) * ease;
    const c = this.cur;

    // ---- the swing, as a body makes it: the hips and chest wind up and unwind, the arms swing, the wrists hinge.
    // All of it is nothing at phi 0, so the club meets the ball exactly where it was addressed.
    const phi = c.phi;
    const full = putting ? 0 : 1;
    const back = Math.max(0, -phi) * full;
    const thru = smooth(Math.max(0, phi) / 2.2) * full;
    const turn = full * (phi < 0 ? phi * 0.34 : phi * 0.3) + c.twist;
    const hipTurn = full * (phi < 0 ? phi * 0.15 : phi * 0.34);
    // (the arms stop where shoulders do; the wrists take the club the rest of the way back)
    const past = putting ? 0 : Math.min(0, phi * 0.74 + 1.4) * 0.55;
    const armPhi = putting ? phi : phi * 0.74 - past;
    const hinge = putting ? 0 : phi < 0 ? (late ?? phi) * 0.42 + (late !== null ? (late - phi) * 0.25 : 0) + past : phi * 0.62;
    const bend = c.bend * (1 - 0.72 * thru);
    this.swing.rotation.x = c.tilt + (c.bend - bend) * 0.9 + 0.12 * thru;
    this.plane.rotation.z = armPhi;
    this.grip.rotation.z = hinge;
    this.grip.position.y = GRIP + 0.3 * smooth((back - 0.8) / 1.9) + 0.62 * smooth((phi - 0.7) / 1.8) * full;
    this.spine.rotation.set(bend, turn, 0);
    this.head.rotation.x = c.headTilt * (1 - 0.8 * thru) - bend * 0.6 + nod;
    // eyes on the ball going back, up to watch it go
    this.head.rotation.y = shake - (phi < 0 ? turn + hipTurn : (turn + hipTurn) * 0.25) * 0.85;
    this.head.rotation.z = full * (phi < 0 ? 0.1 * back * 0.3 : -0.1 * thru);
    this.hips.position.set(c.sway - 0.05 * smooth(back / 2) + 0.2 * thru, HIP_Y - c.knee * 0.5 + lift + 0.03 * thru, 0);
    this.hips.rotation.set(-c.bend * 0.25 * (1 - thru) + flip, hipTurn, -c.sway * 0.35);
    // breathing
    const breath = 1 + Math.sin(T * 1.6) * 0.006;
    this.spine.scale.set(1, breath, 1 + (breath - 1) * 2);

    // ---- the legs: feet planted (the trail heel comes up into the finish), knees where they must be
    this.hips.updateMatrix();
    const inv = this.mat.copy(this.hips.matrix).invert();
    const air = Math.max(this.hover, tuck > 0 || lift > 0.05 ? 1 : 0);
    this.feet.forEach((f) => {
      const side = f.userData.side as number;
      const heel = side < 0 ? thru : 0.0;
      const kk = side < 0 ? kick : 0;
      const on = this.va.set(side * c.stance + (side < 0 ? 0.14 * heel : 0), 0.28 + 0.36 * heel + 0.35 * kk, 0.1 * heel + 0.95 * kk);
      // a walk: each foot reaches forward, comes down and passes under, the other half a step behind
      const walk = this.stride === null ? null : this.stride + (side < 0 ? Math.PI : 0);
      if (walk !== null) {
        on.x = side * 0.17;
        on.y += 0.3 * Math.max(0, Math.cos(walk));
        on.z += 0.72 * Math.sin(walk);
      }
      on.applyMatrix4(inv);
      if (air > 0) {
        // off the ground the legs come with the hips: knees up for the flip, hanging either side of a broom
        const h = this.hover;
        const y = -2.75 + 1.25 * tuck + 0.45 * h;
        on.lerp(this.vb.set(side * (0.24 + 0.42 * h), y, 0.35 * tuck + 0.75 * h), air);
      }
      const pole = this.vb.set(side * (0.22 - 0.05 * thru) + (side < 0 ? 0.55 * heel : 0), 0.25, 1);
      const at = this.vc;
      this.rig.leg(side, on, pole, at);
      f.position.copy(at.applyMatrix4(this.hips.matrix));
      const flat = this.qa.setFromEuler(this.eu.set(0.95 * heel - 0.5 * kk, side * 0.2 + (side < 0 ? 0.6 * heel : 0), 0, 'YXZ'));
      if (walk !== null) flat.multiply(this.qc.setFromEuler(this.eu.set(0.35 * Math.max(0, Math.cos(walk)) - 0.3 * Math.max(0, Math.sin(walk)), 0, 0)));
      if (air > 0) flat.slerp(this.qb.copy(this.hips.quaternion).multiply(this.qc.setFromEuler(this.eu.set(0.35, side * 0.15, 0))), air);
      f.quaternion.copy(flat);
    });

    // ---- the hands: on the club, or off on their own; then the arms to them
    this.swing.updateMatrix();
    this.plane.updateMatrix();
    this.grip.updateMatrix();
    const onClub = this.mat.copy(this.swing.matrix).multiply(this.plane.matrix).multiply(this.grip.matrix);
    this.qa.setFromRotationMatrix(onClub);
    const handEase = dt ? 1 - Math.exp(-dt * 13) : 1;
    for (const h of this.hands) {
      const to = h.side < 0 ? trailTo : leadTo;
      h.free += ((to ? 1 : 0) - h.free) * handEase;
      if (to) {
        this.va.set(to.x, to.y, to.z);
        if (h.free < 0.06) h.to.copy(this.va);
        else h.to.lerp(this.va, dt ? 1 - Math.exp(-dt * 16) : 1);
        h.flat = to.open;
      }
      const grip = this.va.set(0, h.side > 0 ? -0.02 : -0.26, 0);
      const wrist = this.vb.set(WRIST.x * h.side, grip.y + WRIST.y, WRIST.z).applyMatrix4(onClub);
      const k = h.free < 0.002 ? 0 : h.free;
      if (k) wrist.lerp(h.to, k);
      // elbows: down and a little back, out to the sides when a hand is up
      // (whichever arm is reaching over goes across the front of the chest, that shoulder with it, never through it)
      const across = (h.side < 0 ? thru : smooth(back / 1.6)) * (1 - k);
      const pole = this.vc.set(h.side * (0.34 + 0.5 * k * smooth((wrist.y - 0.2) / 1.2)) * (1 - across), -0.85, -0.6 + 2.6 * across);
      this.rig.arm(h.side, wrist, pole, h.wrist, 0.3 * across);
      // the hand: turned with the club, or carrying on from the forearm
      const fd = this.vd.copy(h.wrist).sub(this.rig.fore(h.side).position).normalize();
      h.at.quaternion.copy(this.qa);
      if (k) {
        if (h.flat) {
          const y = fd.negate();
          // palm to the thigh hanging down, palm out held up
          const up = smooth(0.5 - y.y);
          const x = this.va.set(h.side * (1 - up), 0, -(0.45 * (1 - up) + up)).multiplyScalar(h.side);
          x.addScaledVector(y, -x.dot(y)).normalize();
          const z = this.vb.crossVectors(x, y);
          this.qb.setFromRotationMatrix(this.mat2.makeBasis(x, y, z));
        } else this.qb.setFromUnitVectors(this.va.set(WRIST.x * h.side, WRIST.y, WRIST.z).normalize(), fd.negate());
        h.at.quaternion.slerp(this.qb, k);
      }
      h.fist.visible = !(h.flat && k > 0.5);
      h.open.visible = !h.fist.visible;
      // the wrist joins on to the arm wherever the arm got to
      if (h.open.visible) h.at.position.copy(h.wrist);
      else h.at.position.copy(h.wrist).sub(this.va.set(WRIST.x * h.side, WRIST.y, WRIST.z).applyQuaternion(h.at.quaternion));
    }
    if (this.broom) {
      // the broom under the seat, nose up a touch, rocking with the hover
      this.broom.visible = this.hover > 0.03;
      this.broom.position.y = this.hips.position.y - 0.42;
      this.broom.rotation.x = -0.08 + 0.04 * Math.sin(this.t * 2.2 + 0.6);
      this.broom.scale.setScalar(Math.max(0.001, Math.min(1, this.hover * 1.4)));
    }
  }
  // (scratch for the sums above, so nothing is made each frame)
  private va = V(0, 0, 0);
  private vb = V(0, 0, 0);
  private vc = V(0, 0, 0);
  private vd = V(0, 0, 0);
  private qa = new THREE.Quaternion();
  private qb = new THREE.Quaternion();
  private qc = new THREE.Quaternion();
  private eu = new THREE.Euler();
  private mat = new THREE.Matrix4();
  private mat2 = new THREE.Matrix4();

  showBag(on: boolean) {
    const b = this.group.getObjectByName('bag');
    if (b) b.visible = on;
  }

  dispose() {
    this.rig.skeleton.dispose();
    this.group.traverse((o) => {
      (o as THREE.SkinnedMesh).skeleton?.dispose();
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
    const g = new Golfer(spec, 'face');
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
