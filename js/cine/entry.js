// Station A, on page load: the logo arrives from deep space like a body entering the atmosphere.
// It flies in from the left inside a charred heat shield, wrapped in a plasma glow on its leading edge,
// trailing a long streak of embers. Once it's in view the shield cracks, burns and sheds, revealing the glossy
// logo, which arrives with a flash and cools from orange-hot to black.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildMark, NOISE } from '../mark.js';
import { rng, gaussOf, addDissolve, pointsMaterial } from './fx.js';

export const ENTRY_SECONDS = 3.3;
const FLY_END = 0.78;                                  // share of the intro spent flying
const P0 = new THREE.Vector3(-120, 16, -125), P1 = new THREE.Vector3(-34, 6, -30), P2 = new THREE.Vector3(0, 0, 0);
const ease = (t) => 1 - Math.pow(1 - t, 3);
export function pathAt(tI, out = new THREE.Vector3()) {
  const e = ease(Math.min(1, Math.max(0, tI / FLY_END))), a = 1 - e;
  return out.set(0, 0, 0).addScaledVector(P0, a * a).addScaledVector(P1, 2 * a * e).addScaledVector(P2, e * e);
}

// shell: each block welded, pushed out along its normals with a rocky, uneven thickness
function shellGeometry(geoms) {
  const parts = geoms.map((g0) => {
    let g = g0.clone(); g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-4); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const bump = 0.07 + 0.035 * (Math.sin(x * 9.1 + y * 3.3) * Math.sin(y * 8.7 - z * 5.1) + Math.sin(x * 23.0 + z * 17.0) * 0.4);
      p.setXYZ(i, x + n.getX(i) * bump, y + n.getY(i) * bump, z + n.getZ(i) * bump);
    }
    g.computeVertexNormals();
    return g.toNonIndexed();
  });
  return mergeGeometries(parts);
}

const TRAIL_VERT = /* glsl */`
uniform float uI, uDur, uPix, uTime;
attribute vec3 aSpawn, aVel;
attribute vec4 aSeed;   // spawn moment (share of intro), life (s), size, kind (0 trail, 1 shard)
varying vec3 vC;
varying float vA;
void main(){
  float age = (uI - aSeed.x) * uDur;
  float life = aSeed.y;
  float k = clamp(age / life, 0.0, 1.0);
  vec3 p = aSpawn + aVel * age * (1.0 - 0.35 * k) + vec3(0.0, -0.15, 0.0) * age * age * aSeed.w;
  p += vec3(sin(uTime * 2.0 + aSeed.z * 30.0), cos(uTime * 1.7 + aSeed.z * 20.0), 0.0) * 0.05 * k;
  vec3 hot = vec3(1.0, 0.85, 0.6), org = vec3(1.0, 0.36, 0.0), ember = vec3(0.5, 0.08, 0.0);
  vC = (k < 0.3 ? mix(hot, org, k / 0.3) : mix(org, ember, (k - 0.3) / 0.7)) * (1.6 - k);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * (0.6 + aSeed.z) * (aSeed.w > 0.5 ? 20.0 : 34.0) * (1.0 - 0.5 * k) / -mv.z, 18.0 * uPix);
  vA = (age > 0.0 && age < life) ? (1.0 - k) * (aSeed.w > 0.5 ? 0.75 : 0.95) : 0.0;
}`;

