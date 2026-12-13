// Station D. The Earth in dust: real coastlines drawn in bright grains, land filled with fainter ones, grains
// always shedding off the edges. One orange dot hops from country to country, leaving an arc of dust behind it;
// where it lands it pings (rings spread over the surface) and that country lights up.
// The globe turns to keep the dot facing the camera.
import * as THREE from 'three';
import { rng, gaussOf, sm, pointsMaterial } from './fx.js';
import { LAND, BORDERS, COUNTRIES } from './earth-data.js';

const R = 6;
// [lon, lat] of each stop, always travelling round the world eastward. Same order as COUNTRIES (tools/build-earth.mjs).
const ROUTE = [
  [-74, 40.7],    // United States
  [-0.5, 51.8],   // United Kingdom
  [5, 8],         // Nigeria
  [26, -29],      // South Africa
  [54.5, 24],     // UAE
  [76, 21],       // India
  [108, -7],      // Indonesia
  [146, -32],     // Australia
  [139, 36.2],    // Japan
  [-101, 21],     // Mexico
  [-49, -14],     // Brazil
];
const STOPS = ROUTE.length;
const HOP = 2.9, FLY = 0.6;             // seconds per hop, and the share of it spent in the air
const PING = 2.3;                       // seconds a ping lasts

const VERT = /* glsl */`
uniform float uTime, uT, uAlpha, uPix, uRoute, uPing, uActive;
uniform vec3 uHead, uPingAt;
attribute vec3 aA, aB, aCloud;
attribute vec4 aP;     // dust: country, shed, glow only, - | arc: position along it, hop, lift, - | ring: angle, ring
attribute vec4 aSeed;  // seed, kind (0 fill, 1 coast, 2 border, 3 sea, 4 arc, 5 ring, 6 dot), size, tint
varying vec3 vC;
varying float vA;
const float STOPS = ${STOPS.toFixed(1)}, R = ${R.toFixed(1)};
void main(){
  float kind = aSeed.y, seed = aSeed.x, k = seed * 6.2832;
  vec3 org = vec3(1.0, 0.36, 0.0), gold = vec3(1.0, 0.72, 0.32), white = vec3(1.0, 0.93, 0.84);
  vec3 p = aA * R, col = gold; float alpha = 0.0, size = 0.6 + aSeed.z, back = 0.1, lifted = 0.0;
  if (kind < 3.5) {
    // the country the dot just reached lights up, then cools
    float on = (1.0 - step(0.5, abs(aP.x - uActive))) * smoothstep(0.0, 0.07, uPing) * (1.0 - smoothstep(0.35, 1.0, uPing));
    if (kind < 0.5)      { col = mix(gold, org, aSeed.w) * 0.8; alpha = 0.5; }
    else if (kind < 1.5) { col = mix(gold, white, aSeed.w * 0.6) * 1.3; alpha = 0.85; }
    else if (kind < 2.5) { col = org * 0.9; alpha = 0.4; }
    else                 { col = mix(org, white, 0.35) * 0.5; alpha = 0.16; }
    alpha *= 1.0 - aP.z;
    col = mix(col, org * 1.25, on); alpha = mix(alpha, 0.6, on); size *= 1.0 + 0.15 * on;
    p += vec3(sin(uTime * 0.8 + k * 4.0), cos(uTime * 0.7 + k * 3.0), sin(uTime * 0.6 + k)) * 0.014;
    if (aP.y > 0.5) {    // grains lifting off the coast and drifting away
      float w = fract(uTime * (0.05 + seed * 0.07) + seed * 7.0);
      vec3 wind = normalize(cross(vec3(0.15, 1.0, 0.1), aA) + aA * 0.9);
      p += wind * w * w * (1.2 + 2.2 * aSeed.w) + vec3(sin(k * 9.0 + w * 5.0), cos(k * 5.0 + w * 4.0), sin(k * 11.0)) * 0.16 * w;
      alpha *= (1.0 - w) * smoothstep(0.0, 0.08, w); col = mix(col, org * 1.2, w); lifted = w;
    }
  } else if (kind < 4.5) {
    // the arc: grains appear as the dot passes, hang, then scatter
    float age = mod(uRoute - aP.y, STOPS) - aP.x;
    float live = step(0.0, age) * (1.0 - smoothstep(0.5, 2.1, age));
    float hot = exp(-max(age, 0.0) * 13.0);
    float an = acos(clamp(dot(aA, aB), -1.0, 1.0));
    vec3 d = (aA * sin((1.0 - aP.x) * an) + aB * sin(aP.x * an)) / sin(an);
    p = d * R * (1.0 + aP.z * sin(3.14159 * aP.x));
    float loose = smoothstep(0.0, 2.1, age);
    p += vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0 + 1.0)) * (0.025 + 0.5 * loose * loose) * (0.3 + aSeed.w);
    col = mix(mix(org, gold, aSeed.w * 0.7), org, hot) * (1.1 + 1.5 * hot);
    alpha = live * (0.42 + 0.5 * hot); size *= 1.0 + 0.7 * hot; back = 0.04; lifted = 1.0;
  } else if (kind < 5.5) {
    // the ping: rings of dust spreading over the surface
    float w = (uPing - aP.y * 0.17) / 0.66;
    float in01 = step(0.0, w) * step(w, 1.0);
    float ang = (1.0 - pow(1.0 - clamp(w, 0.0, 1.0), 2.0)) * 0.27 + (seed - 0.5) * 0.012;
    vec3 e = normalize(cross(vec3(0.0, 1.0, 0.0), uPingAt)), n = cross(uPingAt, e);
    p = (uPingAt * cos(ang) + (e * cos(aP.x) + n * sin(aP.x)) * sin(ang)) * R * 1.006;
    size *= 1.3; col = org * 2.2; alpha = in01 * pow(1.0 - clamp(w, 0.0, 1.0), 1.3) * 0.9; back = 0.0;
  } else {
    p = uHead;
    col = aSeed.w > 0.5 ? vec3(1.0, 0.62, 0.34) * 2.4 : org * 1.8; alpha = aSeed.w > 0.5 ? 1.0 : 0.6;
    size = aSeed.w > 0.5 ? 6.0 : 14.0; back = 0.0; lifted = 1.0;
  }
  float t = smoothstep(seed * 0.45, seed * 0.45 + 0.55, uT);
  if (kind > 3.5) alpha *= smoothstep(0.75, 1.0, uT);
  else {
    float burst = sin(t * 3.14159);
    p = mix(aCloud, p, t) + normalize(vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0)) + 0.001) * burst * 1.4;
    col *= 1.0 + burst * 0.5;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // the far side stays as a faint ghost so the near continents read clearly; the rim catches light
  float f = dot(normalize(normalMatrix * p), normalize(-mv.xyz));
  float front = smoothstep(mix(-0.02, -0.3, lifted), mix(0.22, 0.0, lifted), f);
  alpha *= mix(1.0, mix(back, 1.0, front), t);
  if (kind > 2.5 && kind < 3.5) { float rim = smoothstep(0.42, 0.04, abs(f)) * t; alpha += rim * 0.32; col += org * rim * 0.7; }
  vC = col;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * size * (kind > 5.5 ? 17.0 : 27.0) / -mv.z, (kind > 5.5 ? 30.0 : 14.0) * uPix);
  vA = uAlpha * alpha;
}`;

