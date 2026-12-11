// Builds the Journal's pages from js/journal/posts.js:
//   journal/index.html            the list
//   journal/<slug>/index.html     one page per story, with its own title, description and share card
//   assets/og/<slug>.png          share cards (with --og: screenshots og.html in headless Chrome; needs the site
//                                  served locally, default http://localhost:5201)
//   sitemap.xml
// Run after adding or editing a post:   node tools/build-journal.mjs --og
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POSTS, fmtDate, readMins } from '../js/journal/posts.js';

const SITE = 'https://spacebread.com';          // the live domain: share cards need absolute URLs
const LOCAL = process.env.LOCAL || 'http://localhost:5201';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OG = process.argv.includes('--og');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tpl = (name) => readFileSync(join(ROOT, 'tools', name), 'utf8');

function meta({ title, desc, url, image, type = 'article', date }) {
  return [
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="Spacebread">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${image}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    date ? `<meta property="article:published_time" content="${date}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:site" content="@0xspacebread">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${image}">`,
    // so the plain-text article is hidden before the scroll story's script runs
    `<script>document.documentElement.classList.add('js')</script>`,
  ].filter(Boolean).join('\n');
}
const fill = (t, v) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? '');

// ---- story pages
const dir = join(ROOT, 'journal');
if (existsSync(dir)) for (const d of readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) rmSync(join(dir, d.name), { recursive: true });
mkdirSync(dir, { recursive: true });
const story = tpl('story.template.html');
for (const p of POSTS) {
  const url = `${SITE}/journal/${p.slug}/`;
  const seo = `<article class="seo">
  <p class="eyebrow"><b>${esc(p.tag)}</b> ${fmtDate(p.date)} · ${readMins(p)} min story</p>
  <h1>${esc(p.title)}</h1>
  ${p.chapters.map((c, i) => (i ? `<h2>${esc(c.title)}</h2>\n  ` : '') + c.body).join('\n  ')}
  <p><a href="/journal/">All stories</a></p>
</article>`;
  mkdirSync(join(dir, p.slug), { recursive: true });
  writeFileSync(join(dir, p.slug, 'index.html'), fill(story, {
    TITLE: esc(`${p.title.replace(/\.$/, '')} | Spacebread Journal`), DESC: esc(p.dek), SLUG: p.slug, SEO: seo,
    META: meta({ title: p.title, desc: p.dek, url, image: `${SITE}/assets/og/${p.slug}.png`, date: p.date }),
  }));
}

// ---- the list
const list = `<article class="seo">
  <h1>Spacebread Journal</h1>
  ${POSTS.map((p) => `<h2><a href="/journal/${p.slug}/">${esc(p.title)}</a></h2>\n  <p>${esc(p.dek)} (${fmtDate(p.date)})</p>`).join('\n  ')}
</article>`;
writeFileSync(join(dir, 'index.html'), fill(tpl('journal.template.html'), {
  TITLE: 'Journal | Spacebread', DESC: 'Stories from Spacebread, told in scroll.', SLUG: '', SEO: list,
  META: meta({ title: 'Spacebread Journal', desc: 'Field notes from the digital asset economy, told in scroll.', url: `${SITE}/journal/`, image: `${SITE}/assets/og/journal.png`, type: 'website' }),
}));

// ---- sitemap
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc></url>
  <url><loc>${SITE}/journal/</loc></url>
${POSTS.map((p) => `  <url><loc>${SITE}/journal/${p.slug}/</loc><lastmod>${p.date}</lastmod></url>`).join('\n')}
</urlset>
`);

// ---- share cards
if (OG) {
  mkdirSync(join(ROOT, 'assets', 'og'), { recursive: true });
  for (const key of ['home', 'journal', ...POSTS.map((p) => p.slug)]) {
    const out = join(ROOT, 'assets', 'og', `${key}.png`);
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1200,630', '--virtual-time-budget=9000', `--screenshot=${out}`, `${LOCAL}/og.html?p=${encodeURIComponent(key)}`], { stdio: 'ignore' });
    console.log('card', key);
  }
}
console.log(`built ${POSTS.length} stories`);
