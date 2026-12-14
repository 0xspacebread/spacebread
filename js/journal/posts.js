// Journal posts. Each post is a scroll story: one chapter per screen, and the dust behind the text takes a new
// shape for every chapter. To add a post, copy one below and change it. Newest first.
//
//   slug      the address: story.html?p=<slug>
//   cover     the shape on the Journal index when the post is hovered
//   chapters  [{ shape, eyebrow, title, body }]  body is HTML (paragraphs, <strong>, links)
//   shape     see js/journal/shapes.js: mark, wheat, tablet, pyramids, coin, blocks, spike, decay, rise,
//             rings, columns, grid, network, cloud, or "text:WORDS" (use | for a line break, e.g. "text:SUPPLY|SCHEDULE")
//   sample    true marks placeholder posts written from the site's own copy; delete or replace them

export const POSTS = [
  {
    slug: 'structure-before-scale',
    title: 'Structure before scale.',
    dek: 'Why durable token ecosystems are designed before they are launched.',
    date: '2026-12-11',
    tag: 'Principles',
    sample: true,
    cover: 'columns',
    chapters: [
      { shape: 'columns', eyebrow: 'Principles', title: 'Structure before scale.', body: '<p>Why durable token ecosystems are designed before they are launched.</p>' },
      { shape: 'spike', eyebrow: 'The pattern', title: 'Most launches start with attention.',
        body: '<p>A token goes live, the market notices, and the chart climbs. Attention arrives faster than anything built to hold it.</p>' },
      { shape: 'decay', eyebrow: 'The cost', title: 'Attention without structure decays.',
        body: '<p>Without a supply schedule, real liquidity and a reason to hold, the same attention that lifted the chart unwinds it.</p>' },
      { shape: 'blocks', eyebrow: 'The alternative', title: 'Design the system first.',
        body: '<p>Issuance, supply and governance are decided before launch and published, so every participant can read the rules.</p>' },
      { shape: 'rings', eyebrow: 'Liquidity before marketing', title: 'Depth, then reach.',
        body: '<p>A market that can absorb demand is worth more than a campaign that creates it. Liquidity is designed, not hoped for.</p>' },
      { shape: 'rise', eyebrow: 'Discipline before acceleration', title: 'Durable, then fast.',
        body: '<p>Growth built on structure compounds. Growth built on momentum has to be bought again every quarter.</p>' },
      { shape: 'mark', eyebrow: 'Spacebread', title: 'Across Time. Across Space.',
        body: '<p>We apply traditional capital market discipline to blockchain-native ecosystems.</p>' },
    ],
  },
  {
    slug: 'the-first-money-was-bread',
    title: 'The first money was bread.',
    dek: 'Five thousand years of value, from grain ledgers to blockchains.',
    date: '2026-12-04',
    tag: 'History',
    cover: 'wheat',
    chapters: [
      { shape: 'wheat', eyebrow: 'History', title: 'The first money was bread.', body: '<p>Five thousand years of value, from grain ledgers to blockchains.</p>' },
      { shape: 'tablet', eyebrow: 'c. 3000 BCE · Mesopotamia', title: 'Wages are paid in barley.',
        body: '<p>Long before coins, value was measured in grain, and the accounts were pressed into clay tablets. Later, silver was weighed in shekels, and each shekel weighed the same as 180 grains of barley.</p>' },
      { shape: 'pyramids', eyebrow: 'c. 300 BCE · Ptolemaic Egypt', title: 'Granaries come to work like banks.',
        body: '<p>Grain held on account could be paid to someone else by written order, so value moved on the books while the grain stayed in store.</p>' },
      { shape: 'coin', eyebrow: '1st c. BCE · Rome', title: 'Grain feeds an empire.',
        body: '<p>Ships carried grain from Sicily, North Africa and Egypt to feed the capital. The supply was called the annona, and keeping it moving helped hold an empire together.</p>' },
      { shape: 'blocks', eyebrow: '2009', title: 'A ledger anyone can verify.',
        body: '<p>Blockchains remove the need to trust a record keeper. The rules of the money are public, and the ledger is shared.</p>' },
      { shape: 'text:ACROSS|TIME', eyebrow: 'Across time', title: 'The form changes. The need does not.',
        body: '<p>Every era asked money to store value, move it and be trusted. Ours is no different.</p>' },
      { shape: 'mark', eyebrow: 'Spacebread', title: 'Sustenance, across time and space.',
        body: '<p>Spacebread builds structurally sound token ecosystems for the digital asset economy.</p>' },
    ],
  },
];

export const fmtDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const readMins = (p) => Math.max(2, Math.round(p.chapters.reduce((n, c) => n + (c.title + ' ' + c.body.replace(/<[^>]+>/g, '')).split(/\s+/).length, 0) / 120));
