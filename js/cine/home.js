// The homepage's drawn symbols, in dust: what a token stands on (Who we are), an ear of wheat (The name),
// and a launch chart before and after the attention leaves (The problem).
import { MARK_PATHS } from '../mark.js';

const TAU = Math.PI * 2;
const line = (c, w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

// three plates stacked in isometric view, with a token standing on the top one
function drawFoundation(c) {
  c.lineJoin = 'round';
  const W = 206, H = 92, T = 26;
  const P = (cy, u, v) => [256 + (u - v) * W / 2, cy + (u + v) * H / 2];          // u, v: -1..1 across the plate
  const path = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const clear = (f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.fill(); c.restore(); };
  const plate = (cy, cells) => {
    const n = P(cy, -1, -1), e = P(cy, 1, -1), s = P(cy, 1, 1), w = P(cy, -1, 1), down = ([x, y]) => [x, y + T];
    clear(() => path([n, e, down(e), down(s), down(w), w]));
    c.lineWidth = 7; path([n, e, s, w]); c.stroke();
    line(c, 7, w, down(w), down(s), down(e), e); line(c, 7, s, down(s));
    for (let i = 1; i < cells; i++) { const q = -1 + 2 * i / cells; line(c, 2.5, P(cy, q, -1), P(cy, q, 1)); line(c, 2.5, P(cy, -1, q), P(cy, 1, q)); }
    for (let i = 1; i < 14; i++) { const f = i / 14, x = w[0] + (s[0] - w[0]) * f, y = w[1] + (s[1] - w[1]) * f; line(c, 2.5, [x, y + 4], [x, y + T - 2]); }
  };
  c.setLineDash([7, 9]);
  for (const x of [256 - W, 256 + W]) line(c, 3, [x, 238], [x, 400]);
  c.setLineDash([]);
  plate(392, 8); plate(316, 6); plate(240, 4);
  clear(() => { c.beginPath(); c.arc(256, 140, 92, 0, TAU); });
  c.lineWidth = 11; c.beginPath(); c.arc(256, 140, 84, 0, TAU); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.arc(256, 140, 66, 0, TAU); c.stroke();
  c.save(); c.translate(256, 140); c.scale(0.26, 0.26); c.translate(-198, -117.5); MARK_PATHS.forEach((d) => c.fill(new Path2D(d))); c.restore();
}

export function drawWheat(c) {
  // three ears of wheat: a stem and grains in alternating pairs
  const ear = (x, y, ang, len) => {
    c.save(); c.translate(x, y); c.rotate(ang);
    line(c, 6, [0, 0], [0, -len]);
    for (let i = 0; i < 9; i++) {
      const gy = -len * 0.38 - i * (len * 0.068);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 9, gy); c.rotate(side * 0.5);
        c.beginPath(); c.ellipse(0, 0, 9, 21, 0, 0, TAU); c.fill(); c.restore();
      }
    }
    for (let i = 0; i < 7; i++) { const gy = -len * 0.5 - i * len * 0.07; line(c, 2, [0, gy - 20], [i % 2 ? 26 : -26, gy - 70]); }
    c.restore();
  };
  ear(256, 470, 0, 400); ear(236, 470, -0.32, 360); ear(276, 470, 0.32, 360);
}

function frame(c) {
  line(c, 5, [40, 40], [40, 462], [484, 462]);
  c.setLineDash([5, 13]);
  for (let y = 122; y < 460; y += 85) line(c, 2, [52, y], [484, y]);
  c.setLineDash([]);
}
const CLIMB = [[46, 438], [100, 424], [146, 432], [192, 396], [228, 404], [268, 330], [296, 344], [334, 216], [358, 238], [400, 72]];
function drawLaunch(c) {
  frame(c);
  c.lineJoin = 'round';
  line(c, 12, ...CLIMB);
  CLIMB.slice(0, -1).forEach(([x, y]) => dot(c, x, y, 10));
  c.beginPath(); c.moveTo(412, 30); c.lineTo(426, 92); c.lineTo(370, 72); c.closePath(); c.fill();
  for (let i = 0; i < 15; i++) { const h = 12 + Math.pow(i / 14, 2.4) * 110; c.fillRect(56 + i * 28, 458 - h, 12, h); }
}
// the same chart a while later: the climb is now only the left side of a collapse
function drawFallen(c) {
  const climb = CLIMB.map(([x, y]) => [46 + (x - 46) * 0.5, y]);
  frame(c);
  c.lineJoin = 'round';
  line(c, 7, ...climb);
  line(c, 13, [223, 72], [242, 186], [256, 160], [280, 318], [296, 292], [322, 410], [346, 398], [380, 436], [424, 430], [484, 444]);
}

export const WHO = [drawFoundation], NAME = [drawWheat], PROBLEM = [drawLaunch, drawFallen];
