// Textures built in code: a porous "crumb" normal map for the mark, and a studio environment for its reflections.
import * as THREE from 'three';

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Tileable Worley pores at two scales (the airy inside of a loaf, which is also how the cosmic web looks),
// turned into a normal map. Kept subtle on the mark: it reads as a fine porous stone under the clearcoat.
export function crumbNormalMap(size = 512) {
  const r = rng(11);
  const H = new Float32Array(size * size);
  const layer = (cells, depth, radius) => {
    const pts = [];
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + r()) / cells, (j + r()) / cells]);
    const cs = 1 / cells;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size, ci = Math.floor(u * cells), cj = Math.floor(v * cells);
      let d1 = 9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = (ci + di + cells) % cells, jj = (cj + dj + cells) % cells;
        const p = pts[jj * cells + ii];
        let dx = p[0] - u, dy = p[1] - v;
        dx -= Math.round(dx); dy -= Math.round(dy);
        const d = Math.hypot(dx, dy) / cs;
        if (d < d1) d1 = d;
      }
      const t = Math.min(1, d1 / radius);
      H[y * size + x] -= depth * (1 - t * t * (3 - 2 * t));
    }
  };
  layer(9, 1.0, 0.55);
  layer(23, 0.55, 0.5);
  layer(52, 0.25, 0.45);
  const img = new ImageData(size, size);
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  const k = 2.2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let nx = (at(x - 1, y) - at(x + 1, y)) * k, ny = (at(x, y - 1) - at(x, y + 1)) * k, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (y * size + x) * 4;
    img.data[o] = (nx * 0.5 + 0.5) * 255; img.data[o + 1] = (ny * 0.5 + 0.5) * 255; img.data[o + 2] = (nz * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  const c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A neutral jeweller's studio (white softboxes, no orange): for the gold.
export function neutralEnv(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x060606);
  const box = (w, h, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff6ea).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box(14, 3, 6, [0, 8, 2]);
  box(2, 10, 4, [-8, 2, 4]);
  box(2, 10, 3, [8, 2, 3]);
  box(10, 4, 1.6, [0, 3, 10]);
  box(12, 2, 0.9, [0, -6, 2]);
  box(6, 6, 1.2, [0, 2, -9]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  return rt.texture;
}

// A black studio with long white softboxes and an orange wall behind: crisp edge highlights on the glossy mark.
export function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x020202);
  const box = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box(12, 1.1, 0xffffff, 7, [0, 7, 1.5]);      // overhead strip
  box(1.0, 9, 0xffffff, 3.2, [-7.5, 0.5, 2.5]); // left strip
  box(0.7, 9, 0xffffff, 2.2, [7.5, 1, 3.5]);    // right strip
  box(16, 7, 0xff5c00, 3.0, [0, 0, -8]);        // orange wall behind
  box(8, 0.6, 0xff7a2e, 2.2, [0, -6, 3]);       // warm floor kick
  box(3, 1.4, 0xffffff, 0.5, [2, 3, 9]);        // faint front fill
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  return rt.texture;
}
