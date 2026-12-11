// The crumbs: one particle system that lives in four arrangements and moves between them on scroll.
//   0 MARK   on the surface of the logo (they peel off where it burns)
//   1 GRAIN  a wide, slow field of grains (the origin of money)
//   2 TIME   orbital rings, inner ones faster (store of value across time)
//   3 SPACE  a cosmic web of nodes and filaments, with orange pulses running along it (value moving across space)
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from './mark.js';

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const VERT = /* glsl */`
uniform float uTime, uT, uDissolve, uPix;
uniform int uA, uB;
uniform mat4 uMarkM;
attribute vec3 aMark, aDrift, aRing, aWebA, aWebB;
attribute vec4 aWebP, aSeed;   // aSeed: seed, mover, size, warmth
varying vec3 vC;
varying float vA;
${NOISE}
vec3 statePos(int s){
  if (s == 0) return (uMarkM * vec4(aMark, 1.0)).xyz;
  if (s == 1) {
    float k = aSeed.x * 6.2832;
    return aDrift + vec3(sin(uTime * 0.07 + k), sin(uTime * 0.05 + k * 1.7) * 0.6, cos(uTime * 0.06 + k)) * 0.35;
  }
  if (s == 2) {
    float r = aRing.x;
    float a = aRing.y + uTime * 0.9 / pow(r, 1.5);
    vec3 p = vec3(cos(a) * r, aRing.z, sin(a) * r);
    float c = cos(0.5), sn = sin(0.5);
    return vec3(p.x, p.y * c - p.z * sn, p.y * sn + p.z * c);
  }
  float t = aWebP.x;
  if (aSeed.y > 0.5) t = fract(t + uTime * (0.02 + aSeed.x * 0.04));
  return mix(aWebA, aWebB, t) + aWebP.yzw;
}
void main(){
  vec3 pa = statePos(uA), pb = statePos(uB);
  bool mk = (uA == 0 || uB == 0);
  float dn = dissolveNoise(aMark);
  float st = mk ? dn : aSeed.x;
  float t = smoothstep(st * 0.6, st * 0.6 + 0.4, uT);
  vec3 p = mix(pa, pb, t);
  float fly = sin(t * 3.14159);
  p += vec3(sin(aSeed.x * 91.0), cos(aSeed.x * 57.0), sin(aSeed.x * 33.0)) * fly * 1.1;

  // On the mark, a crumb only shows where the solid surface has burned away.
  float markW = (uA == 0 ? 1.0 - t : 0.0) + (uB == 0 ? t : 0.0);
  float shown = mix(1.0, step(dn + 0.0001, uDissolve), clamp(markW, 0.0, 1.0));
  float hot = mk ? (1.0 - abs(t * 2.0 - 1.0)) + markW * 0.6 : 0.0;

  vec3 white = vec3(1.0, 0.95, 0.88), org = vec3(1.0, 0.36, 0.0);
  vC = mix(white, org, clamp(aSeed.w + hot + aSeed.y, 0.0, 1.0)) * (1.0 + aSeed.y * 1.6 + hot * 1.4);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPix * (0.7 + aSeed.z + aSeed.y) * 17.0 / -mv.z;
  vA = shown * (0.24 + 0.3 * aSeed.z);
}`;

const FRAG = /* glsl */`
varying vec3 vC;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.08, d) * vA;
  if (a <= 0.002) discard;
  gl_FragColor = vec4(vC * a, 1.0);
}`;

export function buildCrumbs(geoms, N) {
  const r = rng(7);
  const gauss = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * r()); };
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(geoms))).build();

  // cosmic web: nodes joined to their nearest neighbours
  const nodes = [];
  for (let i = 0; i < 84; i++) nodes.push(new THREE.Vector3((r() * 2 - 1) * 15, gauss() * 3.2, -14 + r() * 18));
  const edges = [], seen = new Set();
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => [a.distanceToSquared(b), j]).sort((x, y) => x[0] - y[0]);
    for (let k = 1; k <= 3; k++) {
      const j = near[k][1], key = i < j ? i + '-' + j : j + '-' + i;
      if (!seen.has(key)) { seen.add(key); edges.push([i, j]); }
    }
  });
  const cum = []; let tot = 0;
  edges.forEach(([i, j]) => { tot += nodes[i].distanceTo(nodes[j]); cum.push(tot); });
  const pickEdge = () => { const x = r() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return edges[lo]; };

  const A = (n) => new Float32Array(N * n);
  const mark = A(3), drift = A(3), ring = A(3), wa = A(3), wb = A(3), wp = A(4), seed = A(4);
  const v = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    sampler.sample(v, nrm);
    v.addScaledVector(nrm, -r() * 0.03);
    mark.set([v.x, v.y, v.z], i * 3);

    const rad = 3.5 + Math.pow(r(), 0.8) * 16, an = r() * 6.2832;
    drift.set([Math.cos(an) * rad * 0.8 + 3, gauss() * 1.5 + Math.sin(an * 3) * 0.6, Math.sin(an) * rad * 0.7 - 5], i * 3);

    const band = Math.floor(r() * 12);
    ring.set([2.7 + band * 0.72 + gauss() * 0.04 * (1 + band * 0.12), r() * 6.2832, gauss() * 0.03], i * 3);

    const mover = r() < 0.045 ? 1 : 0;
    if (!mover && r() < 0.28) {
      const nd = nodes[Math.floor(r() * nodes.length)];
      wa.set([nd.x, nd.y, nd.z], i * 3); wb.set([nd.x, nd.y, nd.z], i * 3);
      wp.set([0, gauss() * 0.3, gauss() * 0.3, gauss() * 0.3], i * 4);
    } else {
      const [a, b] = pickEdge(), t = r(), th = mover ? 0.01 : 0.05 + 0.09 * Math.sin(t * Math.PI);
      wa.set([nodes[a].x, nodes[a].y, nodes[a].z], i * 3); wb.set([nodes[b].x, nodes[b].y, nodes[b].z], i * 3);
      wp.set([t, gauss() * th, gauss() * th, gauss() * th], i * 4);
    }
    const warm = (band === 3 || band === 8) ? 0.85 : (r() < 0.12 ? 0.7 : r() * 0.15);
    seed.set([r(), mover, 0.4 + r() * r() * 1.6, warm], i * 4);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aMark', new THREE.BufferAttribute(mark, 3));
  g.setAttribute('aDrift', new THREE.BufferAttribute(drift, 3));
  g.setAttribute('aRing', new THREE.BufferAttribute(ring, 3));
  g.setAttribute('aWebA', new THREE.BufferAttribute(wa, 3));
  g.setAttribute('aWebB', new THREE.BufferAttribute(wb, 3));
  g.setAttribute('aWebP', new THREE.BufferAttribute(wp, 4));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));

  const uniforms = {
    uTime: { value: 0 }, uT: { value: 0 }, uDissolve: { value: 0 }, uPix: { value: 1 },
    uA: { value: 0 }, uB: { value: 0 }, uMarkM: { value: new THREE.Matrix4() },
  };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;

  // faint filaments drawn under the web
  const lp = [];
  edges.forEach(([i, j]) => lp.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z));
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  }));

  return { points, uniforms, lines };
}
