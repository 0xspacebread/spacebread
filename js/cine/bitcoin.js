// Drawings for the Journal's "A story of money": the bitcoin coin, the white paper, a broken bank, a network with
// nobody in the middle, and an ear of wheat whose grains drift off as tokens.
import { rng } from './fx.js';

const TAU = Math.PI * 2;
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const ring = (c, x, y, r, w) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
const line = (c, w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

const B = new Path2D('M-80-110H20C78-110 98-80 98-54C98-28 82-9 58-3C94 4 114 28 114 58C114 98 84 120 24 120H-80V84H-48V-74H-80Z'
  + 'M-4-74V-20H14C38-20 50-30 50-48C50-64 40-74 16-74ZM-4 14V84H22C50 84 64 72 64 49C64 26 50 14 22 14Z'
  + 'M-30-148H-4V-110H-30ZM22-148H48V-106H22ZM-30 120H-4V158H-30ZM22 118H48V158H22Z');

export function drawBitcoin(c) {
  ring(c, 256, 256, 228, 14);
  ring(c, 256, 256, 190, 4);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; line(c, 3, [256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200], [256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214]); }
  c.save(); c.translate(250, 254); c.rotate(0.24); c.scale(1.02, 1.02); c.fill(B, 'evenodd'); c.restore();
}

export function drawPaper(c) {
  c.lineJoin = 'round';
  c.lineWidth = 10; c.beginPath(); c.moveTo(112, 40); c.lineTo(338, 40); c.lineTo(400, 102); c.lineTo(400, 472); c.lineTo(112, 472); c.closePath(); c.stroke();
  line(c, 7, [338, 40], [338, 102], [400, 102]);
  c.font = '700 54px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Bitcoin', 240, 120);
  line(c, 5, [176, 162], [336, 162]);
  const text = (y, x0 = 146, x1 = 366) => line(c, 4, [x0, y], [x1, y]);
  [194, 212, 230].forEach((y, i) => text(y, 146, i === 2 ? 300 : 366));
  // the paper's own diagram: blocks, each pointing back at the one before it
  [150, 224, 298].forEach((x, i) => {
    c.lineWidth = 7; c.strokeRect(x, 268, 52, 62);
    line(c, 4, [x + 12, 290], [x + 40, 290]); line(c, 4, [x + 12, 308], [x + 40, 308]);
    if (i) { line(c, 5, [x - 3, 299], [x - 20, 299]); line(c, 5, [x - 13, 292], [x - 21, 299], [x - 13, 306]); }
  });
  [366, 384, 402, 420, 438].forEach((y, i) => text(y, 146, i === 4 ? 262 : 366));
}

