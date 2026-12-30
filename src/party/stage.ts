// Party Night's stage: red velvet, chasing bulbs, a wheel that comes down from the flies, everyone playing up on a riser
// of their own that grows with their points, and Reginald out front in a velvet jacket and a gold top hat, running the
// night. The screen (src/screens/party.ts) says what's happening; this draws it.
import * as THREE from 'three';
import { sfx } from '../fx/sound';
import { Golfer, REGINALD_SPEC, type GolferSpec } from '../golf3d/golfer';
import { TURNS, type Turn } from './acts';
import type { GameId, Guest, PartyGame } from './night';

export const HOST_SPEC: GolferSpec = { ...REGINALD_SPEC, top: 'uniform', topColor: '#f4f1e8', outer: 'velvet', bottomsColor: '#17141a', hat: 'tophat', hatColor: '#d9ab3a' };

export type Shot = 'wide' | 'host' | 'wheel' | 'field' | 'winner';
const GOLD = '#e8bd52';
const WHEEL_R = 3.6;
const WHEEL_Y = 7.4;
const RISE = 0.075; // ft of riser for each point

type Player = { guest: Guest; g: Golfer; riser: THREE.Mesh; tag: THREE.Sprite; x: number; z: number; from: number; h: number; to: number; mood: 'idle' | 'cheer' | 'groan' | 'dance' };

const canvas = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

