import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { story, intro, STORY_LEN, ERA_AT, TURN, toO, fromO, H_AT, H_STEP, PANELS, hOf } from './ui.js';
import { crumbNormalMap, studioEnv } from '../textures.js';
import { sm, band } from './fx.js';
import { buildEntry, ENTRY_SECONDS } from './entry.js';
import { buildBitcoin, CLOUD } from './bitcoin.js';
import { buildEras, ERA_CLOUD } from './eras.js';
import { TURN_SYMBOLS } from './turn.js';
import { buildGold } from './gold.js';
import { buildGlobe } from './globe.js';
import { buildInstitution } from './building.js';
import { buildSpace } from './space.js';
import { buildSignal, SIGNAL_SCALE } from './signal.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches;
const canvas = document.getElementById('gl');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no context');
} catch (e) {
  document.documentElement.classList.add('no-gl');
  throw e;
}
const PR = Math.min(devicePixelRatio, small ? 1.5 : 2);
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 2400);

// ---- stations along the journey
const ST = {
  A: new THREE.Vector3(0, 0, 0),        // the logo, then the bitcoin coin in its place
  H: new THREE.Vector3(80, 0, 0),       // the far end of the sideways row that starts at A
  B: new THREE.Vector3(-38, 8, -70),    // origin: symbols of the eras
  C: new THREE.Vector3(35, -6, -150),   // across time: gold
  D: new THREE.Vector3(-10, 12, -235),  // across space: light
  G: new THREE.Vector3(34, 2, -325),    // the turn: debasement, institutions, ecosystems
  E: new THREE.Vector3(0, -5, -420),    // structure: the institution
  F: new THREE.Vector3(0, 15, -500),    // the close: the logo in dust, in front of the sunrise
};
['B', 'C', 'D', 'G', 'E', 'F'].forEach((k) => ST[k].add(ST.H));   // the rest of the route starts where the row ends

const env = studioEnv(renderer);
const nmap = crumbNormalMap(512);
nmap.repeat.set(1 / 110, 1 / 110);

// A
const open = buildEntry(env, nmap, small ? 22000 : 42000);
open.tu.uPix.value = PR;
open.embers.u.uPix.value = PR;
scene.add(open.holder, open.trail);
let tI = reduce ? 2 : -0.08;
intro.k = reduce ? 1 : 0;
const core = new THREE.PointLight(0xff5c00, 0, 10, 1.6);
scene.add(core);
// A -> H
const coin = buildBitcoin(small ? 26000 : 46000);
coin.u.uPix.value = PR;
scene.add(coin.points);
// B
const eras = buildEras(small ? 24000 : 42000);
eras.u.uPix.value = PR;
eras.points.position.copy(ST.B);
scene.add(eras.points);
// C
const gold = buildGold(small ? 26000 : 46000);
gold.u.uPix.value = PR;
gold.points.position.copy(ST.C);
scene.add(gold.points);
// D
const globe = buildGlobe(small ? 38000 : 70000);
globe.u.uPix.value = PR;
globe.points.position.copy(ST.D);
scene.add(globe.points);
// G
const turn = buildEras(small ? 26000 : 46000, TURN_SYMBOLS);
turn.u.uPix.value = PR;
scene.add(turn.points);
// E (async: waits for the font used in the inscription)
let inst = null;
buildInstitution(small ? 50000 : 90000).then((b) => { inst = b; b.u.uPix.value = PR; b.points.position.copy(ST.E); scene.add(b.points); });

// F
const signal = buildSignal(small ? 40000 : 70000);
signal.u.uPix.value = PR;
signal.points.position.copy(ST.F);
scene.add(signal.points);

