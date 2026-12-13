// Station A after the logo burns away, and the row to its right: the digital asset chapter. The page's scroll runs
// sideways here (`hOf` in ui.js): one dust system whose grains leap from each panel's symbol to the next.
// 0 the bitcoin coin, 1 the white paper, 2 a broken bank, 3 a network with nobody in the middle,
// 4 an ear of wheat whose grains drift off as tokens (hands over to "The first money was bread").
import * as THREE from 'three';
import { rng, gaussOf, pointsMaterial } from './fx.js';
import { samplePixels } from './eras.js';

const S = 512, TAU = Math.PI * 2;
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const ring = (c, x, y, r, w) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
const line = (c, w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

const B = new Path2D('M-80-110H20C78-110 98-80 98-54C98-28 82-9 58-3C94 4 114 28 114 58C114 98 84 120 24 120H-80V84H-48V-74H-80Z'
  + 'M-4-74V-20H14C38-20 50-30 50-48C50-64 40-74 16-74ZM-4 14V84H22C50 84 64 72 64 49C64 26 50 14 22 14Z'
  + 'M-30-148H-4V-110H-30ZM22-148H48V-106H22ZM-30 120H-4V158H-30ZM22 118H48V158H22Z');

function drawBitcoin(c) {
  ring(c, 256, 256, 228, 14);
  ring(c, 256, 256, 190, 4);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; line(c, 3, [256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200], [256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214]); }
  c.save(); c.translate(250, 254); c.rotate(0.24); c.scale(1.02, 1.02); c.fill(B, 'evenodd'); c.restore();
}

function drawPaper(c) {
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

function drawBank(c) {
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

function drawNetwork(c) {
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

function drawSustenance(c) {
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

const VERT = /* glsl */`
uniform float uTime, uT, uPix, uAlpha, uRot, uOffA, uOffB;
uniform int uA, uB;
attribute vec3 aS0, aS1, aS2, aS3, aS4, aCloud;
attribute vec4 aSeed;
varying vec3 vC;
varying float vA;
vec3 at(int i, float off){
  if (i == 5) {
    float a = uTime * 0.05 + aSeed.x * 6.2832;
    return vec3(aCloud.x * cos(a) - aCloud.z * sin(a) + off, aCloud.y, aCloud.x * sin(a) + aCloud.z * cos(a));
  }
  vec3 q = i == 0 ? aS0 : i == 1 ? aS1 : i == 2 ? aS2 : i == 3 ? aS3 : aS4;
  return vec3(q.x * cos(uRot) + q.z * sin(uRot) + off, q.y, q.z * cos(uRot) - q.x * sin(uRot));
}
void main(){
  float k = aSeed.x * 6.2832;
  float t = smoothstep(aSeed.x * 0.4, aSeed.x * 0.4 + 0.6, uT);
  vec3 p = mix(at(uA, uOffA), at(uB, uOffB), t);
  float burst = sin(t * 3.14159);
  p += normalize(vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0)) + 0.001) * burst * (1.0 + 2.4 * aSeed.z);
  p += vec3(sin(uTime * 0.8 + k * 4.0), cos(uTime * 0.7 + k * 3.0), 0.0) * 0.015;
  vec3 gold = vec3(1.0, 0.78, 0.45), org = vec3(1.0, 0.36, 0.0), white = vec3(1.0, 0.95, 0.88);
  vC = mix(mix(white, gold, aSeed.w), org, max(burst * 0.8, aSeed.y * 0.85)) * (0.9 + burst * 0.8);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * (0.6 + aSeed.z) * 22.0 / -mv.z, 12.0 * uPix);
  vA = uAlpha * (0.32 + 0.3 * aSeed.z);
}`;

export function buildBitcoin(N) {
  const r = rng(21), gauss = gaussOf(r), W = 9.5;
  const sets = [drawBitcoin, drawPaper, drawBank, drawNetwork, drawSustenance].map(samplePixels);
  const attrs = sets.map(() => new Float32Array(N * 3));
  const cloud = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    sets.forEach((lit, k) => {
      const px = lit[Math.floor(r() * lit.length)];
      const x = (px % S + r()) / S - 0.5, y = (Math.floor(px / S) + r()) / S - 0.5;
      let z = gauss() * 0.12;
      // the coin is solid: two faces and an edge between them
      if (k === 0) z = Math.hypot(x, y) > 0.43 ? (r() - 0.5) * 0.9 : (r() < 0.7 ? 0.45 : -0.45) + gauss() * 0.03;
      const w = k === 0 ? W * 0.9 : W;
      attrs[k].set([x * w, -y * w, z], i * 3);
    });
    const rad = 5 + Math.pow(r(), 0.6) * 12, a = r() * TAU;
    cloud.set([Math.cos(a) * rad, gauss() * 4, Math.sin(a) * rad - 3], i * 3);
    seed.set([r(), r() < 0.22 ? 1 : 0, 0.35 + r() * r() * 1.5, r()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  attrs.forEach((a, k) => g.setAttribute('aS' + k, new THREE.BufferAttribute(a, 3)));
  g.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const u = { uTime: { value: 0 }, uT: { value: 0 }, uPix: { value: 1 }, uAlpha: { value: 0 }, uRot: { value: 0 },
    uOffA: { value: 0 }, uOffB: { value: 0 }, uA: { value: 5 }, uB: { value: 0 } };
  const points = new THREE.Points(g, pointsMaterial(u, VERT));
  points.frustumCulled = false;
  return { points, u };
}
export const CLOUD = 5;
