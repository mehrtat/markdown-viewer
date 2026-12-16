// Generate the README screenshots into docs/images/.
//   npm run screenshots
//
// It serves docs/demo/*.md as text/plain from a local http server, opens them in Chromium with the
// built extension loaded (the same approach as test/e2e/viewer.test.js) and saves viewport PNGs.
// Environment:
//   CHROMIUM   path of the Chromium binary (default /usr/bin/chromium)
// Flags:
//   --no-build   use the existing dist/ instead of building first
//   --no-optimize  skip the optional palette optimisation (needs ImageMagick when enabled)

import http from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const demo = join(root, 'docs', 'demo');
const out = join(root, 'docs', 'images');
const CHROMIUM = process.env.CHROMIUM || '/usr/bin/chromium';
const noBuild = process.argv.includes('--no-build');
const noOptimize = process.argv.includes('--no-optimize');

const VIEWPORT = { width: 1280, height: 800 };
const MAX_BYTES = 300 * 1024;

if (!noBuild) execFileSync(process.execPath, [join(root, 'scripts', 'build.mjs')], { stdio: 'inherit' });
if (!existsSync(join(dist, 'manifest.json'))) throw new Error('dist/ is missing: run `npm run build` first');
if (!existsSync(CHROMIUM)) throw new Error(`Chromium not found at ${CHROMIUM}: set the CHROMIUM environment variable`);
await mkdir(out, { recursive: true });

const server = http.createServer(async (req, res) => {
  try {
    const file = join(demo, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(demo)) throw new Error('outside the demo folder');
    const type = { '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' }[extname(file)] || 'application/octet-stream';
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const userDataDir = await mkdtemp(join(tmpdir(), 'mv-shots-'));
const context = await chromium.launchPersistentContext(userDataDir, {
  executablePath: CHROMIUM,
  headless: false, // real headless mode comes from --headless=new below (extensions need it)
  viewport: VIEWPORT,
  colorScheme: 'light',
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [
    '--headless=new',
    '--no-sandbox',
    '--disable-features=DisableLoadExtensionCommandLineSwitch',
    `--disable-extensions-except=${dist}`,
    `--load-extension=${dist}`,
  ],
});

const shots = [];

/** Open a demo document, pick a theme and wait until the page, the fonts and the diagrams are ready. */
async function open(path, theme) {
  const page = await context.newPage();
  await page.goto(base + path);
  await page.waitForSelector('.mv-article');
  await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
  await page.selectOption('[data-action="theme"]', theme);
  await page.waitForFunction((t) => document.documentElement.dataset.mvTheme === t, theme);
  await settle(page);
  return page;
}

/** Diagrams are drawn again after a theme change: wait for them and for the web fonts. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector('.mv-mermaid svg');
  await page.waitForTimeout(1500);
}

async function shoot(page, name) {
  const file = join(out, `${name}.png`);
  await page.screenshot({ path: file }); // the viewport, not the full page
  shots.push(file);
  console.log(`saved docs/images/${name}.png`);
}

const scrollTo = (page, selector, offset = 24) =>
  page.evaluate(([sel, off]) => window.scrollTo(0, document.querySelector(sel).getBoundingClientRect().top + window.scrollY - off), [selector, offset]);

try {
  // hero: top of the Persian document (RTL text, LTR code, a diagram), light theme
  let page = await open('/demo.fa.md', 'github-light');
  await shoot(page, 'hero');

  // RTL Persian document: code block, table and task list
  await scrollTo(page, '.mv-article h2:nth-of-type(3)', 100);
  await page.waitForTimeout(300);
  await shoot(page, 'rtl-persian');
  await page.close();

  // English document
  page = await open('/demo.en.md', 'github-light');
  await shoot(page, 'english');
  await page.close();

  // Mermaid sequence diagram, in a dark theme
  page = await open('/demo.en.md', 'github-dark');
  await scrollTo(page, '.mv-article h2:nth-of-type(3)', 50);
  await page.waitForTimeout(300);
  await shoot(page, 'mermaid');
  await page.close();

  // the same Persian page in a few themes
  for (const theme of ['github-light', 'github-dark', 'dracula', 'tokyo-night', 'solarized-light']) {
    page = await open('/demo.fa.md', theme);
    await shoot(page, `theme-${theme}`);
    await page.close();
  }
} finally {
  await Promise.race([context.close(), new Promise((r) => setTimeout(r, 10000))]);
  await new Promise((r) => execFile('pkill', ['-9', '-f', userDataDir], () => r()));
  server.closeAllConnections?.();
  await new Promise((r) => server.close(r));
  await rm(userDataDir, { recursive: true, force: true });
}

// Optional: shrink files that are over the size budget by reducing them to a 256-colour palette
// (flat UI screenshots lose nothing visible). Needs ImageMagick; skipped when it is missing.
if (!noOptimize) {
  for (const file of shots) {
    if ((await stat(file)).size <= MAX_BYTES) continue;
    try {
      execFileSync('magick', [file, '-strip', '-colors', '256', '-define', 'png:compression-level=9', file]);
    } catch {
      console.warn(`${file} is over ${MAX_BYTES} bytes and ImageMagick is not available to shrink it`);
    }
  }
}
for (const file of shots) console.log(`${(await stat(file)).size.toString().padStart(8)}  ${file}`);
