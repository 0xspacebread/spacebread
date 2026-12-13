// Scroll -> story position s (0..STORY_LEN). The page never moves: captions fade in and out over the flight.
// Each time a caption arrives: its type decodes through scrambled glyphs, a burst of glyph rain runs behind it,
// and the heading glitches (RGB split). The heading also glitches briefly now and then while it is on screen.
export const SHIFT = 3.5;                        // length of the digital asset chapter: everything after it starts this much later
const O0 = 2.3, O1 = 4.05, EXTRA = 0.9;          // Origin gets EXTRA more scroll than its share, so each era has time to be read
export const TURN = 3.6;                         // length of the three sections between Mobility and Structure (station G)
export const STORY_LEN = 9 + SHIFT + EXTRA + TURN;
// the stations after the sideways chapter keep their own count, o. these convert to and from s
export const toO = (s) => { const x = s - SHIFT; return x < O0 ? x : x < O1 + EXTRA ? O0 + (x - O0) * (O1 - O0) / (O1 - O0 + EXTRA) : x - EXTRA; };
export const fromO = (o) => SHIFT + (o < O0 ? o : o < O1 ? O0 + (o - O0) * (O1 - O0 + EXTRA) / (O1 - O0) : o + EXTRA);
export const ERA_AT = [2.6, 2.9, 3.2, 3.5, 3.8]; // o where each Origin symbol is fully formed: the grain scales, then the four eras

// ---- the digital asset chapter runs sideways. h = which panel is centred (0..PANELS-1), resting a while on each.
export const PANELS = 5, H_AT = 1.55, H_STEP = 0.85;
export function hOf(s) {
  const x = Math.min(PANELS - 1, Math.max(0, (s - H_AT) / H_STEP)), i = Math.floor(x), f = x - i;
  return i + 0.15 * f + 0.85 * f * f * f * (f * (f * 6 - 15) + 10);
}
export const story = { target: 0 };
export const intro = { k: 1 };   // the opening sets this to 0 and back to 1 as the logo lands; gates the hero caption

const root = document.documentElement;
root.classList.add('js');
const caps = [...document.querySelectorAll('.cap')];
const row = document.querySelector('.row'), pans = [...row.querySelectorAll('.pan')], stops = [...row.querySelectorAll('.steps button')];
const links = [...document.querySelectorAll('.rail button')];
const eraItems = [...document.querySelectorAll('.eras li')], eraText = [...document.querySelectorAll('.era')];
let era = 0;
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
  [...cap.querySelectorAll('.sc')].filter((el) => !el.closest('.era:not(.on)')).forEach((el, i) => scramble(el, reduce ? 1 : 700 + i * 90));
  burst();
  glitch(cap, 650);
}
function glitch(cap, ms) {
  if (reduce) return;
  cap.classList.add('glitching');
  setTimeout(() => cap.classList.remove('glitching'), ms);
}

// ---- the sideways chapter: its panels slide in from the right as the page scrolls
let pan = -1;
const panWas = pans.map(() => false);
function sideways(on, s) {
  const h = hOf(s);
  pans.forEach((el, i) => {
    const d = i - h, near = Math.abs(d) < 1;
    el.style.transform = `translate3d(${(d * innerWidth).toFixed(1)}px, 0, 0)`;
    el.style.opacity = (1 - sm(0.35, 0.9, Math.abs(d))).toFixed(3);
    el.style.visibility = near ? 'inherit' : 'hidden';
    const here = on && Math.abs(d) < 0.4;
    if (here && !panWas[i]) arrive(el);
    panWas[i] = here;
  });
  row.style.setProperty('--h', (h / (PANELS - 1)).toFixed(4));
  const at = Math.round(h);
  if (at !== pan) {
    pan = at;
    stops.forEach((b, i) => { b.classList.toggle('on', i === at); b.classList.toggle('past', i < at); });
    if (caps[cur] === row) roT.textContent = pans[at].dataset.title;
  }
}
const inRow = () => story.target > 1.15 && story.target < H_AT + H_STEP * (PANELS - 1) + 0.15;
const toS = (s) => scrollTo({ top: (s / STORY_LEN) * maxScroll(), behavior: reduce ? 'auto' : 'smooth' });
stops.forEach((b, i) => b.addEventListener('click', () => toS(H_AT + H_STEP * i)));
// sideways gestures work here too: trackpad, swipe and arrow keys
addEventListener('wheel', (e) => {
  if (!inRow() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault();
  scrollTo({ top: scrollY + e.deltaX, behavior: 'instant' });
}, { passive: false });
let touch = null;
addEventListener('touchstart', (e) => { const t = e.touches[0]; touch = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, side: null, top: scrollY, at: Math.round(hOf(story.target)), dx: 0 } : null; }, { passive: true });
addEventListener('touchmove', (e) => {
  if (!touch || !inRow()) return;
  const t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
  if (touch.side === null && Math.hypot(dx, dy) > 8) touch.side = Math.abs(dx) > Math.abs(dy);
  if (!touch.side) return;
  touch.dx = dx;
  scrollTo({ top: touch.top - dx * (H_STEP / STORY_LEN) * maxScroll() / innerWidth, behavior: 'instant' });
}, { passive: true });
// letting go settles on a panel: the next one after a real swipe, else back where it was
addEventListener('touchend', () => {
  if (touch?.side) toS(H_AT + H_STEP * Math.min(PANELS - 1, Math.max(0, touch.at - (Math.abs(touch.dx) > 45 ? Math.sign(touch.dx) : 0))));
  touch = null;
}, { passive: true });
addEventListener('keydown', (e) => {
  if (!inRow() || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  const i = Math.round(hOf(story.target)) + (e.key === 'ArrowRight' ? 1 : -1);
  if (i >= 0 && i < PANELS) { e.preventDefault(); toS(H_AT + H_STEP * i); }
});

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
    if (el === row) sideways(on, shown);
    else if (on && !was[i]) arrive(el);
    was[i] = on;
    if (shown >= a) active = i;
  });
  if (active !== cur) {
    cur = active;
    roN.textContent = String(active).padStart(2, '0');
    roT.textContent = caps[active].dataset.title;
    pan = -1;
    links.forEach((l, i) => l.classList.toggle('on', i === active));
  }
  let e = 0;
  ERA_AT.forEach((c, i) => { if (i && toO(shown) >= c - 0.13) e = i; });   // halfway through the dust's change of shape
  if (e !== era) { showEra(e); if (caps[cur]?.matches('.origin') && was[cur]) arrive(eraText[e]); }
}
function showEra(e) {
  era = e;
  eraText.forEach((el, i) => el.classList.toggle('on', i === e));
  eraItems.forEach((li, i) => li.classList.toggle('on', i === e - 1));   // 0 is the opening line, before the first era
}
showEra(0);

// small glitches now and then on whatever caption is up
(function idleGlitch() {
  setTimeout(() => { if (caps[cur] && was[cur]) glitch(caps[cur] === row ? pans[Math.max(0, pan)] : caps[cur], 260); idleGlitch(); }, 3500 + Math.random() * 4000);
})();

links.forEach((btn) => btn.addEventListener('click', () => {
  scrollTo({ top: (+btn.dataset.s / STORY_LEN) * maxScroll(), behavior: reduce ? 'auto' : 'smooth' });
}));
addEventListener('scroll', update, { passive: true });
addEventListener('resize', () => { update(); sizeRain(); });
update();
shown = story.target;
tick();

