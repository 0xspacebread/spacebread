// Journal posts. Each post is a scroll story: one chapter per screen, and the dust behind the text takes a new
// shape for every chapter. To add a post, copy one below and change it. Newest first.
//
//   slug      the address: story.html?p=<slug>
//   cover     the shape on the Journal index when the post is hovered
//   chapters  [{ shape, eyebrow, title, body }]  body is HTML (paragraphs, <strong>, links)
//   shape     see js/journal/shapes.js: mark, wheat, tablet, pyramids, coin, blocks, spike, decay, rise,
//             rings, columns, grid, network, cloud, bitcoin, paper, bank, ledger, tokens, dollar, gold, earth, debased,
//             institutions, ecosystem, or "text:WORDS" (use | for a line break, e.g. "text:SUPPLY|SCHEDULE")
//   sample    true marks placeholder posts written from the site's own copy; delete or replace them

export const POSTS = [
  {
    slug: 'a-story-of-money',
    title: 'A story of money.',
    dek: 'What bitcoin started, what gold got right, and what new value still needs.',
    date: '2026-12-15',
    tag: 'Money',
    cover: 'bitcoin',
    chapters: [
      { shape: 'bitcoin', eyebrow: 'Money', title: 'A story of money.',
        body: '<p>What bitcoin started, what gold got right, and what new value still needs.</p>' },
      { shape: 'ledger', eyebrow: 'Digital assets', title: 'A new form of value.',
        body: '<p>Crypto is value that lives on a network. Anyone can hold it, send it and verify it, without asking for permission. It began with one asset: Bitcoin.</p>' },
      { shape: 'paper', eyebrow: 'The invention', title: 'It started with nine pages.',
        body: '<p>Someone using the name Satoshi Nakamoto published a short paper describing electronic cash that people could send straight to each other.</p><dl class="facts"><div><dt>31 October 2008</dt><dd>The Bitcoin white paper is published.</dd></div><div><dt>3 January 2009</dt><dd>The first block is created.</dd></div></dl>' },
      { shape: 'bank', eyebrow: 'Why it was created', title: 'Trust had broken.',
        body: '<p>In 2008 major banks failed and governments stepped in to rescue others. Bitcoin’s first block carries a newspaper headline from that moment.</p><dl class="facts"><div><dt>Written in the first block</dt><dd>“Chancellor on brink of second bailout for banks”<br>The Times, 3 January 2009</dd></div></dl>' },
      { shape: 'blocks', eyebrow: 'The problem', title: 'Value without a middleman.',
        body: '<p>Anything digital can be copied, so digital money needed a company in the middle to make sure nobody spent it twice. Bitcoin gives that job to a network that keeps one shared ledger.</p><dl class="facts"><div><dt>21 million</dt><dd>The most bitcoin there will ever be, set in its code.</dd></div></dl>' },
      { shape: 'tokens', eyebrow: 'Sustenance', title: 'Little pieces of sustenance.',
        body: '<p>Crypto is a story of money, but it isn’t treated as money in the traditional sense. We see each token as a small piece of value from its own ecosystem, one that can grow as more of it spreads throughout the world.</p><p>It wouldn’t be the first time. <a href="/journal/the-first-money-was-bread/">The first money was bread.</a></p>' },
      { shape: 'dollar', eyebrow: '1792', title: 'The US dollar.',
        body: '<p>The Coinage Act of 1792 made the dollar the money of a new country, and defined it as a set weight of silver or gold. Money still stood for something you could hold.</p>' },
      { shape: 'gold', eyebrow: 'Across Time', title: 'Durability.',
        body: '<p>Gold doesn’t rust, rot or fade, so it could carry value across centuries. That made it something to build money on. For generations the dollar was pegged to gold, and each one stood for a fixed amount of it.</p><dl class="facts"><div><dt>1900</dt><dd>The Gold Standard Act sets the dollar’s value in gold alone.</dd></div><div><dt>1971</dt><dd>The United States stops exchanging dollars for gold, even for other governments.</dd></div></dl>' },
      { shape: 'earth', eyebrow: 'Across Space', title: 'Mobility.',
        body: '<p>Gold lasts, but it doesn’t travel well. It is heavy, slow to ship and costly to guard. Crypto builds on what gold got right: it is designed to be durable, and it can also move.</p><dl class="facts"><div><dt>Durable like gold</dt><dd>Bitcoin’s supply is limited by code, and copies of its ledger are kept around the world.</dd></div><div><dt>Mobile unlike gold</dt><dd>It can be sent across borders in minutes, without moving anything physical.</dd></div></dl>' },
      { shape: 'debased', eyebrow: 'Inflation', title: 'Debasement.',
        body: '<p>When new money is created faster than the value behind it, every unit buys a little less. Rulers once did it by mixing cheap metal into coins. Today the supply can simply grow, and people feel it as inflation.</p><dl class="facts"><div><dt>Rome</dt><dd>Within 300 years, its silver coin went from almost pure to about 5 percent silver.</dd></div><div><dt>Since 1971</dt><dd>A dollar today buys about what 12 cents bought then.</dd></div></dl>' },
      { shape: 'institutions', eyebrow: 'Institutions', title: 'Stability takes many hands.',
        body: '<p>With no metal behind it, modern money rests on trust. Keeping the dollar and other currencies “stable” takes a long chain of institutions and intermediaries.</p><dl class="facts roles"><div><dt>Central banks</dt><dd>Set rates and steer the supply</dd></div><div><dt>Treasuries</dt><dd>Borrow and spend for the state</dd></div><div><dt>Banks</dt><dd>Create new money when they lend</dd></div><div><dt>Clearing houses</dt><dd>Settle what banks owe each other</dd></div><div><dt>Regulators</dt><dd>Write the rules and enforce them</dd></div></dl>' },
      { shape: 'ecosystem', eyebrow: 'Ecosystems', title: 'New value needs institutions.',
        body: '<p>Bitcoin removed the middleman from moving value. It didn’t remove the need for healthy markets. For token ecosystems to thrive, someone has to build what surrounds them.</p><dl class="facts roles"><div><dt>Market structure</dt><dd>Fair rules and clear prices</dd></div><div><dt>Liquidity</dt><dd>Enough buyers and sellers</dd></div><div><dt>Custody</dt><dd>Safe places to hold assets</dd></div><div><dt>Stewardship</dt><dd>Supply managed for the long run</dd></div></dl>' },
      { shape: 'mark', eyebrow: 'Spacebread', title: 'Across Time. Across Space.',
        body: '<p>That is the work Spacebread is here to do: build the structure that keeps value durable while letting it move. <a href="/">See what we do.</a></p>' },
    ],
  },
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