const RAD = Math.PI / 180;
const dirOf = (lon, lat, out = new THREE.Vector3()) =>
  out.set(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD));

// pick points evenly along a set of outlines (tenths of a degree), by real length on the sphere
function linePicker(lines, r) {
  const segs = [], cum = []; let tot = 0;
  for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) {
    const [x0, y0, x1, y1] = [l[i] / 10, l[i + 1] / 10, l[i + 2] / 10, l[i + 3] / 10];
    if (Math.abs(x0) > 179.8 && Math.abs(x1) > 179.8) continue;    // the map's edge, not a coast
    if (y0 < -89 || y1 < -89 || Math.abs(x1 - x0) > 180) continue;
    tot += Math.hypot((x1 - x0) * Math.cos((y0 + y1) / 2 * RAD), y1 - y0);
    segs.push([x0, y0, x1, y1]); cum.push(tot);
  }
  const pick = (out) => {
    const x = r() * tot; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    const s = segs[lo], t = r();
    return dirOf(s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t, out);
  };
  pick.length_ = tot;
  return pick;
}

// land / sea lookup: the outlines filled into a small map
function landMask() {
  const W = 1440, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.beginPath();
  for (const l of LAND) { for (let i = 0; i < l.length; i += 2) x[i ? 'lineTo' : 'moveTo']((l[i] / 10 + 180) * 4, (90 - l[i + 1] / 10) * 4); x.closePath(); }
  x.fill('evenodd');
  const d = x.getImageData(0, 0, W, H).data;
  return (lon, lat) => d[(Math.min(H - 1, Math.floor((90 - lat) * 4)) * W + Math.min(W - 1, Math.floor((lon + 180) * 4))) * 4 + 3] > 127;
}
const inside = (l, x, y) => {
  let c = false;
  for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) {
    if ((l[i + 1] > y) !== (l[j + 1] > y) && x < (l[j] - l[i]) * (y - l[i + 1]) / (l[j + 1] - l[i + 1]) + l[i]) c = !c;
  }
  return c;
};

