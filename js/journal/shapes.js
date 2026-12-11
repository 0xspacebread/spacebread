// The shape library for Journal stories. Every shape is drawn on a 512px canvas in white; dust particles are
// placed on the lit pixels. Writers pick shapes by name in posts.js:
//   mark, wheat, tablet, pyramids, coin, blocks, spike, decay, rise, rings, columns, grid, network, cloud,
//   and "text:ANY WORDS" (a word or figure spelled in dust, e.g. "text:2009" or "text:$1T").
import { MARK_PATHS } from '../mark.js';
import { rng, gaussOf } from '../cine/fx.js';
import { drawTablet, drawPyramids, drawCoin, drawBlocks } from '../cine/eras.js';

const S = 512;
export const WORLD = 10;   // the canvas spans this many world units

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Google Sans Flex", "Google Sans", Arial, sans-serif';

function drawMark(c) {
  const k = 430 / 396;
  c.save(); c.translate(256 - 198 * k, 256 - 117.5 * k); c.scale(k, k);
  MARK_PATHS.forEach((d) => c.fill(new Path2D(d)));
  c.restore();
}

function drawWheat(c) {
  // three ears of wheat: a stem and grains in alternating pairs
  const ear = (x, y, ang, len) => {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
    for (let i = 0; i < 9; i++) {
      const gy = -len * 0.38 - i * (len * 0.068);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 9, gy); c.rotate(side * 0.5);
        c.beginPath(); c.ellipse(0, 0, 9, 21, 0, 0, Math.PI * 2); c.fill(); c.restore();
      }
    }
    c.lineWidth = 2;
    for (let i = 0; i < 7; i++) { const gy = -len * 0.5 - i * len * 0.07; c.beginPath(); c.moveTo(0, gy - 20); c.lineTo(i % 2 ? 26 : -26, gy - 70); c.stroke(); }
    c.restore();
  };
  ear(256, 470, 0, 400); ear(236, 470, -0.32, 360); ear(276, 470, 0.32, 360);
}

