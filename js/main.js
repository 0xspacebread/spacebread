import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { story } from './ui.js';
import { buildMark } from './mark.js';
import { buildCrumbs } from './crumbs.js';
import { crumbNormalMap, studioEnv } from './textures.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches;
const canvas = document.getElementById('gl');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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
scene.background = new THREE.Color(0x050505);
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 300);

// ---- the mark
const env = studioEnv(renderer);
const nmap = crumbNormalMap(512);
nmap.repeat.set(1 / 110, 1 / 110);
const { group: mark, blocks, geoms } = buildMark(env, nmap);
scene.add(mark);
const rim = new THREE.PointLight(0xff5c00, 0, 14, 1.5);
rim.position.set(0, 0, -1.4);
scene.add(rim);

// ---- the eclipse: an orange star behind the mark; its light leaks through the gaps between the blocks
const eclU = { uTime: { value: 0 }, uI: { value: 0 } };
const eclipse = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShaderMaterial({
  uniforms: eclU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform float uTime, uI; varying vec2 vUv;
    void main(){
      vec2 p = (vUv - 0.5) * 16.0; float r = length(p);
      float core = smoothstep(0.95, 0.75, r);
      float e = max(r - 0.8, 0.0);
      float ang = atan(p.y, p.x);
      float rays = 0.65 + 0.35 * sin(ang * 9.0 + uTime * 0.18) * sin(ang * 5.0 - uTime * 0.11 + r * 0.3);
      vec3 c = vec3(1.0, 0.36, 0.0) * (exp(-e * 2.2) * 0.75 + exp(-e * 0.55) * 0.12) * rays
             + vec3(1.0, 0.7, 0.42) * core * 0.9;
      gl_FragColor = vec4(c * uI * smoothstep(8.0, 5.5, r), 1.0);
    }`,
}));
scene.add(eclipse);

// ---- crumbs
const { points: crumbs, uniforms: cu, lines: web } = buildCrumbs(geoms, small ? 36000 : 72000);
cu.uPix.value = PR;
scene.add(crumbs, web);

// ---- far stars
{
  const n = 2600, pos = new Float32Array(n * 3), sz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(45 + Math.random() * 50);
    pos.set([v.x, v.y, v.z], i * 3); sz[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  var starU = { uTime: { value: 0 }, uPix: { value: PR } };
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aS; uniform float uTime, uPix; varying float vA;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uPix * (0.8 + aS * 1.6); vA = 0.18 + 0.4 * aS * (0.6 + 0.4 * sin(uTime * (0.4 + aS) + aS * 40.0)); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.96, 0.92) * smoothstep(0.5, 0.0, d) * vA, 1.0); }`,
  }));
  scene.add(stars);
}

// ---- post
const rt = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(PR);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.6, 0.45, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
});

// ---- camera path, keyed on story position s (chapter + progress). sx shifts the picture right of the text column.
const KEYS = [
  { s: 0.0,  p: [0, 0, 12.5],    l: [0, 0, 0],     sx: 0.2 },
  { s: 0.9,  p: [0.5, 0.3, 11.5], l: [0, 0, 0],     sx: 0.22 },
  { s: 1.6,  p: [2, 2.2, 15],    l: [0, 0, 0],     sx: 0.18 },
  { s: 2.5,  p: [0, 7.5, 13.5],  l: [0, -0.5, 0],  sx: 0.18 },
  { s: 3.45, p: [4, 1.8, 9],     l: [-1, 0, -3],   sx: 0.12 },
  { s: 4.6,  p: [0, 0, 12.5],    l: [0, 0, 0],     sx: 0.2 },
  { s: 5.6,  p: [0, -0.2, 13], l: [0, 0, 0],     sx: 0.2 },
];
const cp = new THREE.Vector3(), cl = new THREE.Vector3(), tv = new THREE.Vector3();
function cameraAt(s) {
  let i = 0;
  while (i < KEYS.length - 2 && s > KEYS[i + 1].s) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  let t = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)));
  t = t * t * t * (t * (t * 6 - 15) + 10);
  cp.fromArray(a.p).lerp(tv.fromArray(b.p), t);
  cl.fromArray(a.l).lerp(tv.fromArray(b.l), t);
  return a.sx + (b.sx - a.sx) * t;
}