export function drawBank(c) {
  c.lineJoin = 'round';
  const column = (x, y0, y1) => { c.lineWidth = 6; c.strokeRect(x, y0, 36, y1 - y0); line(c, 2, [x + 12, y0 + 4], [x + 12, y1 - 4]); line(c, 2, [x + 24, y0 + 4], [x + 24, y1 - 4]); };
  // left half stands
  line(c, 10, [236, 96], [44, 196], [44, 222], [248, 222]);
  line(c, 5, [222, 124], [84, 196], [232, 196]);
  [62, 128, 194].forEach((x) => column(x, 232, 400));
  // right half has dropped and leans away
  c.save(); c.translate(276, 110); c.rotate(0.13);
  line(c, 10, [0, 6], [192, 104], [192, 130], [10, 130]);
  line(c, 5, [12, 34], [150, 104], [22, 104]);
  column(84, 142, 202); column(150, 142, 290);
  c.restore();
  column(296, 340, 400);
  // the crack
  line(c, 8, [262, 74], [246, 118], [270, 150], [244, 196], [276, 236], [250, 290], [272, 340], [252, 412]);
  // rubble, steps
  for (const [x, y, r, a] of [[322, 300, 13, .5], [352, 276, 8, .2], [300, 268, 9, 1], [340, 330, 7, .7], [366, 306, 6, .3], [284, 318, 6, .9], [420, 424, 10, .4]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
  line(c, 8, [40, 410], [244, 410]); line(c, 8, [266, 414], [472, 414]);
  line(c, 8, [22, 438], [490, 438]);
}

export function drawNetwork(c) {
  const r = rng(8), outer = [], inner = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2; outer.push([256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214]); }
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU - Math.PI / 2; inner.push([256 + Math.cos(a) * 112, 256 + Math.sin(a) * 112]); }
  outer.forEach((p, i) => {
    line(c, 4, p, outer[(i + 1) % 10]);
    line(c, 2.5, p, outer[(i + 3) % 10]);
    line(c, 3, p, inner[Math.floor(i / 2) % 5]);
  });
  inner.forEach((p, i) => line(c, 4, p, inner[(i + 1) % 5]));
  // every node holds the same ledger
  outer.concat(inner).forEach(([x, y], i) => {
    const q = i < 10 ? 25 : 21;
    c.save(); c.globalCompositeOperation = 'destination-out'; dot(c, x, y, q + 5); c.restore();
    ring(c, x, y, q, 6);
    for (let k = -1; k <= 1; k++) line(c, 4, [x - q * 0.5, y + k * 8], [x + q * 0.5, y + k * 8]);
  });
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 236 + r() * 18; dot(c, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 2 + r() * 2); }
}

export function drawSustenance(c) {
  // one ear, bending right
  const at = (t) => [112 + 150 * t * t, 486 - 400 * t];
  c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(i / 40); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(118, 410); c.quadraticCurveTo(60, 350, 46, 262); c.quadraticCurveTo(104, 330, 122, 384); c.stroke();
  for (let i = 0; i < 9; i++) {
    const t = 0.4 + i * 0.069, [x, y] = at(t), lean = Math.atan(0.75 * t);
    for (const side of [-1, 1]) {
      if (side > 0 && i > 4) continue;                       // these have already left
      c.save(); c.translate(x, y); c.rotate(lean + side * 0.55); c.beginPath(); c.ellipse(side * 15, -10, 7.5, 17, 0, 0, TAU); c.fill(); c.restore();
    }
    if (i % 2) line(c, 2, [x, y - 20], [x - 30 + lean * 60, y - 84]);
  }
  // grains drifting off, each turning into a token of its own
  for (const [x, y, a] of [[292, 190, 1.0], [270, 262, 1.5], [322, 236, 1.2], [300, 122, 0.8]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, 8, 19, 0, 0, TAU); c.fill(); c.restore(); }
  const token = (x, y, r, kind) => {
    ring(c, x, y, r, 5);
    const q = r * 0.5;
    if (kind === 0) { c.save(); c.translate(x, y); c.scale(r / 230, r / 230); c.rotate(0.24); c.fill(B, 'evenodd'); c.restore(); }
    else if (kind === 1) { c.beginPath(); c.moveTo(x, y - q * 1.2); c.lineTo(x + q * 0.8, y); c.lineTo(x, y + q * 1.2); c.lineTo(x - q * 0.8, y); c.fill(); }
    else if (kind === 2) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(i / 6 * TAU + 0.52) * q, y + Math.sin(i / 6 * TAU + 0.52) * q); c.fill(); }
    else if (kind === 3) { for (let k = -1; k <= 1; k++) line(c, 4, [x - q * 0.8, y + k * q * 0.6], [x + q * 0.8, y + k * q * 0.6]); }
    else dot(c, x, y, q * 0.7);
  };
  token(388, 190, 40, 0); token(364, 82, 27, 1); token(452, 268, 30, 2); token(352, 310, 25, 3); token(462, 108, 22, 4); token(430, 366, 20, 1); token(492, 190, 12, 4); token(320, 390, 15, 2); token(496, 344, 11, 4);
}
