// The Kruger (Jan 3): the South African lowveld on a clear summer's day after rain (Jan 1, Robbie: "Course is too yellow").
// Green fairways, olive bush grass, red earth, blue sky: keep those four well apart. Umbrella thorns and
// baobabs, round granite koppies, rivers, and the great wall of the Drakensberg behind. Its animals
// are in bushbeasts.ts and its trees and rock in bushtrees.ts. The ones a hole has as movers walk about on it and a ball
// comes off them; everything else is scenery, and a ball goes straight through.
import * as THREE from 'three';
import { makeRng } from '../../seed';
import type { Anim, Kit } from '../kits';
import { ball, limbField, smin, surface, type Field } from '../person/field';
import { mat, mesh, textTexture } from '../props';
import { heightAt, inPoly, levelOf } from '../terrain';
import type { Decor, Hole, Mover, V2 } from '../types';
import { compose, instanced } from './aotearoa';
import { buffalo, cat, crocodile, elephant, giraffe, herd, hippo, impala, lighter, linger, rhino, tidy, warthog, wildebeest, zebra, type Beast } from './bushbeasts';
import { acacia, baobab, koppie, termite, thornbush } from './bushtrees';
import { baboon, ostrich, person } from './capelife';
import { crocPack } from './crocs';
import { grove } from './drivepeak';
import { spot } from './mountainlife';
import { tussock } from './southisland';

const BEASTS: Record<string, (seed: number) => Beast> = {
  elephant: (s) => elephant(1, s),
  calf: (s) => elephant(0.5, s),
  giraffe: (s) => giraffe(1, s),
  zebra,
  buffalo,
  wildebeest,
  impala: (s) => impala(s),
  warthog,
  rhino,
  lion: (s) => cat('lion', false, s),
  lioness: (s) => cat('lioness', false, s),
  cub: (s) => cat('cub', false, s),
  'lion-lying': (s) => cat('lion', true, s),
  'lioness-lying': (s) => cat('lioness', true, s),
  'cub-lying': (s) => cat('cub', true, s),
  leopard: (s) => cat('leopard', true, s),
  crocodile,
};

// a few of one kind standing about: { kind: 'beasts', label: 'zebra', size: [how many, ft across, 0] }
function beasts(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const [n, wide] = d.size ?? [1, 0, 0];
  const rng = makeRng(`beasts:${h.id}:${d.x}:${d.y}`);
  const rot = d.rot ?? 0;
  const base = heightAt(h, d.x, d.y);
  for (let i = 0; i < n; i++) {
    const b = lighter(() => (BEASTS[d.label ?? 'impala'] ?? BEASTS.impala)(Math.round(d.x * 3 + d.y) + i * 7));
    const a = rng.next() * Math.PI * 2;
    const r = i ? (0.35 + rng.next() * 0.65) * wide * 0.5 : 0;
    const p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
    // each stands on its own bit of ground, though the group is turned
    const w = { x: d.x + p.x * Math.cos(rot) + p.z * Math.sin(rot), y: d.y + p.x * Math.sin(rot) - p.z * Math.cos(rot) };
    b.g.position.set(p.x, heightAt(h, w.x, w.y) - base, p.z);
    b.g.rotation.y = i ? (rng.next() - 0.5) * 2.4 : 0;
    g.add(linger(b, anim));
    // most of a grazing herd has its head down
    if (b.neck && i % 3 && ['zebra', 'wildebeest', 'impala', 'buffalo'].includes(d.label ?? '')) b.neck.rotation.z = -0.95;
  }
  return g;
}