function tagFor(name: string, me: boolean, bot: boolean) {
  const map = canvas(256, 64, (x) => {
    x.fillStyle = me ? '#ffd257' : 'rgba(20,10,22,0.86)';
    x.beginPath();
    x.roundRect(3, 3, 250, 58, 29);
    x.fill();
    x.fillStyle = me ? '#2a1206' : '#fff';
    x.textAlign = 'center';
    x.font = '700 32px Georgia, serif';
    const n = name.length > 11 ? `${name.slice(0, 10)}…` : name;
    x.fillText(n, 128, bot ? 33 : 43);
    if (bot) {
      x.fillStyle = '#f0c869';
      x.font = '600 16px system-ui, sans-serif';
      x.fillText('club regular', 128, 53);
    }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(3.1, 0.78, 1);
  return s;
}

export class PartyStage {
  readonly host = new Golfer(HOST_SPEC);
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  private players: Player[] = [];
  private wheel = new THREE.Group();
  private disc = new THREE.Group();
  private pointer: THREE.Mesh | null = null;
  private wheelY = 14; // how far up in the flies it hangs
  private wheelTo = 14;
  private lastPeg = 0;
  private bulbs: THREE.InstancedMesh;
  private bulbN = 0;
  private confetti: THREE.InstancedMesh;
  private bits: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; s: number }[] = [];
  private raining = false;
  private beams: THREE.Mesh[] = [];
  private crown: THREE.Group;
  private crownOn: Player | null = null;
  private crownT = 0;
  private spot = new THREE.SpotLight('#fff1d6', 260, 60, 0.42, 0.6, 1.4);
  private sparkle: THREE.Points;
  private clock = 0;
  private raf = 0;
  private last = 0;
  private shot: Shot = 'wide';
  private eye = new THREE.Vector3(0, 7, 40);
  private look = new THREE.Vector3(0, 5, 0);
  private cut = true;
  private turn: Turn = 'stand';
  private turnAt = 0;
  private queue: { turn: Turn; at: number }[] = [];
  private walk: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number } | null = null;
  private onResize = () => this.resize();
  private bin: { dispose(): void }[] = [];

  constructor(private el: HTMLElement, private games: PartyGame[], private meId: string) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    el.appendChild(this.renderer.domElement);
    this.scene.background = new THREE.Color('#140812');
    this.scene.fog = new THREE.Fog('#140812', 45, 90);
    this.set();
    this.bulbs = this.lights();
    this.buildWheel();
    this.crown = this.buildCrown();
    this.confetti = this.buildConfetti();
    this.sparkle = this.buildSparkle();
    this.host.holdClub(null);
    this.host.showBag(false);
    this.host.group.position.set(0, 0, 5);
    this.host.group.traverse((o) => (o.castShadow = true));
    this.scene.add(this.host.group);
    this.act('stand');
    window.addEventListener('resize', this.onResize);
    this.resize();
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(loop);
    if (import.meta.env.DEV) Object.assign(window, { __stage: this });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.host.dispose();
    for (const p of this.players) p.g.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (o.name !== 'worn' && m.geometry && !this.golfers().some((g) => within(o, g.group))) m.geometry.dispose();
    });
    for (const b of this.bin) b.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
  private golfers = () => [this.host, ...this.players.map((p) => p.g)];

  // ---------- the set ----------
  private mat(color: string, o: THREE.MeshStandardMaterialParameters = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
    this.bin.push(m);
    return m;
  }
  private set() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight('#ffe9d2', '#4a1f3a', 1.15));
    const key = new THREE.DirectionalLight('#fff3df', 2.1);
    key.position.set(6, 18, 20);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 16, bottom: -6, near: 4, far: 50 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.05;
    s.add(key);
    const rim = new THREE.DirectionalLight('#b58cff', 1.1);
    rim.position.set(-10, 10, -8);
    s.add(rim);
    this.spot.position.set(0, 24, 16);
    this.spot.target.position.set(0, 0, 5);
    s.add(this.spot, this.spot.target);

    // the boards: a chequered floor with the club's crest in the middle, and a lit front edge
    const boards = canvas(1024, 1024, (x) => {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
        x.fillStyle = (i + j) % 2 ? '#2b1020' : '#4a1b31';
        x.fillRect(i * 64, j * 64, 64, 64);
      }
      x.fillStyle = '#b8892f';
      x.beginPath();
      x.arc(512, 512, 150, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#163b2c';
      x.beginPath();
      x.arc(512, 512, 136, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#e8bd52';
      x.textAlign = 'center';
      x.font = '700 110px Georgia, serif';
      x.fillText('CCC', 512, 550);
    });
    this.bin.push(boards);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 1, 72), [this.mat('#8a6424', { metalness: 0.6, roughness: 0.35 }), this.mat('#ffffff', { map: boards, roughness: 0.32 }), this.mat('#1a0b14')]);
    floor.position.y = -0.5;
    floor.rotation.y = Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), this.mat('#170a13', { roughness: 0.95 }));
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = -1.01;
    s.add(pit);

    // the curtain, in deep folds, and a swag across the top with a gold fringe
    const fold = new THREE.PlaneGeometry(64, 30, 420, 1);
    const p = fold.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.55 * Math.sin(p.getX(i) * 2.3) + 0.2 * Math.sin(p.getX(i) * 5.1));
    fold.computeVertexNormals();
    const velvet = this.mat('#8d1022', { roughness: 0.82, side: THREE.DoubleSide });
    const curtain = new THREE.Mesh(fold, velvet);
    curtain.position.set(0, 14, -9);
    curtain.receiveShadow = true;
    s.add(curtain);
    for (let i = -3; i <= 3; i++) {
      const shape = new THREE.Shape();
      shape.moveTo(-3.4, 0);
      shape.quadraticCurveTo(0, -4.6, 3.4, 0);
      shape.lineTo(3.4, 3);
      shape.lineTo(-3.4, 3);
      const swag = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 3, curveSegments: 18 }), velvet);
      swag.position.set(i * 6.4, 18.2, -7.6 + (i % 2 ? 0.35 : 0));
      const hem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3.4, 0, 0.4), new THREE.Vector3(0, -4.7, 0.6), new THREE.Vector3(3.4, 0, 0.4)), 24, 0.17, 6), this.mat(GOLD, { metalness: 0.6, roughness: 0.35 }));
      swag.add(hem);
      s.add(swag);
    }

    // the sign
    const sign = canvas(1024, 256, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#2a0d3a');
      g.addColorStop(1, '#16081f');
      x.fillStyle = g;
      x.beginPath();
      x.roundRect(8, 8, 1008, 240, 60);
      x.fill();
      x.lineWidth = 12;
      x.strokeStyle = '#e8bd52';
      x.stroke();
      x.textAlign = 'center';
      x.shadowColor = '#ff7ad9';
      x.shadowBlur = 34;
      x.fillStyle = '#ffe9a8';
      x.font = 'italic 700 142px Georgia, serif';
      x.fillText('Party Night', 512, 172);
      x.fillText('Party Night', 512, 172);
    });
    this.bin.push(sign);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.25), new THREE.MeshBasicMaterial({ map: sign, transparent: true, toneMapped: false }));
    board.position.set(0, 15.1, -6.2);
    s.add(board);

    // beams of light, sweeping
    for (const [x, c] of [[-11, '#ff6fb5'], [-4, '#ffd257'], [4, '#7ad7ff'], [11, '#b48cff']] as const) {
      const g = new THREE.CylinderGeometry(0.15, 2.7, 26, 20, 1, true);
      g.translate(0, -13, 0);
      const beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.075, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      beam.position.set(x, 23, -5);
      this.beams.push(beam);
      s.add(beam);
    }
  }

  // the bulbs: round the front of the stage and up both sides, chasing
  private lights() {
    const at: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = Math.PI * (i / 40);
      at.push(new THREE.Vector3(Math.cos(a) * 17.05, -0.45, Math.sin(a) * 17.05));
    }
    for (let i = 0; i < 22; i++) for (const side of [-1, 1]) at.push(new THREE.Vector3(side * 7.1, 0.6 + i * 0.75, -6.6));
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), at.length);
    const mt = new THREE.Matrix4();
    at.forEach((v, i) => {
      m.setMatrixAt(i, mt.makeTranslation(v.x, v.y, v.z));
      m.setColorAt(i, new THREE.Color('#ffd98a'));
    });
    this.bulbN = at.length;
    this.scene.add(m);
    return m;
  }

  // ---------- the wheel ----------
  private buildWheel() {
    const n = this.games.length;
    const face = canvas(1024, 1024, (x) => {
      this.games.forEach((g, i) => {
        const a0 = -Math.PI / 2 + ((i - 0.5) / n) * Math.PI * 2;
        const a1 = a0 + (Math.PI * 2) / n;
        x.beginPath();
        x.moveTo(512, 512);
        x.arc(512, 512, 508, a0, a1);
        x.fillStyle = g.color;
        x.fill();
        x.lineWidth = 8;
        x.strokeStyle = '#ffe6a3';
        x.stroke();
        x.save();
        x.translate(512, 512);
        x.rotate((a0 + a1) / 2 + Math.PI / 2);
        x.textAlign = 'center';
        x.font = '130px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif';
        x.fillText(g.icon, 0, -330);
        x.fillStyle = '#fff';
        x.shadowColor = 'rgba(0,0,0,0.5)';
        x.shadowBlur = 8;
        x.font = '800 58px Georgia, serif';
        const words = g.name.split(' ');
        words.forEach((w, k) => x.fillText(w, 0, -245 + k * 58));
        x.restore();
      });
    });
    this.bin.push(face);
    const plate = new THREE.Mesh(new THREE.CircleGeometry(WHEEL_R, 64), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }));
    plate.position.z = 0.28;
    this.disc.add(plate);
    const gold = this.mat(GOLD, { metalness: 0.75, roughness: 0.28 });
    this.disc.add(new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R + 0.1, 0.24, 12, 72), gold));
    const back = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.4, 48), this.mat('#3a1228'));
    back.rotation.x = Math.PI / 2;
    this.disc.add(back);
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2;
      const peg = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), gold);
      peg.position.set(Math.sin(a) * (WHEEL_R + 0.1), Math.cos(a) * (WHEEL_R + 0.1), 0.36);
      this.disc.add(peg);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), gold);
    hub.position.z = 0.3;
    this.disc.add(hub);
    const tip = new THREE.Shape();
    tip.moveTo(-0.5, 0.95);
    tip.lineTo(0.5, 0.95);
    tip.lineTo(0, -0.45);
    this.pointer = new THREE.Mesh(new THREE.ExtrudeGeometry(tip, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }), this.mat('#ffffff', { emissive: '#ff4d6d', emissiveIntensity: 0.7 }));
    this.pointer.position.set(0, WHEEL_R + 0.35, 0.45);
    this.wheel.add(this.disc, this.pointer);
    for (const x of [-1.6, 1.6]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 26, 6), gold);
      chain.position.set(x, WHEEL_R + 12.5, -0.1);
      this.wheel.add(chain);
    }
    this.wheel.position.set(0, WHEEL_Y + 14, 0.6);
    this.scene.add(this.wheel);
  }
  // where the wheel is, t seconds into the spin: the same on every phone. It comes down, he pulls it, it lands on `id`
  spinWheel(id: GameId, t: number, whole: number) {
    const i = this.games.findIndex((g) => g.id === id);
    const rest = (i / this.games.length) * Math.PI * 2;
    const go = 1.7;
    const len = whole - go - 1.8;
    const k = Math.max(0, Math.min(1, (t - go) / len));
    const eased = 1 - (1 - k) ** 3.4;
    this.disc.rotation.z = rest + (1 - eased) * -Math.PI * 2 * 7;
    const peg = Math.floor((this.disc.rotation.z / (Math.PI * 2)) * this.games.length * 4);
    if (k > 0 && k < 1 && peg !== this.lastPeg) {
      sfx('peg');
      if (this.pointer) this.pointer.rotation.z = -0.5;
    }
    this.lastPeg = peg;
    this.wheelTo = 0;
    return k >= 1;
  }
  hideWheel() {
    this.wheelTo = 14;
  }

  // ---------- the players ----------
  setGuests(list: Guest[], drop = true) {
    for (const guest of list) {
      if (this.players.some((p) => p.guest.id === guest.id)) continue;
      const g = new Golfer(guest.spec, 'crowd');
      g.holdClub(null);
      g.showBag(false);
      g.group.traverse((o) => (o.castShadow = true));
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 1, 32), [this.mat(guest.id === this.meId ? '#e8bd52' : '#5a2348', { roughness: 0.4, metalness: 0.25 }), this.mat('#f7ead0', { roughness: 0.5 }), this.mat('#1a0b14')]);
      riser.receiveShadow = true;
      const tag = tagFor(guest.id === this.meId ? 'You' : guest.name, guest.id === this.meId, !!guest.bot);
      this.scene.add(g.group, riser, tag);
      this.players.push({ guest, g, riser, tag, x: 0, z: 0, from: drop ? 1 : 0, h: 0.6, to: 0.6, mood: 'idle' });
    }
    // two rows once it's a crowd, so a phone held upright still gets everyone in
    const n = this.players.length;
    const front = n <= 4 ? n : Math.ceil(n / 2);
    this.players.forEach((p, i) => {
      const row = i < front ? 0 : 1;
      const of = row ? n - front : front;
      const k = row ? i - front : i;
      const gap = Math.min(3.1, 13 / Math.max(1, of));
      p.x = (k - (of - 1) / 2) * gap;
      p.z = row ? -5 : -1.6;
    });
  }
  // risers as high as their points (the back row a step up, to be seen)
  setPoints(points: Map<string, number>, quick = false) {
    for (const p of this.players) {
      p.to = 0.6 + (points.get(p.guest.id) ?? 0) * RISE;
      if (quick) p.h = p.to;
    }
  }
  mood(of: (id: string) => Player['mood']) {
    for (const p of this.players) {
      const m = of(p.guest.id);
      if (m === p.mood) continue;
      p.mood = m;
      const off = this.players.indexOf(p) * 0.35;
      p.g.act = m === 'dance' ? (t) => TURNS.dance(t + off) : null;
      p.g.setPose(m === 'dance' ? 'idle' : m);
    }
  }

  // ---------- the crown ----------
  private buildCrown() {
    const g = new THREE.Group();
    const gold = this.mat('#ffcf4a', { metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide });
    const band = new THREE.CylinderGeometry(0.62, 0.55, 0.34, 32, 1, true);
    g.add(new THREE.Mesh(band, gold));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.55, 4), gold);
      spike.position.set(Math.sin(a) * 0.62, 0.42, Math.cos(a) * 0.62);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), this.mat(['#e0314f', '#2f8fe0', '#2fae6a'][i % 3], { roughness: 0.15, emissive: ['#e0314f', '#2f8fe0', '#2fae6a'][i % 3], emissiveIntensity: 0.35 }));
      gem.position.set(Math.sin(a) * 0.61, 0.02, Math.cos(a) * 0.61);
      g.add(spike, gem);
    }
    g.visible = false;
    this.scene.add(g);
    return g;
  }
  // it comes down out of the lights on to the winner's head
  crownFor(id: string) {
    const p = this.players.find((x) => x.guest.id === id) ?? null;
    if (this.crownOn === p) return;
    this.crownOn = p;
    this.crownT = 0;
    this.crown.visible = !!p;
  }

  // ---------- confetti, and the glitter on the jacket ----------
  private buildConfetti() {
    const n = 420;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n);
    const c = ['#ffd257', '#ff5d8f', '#4cc9ff', '#7be08a', '#b48cff', '#ffffff'];
    for (let i = 0; i < n; i++) {
      m.setColorAt(i, new THREE.Color(c[i % c.length]));
      this.bits.push({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Euler(), s: 1 + Math.random() * 6 });
    }
    m.frustumCulled = false;
    m.visible = false;
    this.scene.add(m);
    return m;
  }
  // a burst from both wings; keep: it goes on falling
  pop(keep = false) {
    this.raining = keep;
    this.confetti.visible = true;
    this.bits.forEach((b, i) => {
      const side = i % 2 ? 1 : -1;
      b.p.set(side * (9 + Math.random() * 2), 1 + Math.random() * 3, 2 + Math.random() * 4);
      b.v.set(-side * (4 + Math.random() * 13), 13 + Math.random() * 12, (Math.random() - 0.4) * 8);
    });
  }
  private buildSparkle() {
    const n = 26;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = (Math.random() - 0.5) * 2.1;
      pos.set([Math.sin(a) * 0.72, 3.2 + Math.random() * 1.9, Math.cos(a) * 0.62], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const map = canvas(64, 64, (x) => {
      const r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, '#fff');
      r.addColorStop(0.25, 'rgba(255,236,170,0.9)');
      r.addColorStop(1, 'rgba(255,220,120,0)');
      x.fillStyle = r;
      x.fillRect(30, 0, 4, 64);
      x.fillRect(0, 30, 64, 4);
      x.beginPath();
      x.arc(32, 32, 12, 0, 7);
      x.fill();
    });
    this.bin.push(map);
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map, size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.host.group.add(p);
    return p;
  }

  // ---------- Reginald ----------
  // play a turn now, then the ones after it: [turn, seconds, next turn, seconds, ...]
  act(...seq: (Turn | number)[]) {
    this.queue = [];
    let at = this.clock;
    for (let i = 0; i < seq.length; i += 2) {
      this.queue.push({ turn: seq[i] as Turn, at });
      at += (seq[i + 1] as number) ?? 0;
    }
    this.nextTurn();
  }
  private nextTurn() {
    while (this.queue.length && this.queue[0].at <= this.clock) {
      this.turn = this.queue.shift()!.turn;
      this.turnAt = this.clock;
    }
    this.host.act = () => TURNS[this.turn](this.clock - this.turnAt);
  }
  // on from the wings, or across the stage
  goTo(x: number, z = 5, from?: number) {
    const to = new THREE.Vector3(x, 0, z);
    if (from !== undefined) this.host.group.position.set(from, 0, z - 3);
    const d = this.host.group.position.distanceTo(to);
    if (d < 0.3) return;
    this.walk = { from: this.host.group.position.clone(), to, t: 0, dur: Math.max(0.6, d / 5.2) };
  }

  view(s: Shot, cut = false) {
    if (s === this.shot && !cut) return;
    this.shot = s;
    this.cut ||= cut;
  }

  private step(dt: number) {
    this.clock += dt;
    const t = this.clock;
    this.nextTurn();
    // the walk
    const w = this.walk;
    if (w) {
      w.t += dt;
      const k = Math.min(1, w.t / w.dur);
      const e = k * k * (3 - 2 * k);
      this.host.group.position.lerpVectors(w.from, w.to, e);
      this.host.stride = (e * w.from.distanceTo(w.to)) / 0.62;
      const dir = Math.atan2(w.to.x - w.from.x, w.to.z - w.from.z);
      this.host.group.rotation.y = dir * Math.min(1, 4 * k, 4 * (1 - k));
      if (k >= 1) {
        this.walk = null;
        this.host.stride = null;
        this.host.group.rotation.y = 0;
      }
    }
    this.host.update(dt);
    this.sparkle.position.y = -0.4 + Math.sin(t) * 0.02;
    (this.sparkle.material as THREE.PointsMaterial).size = 0.3 + 0.16 * Math.abs(Math.sin(t * 7));
    // the players: down from above on arriving, then up and down with their risers
    for (const p of this.players) {
      if (p.from > 0) {
        const was = p.from;
        p.from = Math.max(0, p.from - dt * 1.3);
        if (was > 0.02 && p.from <= 0.02) sfx('thump');
      }
      p.h += (p.to - p.h) * (1 - Math.exp(-dt * 2.6));
      const y = p.h + (p.z < -3 ? 1.9 : 0);
      p.riser.scale.y = y;
      p.riser.position.set(p.x, y / 2, p.z);
      p.g.group.position.set(p.x, y + 13 * p.from ** 2, p.z);
      p.g.update(dt);
      p.tag.position.set(p.x, y + 0.1, p.z + 1.75);
    }
    // the wheel, on its chains
    this.wheelY += (this.wheelTo - this.wheelY) * (1 - Math.exp(-dt * 4.2));
    this.wheel.position.y = WHEEL_Y + this.wheelY;
    this.wheel.visible = this.wheelY < 13.8;
    this.wheel.rotation.z = 0.02 * Math.sin(t * 1.7) * Math.min(1, this.wheelY + 0.15);
    if (this.pointer) this.pointer.rotation.z *= Math.exp(-dt * 18);
    // the bulbs chase
    const c = new THREE.Color();
    for (let i = 0; i < this.bulbN; i++) this.bulbs.setColorAt(i, c.set((i + Math.floor(t * 7)) % 3 ? '#8a5a1e' : '#fff0b8'));
    this.bulbs.instanceColor!.needsUpdate = true;
    this.beams.forEach((b, i) => (b.rotation.z = Math.sin(t * (0.5 + i * 0.07) + i * 1.7) * 0.5));
    // confetti
    if (this.confetti.visible) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const one = new THREE.Vector3(1, 1, 1);
      let live = 0;
      this.bits.forEach((b, i) => {
        b.v.y -= 15 * dt;
        b.v.multiplyScalar(1 - 1.5 * dt);
        b.v.y = Math.max(-3.4, b.v.y);
        b.p.addScaledVector(b.v, dt);
        b.p.x += Math.sin(t * 3 + i) * 0.02;
        if (b.p.y < 0) {
          if (this.raining) b.p.set((Math.random() - 0.5) * 20, 16 + Math.random() * 8, -3 + Math.random() * 11);
          else b.p.y = -50;
        } else live++;
        b.r.set(t * b.s, t * b.s * 0.7 + i, i);
        this.confetti.setMatrixAt(i, m.compose(b.p, q.setFromEuler(b.r), one));
      });
      this.confetti.instanceMatrix.needsUpdate = true;
      if (!live && !this.raining) this.confetti.visible = false;
    }
    // the crown
    if (this.crownOn) {
      this.crownT = Math.min(1, this.crownT + dt / 2.4);
      const k = 1 - (1 - this.crownT) ** 2;
      const head = this.crownOn.g.faceCenter();
      this.crown.position.set(head.x, head.y + 0.95 + 9 * (1 - k), head.z);
      this.crown.rotation.y = (1 - k) * 9 + t * 0.3 * (1 - k);
    }
    this.spot.target.position.copy(this.crownOn ? this.crownOn.g.group.position : this.host.group.position);
    this.frame(dt);
  }

  // the camera: what each shot has to hold, fitted to however the phone is held, with the words' room left underneath
  private frame(dt: number) {
    const H = this.host.group.position;
    const wide = Math.max(9, ...this.players.map((p) => Math.abs(p.x) * 2 + 3.4));
    const tall = Math.max(...this.players.map((p) => p.h + (p.z < -3 ? 1.9 : 0) + 6.6), 8);
    const win = this.crownOn ?? this.players[0];
    const shots: Record<Shot, { c: [number, number, number]; w: number; h: number; tilt: number }> = {
      wide: { c: [0, 7.6, 0], w: Math.max(14, wide), h: 17, tilt: 1.6 },
      host: { c: [this.walk?.to.x ?? H.x, 4.3, 5], w: 5.4, h: 7.2, tilt: 0.3 },
      wheel: { c: [0, 6, 2.5], w: 8.6, h: 13, tilt: 0.4 },
      field: { c: [0, tall / 2, -2], w: wide, h: tall + 1, tilt: 1.8 },
      winner: { c: [win?.x ?? 0, (win?.h ?? 0) + (win && win.z < -3 ? 1.9 : 0) + 3.9, win?.z ?? 0], w: 6.5, h: 8.6, tilt: 0.2 },
    };
    const s = shots[this.shot];
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    // the top two thirds of the screen are the stage's on a phone held upright
    const room = this.camera.aspect < 1 ? 0.6 : 0.8;
    const d = Math.max(s.h / 2 / (half * room), s.w / 2 / (half * this.camera.aspect));
    const low = (half * d * (1 - room)) * 0.8;
    const drift = Math.sin(this.clock * 0.35) * 0.5;
    const eye = new THREE.Vector3(s.c[0] + drift, s.c[1] - low + s.tilt, s.c[2] + d);
    const look = new THREE.Vector3(s.c[0], s.c[1] - low, s.c[2]);
    const k = this.cut ? 1 : 1 - Math.exp(-dt * 3.2);
    this.cut = false;
    this.eye.lerp(eye, k);
    this.look.lerp(look, k);
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.look);
  }

  private resize() {
    const w = this.el.clientWidth || window.innerWidth;
    const h = this.el.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.cut = true;
  }
}

const within = (o: THREE.Object3D, of: THREE.Object3D) => {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === of) return true;
  return false;
};
