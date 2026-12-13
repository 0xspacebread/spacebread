// Station B. Dust that forms one symbol per era, dispersing between them: 0 scales weighing grain (the first money),
// 1 a cuneiform tablet (Mesopotamia), 2 pyramids under the sun (Egypt), 3 a coin (Rome), 4 a dollar sign in a ring of thirteen stars (the US dollar).
// Symbols are drawn on a 2D canvas, and particles are placed on the lit pixels.
import * as THREE from 'three';
import { rng, gaussOf, pointsMaterial } from './fx.js';

const S = 512;

function drawScales(c) {
  const T = Math.PI * 2;
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 12; c.beginPath(); c.moveTo(256, 84); c.lineTo(256, 436); c.stroke();
  c.lineWidth = 10; c.beginPath(); c.moveTo(168, 452); c.lineTo(344, 452); c.moveTo(206, 434); c.lineTo(306, 434); c.stroke();
  c.beginPath(); c.arc(256, 66, 17, 0, T); c.fill();
  c.lineWidth = 11; c.beginPath(); c.moveTo(100, 128); c.quadraticCurveTo(256, 88, 412, 128); c.stroke();
  for (const x of [100, 412]) {
    c.beginPath(); c.arc(x, 128, 10, 0, T); c.fill();
    c.lineWidth = 3; c.beginPath(); c.moveTo(x - 80, 318); c.lineTo(x, 132); c.lineTo(x + 80, 318); c.stroke();
    c.lineWidth = 9; c.beginPath(); c.moveTo(x - 88, 320); c.lineTo(x + 88, 320); c.quadraticCurveTo(x + 62, 374, x, 374); c.quadraticCurveTo(x - 62, 374, x - 88, 320); c.stroke();
  }
  // a heap of grain on one side
  for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) {
    c.save(); c.translate(100 + (i - (4 - row) / 2) * 27, 303 - row * 18); c.rotate((i + row) % 2 ? 0.5 : -0.5);
    c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, T); c.fill(); c.restore();
  }
  // the weight on the other
  c.beginPath(); c.moveTo(370, 308); c.lineTo(382, 246); c.lineTo(442, 246); c.lineTo(454, 308); c.closePath(); c.fill();
  c.lineWidth = 8; c.beginPath(); c.arc(412, 232, 14, 0, T); c.stroke();
}

export function drawTablet(c, r) {
  c.lineWidth = 12; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(118, 56, 276, 400, 40); c.stroke();
  c.lineWidth = 4;
  for (let row = 0; row < 8; row++) {
    const y = 112 + row * 44;
    c.beginPath(); c.moveTo(146, y + 22); c.lineTo(366, y + 22); c.globalAlpha = 0.45; c.stroke(); c.globalAlpha = 1;
    let x = 150 + r() * 10;
    while (x < 340) {
      const up = r() < 0.3, w = 14 + r() * 8;
      c.beginPath();
      if (up) { c.moveTo(x, y - 8); c.lineTo(x + w * 0.6, y - 8); c.lineTo(x + w * 0.3, y + 6); }
      else { c.moveTo(x, y - 9); c.lineTo(x + w, y); c.lineTo(x, y + 9); }
      c.closePath(); c.fill();
      if (!up) { c.lineWidth = 3; c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + 12 + r() * 12, y); c.stroke(); }
      x += w + 20 + r() * 16;
    }
  }
}