// Pride Rock: a smooth granite dome with a slab leaning out of it, and the pride lying about on top in the last sun
function prideRock(anim: Anim) {
  const g = new THREE.Group();
  const slab = limbField(new THREE.Vector3(-8, 9, 0), new THREE.Vector3(19, 19, 0), () => 3.4, 2.4);
  const f: Field = (x, y, z) => {
    let k = ball(x, y, z, -8, 2, 0, 20, 13, 17);
    k = smin(k, ball(x, y, z, 5, 0, 11, 11, 9, 9), 3);
    k = smin(k, ball(x, y, z, 7, -1, -10, 12, 9, 9), 3);
    k = smin(k, slab(x, y, z), 4);
    return k + Math.sin(x * 0.5 + z * 0.3) * 0.35 + Math.sin(y * 1.1 + x * 0.2) * 0.25;
  };
  const geo = surface(f, [-30, -2, -22, 24, 25, 22], 1.3);
  const c = geo.attributes.color;
  const p = geo.attributes.position;
  const a = new THREE.Color('#d0a883');
  const b = new THREE.Color('#a3826a');
  for (let i = 0; i < c.count; i++) {
    const q = a.clone().lerp(b, 0.5 + 0.5 * Math.sin(p.getY(i) * 0.9 + p.getX(i) * 0.13));
    c.setXYZ(i, q.r * c.getX(i), q.g * c.getX(i), q.b * c.getX(i));
  }
  const rock = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  rock.userData.hd = 'keep';
  g.add(rock);
  const top = (x: number, z: number) => {
    let y = 25;
    while (y > 0 && f(x, y, z) > 0.05) y -= 0.1;
    return y;
  };
  const lie: [keyof typeof BEASTS, number, number, number][] = [
    ['lion-lying', 15, 0, 0],
    ['lioness-lying', 5, 3.5, 0.5],
    ['lioness-lying', 2, -4.5, -0.6],
    ['cub-lying', 7.5, -1.5, 0.9],
    ['cub', 9, 2, -0.3],
    ['lioness-lying', -9, 1, 2.4],
  ];
  lie.forEach(([k, x, z, rot], i) => {
    const o = lighter(() => BEASTS[k](i * 3 + 1));
    o.g.position.set(x, top(x, z) - 0.15, z);
    o.g.rotation.y = rot;
    g.add(linger(o, anim));
  });
  return g;
}

// the leopard's own boulder, and the leopard asleep on it with one eye open
function leopardPerch(anim: Anim) {
  const g = new THREE.Group();
  const f: Field = (x, y, z) => smin(ball(x, y, z, 0, 2, 0, 8.5, 6.4, 6), ball(x, y, z, 5, 0.5, 3, 5, 3.6, 4.6), 2) + Math.sin(x * 0.9 + z * 0.7) * 0.18;
  const geo = surface(f, [-10, -2, -8, 12, 10, 9], 0.7);
  const c = geo.attributes.color;
  const q = new THREE.Color('#b08c68');
  for (let i = 0; i < c.count; i++) c.setXYZ(i, q.r * c.getX(i), q.g * c.getX(i), q.b * c.getX(i));
  const rock = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  rock.userData.hd = 'keep';
  const b = cat('leopard', true, 2);
  b.g.position.set(-0.4, 8, 0);
  g.add(rock, linger(b, anim));
  return g;
}

const thatch = () => mat('#8a6f48', { rough: 1 });
// a thatched roof over a round or a long building
function roof(w: number, dd: number, tall: number) {
  const r = mesh(new THREE.ConeGeometry(1, tall, 4, 1), thatch());
  r.rotation.y = Math.PI / 4;
  const o = new THREE.Group();
  o.add(r);
  o.scale.set(w * 0.75, 1, dd * 0.75);
  return o;
}
// the safari lodge: thatch and timber on a stone deck, lanterns lit, guests at the rail with glasses in hand
function lodge(anim: Anim) {
  const g = new THREE.Group();
  const wood = mat('#6b4a30');
  const warm = mat('#ffce7a', { emissive: '#ffa63d' });
  g.add(mesh(new THREE.BoxGeometry(64, 5, 34), mat('#9c8468')).translateY(1.5));
  g.add(mesh(new THREE.BoxGeometry(64, 0.6, 34), mat('#8a6442')).translateY(4.2));
  const hut = (x: number, w: number, tall: number) => {
    const b = new THREE.Group();
    b.add(mesh(new THREE.BoxGeometry(w, 9, 15), mat('#d9bf94')).translateY(9).translateZ(-7));
    const r = roof(w + 9, 26, tall);
    r.position.set(0, 13.2 + tall / 2, -5);
    b.add(r);
    for (let i = -1; i <= 1; i++) b.add(mesh(new THREE.BoxGeometry(w * 0.2, 5.4, 0.3), warm, false).translateX(i * w * 0.29).translateY(8.4).translateZ(0.7));
    for (const s of [-1, 1]) b.add(mesh(new THREE.CylinderGeometry(0.45, 0.5, 9.4, 7), wood).translateX((s * w) / 2 + s).translateY(8.8).translateZ(6));
    b.position.x = x;
    g.add(b);
  };
  hut(0, 26, 12);
  hut(-23, 13, 8);
  hut(23, 13, 8);
  for (let x = -31; x <= 31; x += 6.2) g.add(mesh(new THREE.BoxGeometry(0.5, 3.4, 0.5), wood).translateX(x).translateY(6).translateZ(16.4));
  g.add(mesh(new THREE.BoxGeometry(63, 0.4, 0.5), wood).translateY(7.6).translateZ(16.4));
  const tops = ['#f4ead2', '#c1703a', '#5f7a4a', '#ffffff', '#3f6f8a', '#d9b23c'];
  const skins = ['#5a3a26', '#8d5a3b', '#d9a47e', '#3f2a1c', '#c98a5e'];
  const guests: THREE.Object3D[] = [];
  for (let i = 0; i < 9; i++) {
    const p = person(tops[i % 6], skins[i % 5]);
    p.position.set(-26 + i * 6.4, 4.5, 12 + (i % 3) * 1.1);
    guests.push(p);
    g.add(p);
  }
  const lamps: THREE.Mesh[] = [];
  for (const x of [-30, -12, 12, 30]) {
    const l = mesh(new THREE.SphereGeometry(0.7, 8, 6), warm, false);
    l.position.set(x, 9, 16.4);
    lamps.push(l);
    g.add(l);
  }
  anim.push((clock) => {
    guests.forEach((p, i) => (p.rotation.y = Math.sin(clock * 0.4 + i * 2) * 0.5 + Math.PI / 2));
    lamps.forEach((l, i) => l.scale.setScalar(1 + Math.sin(clock * 7 + i * 3) * 0.06));
  });
  return g;
}