// eclipse: behind the new logo at A, and as a huge rising sun behind the institution at E
function eclipseMesh(size) {
  const u = { uTime: { value: 0 }, uI: { value: 0 }, uCore: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform float uTime, uI, uCore; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * 16.0; float r = length(p);
        float core = smoothstep(0.95, 0.75, r);
        float e = max(r - 0.8, 0.0);
        float ang = atan(p.y, p.x);
        float rays = 0.65 + 0.35 * sin(ang * 9.0 + uTime * 0.18) * sin(ang * 5.0 - uTime * 0.11 + r * 0.3);
        vec3 c = vec3(1.0, 0.36, 0.0) * (exp(-e * 2.2) * 0.75 + exp(-e * 0.55) * 0.12) * rays + vec3(1.0, 0.7, 0.42) * core * 0.9 * uCore;
        gl_FragColor = vec4(c * uI * smoothstep(8.0, 5.5, r), 1.0);
      }`,
  }));
  scene.add(m);
  return { m, u };
}
const eclA = eclipseMesh(16), eclE = eclipseMesh(110), eclF = eclipseMesh(48);
eclE.u.uCore.value = 0;

const space = buildSpace(PR);
scene.add(space.group);
const sky = space.group.children[0];

// ---- post
const rt = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(PR);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.7, 0.5, 0.8);
composer.addPass(bloom);
composer.addPass(new OutputPass());
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
});

// ---- the flight. p/l are offsets from a station; sx shifts the picture right of the captions.
const K = (s, st, p, l, fov, roll, sx) => ({ s, p: ST[st].clone().add(new THREE.Vector3(...p)), l: ST[st].clone().add(new THREE.Vector3(...l)), fov, roll, sx });
const via = (s, a, b, f, off, look, fov, roll) => ({ s, p: ST[a].clone().lerp(ST[b], f).add(new THREE.Vector3(...off)), l: look, fov, roll, sx: 0 });
const ROW_FIT = [[0.94, 0], [0.66, 1.3], [0.78, 1.1], [0.68, 1.2], [0.84, 0.6]];   // portrait: size and lift per panel
const ROW0 = 1.3, ROW1 = H_AT + H_STEP * (PANELS - 1) + 0.2;   // the sideways stretch, A to H
const KEYS = [
  K(0.0, 'A', [3.2, -0.8, 11.2], [0.25, 0, 0], 30, 0.04, 0.2),
  K(0.6, 'A', [1.4, -0.3, 8.0], [0.3, 0, 0], 27, 0, 0.14),
  K(ROW0, 'A', [0, 0.4, 17], [0, 0, 0], 36, 0, 0.2),
  K(ROW1, 'H', [0, 0.4, 17], [0, 0, 0], 36, 0, 0.2),
  ...[
  via(2.1, 'H', 'B', 0.15, [-9, 4, 3], ST.H.clone().lerp(ST.B, 0.7), 46, -0.28),
  K(2.6, 'B', [4, 1.2, 17], [0, 0, 0], 36, 0.03, 0.2),
  K(3.85, 'B', [-2.5, 0.4, 15.5], [0, 0, 0], 36, -0.02, 0.2),
  via(4.15, 'B', 'C', 0.5, [0, 7, 12], ST.C.clone(), 50, 0.22),
  K(4.6, 'C', [3.6, 2.2, 10.5], [0, -0.1, 0], 32, -0.04, 0.2),
  K(5.0, 'C', [-3.0, 2.6, 10], [0, -0.1, 0], 32, 0.02, 0.2),
  via(5.25, 'C', 'D', 0.5, [-6, 5, 9], ST.D.clone(), 50, -0.2),
  K(5.65, 'D', [3, 2, 21], [0, 0, 0], 40, 0.05, 0.16),
  K(6.0, 'D', [-4, 3, 19], [0, 0, 0], 40, -0.05, 0.16),
  ].map((k) => ({ ...k, s: fromO(k.s) })),
  via(10.72, 'D', 'G', 0.5, [-6, 5, 13], ST.G.clone(), 48, 0.14),
  K(11.2, 'G', [4, 1.2, 18], [0, 0, 0], 37, 0.03, 0.2),
  K(12.5, 'G', [0, 1.6, 17], [0, 0, 0], 37, 0, 0.2),
  K(13.8, 'G', [-3.5, 0.4, 16.5], [0, 0, 0], 37, -0.02, 0.2),
  ...[
  via(6.3, 'G', 'E', 0.5, [8, 8, 30], ST.E.clone().add(new THREE.Vector3(0, 6, 0)), 46, 0.12),
  K(6.8, 'E', [14, 3.5, 40], [1, 6, 0], 32, 0, 0.16),
  K(7.35, 'E', [-6, 2.6, 27], [0, 7.4, 0], 30, 0, 0.16),
  K(8.0, 'E', [0, 6, 52], [0, 7, 0], 30, 0, 0.18),
  via(8.5, 'E', 'F', 0.45, [-10, 10, 40], ST.F.clone(), 44, -0.14),
  K(8.85, 'F', [-3, 1.5, 40], [0, 0, 0], 32, 0.02, 0.2),
  K(9, 'F', [0, 0, 38], [0, 0, 0], 30, 0, 0.2),
  ].map((k) => ({ ...k, s: fromO(k.s) + TURN })),
];
const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => k.p), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => k.l), false, 'centripetal');
const camP = new THREE.Vector3(), camL = new THREE.Vector3();
function flight(s) {
  let i = 0;
  while (i < KEYS.length - 2 && s > KEYS[i + 1].s) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  let u = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
  u = u * u * (3 - 2 * u);
  if (a.s === ROW0) {                             // sideways: straight along the row, backing off a little between panels
    const h = hOf(s), e = Math.sin((h % 1) * Math.PI);
    camP.lerpVectors(a.p, b.p, h / (PANELS - 1)); camP.z += 1.6 * e;
    camL.lerpVectors(a.l, b.l, h / (PANELS - 1));
  } else {
    const t = (i + u) / (KEYS.length - 1);
    posCurve.getPoint(t, camP);
    lookCurve.getPoint(t, camL);
  }
  return { fov: a.fov + (b.fov - a.fov) * u, roll: a.roll + (b.roll - a.roll) * u, sx: a.sx + (b.sx - a.sx) * u };
}

let px = 0, py = 0, tx = 0, ty = 0;
if (!reduce) addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });

const telemetry = document.getElementById('tele');
let last = performance.now(), time = 0, s = story.target, phase = 0, lastTele = 0;
const prevCam = new THREE.Vector3(), CROSS = new THREE.Vector3(0.455, 0.005, 0), tv = new THREE.Vector3();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!reduce) time += dt;
  s += (story.target - s) * (1 - Math.exp(-dt * (reduce ? 30 : 3.2)));
  px += (tx - px) * (1 - Math.exp(-dt * 3)); py += (ty - py) * (1 - Math.exp(-dt * 3));

  // ---- A: the logo enters from deep space, sheds its heat shield and lands (time-driven, on load)
  if (!reduce) tI += dt / ENTRY_SECONDS;
  if (window.__entryT !== undefined) tI = window.__entryT;   // preview hook: freeze the intro at a moment
  const land = open.update(Math.max(0, tI), time);
  intro.k = sm(0.85, 1.0, tI);
  const hit = reduce ? 0 : band(tI, 0.74, 0.8, 0.84, 1.0);         // the arrival: flash + shake
  const fuse = land;
  open.mark.visible = s < 1.8;
  const shake = 0.07 * hit;
  const idle = reduce ? 0 : land;
  open.mark.rotation.y = (Math.sin(time * 0.27) * 0.14 + px * 0.3) * idle;
  open.mark.rotation.x = (Math.sin(time * 0.21) * 0.05 + py * 0.16) * idle;
  core.position.copy(open.holder.position);
  // on scroll the logo burns away into embers, and the dust gathers into the bitcoin coin in its place
  const D = sm(0.06, 0.8, s);
  open.embers.u.uD.value = D; open.embers.u.uTime.value = time; open.embers.u.uFade.value = 1 - sm(0.9, 1.6, s);
  open.embers.pts.visible = D > 0.001;
  open.blocks.forEach((b) => { b.mat.userData.u.uDissolve.value = D * 1.02; });
  core.intensity = s < 1.6 ? 2 * (1 - land) * sm(0.1, 0.4, tI) + 30 * hit + 3 * D * (1 - sm(0.8, 1.4, s)) : 0;
  const h = hOf(s);
  eclA.u.uCore.value = land * Math.pow(1 - D, 3);
  eclA.u.uI.value = land * (1 - 0.8 * D) * (1 - sm(0.2, 0.8, h)) + 1.2 * hit;

  // ---- A -> H: the sideways chapter. the dust leaps from each panel's symbol to the next
  const cu = coin.u, i0 = Math.min(PANELS - 2, Math.floor((s - H_AT) / H_STEP)), END = H_AT + H_STEP * (PANELS - 1);
  cu.uTime.value = time;
  cu.uRot.value = reduce ? -0.25 : Math.sin(time * 0.35) * 0.34 - 0.1 + px * 0.25;
  cu.uAlpha.value = sm(0.35, 0.8, s) * (1 - sm(END + 0.45, END + 0.85, s));
  coin.points.visible = cu.uAlpha.value > 0.001;
  if (s < H_AT) { cu.uA.value = CLOUD; cu.uB.value = 0; cu.uT.value = sm(0.5, 1.3, s); }
  else if (s >= END) { cu.uA.value = PANELS - 1; cu.uB.value = CLOUD; cu.uT.value = sm(END + 0.2, END + 0.75, s); }
  else { cu.uA.value = i0; cu.uB.value = i0 + 1; cu.uT.value = sm(0.2, 0.8, (s - H_AT) / H_STEP - i0); }

  // from here on, the stations keep their own count: o = s without the sideways chapter
  const o = toO(s);
  // ---- B: era symbols. scattered -> tablet -> pyramids -> coin -> blocks -> scattered
  const eu = eras.u;
  eu.uTime.value = time;
  eu.uAlpha.value = sm(2.0, 2.35, o) * (1 - sm(4.1, 4.4, o));
  eras.points.visible = eu.uAlpha.value > 0.001;
  {
    const c = ERA_AT, last = c.length - 1;
    let A = ERA_CLOUD, B = ERA_CLOUD, T = 0;
    if (o < c[0]) { B = 0; T = sm(2.2, c[0] - 0.05, o); }
    else if (o >= c[last]) { A = last; T = sm(c[last] + 0.14, c[last] + 0.46, o); }
    else { for (let i = 0; i < last; i++) if (o >= c[i] && o < c[i + 1]) { A = i; B = i + 1; T = sm(c[i] + 0.07, c[i + 1] - 0.07, o); } }
    eu.uA.value = A; eu.uB.value = B; eu.uT.value = T;
  }
  eras.points.rotation.y = Math.sin(time * 0.2) * 0.12 + px * 0.2;

  // ---- C: gold
  gold.points.visible = o > 3.9 && o < 5.6;
  gold.u.uAlpha.value = sm(3.95, 4.3, o) * (1 - sm(5.2, 5.5, o));
  gold.update(time, sm(4.05, 4.55, o) * (1 - sm(5.15, 5.45, o)), reduce);

  // ---- D: the Earth in dust, a dot hopping between countries
  globe.u.uAlpha.value = band(o, 5.0, 5.35, 6.15, 6.45);
  globe.u.uT.value = sm(5.1, 5.6, o) * (1 - sm(6.05, 6.4, o));
  globe.points.visible = globe.u.uAlpha.value > 0.001;
  if (globe.points.visible) globe.update(time, dt, Math.atan2(camera.position.x - ST.D.x, camera.position.z - ST.D.z) * sm(5.2, 5.6, o) * (1 - sm(6.0, 6.2, o)), reduce);

  // ---- G: the turn. scattered -> crumbling dollar -> institutions -> ecosystem -> scattered (in s, with the captions)
  const gu = turn.u;
  gu.uTime.value = time;
  gu.uAlpha.value = band(s, 10.65, 10.95, 14.2, 14.6);
  turn.points.visible = gu.uAlpha.value > 0.001;
  {
    const [A, B, T] = s < 11.4 ? [ERA_CLOUD, 0, sm(10.7, 11.15, s)] : s < 12.5 ? [0, 1, sm(11.65, 12.2, s)] : s < 13.6 ? [1, 2, sm(12.75, 13.3, s)] : [2, ERA_CLOUD, sm(13.95, 14.45, s)];
    gu.uA.value = A; gu.uB.value = B; gu.uT.value = T;
  }
  turn.points.rotation.y = Math.sin(time * 0.2) * 0.12 + px * 0.2;

  // from Structure on, the count is n = o without the turn
  const n = o - TURN;
  // ---- E: the institution, lights come up as we arrive
  if (inst) {
    inst.points.visible = n > 5.9;
    inst.u.uAlpha.value = sm(5.95, 6.3, n);
    inst.u.uT.value = sm(6.1, 6.8, n);
    inst.u.uTime.value = time;
    inst.u.uSheen.value = -2 + ((time * 0.12) % 1) * 18;
  }
  eclE.u.uI.value = 0.55 * sm(6.3, 7.0, n) * (1 - sm(8.1, 8.6, n));
  if (inst) inst.points.visible = n > 5.9 && n < 8.8;

  // ---- F: the close, the logo gathers out of dust in front of the sunrise
  signal.u.uAlpha.value = sm(8.15, 8.5, n);
  signal.u.uT.value = sm(8.3, 8.9, n);
  signal.u.uTime.value = time;
  signal.u.uSheen.value = -8 + ((time * 0.16) % 1) * 18;
  signal.points.visible = n > 8.1;
  signal.points.rotation.y = (Math.sin(time * 0.27) * 0.1 + px * 0.2) * (reduce ? 0 : 1);
  signal.points.rotation.x = (Math.sin(time * 0.21) * 0.04 + py * 0.1) * (reduce ? 0 : 1);
  eclF.u.uCore.value = 0.45 * sm(8.7, 8.95, n);
  eclF.u.uI.value = 0.75 * sm(8.4, 8.9, n);
  eclF.m.visible = n > 8.1;

  // ---- camera
  const f = flight(s);
  const aspect = innerWidth / innerHeight, portrait = aspect < 1;
  let dist = Math.max(1, (portrait ? 0.82 : 1.45) / aspect);
  if (portrait) dist *= 1 + 0.3 * (1 - sm(0.6, 1.2, s));
  let sx = f.sx;
  if (aspect < 1.5) sx *= Math.max(0, (aspect - 1) / 0.5);
  camP.sub(camL).multiplyScalar(dist);
  // panels are exactly one screen apart, so the symbols and the captions slide as one
  const wide = 2 * camP.length() * Math.tan(f.fov * Math.PI / 360) * aspect;
  coin.points.position.x = Math.min(ST.H.x, Math.max(0, camL.x));
  if (s >= END) coin.points.position.x = ST.H.x;
  // on a phone the captions sit under the symbols, so each one shrinks and lifts to clear its own text
  const p0 = Math.floor(h), p1 = Math.min(PANELS - 1, p0 + 1), fit = (k) => (portrait ? ROW_FIT[p0][k] + (ROW_FIT[p1][k] - ROW_FIT[p0][k]) * (h - p0) : 1 - k);
  const size = fit(0);
  coin.points.scale.setScalar(size); coin.points.position.y = fit(1) * camP.length() / 30;
  cu.uOffA.value = cu.uA.value === CLOUD ? 0 : (cu.uA.value - h) * wide / size;
  cu.uOffB.value = cu.uB.value === CLOUD ? 0 : (cu.uB.value - h) * wide / size;
  camP.add(camL);
  gold.points.scale.setScalar(portrait ? 0.74 : 1); gold.points.position.y = ST.C.y + (portrait ? 0.5 : 0);
  globe.points.scale.setScalar(portrait ? 0.66 : 0.88); globe.points.position.y = ST.D.y + (portrait ? 1.3 : 0);
  turn.points.scale.setScalar(portrait ? 0.6 : 1); turn.points.position.set(ST.G.x, ST.G.y + (portrait ? 1.4 : 0), ST.G.z);
  eras.points.scale.setScalar(portrait ? 0.64 : 1); eras.points.position.y = ST.B.y + (portrait ? 1.0 : 0);
  if (!reduce) {
    camP.x += Math.sin(time * 0.17) * 0.12 + Math.sin(time * 31) * shake;
    camP.y += Math.sin(time * 0.13) * 0.08 + Math.sin(time * 27 + 2) * shake;
  }
  camera.position.copy(camP);
  camera.lookAt(camL);
  camera.rotateZ(f.roll);
  camera.fov = f.fov;
  camera.aspect = aspect;
  camera.setViewOffset(innerWidth, innerHeight, -sx * innerWidth, portrait ? 0.17 * innerHeight : 0, innerWidth, innerHeight);

  // eclipses face the camera; A sits behind the logo's cross, E rises behind the building
  const ca = open.mark.localToWorld(CROSS.clone());
  tv.copy(camera.position).sub(ca).normalize();
  eclA.m.position.copy(ca).addScaledVector(tv, -3.2); eclA.m.lookAt(camera.position);
  eclE.m.position.copy(ST.E).add(tv.set(0, 20, -80)); eclE.m.lookAt(camera.position);
  eclA.u.uTime.value = eclE.u.uTime.value = eclF.u.uTime.value = time;
  signal.points.updateMatrixWorld();
  const cf = signal.points.localToWorld(CROSS.clone().multiplyScalar(SIGNAL_SCALE / 0.01));
  tv.copy(camera.position).sub(cf).normalize();
  eclF.m.position.copy(cf).addScaledVector(tv, -9.6); eclF.m.lookAt(camera.position);
  sky.position.copy(camera.position);
  space.uniforms.uTime.value = time;

  if (telemetry && now - lastTele > 120) {
    const v = camera.position.distanceTo(prevCam) / Math.max(0.001, (now - lastTele) / 1000);
    prevCam.copy(camera.position); lastTele = now;
    const c = camera.position;
    telemetry.textContent = `X ${c.x.toFixed(1)}  Y ${c.y.toFixed(1)}  Z ${c.z.toFixed(1)}  ·  V ${v.toFixed(1)}`;
  }
  composer.render();
}
requestAnimationFrame(frame);
document.documentElement.classList.add('gl-ready');
