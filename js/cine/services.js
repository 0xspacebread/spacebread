// Station P, what we do. The logo in dust, its four blocks pulled apart: one per service. uOpen separates them,
// uFocus lights one block at a time and brings it forward. Order: top left, top right, bottom left, bottom right.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { MARK_PATHS } from '../mark.js';
import { rng, gaussOf, FORM_VERT, formUniforms, makeFormGeometry, edgePicker, edgesOf, pointsMaterial } from './fx.js';

const SCALE = 0.0225, GAP = 0.62, OUT = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
const VERT = FORM_VERT
  .replace('attribute vec4 aSeed;', 'attribute vec4 aSeed;\nattribute vec3 aBlock;   // way out x, y, and which block\nuniform float uOpen, uDim;\nuniform vec4 uFocus;')
  .replace('vec3 p = mix(cl, aPos, t);', `float lit = aBlock.z < 0.5 ? uFocus.x : aBlock.z < 1.5 ? uFocus.y : aBlock.z < 2.5 ? uFocus.z : uFocus.w;
  vec3 p = mix(cl, aPos + vec3(aBlock.xy * uOpen, 1.6 * lit), t);`)
  .replace('vC = col', 'col = mix(col * (1.0 - 0.62 * uDim), vec3(1.0, 0.42, 0.06) * 1.5, lit);\n  vC = col');

export function buildServices(N) {
  const r = rng(83), gauss = gaussOf(r), loader = new SVGLoader(), sources = [];
  MARK_PATHS.forEach((d, k) => {
    const shapes = SVGLoader.createShapes(loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0]);
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 40, bevelEnabled: false, curveSegments: 40 });
    g.translate(-198, -117.5, -20); g.scale(SCALE, -SCALE, -SCALE);
    const w = k % 2 ? 0.19 : 0.31;                       // the left blocks are wider
    sources.push({ share: w * 0.45, sampler: new MeshSurfaceSampler(new THREE.Mesh(g)).build() },
      { share: w * 0.55, point: edgePicker(edgesOf(g, 25), r), shade: 1, size: 1.1 });
  });
  const geo = makeFormGeometry(N, sources, () => { const rad = 7 + Math.pow(r(), 0.6) * 14, a = r() * 6.2832; return [Math.cos(a) * rad, gauss() * 4.5, Math.sin(a) * rad - 3]; }, r);
  const block = new Float32Array(N * 3), seed = geo.attributes.aSeed;
  let i = 0;
  sources.forEach((src, j) => {                          // same counts, in the same order, as makeFormGeometry
    const k = j >> 1;
    for (let c = Math.round(N * src.share); c-- && i < N; i++) block.set([OUT[k][0] * GAP, OUT[k][1] * GAP, k], i * 3);
  });
  geo.setAttribute('aBlock', new THREE.BufferAttribute(block, 3));
  for (let q = 0; q < N; q++) if (r() < 0.16) seed.setY(q, 1);
  const u = { ...formUniforms([1.0, 0.9, 0.78], [1.0, 0.36, 0.0], 24), uOpen: { value: 0 }, uDim: { value: 0 }, uFocus: { value: new THREE.Vector4() } };
  const points = new THREE.Points(geo, pointsMaterial(u, VERT));
  points.frustumCulled = false;
  return { points, u };
}
