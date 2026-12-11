// Shared bits: seeded random, a burn-away dissolve for any standard material, and a soft point-sprite shader.
import * as THREE from 'three';
import { NOISE } from '../mark.js';

export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const gaussOf = (r) => () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * r()); };
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const band = (x, a, b, c, d) => sm(a, b, x) * (1 - sm(c, d, x));

// Adds uDissolve to a Mesh*Material: fragments whose noise is below it are discarded, with a hot rim at the edge.
// `extra` is GLSL run after the dissolve (vMP = object-space position is available).
export function addDissolve(mat, { rim = 0xff5c00, rimK = 7, scale = 1, extraHead = '', extra = '', vHead = '', vMain = '', uniforms = {}, key = 'd' } = {}) {
  const u = { uDissolve: { value: 0 }, uRim: { value: new THREE.Color(rim) }, ...uniforms };
  mat.userData.u = u;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMP;\n' + vHead)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position;\n' + vMain);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vMP;\nuniform float uDissolve;\nuniform vec3 uRim;\n${NOISE}\n${extraHead}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dn = dissolveNoise(vMP * ${scale.toFixed(3)});
        if (dn < uDissolve) discard;
        float burn = (1.0 - smoothstep(0.0, 0.06, dn - uDissolve)) * step(0.001, uDissolve);
        totalEmissiveRadiance += uRim * burn * ${rimK.toFixed(2)};
        ${extra}`);
  };
  mat.customProgramCacheKey = () => 'dissolve-' + key;
  return u;
}

export const DOT_FRAG = /* glsl */`
varying vec3 vC;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.08, d) * vA;
  if (a <= 0.002) discard;
  gl_FragColor = vec4(vC * a, 1.0);
}`;

export function pointsMaterial(uniforms, vertexShader) {
  return new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader: DOT_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

// A dust "form": particles that gather from a slow cloud (uT = 0) into a shape (uT = 1), each one staggered,
// bursting outward on the way. aSeed = (seed, accent 0..1, size, shade from the surface normal).
// A sheen band sweeps across the form along uSheenDir, like light moving over it.
export const FORM_VERT = /* glsl */`
uniform float uTime, uT, uAlpha, uPix, uSize, uSheen, uSheenW;
uniform vec3 uBase, uAccent, uSheenDir;
attribute vec3 aPos, aCloud;
attribute vec4 aSeed;
varying vec3 vC;
varying float vA;
void main(){
  float k = aSeed.x * 6.2832;
  float t = smoothstep(aSeed.x * 0.45, aSeed.x * 0.45 + 0.55, uT);
  float a = uTime * (0.05 + aSeed.x * 0.08) + k;
  vec3 cl = vec3(aCloud.x * cos(a) - aCloud.z * sin(a), aCloud.y, aCloud.x * sin(a) + aCloud.z * cos(a));
  vec3 p = mix(cl, aPos, t);
  float burst = sin(t * 3.14159);
  p += normalize(vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0)) + 0.001) * burst * (0.6 + 1.2 * aSeed.z);
  p += vec3(sin(uTime * 0.8 + k * 4.0), cos(uTime * 0.7 + k * 3.0), sin(uTime * 0.6 + k)) * 0.012 * t;
  float sw = (dot(aPos, uSheenDir) - uSheen) / uSheenW;
  float sheen = exp(-sw * sw) * t;
  vec3 col = mix(uBase, uAccent, aSeed.y);
  float shade = mix(0.4, 1.0, aSeed.w);
  vC = col * (shade + sheen * 1.5 + burst * 0.6) * (1.0 + aSeed.y * 0.7);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * (0.6 + aSeed.z) * uSize / -mv.z, 12.0 * uPix);
  vA = uAlpha * (0.3 + 0.3 * aSeed.z) * mix(0.55, 1.0, t);
}`;

export function formUniforms(base, accent, size) {
  return {
    uTime: { value: 0 }, uT: { value: 0 }, uAlpha: { value: 0 }, uPix: { value: 1 }, uSize: { value: size },
    uSheen: { value: -99 }, uSheenW: { value: 1.2 }, uSheenDir: { value: new THREE.Vector3(1, 0.5, 0).normalize() },
    uBase: { value: new THREE.Color(...base) }, uAccent: { value: new THREE.Color(...accent) },
  };
}

// Sample points: surfaces (shaded by their normal) and edges (bright), into aPos/aSeed arrays.
const LIGHT = new THREE.Vector3(-0.4, 0.8, 0.55).normalize();
export function makeFormGeometry(total, sources, cloudFn, r) {
  const pos = new Float32Array(total * 3), cloud = new Float32Array(total * 3), seed = new Float32Array(total * 4);
  let i = 0;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const src of sources) {
    const count = Math.round(total * src.share);
    for (let c = 0; c < count && i < total; c++, i++) {
      let shade = 1;
      if (src.sampler) { src.sampler.sample(v, n); shade = Math.max(0, n.dot(LIGHT)) * 0.8 + 0.2; v.addScaledVector(n, (r() - 0.5) * 0.02); }
      else src.point(v);
      if (src.shade !== undefined) shade = src.shade;
      pos.set([v.x, v.y, v.z], i * 3);
      cloud.set(cloudFn(), i * 3);
      seed.set([r(), src.accent || 0, 0.35 + r() * r() * (src.size || 1.4), shade], i * 4);
    }
  }
  for (; i < total; i++) { pos.set([0, -999, 0], i * 3); seed.set([r(), 0, 0, 0], i * 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
  g.setAttribute('aPos', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  return g;
}

// a picker over a set of line segments, weighted by length
export function edgePicker(segments, r) {
  const cum = []; let tot = 0;
  for (const [a, b] of segments) { tot += a.distanceTo(b); cum.push(tot); }
  return (out) => {
    const x = r() * tot; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    const [a, b] = segments[lo];
    return out.lerpVectors(a, b, r());
  };
}
export function edgesOf(geo, threshold = 30) {
  const e = new THREE.EdgesGeometry(geo, threshold), p = e.attributes.position, segs = [];
  for (let i = 0; i < p.count; i += 2) segs.push([new THREE.Vector3().fromBufferAttribute(p, i), new THREE.Vector3().fromBufferAttribute(p, i + 1)]);
  return segs;
}
