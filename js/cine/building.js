// Station E. A neoclassical institution drawn in dust: stepped podium, a portico of columns, the name across the
// frieze and the logo above it in orange. A generic central-bank style with no marks but Spacebread's.
// It gathers out of a cloud as the camera arrives; a scan of light moves up it.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { MARK_PATHS } from '../mark.js';
import { rng, gaussOf, FORM_VERT, formUniforms, makeFormGeometry, edgePicker, edgesOf, pointsMaterial } from './fx.js';

function textPoints(text, w, h, font) {
  const W = 1600, H = Math.round(W * h / w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = font(H);
  if ('letterSpacing' in x) x.letterSpacing = `${Math.round(H * 0.32)}px`;
  x.fillText(text, W / 2 + H * 0.16, H / 2);
  const d = x.getImageData(0, 0, W, H).data, lit = [];
  for (let i = 0; i < W * H; i++) if (d[i * 4] > 140) lit.push(i);
  return { lit, W, H };
}

export async function buildInstitution(N) {
  try { await document.fonts.load('600 96px "Google Sans Flex"'); } catch (e) { /* falls back */ }
  const r = rng(53), gauss = gaussOf(r);
  const geos = [], segs = [];
  const put = (g, x, y, z, edges = true) => { g.translate(x, y, z); geos.push(g); if (edges) segs.push(...edgesOf(g, 30)); };
  const box = (w, h, d, x, y, z) => put(new THREE.BoxGeometry(w, h, d), x, y, z);

  // podium and steps
  const STEPS = 8, SH = 0.2, SD = 0.5, ZF = 11;
  for (let i = 0; i < STEPS; i++) box(27, (i + 1) * SH, SD, 0, (i + 1) * SH / 2, ZF - i * SD - SD / 2);
  const TOP = STEPS * SH, podD = ZF - STEPS * SD + 8.5;
  box(29, TOP, podD, 0, TOP / 2, ZF - STEPS * SD - podD / 2);
  // main block, cornice, attic
  const MW = 22, MH = 9, MD = 10, MZ = -2.6, front = MZ + MD / 2;
  box(MW, MH, MD, 0, TOP + MH / 2, MZ);
  box(MW + 0.8, 0.45, MD + 0.8, 0, TOP + MH + 0.22, MZ);
  box(MW - 0.6, 1.1, MD - 0.6, 0, TOP + MH + 1.0, MZ);
  // windows on the wings (as frames) and pilasters
  for (const sx of [-1, 1]) {
    for (const wx of [8.3, 10.0]) {
      box(1.1, 3.8, 0.12, sx * wx, TOP + 4.6, front + 0.08);
      box(1.35, 0.3, 0.3, sx * wx, TOP + 6.65, front + 0.12);
      box(1.1, 1.1, 0.12, sx * wx, TOP + 7.7, front + 0.08);
    }
    for (const px of [7.45, 9.15, 10.85]) box(0.45, MH - 0.6, 0.3, sx * px, TOP + MH / 2, front + 0.12);
  }
  // portico
  const PZ = front + 2.9, COLS = 8, SPAN = 1.85, CH = 7.0;
  box(2.6, 4.8, 0.2, 0, TOP + 2.4, front + 0.1);
  for (let i = 0; i < COLS; i++) {
    const x = (i - (COLS - 1) / 2) * SPAN;
    box(0.98, 0.16, 0.98, x, TOP + 0.08, PZ);
    put(new THREE.CylinderGeometry(0.5, 0.52, 0.26, 32), x, TOP + 0.29, PZ);
    put(new THREE.CylinderGeometry(0.34, 0.39, CH - 0.9, 40, 1), x, TOP + 0.42 + (CH - 0.9) / 2, PZ);
    put(new THREE.CylinderGeometry(0.52, 0.36, 0.3, 32), x, TOP + CH - 0.33, PZ);
    box(1.06, 0.2, 1.06, x, TOP + CH - 0.1, PZ);
  }
  const EW = SPAN * (COLS - 1) + 1.6, ED = PZ - front + 0.8, EZ = front + ED / 2 - 0.1;
  const archY = TOP + CH + 0.35, friezeY = archY + 0.35 + 0.575;
  box(EW, 0.7, ED, 0, archY, EZ);
  box(EW, 1.15, ED, 0, friezeY, EZ);
  const corY = friezeY + 0.575 + 0.22;
  box(EW + 1.0, 0.44, ED + 0.8, 0, corY, EZ + 0.1);
  const atticY = corY + 0.22 + 0.9;
  box(EW - 1.4, 1.8, ED - 0.6, 0, atticY, EZ - 0.2);
  box(EW - 1.0, 0.3, ED - 0.3, 0, atticY + 1.05, EZ - 0.2);

  const surf = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(geos.map((g) => g.toNonIndexed())))).build();
  const edge = edgePicker(segs, r);

  // flutes on the shafts: vertical lines of dust
  const flutes = [];
  for (let i = 0; i < COLS; i++) {
    const x = (i - (COLS - 1) / 2) * SPAN;
    for (let f = 0; f < 16; f++) {
      const a = f / 16 * Math.PI * 2;
      flutes.push([new THREE.Vector3(x + Math.cos(a) * 0.39, TOP + 0.42, PZ + Math.sin(a) * 0.39), new THREE.Vector3(x + Math.cos(a) * 0.34, TOP + CH - 0.48, PZ + Math.sin(a) * 0.34)]);
    }
  }
  const flute = edgePicker(flutes, r);

  // the name on the frieze, the logo on the attic: accent dust
  const fw = EW - 1.2, fh = 0.62;
  const name = textPoints('SPACEBREAD', fw, fh, (H) => `600 ${Math.round(H * 0.86)}px "Google Sans Flex", "Google Sans", Arial, sans-serif`);
  const fzZ = EZ + ED / 2 + 0.03;
  const namePoint = (v) => {
    const px = name.lit[Math.floor(r() * name.lit.length)];
    v.set(((px % name.W + r()) / name.W - 0.5) * fw, friezeY - ((Math.floor(px / name.W) + r()) / name.H - 0.5) * fh, fzZ);
    return v;
  };
  const loader = new SVGLoader(), logoGeos = [];
  MARK_PATHS.forEach((d) => {
    const shapes = SVGLoader.createShapes(loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0]);
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 10, bevelEnabled: false, curveSegments: 24 });
    g.translate(-198, -117.5, 0); g.scale(0.0056, -0.0056, -0.0056);
    g.translate(0, atticY, EZ - 0.2 + (ED - 0.6) / 2 + 0.08);
    logoGeos.push(g);
  });
  const logo = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(logoGeos))).build();

  // the plaza: a fine grid of dust lines
  const grid = [];
  for (let gx = -24; gx <= 24; gx += 2) grid.push([new THREE.Vector3(gx, 0, -15), new THREE.Vector3(gx, 0, 21)]);
  for (let gz = -15; gz <= 21; gz += 2) grid.push([new THREE.Vector3(-24, 0, gz), new THREE.Vector3(24, 0, gz)]);
  const plaza = edgePicker(grid, r);

  const geo = makeFormGeometry(N, [
    { share: 0.22, sampler: surf },
    { share: 0.42, point: (v) => edge(v), shade: 1, size: 1.1 },
    { share: 0.08, point: (v) => flute(v), shade: 0.75, size: 0.9 },
    { share: 0.1, point: namePoint, accent: 1, shade: 1, size: 1.1 },
    { share: 0.08, sampler: logo, accent: 1, shade: 1, size: 1.3 },
    { share: 0.1, point: (v) => plaza(v), shade: 0.35, size: 0.8 },
  ], () => { const rad = 18 + Math.pow(r(), 0.6) * 26, a = r() * 6.2832; return [Math.cos(a) * rad, 6 + gauss() * 8, Math.sin(a) * rad]; }, r);
  const u = formUniforms([1.0, 0.93, 0.84], [1.0, 0.36, 0.0], 34);
  u.uSheenDir.value.set(0, 1, 0);
  u.uSheenW.value = 1.0;
  const points = new THREE.Points(geo, pointsMaterial(u, FORM_VERT));
  points.frustumCulled = false;
  return { points, u };
}