// where the gaps cross (svg 243.5, 117), in mark space
const CROSS = new THREE.Vector3(0.455, 0.005, 0);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 4);

// ---- pointer tilt (spring)
let px = 0, py = 0, tx = 0, ty = 0;
if (!reduce) addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });

let last = performance.now(), time = 0, s = story.target, intro = reduce ? 1 : 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!reduce) time += dt;
  intro = Math.min(1, intro + dt / 2.6);
  s += (story.target - s) * (1 - Math.exp(-dt * (reduce ? 30 : 4.5)));
  px += (tx - px) * (1 - Math.exp(-dt * 3)); py += (ty - py) * (1 - Math.exp(-dt * 3));

  // crumbs: which two arrangements we're between, how far, and how much of the solid has burned away
  let A = 0, B = 0, T = 0, D = 0;
  if (s < 0.75) { /* solid mark */ }
  else if (s < 2) { const q = Math.min(1.6, (s - 0.75) / 0.85 * 1.6); A = 0; B = 1; D = Math.min(1, q); T = Math.min(1, q * 0.625); }
  else if (s < 3) { A = 1; B = 2; T = sm(2.0, 2.75, s); D = 1; }
  else if (s < 4) { A = 2; B = 3; T = sm(3.0, 3.75, s); D = 1; }
  else if (s < 5) { A = 3; B = 0; T = sm(4.0, 4.6, s); D = 1 - sm(4.55, 4.95, s); }
  cu.uA.value = A; cu.uB.value = B; cu.uT.value = T; cu.uDissolve.value = D; cu.uTime.value = time;
  web.material.opacity = sm(3.15, 3.7, s) * (1 - sm(4.0, 4.35, s)) * 0.1;

  // the mark: fly-in on load, gentle drift, pointer tilt
  blocks.forEach((b, i) => {
    const k = easeOut(Math.min(1, Math.max(0, intro * 1.45 - i * 0.1))), inv = 1 - k;
    const dx = Math.sign(b.center.x), dy = Math.sign(b.center.y);
    b.mesh.position.set(dx * 3.2 * inv, dy * 2.2 * inv, -7 * inv);
    b.mesh.rotation.set(inv * 0.8 * dy, -inv * 0.9 * dx, inv * 0.5 * (i % 2 ? 1 : -1));
    b.mat.userData.u.uDissolve.value = D;
  });
  mark.rotation.y = Math.sin(time * 0.27) * 0.16 + px * 0.3;
  mark.rotation.x = Math.sin(time * 0.21) * 0.05 + py * 0.18;
  mark.updateMatrixWorld();
  cu.uMarkM.value.copy(mark.matrixWorld);

  // eclipse: full in the hero, dim while the crumbs tell the story, back when the mark re-forms
  let I = s < 1.5 ? 1 - sm(0.8, 1.5, s) : 0.6 * sm(4.3, 4.9, s) + 0.4 * sm(5.0, 5.45, s);
  const lock = sm(0.55, 0.9, intro);
  I *= 0.25 + 0.75 * lock + 0.9 * sm(0.72, 0.82, intro) * (1 - sm(0.85, 1, intro));
  eclU.uI.value = I; eclU.uTime.value = time;
  rim.intensity = I * 18;

  // camera
  let sx = cameraAt(s);
  const aspect = innerWidth / innerHeight, portrait = aspect < 1;
  const dist = Math.max(1, (portrait ? 0.82 : 1.45) / aspect);
  if (aspect < 1.5) sx *= Math.max(0, (aspect - 1) / 0.5);
  cp.sub(cl).multiplyScalar(dist).add(cl);
  if (!reduce) cp.x += Math.sin(time * 0.17) * 0.12, cp.y += Math.sin(time * 0.13) * 0.08;
  camera.position.copy(cp);
  camera.lookAt(cl);
  camera.aspect = aspect;
  const w = innerWidth, h = innerHeight;
  camera.setViewOffset(w, h, -sx * w, portrait ? 0.17 * h : 0, w, h);

  // keep the star behind the mark from wherever we look
  tv.copy(camera.position).normalize();
  eclipse.position.copy(CROSS).applyMatrix4(mark.matrixWorld).addScaledVector(tv, -3.2);
  eclipse.lookAt(camera.position);

  starU.uTime.value = time;
  composer.render();
}
requestAnimationFrame(frame);
document.documentElement.classList.add('gl-ready');