export function drawPyramids(c) {
  c.lineWidth = 10; c.lineJoin = 'round';
  c.beginPath(); c.arc(360, 118, 46, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.lineWidth = 4; c.beginPath(); c.moveTo(360 + Math.cos(a) * 62, 118 + Math.sin(a) * 62); c.lineTo(360 + Math.cos(a) * 82, 118 + Math.sin(a) * 82); c.stroke(); }
  const pyr = (x0, x1, top, base) => {
    const mx = (x0 + x1) / 2;
    c.lineWidth = 10; c.beginPath(); c.moveTo(x0, base); c.lineTo(mx, top); c.lineTo(x1, base); c.closePath(); c.stroke();
    c.save(); c.beginPath(); c.moveTo(mx, top); c.lineTo(x1, base); c.lineTo(mx + (x1 - mx) * 0.25, base); c.closePath(); c.clip();
    c.lineWidth = 3; for (let y = top; y < base; y += 13) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    c.restore();
    c.save(); c.beginPath(); c.moveTo(x0, base); c.lineTo(mx, top); c.lineTo(mx + (x1 - mx) * 0.25, base); c.closePath(); c.clip();
    c.lineWidth = 2; c.globalAlpha = 0.5; for (let y = top; y < base; y += 22) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    c.restore(); c.globalAlpha = 1;
  };
  pyr(250, 470, 250, 420);
  pyr(40, 340, 150, 420);
  c.lineWidth = 6; c.beginPath(); c.moveTo(20, 430); c.lineTo(492, 430); c.stroke();
}

