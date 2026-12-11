// The Journal's stage: the same space, bloom and dust as the main site, with one particle system that morphs
// between any two shapes. setPair(a, b) loads the two shapes, setT(0..1) blends them (with a burst in between).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { rng, gaussOf, pointsMaterial } from '../cine/fx.js';
import { buildSpace } from '../cine/space.js';
import { shapePositions } from './shapes.js';

const VERT = /* glsl */`
uniform float uTime, uT, uPix, uAlpha;
attribute vec3 aA, aB;
attribute vec4 aSeed;
varying vec3 vC;
varying float vA;
void main(){
  float k = aSeed.x * 6.2832;
  float t = smoothstep(aSeed.x * 0.4, aSeed.x * 0.4 + 0.6, uT);
  vec3 p = mix(aA, aB, t);
  float burst = sin(t * 3.14159);
  p += normalize(vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0)) + 0.001) * burst * (1.1 + 2.0 * aSeed.z);
  p += vec3(sin(uTime * 0.8 + k * 4.0), cos(uTime * 0.7 + k * 3.0), sin(uTime * 0.5 + k)) * 0.018;
  vec3 gold = vec3(1.0, 0.78, 0.45), org = vec3(1.0, 0.36, 0.0), white = vec3(1.0, 0.95, 0.88);
  vC = mix(mix(white, gold, aSeed.w), org, max(burst * 0.8, step(0.93, aSeed.w) * 0.9)) * (0.9 + burst * 0.8);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * (0.6 + aSeed.z) * 22.0 / -mv.z, 12.0 * uPix);
  vA = uAlpha * (0.32 + 0.3 * aSeed.z);
}`;

export function createStage(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 760px)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    if (!renderer.getContext()) throw new Error('no context');
  } catch (e) { document.documentElement.classList.add('no-gl'); return null; }
  const PR = Math.min(devicePixelRatio, small ? 1.5 : 2);
  renderer.setPixelRatio(PR);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 2400);
  const space = buildSpace(PR);
  scene.add(space.group);
  const sky = space.group.children[0];

  const N = small ? 26000 : 46000;
  const r = rng(7), seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) seed.set([r(), 0, 0.35 + r() * r() * 1.5, r()], i * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const aA = new THREE.BufferAttribute(new Float32Array(N * 3), 3), aB = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  g.setAttribute('aA', aA); g.setAttribute('aB', aB);
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const u = { uTime: { value: 0 }, uT: { value: 0 }, uPix: { value: PR }, uAlpha: { value: 1 } };
  const dust = new THREE.Points(g, pointsMaterial(u, VERT));
  dust.frustumCulled = false;
  scene.add(dust);

  // a soft eclipse glow behind the dust, as on the site
  const glowU = { uI: { value: 0.35 }, uTime: { value: 0 } };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShaderMaterial({
    uniforms: glowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uI, uTime; varying vec2 vUv;
      void main(){ vec2 p = (vUv - 0.5) * 2.0; float r = length(p); float a = atan(p.y, p.x);
        float rays = 0.7 + 0.3 * sin(a * 9.0 + uTime * 0.2) * sin(a * 5.0 - uTime * 0.13);
        gl_FragColor = vec4(vec3(1.0, 0.36, 0.0) * exp(-r * 4.5) * rays * uI * smoothstep(1.0, 0.6, r), 1.0); }`,
  }));
  glow.position.z = -6;
  scene.add(glow);

  const rt = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(PR); composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.65, 0.5, 0.8));
  composer.addPass(new OutputPass());
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight); });

  let keyA = null, keyB = null;
  function setPair(a, b) {
    if (a === keyA && b === keyB) return;
    keyA = a; keyB = b;
    aA.array.set(shapePositions(a, N)); aA.needsUpdate = true;
    aB.array.set(shapePositions(b, N)); aB.needsUpdate = true;
  }

  let px = 0, py = 0, tx = 0, ty = 0;
  if (!reduce) addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });

  // view: sx shifts the picture right of the text column (as on the site); orbit sways the camera
  const view = { sx: 0.2, orbit: 0, dist: 25 };
  let last = performance.now(), time = 0;
  const hooks = [];
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce) time += dt;
    hooks.forEach((h) => h(dt, time));
    px += (tx - px) * (1 - Math.exp(-dt * 3)); py += (ty - py) * (1 - Math.exp(-dt * 3));
    const aspect = innerWidth / innerHeight, portrait = aspect < 1;
    const dist = view.dist * Math.max(1, (portrait ? 0.85 : 1.45) / aspect);
    const a = view.orbit + Math.sin(time * 0.11) * 0.08 + px * 0.25;
    camera.position.set(Math.sin(a) * dist, Math.sin(time * 0.09) * 0.6 - py * 1.5, Math.cos(a) * dist);
    camera.lookAt(0, 0, 0);
    camera.aspect = aspect; camera.fov = 30;
    let sx = view.sx; if (aspect < 1.5) sx *= Math.max(0, (aspect - 1) / 0.5);
    camera.setViewOffset(innerWidth, innerHeight, -sx * innerWidth, portrait ? 0.2 * innerHeight : 0, innerWidth, innerHeight);
    dust.rotation.y = Math.sin(time * 0.17) * 0.12;
    glow.lookAt(camera.position);
    u.uTime.value = time; glowU.uTime.value = time;
    sky.position.copy(camera.position);
    space.uniforms.uTime.value = time;
    composer.render();
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('gl-ready');
  return { u, view, glowU, setPair, onFrame: (h) => hooks.push(h), reduce };
}