// the sundowner (the apres spot, tapped between shots): the back of an open truck, a table with a cloth and bottles, camp
// chairs round a fire, a lantern in the tree
function sundowner(anim: Anim) {
  const g = new THREE.Group();
  const t = truck(0);
  t.position.set(-7, 0, -5);
  t.rotation.y = 0.5;
  g.add(t);
  g.add(mesh(new THREE.BoxGeometry(7, 0.3, 3), mat('#ffffff')).translateX(3).translateY(3).translateZ(0));
  for (const x of [0, 6]) g.add(mesh(new THREE.BoxGeometry(0.3, 3, 2.4), mat('#6b4a30')).translateX(x).translateY(1.5));
  ['#3f7a4a', '#e6f0f4', '#c98a3a', '#7a1f35', '#e6c25c'].forEach((c, i) => g.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.3, 8), mat(c, { rough: 0.25 })).translateX(0.8 + i * 1.1).translateY(3.8)));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.35 + 0.4;
    const c = new THREE.Group();
    c.add(mesh(new THREE.BoxGeometry(1.9, 0.2, 1.8), mat('#c1a26a')).translateY(1.5));
    c.add(mesh(new THREE.BoxGeometry(1.9, 2.1, 0.2), mat('#c1a26a')).translateY(2.6).translateZ(0.9));
    c.position.set(2 + Math.cos(a) * 6, 0, 10 + Math.sin(a) * 5);
    c.rotation.y = Math.PI / 2 - a;
    g.add(c);
  }
  const fire = mesh(new THREE.ConeGeometry(1.1, 2.6, 7), mat('#ff9a3a', { emissive: '#ff6a1a' }), false);
  fire.position.set(2, 1.2, 10);
  g.add(fire);
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.DodecahedronGeometry(0.6, 0), mat('#8a7a6a')).translateX(2 + Math.cos(i * 0.9) * 2).translateY(0.2).translateZ(10 + Math.sin(i * 0.9) * 2));
  anim.push((clock) => fire.scale.set(1, 0.85 + Math.sin(clock * 9) * 0.15 + Math.sin(clock * 13) * 0.08, 1));
  return g;
}

