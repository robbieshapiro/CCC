import * as THREE from 'three';
import { HEIGHT_GLSL, type Ground } from './ground';
import { SKY_GLSL, type SkyUniforms } from './sky';

// Water: the sky (and the dark of the hills) in it, more the flatter you look; clear in the shallows and deep in the
// middle; ripples running with the wind, the sun broken up on them, and a line of foam where it meets the land.
export type WaterLook = { color: string; swell: number; hills: boolean };

export function waterMaterial(l: WaterLook, sky: SkyUniforms, ground: Ground['uniforms'], fogColor: THREE.Color, reach: { value: THREE.Vector2 }, wind: { value: THREE.Vector2 }) {
  const deep = new THREE.Color(l.color);
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      ...sky,
      ...ground,
      uDeep: { value: deep.clone().multiplyScalar(0.42) },
      uShoal: { value: deep.clone().lerp(new THREE.Color('#bfe9dc'), 0.32) },
      uSwell: { value: l.swell },
      uHills: { value: l.hills ? 1 : 0 },
      uFogC: { value: fogColor },
      uFogD: reach,
      uBlow: wind,
    },
    vertexShader: /* glsl */ `
      uniform float uSkyT, uSwell; varying vec3 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        w.y += (sin(uSkyT * 1.3 + w.x * 0.09 + w.z * 0.06) + sin(uSkyT * 0.9 - w.x * 0.05 + w.z * 0.11)) * 0.5 * uSwell;
        vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vP; uniform sampler2D uDet; uniform vec3 uDeep, uShoal, uFogC; uniform vec2 uFogD, uBlow; uniform float uSwell, uHills; uniform vec4 uBounds;
      ${HEIGHT_GLSL}
      ${SKY_GLSL}
      vec2 slopeAt(vec2 p, float e) {
        float a = texture2D(uDet, p).r, b = texture2D(uDet, p + vec2(e, 0.)).r, c = texture2D(uDet, p + vec2(0., e)).r;
        return vec2(a - b, a - c);
      }
      void main() {
        vec3 toEye = cameraPosition - vP; float dist = length(toEye); vec3 v = toEye / dist;
        // (a pattern looked up at p - blow runs the way the wind does)
        vec2 p = vP.xz; vec2 blow = uBlow * uSkyT;
        float calm = 1. / (1. + dist * 0.006);
        vec2 n = slopeAt(p / 95. - blow * 0.006, 0.006) * 1.0 + slopeAt(p.yx / 38. - blow.yx * 0.011, 0.008) * 0.8 + slopeAt(p / 13. - blow * 0.03, 0.012) * 0.5 * calm;
        vec3 N = normalize(vec3(n.x, 1.6 / (0.55 + uSwell * 1.6), n.y));
        // looking flat across it, the ripples even out
        N = normalize(mix(N, vec3(0., 1., 0.), smoothstep(120., 1400., dist) * 0.75));
        vec3 r = reflect(-v, N); r.y = abs(r.y);
        float fres = 0.025 + 0.975 * pow(1. - max(dot(N, v), 0.), 5.);
        bool on = p.x > uBounds.x && p.x < uBounds.z && -p.y > uBounds.y && -p.y < uBounds.w;
        float depth = on ? max(vP.y - groundH(p), 0.) : 9.;
        vec3 body = mix(uShoal, uDeep, 1. - exp(-depth * 0.42));
        body *= 0.55 + 0.6 * max(uSun.y, 0.25);
        vec3 sky = skyAt(normalize(r), 0.);
        // hills round the water stand in it upside down
        sky = mix(sky, uFogC * vec3(0.24, 0.29, 0.27), uHills * (1. - smoothstep(0.16, 0.42, r.y + n.x * 0.5)) * 0.85);
        // the water's own colour carries through it, as a glacial lake's does
        sky *= mix(vec3(1.), uShoal * 1.5, 0.45);
        vec3 c = mix(body, sky, clamp(fres, 0., 0.68));
        float sp = max(dot(normalize(uSun + v), N), 0.);
        c += uSunCol * uGlow * (pow(sp, 420.) * 5. + pow(sp, 60.) * 0.16);
        float lace = texture2D(uDet, p / 9. - blow * 0.01).a;
        float beat = 0.5 + 0.5 * sin(uSkyT * 0.8 + p.x * 0.05 + p.y * 0.04);
        float foam = on ? smoothstep(0.3 + beat * 0.35, 0.04, depth) * smoothstep(0.42, 0.62, lace) : 0.;
        c = mix(c, vec3(0.93, 0.96, 0.95), foam * 0.75);
        float a = on ? mix(0.35, 0.97, 1. - exp(-depth * 0.9)) : 1.;
        a = max(a, max(fres, foam * 0.9)) * (on ? smoothstep(0., 0.12, depth) : 1.);
        c = mix(c, uFogC, smoothstep(uFogD.x, uFogD.y, dist));
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
