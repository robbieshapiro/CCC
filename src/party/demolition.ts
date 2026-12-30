// Demolition (Party Night, Robbie, Dec 30, 2026: "our chance to mess up Reginald's stuff, animate the hell out of
// this"). His furniture is out on the lawn while the carpets are cleaned. Five balls, pulled back like a slingshot, and
// every last thing he owns can be broken. Rigid bodies are cannon-es; the shards, dust and fireworks are only drawn.
// Everything is laid out from the date, so everyone gets the same lawn.
import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { sfx } from '../fx/sound';
import { Golfer } from '../golf3d/golfer';
import type { ClubId } from '../golf3d/clubs';
import { makeRng } from '../seed';
import { TURNS, type Turn } from './acts';
import type { Booth, Game } from './golf';
import { demoScore } from './night';
import { HOST_SPEC } from './stage';

export const BALLS = 5;
type Kind = 'china' | 'glass' | 'wood' | 'stone' | 'canvas' | 'boom' | 'pane';
type Thing = {
  name: string;
  worth: number;
  kind: Kind;
  hp: number;
  colors: string[];
  body: CANNON.Body;
  mesh: THREE.Object3D;
  size: THREE.Vector3;
  gone: boolean;
  hangs?: boolean;
  line?: string;
};
type Make = { name: string; worth: number; kind: Kind; hp: number; mass: number; size: [number, number, number]; at: [number, number, number]; mesh: THREE.Object3D; colors: string[]; line?: string; rot?: number; hangs?: boolean };

const G = 32;
const R = 0.52;
const TEE = new THREE.Vector3(0, 0.62, 0);
const SHOTS: { id: string; name: string; club: ClubId; up: number; lo: number; hi: number }[] = [
  { id: 'drive', name: 'Drive', club: 'driver', up: 9, lo: 48, hi: 98 },
  { id: 'iron', name: 'Iron', club: 'shortiron', up: 25, lo: 30, hi: 58 },
  { id: 'lob', name: 'Lob', club: 'wedge', up: 50, lo: 24, hi: 47 },
];
const START = ['Those are antiques. All of them.', 'Kindly aim somewhere else.', 'Mother is watching from the portrait.'];
const SMALL = ['Not the good china!', 'That was a wedding present!', 'I was USING that!', 'Do you know what that COST?', 'Oh, you absolute hooligans.', 'Somebody fetch a broom!'];
const MISS = ['Ha! Missed.', 'Quite right. Leave it alone.', 'Is that it? Splendid.'];

export function demolition(b: Booth): Game {
  const game = new Demolition(b);
  return { engine: null, tick: () => game.tick(), destroy: () => game.destroy() };
}

