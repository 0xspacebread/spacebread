import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { story, intro, TAIL, SVC_AT, STEP } from './ui.js';
import { crumbNormalMap, studioEnv } from '../textures.js';
import { sm, band } from './fx.js';
import { buildEntry, ENTRY_SECONDS } from './entry.js';
import { buildEras, ERA_CLOUD } from './eras.js';
import { WHO, NAME, PROBLEM } from './home.js';
import { buildServices } from './services.js';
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
  A: new THREE.Vector3(0, 0, 0),        // the logo, then the foundation in its place (who we are)
  B: new THREE.Vector3(-38, 8, -70),    // the name: wheat, then the Earth
  C: new THREE.Vector3(35, -6, -150),   // the problem: a launch chart
  P: new THREE.Vector3(-10, 12, -235),  // what we do: the logo's four blocks
  E: new THREE.Vector3(0, -5, -330),    // structure: the institution
  F: new THREE.Vector3(0, 15, -410),    // the close: the logo in dust, in front of the sunrise
};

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
// A: the foundation, B: wheat and the Earth, C: the launch chart
const form = (n, draws, at) => { const f = buildEras(n, draws); f.u.uPix.value = PR; f.points.position.copy(at); scene.add(f.points); return f; };
const who = form(small ? 26000 : 46000, WHO, ST.A);
const wheat = form(small ? 24000 : 42000, NAME, ST.B);
const launch = form(small ? 24000 : 42000, PROBLEM, ST.C);
const globe = buildGlobe(small ? 38000 : 70000);
globe.u.uPix.value = PR;
globe.points.position.copy(ST.B);
scene.add(globe.points);
// P
const svc = buildServices(small ? 34000 : 62000);
svc.u.uPix.value = PR;
svc.points.position.copy(ST.P);
scene.add(svc.points);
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
const KEYS = [
  K(0.0, 'A', [3.2, -0.8, 11.2], [0.25, 0, 0], 30, 0.04, 0.2),
  K(0.6, 'A', [1.4, -0.3, 8.0], [0.3, 0, 0], 27, 0, 0.14),
  K(1.25, 'A', [1.5, 0.8, 17], [0, 0, 0], 36, 0.02, 0.2),
  K(1.95, 'A', [-2.6, 1.6, 16], [0, 0, 0], 36, -0.02, 0.2),
  via(2.25, 'A', 'B', 0.4, [-8, 5, 8], ST.B.clone(), 46, -0.2),
  K(2.65, 'B', [3.5, 1.2, 18.5], [0, 0, 0], 38, 0.03, 0.2),
  K(3.9, 'B', [-3, 2, 19.5], [0, 0, 0], 38, -0.03, 0.18),
  via(4.25, 'B', 'C', 0.5, [0, 7, 12], ST.C.clone(), 50, 0.2),
  K(4.65, 'C', [3.6, 1.2, 17], [0, 0, 0], 36, 0.03, 0.2),
  K(5.45, 'C', [-2.6, 0.4, 16], [0, 0, 0], 36, -0.02, 0.2),
  via(5.8, 'C', 'P', 0.5, [-6, 5, 12], ST.P.clone(), 48, -0.18),
  K(6.2, 'P', [4.5, 1.6, 19], [0, 0, 0], 36, 0.03, 0.2),
  K(7.8, 'P', [0, 0.8, 18], [0, 0, 0], 36, 0, 0.2),
  K(9.45, 'P', [-4, 1.4, 19], [0, 0, 0], 36, -0.02, 0.2),
  ...[
  via(6.3, 'P', 'E', 0.5, [8, 8, 30], ST.E.clone().add(new THREE.Vector3(0, 6, 0)), 46, 0.12),
  K(6.8, 'E', [14, 3.5, 40], [1, 6, 0], 32, 0, 0.16),
  K(7.35, 'E', [-6, 2.6, 27], [0, 7.4, 0], 30, 0, 0.16),
  K(8.0, 'E', [0, 6, 52], [0, 7, 0], 30, 0, 0.18),
  via(8.5, 'E', 'F', 0.45, [-10, 10, 40], ST.F.clone(), 44, -0.14),
  K(8.85, 'F', [-3, 1.5, 40], [0, 0, 0], 32, 0.02, 0.2),
  K(9, 'F', [0, 0, 38], [0, 0, 0], 30, 0, 0.2),
  ].map((k) => ({ ...k, s: k.s + TAIL })),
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
  const t = (i + u) / (KEYS.length - 1);
  posCurve.getPoint(t, camP);
  lookCurve.getPoint(t, camL);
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
  // on scroll the logo burns away into embers, and the dust gathers into the foundation in its place
  const D = sm(0.06, 0.8, s);
  open.embers.u.uD.value = D; open.embers.u.uTime.value = time; open.embers.u.uFade.value = 1 - sm(0.65, 1.1, s);
  open.embers.pts.visible = D > 0.001;
  open.blocks.forEach((b) => { b.mat.userData.u.uDissolve.value = D * 1.02; });
  core.intensity = s < 1.6 ? 2 * (1 - land) * sm(0.1, 0.4, tI) + 30 * hit + 3 * D * (1 - sm(0.8, 1.4, s)) : 0;
  eclA.u.uCore.value = land * Math.pow(1 - D, 3);
  eclA.u.uI.value = land * (1 - 0.8 * D) * (1 - sm(0.8, 1.25, s)) + 1.2 * hit;

  // ---- the drawn symbols: scattered -> symbol(s) -> scattered
  const drive = (f, on, off, A, B, T) => {
    f.u.uTime.value = time; f.u.uAlpha.value = band(s, on, on + 0.35, off, off + 0.35);
    f.points.visible = f.u.uAlpha.value > 0.001;
    f.u.uA.value = A; f.u.uB.value = B; f.u.uT.value = T;
    f.points.rotation.y = Math.sin(time * 0.2) * 0.12 + px * 0.2;
  };
  // A: what a token stands on
  if (s < 1.6) drive(who, 0.35, 2.1, ERA_CLOUD, 0, sm(0.5, 1.2, s)); else drive(who, 0.35, 2.1, 0, ERA_CLOUD, sm(1.95, 2.4, s));
  // B: wheat, which scatters and comes back as the Earth
  if (s < 2.9) drive(wheat, 2.1, 3.2, ERA_CLOUD, 0, sm(2.2, 2.65, s)); else drive(wheat, 2.1, 3.2, 0, ERA_CLOUD, sm(3.0, 3.45, s));
  globe.u.uAlpha.value = band(s, 3.05, 3.35, 4.0, 4.3);
  globe.u.uT.value = sm(3.05, 3.5, s) * (1 - sm(3.95, 4.3, s));
  globe.points.visible = globe.u.uAlpha.value > 0.001;
  if (globe.points.visible) globe.update(time, dt, Math.atan2(camera.position.x - ST.B.x, camera.position.z - ST.B.z) * sm(3.05, 3.4, s) * (1 - sm(3.95, 4.15, s)), reduce);
  // C: the climb, then the fall
  if (s < 4.75) drive(launch, 4.1, 5.5, ERA_CLOUD, 0, sm(4.2, 4.65, s));
  else if (s < 5.4) drive(launch, 4.1, 5.5, 0, 1, sm(4.85, 5.2, s));
  else drive(launch, 4.1, 5.5, 1, ERA_CLOUD, sm(5.45, 5.85, s));

  // ---- P: the four blocks come apart, each service lights its own, then they lock back together
  const su = svc.u, END = SVC_AT + STEP * 4;
  su.uTime.value = time;
  su.uAlpha.value = band(s, 5.65, 6.0, 9.55, 9.95);
  su.uT.value = sm(5.75, 6.25, s) * (1 - sm(9.55, 10.0, s));
  svc.points.visible = su.uAlpha.value > 0.001;
  su.uOpen.value = band(s, 6.2, SVC_AT + 0.1, END - 0.05, END + 0.22);
  su.uDim.value = band(s, SVC_AT - 0.08, SVC_AT + 0.08, END - 0.08, END + 0.08);
  for (let k = 0; k < 4; k++) { const a = SVC_AT + STEP * k; su.uFocus.value.setComponent(k, band(s, a - 0.08, a + 0.08, a + STEP - 0.08, a + STEP + 0.08)); }
  su.uSheen.value = s > END ? -7 + ((time * 0.2) % 1) * 16 : -99;
  svc.points.rotation.y = Math.sin(time * 0.2) * 0.12 + px * 0.2;

  // the last three sections count in n
  const n = s - TAIL;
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
  camP.add(camL);
  // on a phone the captions sit under the symbols, so each one shrinks and lifts to clear its text
  const fit = (f, st, size, lift, full = 1) => { f.points.scale.setScalar(portrait ? size : full); f.points.position.y = st.y + (portrait ? lift : 0); };
  fit(who, ST.A, 0.72, 1.0); fit(wheat, ST.B, 0.66, 1.4); fit(globe, ST.B, 0.6, 1.5, 0.78); fit(launch, ST.C, 0.7, 1.1); fit(svc, ST.P, 0.68, 2.0);
  if (!reduce) {
    camP.x += Math.sin(time * 0.17) * 0.12 + Math.sin(time * 31) * shake;
    camP.y += Math.sin(time * 0.13) * 0.08 + Math.sin(time * 27 + 2) * shake;
  }
  camera.position.copy(camP);
  camera.lookAt(camL);
  camera.rotateZ(f.roll);
  camera.fov = f.fov;
  camera.aspect = aspect;
  camera.setViewOffset(innerWidth, innerHeight, -sx * innerWidth, portrait ? (innerWidth > 760 ? 0.07 : 0.17) * innerHeight : 0, innerWidth, innerHeight);   // tablets upright lift less: their captions are lower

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
