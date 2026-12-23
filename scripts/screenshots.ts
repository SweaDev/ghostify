/**
 * Takes the README pictures (`docs/images/*.png`): builds Chrome MV3, loads it into Chromium,
 * serves a synthetic demo feed at the built-in site's address, seeds demo items, and captures
 * the feed, the popup, Queued, an item (dark) and Settings → Appearance at 2× scale.
 *
 * Usage: `bun run screenshots` (`--no-build` reuses `.output/chrome-mv3`). Needs Playwright with
 * Chromium (`bunx playwright install chromium`), or `CHROMIUM_PATH` pointing at a Chromium binary.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { type BrowserContext, chromium, type Page } from 'playwright';

const at = (path: string) => new URL(`../${path}`, import.meta.url).pathname;
const EXT = at('.output/chrome-mv3');
const OUT = at('docs/images');
const FEED_URL = 'https://dev.to/';
const DAY = 86_400_000;

if (!process.argv.includes('--no-build')) {
  const build = spawnSync('bun', ['run', 'build'], { cwd: at(''), stdio: 'inherit' });
  if (build.status !== 0) process.exit(build.status ?? 1);
}
mkdirSync(OUT, { recursive: true });

// --- Demo content -------------------------------------------------------------------------------

const PALETTE = [
  ['#6366f1', '#a855f7'],
  ['#0ea5e9', '#22d3ee'],
  ['#f97316', '#facc15'],
  ['#10b981', '#84cc16'],
  ['#ec4899', '#f43f5e'],
  ['#64748b', '#94a3b8'],
] as const;

/** An abstract cover: a gradient with soft shapes, as an SVG data URL. */
function cover(n: number, w = 640, h = 320): string {
  const [a, b] = PALETTE[n % PALETTE.length] ?? PALETTE[0];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.78}" cy="${h * 0.3}" r="${h * 0.42}" fill="#fff" fill-opacity=".14"/><circle cx="${w * 0.2}" cy="${h * 0.95}" r="${h * 0.5}" fill="#000" fill-opacity=".08"/><rect x="${w * 0.08}" y="${h * 0.38}" width="${w * 0.42}" height="${h * 0.07}" rx="${h * 0.035}" fill="#fff" fill-opacity=".55"/><rect x="${w * 0.08}" y="${h * 0.52}" width="${w * 0.3}" height="${h * 0.05}" rx="${h * 0.025}" fill="#fff" fill-opacity=".35"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Initials on a colored disc, as an SVG data URL. */