class Demolition {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  private world = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0) });
  private things: Thing[] = [];
  private byBody = new Map<number, Thing>();
  private ball: { body: CANNON.Body; mesh: THREE.Mesh } | null = null;
  private teed: THREE.Mesh;
  private me: Golfer;
  private host = new Golfer(HOST_SPEC);
  private turn: Turn = 'stand';
  private turnAt = 0;
  private turnUntil = 0;
  private walk: { from: number; to: number; t: number; dur: number } | null = null;
  private shotAt = 0; // when this ball was struck
  private hits = 0; // what this ball has broken
  private bill = 0;
  private shown = 0;
  private left = BALLS;
  private club = 1;
  private aim = 0; // radians, right is more
  private power = 0;
  private drag: { x: number; y: number; id: number } | null = null;
  private state: 'aim' | 'swing' | 'fly' | 'done' = 'aim';
  private slow = 0;
  private shake = 0;
  private clock = 0;
  private dots: THREE.InstancedMesh;
  private shards: THREE.InstancedMesh;
  private bits: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Vector3; s: THREE.Vector3; life: number }[] = [];
  private nextBit = 0;
  private puffs: { s: THREE.Sprite; v: THREE.Vector3; life: number; grow: number }[] = [];
  private sparks: { pts: THREE.Points; v: Float32Array; life: number }[] = [];
  private smoke: THREE.Texture;
  private breaking: { t: Thing; v: number }[] = [];
  private booms: { at: THREE.Vector3; t: number }[] = [];
  private eye = new THREE.Vector3(0, 7, 14);
  private look = new THREE.Vector3(0, 5, -26);
  private raf = 0;
  private last = performance.now();
  private bin: { dispose(): void }[] = [];
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  private ui: HTMLElement;
  private lineAt = 0;
  private timers: number[] = [];
  private onResize = () => this.resize();

  constructor(private b: Booth) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    b.el.appendChild(this.renderer.domElement);
    this.smoke = this.tex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    });

    this.world.allowSleep = true;
    (this.world.solver as CANNON.GSSolver).iterations = 14;
    this.world.defaultContactMaterial.friction = 0.5;
    this.world.defaultContactMaterial.restitution = 0.12;
    const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(ground);
    // the rug is solid too: everything stands on it
    const under = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(18, 0.5, 6.5)) });
    under.position.set(0, -0.4, -28);
    this.world.addBody(under);

    this.lawn();
    this.furniture();
    this.dots = this.arcDots();
    this.shards = this.shardPool();

    this.teed = this.ballMesh();
    this.teed.position.copy(TEE);
    this.scene.add(this.teed);
    this.me = new Golfer(b.me.spec);
    this.me.group.rotation.y = Math.PI / 2;
    this.me.group.position.set(-3.1, 0, 0);
    this.me.setPose('address');
    this.me.holdClub(SHOTS[1].club);
    this.host.holdClub(null);
    this.host.showBag(false);
    this.host.group.position.set(13, 0, -20);
    for (const g of [this.me, this.host]) {
      g.group.traverse((o) => (o.castShadow = true));
      this.scene.add(g.group);
    }
    this.ui = this.hud();
    this.play('stand', 0);
    window.addEventListener('resize', this.onResize);
    this.resize();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(loop);
    if (import.meta.env.DEV) Object.assign(window, { __demo: this });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener('resize', this.onResize);
    this.me.dispose();
    this.host.dispose();
    this.scene.remove(this.me.group, this.host.group);
    this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.bin.forEach((x) => x.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.ui.remove();
  }

  // ---------- drawing helpers ----------
  private tex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(cv.getContext('2d')!);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    this.bin.push(t);
    return t;
  }
  private mat(color: string, o: THREE.MeshStandardMaterialParameters = {}) {
    const key = color + JSON.stringify({ ...o, map: o.map?.id });
    const had = this.mats.get(key);
    if (had) return had;
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
    this.mats.set(key, m);
    this.bin.push(m);
    return m;
  }
  private china = (map?: THREE.Texture) => this.mat('#f8f8f2', { roughness: 0.16, metalness: 0.05, map });
  private gold = () => this.mat('#e0ae3f', { metalness: 0.8, roughness: 0.28 });
  private crystal = () => this.mat('#dff3ff', { roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.55 });
  private box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    k.position.set(x, y, z);
    k.castShadow = k.receiveShadow = true;
    return k;
  }
  private turned(pts: [number, number][], m: THREE.Material, seg = 28) {
    const k = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m);
    k.castShadow = k.receiveShadow = true;
    return k;
  }

  // ---------- the lawn, the clubhouse and the night ----------
  private lawn() {
    const s = this.scene;
    const sky = this.tex(8, 512, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 512);
      for (const [k, c] of [[0, '#101a4a'], [0.14, '#3a3484'], [0.27, '#a5559a'], [0.36, '#f0916b'], [1, '#ffd08a']] as const) g.addColorStop(k, c);
      x.fillStyle = g;
      x.fillRect(0, 0, 8, 512);
    });
    s.background = sky;
    s.fog = new THREE.Fog('#7d5688', 90, 230);
    s.add(new THREE.HemisphereLight('#ffd9c4', '#2f5a3c', 1.5));
    const sun = new THREE.DirectionalLight('#ffe2b8', 2.7);
    sun.position.set(-22, 34, 20);
    sun.target.position.set(0, 0, -22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 30, bottom: -22, near: 5, far: 100 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.06;
    s.add(sun, sun.target);
    const grass = this.tex(512, 512, (x) => {
      for (let i = 0; i < 8; i++) {
        x.fillStyle = i % 2 ? '#3f8f45' : '#4ea552';
        x.fillRect(i * 64, 0, 64, 512);
      }
      const rng = makeRng('party-lawn');
      for (let i = 0; i < 9000; i++) {
        x.fillStyle = rng.next() < 0.5 ? 'rgba(20,70,25,0.16)' : 'rgba(190,240,150,0.12)';
        x.fillRect(rng.next() * 512, rng.next() * 512, 1.5, 4);
      }
    });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(7, 7);
    grass.anisotropy = 8;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), this.mat('#ffffff', { map: grass, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    s.add(ground);
    // the rug he had them put it all on
    const rug = this.tex(512, 256, (x) => {
      x.fillStyle = '#7a1628';
      x.fillRect(0, 0, 512, 256);
      x.strokeStyle = '#e8bd52';
      x.lineWidth = 10;
      x.strokeRect(16, 16, 480, 224);
      x.lineWidth = 3;
      x.strokeRect(34, 34, 444, 188);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
        x.fillStyle = (i + j) % 2 ? '#e8bd52' : '#2f5d8c';
        x.beginPath();
        x.ellipse(64 + i * 48, 62 + j * 44, 11, 15, 0, 0, 7);
        x.fill();
      }
    });
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(36, 0.1, 13), this.mat('#ffffff', { map: rug, roughness: 0.95 }));
    carpet.position.set(0, 0.05, -28);
    carpet.receiveShadow = true;
    s.add(carpet);

    // the clubhouse, with every window lit and in range of a lob
    const wall = this.mat('#efe6d2', { roughness: 0.85 });
    const trim = this.mat('#ffffff', { roughness: 0.6 });
    const roof = this.mat('#3d4a57', { roughness: 0.8 });
    s.add(this.box(64, 20, 8, wall, 0, 10, -62));
    const gable = new THREE.Shape([new THREE.Vector2(-12, 0), new THREE.Vector2(12, 0), new THREE.Vector2(0, 8)]);
    const front = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: 5, bevelEnabled: false }), trim);
    front.position.set(0, 20, -59.5);
    const eaves = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 9, 11, 4, 1), roof);
    eaves.scale.set(5.4, 0.8, 1);
    eaves.rotation.y = 0;
    eaves.position.set(0, 24.4, -63);
    s.add(front, eaves);
    for (const x of [-9.5, -3.4, 3.4, 9.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1, 20, 20), trim);
      col.position.set(x, 10, -56);
      s.add(col);
    }
    s.add(this.box(24, 1.2, 6, trim, 0, 20, -57), this.box(4.4, 9, 0.6, this.mat('#1f4d38'), 0, 4.5, -57.8));
    const sign = this.tex(512, 128, (x) => {
      x.fillStyle = '#163b2c';
      x.fillRect(0, 0, 512, 128);
      x.fillStyle = '#f0c869';
      x.textAlign = 'center';
      x.font = '700 54px Georgia, serif';
      x.fillText('Claude Country Club', 256, 82);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2), new THREE.MeshBasicMaterial({ map: sign, fog: false }));
    plate.position.set(0, 23, -54.4);
    s.add(plate);
    for (const x of [-29, -23.5, -18, 18, 23.5, 29]) for (const y of [5, 14.5]) {
      const m = new THREE.Group();
      m.add(this.box(3.6, 4.8, 0.3, trim), this.box(3, 4.2, 0.4, this.mat('#ffdf94', { emissive: '#ffc04d', emissiveIntensity: 0.85 })), this.box(0.18, 4.2, 0.5, trim), this.box(3, 0.18, 0.5, trim));
      this.add({ name: 'A window', worth: 750, kind: 'pane', hp: 5, mass: 0, size: [3.6, 4.8, 0.4], at: [x, y, -57.8], mesh: m, colors: ['#ffe9b0', '#dff3ff', '#ffffff'], line: 'The windows? The WINDOWS?' });
    }
    const wallBody = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(32, 10, 4)) });
    wallBody.position.set(0, 10, -62.1);
    this.world.addBody(wallBody);
    // hedges, trees, and bulbs strung over the lawn
    const hedge = this.mat('#2c6a37', { roughness: 0.95 });
    for (const x of [-33, 33]) s.add(this.box(16, 4, 3.5, hedge, x, 2, -50));
    for (const [x, z, k] of [[-32, -40, 1.2], [34, -38, 1.35], [-42, -58, 1.6], [45, -60, 1.7], [-27, -52, 0.8]]) {
      const t = new THREE.Group();
      t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 7, 8), this.mat('#6a4a30')));
      t.children[0].position.y = 3.5;
      for (const [dx, dy, dz, r] of [[0, 10, 0, 4.4], [2.6, 8.4, 1, 3], [-2.6, 8.8, -0.6, 3.2], [0.4, 12.6, 0.8, 3]]) {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), this.mat('#3c8246', { roughness: 0.95 }));
        leaf.position.set(dx, dy, dz);
        leaf.castShadow = true;
        t.add(leaf);
      }
      t.scale.setScalar(k);
      t.position.set(x, 0, z);
      s.add(t);
    }
    const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe6a0', toneMapped: false, fog: false }), 54);
    const m4 = new THREE.Matrix4();
    for (let r = 0; r < 3; r++) {
      const z = -40 + r * 9;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 18; i++) {
        const k = i / 17;
        const v = new THREE.Vector3(-26 + 52 * k, 21 - 4.5 * 4 * k * (1 - k), z);
        pts.push(v);
        bulb.setMatrixAt(r * 18 + i, m4.makeTranslation(v.x, v.y - 0.35, v.z));
      }
      s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2a2233' })));
      for (const x of [-26, 26]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 21, 8), this.mat('#2a2233'));
        pole.position.set(x, 10.5, z);
        s.add(pole);
      }
    }
    s.add(bulb);
    // his sign, for all the good it'll do
    const no = this.tex(512, 300, (x) => {
      x.fillStyle = '#fbf4df';
      x.fillRect(0, 0, 512, 300);
      x.strokeStyle = '#163b2c';
      x.lineWidth = 12;
      x.strokeRect(12, 12, 488, 276);
      x.fillStyle = '#163b2c';
      x.textAlign = 'center';
      x.font = '700 50px Georgia, serif';
      x.fillText('Property of Reginald', 256, 96);
      x.fillStyle = '#b3202e';
      x.font = '800 74px Georgia, serif';
      x.fillText('DO NOT', 256, 180);
      x.fillText('TOUCH', 256, 256);
    });
    const post = new THREE.Group();
    const card = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.7, 0.16), this.mat('#ffffff', { map: no, roughness: 0.8 }));
    card.position.y = 3.2;
    post.add(card, this.box(0.3, 3.4, 0.2, this.mat('#7a5230'), 0, 1.4, -0.12));
    this.add({ name: 'The sign', worth: 100, kind: 'wood', hp: 5, mass: 1.2, size: [4.6, 4.5, 0.4], at: [-11.5, 2.25, -19.5], mesh: shift(post, -2.25), colors: ['#fbf4df', '#7a5230'], line: 'Can none of you READ?', rot: 0.18 });
  }

  // ---------- everything he owns ----------
  private add(m: Make) {
    const body = new CANNON.Body({ mass: m.mass, shape: new CANNON.Box(new CANNON.Vec3(m.size[0] / 2, m.size[1] / 2, m.size[2] / 2)), linearDamping: 0.02, angularDamping: 0.12 });
    body.position.set(...m.at);
    if (m.rot) body.quaternion.setFromEuler(0, m.rot, 0);
    if (m.hangs) body.type = CANNON.Body.STATIC;
    body.allowSleep = true;
    body.sleepSpeedLimit = 0.35;
    body.sleepTimeLimit = 0.4;
    this.world.addBody(body);
    if (m.mass) body.sleep();
    const t: Thing = { ...m, body, size: new THREE.Vector3(...m.size), gone: false };
    m.mesh.position.set(...m.at);
    m.mesh.quaternion.copy(body.quaternion as unknown as THREE.Quaternion);
    this.scene.add(m.mesh);
    this.things.push(t);
    this.byBody.set(body.id, t);
    body.addEventListener('collide', (e: { body: CANNON.Body; contact: CANNON.ContactEquation }) => {
      if (t.gone || !this.shotAt) return;
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
      const other = e.body.mass || 99;
      if (v > 2.2) this.breaking.push({ t, v: v * Math.min(1.5, Math.sqrt(other / Math.max(0.3, m.mass || 1.4))) });
    });
    return t;
  }

  private furniture() {
    const rng = makeRng(`party:${this.b.day}:lawn`);
    // three sets, in any order, side by side with nothing touching; each says how far it reaches left and right
    const units: [(x: number, z: number) => void, number, number][] = [[this.tea, 4.7, 4.7], [this.party, 4.8, 4.8], [this.music, 6.7, 5.2]];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    // the fireworks for New Year's Eve, put down somewhere sensible: in one of the two gaps
    const gap = Math.floor(rng.next() * 2);
    const at = [0, -27.6];
    let x = -17.3;
    units.forEach(([unit, l, r], i) => {
      unit.call(this, x + l, -28);
      x += l + r;
      if (i === gap) at[0] = x + 1.6;
      x += i === gap ? 3.2 : 0.3;
    });
    const crate = this.tex(256, 256, (x) => {
      x.fillStyle = '#c0282f';
      x.fillRect(0, 0, 256, 256);
      x.strokeStyle = '#ffd257';
      x.lineWidth = 16;
      x.strokeRect(14, 14, 228, 228);
      x.textAlign = 'center';
      x.font = '92px system-ui, "Apple Color Emoji", "Noto Color Emoji"';
      x.fillText('🎆', 128, 122);
      x.fillStyle = '#ffd257';
      x.font = '800 38px Georgia, serif';
      x.fillText('FIREWORKS', 128, 190);
    });
    const c = new THREE.Group();
    c.add(this.box(2.6, 2.4, 2.6, this.mat('#ffffff', { map: crate })));
    for (const [x, z] of [[-0.6, -0.4], [0.5, 0.3], [0, -0.5], [-0.3, 0.5]]) {
      const rocket = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 12), this.mat('#3f7de0'));
      rocket.position.set(x, 1.5, z);
      c.add(rocket);
    }
    this.add({ name: 'The fireworks', worth: 1500, kind: 'boom', hp: 7, mass: 2.5, size: [2.6, 2.4, 2.6], at: [at[0], 1.3, at[1]], mesh: c, colors: ['#c0282f', '#ffd257'], line: 'NOT THE FIREWORKS!' });
  }

  private table(x: number, z: number, y: number, w: number, d: number, tall: number) {
    const oak = this.mat('#7b4a26', { roughness: 0.5 });
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.add(this.box(0.55, tall, d * 0.86, oak), this.box(0.8, 0.25, d * 0.95, oak, 0, -tall / 2 + 0.12));
      this.add({ name: 'A table leg', worth: 100, kind: 'wood', hp: 30, mass: 2.4, size: [0.7, tall, d * 0.9], at: [x + s * (w / 2 - 0.7), y + tall / 2, z], mesh: leg, colors: ['#7b4a26', '#5d3518'] });
    }
    this.add({ name: 'A table top', worth: 250, kind: 'wood', hp: 34, mass: 3, size: [w, 0.45, d], at: [x, y + tall + 0.225, z], mesh: this.box(w, 0.45, d, oak), colors: ['#8a5a30', '#5d3518'] });
    return y + tall + 0.45;
  }

  private vase(x: number, y: number, z: number, k: number, blue: boolean) {
    const map = this.tex(256, 256, (c) => {
      c.fillStyle = blue ? '#f7f8fb' : '#c33a2c';
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = blue ? '#2450a8' : '#f2c14e';
      c.fillStyle = c.strokeStyle;
      c.lineWidth = 7;
      for (const v of [22, 60, 190, 232]) {
        c.beginPath();
        c.moveTo(0, v);
        c.lineTo(256, v);
        c.stroke();
      }
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(21 + i * 43, 124, 17, 0, 5);
        c.stroke();
        c.beginPath();
        c.arc(21 + i * 43, 124, 6, 0, 7);
        c.fill();
      }
    });
    const h = 3.1 * k;
    const m = this.turned([[0, 0], [0.55, 0], [0.62, 0.15], [1.02, 1.1], [1.05, 1.6], [0.7, 2.3], [0.42, 2.6], [0.62, 3.08], [0.5, 3.1], [0.3, 2.7]].map(([a, c]) => [a * k, c * k]), this.china(map));
    this.add({ name: 'A Ming vase', worth: 4000, kind: 'china', hp: 7, mass: 0.9, size: [1.7 * k, h, 1.7 * k], at: [x, y + h / 2, z], mesh: shift(m, -h / 2), colors: blue ? ['#ffffff', '#2450a8', '#e6ecf8'] : ['#c33a2c', '#f2c14e', '#ffffff'], line: 'NOT THE MING!' });
  }

  // his china: a table of plates and tea, with a shelf of Ming over it
  private tea(x: number, z: number) {
    let y = this.table(x, z, 0.1, 9.3, 4, 3);
    for (const dx of [-2.12, 2.12]) {
      const stack = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const p = this.turned([[0, 0], [0.5, 0], [0.98, 0.16], [0.95, 0.2], [0.5, 0.06], [0, 0.05]], this.mat(i % 2 ? '#f8f8f2' : '#dfe9f7', { roughness: 0.18 }));
        p.position.y = i * 0.2 - 0.6;
        stack.add(p);
      }
      this.add({ name: 'The dinner service', worth: 1200, kind: 'china', hp: 5, mass: 1, size: [1.9, 1.2, 1.9], at: [x + dx, y + 0.6, z + 0.6], mesh: stack, colors: ['#f8f8f2', '#dfe9f7', '#bcd0ee'], line: 'Service for twelve! It was service for TWELVE!' });
    }
    const pot = new THREE.Group();
    const rose = this.china();
    pot.add(this.turned([[0, 0], [0.5, 0], [0.95, 0.5], [0.9, 1], [0.45, 1.35], [0.12, 1.4], [0.16, 1.6], [0, 1.66]], rose));
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 1, 12), rose);
    spout.position.set(1.05, 0.85, 0);
    spout.rotation.z = -0.8;
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 20), rose);
    grip.position.set(-0.98, 0.78, 0);
    pot.add(spout, grip);
    this.add({ name: 'The teapot', worth: 800, kind: 'china', hp: 4, mass: 0.6, size: [2, 1.6, 1.7], at: [x, y + 0.8, z + 0.7], mesh: shift(pot, -0.8), colors: ['#f8f8f2', '#f3b7c4'], line: 'There was tea in that!' });
    y = this.table(x, z - 0.4, y, 8.5, 2.4, 2.7);
    this.vase(x - 2.6, y, z - 0.4, 0.9, true);
    this.vase(x, y, z - 0.4, 1.15, false);
    this.vase(x + 2.6, y, z - 0.4, 0.9, true);
  }

  // his supper: a tower of champagne under the chandelier
  private party(x: number, z: number) {
    const iron = this.mat('#3a3140', { metalness: 0.5, roughness: 0.4 });
    for (const s of [-1, 1]) {
      const post = this.box(0.5, 15.5, 0.5, iron, x + s * 4.3, 7.75, z - 2.1);
      this.scene.add(post);
      const pb = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(0.25, 7.75, 0.25)) });
      pb.position.set(x + s * 4.3, 7.75, z - 2.1);
      this.world.addBody(pb);
    }
    this.scene.add(this.box(9.1, 0.5, 0.5, iron, x, 15.5, z - 2.1), this.box(0.4, 0.4, 2.3, iron, x, 15.5, z - 1.1));
    const lamp = new THREE.Group();
    const gold = this.gold();
    lamp.add(this.turned([[0, 0.5], [0.3, 0.4], [0.5, 0], [0.25, -0.5], [0, -0.8]], gold));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 6, 16, Math.PI), gold);
      arm.position.set(Math.cos(a) * 0.95, -0.1, Math.sin(a) * 0.95);
      arm.rotation.set(Math.PI, -a, 0, 'YXZ');
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), this.mat('#fff2c4', { emissive: '#ffcf66', emissiveIntensity: 1.6 }));
      flame.position.set(Math.cos(a) * 1.8, 0.25, Math.sin(a) * 1.8);
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), this.crystal());
      drop.scale.y = 1.8;
      drop.position.set(Math.cos(a) * 1.35, -1.1, Math.sin(a) * 1.35);
      lamp.add(arm, flame, drop);
    }
    const chain = this.box(0.1, 2.6, 0.1, gold, 0, 1.8, 0);
    lamp.add(chain);
    this.add({ name: 'The chandelier', worth: 9000, kind: 'glass', hp: 13, mass: 7, size: [4, 2.2, 4], at: [x, 12.5, z], mesh: lamp, colors: ['#dff3ff', '#ffffff', '#e0ae3f', '#ffcf66'], line: 'My CHANDELIER!', hangs: true });
    const cloth = new THREE.Group();
    cloth.add(this.turned([[2.7, -1.5], [2.45, -0.4], [2.5, 1.45], [2.4, 1.5], [0, 1.5]], this.mat('#fbf6ea', { roughness: 0.9 }), 40));
    this.add({ name: 'The supper table', worth: 400, kind: 'wood', hp: 30, mass: 8, size: [4.7, 3, 4.7], at: [x, 1.6, z], mesh: cloth, colors: ['#fbf6ea', '#8a5a30'] });
    // three tiers of coupes, nine, four and one
    const glass = this.crystal();
    const wine = this.mat('#f7d36b', { emissive: '#c98a1c', emissiveIntensity: 0.25, roughness: 0.2 });
    let y = 3.1;
    for (const n of [3, 2, 1]) {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const g = new THREE.Group();
        g.add(this.turned([[0, 0], [0.38, 0.02], [0.06, 0.1], [0.06, 0.62], [0.5, 0.95], [0.55, 1.2]], glass, 16));
        const top = new THREE.Mesh(new THREE.CircleGeometry(0.48, 16), wine);
        top.rotation.x = -Math.PI / 2;
        top.position.y = 1.06;
        g.add(top);
        this.add({ name: 'Champagne', worth: 250, kind: 'glass', hp: 3, mass: 0.35, size: [1.08, 1.2, 1.08], at: [x + (i - (n - 1) / 2) * 1.12, y + 0.6, z + (j - (n - 1) / 2) * 1.12], mesh: shift(g, -0.6), colors: ['#dff3ff', '#f7d36b', '#ffffff'], line: 'That was the ninety-six!' });
      }
      y += 1.2;
    }
  }

  // his parlour: the piano, his grandfather on top of it, the clock and his own portrait
  private music(x: number, z: number) {
    const black = this.mat('#15131a', { roughness: 0.14, metalness: 0.25 });
    const p = new THREE.Group();
    p.add(this.box(5.4, 3.9, 1.9, black, 0, 0, -0.5), this.box(5.4, 0.5, 3, black, 0, -0.15, 0.05), this.box(0.5, 1.7, 0.5, black, -2.3, -1.1, 1.2), this.box(0.5, 1.7, 0.5, black, 2.3, -1.1, 1.2), this.box(4.8, 0.14, 0.75, this.mat('#fbfaf3', { roughness: 0.25 }), 0, 0.16, 1.05));
    for (let i = 0; i < 24; i++) if (![2, 6].includes(i % 7)) p.add(this.box(0.12, 0.12, 0.45, black, -2.25 + i * 0.195, 0.28, 0.92));
    p.add(this.box(1.6, 1, 0.1, this.mat('#fffdf3'), 0, 1, 0.62));
    this.add({ name: 'The piano', worth: 12000, kind: 'wood', hp: 58, mass: 14, size: [5.4, 3.9, 3], at: [x, 2.05, z], mesh: p, colors: ['#15131a', '#fbfaf3', '#8a5a30', '#e0ae3f'], line: 'The STEINWAY!' });
    // his grandfather, in marble
    const stone = this.mat('#ece9e2', { roughness: 0.35 });
    const bust = new THREE.Group();
    bust.add(this.turned([[0, 0], [0.8, 0], [0.8, 0.2], [0.5, 0.35], [0.45, 0.6], [0, 0.6]], stone));
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), stone);
    chest.scale.set(1.1, 0.7, 0.65);
    chest.position.y = 1.1;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), stone);
    head.scale.set(0.9, 1.15, 1);
    head.position.y = 2.2;
    const hat = this.turned([[0, 1.1], [0.52, 1.1], [0.54, 0.08], [0.85, 0.02], [0.85, -0.04], [0, 0]], stone);
    hat.position.y = 2.68;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), stone);
    nose.position.set(0, 2.15, 0.62);
    for (const s of [-1, 1]) {
      const tash = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), stone);
      tash.scale.set(1.5, 0.6, 0.7);
      tash.position.set(s * 0.22, 1.96, 0.55);
      bust.add(tash);
    }
    bust.add(chest, head, hat, nose);
    this.add({ name: 'Grandfather', worth: 6000, kind: 'stone', hp: 13, mass: 3, size: [1.7, 3.7, 1.4], at: [x - 1.4, 4 + 1.85, z - 0.5], mesh: shift(bust, -1.85), colors: ['#ece9e2', '#d6d1c6', '#ffffff'], line: 'GRANDFATHER!' });
    this.vase(x + 1.6, 4, z - 0.5, 0.85, true);
    // the longcase clock
    const wood = this.mat('#5c2f17', { roughness: 0.4 });
    const face = this.tex(128, 128, (c) => {
      c.fillStyle = '#fbf4df';
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = '#2b1a10';
      for (let i = 0; i < 12; i++) c.fillRect(62 + Math.sin((i / 6) * Math.PI) * 50, 60 + Math.cos((i / 6) * Math.PI) * 50, 5, 8);
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(64, 24);
      c.lineTo(64, 64);
      c.lineTo(36, 64);
      c.stroke();
    });
    const clock = new THREE.Group();
    clock.add(this.box(2.2, 1.6, 1.4, wood, 0, -3.5), this.box(1.6, 3.8, 1.1, wood, 0, -0.9), this.box(2.2, 2.2, 1.4, wood, 0, 2.1), this.box(1, 3, 0.1, this.mat('#26150b'), 0, -0.9, 0.56));
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28), this.mat('#ffffff', { map: face }));
    dial.position.set(0, 2.1, 0.72);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), this.gold());
    bob.rotation.x = Math.PI / 2;
    bob.position.set(0, -1.7, 0.66);
    const crest = this.turned([[0, 1], [0.16, 0.7], [0.3, 0.4], [1.1, 0]], wood, 4);
    crest.rotation.y = Math.PI / 4;
    crest.position.y = 3.2;
    clock.add(dial, bob, crest);
    this.add({ name: 'The grandfather clock', worth: 7500, kind: 'wood', hp: 22, mass: 4.5, size: [2.2, 8.6, 1.4], at: [x + 4, 4.4, z - 0.6], mesh: clock, colors: ['#5c2f17', '#7b4a26', '#e0ae3f', '#fbf4df'], line: 'It’s been in the family since 1780!' });
    // himself, in oils
    const oils = this.tex(256, 320, (c) => {
      const g = c.createRadialGradient(128, 130, 20, 128, 160, 200);
      g.addColorStop(0, '#6b4a2a');
      g.addColorStop(1, '#20130b');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 320);
      c.fillStyle = '#6a1626';
      c.beginPath();
      c.ellipse(128, 320, 104, 110, 0, 0, 7);
      c.fill();
      c.fillStyle = '#f4f1e8';
      c.beginPath();
      c.moveTo(100, 218);
      c.lineTo(156, 218);
      c.lineTo(128, 300);
      c.fill();
      c.fillStyle = '#e6b590';
      c.beginPath();
      c.ellipse(128, 160, 44, 56, 0, 0, 7);
      c.fill();
      c.fillStyle = '#121016';
      c.fillRect(88, 36, 80, 74);
      c.fillRect(68, 104, 120, 11);
      c.fillStyle = '#e9e6df';
      c.beginPath();
      c.ellipse(108, 184, 22, 8, -0.3, 0, 7);
      c.ellipse(148, 184, 22, 8, 0.3, 0, 7);
      c.fill();
      c.fillStyle = '#1b1410';
      c.beginPath();
      c.arc(111, 150, 5, 0, 7);
      c.arc(146, 150, 5, 0, 7);
      c.fill();
      c.strokeStyle = '#e0ae3f';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(146, 150, 15, 0, 7);
      c.stroke();
    });
    const art = new THREE.Group();
    art.add(this.box(3.7, 4.5, 0.35, this.gold()), this.box(3, 3.8, 0.1, this.mat('#ffffff', { map: oils, roughness: 0.7 }), 0, 0, 0.18), this.box(0.3, 2.4, 0.3, wood, -1.3, -3.2, 0), this.box(0.3, 2.4, 0.3, wood, 1.3, -3.2, 0));
    this.add({ name: 'His portrait', worth: 5500, kind: 'canvas', hp: 10, mass: 1.6, size: [3.7, 6.7, 1.1], at: [x - 4.75, 3.45, z + 0.4], mesh: shift(art, 1.1), colors: ['#e0ae3f', '#6a1626', '#e6b590', '#20130b'], line: 'My FACE!', });
  }

  // ---------- the ball, the aim and its dots ----------
  private ballMesh() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), this.mat('#ffffff', { roughness: 0.32 }));
    m.castShadow = true;
    return m;
  }
  private arcDots() {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.92, fog: false }), 13);
    m.frustumCulled = false;
    m.visible = false;
    this.scene.add(m);
    return m;
  }
  private velocity() {
    const s = SHOTS[this.club];
    const v = s.lo + (s.hi - s.lo) * this.power;
    const up = (s.up * Math.PI) / 180;
    return new THREE.Vector3(Math.sin(this.aim) * Math.cos(up) * v, Math.sin(up) * v, -Math.cos(this.aim) * Math.cos(up) * v);
  }
  private drawDots() {
    this.dots.visible = this.state === 'aim' && !!this.drag && this.power > 0.04;
    if (!this.dots.visible) return;
    const v = this.velocity();
    // the first part of the flight only: the rest is judgement
    const reach = 15 / Math.max(6, Math.hypot(v.x, v.z));
    const m = new THREE.Matrix4();
    for (let i = 0; i < 13; i++) {
      const t = ((i + 1) / 13) * reach;
      const k = 1 - i / 18;
      m.makeScale(k, k, k).setPosition(TEE.x + v.x * t, Math.max(0.2, TEE.y + v.y * t - (G / 2) * t * t), TEE.z + v.z * t);
      this.dots.setMatrixAt(i, m);
    }
    this.dots.instanceMatrix.needsUpdate = true;
  }

  private hud() {
    const d = document.createElement('div');
    d.className = 'pn-demo';
    d.innerHTML = `<div class="pn-bill"><small>The bill so far</small><b data-bill>$0</b></div>
      <div class="pn-floats" data-floats></div>
      <div class="pn-quip" data-quip hidden></div>
      <div class="pn-pull" data-pull>Pull back anywhere, then let go</div>
      <div class="pn-foot"><div class="pn-balls" data-balls></div><div class="pn-clubs">${SHOTS.map((s, i) => `<button data-club="${i}" class="${i === 1 ? 'on' : ''}">${s.name}</button>`).join('')}</div></div>`;
    this.b.el.appendChild(d);
    d.querySelectorAll<HTMLElement>('[data-club]').forEach((x) => {
      x.onclick = () => {
        if (this.state !== 'aim') return;
        this.club = Number(x.dataset.club);
        d.querySelectorAll('[data-club]').forEach((y) => y.classList.toggle('on', y === x));
        this.me.holdClub(SHOTS[this.club].club);
        sfx('tick');
      };
    });
    const pad = this.renderer.domElement;
    pad.style.touchAction = 'none';
    pad.addEventListener('pointerdown', (e) => {
      if (this.state !== 'aim' || this.b.now() < this.b.opens) return;
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      this.power = 0;
      pad.setPointerCapture?.(e.pointerId);
    });
    pad.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const dx = e.clientX - this.drag.x;
      const dy = Math.max(0, e.clientY - this.drag.y);
      this.power = Math.min(1, dy / Math.min(230, window.innerHeight * 0.3));
      this.aim = Math.max(-0.75, Math.min(0.75, -dx / 330));
    });
    const up = (e: PointerEvent) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      this.drag = null;
      if (e.type === 'pointerup' && this.power > 0.06) this.hit();
      else this.power = 0;
    };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    this.ui = d;
    this.balls();
    return d;
  }
  private balls() {
    this.ui.querySelector('[data-balls]')!.innerHTML = Array.from({ length: BALLS }, (_, i) => `<i class="${i < this.left ? 'on' : ''}"></i>`).join('');
  }

  private hit() {
    this.state = 'swing';
    this.left--;
    this.balls();
    (this.ui.querySelector('[data-pull]') as HTMLElement).hidden = true;
    const v = this.velocity();
    this.me.swingClub(SHOTS[this.club].club, 0.5 + this.power / 2, () => {
      sfx('crack');
      this.teed.visible = false;
      if (this.ball) this.dropBall();
      const body = new CANNON.Body({ mass: 3.4, shape: new CANNON.Sphere(R), linearDamping: 0.01, angularDamping: 0.3 });
      body.position.set(TEE.x, TEE.y, TEE.z);
      body.velocity.set(v.x, v.y, v.z);
      body.angularVelocity.set(-v.length() / 3, 0, 0);
      body.allowSleep = false;
      this.world.addBody(body);
      const mesh = this.ballMesh();
      this.scene.add(mesh);
      this.ball = { body, mesh };
      let first = true;
      body.addEventListener('collide', (e: { body: CANNON.Body }) => {
        if (!first || !this.byBody.has(e.body.id)) return;
        first = false;
        // the moment of truth, slowly
        this.slow = 0.85;
        this.shake = 0.5;
      });
      this.shotAt = this.clock || 0.001;
      this.hits = 0;
      this.state = 'fly';
    });
  }
  private dropBall() {
    if (!this.ball) return;
    this.world.removeBody(this.ball.body);
    this.scene.remove(this.ball.mesh);
    this.ball = null;
  }

  // ---------- breaking things ----------
  private break(t: Thing, v: number) {
    if (t.gone) return;
    t.gone = true;
    const at = new THREE.Vector3().copy(t.body.position as unknown as THREE.Vector3);
    const drift = new THREE.Vector3(t.body.velocity.x, t.body.velocity.y, t.body.velocity.z).multiplyScalar(0.5);
    this.world.removeBody(t.body);
    this.scene.remove(t.mesh);
    this.bill += t.worth;
    this.hits += t.worth;
    // whatever was sitting on it finds out
    for (const o of this.things) if (!o.gone && !o.hangs && o.body.mass) o.body.wakeUp();
    const big = t.worth >= 4000;
    this.scatter(at, t.size, t.colors, big ? 64 : t.worth >= 700 ? 30 : 13, 4 + Math.min(14, v * 0.5), drift);
    this.puff(at, t.kind === 'wood' ? '#c9a27a' : '#ffffff', big ? 5 : 2, big ? 3.2 : 1.8);
    if (t.kind === 'wood') sfx('splinter');
    else if (t.kind === 'canvas') sfx('splinter');
    else if (t.kind !== 'boom') sfx('smash');
    if (t.name === 'The piano') sfx('piano');
    this.float(at, t);
    if (big) {
      this.slow = Math.max(this.slow, 0.55);
      this.shake = Math.max(this.shake, 0.75);
      if (this.clock - this.cutAt > 3) this.cutAt = this.clock;
    }
    if (t.kind === 'boom') this.booms.push({ at, t: this.clock + 0.05 });
    if (t.worth >= 700 || Math.random() < 0.18) this.mind(t, big);
    this.b.score(demoScore(this.bill));
  }

  private boom(at: THREE.Vector3) {
    sfx('boom');
    this.shake = 1.8;
    this.slow = 1;
    this.puff(at, '#ffb15c', 9, 7);
    this.puff(at, '#4a4450', 7, 9);
    for (const o of this.things) {
      if (o.gone) continue;
      const p = o.body.position;
      const d = new THREE.Vector3(p.x - at.x, p.y - at.y + 1.2, p.z - at.z);
      const far = d.length();
      if (far > 9) continue;
      const k = 1 - far / 9;
      if (o.hangs) this.fall(o);
      d.normalize().multiplyScalar(22 * k);
      if (o.body.mass) {
        o.body.wakeUp();
        const m = Math.min(1, 3 / o.body.mass) * o.body.mass;
        o.body.applyImpulse(new CANNON.Vec3(d.x * m, (d.y + 9 * k) * m, d.z * m), new CANNON.Vec3(0, 0.3, 0));
      }
      this.breaking.push({ t: o, v: 14 * k });
    }
    // and up they go
    for (let i = 0; i < 9; i++) this.timers.push(window.setTimeout(() => this.firework(new THREE.Vector3((Math.random() - 0.5) * 40, 20 + Math.random() * 13, -44 + Math.random() * 12)), 250 + i * 330));
  }
  private firework(at: THREE.Vector3) {
    sfx('pin');
    const n = 90;
    const pos = new Float32Array(n * 3);
    const v = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const d = new THREE.Vector3().randomDirection().multiplyScalar(11 + Math.random() * 3);
      pos.set([at.x, at.y, at.z], i * 3);
      v.set([d.x, d.y, d.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const color = ['#ffd257', '#ff5d8f', '#5fd0ff', '#8dff9a', '#c79bff'][Math.floor(Math.random() * 5)];
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, map: this.smoke, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    pts.frustumCulled = false;
    this.scene.add(pts);
    this.sparks.push({ pts, v, life: 1.7 });
  }
  // the chandelier's chain lets go
  private fall(t: Thing) {
    t.hangs = false;
    t.body.type = CANNON.Body.DYNAMIC;
    t.body.mass = 7;
    t.body.updateMassProperties();
    t.body.wakeUp();
  }

  private shardPool() {
    const n = 640;
    const m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.34), new THREE.MeshStandardMaterial({ roughness: 0.3, side: THREE.DoubleSide, flatShading: true }), n);
    this.bin.push(m.material as THREE.Material);
    m.castShadow = true;
    m.frustumCulled = false;
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) {
      m.setMatrixAt(i, z);
      m.setColorAt(i, new THREE.Color('#fff'));
      this.bits.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: new THREE.Vector3(), life: 0 });
    }
    this.scene.add(m);
    return m;
  }
  private scatter(at: THREE.Vector3, size: THREE.Vector3, colors: string[], n: number, force: number, drift: THREE.Vector3) {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.nextBit];
      const r = () => Math.random() - 0.5;
      b.p.set(at.x + r() * size.x, at.y + r() * size.y, at.z + r() * size.z);
      b.v.copy(b.p).sub(at).normalize().multiplyScalar(force * (0.35 + Math.random())).add(drift);
      b.v.y += 3 + Math.random() * 6;
      b.r.set(r() * 22, r() * 22, r() * 22);
      const k = (0.4 + Math.random() * 1.3) * Math.min(1.5, 0.55 + size.length() / 9);
      b.s.set(k, k * (0.4 + Math.random()), k * 0.7);
      b.life = 14;
      this.shards.setColorAt(this.nextBit, c.set(colors[i % colors.length]));
      this.nextBit = (this.nextBit + 1) % this.bits.length;
    }
    this.shards.instanceColor!.needsUpdate = true;
  }
  private puff(at: THREE.Vector3, color: string, n: number, size: number) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.smoke, color, transparent: true, opacity: 0.6, depthWrite: false }));
      s.position.set(at.x + (Math.random() - 0.5) * size, at.y + (Math.random() - 0.5) * size, at.z + (Math.random() - 0.5) * size);
      s.scale.setScalar(size * 0.6);
      this.scene.add(s);
      this.puffs.push({ s, v: new THREE.Vector3((Math.random() - 0.5) * size, 1 + Math.random() * 2, (Math.random() - 0.5) * size), life: 1, grow: size * 1.4 });
    }
  }
  private float(at: THREE.Vector3, t: Thing) {
    const v = at.clone().project(this.camera);
    if (v.z > 1) return;
    const f = document.createElement('p');
    f.className = t.worth >= 4000 ? 'big' : '';
    f.style.left = `${Math.max(14, Math.min(86, (v.x + 1) * 50))}%`;
    f.style.top = `${Math.max(20, (1 - v.y) * 50 - 3)}%`;
    f.innerHTML = `+$${t.worth.toLocaleString('en-US')}${t.worth >= 700 ? `<small>${t.name}</small>` : ''}`;
    const box = this.ui.querySelector('[data-floats]')!;
    while (box.children.length > 9) box.firstElementChild!.remove();
    box.appendChild(f);
    this.timers.push(window.setTimeout(() => f.remove(), 1500));
  }

  // ---------- him ----------
  private play(turn: Turn, secs: number) {
    this.turn = turn;
    this.turnAt = this.clock;
    this.turnUntil = secs ? this.clock + secs : 0;
    this.host.act = () => TURNS[this.turn](this.clock - this.turnAt);
  }
  private quip(line: string) {
    if (this.clock - this.lineAt < 0.9 && this.lineAt) return;
    this.lineAt = this.clock || 0.001;
    const q = this.ui.querySelector('[data-quip]') as HTMLElement;
    q.hidden = false;
    q.textContent = line;
    q.classList.remove('in');
    void q.offsetWidth;
    q.classList.add('in');
    [0, 90, 190, 300, 380].forEach((ms) => this.timers.push(window.setTimeout(() => sfx('mutter'), ms)));
  }
  private mind(t: Thing, big: boolean) {
    this.play(t.kind === 'boom' ? 'cower' : 'horror', big ? 3.2 : 1.9);
    this.quip((t.worth >= 700 && t.line) || SMALL[Math.floor(Math.random() * SMALL.length)]);
  }
  private goTo(x: number) {
    const from = this.host.group.position.x;
    this.walk = { from, to: x, t: 0, dur: Math.max(0.5, Math.abs(x - from) / 8) };
  }

  // ---------- the show's clock ----------
  private began = false;
  private owed = 0;
  private cutAt = -9; // when the last big thing went: the camera finds his face for it
  tick() {
    if (!this.began && this.b.now() >= this.b.opens) {
      this.began = true;
      this.b.say(`${BALLS} balls`, 'Break everything');
      this.quip(START[Math.floor(Math.random() * START.length)]);
      this.play('talk', 2.5);
    }
  }

  private step(dt: number) {
    // slow motion eats real seconds, so it's short
    this.slow = Math.max(0, this.slow - dt);
    const rate = this.slow > 0 ? 0.28 : 1;
    const wdt = dt * rate;
    this.clock += wdt;
    if (this.shotAt) {
      const H = 1 / 150;
      // always whole steps: a sliver of one (slow motion leaves them) makes the solver kick stacks apart
      for (this.owed += wdt; this.owed >= H; this.owed -= H) {
        this.world.step(H);
        // damage is dealt between steps, never inside one
        // and once: a box landing flat touches at four corners, but it's one knock
        const hurt = new Map<Thing, number>();
        for (const { t, v } of this.breaking.splice(0)) hurt.set(t, Math.max(v, hurt.get(t) ?? 0));
        for (const [t, v] of hurt) {
          if (t.gone) continue;
          if (t.hangs && v > 3) this.fall(t);
          t.hp -= Math.max(0, v - 3);
          if (t.hp <= 0) this.break(t, v);
        }
      }
    }
    for (const b of this.booms.splice(0)) if (this.clock >= b.t) this.boom(b.at);
      else this.booms.push(b);
    for (const t of this.things) {
      if (t.gone || t.body.sleepState === CANNON.Body.SLEEPING) continue;
      t.mesh.position.copy(t.body.position as unknown as THREE.Vector3);
      t.mesh.quaternion.copy(t.body.quaternion as unknown as THREE.Quaternion);
      if (t.hangs) t.mesh.rotation.y = Math.sin(this.clock * 0.6) * 0.15;
    }
    if (this.ball) {
      this.ball.mesh.position.copy(this.ball.body.position as unknown as THREE.Vector3);
      this.ball.mesh.quaternion.copy(this.ball.body.quaternion as unknown as THREE.Quaternion);
    }
    this.pieces(wdt);

    // the next ball: once the dust's settled, or after six seconds
    if (this.state === 'fly') {
      const t = this.clock - this.shotAt;
      const moving = this.things.some((x) => !x.gone && x.body.sleepState !== CANNON.Body.SLEEPING && x.body.velocity.length() > 1.2);
      const spent = !this.ball || this.ball.body.velocity.length() < 3 || Math.abs(this.ball.body.position.x) > 45 || this.ball.body.position.z < -80;
      if (t > 1.6 && this.clock - this.cutAt > 2.5 && ((spent && !moving) || t > 5.5)) this.next();
    }

    // him: walking up and down in front of what's left
    const w = this.walk;
    if (w) {
      w.t += wdt;
      const k = Math.min(1, w.t / w.dur);
      const e = k * k * (3 - 2 * k);
      this.host.group.position.x = w.from + (w.to - w.from) * e;
      this.host.stride = (e * Math.abs(w.to - w.from)) / 0.62;
      this.host.group.rotation.y = Math.sign(w.to - w.from) * 1.3 * Math.min(1, 5 * k, 5 * (1 - k));
      if (k >= 1) {
        this.walk = null;
        this.host.stride = null;
        this.host.group.rotation.y = -0.45;
      }
    }
    if (this.ball && this.state === 'fly' && this.turn !== 'cower') {
      const p = this.ball.body.position;
      const h = this.host.group.position;
      if (Math.abs(p.z - h.z) < 7 && Math.abs(p.x - h.x) < 3.4) {
        this.play('cower', 1.6);
        this.quip('I SAY!');
      }
    }
    if (this.turnUntil && this.clock > this.turnUntil) this.play(this.state === 'done' ? 'horror' : 'stand', 0);
    const q = this.ui.querySelector('[data-quip]') as HTMLElement;
    const at = this.host.faceCenter().add(new THREE.Vector3(0, 2.3, 0)).project(this.camera);
    const half = 112 / Math.max(1, this.ui.clientWidth) * 100;
    q.style.left = `${Math.max(half, Math.min(100 - half, (at.x + 1) * 50))}%`;
    q.style.top = `${Math.max(16, Math.min(70, (1 - at.y) * 50))}%`;
    if (!q.hidden && this.clock - this.lineAt > 2.6) q.hidden = true;
    this.host.update(wdt);
    this.me.update(dt);

    // the bill runs up like a till
    if (this.shown !== this.bill) {
      this.shown = Math.min(this.bill, this.shown + Math.max(50, (this.bill - this.shown) * Math.min(1, dt * 7)));
      this.ui.querySelector('[data-bill]')!.textContent = `$${Math.round(this.shown).toLocaleString('en-US')}`;
    }
    this.drawDots();
    this.film(dt);
  }

  private next() {
    if (!this.hits) this.quip(MISS[Math.floor(Math.random() * MISS.length)]);
    if (this.left <= 0) {
      this.state = 'done';
      this.play('horror', 0);
      this.b.score(demoScore(this.bill), true);
      this.b.say(demoScore(this.bill).label, 'Your bill. He’ll send it on');
      this.me.setPose(this.bill > 20000 ? 'cheer' : 'idle');
      return;
    }
    this.dropBall();
    this.state = 'aim';
    this.power = 0;
    this.teed.visible = true;
    this.me.setPose('address');
    this.me.holdClub(SHOTS[this.club].club);
    this.goTo([13, 10.5, 14, 9.5, 12][this.left % 5]);
  }

  private pieces(dt: number) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    let moved = false;
    this.bits.forEach((b, i) => {
      if (b.life <= 0) return;
      moved = true;
      b.life -= dt;
      const rest = b.p.y <= 0.13 && b.v.lengthSq() < 0.6;
      if (!rest) {
        b.v.y -= G * dt;
        b.p.addScaledVector(b.v, dt);
        if (b.p.y < 0.12) {
          b.p.y = 0.12;
          b.v.set(b.v.x * 0.55, Math.abs(b.v.y) * 0.3, b.v.z * 0.55);
          b.r.multiplyScalar(0.5);
        }
      }
      const k = Math.min(1, b.life);
      const t = this.clock;
      this.shards.setMatrixAt(i, m.compose(b.p, q.setFromEuler(rest ? e.set(b.s.x * 5, b.s.y * 7, 0) : e.set(b.r.x * t, b.r.y * t, b.r.z * t)), b.s.clone().multiplyScalar(Math.max(0, k))));
    });
    if (moved) this.shards.instanceMatrix.needsUpdate = true;
    this.puffs = this.puffs.filter((p) => {
      p.life -= dt * 0.9;
      p.s.position.addScaledVector(p.v, dt);
      p.s.scale.addScalar(p.grow * dt);
      (p.s.material as THREE.SpriteMaterial).opacity = 0.6 * Math.max(0, p.life);
      if (p.life > 0) return true;
      this.scene.remove(p.s);
      p.s.material.dispose();
      return false;
    });
    this.sparks = this.sparks.filter((f) => {
      f.life -= dt;
      const a = f.pts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) {
        f.v[i * 3 + 1] -= 7 * dt;
        a.setXYZ(i, a.getX(i) + f.v[i * 3] * dt, a.getY(i) + f.v[i * 3 + 1] * dt, a.getZ(i) + f.v[i * 3 + 2] * dt);
      }
      a.needsUpdate = true;
      (f.pts.material as THREE.PointsMaterial).opacity = Math.max(0, f.life / 1.7);
      if (f.life > 0) return true;
      this.scene.remove(f.pts);
      f.pts.geometry.dispose();
      (f.pts.material as THREE.Material).dispose();
      return false;
    });
  }

  // behind the ball to aim, in close for the damage
  private film(dt: number) {
    const tall = this.camera.aspect < 1;
    const eye = new THREE.Vector3(0.8, tall ? 9 : 7, tall ? 18 : 15);
    const look = new THREE.Vector3(0, 4.6, -26);
    if (this.state === 'aim' && this.drag) {
      eye.x -= this.aim * 7;
      eye.z += this.power * 1.6;
    }
    if (this.state === 'fly') {
      const at = this.ball?.body.position;
      const t = this.clock - this.shotAt;
      eye.set(4, 8.5, tall ? 4 : -3);
      look.set(at ? Math.max(-9, Math.min(9, at.x)) * 0.45 : 0, 5, -28);
      // a lob for the windows: look up there
      if (at && at.z < -40 && t < 2.6) look.set(at.x * 0.7, 8, -56);
    }
    // cut to him, taking it badly, with the wreckage behind
    const cut = this.clock - this.cutAt;
    if (cut > 0.75 && cut < 2.5 && this.state !== 'aim') {
      const h = this.host.group.position;
      eye.set(h.x + 1.5, 5.6, h.z + (tall ? 12.5 : 10));
      look.set(h.x - 1.2, 4.4, h.z);
    }
    if (this.state === 'done') {
      const a = this.clock * 0.13;
      eye.set(Math.sin(a) * 9, 9, tall ? 6 : 0);
    }
    const k = 1 - Math.exp(-dt * (this.state === 'fly' ? 3 : 4));
    this.eye.lerp(eye, k);
    this.look.lerp(look, k);
    this.camera.position.copy(this.eye);
    this.shake = Math.max(0, this.shake - dt * 1.5);
    const s = this.shake ** 2 * 0.7;
    this.camera.position.x += (Math.random() - 0.5) * s;
    this.camera.position.y += (Math.random() - 0.5) * s;
    this.camera.lookAt(this.look);
  }

  private resize() {
    const w = this.b.el.clientWidth || window.innerWidth;
    const h = this.b.el.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // wide enough for the whole rug, however the phone's held
    const half = Math.atan(17.5 / 45);
    this.camera.fov = Math.min(78, Math.max(38, (Math.atan(Math.tan(half) / this.camera.aspect) * 360) / Math.PI));
    this.camera.updateProjectionMatrix();
  }
}

// a mesh moved so its middle is its origin, as its body has it
function shift(m: THREE.Object3D, y: number) {
  const g = new THREE.Group();
  m.position.y += y;
  g.add(m);
  return g;
}
