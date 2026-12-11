// A Journal post as a scroll story. Chapter i sits at story position s = i; between chapters the dust bursts
// and re-forms into the next chapter's shape while the next caption decodes in.
import { POSTS, fmtDate, readMins } from './posts.js';
import { createStage } from './dust.js';
import { arrive, glitch } from './textfx.js';

const root = document.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const slug = document.body.dataset.slug || new URLSearchParams(location.search).get('p');
const idx = Math.max(0, POSTS.findIndex((p) => p.slug === slug));
const post = POSTS[idx], next = POSTS[(idx + 1) % POSTS.length];
const n = post.chapters.length, LAST = n - 1;
document.title = `${post.title.replace(/\.$/, '')} | Spacebread Journal`;
document.querySelector('meta[name="description"]')?.setAttribute('content', post.dek);

// ---- captions
const main = document.getElementById('caps');
main.innerHTML = post.chapters.map((c, i) => {
  const num = String(i).padStart(2, '0');
  if (i === 0) return `<section class="cap hero" data-a="-1" data-b="0.45">
    <p class="eyebrow"><b>${esc(post.tag)}</b> <span class="sc">${fmtDate(post.date)} · ${readMins(post)} min story</span>${post.sample ? '<em class="sample">Sample</em>' : ''}</p>
    <h1><span class="ln"><span class="sc">${esc(c.title)}</span></span></h1>
    <div class="lede">${c.body}</div>
    <p class="cue"><span></span>Scroll to read</p></section>`;
  const close = i === LAST ? `<nav class="after">
      <a class="next" href="/journal/${next.slug}/"><small>Next story</small><span class="sc">${esc(next.title)}</span><i aria-hidden="true">→</i></a>
      <a class="back" href="/journal/">← All stories</a></nav>` : '';
  return `<section class="cap${i === LAST ? ' closing end' : ''}" data-a="${i - 0.45}" data-b="${i === LAST ? 99 : i + 0.45}">
    <p class="eyebrow"><b>${num}</b> <span class="sc">${esc(c.eyebrow || '')}</span></p>
    <h2 class="sc">${esc(c.title)}</h2>${c.body}${close}</section>`;
}).join('');
document.getElementById('track').style.height = `${100 + LAST * 135}vh`;
document.getElementById('roT').textContent = post.title;
document.getElementById('roAll').textContent = '/ ' + String(LAST).padStart(2, '0');

const caps = [...main.querySelectorAll('.cap')];
const roN = document.getElementById('roN'), bar = document.getElementById('progress');
const track = document.getElementById('track');
const maxScroll = () => Math.max(1, track.offsetTop + track.offsetHeight - innerHeight);
const target = () => Math.min(1, scrollY / maxScroll()) * LAST;

// ---- stage
const stage = createStage(document.getElementById('gl'));
const shapes = post.chapters.map((c) => c.shape || 'cloud');
let s = target(), intro = reduce || !stage ? 1 : 0;
let shown = s;
const was = caps.map(() => false);

function update(dt) {
  if (intro < 1) intro = Math.min(1, intro + dt / 2.2);
  s += (target() - s) * (1 - Math.exp(-dt * (reduce ? 30 : 3.4)));
  shown += (target() - shown) * (reduce ? 1 : 1 - Math.exp(-dt * 3.6));
  if (stage) {
    if (intro < 1 && s < 0.3) {
      stage.setPair('cloud', shapes[0]);
      stage.u.uT.value = sm(0, 1, intro);
    } else {
      const seg = Math.min(Math.max(0, Math.floor(s)), Math.max(0, LAST - 1));
      stage.setPair(shapes[seg], shapes[Math.min(seg + 1, LAST)]);
      stage.u.uT.value = sm(seg + 0.25, seg + 0.75, s);
    }
    const mid = Math.abs(((s % 1) + 1) % 1 - 0.5);
    stage.view.orbit = Math.sin(s * 1.4) * 0.38;
    stage.view.dist = 25 + (0.5 - mid) * 3;
    stage.glowU.uI.value = 0.3 + 0.35 * sm(0.3, 0, mid) + (s > LAST - 0.4 ? 0.25 : 0);
  }

  // captions: same fades as the site; the first waits for the intro
  caps.forEach((el, i) => {
    const a = +el.dataset.a, b = +el.dataset.b;
    let o = sm(a, a + 0.18, shown) * (1 - sm(b - 0.18, b, shown));
    if (i === 0) o *= sm(0.55, 0.95, intro);
    el.style.opacity = o.toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - o) * (shown < a + 0.18 ? 18 : -18)).toFixed(1)}px, 0)`;
    el.style.filter = o < 0.999 ? `blur(${((1 - o) * 6).toFixed(1)}px)` : 'none';
    el.style.visibility = o > 0.001 ? 'visible' : 'hidden';
    el.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
    const on = o > 0.35;
    if (on && !was[i]) arrive(el);
    was[i] = on;
  });
  const active = Math.min(LAST, Math.max(0, Math.round(shown)));
  roN.textContent = String(active).padStart(2, '0');
  bar.style.transform = `scaleX(${(shown / Math.max(1, LAST)).toFixed(4)})`;
}

if (stage) stage.onFrame((dt) => update(dt));
else { let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); update(Math.min(0.05, (now - last) / 1000)); last = now; }; requestAnimationFrame(loop); }

(function idle() { setTimeout(() => { const i = Math.round(shown); if (caps[i] && was[i]) glitch(caps[i], 260); idle(); }, 3500 + Math.random() * 4000); })();

// keyboard: arrows / page keys step chapter by chapter
addEventListener('keydown', (e) => {
  if (e.target.closest('a, input, textarea')) return;
  const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
  if (!dir) return;
  e.preventDefault();
  const to = Math.min(LAST, Math.max(0, Math.round(shown) + dir));
  scrollTo({ top: (to / LAST) * maxScroll(), behavior: reduce ? 'auto' : 'smooth' });
});
