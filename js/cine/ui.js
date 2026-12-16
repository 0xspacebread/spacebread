// Scroll -> story position s (0..STORY_LEN). The page never moves: captions fade in and out over the flight.
// Each time a caption arrives: its type decodes through scrambled glyphs, a burst of glyph rain runs behind it,
// and the heading glitches (RGB split). The heading also glitches briefly now and then while it is on screen.
export const TAIL = 3.55;                        // where the last three sections start: from there on, scenes count in n = s - TAIL
export const STORY_LEN = 9 + TAIL;
export const STEP = 0.6, SVC_AT = 6.55;          // What we do: the opening line, then the four services (one per STEP), then the close
export const svcAt = (s) => (s < SVC_AT ? 0 : Math.min(5, 1 + Math.floor((s - SVC_AT) / STEP)));
export const story = { target: 0 };
export const intro = { k: 1 };   // the opening sets this to 0 and back to 1 as the logo lands; gates the hero caption

const root = document.documentElement;
root.classList.add('js');
const caps = [...document.querySelectorAll('.cap')];
const links = [...document.querySelectorAll('.rail button')];
const partItems = [...document.querySelectorAll('.parts button')], steps = [...document.querySelectorAll('.step')];
let step = 0;
const roN = document.getElementById('roN'), roT = document.getElementById('roT');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the story ends where the track ends; the footer scrolls in after it
const trackEl = document.querySelector('.track');
const maxScroll = () => Math.max(1, trackEl.offsetTop + trackEl.offsetHeight - innerHeight);

// ---- scramble
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&*+=/<>アカサタナハマヤラ';
caps.forEach((c) => c.querySelectorAll('.sc').forEach((el) => { el.dataset.text = el.textContent; }));
function scramble(el, dur) {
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
const rain = document.getElementById('rain');
const rc = rain.getContext('2d');
let drops = [], rainUntil = 0, rainOn = false;
function sizeRain() { rain.width = innerWidth * Math.min(devicePixelRatio, 2); rain.height = innerHeight * Math.min(devicePixelRatio, 2); }
sizeRain();
function burst() {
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

// ---- caption arrival
function arrive(cap) {
  [...cap.querySelectorAll('.sc')].filter((el) => !el.closest('.step:not(.on)')).forEach((el, i) => scramble(el, reduce ? 1 : 700 + i * 90));
  burst();
  glitch(cap, 650);
}
function glitch(cap, ms) {
  if (reduce) return;
  cap.classList.add('glitching');
  setTimeout(() => cap.classList.remove('glitching'), ms);
}

const toS = (s) => scrollTo({ top: (s / STORY_LEN) * maxScroll(), behavior: reduce ? 'auto' : 'smooth' });
partItems.forEach((b, i) => b.addEventListener('click', () => toS(SVC_AT + STEP * (i + 0.5))));

let shown = 0, cur = -1;
const was = caps.map(() => false);
function update() { story.target = Math.min(1, scrollY / maxScroll()) * STORY_LEN; }

function tick() {
  requestAnimationFrame(tick);
  shown += (story.target - shown) * (reduce ? 1 : 0.06);
  let active = 0;
  caps.forEach((el, i) => {
    const a = +el.dataset.a, b = +el.dataset.b;
    const o = sm(a, a + 0.2, shown) * (1 - sm(b - 0.2, b, shown)) * (i === 0 ? intro.k : 1);
    el.style.opacity = o.toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - o) * (shown < a + 0.2 ? 18 : -18)).toFixed(1)}px, 0)`;
    el.style.filter = o < 0.999 ? `blur(${((1 - o) * 6).toFixed(1)}px)` : 'none';
    el.style.visibility = o > 0.001 ? 'visible' : 'hidden';
    const on = o > 0.35;
    if (on && !was[i]) arrive(el);
    was[i] = on;
    if (shown >= a) active = i;
  });
  if (active !== cur) {
    cur = active;
    roN.textContent = String(active).padStart(2, '0');
    roT.textContent = caps[active].dataset.title;
    links.forEach((l, i) => l.classList.toggle('on', i === active));
  }
  const at = svcAt(shown);
  if (at !== step) { showStep(at); if (caps[cur]?.matches('.services') && was[cur]) arrive(steps[at]); }
}
function showStep(at) {
  step = at;
  steps.forEach((el, i) => el.classList.toggle('on', i === at));
  partItems.forEach((b, i) => { b.classList.toggle('on', i === at - 1 || at === 5); b.setAttribute('aria-current', i === at - 1 ? 'step' : 'false'); });
}
showStep(0);

// small glitches now and then on whatever caption is up
(function idleGlitch() {
  setTimeout(() => { if (caps[cur] && was[cur]) glitch(caps[cur], 260); idleGlitch(); }, 3500 + Math.random() * 4000);
})();

links.forEach((btn) => btn.addEventListener('click', () => toS(+btn.dataset.s)));
addEventListener('scroll', update, { passive: true });
addEventListener('resize', () => { update(); sizeRain(); });
update();
shown = story.target;
tick();

