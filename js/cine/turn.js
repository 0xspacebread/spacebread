// Station G, between the globe and the institution. Three symbols in dust, in the order of their captions:
// 0 a dollar coin crumbling away (debasement), 1 a central bank with everyone who hangs off it (institutions),
// 2 tokens growing like a tree out of a columned foundation (ecosystems).
import { rng } from './fx.js';
import { dollarSign } from './eras.js';

const TAU = Math.PI * 2;
const ring = (c, x, y, r, w) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const line = (c, w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const clear = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
function bank(c, x, y, k) {                 // k = half width
  c.lineJoin = 'round';
  c.lineWidth = k * 0.11; c.beginPath(); c.moveTo(x - k, y - k * 0.36); c.lineTo(x, y - k); c.lineTo(x + k, y - k * 0.36); c.closePath(); c.stroke();
  for (const i of [-1.5, -0.5, 0.5, 1.5]) c.fillRect(x + i * k * 0.48 - k * 0.09, y - k * 0.22, k * 0.18, k * 0.86);
  line(c, k * 0.11, [x - k * 0.95, y + k * 0.76], [x + k * 0.95, y + k * 0.76]);
}

function drawDebased(c) {
  const r = rng(5), X = 214, Y = 262;
  ring(c, X, Y, 196, 13); ring(c, X, Y, 166, 4);
  dollarSign(c, X, Y, 1);
  // eaten away from the right, more the further out
  clear(c, () => { for (let i = 0; i < 230; i++) { const x = 220 + Math.pow(r(), 0.7) * 210, t = (x - 220) / 210; dot(c, x, 40 + r() * 440, (3 + r() * 15) * t + 1.5); } });
  // and carried off
  for (let i = 0; i < 190; i++) {
    const t = Math.pow(r(), 1.5), a = (r() - 0.5) * 1.9, d = 188 + t * 120;
    const x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d - t * 46, q = (1 - t) * 6 * r() + 1.4;
    c.save(); c.translate(x, y); c.rotate(r() * 3); c.fillRect(-q, -q, q * 2, q * 2); c.restore();
  }
}

function drawInstitutions(c) {
  const N = 8, R = 200, at = (i) => { const a = i / N * TAU - Math.PI / 2; return [256 + Math.cos(a) * R, 256 + Math.sin(a) * R]; };
  c.setLineDash([9, 9]); ring(c, 256, 256, R, 3); c.setLineDash([]);
  for (let i = 0; i < N; i++) line(c, 5, [256, 256], at(i));
  clear(c, () => dot(c, 256, 256, 100));
  ring(c, 256, 256, 98, 7);
  bank(c, 256, 264, 62);
  for (let i = 0; i < N; i++) {
    const [x, y] = at(i);
    clear(c, () => dot(c, x, y, 46));
    ring(c, x, y, 41, 6);
    const k = i % 4;
    if (k === 0) bank(c, x, y + 3, 22);
    else if (k === 1) { c.lineWidth = 4; c.strokeRect(x - 15, y - 20, 30, 40); for (const d of [-9, 0, 9]) line(c, 3, [x - 8, y + d], [x + 8, y + d]); }       // rules
    else if (k === 2) { line(c, 5, [x - 20, y - 8], [x + 18, y - 8]); line(c, 5, [x + 8, y - 18], [x + 19, y - 8], [x + 8, y + 1]); line(c, 5, [x + 20, y + 10], [x - 18, y + 10]); line(c, 5, [x - 8, y + 1], [x - 19, y + 10], [x - 8, y + 20]); }   // clearing
    else { c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y - 23); c.lineTo(x + 19, y - 15); c.quadraticCurveTo(x + 19, y + 12, x, y + 24); c.quadraticCurveTo(x - 19, y + 12, x - 19, y - 15); c.closePath(); c.stroke(); dot(c, x, y - 2, 6); }  // oversight
  }
}

function drawEcosystem(c) {
  // the foundation
  line(c, 9, [116, 352], [396, 352]); line(c, 6, [130, 368], [382, 368]);
  for (let i = 0; i < 6; i++) { const x = 146 + i * 44; c.lineWidth = 4; c.strokeRect(x - 11, 376, 22, 80); line(c, 2, [x, 380], [x, 452]); }
  line(c, 7, [122, 464], [390, 464]); line(c, 7, [100, 480], [412, 480]); line(c, 7, [78, 496], [434, 496]);
  // the tree: every branch ends in a token
  const tips = [[256, 52, 36], [164, 92, 29], [350, 88, 30], [92, 172, 27], [424, 168, 28], [196, 178, 22], [318, 176, 23], [130, 258, 21], [386, 256, 22]];
  c.lineCap = 'round';
  tips.forEach(([x, y], i) => {
    const y0 = 318 - (i % 3) * 22;
    c.lineWidth = i < 3 ? 8 : 5; c.beginPath(); c.moveTo(256, 350); c.lineTo(256, y0); c.bezierCurveTo(256, y0 - 60, x, y + 100, x, y); c.stroke();
  });
  line(c, 17, [256, 350], [256, 276]);
  tips.forEach(([x, y, r], i) => {
    clear(c, () => dot(c, x, y, r + 5));
    ring(c, x, y, r, 6);
    const q = r * 0.5;
    if (i % 4 === 0) { c.beginPath(); c.moveTo(x, y - q * 1.2); c.lineTo(x + q * 0.8, y); c.lineTo(x, y + q * 1.2); c.lineTo(x - q * 0.8, y); c.fill(); }
    else if (i % 4 === 1) { c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k / 6 * TAU + 0.52) * q, y + Math.sin(k / 6 * TAU + 0.52) * q); c.fill(); }
    else if (i % 4 === 2) for (let k = -1; k <= 1; k++) line(c, 4, [x - q * 0.8, y + k * q * 0.6], [x + q * 0.8, y + k * q * 0.6]);
    else dot(c, x, y, q * 0.8);
  });
}

export const TURN_SYMBOLS = [drawDebased, drawInstitutions, drawEcosystem];