export function buildGlobe(N) {
  const r = rng(41), gauss = gaussOf(r);
  const MAX = Math.ceil(N * 1.3) + 1000;       // N sets the density; the parts below add up to a bit more
  const F = (k) => new Float32Array(MAX * k);
  const A = F(3), B = F(3), cloud = F(3), P = F(4), seed = F(4);
  const d = new THREE.Vector3(), e = new THREE.Vector3();
  let i = 0;
  const put = (kind, size, tint, p0 = 0, p1 = 0, p2 = 0) => {
    if (i >= MAX) return;
    A.set([d.x, d.y, d.z], i * 3); B.set([e.x, e.y, e.z], i * 3); P.set([p0, p1, p2, 0], i * 4); seed.set([r(), kind, size, tint], i * 4); i++;
  };
  const jitter = (k) => d.set(d.x + gauss() * k, d.y + gauss() * k, d.z + gauss() * k);

  // coastlines: most grains sit on the line, some hang around it, some are always blowing off
  const coast = linePicker(LAND, r);
  for (let c = Math.round(N * 0.36); c--;) {
    coast(d); const shed = r() < 0.24, soft = r() < 0.2;
    jitter(soft ? 0.011 : 0.0022);
    put(1, soft ? 0.2 + r() * 0.4 : 0.35 + r() * r() * 0.9, r(), -1, shed ? 1 : 0);
  }
  const border = linePicker(BORDERS, r);
  for (let c = Math.round(N * 0.08); c--;) { border(d); jitter(0.0015); put(2, 0.15 + r() * 0.3, r(), -1); }

  // land fill and a thin scatter over the sea, on an even spiral
  const isLand = landMask(), nFill = Math.round(N * 0.24), cand = Math.round(nFill / 0.29), golden = Math.PI * (3 - Math.sqrt(5));
  for (let c = 0; c < cand; c++) {
    const y = 1 - (c + 0.5) / cand * 2, rr = Math.sqrt(1 - y * y), th = golden * c;
    d.set(Math.cos(th) * rr, y, Math.sin(th) * rr); jitter(0.005).normalize();
    const lon = Math.atan2(d.x, d.z) / RAD, lat = Math.asin(d.y) / RAD;
    if (isLand(lon, lat)) {
      const id = COUNTRIES.findIndex((rings) => rings.some((l) => inside(l, lon * 10, lat * 10)));
      put(0, 0.2 + r() * 0.55, r(), id, r() < 0.04 ? 1 : 0);
    } else if (r() < 0.16) put(3, 0.1 + r() * 0.35, r(), -1);
  }
  // outlines of the route's countries, only seen while lit
  COUNTRIES.forEach((rings, id) => {
    const pick = linePicker(rings, r);
    for (let c = Math.min(Math.round(N * 0.018), Math.round(pick.length_ * N * 0.00008) + 40); c--;) { pick(d); jitter(0.002); put(1, 0.4 + r() * 0.7, r(), id, 0, 1); }
  });
  // arcs, ping rings, the dot
  const dirs = ROUTE.map(([lon, lat]) => dirOf(lon, lat));
  const lifts = dirs.map((a, h) => 0.05 + a.angleTo(dirs[(h + 1) % STOPS]) * 0.13);
  const per = Math.round(N * 0.012);
  dirs.forEach((a, h) => { d.copy(a); e.copy(dirs[(h + 1) % STOPS]); for (let c = 0; c < per; c++) put(4, 0.3 + r() * 0.8, r(), (c + r()) / per, h, lifts[h]); });
  for (let q = 0; q < 3; q++) for (let c = 0; c < 260; c++) put(5, 0.4 + r() * 0.6, r(), (c + r()) / 260 * 6.2832, q);
  put(6, 1, 0); put(6, 1, 1);

  const count = i;
  for (let k = 0; k < count; k++) {
    const rad = 9 + Math.pow(r(), 0.6) * 14, a = r() * 6.2832;
    cloud.set([Math.cos(a) * rad, gauss() * 5, Math.sin(a) * rad], k * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3));
  g.setAttribute('aA', new THREE.BufferAttribute(A, 3));
  g.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  g.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3));
  g.setAttribute('aP', new THREE.BufferAttribute(P, 4));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setDrawRange(0, count);
  const u = {
    uTime: { value: 0 }, uT: { value: 0 }, uAlpha: { value: 0 }, uPix: { value: 1 },
    uRoute: { value: 0 }, uPing: { value: 0 }, uActive: { value: 0 }, uHead: { value: new THREE.Vector3() }, uPingAt: { value: new THREE.Vector3(0, 0, 1) },
  };
  const points = new THREE.Points(g, pointsMaterial(u, VERT));
  points.frustumCulled = false;
  points.scale.setScalar(0.88);   // clear of the caption (main.js sets this per screen shape)

  // longitudes unwrapped eastward, so the globe keeps turning the same way round
  const lonAt = [ROUTE[0][0]];
  for (let h = 1; h <= STOPS; h++) { const step = ROUTE[h % STOPS][0] - ROUTE[h - 1][0]; lonAt.push(lonAt[h - 1] + (step < -180 ? step + 360 : step)); }
  let clock = 0, yaw = null, pitch = 0;

  // dt = seconds since the last frame; face = the camera's bearing from the globe, so "facing us" is exact
  function update(time, dt, face, reduce) {
    u.uTime.value = time;
    if (u.uT.value > 0.8 && !reduce) clock += dt;
    const x = (reduce ? PING * 0.3 : clock + PING * 0.1) / HOP + 1 - 1e-6;       // opens with the dot landing on the first stop
    const n = Math.floor(x), q = x - n, loop = Math.floor((n - 1) / STOPS), h = (n - 1 + STOPS) % STOPS, h1 = (h + 1) % STOPS;
    // each hop: rest (the ping plays), then fly
    const rest = 1 - FLY, w = sm(rest, 1, q);
    u.uRoute.value = h + w;
    const a = dirs[h], b = dirs[h1], an = a.angleTo(b);
    u.uHead.value.copy(a).multiplyScalar(Math.sin((1 - w) * an)).addScaledVector(b, Math.sin(w * an)).divideScalar(Math.sin(an))
      .multiplyScalar(R * (1.004 + lifts[h] * Math.sin(Math.PI * w)));
    u.uPing.value = Math.min(1, q * HOP / PING);
    u.uPingAt.value.copy(a); u.uActive.value = h;
    // turn with the dot, a little behind it
    const lon = lonAt[h] + (lonAt[h + 1] - lonAt[h]) * w + loop * 360;
    const lat = ROUTE[h][1] + (ROUTE[h1][1] - ROUTE[h][1]) * w;
    const ty = -lon * RAD, tp = 0.1 + lat * RAD * 0.55;
    if (yaw === null || reduce) { yaw = ty; pitch = tp; }
    const e1 = 1 - Math.exp(-dt * 2.6);
    yaw += (ty - yaw) * e1; pitch += (tp - pitch) * e1;
    points.rotation.set(pitch, yaw + face, 0);
  }
  return { points, u, update };
}
