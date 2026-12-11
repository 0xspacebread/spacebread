// Station F, the close. The Spacebread logo gathers out of a cloud of dust in front of the sunrise, bookending
// the opening: the story starts and ends on the mark.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { MARK_PATHS } from '../mark.js';
import { rng, gaussOf, FORM_VERT, formUniforms, makeFormGeometry, edgePicker, edgesOf, pointsMaterial } from './fx.js';

export const SIGNAL_SCALE = 0.03;   // 3x the hero mark

export function buildSignal(N) {
  const r = rng(71), gauss = gaussOf(r);
  const loader = new SVGLoader(), geos = [], segs = [];
  MARK_PATHS.forEach((d) => {
    const shapes = SVGLoader.createShapes(loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0]);
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 40, bevelEnabled: false, curveSegments: 40 });
    g.translate(-198, -117.5, -20); g.scale(SIGNAL_SCALE, -SIGNAL_SCALE, -SIGNAL_SCALE);
    geos.push(g);
    segs.push(...edgesOf(g, 25));
  });
  const surf = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(geos.map((g) => { const c = g.clone(); c.deleteAttribute('uv'); return c; })))).build();
  const edge = edgePicker(segs, r);
  const geo = makeFormGeometry(N, [
    { share: 0.45, sampler: surf },
    { share: 0.55, point: (v) => edge(v), shade: 1, size: 1.1 },
  ], () => { const rad = 10 + Math.pow(r(), 0.6) * 22, a = r() * 6.2832; return [Math.cos(a) * rad, gauss() * 7, Math.sin(a) * rad - 4]; }, r);
  const u = formUniforms([1.0, 0.9, 0.78], [1.0, 0.36, 0.0], 26);
  u.uSheenW.value = 1.4;
  // a share of the dust carries the orange accent, so the mark reads warm, like the eclipse behind it
  const seed = geo.attributes.aSeed;
  for (let i = 0; i < seed.count; i++) if (r() < 0.3) seed.setY(i, 1);
  const points = new THREE.Points(geo, pointsMaterial(u, FORM_VERT));
  points.frustumCulled = false;
  return { points, u };
}