// Embers: points on the logo's surface that peel off exactly where it burns (same noise as the mark's dissolve),
// blow away and cool; when the burn reverses they fly back and the surface closes over them.
const EMBER_VERT = /* glsl */`
uniform float uD, uTime, uPix, uFade;
attribute vec3 aVel;
attribute vec4 aSeed;   // seed, size, -, -
varying vec3 vC;
varying float vA;
${NOISE}
void main(){
  float dn = dissolveNoise(position);
  float e = clamp((uD - dn) / 0.55, 0.0, 1.0);
  float k = aSeed.x * 6.2832;
  vec3 p = position + aVel * e * 1.5 + vec3(0.0, e * e * 0.7, 0.0)
         + vec3(sin(uTime * 0.9 + k * 3.0), cos(uTime * 0.7 + k * 2.0), sin(uTime * 0.8 + k)) * 0.3 * e;
  vec3 hot = vec3(1.0, 0.86, 0.62), org = vec3(1.0, 0.36, 0.0), ember = vec3(0.45, 0.07, 0.0);
  vC = (e < 0.25 ? mix(hot * 1.8, org * 1.4, e / 0.25) : mix(org * 1.4, ember, (e - 0.25) / 0.75));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * (0.5 + aSeed.y) * 16.0 * (1.0 - 0.4 * e) / -mv.z, 12.0 * uPix);
  vA = e > 0.0 ? (1.0 - 0.55 * e) * 0.9 * uFade : 0.0;
}`;

function buildEmbers(geoms, N, r, gauss) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(geoms.map((g) => { const c = g.clone(); c.deleteAttribute('uv'); return c; })))).build();
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    sampler.sample(v, n);
    pos.set([v.x, v.y, v.z], i * 3);
    vel.set([n.x * 0.5 + 0.6 + gauss() * 0.5, n.y * 0.5 + 0.15 + gauss() * 0.4, n.z * 0.7 + gauss() * 0.5], i * 3);
    seed.set([r(), r() * r() * 1.6, 0, 0], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const u = { uD: { value: 0 }, uTime: { value: 0 }, uPix: { value: 1 }, uFade: { value: 1 } };
  const pts = new THREE.Points(g, pointsMaterial(u, EMBER_VERT));
  pts.frustumCulled = false;
  return { pts, u };
}

