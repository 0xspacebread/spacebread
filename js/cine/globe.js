// Station D. A globe made of dust (abstract continents of dots), with streams of orange and gold crumbs
// arcing between points on it: value moving across space.
import * as THREE from 'three';
import { rng, gaussOf, pointsMaterial } from './fx.js';

const R = 6;

const VERT = /* glsl */`
uniform float uTime, uT, uAlpha, uPix;
attribute vec3 aA, aB, aCloud;
attribute vec4 aP;     // land: unused | arc: t0, speed, lift, - | node: phase
attribute vec4 aSeed;  // seed, kind (0 land, 1 arc, 2 node), size, tint
varying vec3 vC;
varying float vA;
void main(){
  float kind = aSeed.y, k = aSeed.x * 6.2832;
  vec3 p; vec3 col; float alpha, size = 0.6 + aSeed.z;
  vec3 org = vec3(1.0, 0.36, 0.0), gold = vec3(1.0, 0.74, 0.35), white = vec3(1.0, 0.93, 0.84);
  if (kind < 0.5) {
    p = aA; col = mix(white, gold, aSeed.w) * 0.75; alpha = 0.32;
  } else if (kind < 1.5) {
    float u = fract(aP.x + uTime * aP.y);
    vec3 d = normalize(mix(aA, aB, u));
    p = d * ${R.toFixed(1)} * (1.0 + aP.z * sin(3.14159 * u));
    float packet = pow(0.5 + 0.5 * sin(aP.x * 46.0), 8.0);
    float ends = smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.94, u);
    col = mix(org, gold, aSeed.w) * (0.5 + 1.8 * packet);
    alpha = (0.25 + 0.6 * packet) * ends;
    size *= 1.0 + packet * 0.6;
  } else {
    float pulse = 0.5 + 0.5 * sin(uTime * 3.0 + aP.x * 6.2832);
    p = aA * 1.01; col = org * (1.2 + pulse); alpha = 0.7; size = 2.4 + pulse * 1.6;
  }
  float t = smoothstep(aSeed.x * 0.45, aSeed.x * 0.45 + 0.55, uT);
  float burst = sin(t * 3.14159);
  p = mix(aCloud, p, t) + normalize(vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0)) + 0.001) * burst * 1.4;
  vC = col * (1.0 + burst * 0.5);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * size * 17.0 / -mv.z, 14.0 * uPix);
  vA = uAlpha * alpha;
}`;

export function buildGlobe(N) {
  const r = rng(41), gauss = gaussOf(r);
  // abstract continents: periodic-free 3D value noise on the sphere
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
             L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
  };
  const land = (d) => vn(d.x * 1.6 + 5, d.y * 1.6, d.z * 1.6) * 0.65 + vn(d.x * 4 + 1, d.y * 4, d.z * 4) * 0.35;

  const nLand = Math.round(N * 0.42), nArcs = 34, nNode = nArcs * 2, nArc = N - nLand - nNode;
  const F = (k) => new Float32Array(N * k);
  const A = F(3), B = F(3), cloud = F(3), P = F(4), seed = F(4);
  const d = new THREE.Vector3();
  let i = 0;
  const landPts = [];
  const golden = Math.PI * (3 - Math.sqrt(5)), cand = nLand * 3;
  for (let c = 0; c < cand && i < nLand; c++) {
    const y = 1 - (c + 0.5) / cand * 2, rr = Math.sqrt(1 - y * y), th = golden * c;
    d.set(Math.cos(th) * rr, y, Math.sin(th) * rr);
    const isLand = land(d) > 0.52;
    if (!isLand && r() > 0.12) continue;
    A.set([d.x * R, d.y * R, d.z * R], i * 3);
    seed.set([r(), 0, isLand ? 0.5 + r() * 0.5 : 0.25, isLand ? r() * 0.5 : 0], i * 4);
    if (isLand) landPts.push(d.clone());
    i++;
  }
  const landCount = i;
  for (let a = 0; a < nArcs; a++) {
    const p0 = landPts[Math.floor(r() * landPts.length)], p1 = landPts[Math.floor(r() * landPts.length)];
    const lift = 0.12 + p0.distanceTo(p1) * 0.22, speed = 0.05 + r() * 0.1, tint = r();
    for (const p of [p0, p1]) {
      A.set([p.x * R, p.y * R, p.z * R], i * 3); P.set([r(), 0, 0, 0], i * 4); seed.set([r(), 2, 1, 0], i * 4); i++;
    }
    const per = Math.floor(nArc / nArcs);
    for (let k = 0; k < per; k++, i++) {
      A.set([p0.x, p0.y, p0.z], i * 3); B.set([p1.x, p1.y, p1.z], i * 3);
      P.set([r(), speed, lift, 0], i * 4);
      seed.set([r(), 1, 0.4 + r() * 0.8, tint], i * 4);
    }
  }
  for (let k = 0; k < N; k++) {
    const rad = 9 + Math.pow(r(), 0.6) * 14, a = r() * 6.2832;
    cloud.set([Math.cos(a) * rad, gauss() * 5, Math.sin(a) * rad], k * 3);
  }
  const count = i;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aA', new THREE.BufferAttribute(A, 3));
  g.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  g.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3));
  g.setAttribute('aP', new THREE.BufferAttribute(P, 4));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setDrawRange(0, count);
  const u = { uTime: { value: 0 }, uT: { value: 0 }, uAlpha: { value: 0 }, uPix: { value: 1 } };
  const points = new THREE.Points(g, pointsMaterial(u, VERT));
  points.frustumCulled = false;
  points.rotation.x = 0.35;
  return { points, u, landCount };
}