// an open game drive truck, its rows of seats full of people with cameras. It drives toward +x
function truck(people = 5) {
  const g = new THREE.Group();
  g.userData.still = true; // (it drives about in one piece)
  const paint = mat('#5d6b43');
  const dark = mat('#23211e');
  g.add(mesh(new THREE.BoxGeometry(12, 2.2, 5), paint).translateY(3));
  g.add(mesh(new THREE.BoxGeometry(4, 1.5, 4.8), paint).translateX(4).translateY(4.6));
  g.add(mesh(new THREE.BoxGeometry(0.2, 1.7, 4.6), mat('#bcd3da', { rough: 0.1 })).translateX(1.9).translateY(5.9));
  for (const x of [-3.7, 3.7])
    for (const z of [-2.5, 2.5]) {
      const w = mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.9, 14), dark);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 1.35, z);
      g.add(w);
    }
  const tops = ['#f4ead2', '#c1703a', '#ffffff', '#3f6f8a', '#d9b23c'];
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(0.4, 2, 4.6), mat('#8a6442')).translateX(-0.4 - i * 2.2).translateY(5 + i * 0.5));
  for (let i = 0; i < people; i++) {
    const p = person(tops[i % 5], ['#5a3a26', '#d9a47e', '#8d5a3b'][i % 3]);
    p.scale.setScalar(0.85);
    p.position.set(1 - Math.floor(i / 2) * 2.2, 3.1 + Math.floor(i / 2) * 0.5, i % 2 ? 1.2 : -1.2);
    g.add(p);
  }
  for (const x of [1.7, -5.6]) for (const z of [-2.3, 2.3]) g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.4, 5), dark).translateX(x).translateY(6.4).translateZ(z));
  g.add(mesh(new THREE.BoxGeometry(8, 0.25, 5.2), mat('#c1a26a')).translateX(-2).translateY(9.1));
  return g;
}
// the truck out on a track: `size[0]` ft of it, there and back, a little dust behind
function gameDrive(h: Hole, d: Decor, anim: Anim) {
  const g = new THREE.Group();
  const t = truck();
  g.add(t);
  const puffs = Array.from({ length: 5 }, () => {
    const p = mesh(new THREE.SphereGeometry(1.6, 7, 5), new THREE.MeshStandardMaterial({ color: '#d9b083', transparent: true, opacity: 0.28, roughness: 1, depthWrite: false }), false);
    g.add(p);
    return p;
  });
  const len = d.size?.[0] ?? 200;
  const rot = d.rot ?? 0;
  const base = heightAt(h, d.x, d.y);
  const at = (x: number) => heightAt(h, d.x + x * Math.cos(rot), d.y + x * Math.sin(rot)) - base;
  anim.push((clock) => {
    const s = ((clock * 9) / len) % 2;
    const way = s < 1 ? 1 : -1;
    const x = (s < 1 ? s : 2 - s) * len - len / 2;
    t.position.set(x, at(x) + Math.abs(Math.sin(clock * 5)) * 0.08, 0);
    t.rotation.set(0, way > 0 ? 0 : Math.PI, Math.atan2(at(x + 5) - at(x - 5), 10) * way);
    puffs.forEach((p, i) => {
      const k = (clock * 0.7 + i / 5) % 1;
      p.position.set(x - way * (7 + k * 14), at(x) + 1 + k * 3, Math.sin(i * 4) * 1.5);
      p.scale.setScalar(0.5 + k * 1.8);
    });
  });
  return g;
}

// a hot air balloon, drifting high over the bush at the end of the day
function balloon(stripes: string[], anim: Anim, seed: number) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(20, 24, 16);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < 0) p.setXYZ(i, p.getX(i) * (1 + y * 0.018), y * 1.35, p.getZ(i) * (1 + y * 0.018));
    const a = (Math.atan2(p.getZ(i), p.getX(i)) / Math.PI + 1) * 6;
    const c = new THREE.Color(stripes[Math.floor(a) % stripes.length]);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  g.add(mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), false));
  g.add(mesh(new THREE.BoxGeometry(6, 4.4, 5), mat('#8a6442'), false).translateY(-36));
  for (const x of [-2.6, 2.6]) for (const z of [-2, 2]) g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 4), mat('#5a4a3a'), false).translateX(x).translateY(-29.5).translateZ(z));
  anim.push((clock) => (g.position.y = g.userData.y + Math.sin(clock * 0.09 + seed) * 14));
  return g;
}

// vultures, turning on a thermal
function vultures(n: number, anim: Anim) {
  const g = new THREE.Group();
  const birds = Array.from({ length: n }, (_, i) => {
    const b = new THREE.Group();
    const body = mesh(new THREE.CapsuleGeometry(0.7, 2.2, 3, 7), mat('#5a4a3c'), false);
    body.rotation.z = Math.PI / 2;
    b.add(body);
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.BoxGeometry(2.2, 0.12, 7), mat('#3a3029'), false);
      w.position.set(0, 0.5, s * 3.8);
      w.rotation.x = -s * 0.16;
      b.add(w);
    }
    g.add(b);
    return { b, r: 45 + i * 17, y: i * 13, v: 0.13 - i * 0.012 };
  });
  anim.push((clock) =>
    birds.forEach(({ b, r, y, v }, i) => {
      const a = clock * v + i * 1.9;
      b.position.set(Math.cos(a) * r, y + Math.sin(clock * 0.2 + i) * 4, Math.sin(a) * r);
      b.rotation.set(0.3, -a - Math.PI / 2, 0);
    }),
  );
  return g;
}