export function drawCoin(c, font) {
  c.lineWidth = 14; c.beginPath(); c.arc(256, 256, 226, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; c.beginPath(); c.arc(256 + Math.cos(a) * 196, 256 + Math.sin(a) * 196, 4, 0, 7); c.fill(); }
  // laurel wreath: leaves along two arcs
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const a = Math.PI / 2 + side * (0.35 + i * 0.2), rr = 158;
      const x = 256 + Math.cos(a) * rr, y = 256 + Math.sin(a) * rr;
      c.save(); c.translate(x, y); c.rotate(a + side * 0.9);
      c.beginPath(); c.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }
  c.font = `700 104px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('SPQR', 256, 262);
}

export function drawBlocks(c) {
  const cube = (cx, cy, s) => {
    const h = s * 0.58;
    c.lineWidth = 9; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx, cy - s); c.lineTo(cx + s * 0.87, cy - s / 2); c.lineTo(cx + s * 0.87, cy + s / 2);
    c.lineTo(cx, cy + s); c.lineTo(cx - s * 0.87, cy + s / 2); c.lineTo(cx - s * 0.87, cy - s / 2); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(cx - s * 0.87, cy - s / 2); c.lineTo(cx, cy); c.lineTo(cx + s * 0.87, cy - s / 2); c.moveTo(cx, cy); c.lineTo(cx, cy + s); c.stroke();
    c.save(); c.globalAlpha = 0.35; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + s * 0.87, cy - s / 2); c.lineTo(cx + s * 0.87, cy + s / 2); c.lineTo(cx, cy + s); c.closePath(); c.fill(); c.restore();
    return h;
  };
  const pts = [[110, 330], [256, 190], [402, 330]];
  c.lineWidth = 6; c.setLineDash([14, 10]);
  c.beginPath(); c.moveTo(...pts[0]); c.lineTo(...pts[1]); c.lineTo(...pts[2]); c.stroke(); c.setLineDash([]);
  pts.forEach(([x, y]) => cube(x, y, 62));
  for (const [x, y] of [[30, 440], [180, 470], [330, 470], [482, 440], [256, 60]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
}

export function dollarSign(c, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k); c.translate(-256, -256);
  c.lineWidth = 34; c.lineCap = 'butt'; c.beginPath();
  c.moveTo(322, 196); c.bezierCurveTo(312, 158, 284, 148, 256, 148); c.bezierCurveTo(214, 148, 188, 170, 188, 202);
  c.bezierCurveTo(188, 284, 328, 230, 328, 312); c.bezierCurveTo(328, 346, 298, 366, 256, 366); c.bezierCurveTo(222, 366, 194, 352, 184, 312);
  c.stroke();
  c.lineWidth = 15; c.beginPath(); c.moveTo(256, 106); c.lineTo(256, 408); c.stroke();
  c.restore();
}

function drawDollar(c) {
  for (let i = 0; i < 13; i++) {                      // thirteen stars, as on the first US coins
    const a = i / 13 * Math.PI * 2 - Math.PI / 2, x = 256 + Math.cos(a) * 218, y = 256 + Math.sin(a) * 218;
    c.beginPath();
    for (let k = 0; k < 10; k++) { const q = k / 10 * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? 10 : 25; c.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); }
    c.closePath(); c.fill();
  }
  c.lineWidth = 3; c.beginPath(); c.arc(256, 256, 176, 0, Math.PI * 2); c.stroke();
  dollarSign(c, 256, 256, 1);
}

export function samplePixels(draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.fillStyle = c.strokeStyle = '#fff';
  draw(c);
  const d = c.getImageData(0, 0, S, S).data, lit = [];
  for (let i = 0; i < S * S; i++) if (d[i * 4] > 120) lit.push(i);
  return lit;
}

export const ERA_CLOUD = 5;
const VERT = /* glsl */`
uniform float uTime, uT, uPix, uAlpha;
uniform int uA, uB;
attribute vec3 aS0, aS1, aS2, aS3, aS4, aCloud;
attribute vec4 aSeed;
varying vec3 vC;
varying float vA;
vec3 at(int i){
  if (i == 0) return aS0; if (i == 1) return aS1; if (i == 2) return aS2; if (i == 3) return aS3; if (i == 4) return aS4;
  float a = uTime * 0.05 + aSeed.x * 6.2832;
  return vec3(aCloud.x * cos(a) - aCloud.z * sin(a), aCloud.y, aCloud.x * sin(a) + aCloud.z * cos(a));
}
void main(){
  float k = aSeed.x * 6.2832;
  float t = smoothstep(aSeed.x * 0.4, aSeed.x * 0.4 + 0.6, uT);
  vec3 p = mix(at(uA), at(uB), t);
  float burst = sin(t * 3.14159);
  p += normalize(vec3(sin(k * 13.0), cos(k * 7.0), sin(k * 3.0)) + 0.001) * burst * (1.2 + 2.2 * aSeed.z);
  p += vec3(sin(uTime * 0.8 + k * 4.0), cos(uTime * 0.7 + k * 3.0), 0.0) * 0.015;
  vec3 gold = vec3(1.0, 0.78, 0.45), org = vec3(1.0, 0.36, 0.0), white = vec3(1.0, 0.95, 0.88);
  vC = mix(mix(white, gold, aSeed.w), org, burst * 0.8) * (0.9 + burst * 0.8);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uPix * (0.6 + aSeed.z) * 22.0 / -mv.z, 12.0 * uPix);
  vA = uAlpha * (0.32 + 0.3 * aSeed.z);
}`;

// draws: up to five symbols; the origin eras unless told otherwise (turn.js uses the same dust)
export function buildEras(N, draws) {
  const r = rng(13), gauss = gaussOf(r);
  const font = 'Georgia, "Times New Roman", serif';
  const sets = draws ? draws.map(samplePixels) : [samplePixels(drawScales), samplePixels((c) => drawTablet(c, rng(3))), samplePixels(drawPyramids), samplePixels((c) => drawCoin(c, font)), samplePixels(drawDollar)];
  const W = 9.5;
  const attrs = sets.map(() => new Float32Array(N * 3));
  const cloud = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    sets.forEach((lit, k) => {
      const px = lit[Math.floor(r() * lit.length)];
      const x = (px % S + r()) / S - 0.5, y = (Math.floor(px / S) + r()) / S - 0.5;
      attrs[k].set([x * W, -y * W, gauss() * 0.12], i * 3);
    });
    const rad = 6 + Math.pow(r(), 0.6) * 12, a = r() * 6.2832;
    cloud.set([Math.cos(a) * rad, gauss() * 4, Math.sin(a) * rad], i * 3);
    seed.set([r(), 0, 0.35 + r() * r() * 1.5, r()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  attrs.forEach((a, k) => g.setAttribute('aS' + k, new THREE.BufferAttribute(a, 3)));
  g.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const u = { uTime: { value: 0 }, uT: { value: 0 }, uPix: { value: 1 }, uAlpha: { value: 0 }, uA: { value: ERA_CLOUD }, uB: { value: ERA_CLOUD } };
  const points = new THREE.Points(g, pointsMaterial(u, VERT));
  points.frustumCulled = false;
  return { points, u };
}
