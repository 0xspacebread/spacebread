// Scroll position -> story position `s` (chapter index + progress through it), the chapter readout and rail.
// Runs on its own, so the page still has a working rail and readout if WebGL fails.
export const sections = [...document.querySelectorAll('[data-ch]')];
export const story = { target: 0 };

const TITLES = sections.map((el) => el.dataset.title);
const roN = document.getElementById('roN'), roT = document.getElementById('roT');
const links = [...document.querySelectorAll('.rail a')];
let tops = [], cur = -1;

function measure() {
  tops = sections.map((el) => { const b = el.getBoundingClientRect(); return [b.top + scrollY, b.height]; });
  update();
}

function update() {
  const vh = innerHeight, y = scrollY;
  let s = 0;
  tops.forEach(([top, h], i) => {
    // the first chapter counts from the top of the page; the rest from when they reach mid-screen
    const start = i === 0 ? 0 : top - vh * 0.5;
    const len = i === 0 ? Math.max(1, h - vh * 0.5) : h;
    if (y >= start) s = i + Math.min(1, (y - start) / len);
  });
  story.target = s;
  const ch = Math.min(sections.length - 1, Math.floor(s + 1e-4));
  if (ch !== cur) {
    cur = ch;
    roN.textContent = String(ch).padStart(2, '0');
    roT.textContent = TITLES[ch];
    links.forEach((a, i) => a.classList.toggle('on', i === ch));
  }
}

addEventListener('scroll', update, { passive: true });
addEventListener('resize', measure);
addEventListener('load', measure);
document.fonts?.ready.then(measure);
measure();

// text entrances
document.documentElement.classList.add('js');
const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.25 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
