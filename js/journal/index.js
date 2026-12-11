// The Journal index: the stories as a list over the dust. The dust holds the Spacebread mark; hovering or
// focusing a story re-forms it into that story's cover shape.
import { POSTS, fmtDate, readMins } from './posts.js';
import { createStage } from './dust.js';
import { arrive, scramble } from './textfx.js';

const root = document.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const list = document.getElementById('posts');
list.innerHTML = POSTS.map((p, i) => `<li>
  <a href="/journal/${p.slug}/" data-cover="${esc(p.cover || p.chapters[0].shape)}">
    <span class="n">${String(i + 1).padStart(2, '0')}</span>
    <span class="t"><span class="sc">${esc(p.title)}</span></span>
    <span class="d">${esc(p.dek)}</span>
    <span class="m">${esc(p.tag)} · ${fmtDate(p.date)} · ${readMins(p)} min${p.sample ? ' · <em>Sample</em>' : ''}</span>
    <i aria-hidden="true">→</i>
  </a></li>`).join('');
document.getElementById('count').textContent = String(POSTS.length).padStart(2, '0');

const stage = createStage(document.getElementById('gl'));
let cur = 'cloud', t = 1, want = 'mark';
function to(key) { want = key; }
if (stage) {
  stage.view.sx = 0.22;
  stage.onFrame((dt) => {
    if (t >= 1 && want !== cur) { stage.setPair(cur, want); cur = want; t = 0; }
    if (t < 1) t = reduce ? 1 : Math.min(1, t + dt / 1.5);
    stage.u.uT.value = t * t * (3 - 2 * t);
    stage.glowU.uI.value = 0.32 + 0.3 * Math.sin(t * Math.PI);
  });
}

list.querySelectorAll('a').forEach((a) => {
  const on = () => { to(a.dataset.cover); scramble(a.querySelector('.sc'), reduce ? 1 : 520); };
  a.addEventListener('pointerenter', on);
  a.addEventListener('focus', on);
  a.addEventListener('pointerleave', () => to('mark'));
  a.addEventListener('blur', () => to('mark'));
});

// the heading decodes in once the mark has gathered
const head = document.querySelector('.jhead');
setTimeout(() => { head.classList.add('in'); arrive(head); list.classList.add('in'); }, reduce ? 0 : 900);
