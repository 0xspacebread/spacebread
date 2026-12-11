// Station C. A stack of gold ingots made of dust: edges bright, faces shaded, a sheen sweeping across.
// On a loop it bursts apart into a swirling cloud and gathers back into the stack.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, gaussOf, sm, FORM_VERT, formUniforms, makeFormGeometry, edgePicker, edgesOf, pointsMaterial } from './fx.js';

const IW = 1.62, IH = 0.44, ID = 0.8;

function ingot() {
  const g = new THREE.BoxGeometry(IW, IH, ID, 6, 2, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.76); }
  g.computeVertexNormals();
  return g;
}

export function buildGold(N) {
  const r = rng(17), gauss = gaussOf(r);
  const parts = [], segs = [];
  [[-1.75, 0], [0, 0], [1.75, 0], [-0.875, 1], [0.875, 1], [0, 2]].forEach(([x, row]) => {
    for (const z of [-0.43, 0.43]) {
      const g = ingot(); g.translate(x, row * IH - IH, z); parts.push(g);
      segs.push(...edgesOf(g, 20));
    }
  });
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(parts))).build();
  const edge = edgePicker(segs, r);
  const geo = makeFormGeometry(N, [
    { share: 0.62, sampler },
    { share: 0.38, point: (v) => edge(v), shade: 1, size: 1.1 },
  ], () => { const rad = 2.4 + Math.pow(r(), 0.7) * 3.6, a = r() * 6.2832; return [Math.cos(a) * rad, gauss() * 0.9, Math.sin(a) * rad]; }, r);

  const u = formUniforms([1.0, 0.72, 0.3], [1.0, 0.9, 0.6], 21);
  u.uSheenW.value = 0.7;
  const points = new THREE.Points(geo, pointsMaterial(u, FORM_VERT));
  points.frustumCulled = false;

  // gathered for 3.2 s, bursts apart, swirls, gathers again (8 s loop)
  function update(time, arrive, reduce) {
    const ph = reduce ? 0 : time % 8;
    const loop = 1 - sm(3.2, 4.3, ph) * (1 - sm(5.3, 6.9, ph));
    u.uT.value = Math.min(arrive, loop);
    u.uTime.value = time;
    u.uSheen.value = -4 + ((time * 0.45) % 1) * 9;
    points.rotation.y = Math.sin(time * 0.25) * 0.35 + 0.35;
  }
  return { points, u, update };
}
