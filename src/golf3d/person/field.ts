// Smooth shapes for the golfers' bodies and clothes. A shape is a field: a function that says how far a point is from
// its surface (negative inside). Fields blend into one another, so an arm grows out of a shoulder with no joint, and
// surface() turns one into a mesh.
import * as THREE from 'three';

export type Field = (x: number, y: number, z: number) => number;

// the nearer of two shapes, blended over a width k where they meet
export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
// what's inside both (a hem cut straight, softly)
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function ball(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) {
  const px = (x - cx) / rx;
  const py = (y - cy) / ry;
  const pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const k1 = Math.sqrt((px / rx) ** 2 + (py / ry) ** 2 + (pz / rz) ** 2);
  return k1 < 1e-5 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}

// a limb from a to b, its radius given along the way (0 at a, 1 at b; past the ends it's rounded off)
export function limbField(a: THREE.Vector3, b: THREE.Vector3, radius: (t: number) => number, flat = 1): Field {
  const d = b.clone().sub(a);
  const l2 = d.lengthSq();
  return (x, y, z) => {
    const px = x - a.x;
    const py = y - a.y;
    const pz = z - a.z;
    const t = Math.max(0, Math.min(1, (px * d.x + py * d.y + pz * d.z) / l2));
    const qx = px - d.x * t;
    const qy = py - d.y * t;
    const qz = (pz - d.z * t) / flat;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - radius(t);
  };
}
// a radius read off [share of the way, radius] pairs, smoothly
export const profile = (p: [number, number][]) => (t: number) => {
  for (let i = 1; i < p.length; i++)
    if (t <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * step(p[i - 1][0], p[i][0], t);
  return p[p.length - 1][1];
};

export type Box = [number, number, number, number, number, number]; // x0 y0 z0 x1 y1 z1

// The surface of a field as a mesh (surface nets: one point in every cell the surface goes through, moved onto it).
// shade: how dark a point is, 1 for none; the creases darken by themselves, from how close the shape is to itself there.
export function surface(f: Field, box: Box, cell: number, shade?: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const [x0, y0, z0, x1, y1, z1] = box;
  const nx = Math.ceil((x1 - x0) / cell) + 1;
  const ny = Math.ceil((y1 - y0) / cell) + 1;
  const nz = Math.ceil((z1 - z0) / cell) + 1;
  const val = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[at(i, j, k)] = f(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const e = cell * 0.35;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        const edge = (a0: number, a1: number, a2: number, b0: number, b1: number, b2: number) => {
          const va = val[at(i + a0, j + a1, k + a2)];
          const vb = val[at(i + b0, j + b1, k + b2)];
          if (va < 0 === vb < 0) return;
          const t = va / (va - vb);
          sx += a0 + (b0 - a0) * t;
          sy += a1 + (b1 - a1) * t;
          sz += a2 + (b2 - a2) * t;
          n++;
        };
        for (let u = 0; u < 2; u++)
          for (let v = 0; v < 2; v++) {
            edge(0, u, v, 1, u, v);
            edge(u, 0, v, u, 1, v);
            edge(u, v, 0, u, v, 1);
          }
        if (!n) continue;
        let x = x0 + (i + sx / n) * cell;
        let y = y0 + (j + sy / n) * cell;
        let z = z0 + (k + sz / n) * cell;
        let gx = 0;
        let gy = 1;
        let gz = 0;
        for (let it = 0; it < 2; it++) {
          gx = f(x + e, y, z) - f(x - e, y, z);
          gy = f(x, y + e, z) - f(x, y - e, z);
          gz = f(x, y, z + e) - f(x, y, z - e);
          const l = Math.hypot(gx, gy, gz) || 1;
          if (it === 0) {
            const d = Math.max(-cell, Math.min(cell, f(x, y, z) * Math.min(1, (2 * e) / l)));
            x -= (gx / l) * d;
            y -= (gy / l) * d;
            z -= (gz / l) * d;
          } else {
            gx /= l;
            gy /= l;
            gz /= l;
          }
        }
        id[at(i, j, k)] = pos.length / 3;
        pos.push(x, y, z);
        nor.push(gx, gy, gz);
        const near = f(x + gx * 0.16, y + gy * 0.16, z + gz * 0.16) / 0.16;
        const c = (0.6 + 0.4 * Math.max(0, Math.min(1, near))) * (shade ? shade(x, y, z) : 1);
        col.push(c, c, c);
      }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const inside = val[at(i, j, k)] < 0;
        if (inside !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !inside);
        if (inside !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !inside);
        if (inside !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !inside);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// Where the front (or, with back, the back) of a shape is at (x, y)
export function frontOf(f: Field, x: number, y: number, back = false) {
  const s = back ? -1 : 1;
  let z = 1.1;
  while (z > -0.6 && f(x, y, z * s) > 0) z -= 0.05;
  let lo = z;
  let hi = z + 0.05;
  for (let i = 0; i < 9; i++) {
    const mid = (lo + hi) / 2;
    if (f(x, y, mid * s) > 0) hi = mid;
    else lo = mid;
  }
  return hi * s;
}

// A strip laid on the front of a shape, following it: a zip, a tie, a lapel, a badge. pts: [x, y, half width] along it.
export function strip(f: Field, pts: [number, number, number][], lift: number, cols = 4, per = 6): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const rows = (pts.length - 1) * per;
  for (let r = 0; r <= rows; r++) {
    const s = Math.min(pts.length - 2, Math.floor(r / per));
    const t = r / per - s;
    const [ax, ay, aw] = pts[s];
    const [bx, by, bw] = pts[s + 1];
    const w = aw + (bw - aw) * t;
    const len = Math.hypot(bx - ax, by - ay) || 1;
    // across the strip: square to the way it runs
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let c = -1; c <= cols + 1; c++) {
      const cc = Math.max(0, Math.min(cols, c));
      const k = (cc / cols) * 2 - 1;
      const x = ax + (bx - ax) * t + nx * w * k;
      const y = ay + (by - ay) * t + ny * w * k;
      // the two edges turn down into the shape, so it has some thickness
      pos.push(x, y, frontOf(f, x, y) + (c === cc ? lift : -0.02));
      uv.push(1 - cc / cols, r / rows);
    }
  }
  const n = cols + 3;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < n - 1; c++) {
      const a = r * n + c;
      idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // whichever way the strip was drawn, it faces out
  let out = 0;
  for (let i = 0; i < g.attributes.normal.count; i++) out += g.attributes.normal.getZ(i);
  if (out < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

// Round-the-body picture coordinates for a pattern: u once round, v up. A triangle over the join gets its own points,
// so the pattern doesn't run backwards across it.
export function wrapUv(g: THREE.BufferGeometry, uvAt: (x: number, y: number, z: number) => [number, number]) {
  const p = g.attributes.position;
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) uv.push(...uvAt(p.getX(i), p.getY(i), p.getZ(i)));
  const idx = Array.from(g.index!.array);
  const extra: number[] = [];
  const twin = new Map<number, number>();
  for (let t = 0; t < idx.length; t += 3) {
    const us = [0, 1, 2].map((k) => uv[idx[t + k] * 2]);
    if (Math.max(...us) - Math.min(...us) < 0.5) continue;
    for (let k = 0; k < 3; k++) {
      if (us[k] > 0.5) continue;
      const v = idx[t + k];
      if (!twin.has(v)) {
        twin.set(v, p.count + extra.length);
        extra.push(v);
      }
      idx[t + k] = twin.get(v)!;
    }
  }
  for (const v of extra) uv.push(uv[v * 2] + 1, uv[v * 2 + 1]);
  if (extra.length)
    for (const name of Object.keys(g.attributes)) {
      const a = g.attributes[name] as THREE.BufferAttribute;
      const n = a.itemSize;
      const arr = new Float32Array((a.count + extra.length) * n);
      arr.set(a.array as Float32Array);
      extra.forEach((v, i) => {
        for (let c = 0; c < n; c++) arr[(a.count + i) * n + c] = a.array[v * n + c];
      });
      g.setAttribute(name, new THREE.BufferAttribute(arr, n));
    }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