function axes(c) {
  c.save(); c.globalAlpha = 0.35; c.lineWidth = 3;
  c.beginPath(); c.moveTo(40, 40); c.lineTo(40, 460); c.lineTo(480, 460); c.stroke();
  c.setLineDash([6, 12]); c.lineWidth = 2;
  for (let y = 120; y < 460; y += 85) { c.beginPath(); c.moveTo(40, y); c.lineTo(480, y); c.stroke(); }
  c.restore();
}
function curve(c, f, dots = true) {
  c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i <= 200; i++) { const x = 40 + i / 200 * 440, y = f(i / 200); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke();
  if (dots) for (let i = 0; i <= 10; i++) { c.beginPath(); c.arc(40 + i / 10 * 440, f(i / 10), 10, 0, 7); c.fill(); }
}
const drawSpike = (c) => { axes(c); curve(c, (t) => 440 - 360 * Math.exp(-Math.pow((t - 0.42) / 0.09, 2)) - 10 * Math.sin(t * 40)); };
const drawDecay = (c) => {
  axes(c);
  for (let i = 0; i < 11; i++) { const h = 380 * Math.exp(-i * 0.34); c.globalAlpha = 0.55; c.fillRect(52 + i * 40, 460 - h, 22, h); }
  c.globalAlpha = 1; curve(c, (t) => 460 - 380 * Math.exp(-t * 3.8), false);
};
const drawRise = (c) => {
  axes(c);
  curve(c, (t) => 430 - 330 * t - 16 * Math.sin(t * 22) * (1 - t));
  c.beginPath(); c.moveTo(456, 112); c.lineTo(486, 92); c.lineTo(472, 128); c.closePath(); c.fill();
};
function drawRings(c) {
  for (const [r, w] of [[70, 9], [130, 6], [190, 5], [240, 4]]) { c.lineWidth = w; c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.stroke(); }
  c.beginPath(); c.arc(256, 256, 30, 0, 7); c.fill();
  [[130, 0.4], [190, 2.2], [240, 4.1], [70, 3.4], [190, 5.3]].forEach(([r, a]) => { c.beginPath(); c.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 15, 0, 7); c.fill(); });
}
function drawColumns(c) {
  c.lineWidth = 8; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(40, 150); c.lineTo(256, 50); c.lineTo(472, 150); c.closePath(); c.stroke();
  c.fillRect(40, 158, 432, 22);
  for (let i = 0; i < 6; i++) {
    const x = 74 + i * 72;
    c.fillRect(x - 24, 186, 48, 14);
    c.lineWidth = 5; c.strokeRect(x - 16, 202, 32, 220);
    c.lineWidth = 2; for (const f of [-6, 6]) { c.beginPath(); c.moveTo(x + f, 210); c.lineTo(x + f, 414); c.stroke(); }
    c.fillRect(x - 24, 424, 48, 12);
  }
  c.fillRect(24, 442, 464, 16); c.fillRect(8, 464, 496, 16);
}
function drawGrid(c) {
  c.lineWidth = 3;
  for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(256 + i * 18, 200); c.lineTo(256 + i * 70, 500); c.stroke(); }
  for (let j = 0; j < 9; j++) { const y = 200 + Math.pow(j / 8, 1.8) * 300; c.globalAlpha = 0.5 + j / 16; c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
  c.globalAlpha = 1; c.beginPath(); c.arc(256, 120, 42, 0, 7); c.fill();
}
function drawNetwork(c) {
  const r = rng(9), pts = [];
  for (let i = 0; i < 26; i++) pts.push([40 + r() * 432, 40 + r() * 432]);
  c.lineWidth = 3;
  pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 150) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }));
  pts.forEach(([x, y], i) => { c.beginPath(); c.arc(x, y, i % 5 ? 8 : 16, 0, 7); c.fill(); });
}
function drawText(c, text) {
  const lines = text.split('|');
  let size = 200;
  c.font = `600 ${size}px ${SANS}`;
  const widest = Math.max(...lines.map((l) => c.measureText(l).width));
  size = Math.min(size * 480 / widest, 420 / lines.length);
  c.font = `600 ${size}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, 256, 256 + (i - (lines.length - 1) / 2) * size * 1.05));
}

const DRAW = {
  mark: drawMark, wheat: drawWheat, tablet: (c) => drawTablet(c, rng(3)), pyramids: drawPyramids, coin: (c) => drawCoin(c, SERIF),
  blocks: drawBlocks, spike: drawSpike, decay: drawDecay, rise: drawRise, rings: drawRings, columns: drawColumns, grid: drawGrid, network: drawNetwork,
};

const cache = new Map();
// positions for N particles on a shape (Float32Array N*3). Same seed per index, so shapes line up particle for particle.
export function shapePositions(key, N) {
  const id = key + '#' + N;
  if (cache.has(id)) return cache.get(id);
  const r = rng(101), gauss = gaussOf(r), out = new Float32Array(N * 3);
  if (key === 'cloud') {
    for (let i = 0; i < N; i++) { const rad = 5 + Math.pow(r(), 0.6) * 10, a = r() * 6.2832; out.set([Math.cos(a) * rad, gauss() * 3.5, Math.sin(a) * rad - 3], i * 3); }
  } else {
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d'); c.fillStyle = c.strokeStyle = '#fff';
    if (key.startsWith('text:')) drawText(c, key.slice(5)); else (DRAW[key] || drawMark)(c);
    const d = c.getImageData(0, 0, S, S).data, lit = [];
    for (let i = 0; i < S * S; i++) if (d[i * 4] > 120) lit.push(i);
    for (let i = 0; i < N; i++) {
      const px = lit[Math.floor(r() * lit.length)];
      const x = (px % S + r()) / S - 0.5, y = (Math.floor(px / S) + r()) / S - 0.5;
      out.set([x * WORLD, -y * WORLD, gauss() * 0.14], i * 3);
    }
  }
  cache.set(id, out);
  return out;
}