function avatar(name: string, n: number): string {
  const [a] = PALETTE[n % PALETTE.length] ?? PALETTE[0];
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="32" fill="${a}"/><text x="32" y="41" font-family="system-ui,sans-serif" font-size="24" font-weight="600" fill="#fff" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

interface Post {
  slug: string;
  title: string;
  author: string;
  date: string;
  tags: string[];
  minutes: number;
  reactions: number;
  comments: number;
}

const POSTS: Post[] = [
  {
    slug: 'designing-calm-interfaces',
    title: 'Designing calm interfaces: what we learned from removing notifications',
    author: 'Maya Lindqvist',
    date: 'Dec 8',
    tags: ['ux', 'design', 'productivity'],
    minutes: 7,
    reactions: 412,
    comments: 38,
  },
  {
    slug: 'sqlite-is-enough',
    title: 'SQLite is probably enough for your side project',
    author: 'Tomás Ferreira',
    date: 'Dec 8',
    tags: ['database', 'webdev'],
    minutes: 5,
    reactions: 268,
    comments: 51,
  },
  {
    slug: 'typescript-narrowing-tricks',
    title: 'Five TypeScript narrowing tricks I use every day',
    author: 'Aiko Tanaka',
    date: 'Dec 7',
    tags: ['typescript', 'javascript'],
    minutes: 6,
    reactions: 189,
    comments: 17,
  },
  {
    slug: 'local-first-sync',
    title: 'Local-first sync without a server: a gentle introduction to CRDTs',
    author: 'Noah Bergström',
    date: 'Dec 7',
    tags: ['localfirst', 'architecture'],
    minutes: 11,
    reactions: 355,
    comments: 29,
  },
  {
    slug: 'css-container-queries',
    title: 'Container queries finally made my components portable',
    author: 'Priya Raman',
    date: 'Dec 6',
    tags: ['css', 'frontend'],
    minutes: 4,
    reactions: 141,
    comments: 12,
  },
];

const FEED_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Community</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; background: #f4f4f5; color: #18181b; }
  #topbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 16px; height: 56px; padding: 0 32px; background: #fff; border-bottom: 1px solid #e4e4e7; }
  #topbar .logo { font-weight: 800; letter-spacing: -.02em; font-size: 18px; background: #18181b; color: #fff; padding: 4px 10px; border-radius: 6px; }
  #topbar .search { flex: 1; max-width: 420px; height: 36px; border: 1px solid #d4d4d8; border-radius: 8px; padding: 0 12px; color: #a1a1aa; display: flex; align-items: center; }
  #topbar .spacer { flex: 1; }
  #topbar a { color: #3f3f46; text-decoration: none; font-weight: 500; }
  #topbar a.cta { border: 1px solid #4f46e5; color: #4f46e5; padding: 6px 14px; border-radius: 8px; }
  .layout { display: grid; grid-template-columns: 220px minmax(0, 660px) 280px; gap: 20px; max-width: 1220px; margin: 20px auto; padding: 0 20px; }
  .side a { display: block; padding: 8px 12px; border-radius: 8px; color: #3f3f46; text-decoration: none; }
  .side a:first-child { background: #e0e7ff; color: #3730a3; font-weight: 600; }
  nav.tabs { display: flex; gap: 6px; margin-bottom: 10px; }
  nav.tabs a { padding: 6px 12px; border-radius: 8px; color: #52525b; text-decoration: none; }
  nav.tabs a.on { font-weight: 700; color: #18181b; }
  .crayons-story { display: block; background: #fff; border-radius: 10px; box-shadow: 0 0 0 1px #e4e4e7; margin-bottom: 10px; overflow: hidden; }
  .crayons-story__cover { display: block; height: 240px; background-size: cover; background-position: center; }
  .crayons-story__body { padding: 18px 22px 14px; }
  .crayons-story__meta { display: flex; align-items: center; gap: 10px; }
  .crayons-story__meta img { width: 34px; height: 34px; border-radius: 50%; }
  .crayons-story__secondary { display: block; font-weight: 600; font-size: 14px; color: #27272a; text-decoration: none; }
  .crayons-story__tertiary { font-size: 12px; color: #71717a; }
  .crayons-story__indention { padding-left: 44px; }
  .crayons-story__title { margin: 8px 0 6px; font-size: 22px; line-height: 1.25; letter-spacing: -.01em; }
  .crayons-story__title a { color: inherit; text-decoration: none; }
  .crayons-story__tags a { font-size: 13px; color: #52525b; text-decoration: none; margin-right: 8px; }
  .crayons-story__bottom { display: flex; gap: 18px; margin-top: 10px; font-size: 13px; color: #52525b; }
  .crayons-story__bottom .read { margin-left: auto; color: #71717a; }
  aside.widgets section { background: #fff; border-radius: 10px; box-shadow: 0 0 0 1px #e4e4e7; padding: 14px 16px; margin-bottom: 14px; }
  aside.widgets h3 { margin: 0 0 8px; font-size: 16px; }
  aside.widgets p { margin: 6px 0; font-size: 14px; color: #3f3f46; }
</style></head>
<body data-user-status="logged-out">
<header id="topbar"><span class="logo">COMMUNITY</span><span class="search">Search…</span><span class="spacer"></span><a href="/enter">Log in</a><a class="cta" href="/enter?state=new-user">Create account</a></header>
<div class="layout">
  <div class="side"><a href="/">Home</a><a href="/tags">Tags</a><a href="/podcasts">Podcasts</a><a href="/videos">Videos</a><a href="/about">About</a></div>
  <main id="main-content">
    <nav class="tabs"><a class="on" href="/">Relevant</a><a href="/latest">Latest</a><a href="/top/week">Top</a></nav>
    <div id="substories">
${POSTS.map((p, i) => {
  const url = `https://dev.to/${p.author.split(' ')[0]?.toLowerCase()}/${p.slug}`;
  return `      <div class="crayons-story">
        ${i === 0 ? `<a href="${url}" class="crayons-story__cover" style="background-image:url('${cover(0, 1320, 480)}')" aria-label="${p.title}"></a>` : ''}
        <div class="crayons-story__body">
          <div class="crayons-story__meta"><img src="${avatar(p.author, i)}" alt=""><div><a href="/${p.author.split(' ')[0]?.toLowerCase()}" class="crayons-story__secondary">${p.author}</a><a href="${url}" class="crayons-story__tertiary"><time datetime="2026-12-0${8 - Math.floor(i / 2)}T09:00:00Z">${p.date}</time></a></div></div>
          <div class="crayons-story__indention">
            <h2 class="crayons-story__title"><a href="${url}">${p.title}</a></h2>
            <div class="crayons-story__tags">${p.tags.map((t) => `<a href="/t/${t}">#${t}</a>`).join('')}</div>
            <div class="crayons-story__bottom"><span>♥ ${p.reactions} reactions</span><span>💬 ${p.comments} comments</span><span class="read">${p.minutes} min read</span></div>
          </div>
        </div>
      </div>`;
}).join('\n')}
    </div>
  </main>
  <aside class="widgets">
    <section><h3>This week</h3><p>Show us what you built with web components.</p><p>Write about a bug that taught you something.</p></section>
    <section><h3>Discussions</h3><p>What does your terminal setup look like?</p><p>Which newsletter do you actually read?</p><p>Tabs or spaces, 2026 edition</p></section>
  </aside>
</div>
</body></html>`;

/** Items for the Ghostify page and the popup: Queued over three days, plus other lists. */
function demoItems(now: number) {
  const base = (n: number, title: string, author: string, extra: Record<string, unknown>) => {
    const id = `i_demo${n}`;
    return {
      key: `dev.to:${id}`,
      id,
      host: 'dev.to',
      siteId: 'devto',
      view: 'loggedOut',
      feedId: 'devto-stories',
      url: `https://dev.to/demo/post-${n}`,
      title,
      excerpt: '',
      author,
      image: cover(n),
      index: 1,
      createdAt: now - n * 3_600_000,
      updatedAt: now - n * 3_600_000,
      ...extra,
    };
  };
  const q = (n: number, ago: number, title: string, author: string, excerpt: string, more = {}) =>
    base(n, title, author, {
      state: 'queued',
      queuedAt: now - ago,
      createdAt: now - ago,
      updatedAt: now - ago,
      excerpt,
      ...more,
    });
  return [
    q(
      1,
      20 * 60_000,
      'Designing calm interfaces: what we learned from removing notifications',
      'Maya Lindqvist',
      'We turned off every notification for a month and measured what happened to focus, retention and support tickets.',
      {
        summary:
          'A team removed all in-app notifications for a month. Focus time rose, retention held, and the few alerts that mattered came back as a daily digest.',
        tags: ['design', 'ux'],
      },
    ),
    q(
      2,
      2 * 3_600_000,
      'SQLite is probably enough for your side project',
      'Tomás Ferreira',
      'Before you reach for a managed cluster, look at what one file on disk can do in 2026.',
      { tags: ['database'] },
    ),
    q(
      3,
      4 * 3_600_000,
      'Local-first sync without a server: a gentle introduction to CRDTs',
      'Noah Bergström',
      'Conflict-free replicated data types, explained with a shared shopping list.',
      { kind: 'video', tags: ['architecture'] },
    ),
    q(
      4,
      DAY + 3 * 3_600_000,
      'Five TypeScript narrowing tricks I use every day',
      'Aiko Tanaka',
      'Discriminated unions, `in` checks, assertion functions and two lesser-known patterns.',
      { tags: ['typescript'] },
    ),
    q(
      5,
      DAY + 6 * 3_600_000,
      'Container queries finally made my components portable',
      'Priya Raman',
      'A card component that fits a sidebar, a grid and a modal without a single media query.',
    ),
    q(
      6,
      2 * DAY + 2 * 3_600_000,
      'A field guide to reading flame graphs',
      'Samir Haddad',
      'Wide bars, tall stacks and the plateaus that tell you where the time goes.',
      { kind: 'image', tags: ['performance'] },
    ),
    q(
      7,
      2 * DAY + 5 * 3_600_000,
      'Why our team writes design docs after the prototype',
      'Elena Kovač',
      'Prototype first, then write down what you learned while it is still fresh.',
    ),
    base(8, 'The quiet joy of boring technology', 'Jonas Weber', {
      state: 'later',
      order: 1,
      excerpt: 'Choose the tools that let you think about the problem.',
    }),
    base(9, 'Building an accessible date picker from scratch', 'Lucía Romero', {
      state: 'later',
      order: 2,
      excerpt: 'Keyboard first, screen readers second, pixels last.',
    }),
    base(10, 'Ten years of on-call, condensed', 'Grace Okafor', {
      state: 'bookmark',
      excerpt: 'Runbooks, alert budgets and the art of the blameless review.',
    }),
  ];
}

// --- Browser ------------------------------------------------------------------------------------

const context: BrowserContext = await chromium.launchPersistentContext('', {
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || undefined,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: ['--enable-unsafe-extension-debugging'],
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
});
await context.route('https://dev.to/**', (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === '/' || url.pathname === '/latest')
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: FEED_HTML });
  return route.fulfill({ status: 204 });
});
const cdp = await context.browser()?.newBrowserCDPSession();
const loaded = (await cdp?.send('Extensions.loadUnpacked' as never, { path: EXT } as never)) as
  | { id: string }
  | undefined;
const extId = loaded?.id;
if (!extId) throw new Error('could not load the extension');
const extUrl = (path: string) => `chrome-extension://${extId}/${path}`;

async function shot(
  page: Page,
  name: string,
  clip?: { x: number; y: number; width: number; height: number },
) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip, animations: 'disabled' });
  console.log(`wrote docs/images/${name}.png`);
}

// Seed the demo items straight into the extension's database (opened once by its page first).
const seed = await context.newPage();
await seed.goto(extUrl('dashboard.html'));
await seed.waitForLoadState('networkidle');
await seed.evaluate(
  (items) =>
    new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('ghostify');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction(['items', 'meta'], 'readwrite');
        for (const item of items) tx.objectStore('items').put(item);
        // A new library, so the feed shows no notice about an upgrade.
        tx.objectStore('meta').put({ key: 'idFormat', value: 'long' });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      };
    }),
  demoItems(Date.now()),
);
await seed.close();

// 1. The feed: the ghost button over a post, its tray open.
const feed = await context.newPage();
await feed.goto(FEED_URL);
const second = feed.locator('#substories .crayons-story').nth(1);
await second.waitFor();
await feed.waitForTimeout(1500);
await second.hover({ position: { x: 300, y: 60 } });
const ghost = feed.locator('[data-ghostify] >> css=button.btn');
await ghost.waitFor({ timeout: 10_000 });
const box = await ghost.boundingBox();
if (box) {
  await feed.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await feed.mouse.down();
  await feed.waitForTimeout(800);
  await feed.mouse.up();
}
await feed.waitForTimeout(600);
await shot(feed, 'feed');
await feed.close();

// 2. The popup, as a page of its own size.
const popup = await context.newPage();
await popup.setViewportSize({ width: 420, height: 560 });
await popup.goto(extUrl('popup.html'));
await popup.waitForLoadState('networkidle');
await shot(popup, 'popup');
await popup.close();

// 3. The Ghostify page on Queued, grouped by day.
const dash = await context.newPage();
await dash.setViewportSize({ width: 1280, height: 860 });
await dash.goto(extUrl('dashboard.html'));
await dash.waitForLoadState('networkidle');
await shot(dash, 'queued');

// 4. An item's detail, dark.
await dash.emulateMedia({ colorScheme: 'dark' });
await dash.goto(extUrl(`dashboard.html#item=${encodeURIComponent('dev.to:i_demo1')}`));
await dash.reload();
await dash.waitForLoadState('networkidle');
await shot(dash, 'detail-dark');
await dash.close();

// 5. Settings → Appearance.
const opts = await context.newPage();
await opts.setViewportSize({ width: 1280, height: 860 });
await opts.goto(extUrl('options.html#appearance'));
await opts.waitForLoadState('networkidle');
await shot(opts, 'appearance');

await context.close();
