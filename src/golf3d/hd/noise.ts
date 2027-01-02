// Every texture the realistic look uses, made in code: no files to download, and they tile without a seam.
import * as THREE from 'three';
import { makeRng } from '../../seed';

// smooth noise that repeats every `per` cells
export function tileNoise(seed: string, per: number) {
  const rng = makeRng(seed);
  const g = Float32Array.from({ length: per * per }, () => rng.next());
  const s = (t: number) => t * t * (3 - 2 * t);
  const at = (i: number, j: number) => g[(((j % per) + per) % per) * per + (((i % per) + per) % per)];
  return (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = s(x - i);
    const v = s(y - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

// The ground's detail, four kinds in one tile: r mown turf, g long grass, b sand, a rock. Each is a height (0 to 1): it
// shades the colour and, by its slope, the light.
let detail: THREE.DataTexture | null = null;
export function detailTex() {
  if (detail) return detail;
  const N = 512;
  const px = new Uint8Array(N * N * 4);
  const n8 = tileNoise('hd8', 8);
  const n16 = tileNoise('hd16', 16);
  const n32 = tileNoise('hd32', 32);
  const n64 = tileNoise('hd64', 64);
  const n128 = tileNoise('hd128', 128);
  const n256 = tileNoise('hd256', 256);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      const a = n8(u * 8, v * 8);
      const b = n16(u * 16, v * 16);
      const c = n32(u * 32, v * 32);
      const d = n64(u * 64, v * 64);
      const e = n128(u * 128, v * 128);
      const f = n256(u * 256, v * 256);
      const k = (y * N + x) * 4;
      px[k] = 255 * (0.42 * f + 0.3 * e + 0.16 * d + 0.12 * b);
      // long grass: clumps, with blades drawn out one way inside them
      const blade = n256(u * 256, v * 64 + b * 2);
      px[k + 1] = 255 * Math.min(1, 0.4 * blade + 0.3 * d + 0.2 * c + 0.18 * (b * a) * 1.6);
      // sand: fine grain and soft raked ripples
      const rip = 0.5 + 0.5 * Math.sin((v * 34 + (b - 0.5) * 1.3 + (a - 0.5) * 1.2) * Math.PI * 2);
      px[k + 2] = 255 * (0.42 * rip + 0.34 * f + 0.24 * c);
      // rock: ridges and cracks
      const r = (q: number) => 1 - Math.abs(q * 2 - 1);
      px[k + 3] = 255 * Math.min(1, 0.44 * r(a) + 0.26 * r(b) + 0.17 * r(c) + 0.13 * r(d));
    }
  detail = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  detail.magFilter = THREE.LinearFilter;
  detail.minFilter = THREE.LinearMipmapLinearFilter;
  detail.generateMipmaps = true;
  detail.anisotropy = 4;
  detail.needsUpdate = true;
  return detail;
}

// How that turf slopes, for ripples on water: what took three looks at the texture each now takes one. Close together in
// r and g, further apart in b and a (slope = (value - 0.5) * 1.25)
let slopes: THREE.DataTexture | null = null;
export function slopeTex() {
  if (slopes) return slopes;
  const from = detailTex();
  const N = from.image.width;
  const src = from.image.data as Uint8Array;
  const px = new Uint8Array(N * N * 4);
  const at = (x: number, y: number) => src[((y % N) * N + (x % N)) * 4] / 255;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const a = at(x, y);
      const k = (y * N + x) * 4;
      [a - at(x + 3, y), a - at(x, y + 3), a - at(x + 6, y), a - at(x, y + 6)].forEach((d, i) => (px[k + i] = Math.max(0, Math.min(255, Math.round((d * 0.8 + 0.5) * 255)))));
    }
  slopes = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  slopes.wrapS = slopes.wrapT = THREE.RepeatWrapping;
  slopes.magFilter = THREE.LinearFilter;
  slopes.minFilter = THREE.LinearMipmapLinearFilter;
  slopes.generateMipmaps = true;
  slopes.needsUpdate = true;
  return slopes;
}

// A spray of leaves (or needles) on a clear ground, for the cards a crown is built from
const sprays = new Map<string, THREE.CanvasTexture>();
export function sprayTex(kind: 'leaf' | 'needle') {
  const hit = sprays.get(kind);
  if (hit) return hit;
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  const rng = makeRng(`spray:${kind}`);
  const n = kind === 'leaf' ? 230 : 340;
  for (let i = 0; i < n; i++) {
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * N * 0.4;
    const x = N / 2 + Math.cos(a) * r;
    const y = N / 2 + Math.sin(a) * r;
    // back leaves dark, front ones light: depth inside one card
    const v = Math.round(105 + (i / n) * 120 + rng.next() * 30);
    g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
    g.save();
    g.translate(x, y);
    if (kind === 'leaf') {
      g.rotate(rng.next() * Math.PI * 2);
      const l = 7 + rng.next() * 7;
      g.beginPath();
      g.ellipse(0, 0, l, l * 0.5, 0, 0, Math.PI * 2);
    } else {
      // needles hang down and out from the middle of the spray
      g.rotate(a + (rng.next() - 0.5) * 0.7);
      g.beginPath();
      g.ellipse(0, 0, 15 + rng.next() * 10, 2.1, 0, 0, Math.PI * 2);
    }
    g.fill();
    g.restore();
  }
  // the clear parts keep a mid grey, so the edges of leaves don't go dark when the card is drawn small
  const img = g.getImageData(0, 0, N, N);
  for (let i = 0; i < img.data.length; i += 4) if (img.data[i + 3] < 8) img.data[i] = img.data[i + 1] = img.data[i + 2] = 170;
  const t = new THREE.DataTexture(new Uint8Array(img.data.buffer), N, N, THREE.RGBAFormat) as unknown as THREE.CanvasTexture;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  sprays.set(kind, t);
  return t;
}