export function buildEntry(env, nmap, N) {
  const { group: mark, blocks, geoms } = buildMark(env, nmap);
  const holder = new THREE.Group();           // moves along the path; mark + shield + plasma ride inside it
  holder.add(mark);

  // heat shield
  const shellGeo = shellGeometry(geoms);
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x1b1511, roughness: 0.92, metalness: 0.15, flatShading: true, envMap: env, envMapIntensity: 0.25 });
  const su = addDissolve(shellMat, {
    rim: 0xff6a10, rimK: 8, key: 'shell',
    uniforms: { uHeat: { value: 0 }, uTime: { value: 0 } },
    extraHead: /* glsl */`
      uniform float uHeat, uTime;
      vec2 worley(vec3 p){
        vec3 i = floor(p), f = fract(p); float f1 = 8.0, f2 = 8.0;
        for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec3 g = vec3(float(x), float(y), float(z));
          vec3 o = vec3(h31(i + g), h31(i + g + 11.7), h31(i + g + 27.3));
          vec3 r = g + o - f; float d = dot(r, r);
          if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
        }
        return sqrt(vec2(f1, f2));
      }`,
    extra: /* glsl */`
      vec2 wr = worley(vMP * 3.2);
      float crack = 1.0 - smoothstep(0.02, 0.07, wr.y - wr.x);
      float lead = smoothstep(-0.5, 2.2, vMP.x) * 0.8 + 0.2;
      float flick = 0.8 + 0.2 * sin(uTime * 23.0 + vMP.x * 9.0);
      vec3 org = vec3(1.0, 0.36, 0.0);
      totalEmissiveRadiance += org * crack * uHeat * (0.25 + 1.4 * lead * lead) * flick + vec3(1.0, 0.45, 0.12) * pow(lead, 4.0) * uHeat * 0.35;`,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  holder.add(shell);

  // plasma sheath: a fresnel glow, strongest on the leading (right) side
  const pu = { uI: { value: 0 }, uTime: { value: 0 } };
  const plasmaGeo = shellGeo.clone(); plasmaGeo.scale(1.05, 1.08, 1.2);
  const plasma = new THREE.Mesh(plasmaGeo, new THREE.ShaderMaterial({
    uniforms: pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */`
      varying vec3 vN, vV, vP;
      void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float uI, uTime; varying vec3 vN, vV, vP;
      void main(){
        float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.5);
        float lead = smoothstep(-1.2, 2.3, vP.x);
        float flick = 0.75 + 0.25 * sin(uTime * 31.0 + vP.y * 12.0) * sin(uTime * 17.0 + vP.x * 7.0);
        vec3 c = mix(vec3(1.0, 0.3, 0.0), vec3(1.0, 0.85, 0.65), lead * fr);
        gl_FragColor = vec4(c * fr * (0.03 + 0.9 * lead * lead * lead) * flick * uI, 1.0);
      }`,
  }));
  holder.add(plasma);

  // trail and shed shards, spawned along the path from the shield's surface
  const r = rng(61), gauss = gaussOf(r);
  const embers = buildEmbers(geoms, Math.round(N * 1.2), r, gauss);
  mark.add(embers.pts);
  const sampler = new MeshSurfaceSampler(shell).build();
  const spawn = new Float32Array(N * 3), vel = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), at = new THREE.Vector3(), ahead = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const shard = r() < 0.25;
    const u = shard ? 0.2 + r() * 0.52 : Math.pow(r(), 0.8) * 0.8;
    pathAt(u, at); pathAt(u + 0.01, ahead);
    const dir = ahead.sub(at).normalize();
    sampler.sample(v, n);
    spawn.set([at.x + v.x, at.y + v.y, at.z + v.z], i * 3);
    if (shard) {
      // shards peel off the surface and fall behind
      vel.set([n.x * (0.4 + r()) - dir.x * (3 + r() * 5), n.y * (0.4 + r()) - dir.y * 2 + gauss() * 0.3, n.z * (0.4 + r()) - dir.z * (3 + r() * 5)], i * 3);
      seed.set([u, 0.6 + r() * 1.0, 0.4 + r() * 1.4, 1], i * 4);
    } else {
      // the streak: left behind where the body passed, spreading slowly
      vel.set([gauss() * 0.25 - dir.x * 0.3, gauss() * 0.25, gauss() * 0.25 - dir.z * 0.3], i * 3);
      seed.set([u, 1.0 + r() * 2.0, 0.3 + r() * 1.2, 0], i * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aSpawn', new THREE.BufferAttribute(spawn, 3));
  g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const tu = { uI: { value: 0 }, uDur: { value: ENTRY_SECONDS }, uPix: { value: 1 }, uTime: { value: 0 } };
  const trail = new THREE.Points(g, pointsMaterial(tu, TRAIL_VERT));
  trail.frustumCulled = false;

  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // tI: 0..1 through the intro. Returns how far the arrival has settled (0..1).
  function update(tI, time) {
    pathAt(tI, holder.position);
    const fly = 1 - sm(0.6, FLY_END, tI);
    holder.rotation.set(0.25 * fly * Math.sin(time * 1.3), -0.55 * fly, -0.18 * fly);
    su.uDissolve.value = sm(0.22, 0.76, tI);
    su.uHeat.value = 0.4 + 0.8 * sm(0.05, 0.5, tI);
    su.uTime.value = time;
    shell.visible = tI < 0.95;
    pu.uI.value = sm(0.0, 0.12, tI) * (1 - sm(0.62, 0.84, tI));
    pu.uTime.value = time;
    plasma.visible = pu.uI.value > 0.001;
    tu.uI.value = tI; tu.uTime.value = time;
    trail.visible = tI < 1.4;
    blocks.forEach((b) => { b.mat.userData.u.uHot.value = 0.35 * (1 - sm(0.5, 0.82, tI)); });
    return sm(FLY_END - 0.02, FLY_END + 0.1, tI);
  }
  return { holder, mark, blocks, trail, tu, embers, update };
}