// the tee's warning, a yellow diamond on a post: what's crossing on this hole
function crossingSign(label: string) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 6, 6), mat('#6b4a30')).translateY(3));
  const board = mesh(new THREE.BoxGeometry(3.4, 3.4, 0.25), mat('#f2b52a'));
  board.rotation.z = Math.PI / 4;
  board.position.y = 6.4;
  g.add(board);
  const [a, b] = label.split('|');
  const tex = textTexture([{ text: a, font: `700 ${a.length > 8 ? 30 : 46}px Georgia, serif`, color: '#20180f', y: 50 }, { text: b ?? '', font: '600 34px Georgia, serif', color: '#20180f', y: 104 }], 256, 128, '#f2b52a');
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8 }));
  face.position.set(0, 6.4, 0.16);
  g.add(face);
  return g;
}

export const safari: Kit = {
  surface: { green: '#86cf5c', fairway: '#448f35', fringe: '#35762c', rough: '#867a4c', sand: '#ecd9ba', path: '#a5502f', rock: '#9a6a50' },
  floor: '#96583a',
  cliff: '#8f4c32',
  crest: '#8fa35a',
  // rivers brown and green after the rains
  lake: '#3f7f86',
  light: { sky: '#dcebf7', ground: '#7a5a44', hemi: 1.15, sunColor: '#fff0d6', sun: 3.1, fog: '#c3d6e4', near: 900, far: 3600, env: 1 },
  skyColors: ['#1f63b5', '#7fb4e0', '#dfeaf0'],
  sun: { color: '#fffaf0', at: [-1300, 640, -700], size: 52, glow: '#ffe6b8' },
  clouds: true,
  // dust and grass seed hanging in the light
  drift: { colors: ['#f2d49a', '#e8b880', '#fff0cc'], size: 0.16, fall: 0.25, count: 130 },
  rail: true,
  post(_h, p) {
    const seed = Math.abs(Math.round(p.x * 3 + p.y));
    if (p.look === 'acacia') return acacia(p.h, seed);
    if (p.look === 'baobab') return baobab(p.h, seed);
    if (p.look === 'thornbush') return thornbush(Math.max(0.7, p.r / 2.4), seed);
    if (p.look === 'termite' || p.look === 'rock') {
      const o = p.look === 'rock' ? koppie(p.h, seed) : termite(p.h, seed);
      o.userData.solid = true;
      return o;
    }
    return null;
  },
  mover(h, m: Mover, anim) {
    const seed = m.id.length * 5 + m.id.charCodeAt(m.id.length - 1);
    const place = (o: THREE.Object3D, p: V2, y: number, heading: number) => {
      o.position.set(p.x, y, -p.y);
      o.rotation.y = heading;
    };
    if (m.look === 'hippo') {
      const b = hippo(seed);
      const w = h.water.find((q) => inPoly(m.at(0).pos, q.poly));
      const level = w ? levelOf(w) : 0;
      anim.push((clock) => {
        const s = m.at(clock);
        const up = s.open ?? 1;
        place(b.g, s.pos, level - 2.6 + up * 2.2 + Math.sin(clock * 0.8 + seed) * 0.08, s.heading);
        b.idle(clock);
        // up it comes, and then a yawn
        const k = (clock * 0.07 + seed * 0.31) % 1;
        b.yawn(up > 0.95 && k > 0.8 ? Math.sin(((k - 0.8) / 0.2) * Math.PI) : 0);
      });
      return b.g;
    }
    const make = BEASTS[m.look];
    if (!make) return null;
    const b = tidy(make(seed));
    anim.push((clock) => {
      const s = m.at(clock);
      place(b.g, s.pos, heightAt(h, s.pos.x, s.pos.y), s.heading);
      b.walk(clock, m.pace ?? 0);
      b.idle(clock);
    });
    return b.g;
  },
  decor(h, d, anim) {
    const seed = Math.abs(Math.round(d.x + d.y));
    if (d.kind === 'beasts') return beasts(h, d, anim);
    if (d.kind === 'crocs') return crocPack(h, d, anim);
    if (d.kind === 'priderock') return prideRock(anim);
    if (d.kind === 'leopardrock') return leopardPerch(anim);
    if (d.kind === 'lodge') return lodge(anim);
    if (d.kind === 'sundowner') return sundowner(anim);
    if (d.kind === 'gamedrive') return gameDrive(h, d, anim);
    if (d.kind === 'crossing') return crossingSign(d.label ?? '');
    if (d.kind === 'baboon') return baboon(anim, seed);
    if (d.kind === 'ostrich') return ostrich(anim, seed);
    if (d.kind === 'koppie') return koppie(d.scale ?? 14, seed);
    if (d.kind === 'baobab') return baobab(d.scale ?? 36, seed);
    return null;
  },
  frame(h: Hole, root, anim, floor) {
    const rng = makeRng(`safari:${h.id}`);
    const { x0, y0, x1, y1 } = h.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const ground = (x: number, y: number) => Math.max(floor, heightAt(h, x, y));
    const wet = (x: number, y: number) => h.water.some((w) => inPoly({ x, y }, w.poly));
    const busy = (x: number, y: number, r: number) => h.decor.some((d) => Math.hypot(d.x - x, d.y - y) < r);
    // the bush all round the grounds: thorn trees thick near the fence and thinning out onto the plain
    const kinds: [THREE.Object3D, [number, number, number, number][]][] = [[acacia(30, 1), []], [acacia(25, 2), []], [acacia(21, 5), []], [thornbush(1.5, 1), []], [thornbush(1.2, 2), []]];
    for (let i = 0; i < 260; i++) {
      const side = Math.floor(rng.next() * 4);
      const t = rng.next();
      const off = 16 + rng.next() ** 1.7 * 420;
      const x = side === 0 ? x0 - off : side === 1 ? x1 + off : x0 - 300 + (x1 - x0 + 600) * t;
      const y = side === 2 ? y0 - off : side === 3 ? y1 + off : y0 - 300 + (y1 - y0 + 600) * t;
      if (wet(x, y) || busy(x, y, 42)) continue;
      const k = rng.next();
      kinds[k < 0.24 ? 0 : k < 0.44 ? 1 : k < 0.6 ? 2 : k < 0.8 ? 3 : 4][1].push([x, ground(x, y) - 0.4, -y, 0.8 + rng.next() * 0.5]);
    }
    for (const [shape, at] of kinds) if (at.length) root.add(grove(shape, at));
    // baobabs standing on their own, and heaps of granite
    for (let i = 0; i < 9; i++) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.max(x1 - x0, y1 - y0) / 2 + 60 + rng.next() * 260;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (wet(x, y) || busy(x, y, 60)) continue;
      const o = i % 3 === 0 ? baobab(38 + rng.next() * 12, i) : koppie(14 + rng.next() * 22, i + 3);
      o.userData.still = true;
      o.position.set(x, ground(x, y) - 0.6, -y);
      root.add(o);
    }
    // gold grass standing in the rough
    const tufts: V2[] = [];
    for (let i = 0; i < 2600 && tufts.length < 620; i++) {
      const p = spotIn(h, rng);
      if (p) tufts.push(p);
    }
    const grass = instanced(tussock(), tufts.length);
    const m = new THREE.Matrix4();
    tufts.forEach((p, i) => grass.setMatrixAt(i, compose(p.x, heightAt(h, p.x, p.y) - 0.1, -p.y, rng.next() * 6, 0.75 + rng.next() * 0.6, m)));
    grass.castShadow = false;
    root.add(grass);
    // the great herds, out on the plain either side
    const out = (n: number, r0: number, spread: number) => {
      const at: { x: number; y: number; z: number; rot: number; k: number }[] = [];
      const side = rng.next() < 0.5 ? -1 : 1;
      const c = { x: side < 0 ? x0 - r0 : x1 + r0, y: y0 + (y1 - y0) * (0.35 + rng.next() * 0.5) };
      const face = rng.next() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const p = { x: c.x + (rng.next() - 0.5) * spread, y: c.y + (rng.next() - 0.5) * spread * 1.6 };
        at.push({ x: p.x, y: ground(p.x, p.y), z: -p.y, rot: face + (rng.next() - 0.5) * 1.5, k: 0.85 + rng.next() * 0.25 });
      }
      return at;
    };
    root.add(herd('gnu', () => wildebeest(), out(38, 130, 170)), herd('zebra', () => zebra(), out(18, 90, 110)), herd('impala', () => impala(0, false), out(22, 60, 80)), herd('elephant', () => elephant(), out(6, 190, 90)), herd('giraffe', () => giraffe(), out(4, 120, 120)));
    // whatever wanders in: the smaller things, off the line of play
    const small: [string, number, number][] = [['warthog', 3, 14], ['impala', 5, 26], ['zebra', 3, 18]];
    for (const [label, n, wide] of small) {
      const p = spot(h, rng, 14);
      if (!p) continue;
      const o = beasts(h, { kind: 'beasts', label, x: p.x, y: p.y, size: [n, wide, 0] }, anim);
      o.position.set(p.x, heightAt(h, p.x, p.y), -p.y);
      root.add(o);
    }
    for (let i = 0; i < 2; i++) {
      const p = spot(h, rng, 10);
      if (!p) continue;
      const o = i ? baboon(anim, i) : ostrich(anim, i + 1);
      o.position.set(p.x, heightAt(h, p.x, p.y), -p.y);
      o.rotation.y = rng.next() * 6;
      root.add(o);
    }
    // up in the air: vultures over the far end, and two balloons on the evening
    const v = vultures(5, anim);
    v.position.set(h.cup.x + 60, heightAt(h, h.cup.x, h.cup.y) + 130, -(h.cup.y + 240));
    root.add(v);
    const way = Math.atan2(h.cup.x - h.tee.x, h.cup.y - h.tee.y);
    [[-0.34, 760, 210, ['#d8472f', '#f2b52a', '#f4ead2']], [0.3, 1150, 300, ['#2f6f8a', '#f4ead2', '#e07a3a']]].forEach(([a, r, y, c], i) => {
      const b = balloon(c as string[], anim, i * 3);
      b.userData.y = heightAt(h, h.tee.x, h.tee.y) + (y as number);
      b.position.set(h.tee.x + Math.sin(way + (a as number)) * (r as number), b.userData.y, -(h.tee.y + Math.cos(way + (a as number)) * (r as number)));
      root.add(b);
    });
    // the Drakensberg behind the green: green flanks under grey basalt, a flat top or two; low hills the rest of the way
    for (let i = 0; i < 9; i++) {
      const a = way + (i - 4) * 0.27;
      const r = 1900 + (i % 2) * 220;
      const tall = 330 + rng.next() * 190;
      const wide = 380 + rng.next() * 150;
      const o = mesh(new THREE.ConeGeometry(wide, tall, 8, 1), mat('#a07858'), false);
      o.position.set(cx + Math.sin(a) * r, floor + tall / 2 - 40, -(cy + Math.cos(a) * r));
      o.userData.peak = { h: tall, r: wide, seed: i + 21, rock: '#6f6f88', low: '#4f7a48', snow: 0, mesa: i % 5 === 1, base: -tall / 2 };
      root.add(o);
    }
    for (let i = 0; i < 9; i++) {
      const a = way + Math.PI + (i - 4) * 0.42;
      const tall = 90 + rng.next() * 90;
      const wide = 300 + rng.next() * 200;
      const r = 1500 + rng.next() * 300;
      const o = mesh(new THREE.ConeGeometry(wide, tall, 8, 1), mat('#9a8a58'), false);
      o.position.set(cx + Math.sin(a) * r, floor + tall / 2 - 16, -(cy + Math.cos(a) * r));
      o.userData.peak = { h: tall, r: wide, seed: i + 41, rock: '#8a7068', low: '#5f7d48', snow: 0, base: -tall / 2 };
      root.add(o);
    }
  },
};

// somewhere in the rough for a tuft of long grass
function spotIn(h: Hole, rng: { next: () => number }): V2 | null {
  const { x0, y0, x1, y1 } = h.bounds;
  const p = { x: x0 + rng.next() * (x1 - x0), y: y0 + rng.next() * (y1 - y0) };
  if (!inPoly(p, h.border) || h.water.some((w) => inPoly(p, w.poly)) || Math.hypot(p.x - h.tee.x, p.y - h.tee.y) < 26) return null;
  for (const r of h.regions) for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) if (inPoly({ x: p.x + dx, y: p.y + dy }, r.poly)) return null;
  return p;
}
