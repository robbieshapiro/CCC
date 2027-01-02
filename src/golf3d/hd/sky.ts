import * as THREE from 'three';
import { detailTex } from './noise';

export type SkyLook = { top: string; mid: string; low: string; sun: THREE.Vector3; sunColor: string; clouds: number; glow: number };

// The sky in one direction, shared by the dome and by the water that reflects it
export const SKY_GLSL = /* glsl */ `
uniform vec3 uTop, uMid, uLow, uSun, uSunCol; uniform float uCloud, uGlow, uSkyT; uniform vec2 uDrift; uniform sampler2D uSkyTex;
vec3 skyAt(vec3 d, float disc) {
  float y = max(d.y, 0.);
  vec3 c = mix(uLow, uMid, smoothstep(0., 0.2, y));
  c = mix(c, uTop, smoothstep(0.12, 0.75, y));
  float s = max(dot(d, uSun), 0.);
  // light scattered round the sun, and a warm wash along the horizon under it
  c += uSunCol * uGlow * (pow(s, 6.) * 0.1 + pow(s, 48.) * 0.22);
  float cl = 0.;
  if (uCloud > 0. && d.y > 0.01) {
    vec2 q = d.xz / (d.y + 0.16);
    vec2 w = -uDrift * uSkyT;
#ifdef CALM_SKY
    // (in the water, where the ripples break it up anyway: one look at the clouds, not four)
    vec4 n1 = texture2D(uSkyTex, q * 0.052 + w);
    cl = smoothstep(0.66 - uCloud * 0.2, 0.9 - uCloud * 0.12, n1.a * 0.7 + 0.14) * smoothstep(0.01, 0.16, d.y);
    c = mix(c, mix(uMid * 0.72 + 0.1, vec3(1.) * (0.86 + 0.3 * uSunCol), 0.6), cl * 0.9);
#else
    vec4 n1 = texture2D(uSkyTex, q * 0.052 + w), n2 = texture2D(uSkyTex, q * 0.17 + w * 1.7), n3 = texture2D(uSkyTex, q.yx * 0.5 + w * 2.4);
    float n = n1.a * 0.55 + n2.a * 0.3 + n3.r * 0.15;
    cl = smoothstep(0.66 - uCloud * 0.2, 0.9 - uCloud * 0.12, n) * smoothstep(0.01, 0.16, d.y);
    // lit from the sun's side, grey underneath
    float up = texture2D(uSkyTex, q * 0.052 + w + uSun.xz * 0.012).a;
    vec3 lit = mix(uMid * 0.72 + 0.1, vec3(1.) * (0.86 + 0.3 * uSunCol), clamp(0.55 + (n1.a - up) * 3.2 + pow(s, 8.) * 0.4, 0., 1.));
    c = mix(c, lit, cl * 0.9);
#endif
  }
  c += uSunCol * disc * smoothstep(0.99955, 0.9998, s) * (1. - cl) * 12.;
  return c;
}
`;

export function skyUniforms(l: SkyLook) {
  return {
    uTop: { value: new THREE.Color(l.top) },
    uMid: { value: new THREE.Color(l.mid) },
    uLow: { value: new THREE.Color(l.low) },
    uSun: { value: l.sun.clone().normalize() },
    uSunCol: { value: new THREE.Color(l.sunColor) },
    uCloud: { value: l.clouds },
    uGlow: { value: l.glow },
    uSkyT: { value: 0 },
    uDrift: { value: new THREE.Vector2(-0.0011, -0.0004) }, // the clouds go with the day's wind (engine.ts)
    uSkyTex: { value: detailTex() },
  };
}
export type SkyUniforms = ReturnType<typeof skyUniforms>;

export function skyDome(u: SkyUniforms) {
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * 0.999999; }',
    fragmentShader: `varying vec3 vD;\n${SKY_GLSL}\nvoid main() { gl_FragColor = vec4(skyAt(normalize(vD), uGlow > 0. ? 1. : 0.), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2100, 48, 24), m);
  dome.renderOrder = 10; // after everything solid, at the very back, so only the sky you can see is worked out
  dome.frustumCulled = false;
  return dome;
}

// what shiny things and shaded sides see: the same sky, blurred
export function skyEnvironment(renderer: THREE.WebGLRenderer, u: SkyUniforms, ground: THREE.Color) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  const soft = { ...u, uGlow: { value: 0 } };
  const dome = skyDome(soft as SkyUniforms);
  dome.scale.setScalar(0.03);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ground }));
  floor.position.y = -3;
  s.add(dome, floor);
  const rt = pm.fromScene(s, 0.02, 0.1, 200);
  pm.dispose();
  dome.geometry.dispose();
  (dome.material as THREE.Material).dispose();
  floor.geometry.dispose();
  return rt;
}
