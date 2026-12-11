// Text effects shared by the Journal pages (same as the main site): scramble-decode, glyph rain, RGB glitch.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- scramble
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&*+=/<>アカサタナハマヤラ';
export function scramble(el, dur) {
  if (!el.dataset.text) el.dataset.text = el.textContent;
  const final = el.dataset.text, n = final.length, t0 = performance.now();
  const step = (now) => {
    const t = (now - t0) / dur;
    let out = '';
    for (let i = 0; i < n; i++) {
      const ch = final[i];
      if (ch === ' ' || t * 1.3 - (i / n) * 0.9 > 0.35) out += ch;
      else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (t < 1) requestAnimationFrame(step); else el.textContent = final;
  };
  requestAnimationFrame(step);
}

// ---- glyph rain, in a canvas behind the captions
const rain = document.getElementById('rain') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'rain' }));
const rc = rain.getContext('2d');
let drops = [], rainUntil = 0, rainOn = false;
export function sizeRain() { rain.width = innerWidth * Math.min(devicePixelRatio, 2); rain.height = innerHeight * Math.min(devicePixelRatio, 2); }
sizeRain();
export function burst() {
  if (reduce) return;
  const dpr = rain.width / innerWidth, col = 15 * dpr, wide = innerWidth < 760 ? innerWidth : innerWidth * 0.5;
  drops = [];
  for (let x = 0; x < wide * dpr; x += col) if (Math.random() < 0.55) drops.push({ x, y: -Math.random() * innerHeight * dpr * 0.6, v: (6 + Math.random() * 14) * dpr });
  rainUntil = performance.now() + 1100;
  if (!rainOn) { rainOn = true; requestAnimationFrame(drawRain); }
}
function drawRain(now) {
  const dpr = rain.width / innerWidth;
  rc.globalCompositeOperation = 'destination-out';
  rc.fillStyle = 'rgba(0,0,0,0.16)'; rc.fillRect(0, 0, rain.width, rain.height);
  rc.globalCompositeOperation = 'source-over';
  const live = now < rainUntil;
  if (live) {
    rc.font = `${13 * dpr}px "Google Sans Code", ui-monospace, monospace`;
    drops.forEach((d) => {
      d.y += d.v;
      const ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      rc.fillStyle = Math.random() < 0.12 ? 'rgba(255,240,225,0.95)' : 'rgba(255,92,0,0.8)';
      rc.fillText(ch, d.x, d.y);
    });
  }
  if (live || now < rainUntil + 900) requestAnimationFrame(drawRain);
  else { rainOn = false; rc.clearRect(0, 0, rain.width, rain.height); }
}


export function glitch(el, ms) {
  if (reduce) return;
  el.classList.add('glitching');
  setTimeout(() => el.classList.remove('glitching'), ms);
}
export function arrive(el) {
  el.querySelectorAll('.sc').forEach((s, i) => scramble(s, reduce ? 1 : 700 + i * 90));
  burst();
  glitch(el, 650);
}
addEventListener('resize', sizeRain);
