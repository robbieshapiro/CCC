// The skeleton under a golfer's skin, and the sums that pose it: the hands go where the club is, the feet stay where
// they're planted, and the elbows and knees work out the rest.
import * as THREE from 'three';
import type { Build } from '../golfer';
import { ARM, BONES, HIP_Y, LEG, armDir, hipX, jointsOf, shoulderX, SHOULDER_Y } from './figure';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = new THREE.Matrix4();
const X = V();
const Y = V();
const Z = V();

// the turn that points a bone along d with its bend toward p
function facing(d: THREE.Vector3, p: THREE.Vector3, out: THREE.Quaternion) {
  X.copy(d).normalize();
  Y.copy(p).addScaledVector(X, -p.dot(X));
  if (Y.lengthSq() < 1e-8) Y.set(X.z, X.x, X.y).addScaledVector(X, -X.z * X.x - X.x * X.y - X.y * X.z);
  Y.normalize();
  Z.crossVectors(X, Y);
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}

export class Rig {
  readonly bones: THREE.Bone[];
  readonly skeleton: THREE.Skeleton;
  private rest: THREE.Quaternion[]; // how each arm and leg pointed when it was modelled, undone first
  private sh: number;
  private hx: number;

  // hips, spine and head are the golfer's own groups (clothes and hats hang off them)
  constructor(build: Build, hips: THREE.Object3D, spine: THREE.Object3D, head: THREE.Object3D) {
    this.sh = shoulderX(build);
    this.hx = hipX(build);
    const at = jointsOf(build);
    this.bones = BONES.map((n, i) => {
      if (i < 3) return [hips, spine, head][i] as THREE.Bone;
      const b = new THREE.Bone();
      b.name = n;
      (i < 9 ? spine : hips).add(b);
      return b;
    });
    this.skeleton = new THREE.Skeleton(this.bones, at.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y - HIP_Y, -p.z)));
    this.rest = [
      ...[-1, 1].map((s) => facing(armDir(s), V(0, 0, -1), new THREE.Quaternion()).invert()),
      facing(V(0, -1, 0), V(0, 0, 1), new THREE.Quaternion()).invert(),
    ];
  }

  // Put a wrist at `to` (in the spine's space). wristOut is where it got to: an arm is only so long. forward: how far
  // the shoulder comes round in front, for an arm reaching across.
  private p1 = V();
  private d1 = V();
  private e1 = V();
  arm(side: number, to: THREE.Vector3, pole: THREE.Vector3, wristOut: THREE.Vector3, forward = 0) {
    const i = side < 0 ? 3 : 6;
    const rest = this.rest[side < 0 ? 0 : 1];
    const a = this.p1.set(this.sh * side * (1 - 0.35 * forward), SHOULDER_Y, forward);
    const d = this.d1.copy(to).sub(a);
    const reach = (ARM.upper + ARM.fore) * 0.997;
    // the shoulder gives a little toward a long reach, and lifts with a raised arm
    const over = Math.max(0, d.length() - reach);
    a.addScaledVector(d.clone().normalize(), Math.min(0.26, over));
    a.y += 0.1 * Math.max(0, d.y / reach);
    this.two(a, to, ARM.upper, ARM.fore, pole, wristOut);
    const el = this.e1;
    const up = el.clone().sub(a);
    const lo = wristOut.clone().sub(el);
    const bend = this.bendDir.clone();
    const [half, upper, fore] = [this.bones[i], this.bones[i + 1], this.bones[i + 2]];
    upper.position.copy(a);
    facing(up, bend, upper.quaternion).multiply(rest);
    // the cap of the shoulder goes half way with the arm, so it stays round
    half.position.copy(a);
    half.quaternion.identity().slerp(upper.quaternion, 0.55);
    fore.position.copy(el);
    facing(lo, bend, fore.quaternion).multiply(rest);
  }

  // Put an ankle at `to` (in the hips' space)
  leg(side: number, to: THREE.Vector3, pole: THREE.Vector3, ankleOut: THREE.Vector3) {
    const i = side < 0 ? 9 : 11;
    const a = this.p1.set(this.hx * side, 0, 0);
    this.two(a, to, LEG.thigh, LEG.shin, pole, ankleOut);
    const kn = this.e1;
    const bend = this.bendDir.clone();
    this.bones[i].position.copy(a);
    facing(kn.clone().sub(a), bend, this.bones[i].quaternion).multiply(this.rest[2]);
    this.bones[i + 1].position.copy(kn);
    facing(ankleOut.clone().sub(kn), bend, this.bones[i + 1].quaternion).multiply(this.rest[2]);
  }

  private bendDir = V();
  private two(a: THREE.Vector3, to: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, end: THREE.Vector3) {
    const d = to.clone().sub(a);
    const L = Math.max(0.25, Math.min(d.length(), (l1 + l2) * 0.997));
    d.normalize();
    const b = this.bendDir.copy(pole).addScaledVector(d, -pole.dot(d));
    if (b.lengthSq() < 1e-6) b.set(0, 0, 1).addScaledVector(d, -d.z);
    b.normalize();
    const along = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
    const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    this.e1.copy(a).addScaledVector(d, along).addScaledVector(b, h);
    end.copy(a).addScaledVector(d, L);
  }

  // a thing worn on a wrist: where it goes on the forearm bone (0 at the elbow, 1 at the wrist)
  onFore(side: number, share: number) {
    return armDir(side).multiplyScalar(ARM.fore * share);
  }
  fore(side: number) {
    return this.bones[side < 0 ? 5 : 8];
  }
}
