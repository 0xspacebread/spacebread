// The Spacebread mark: four rounded blocks, extruded from the same path data the header SVG uses.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

// viewBox 0 0 396 235, traced from the logo (blocks 230/139 wide, 103 tall, gaps 27 x 28)
export const MARK_PATHS = [
  'M51.5 0H230V51.5A51.5 51.5 0 0 1 178.5 103H51.5A51.5 51.5 0 0 1 51.5 0Z',
  'M257 0H344.5A51.5 51.5 0 0 1 344.5 103H308.5A51.5 51.5 0 0 1 257 51.5Z',
  'M51.5 131H178.5A51.5 51.5 0 0 1 230 182.5V235H51.5A51.5 51.5 0 0 1 51.5 131Z',
  'M308.5 131H344.5A51.5 51.5 0 0 1 344.5 235H257V182.5A51.5 51.5 0 0 1 308.5 131Z',
];

// Shared by the solid mark (dissolve) and the crumbs (where each crumb leaves the surface).
export const NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// 0..~1 over the mark, biased left to right so it burns away from one side
float dissolveNoise(vec3 p){
  float n = vnoise(p * 2.2) * 0.6 + vnoise(p * 5.3 + 7.0) * 0.3 + vnoise(p * 11.0 + 3.0) * 0.1;
  return clamp((n - 0.25) * 1.4 * 0.55 + (p.x + 2.1) / 4.4 * 0.45, 0.0, 1.0);
}`;

function markMaterial(env, nmap) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0c, metalness: 0.5, roughness: 0.3,
    clearcoat: 1, clearcoatRoughness: 0.07,
    envMap: env, envMapIntensity: 1.35,
    normalMap: nmap, normalScale: new THREE.Vector2(0.22, 0.22),
  });
  const u = { uDissolve: { value: 0 }, uHot: { value: 0 }, uAccent: { value: new THREE.Color(0xff5c00) } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMP;\nuniform float uDissolve, uHot;\nuniform vec3 uAccent;\n' + NOISE)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dn = dissolveNoise(vMP);
        if (dn < uDissolve) discard;
        float burn = (1.0 - smoothstep(0.0, 0.06, dn - uDissolve)) * step(0.001, uDissolve);
        totalEmissiveRadiance += uAccent * (burn * 7.0 + uHot);`);
  };
  return m;
}

export function buildMark(env, nmap) {
  const loader = new SVGLoader();
  const group = new THREE.Group();
  const blocks = [], geoms = [];
  MARK_PATHS.forEach((d) => {
    const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
    const shapes = SVGLoader.createShapes(data.paths[0]);
    const g = new THREE.ExtrudeGeometry(shapes, {
      depth: 40, bevelEnabled: true, bevelThickness: 5, bevelSize: 3.4, bevelSegments: 8, curveSegments: 40,
    });
    // center on the mark, flip y and z together (keeps the winding), 100 svg units = 1 world unit
    g.translate(-198, -117.5, -20);
    g.scale(0.01, -0.01, -0.01);
    g.computeBoundingBox();
    const mat = markMaterial(env, nmap);
    const mesh = new THREE.Mesh(g, mat);
    const center = g.boundingBox.getCenter(new THREE.Vector3());
    blocks.push({ mesh, mat, center, hot: 0 });
    group.add(mesh);
    geoms.push(g);
  });
  return { group, blocks, geoms };
}
