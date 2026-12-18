import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, writeFile, copyFile, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { THEMES, THEME_LABELS, mermaidThemeVariables } from '../../src/themes.js';
import { DEFAULT_FONT, FONTS, FONT_LABELS, fontStack } from '../../src/fonts.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = join(root, 'dist');
const fixtures = join(root, 'test', 'fixtures');
const artifacts = join(root, 'test', 'artifacts');
const CHROMIUM = process.env.CHROMIUM || '/usr/bin/chromium';

let server;
let base;
let context;
let userDataDir;
// Fixtures that tests rewrite while the page is open: path -> body, and how often each path was requested.
const live = new Map();
const hits = new Map();

before(async () => {
  assert.ok(existsSync(join(dist, 'manifest.json')), 'dist/ is missing: run `npm run build` first');
  server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/fake.md') {
      // A .md URL that is really HTML: must not be touched.
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><body><pre># not markdown</pre></body>');
      return;
    }
    if (url.pathname === '/repo-README.md') {
      // a real-world mixed Persian/English document: the former Persian README, kept as a fixture
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(await readFile(join(fixtures, 'readme-mixed-fa.md')));
      return;
    }
    if (url.pathname === '/README.md' || url.pathname === '/README.fa.md') {
      // the repository's current READMEs
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(await readFile(join(root, url.pathname)));
      return;
    }
    hits.set(url.pathname, (hits.get(url.pathname) || 0) + 1);
    if (live.has(url.pathname)) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(live.get(url.pathname));
      return;
    }
    try {
      const file = join(fixtures, decodeURIComponent(url.pathname));
      const body = await readFile(file);
      const type = { '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' }[extname(file)] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;

  userDataDir = await mkdtemp(join(tmpdir(), 'mv-e2e-'));
  context = await chromium.launchPersistentContext(userDataDir, {
    executablePath: CHROMIUM,
    headless: false, // real headless mode is selected through --headless=new below (extensions need it)
    viewport: { width: 1100, height: 900 },
    // Playwright disables extensions by default; we need them.
    ignoreDefaultArgs: ['--disable-extensions'],
    args: [
      '--headless=new',
      '--no-sandbox',
      // newer Chromium builds may ignore --load-extension unless this feature is disabled
      '--disable-features=DisableLoadExtensionCommandLineSwitch',
      `--disable-extensions-except=${dist}`,
      `--load-extension=${dist}`,
    ],
  });
});

after(async () => {
  // context.close() can hang after file:// pages were opened: give it a moment, then kill the browser.
  await Promise.race([context?.close(), new Promise((r) => setTimeout(r, 10000))]);
  if (userDataDir) await new Promise((r) => execFile('pkill', ['-9', '-f', userDataDir], () => r()));
  server?.closeAllConnections?.();
  await new Promise((r) => (server ? server.close(r) : r()));
  if (userDataDir) await rm(userDataDir, { recursive: true, force: true });
});

async function open(path) {
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + path);
  return { page, consoleErrors };
}

describe('extension loads', () => {
  test('the MV3 service worker is running', async () => {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
    assert.match(sw.url(), /^chrome-extension:\/\/[a-z]+\/background\.js$/);
  });
});

describe('sample.md', () => {
  let page;
  let consoleErrors;

  before(async () => {
    ({ page, consoleErrors } = await open('/sample.md'));
    await page.waitForSelector('.mv-article');
    // wait for mermaid: one diagram and one error box
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await page.waitForSelector('.mv-mermaid-error', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
  });
  after(async () => {
    await page?.close();
  });

  test('the page is rendered, not a raw <pre> body', async () => {
    assert.equal(await page.locator('body > pre').count(), 0);
    assert.equal(await page.locator('.mv-article h1').count(), 1);
    assert.equal(await page.title(), 'نمایشگر مارک‌داون');
  });

  test('the document direction is rtl by majority', async () => {
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-root')).direction), 'rtl');
  });

  test('Persian paragraph is rtl and right-aligned', async () => {
    const info = await page.evaluate(() => {
      const p = [...document.querySelectorAll('.mv-article > p')].find((x) => x.textContent.startsWith('این یک'));
      const cs = getComputedStyle(p);
      const range = document.createRange();
      range.selectNodeContents(p);
      const text = range.getBoundingClientRect();
      const box = p.getBoundingClientRect();
      return { dir: cs.direction, align: cs.textAlign, attr: p.getAttribute('dir'), gapRight: box.right - text.right, gapLeft: text.left - box.left };
    });
    assert.equal(info.dir, 'rtl');
    assert.equal(info.attr, 'rtl');
    assert.ok(['start', 'right'].includes(info.align), `text-align was ${info.align}`);
    assert.ok(info.gapRight < 2, `text should touch the right edge (gap ${info.gapRight})`);
  });

  test('a Persian heading with one English word in parentheses is rtl and right-aligned', async () => {
    const info = await page.evaluate(() => {
      const h = [...document.querySelectorAll('.mv-article h2')].find((x) => x.textContent === 'ساخت (Build)');
      const cs = getComputedStyle(h);
      const range = document.createRange();
      range.selectNodeContents(h);
      return { dir: cs.direction, attr: h.getAttribute('dir'), gapRight: h.getBoundingClientRect().right - range.getBoundingClientRect().right };
    });
    assert.equal(info.dir, 'rtl');
    assert.equal(info.attr, 'rtl');
    assert.ok(info.gapRight < 2, `heading should touch the right edge (gap ${info.gapRight})`);
  });

  test('a heading that is an exact letter tie has no dir of its own and inherits rtl from the document', async () => {
    const info = await page.evaluate(() => {
      const h = [...document.querySelectorAll('.mv-article h2')].find((x) => x.textContent === 'نصب در Opera');
      return { dir: getComputedStyle(h).direction, hasAttr: h.hasAttribute('dir') };
    });
    assert.equal(info.hasAttr, false);
    assert.equal(info.dir, 'rtl');
  });

  test('English paragraph is ltr and left-aligned', async () => {
    const info = await page.evaluate(() => {
      const p = [...document.querySelectorAll('.mv-article > p')].find((x) => x.textContent.startsWith('This is an English'));
      const cs = getComputedStyle(p);
      const range = document.createRange();
      range.selectNodeContents(p);
      const text = range.getBoundingClientRect();
      const box = p.getBoundingClientRect();
      return { dir: cs.direction, align: cs.textAlign, gapLeft: text.left - box.left };
    });
    assert.equal(info.dir, 'ltr');
    assert.ok(['start', 'left'].includes(info.align), `text-align was ${info.align}`);
    assert.ok(info.gapLeft < 2, `text should touch the left edge (gap ${info.gapLeft})`);
  });

  test('fenced code is always ltr and left-aligned, even inside RTL list and document', async () => {
    const pres = await page.evaluate(() =>
      [...document.querySelectorAll('.mv-article pre')]
        .filter((p) => p.querySelector('code'))
        .map((p) => ({ inList: !!p.closest('li'), dir: getComputedStyle(p).direction, align: getComputedStyle(p).textAlign, codeDir: getComputedStyle(p.querySelector('code')).direction, attr: p.getAttribute('dir') })),
    );
    assert.ok(pres.length >= 2);
    assert.ok(pres.some((p) => p.inList), 'a pre inside a list exists');
    for (const p of pres) {
      assert.equal(p.dir, 'ltr');
      assert.equal(p.codeDir, 'ltr');
      assert.equal(p.align, 'left');
      assert.equal(p.attr, 'ltr');
    }
  });

  test('Persian text inside code joins letters (Vazirmatn per-character fallback, still ltr)', async () => {
    const info = await page.evaluate(async () => {
      await document.fonts.load('13px "Vazirmatn MV Code"', 'سلام');
      const code = document.querySelector('.mv-article pre code.language-js');
      const comment = code.querySelector('.hljs-comment');
      const fam = getComputedStyle(code).fontFamily;
      const range = document.createRange();
      range.selectNodeContents(comment);
      const width = range.getBoundingClientRect().width;
      // advance of one Latin monospace glyph in the same block
      const probe = document.createElement('span');
      probe.textContent = 'MMMMMMMMMM';
      probe.style.whiteSpace = 'pre';
      code.append(probe);
      const adv = probe.getBoundingClientRect().width / 10;
      probe.remove();
      return { fam, width, adv, chars: comment.textContent.length, dir: getComputedStyle(code).direction };
    });
    assert.match(info.fam, /Vazirmatn/, `font-family was ${info.fam}`);
    const iVaz = info.fam.indexOf('Vazirmatn');
    for (const bad of ['DejaVu Sans Mono', 'Liberation Mono', 'monospace']) {
      const i = info.fam.indexOf(bad);
      assert.ok(i === -1 || iVaz < i, `Vazirmatn must come before ${bad}: ${info.fam}`);
    }
    assert.equal(info.dir, 'ltr');
    // Joined proportional Arabic-script text is narrower than one fixed monospace cell per
    // character (the CDP check below is the strict one; this is a plausibility check).
    const cells = info.chars * info.adv;
    assert.ok(info.width < cells * 0.9 && info.width > cells * 0.3, `comment width ${info.width} vs ${cells} for ${info.chars} cells`);
    // The glyphs really come from Vazirmatn (checked through the CDP platform-font report).
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root: doc } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: doc.nodeId, selector: '.mv-article pre code.language-js .hljs-comment' });
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    await cdp.detach();
    assert.ok(fonts.some((f) => /Vazirmatn/i.test(f.familyName)), `platform fonts: ${JSON.stringify(fonts)}`);
  });

  test('syntax highlighting is applied', async () => {
    assert.ok((await page.locator('.mv-article pre code.language-js .hljs-keyword').count()) > 0);
  });

  test('inline code inside RTL text is an isolated ltr run', async () => {
    const info = await page.evaluate(() => {
      const code = [...document.querySelectorAll('.mv-article li > code, .mv-article li code')].find((c) => !c.closest('pre'));
      const cs = getComputedStyle(code);
      return { dir: cs.direction, bidi: cs.unicodeBidi, parentDir: getComputedStyle(code.parentElement).direction };
    });
    assert.equal(info.parentDir, 'rtl');
    assert.equal(info.dir, 'ltr');
    assert.equal(info.bidi, 'isolate');
  });

  test('the Persian list has its bullets on the right', async () => {
    const info = await page.evaluate(() => {
      const li = [...document.querySelectorAll('.mv-article li')].find((x) => x.textContent.includes('npm install'));
      const ul = li.closest('ul');
      return { dir: getComputedStyle(ul).direction, padLeft: getComputedStyle(ul).paddingLeft, padRight: getComputedStyle(ul).paddingRight };
    });
    assert.equal(info.dir, 'rtl');
    assert.equal(info.padLeft, '0px');
    assert.notEqual(info.padRight, '0px');
  });

  test('GFM table renders and is rtl', async () => {
    assert.equal(await page.locator('.mv-article table tbody tr').count(), 2);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-article table')).direction), 'rtl');
  });

  test('task list renders checkboxes', async () => {
    const boxes = await page.evaluate(() => [...document.querySelectorAll('.mv-article input[type=checkbox]')].map((b) => ({ checked: b.checked, disabled: b.disabled })));
    assert.deepEqual(boxes, [{ checked: true, disabled: true }, { checked: false, disabled: true }]);
  });

  test('blockquote border is on the right (rtl)', async () => {
    const b = await page.evaluate(() => {
      const cs = getComputedStyle(document.querySelector('.mv-article blockquote'));
      return { left: cs.borderLeftWidth, right: cs.borderRightWidth, dir: cs.direction };
    });
    assert.equal(b.dir, 'rtl');
    assert.equal(b.left, '0px');
    assert.notEqual(b.right, '0px');
  });

  test('mermaid produced an svg, ltr, and a syntax error shows message plus source', async () => {
    assert.equal(await page.locator('.mv-mermaid svg').count(), 1);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-mermaid')).direction), 'ltr');
    const err = page.locator('.mv-mermaid-error');
    assert.equal(await err.count(), 1);
    const text = await err.innerText();
    assert.match(text, /Mermaid error/);
    assert.match(text, /A --> -->/);
    // the rest of the page is intact
    assert.ok((await page.locator('.mv-article h2').count()) >= 5);
  });

  test('relative image loads and relative link points to the sibling file', async () => {
    const img = await page.evaluate(() => {
      const i = document.querySelector('.mv-article img');
      return { complete: i.complete, w: i.naturalWidth, src: i.src };
    });
    assert.ok(img.complete && img.w > 0, 'image should load');
    assert.equal(img.src, base + '/pixel.svg');
    assert.equal(await page.locator('.mv-article a[href="other.md"]').evaluate((a) => a.href), base + '/other.md');
  });

  test('Vazirmatn is used for RTL text', async () => {
    const ok = await page.evaluate(async () => {
      await document.fonts.load('16px "Vazirmatn MV"', 'سلام');
      return document.fonts.check('16px "Vazirmatn MV"', 'سلام') && [...document.fonts].some((f) => f.family.includes('Vazirmatn') && f.status === 'loaded');
    });
    assert.ok(ok, 'Vazirmatn font face should be loaded');
  });

  test('toolbar is Persian for an RTL document; raw toggle works', async () => {
    const btn = page.locator('.mv-btn[data-action="toggle-raw"]');
    assert.equal(await btn.innerText(), 'متن خام');
    await btn.click();
    assert.equal(await page.locator('.mv-raw').isVisible(), true);
    assert.equal(await page.locator('.mv-article').isVisible(), false);
    assert.match(await page.locator('.mv-raw').innerText(), /# نمایشگر مارک‌داون/);
    assert.match(await page.locator('.mv-raw').innerText(), /```mermaid/);
    assert.equal(await btn.innerText(), 'نمایش');
    await btn.click();
    assert.equal(await page.locator('.mv-raw').isVisible(), false);
    assert.equal(await page.locator('.mv-article').isVisible(), true);
  });

  test('table of contents opens and links to headings', async () => {
    const toc = page.locator('.mv-toc');
    assert.equal(await toc.isVisible(), false);
    await page.locator('.mv-btn[data-action="toggle-toc"]').click();
    assert.equal(await toc.isVisible(), true);
    assert.ok((await toc.locator('a').count()) >= 6);
    const box = await page.locator('.mv-toolbar').boundingBox();
    assert.ok(box.x > 1100 / 2, 'toolbar sits on the right for a Persian document');
    await toc.locator('a', { hasText: 'جدول' }).click();
    await page.waitForFunction(() => location.hash.length > 1);
    await page.locator('.mv-btn[data-action="toggle-toc"]').click();
    assert.equal(await toc.isVisible(), false);
  });

  test('dark colour scheme restyles the page and re-renders mermaid', async () => {
    const light = await page.evaluate(() => document.querySelector('.mv-mermaid').innerHTML);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForFunction((b) => document.querySelector('.mv-mermaid svg') && document.querySelector('.mv-mermaid').innerHTML !== b, light, { timeout: 15000 });
    const dark = await page.evaluate(() => document.querySelector('.mv-mermaid').innerHTML);
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.equal(bg, 'rgb(13, 17, 23)');
    await page.evaluate(() => scrollTo(0, 0));
    await mkdir(artifacts, { recursive: true });
    await page.screenshot({ path: join(artifacts, 'sample-dark.png'), fullPage: true });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForFunction((b) => document.querySelector('.mv-mermaid svg') && document.querySelector('.mv-mermaid').innerHTML !== b, dark, { timeout: 15000 });
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)');
  });

  test('screenshot', async () => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForSelector('.mv-mermaid svg');
    await page.evaluate(() => scrollTo(0, 0));
    await mkdir(artifacts, { recursive: true });
    await page.screenshot({ path: join(artifacts, 'sample.png'), fullPage: true });
    assert.ok(existsSync(join(artifacts, 'sample.png')));
  });

  test('no uncaught page errors', async () => {
    assert.deepEqual(consoleErrors, []);
  });

  test('following the relative link renders the other document (ltr)', async () => {
    await page.locator('.mv-article a[href="other.md"]').click();
    await page.waitForURL('**/other.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'ltr');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'Raw');
    assert.equal(await page.locator('body > pre').count(), 0);
  });
});

describe("a real-world mixed README (Persian document, English section, many Latin identifiers)", () => {
  let page;

  before(async () => {
    ({ page } = await open('/repo-README.md'));
    await page.waitForSelector('.mv-article');
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
  });
  after(async () => {
    await page?.close();
  });

  test('the document root is rtl although Latin letters win the letter count', async () => {
    const info = await page.evaluate(() => {
      const text = document.querySelector('.mv-article').textContent;
      return {
        dir: document.querySelector('.mv-article').getAttribute('dir'),
        rootDir: document.querySelector('.mv-root').getAttribute('dir'),
        htmlDir: document.documentElement.dir,
        rtlLetters: (text.match(/[\u0600-\u06FF]/g) || []).length,
        latinLetters: (text.match(/[A-Za-z]/g) || []).length,
      };
    });
    assert.equal(info.dir, 'rtl');
    assert.equal(info.rootDir, 'rtl');
    assert.equal(info.htmlDir, 'rtl');
    assert.ok(info.latinLetters > info.rtlLetters, `this README is the regression case: it has more Latin (${info.latinLetters}) than Persian (${info.rtlLetters}) letters`);
  });

  test('the tie heading "نصب در Opera" computes rtl', async () => {
    const dir = await page.evaluate(() => {
      const h = [...document.querySelectorAll('.mv-article h2')].find((x) => x.textContent === 'نصب در Opera');
      return getComputedStyle(h).direction;
    });
    assert.equal(dir, 'rtl');
  });

  test('every Persian h2 is rtl, the English h2 and the English section are ltr', async () => {
    const info = await page.evaluate(() => {
      const article = document.querySelector('.mv-article');
      const h2s = [...article.querySelectorAll('h2')];
      const english = h2s.find((h) => h.textContent === 'English');
      const section = [];
      for (let n = english.nextElementSibling; n; n = n.nextElementSibling) section.push(n);
      return {
        englishDir: getComputedStyle(english).direction,
        persian: h2s.filter((h) => h !== english).map((h) => [h.textContent, getComputedStyle(h).direction]),
        paragraphs: section.filter((n) => n.tagName === 'P').map((p) => [p.textContent.slice(0, 40), getComputedStyle(p).direction]),
        items: section.filter((n) => n.tagName === 'UL').flatMap((u) => [...u.children].map((li) => [li.textContent.slice(0, 40), getComputedStyle(li).direction])),
      };
    });
    assert.equal(info.englishDir, 'ltr');
    assert.ok(info.persian.length >= 5);
    for (const [text, dir] of info.persian) assert.equal(dir, 'rtl', text);
    assert.ok(info.paragraphs.length >= 2, 'the English section has paragraphs');
    assert.ok(info.items.length >= 5, 'the English section has list items');
    for (const [text, dir] of [...info.paragraphs, ...info.items]) assert.equal(dir, 'ltr', text);
  });

  test('the toolbar labels are Persian', async () => {
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'متن خام');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-toc"]').innerText(), 'فهرست');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-refresh"]').innerText(), 'تازه‌سازی خودکار');
    assert.equal(await page.locator('.mv-theme span').innerText(), 'پوسته');
  });
});

describe("the repository's README.md (English)", () => {
  let page;

  before(async () => {
    ({ page } = await open('/README.md'));
    await page.waitForSelector('.mv-article');
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
  });
  after(async () => {
    await page?.close();
  });

  test('the document is ltr with an English toolbar', async () => {
    const info = await page.evaluate(() => ({
      articleDir: document.querySelector('.mv-article').getAttribute('dir'),
      rootDir: document.querySelector('.mv-root').getAttribute('dir'),
      htmlDir: document.documentElement.dir,
    }));
    assert.deepEqual(info, { articleDir: 'ltr', rootDir: 'ltr', htmlDir: 'ltr' });
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'Raw');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-toc"]').innerText(), 'Contents');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-refresh"]').innerText(), 'Auto-refresh');
    assert.equal(await page.locator('.mv-theme span').innerText(), 'Theme');
  });

  test('the Persian language-switcher link does not flip the document or its own line', async () => {
    const info = await page.evaluate(() => {
      const link = [...document.querySelectorAll('.mv-article a')].find((a) => a.textContent.trim() === 'فارسی');
      if (!link) return { found: false };
      const line = link.closest('p, li, div');
      return {
        found: true,
        href: link.getAttribute('href'),
        lineDir: getComputedStyle(line).direction,
        lineText: line.textContent.trim(),
        h1Dir: getComputedStyle(document.querySelector('.mv-article h1')).direction,
        docDir: document.documentElement.dir,
      };
    });
    assert.equal(info.found, true, 'the switcher link is in the README');
    assert.equal(info.href, 'README.fa.md');
    // the line holds one Persian word between Latin ones: it must stay ltr, and so must everything around it
    assert.equal(info.lineDir, 'ltr', `the switcher line "${info.lineText}" stays ltr`);
    assert.equal(info.h1Dir, 'ltr');
    assert.equal(info.docDir, 'ltr');
  });

  test('code blocks are ltr', async () => {
    const dirs = await page.locator('.mv-article pre').evaluateAll((els) => els.map((e) => getComputedStyle(e).direction));
    assert.ok(dirs.length >= 3, 'the README has code blocks');
    for (const d of dirs) assert.equal(d, 'ltr');
  });
});

describe("the repository's README.fa.md (Persian)", () => {
  let page;

  before(async () => {
    ({ page } = await open('/README.fa.md'));
    await page.waitForSelector('.mv-article');
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
  });
  after(async () => {
    await page?.close();
  });

  test('the document is rtl with a Persian toolbar', async () => {
    const info = await page.evaluate(() => ({
      articleDir: document.querySelector('.mv-article').getAttribute('dir'),
      rootDir: document.querySelector('.mv-root').getAttribute('dir'),
      htmlDir: document.documentElement.dir,
    }));
    assert.deepEqual(info, { articleDir: 'rtl', rootDir: 'rtl', htmlDir: 'rtl' });
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'متن خام');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-toc"]').innerText(), 'فهرست');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-refresh"]').innerText(), 'تازه‌سازی خودکار');
    assert.equal(await page.locator('.mv-theme span').innerText(), 'پوسته');
  });

  test('the language switcher links back to README.md', async () => {
    const href = await page.evaluate(() => [...document.querySelectorAll('.mv-article a')].find((a) => a.textContent.trim() === 'English')?.getAttribute('href'));
    assert.equal(href, 'README.md');
  });

  test('code blocks are ltr even in the rtl document', async () => {
    const dirs = await page.locator('.mv-article pre').evaluateAll((els) => els.map((e) => getComputedStyle(e).direction));
    assert.ok(dirs.length >= 3, 'the README has code blocks');
    for (const d of dirs) assert.equal(d, 'ltr');
  });
});

// Every flowchart label must lie inside the box mermaid reserved for it (foreignObject clips the rest).
async function assertLabelsFit(page) {
  const nodes = await page.evaluate(() =>
    [...document.querySelectorAll('.mv-mermaid g.node')].map((n) => {
      const shape = n.querySelector('rect, polygon, path.label-container, .label-container');
      const fo = n.querySelector('foreignObject');
      const label = fo ? fo.firstElementChild : n.querySelector('text');
      const box = (fo || label).getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(label);
      const text = range.getBoundingClientRect();
      const s = shape.getBoundingClientRect();
      const l = label.getBoundingClientRect();
      return {
        text: label.textContent.trim().slice(0, 30),
        shapeW: s.width,
        labelW: l.width,
        scrollW: label.scrollWidth,
        clientW: label.clientWidth,
        // the text must lie inside the box mermaid reserved for it (foreignObject clips the rest)
        overflow: { left: box.left - text.left, right: text.right - box.right, top: box.top - text.top, bottom: text.bottom - box.bottom },
      };
    }),
  );
  assert.ok(nodes.length >= 4, 'flowchart nodes found');
  for (const n of nodes) {
    assert.ok(n.labelW <= n.shapeW + 0.5, `label wider than its shape: ${JSON.stringify(n)}`);
    assert.ok(n.scrollW <= n.clientW + 1, `label scrollWidth > clientWidth: ${JSON.stringify(n)}`);
    for (const [side, v] of Object.entries(n.overflow)) {
      assert.ok(v <= 1, `label text is cut off at the ${side}: ${JSON.stringify(n)}`);
    }
  }
}

describe('mermaid in an RTL document', () => {
  let page;

  before(async () => {
    ({ page } = await open('/mermaid-rtl.md'));
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
  });
  after(async () => {
    await page?.close();
  });

  test('the diagram stays ltr', async () => {
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-mermaid')).direction), 'ltr');
  });

  test('no node label is clipped or wider than its shape', async () => {
    await assertLabelsFit(page);
  });

  test('screenshot', async () => {
    await mkdir(artifacts, { recursive: true });
    await page.locator('.mv-mermaid').screenshot({ path: join(artifacts, 'mermaid-rtl.png') });
  });
});

// ---------------------------------------------------------------------------------------------
// auto-refresh

const md = (title, extra = '') => `# ${title}\n\nA paragraph.\n${extra}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitH1 = (page, text, timeout = 3000) => page.waitForFunction((t) => document.querySelector('.mv-article h1')?.textContent === t, text, { timeout });

async function resetStorage() {
  const [sw] = context.serviceWorkers();
  await sw.evaluate(() => chrome.storage.local.clear());
}

describe('auto-refresh over http', () => {
  before(resetStorage);

  test('the page re-renders by itself within 3 seconds when the served file changes', async () => {
    live.set('/live-basic.md', md('First title'));
    const { page } = await open('/live-basic.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.title(), 'First title');
    live.set('/live-basic.md', md('Second title', '\n## New section\n\nنوشتهٔ تازه\n'));
    await waitH1(page, 'Second title', 3000);
    assert.equal(await page.title(), 'Second title');
    assert.equal(await page.locator('.mv-article h2').count(), 1);
    assert.match(await page.locator('.mv-raw').innerText(), /New section/);
    await page.close();
  });

  test('scroll position and toolbar state survive a refresh', async () => {
    const body = (tail) => '# Long\n\n' + Array.from({ length: 60 }, (_, i) => `## Section ${i}\n\nParagraph ${i} ${'lorem ipsum '.repeat(20)}\n`).join('\n') + `\n${tail}\n`;
    live.set('/live-scroll.md', body('the end v1'));
    const { page } = await open('/live-scroll.md');
    await page.waitForSelector('.mv-article h1');
    await page.locator('.mv-btn[data-action="toggle-toc"]').click(); // TOC open
    await page.evaluate(() => scrollTo(0, 1500));
    const before = await page.evaluate(() => scrollY);
    assert.ok(before > 1000, `scrolled to ${before}`);
    // Watch every frame during the refresh: the article must never disappear and the scroll must not jump.
    await page.evaluate(() => {
      window.__frames = { n: 0, missing: 0, jump: 0 };
      const start = scrollY;
      const tick = () => {
        const a = document.querySelector('.mv-article');
        window.__frames.n += 1;
        if (!a || a.offsetHeight === 0) window.__frames.missing += 1;
        if (Math.abs(scrollY - start) > 2) window.__frames.jump += 1;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    live.set('/live-scroll.md', body('the end v2').replace('# Long', '# Long changed'));
    await waitH1(page, 'Long changed', 3000);
    const after = await page.evaluate(() => scrollY);
    assert.ok(Math.abs(after - before) <= 5, `scrollY ${before} -> ${after}`);
    const frames = await page.evaluate(() => window.__frames);
    assert.ok(frames.n > 3);
    assert.equal(frames.missing, 0, 'the article was missing in some frame (flicker)');
    assert.equal(frames.jump, 0, 'the scroll position jumped in some frame');
    assert.equal(await page.locator('.mv-toc').isVisible(), true, 'TOC stays open');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-toc"]').getAttribute('aria-expanded'), 'true');
    assert.ok((await page.locator('.mv-toc a').count()) > 50, 'TOC was rebuilt');
    // raw view stays raw
    await page.locator('.mv-btn[data-action="toggle-raw"]').click();
    assert.equal(await page.locator('.mv-raw').isVisible(), true);
    live.set('/live-scroll.md', body('the end v3').replace('# Long', '# Long again'));
    await page.waitForFunction(() => /Long again/.test(document.querySelector('.mv-raw').textContent), null, { timeout: 3000 });
    assert.equal(await page.locator('.mv-raw').isVisible(), true, 'raw view stays raw');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').getAttribute('aria-pressed'), 'true');
    await page.close();
  });

  test('nothing re-renders while the content is unchanged (but the file is still being polled)', async () => {
    live.set('/live-same.md', md('Stable'));
    const { page } = await open('/live-same.md');
    await page.waitForSelector('.mv-article h1');
    await page.evaluate(() => { document.querySelector('.mv-article').dataset.marker = 'kept'; });
    const hitsBefore = hits.get('/live-same.md');
    await sleep(3500);
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article').dataset.marker), 'kept');
    assert.ok(hits.get('/live-same.md') - hitsBefore >= 2, `polled ${hits.get('/live-same.md') - hitsBefore} times in 3.5s`);
    await page.close();
  });

  test('direction and mermaid are applied again to the new text', async () => {
    live.set('/live-dir.md', '# English only\n\nJust English text here.\n');
    const { page } = await open('/live-dir.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'ltr');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'Raw');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-refresh"]').innerText(), 'Auto-refresh');
    live.set('/live-dir.md', '# سند فارسی\n\nاین سند حالا فارسی است و نمودار دارد.\n\n```mermaid\nflowchart LR\n  A[Start] --> B[End]\n```\n');
    await waitH1(page, 'سند فارسی', 3000);
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article p').getAttribute('dir')), 'rtl');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-mermaid')).direction), 'ltr');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'متن خام');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-refresh"]').innerText(), 'تازه‌سازی خودکار');
    // an unchanged diagram is reused when only the text around it changes
    const svgId = await page.evaluate(() => document.querySelector('.mv-mermaid svg').id);
    live.set('/live-dir.md', '# سند فارسی ۲\n\nاین سند حالا فارسی است و نمودار دارد.\n\n```mermaid\nflowchart LR\n  A[Start] --> B[End]\n```\n');
    await waitH1(page, 'سند فارسی ۲', 3000);
    assert.equal(await page.evaluate(() => document.querySelector('.mv-mermaid svg').id), svgId);
    await page.close();
  });

  test('the toggle stops and resumes refreshing and is remembered', async () => {
    live.set('/live-toggle.md', md('Toggle one'));
    const { page } = await open('/live-toggle.md');
    await page.waitForSelector('.mv-article h1');
    const btn = page.locator('.mv-btn[data-action="toggle-refresh"]');
    await page.waitForFunction(() => document.querySelector('[data-action="toggle-refresh"]').getAttribute('aria-pressed') === 'true');
    await btn.click();
    assert.equal(await btn.getAttribute('aria-pressed'), 'false');
    const hitsBefore = hits.get('/live-toggle.md');
    live.set('/live-toggle.md', md('Toggle two'));
    await sleep(3000);
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article h1').textContent), 'Toggle one', 'off: no refresh');
    assert.equal(hits.get('/live-toggle.md'), hitsBefore, 'off: no polling at all');
    // remembered across a reload
    await page.reload();
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article h1').textContent), 'Toggle two');
    await page.waitForFunction(() => document.querySelector('[data-action="toggle-refresh"]').getAttribute('aria-pressed') === 'false');
    live.set('/live-toggle.md', md('Toggle three'));
    await sleep(2500);
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article h1').textContent), 'Toggle two', 'still off after reload');
    // on again: refreshes at once
    await btn.click();
    await waitH1(page, 'Toggle three', 3000);
    await page.close();
    await resetStorage();
  });

  test('a failing server keeps the page as it is and it recovers afterwards', async () => {
    live.set('/live-gone.md', md('Still here'));
    const { page, consoleErrors } = await open('/live-gone.md');
    await page.waitForSelector('.mv-article h1');
    live.delete('/live-gone.md'); // now a 404
    await sleep(2500);
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article h1').textContent), 'Still here');
    live.set('/live-gone.md', md('Back again'));
    await waitH1(page, 'Back again', 8000);
    assert.deepEqual(consoleErrors, []);
    await page.close();
  });
});

describe('auto-refresh over file://', () => {
  let dir;
  let file;

  before(async () => {
    await resetStorage();
    dir = await mkdtemp(join(tmpdir(), 'mv-file-'));
    file = join(dir, 'doc.md');
    await copyFile(join(fixtures, 'other.md'), file);
    // Grant "Allow access to file URLs" the way the user would, through chrome://extensions.
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
    const id = new URL(sw.url()).host;
    const ext = await context.newPage();
    await ext.goto('chrome://extensions');
    const res = await ext.evaluate(
      (extensionId) => new Promise((resolve) => chrome.developerPrivate.updateExtensionConfiguration({ extensionId, fileAccess: true }, () => resolve('ok'))),
      id,
    );
    assert.equal(res, 'ok');
    await ext.close();
  });
  after(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  test('a local file is rendered and re-rendered when it changes on disk', async () => {
    await writeFile(file, '# File one\r\n\r\nLine endings are CRLF here.\r\n');
    const page = await context.newPage();
    let rendered = false;
    for (let attempt = 0; attempt < 3 && !rendered; attempt += 1) {
      await page.goto(pathToFileURL(file).href);
      rendered = await page.waitForSelector('.mv-article h1', { timeout: 5000 }).then(() => true, () => false);
    }
    assert.ok(rendered, 'the content script ran on the file:// page');
    assert.equal(await page.title(), 'File one');
    await page.evaluate(() => { document.querySelector('.mv-article').dataset.marker = 'kept'; });
    await sleep(2500);
    assert.equal(await page.evaluate(() => document.querySelector('.mv-article').dataset.marker), 'kept', 'CRLF file: unchanged content does not re-render');
    await writeFile(file, '# File two\n\nChanged on disk.\n');
    await waitH1(page, 'File two', 3000);
    assert.equal(await page.title(), 'File two');
    await page.close();
  });
});

describe('pages that must not be touched', () => {
  test('a .txt file stays plain text', async () => {
    const { page } = await open('/notes.txt');
    assert.equal(await page.locator('body > pre').count(), 1);
    assert.equal(await page.locator('.mv-root').count(), 0);
    await page.close();
  });

  test('a .md URL that serves HTML is left alone', async () => {
    const { page } = await open('/fake.md');
    assert.equal(await page.locator('.mv-root').count(), 0);
    assert.equal(await page.locator('body > pre').innerText(), '# not markdown');
    await page.close();
  });
});

describe('English document', () => {
  test('other.md is ltr with an English toolbar and no table of contents', async () => {
    const { page } = await open('/other.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'ltr');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-raw"]').innerText(), 'Raw');
    assert.equal(await page.locator('.mv-btn[data-action="toggle-toc"]').count(), 0);
    await page.close();
  });
});

// ---------------------------------------------------------------------------------------------
// themes

const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
// Optional second place for the per-theme screenshots (the default is test/artifacts/themes).
const shotDirs = [join(artifacts, 'themes'), ...(process.env.MV_SHOT_DIR ? [process.env.MV_SHOT_DIR] : [])];
const pickTheme = (page, id) => page.selectOption('[data-action="theme"]', id);
const bodyBg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const keywordColor = (page) => page.evaluate(() => getComputedStyle(document.querySelector('.mv-article pre code.language-js .hljs-keyword')).color);
const nodeFill = (page) => page.evaluate(() => {
  const r = document.querySelector('.mv-mermaid svg .node rect, .mv-mermaid svg .node polygon, .mv-mermaid svg .node path');
  return r ? getComputedStyle(r).fill : null;
});
const waitFill = (page, hex, timeout = 20000) => page.waitForFunction(
  (want) => {
    const r = document.querySelector('.mv-mermaid svg .node rect, .mv-mermaid svg .node polygon, .mv-mermaid svg .node path');
    return !!r && getComputedStyle(r).fill === want;
  },
  rgb(hex),
  { timeout },
);

describe('themes', () => {
  let page;

  before(async () => {
    await resetStorage();
    ({ page } = await open('/sample.md'));
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await page.waitForSelector('.mv-mermaid-error', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
  });
  after(async () => {
    await page?.close();
    await resetStorage();
  });

  test('the picker lists auto and the nine themes with English names, labelled in Persian for an RTL document', async () => {
    const opts = await page.locator('[data-action="theme"] option').evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
    assert.deepEqual(opts.map((o) => o[0]), ['auto', ...THEMES.map((t) => t.id)]);
    assert.deepEqual(opts.map((o) => o[1]), Object.values(THEME_LABELS));
    assert.equal(await page.locator('.mv-theme span').innerText(), 'پوسته');
    assert.equal(await page.locator('[data-action="theme"]').inputValue(), 'auto');
  });

  for (const t of THEMES) {
    test(`${t.id}: page colours, code colours and diagram fill follow the theme`, async () => {
      await page.emulateMedia({ colorScheme: 'light' });
      await pickTheme(page, t.id);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.mvTheme), t.id);
      assert.equal(await bodyBg(page), rgb(t.page.bg));
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).color), rgb(t.page.fg));
      assert.equal(await keywordColor(page), rgb(t.syntax.keyword));
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-article pre')).backgroundColor), rgb(t.page.codeBg));
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), t.dark ? 'dark' : 'light');
      // the diagram is drawn again with the theme's primaryColor
      await waitFill(page, mermaidThemeVariables(t, 'x').primaryColor);
      assert.equal(await page.locator('.mv-mermaid-error').count(), 1, 'the broken diagram still shows its error box');
      const err = await page.evaluate(() => {
        const box = document.querySelector('.mv-mermaid-error');
        const cs = getComputedStyle(box);
        return { bg: cs.backgroundColor, fg: cs.color };
      });
      assert.deepEqual(err, { bg: rgb(t.page.errorBg), fg: rgb(t.page.errorFg) });
      // the chosen theme is readable on screen: keep a picture of it
      await page.evaluate(async () => { await document.fonts.ready; scrollTo(0, 0); });
      for (const dir of shotDirs) {
        await mkdir(dir, { recursive: true });
        await page.screenshot({ path: join(dir, `${t.id}.png`), fullPage: true });
      }
    });
  }

  test('no leftover diagram containers pile up in <body> after many theme changes', async () => {
    assert.equal(await page.locator('body > [id^="mv-mermaid-"], body > [id^="dmv-mermaid-"]').count(), 0);
  });

  test('auto follows prefers-color-scheme live, and fixed themes ignore it', async () => {
    const gl = THEMES.find((t) => t.id === 'github-light');
    const gd = THEMES.find((t) => t.id === 'github-dark');
    await pickTheme(page, 'auto');
    await page.emulateMedia({ colorScheme: 'light' });
    await waitFill(page, mermaidThemeVariables(gl, 'x').primaryColor);
    assert.equal(await bodyBg(page), rgb(gl.page.bg));
    assert.equal(await keywordColor(page), rgb(gl.syntax.keyword));
    for (const dir of shotDirs) await page.screenshot({ path: join(dir, 'auto-light.png'), fullPage: true });
    await page.emulateMedia({ colorScheme: 'dark' });
    await waitFill(page, mermaidThemeVariables(gd, 'x').primaryColor);
    assert.equal(await bodyBg(page), rgb(gd.page.bg));
    assert.equal(await keywordColor(page), rgb(gd.syntax.keyword));
    for (const dir of shotDirs) await page.screenshot({ path: join(dir, 'auto-dark.png'), fullPage: true });
    // a fixed theme does not move with the system
    const dracula = THEMES.find((t) => t.id === 'dracula');
    await pickTheme(page, 'dracula');
    await waitFill(page, mermaidThemeVariables(dracula, 'x').primaryColor);
    await page.emulateMedia({ colorScheme: 'light' });
    await sleep(500);
    assert.equal(await bodyBg(page), rgb(dracula.page.bg));
    assert.equal(await nodeFill(page), rgb(mermaidThemeVariables(dracula, 'x').primaryColor));
    await page.emulateMedia({ colorScheme: 'dark' });
    await pickTheme(page, 'auto');
    await waitFill(page, mermaidThemeVariables(gd, 'x').primaryColor);
    await page.emulateMedia({ colorScheme: 'light' });
    await waitFill(page, mermaidThemeVariables(gl, 'x').primaryColor);
  });

  test('the diagram text stays inside its node in every theme (label fit)', async () => {
    for (const t of THEMES) {
      await pickTheme(page, t.id);
      await waitFill(page, mermaidThemeVariables(t, 'x').primaryColor);
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('.mv-mermaid g.node')].flatMap((n) => {
          const fo = n.querySelector('foreignObject');
          if (!fo) return [];
          const label = fo.firstElementChild;
          return label.scrollWidth > label.clientWidth + 1 ? [label.textContent] : [];
        }),
      );
      assert.deepEqual(bad, [], t.id);
    }
    await pickTheme(page, 'auto');
  });
});

describe('theme storage and sync', () => {
  before(resetStorage);
  after(resetStorage);

  test('the choice persists after a reload and is applied on the very first render', async () => {
    const dracula = THEMES.find((t) => t.id === 'dracula');
    const { page } = await open('/other.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.locator('.mv-theme span').innerText(), 'Theme', 'English label for an LTR document');
    await pickTheme(page, 'dracula');
    await page.waitForFunction(() => document.documentElement.dataset.mvTheme === 'dracula');
    const [sw] = context.serviceWorkers();
    assert.equal(await sw.evaluate(() => chrome.storage.local.get('mvTheme').then((v) => v.mvTheme)), 'dracula');
    // watch what happens while the next load builds the page
    await page.addInitScript(() => {
      window.__events = [];
      new MutationObserver((records) => {
        for (const r of records) {
          for (const n of r.addedNodes) {
            if (n.id === 'mv-early') window.__events.push(['early-style', n.textContent]);
            if (n.classList && n.classList.contains('mv-root')) window.__events.push(['root', document.documentElement.dataset.mvTheme]);
          }
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.reload();
    await page.waitForSelector('.mv-article h1');
    // no waiting: the very first rendered state is already the stored theme
    assert.equal(await bodyBg(page), rgb(dracula.page.bg));
    assert.equal(await page.locator('[data-action="theme"]').inputValue(), 'dracula');
    const events = await page.evaluate(() => window.__events);
    assert.equal(events[0][0], 'early-style', `events: ${JSON.stringify(events)}`);
    assert.match(events[0][1], new RegExp(`background:${dracula.page.bg}`));
    assert.deepEqual(events.find((e) => e[0] === 'root'), ['root', 'dracula']);
    await page.close();
  });

  test('a theme picked in one tab is applied live in another open tab, diagrams included', async () => {
    const nord = THEMES.find((t) => t.id === 'nord');
    const a = (await open('/sample.md')).page;
    const b = (await open('/sample.md')).page;
    for (const p of [a, b]) await p.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    assert.equal(await a.locator('[data-action="theme"]').inputValue(), 'dracula', 'stored choice from the previous test');
    await pickTheme(a, 'nord');
    await b.waitForFunction(() => document.documentElement.dataset.mvTheme === 'nord', null, { timeout: 5000 });
    assert.equal(await bodyBg(b), rgb(nord.page.bg));
    assert.equal(await b.locator('[data-action="theme"]').inputValue(), 'nord');
    assert.equal(await keywordColor(b), rgb(nord.syntax.keyword));
    await waitFill(b, mermaidThemeVariables(nord, 'x').primaryColor);
    // a new tab starts with it, too
    const c = (await open('/other.md')).page;
    await c.waitForSelector('.mv-article h1');
    assert.equal(await bodyBg(c), rgb(nord.page.bg));
    for (const p of [a, b, c]) await p.close();
  });
});

describe('theme and auto-refresh', () => {
  before(resetStorage);
  after(resetStorage);

  test('a refreshed document keeps the theme, its diagrams are drawn in it and the page does not flip back', async () => {
    const monokai = THEMES.find((t) => t.id === 'monokai');
    const fill = mermaidThemeVariables(monokai, 'x').primaryColor;
    const doc = (title) => `# ${title}\n\n\`\`\`js\nfunction f() { return 1; }\n\`\`\`\n\n\`\`\`mermaid\nflowchart LR\n  A[Start] --> B[End]\n\`\`\`\n`;
    live.set('/live-theme.md', doc('Theme one'));
    const { page } = await open('/live-theme.md');
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await pickTheme(page, 'monokai');
    await waitFill(page, fill);
    // record every frame's background during the refresh: it must never leave monokai
    await page.evaluate(() => {
      window.__bgs = new Set();
      const tick = () => { window.__bgs.add(getComputedStyle(document.body).backgroundColor); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    live.set('/live-theme.md', doc('Theme two'));
    await waitH1(page, 'Theme two', 3000);
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await waitFill(page, fill);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.mvTheme), 'monokai');
    assert.equal(await bodyBg(page), rgb(monokai.page.bg));
    assert.equal(await keywordColor(page), rgb(monokai.syntax.keyword));
    assert.equal(await page.locator('[data-action="theme"]').inputValue(), 'monokai');
    assert.deepEqual(await page.evaluate(() => [...window.__bgs]), [rgb(monokai.page.bg)]);
    await page.close();
  });
});

// ---------------------------------------------------------------------------------------------
// fonts

const BUNDLED = FONTS.filter((f) => f.family);
const fontShotDirs = [join(artifacts, 'fonts'), ...(process.env.MV_FONT_SHOT_DIR ? [process.env.MV_FONT_SHOT_DIR] : [])];
const pickFont = (page, id) => page.selectOption('[data-action="font"]', id);
const firstFamily = (page, selector) => page.evaluate((sel) => getComputedStyle(document.querySelector(sel)).fontFamily.split(',')[0].trim().replace(/^"|"$/g, ''), selector);
const PERSIAN_P = '.mv-article > p:first-of-type';
const CODE_COMMENT = '.mv-article pre code.language-js .hljs-comment';

/** The fonts the browser really used for an element, from the CDP platform-font report. */
async function platformFonts(page, selector) {
  const cdp = await context.newCDPSession(page);
  try {
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root: doc } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: doc.nodeId, selector });
    return (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
  } finally {
    await cdp.detach();
  }
}

/** Wait until the chosen font's file is loaded and the diagrams were drawn with it. */
async function settleFont(page, id) {
  const font = FONTS.find((f) => f.id === id);
  if (font.family) {
    await page.evaluate((family) => document.fonts.load(`16px "${family}"`, 'سلام'), font.family);
  }
  const marker = fontStack(id).split(',')[0].replace(/"/g, '');
  await page.waitForFunction(
    (m) => {
      const styles = [...document.querySelectorAll('.mv-mermaid svg style')];
      return styles.length > 0 && styles.every((st) => st.textContent.includes(m));
    },
    marker,
    { timeout: 15000 },
  );
  await page.evaluate(() => document.fonts.ready);
}

describe('fonts', () => {
  let page;

  before(async () => {
    await resetStorage();
    ({ page } = await open('/sample.md'));
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await page.waitForSelector('.mv-mermaid-error', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
  });
  after(async () => {
    await page?.close();
    await resetStorage();
  });

  test('every bundled font file is served from the extension', async () => {
    const [sw] = context.serviceWorkers();
    const extId = new URL(sw.url()).host;
    const results = await page.evaluate(
      ([id, files]) => Promise.all(files.map((f) => fetch(`chrome-extension://${id}/fonts/${f}`).then((r) => r.blob().then((b) => [f, r.status, b.size])))),
      [extId, BUNDLED.flatMap((f) => f.files.map((x) => x.file))],
    );
    assert.equal(results.length, BUNDLED.reduce((n, f) => n + f.files.length, 0));
    for (const [f, status, size] of results) assert.ok(status === 200 && size > 10000, `${f}: ${status} ${size}`);
  });

  test('the picker lists the fonts under their own names, labelled in Persian for an RTL document', async () => {
    const opts = await page.locator('[data-action="font"] option').evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
    assert.deepEqual(opts.map((o) => o[0]), FONTS.map((f) => f.id));
    assert.deepEqual(opts.map((o) => o[1]), Object.values(FONT_LABELS));
    assert.equal(await page.locator('.mv-font span').innerText(), 'فونت');
    assert.equal(await page.locator('[data-action="font"]').inputValue(), DEFAULT_FONT);
    assert.equal(await page.locator('.mv-theme span').innerText(), 'پوسته', 'the theme picker is still there');
  });

  for (const f of FONTS) {
    test(`${f.id}: Persian text uses it (computed font-family and the browser's real platform font), in code too`, async () => {
      await pickFont(page, f.id);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.mvFont), f.id);
      await settleFont(page, f.id);
      if (f.family) {
        assert.equal(await firstFamily(page, PERSIAN_P), f.family);
        assert.equal(await firstFamily(page, '.mv-article h1'), f.family);
        assert.match(await page.evaluate((sel) => getComputedStyle(document.querySelector(sel)).fontFamily, CODE_COMMENT), new RegExp(`^"${f.family} Code", `));
        for (const sel of [PERSIAN_P, '.mv-article h1', CODE_COMMENT]) {
          const fonts = await platformFonts(page, sel);
          assert.ok(
            fonts.some((x) => x.familyName.includes(f.match) && x.isCustomFont),
            `${f.id} ${sel}: platform fonts ${JSON.stringify(fonts)}`,
          );
        }
        assert.ok(await page.evaluate((fam) => [...document.fonts].some((x) => x.family.replaceAll('"', '') === fam && x.status === 'loaded'), f.family), `${f.family} is loaded`);
      } else {
        assert.equal(await firstFamily(page, PERSIAN_P), 'Tahoma');
        for (const sel of [PERSIAN_P, CODE_COMMENT]) {
          const fonts = await platformFonts(page, sel);
          assert.ok(fonts.length > 0 && fonts.every((x) => !x.isCustomFont), `system font: ${JSON.stringify(fonts)}`);
        }
      }
      // Latin code stays monospace in every font, and code is still ltr
      const code = await page.evaluate(() => {
        const c = document.querySelector('.mv-article pre code.language-js');
        const probe = document.createElement('span');
        probe.textContent = 'iiiiiiiiii';
        probe.style.whiteSpace = 'pre';
        c.append(probe);
        const narrow = probe.getBoundingClientRect().width;
        probe.textContent = 'MMMMMMMMMM';
        const wide = probe.getBoundingClientRect().width;
        probe.remove();
        return { dir: getComputedStyle(c).direction, narrow, wide };
      });
      assert.equal(code.dir, 'ltr');
      assert.ok(Math.abs(code.narrow - code.wide) < 0.5, `Latin letters in code are monospace (${code.narrow} vs ${code.wide})`);
      // a picture of the sample document in this font
      await page.evaluate(() => scrollTo(0, 0));
      for (const dir of fontShotDirs) {
        await mkdir(dir, { recursive: true });
        await page.screenshot({ path: join(dir, `${f.id}.png`), fullPage: true });
      }
    });
  }

  test('the toolbar and the document keep working in the last font (raw toggle)', async () => {
    await page.locator('.mv-btn[data-action="toggle-raw"]').click();
    assert.equal(await page.locator('.mv-raw').isVisible(), true);
    await page.locator('.mv-btn[data-action="toggle-raw"]').click();
    await pickFont(page, DEFAULT_FONT);
    await settleFont(page, DEFAULT_FONT);
  });
});

describe('mermaid label fit in every font', () => {
  let page;

  before(async () => {
    await resetStorage();
    ({ page } = await open('/mermaid-rtl.md'));
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
  });
  after(async () => {
    await page?.close();
    await resetStorage();
  });

  for (const f of FONTS) {
    test(`${f.id}: no node label is clipped or wider than its shape, and the diagram was drawn again`, async () => {
      await pickFont(page, f.id);
      await settleFont(page, f.id);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-mermaid')).direction), 'ltr');
      await assertLabelsFit(page);
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('.mv-mermaid g.node foreignObject')].flatMap((fo) => (fo.firstElementChild.scrollWidth > fo.firstElementChild.clientWidth + 1 ? [fo.textContent] : [])),
      );
      assert.deepEqual(bad, []);
      assert.equal(await page.locator('body > [id^="mv-mermaid-"], body > [id^="dmv-mermaid-"]').count(), 0, 'no leftover diagram containers');
    });
  }
});

describe('font storage and sync', () => {
  before(resetStorage);
  after(resetStorage);

  test('the choice persists after a reload and is applied on the very first render', async () => {
    const sahel = FONTS.find((f) => f.id === 'sahel');
    const { page } = await open('/other.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.locator('.mv-font span').innerText(), 'Font', 'English label for an LTR document');
    await pickFont(page, 'sahel');
    await page.waitForFunction(() => document.documentElement.dataset.mvFont === 'sahel');
    const [sw] = context.serviceWorkers();
    assert.equal(await sw.evaluate(() => chrome.storage.local.get('mvFont').then((v) => v.mvFont)), 'sahel');
    await page.addInitScript(() => {
      window.__events = [];
      new MutationObserver((records) => {
        for (const r of records) {
          for (const n of r.addedNodes) {
            if (n.classList && n.classList.contains('mv-root')) window.__events.push(['root', document.documentElement.dataset.mvFont]);
          }
        }
      }).observe(document, { childList: true, subtree: true });
      new MutationObserver(() => {
        if (document.documentElement.dataset.mvFont && !window.__fontAttrAt) window.__fontAttrAt = document.querySelector('.mv-root') ? 'after-root' : 'before-root';
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-mv-font'] });
    });
    await page.reload();
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.locator('[data-action="font"]').inputValue(), 'sahel');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.mvFont), 'sahel');
    const events = await page.evaluate(() => ({ events: window.__events, at: window.__fontAttrAt }));
    assert.deepEqual(events.events.find((e) => e[0] === 'root'), ['root', 'sahel'], 'the font was set before the viewer was built');
    assert.equal(events.at, 'before-root', 'early.js set data-mv-font before the first paint of the viewer');
    // the first Persian text of a new page is already in the stored font
    await page.evaluate(() => { document.querySelector('.mv-article').insertAdjacentHTML('beforeend', '<p dir="rtl" id="fa">سلام</p>'); });
    assert.equal(await firstFamily(page, '#fa'), sahel.family);
    await page.close();
  });

  test('a font picked in one tab is applied live in another open tab, diagrams included', async () => {
    const a = (await open('/sample.md')).page;
    const b = (await open('/sample.md')).page;
    for (const p of [a, b]) await p.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    assert.equal(await a.locator('[data-action="font"]').inputValue(), 'sahel', 'stored choice from the previous test');
    await pickFont(a, 'estedad');
    await b.waitForFunction(() => document.documentElement.dataset.mvFont === 'estedad', null, { timeout: 5000 });
    assert.equal(await b.locator('[data-action="font"]').inputValue(), 'estedad');
    await settleFont(b, 'estedad');
    assert.equal(await firstFamily(b, PERSIAN_P), 'Estedad MV');
    // a new tab starts with it, too
    const c = (await open('/other.md')).page;
    await c.waitForSelector('.mv-article h1');
    assert.equal(await c.evaluate(() => document.documentElement.dataset.mvFont), 'estedad');
    assert.equal(await c.locator('[data-action="font"]').inputValue(), 'estedad');
    for (const p of [a, b, c]) await p.close();
  });

  test('an unknown stored value falls back to the default font', async () => {
    const [sw] = context.serviceWorkers();
    await sw.evaluate(() => chrome.storage.local.set({ mvFont: 'iransans' }));
    const { page } = await open('/other.md');
    await page.waitForSelector('.mv-article h1');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.mvFont), DEFAULT_FONT);
    assert.equal(await page.locator('[data-action="font"]').inputValue(), DEFAULT_FONT);
    await page.close();
  });
});

describe('font and auto-refresh', () => {
  before(resetStorage);
  after(resetStorage);

  test('a refreshed document keeps the font, its diagrams are drawn in it and the page does not flip back', async () => {
    const doc = (title) => `# ${title}\n\nیک پاراگراف فارسی برای بررسی فونت.\n\n\`\`\`js\n// این یک توضیح فارسی است\nfunction f() { return 1; }\n\`\`\`\n\n\`\`\`mermaid\nflowchart LR\n  A[شروع] --> B[پایان]\n\`\`\`\n`;
    live.set('/live-font.md', doc('Font one'));
    const { page } = await open('/live-font.md');
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await pickFont(page, 'shabnam');
    await settleFont(page, 'shabnam');
    await page.evaluate(() => {
      window.__fams = new Set();
      const tick = () => {
        window.__fams.add(getComputedStyle(document.querySelector('.mv-article p')).fontFamily.split(',')[0]);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    live.set('/live-font.md', doc('Font two'));
    await waitH1(page, 'Font two', 3000);
    await page.waitForSelector('.mv-mermaid svg', { timeout: 30000 });
    await settleFont(page, 'shabnam');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.mvFont), 'shabnam');
    assert.equal(await firstFamily(page, '.mv-article p'), 'Shabnam MV');
    assert.equal(await page.locator('[data-action="font"]').inputValue(), 'shabnam');
    assert.deepEqual(await page.evaluate(() => [...window.__fams]), ['"Shabnam MV"']);
    const fonts = await platformFonts(page, '.mv-article p');
    assert.ok(fonts.some((x) => /Shabnam/.test(x.familyName) && x.isCustomFont), JSON.stringify(fonts));
    await page.close();
  });
});

// ---------------------------------------------------------------------------------------------
// editor page (toolbar icon -> editor.html)

describe('editor page', () => {
  const FA_DOC = '# عنوان آزمایشی\n\nاین یک پاراگراف فارسی است که باید راست‌چین نمایش داده شود.\n\n- مورد اول\n- مورد دوم\n';
  const EN_SAMPLE = [
    '# Meeting notes', '', 'A short paragraph with **bold** text and `inline code`.', '',
    '## Agenda', '', '- Review the roadmap', '- Fix the *toolbar*', '- Ship it', '',
    '```js', 'function add(a, b) {', '  return a + b;', '}', '```', '',
    '| Task | Owner |', '| --- | --- |', '| Docs | Sam |', '| Tests | Alex |', '',
    '```mermaid', 'flowchart LR', '  A[Write] --> B[Preview] --> C[Ship]', '```', '',
  ].join('\n');
  const editorBox = (page) => page.locator('textarea').boundingBox();
  const previewBox = (page) => page.locator('.mv-root').boundingBox();
  const preview = (page) => page.locator('.mv-root .mv-article');
  const longDoc = Array.from({ length: 120 }, (_, i) => `## Section ${i}\n\nParagraph number ${i} with some words in it.\n`).join('\n');

  let sw;
  let extId;
  let errors;
  const pages = [];

  // The real entry point: the toolbar icon click is the action's onClicked event.
  async function clickIcon() {
    const [page] = await Promise.all([
      context.waitForEvent('page', { timeout: 10000 }),
      sw.evaluate(() => chrome.action.onClicked.dispatch({})),
    ]);
    pages.push(page);
    page.on('pageerror', (e) => errors.push(`pageerror: ${e}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
    await page.waitForSelector('.mv-toolbar'); // exists once editor.js has built the page
    return page;
  }
  const newEditor = async (viewport) => {
    const page = await clickIcon();
    if (viewport) await page.setViewportSize(viewport);
    return page;
  };
  const type = async (page, text) => {
    await page.locator('textarea').click();
    await page.keyboard.insertText(text);
  };

  before(async () => {
    [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
    extId = new URL(sw.url()).host;
    errors = [];
    await resetStorage();
  });
  after(async () => {
    for (const p of pages) await p.close().catch(() => {});
    await resetStorage();
  });

  test('the manifest has an action without a popup and asks for no new permission', async () => {
    const manifest = JSON.parse(await readFile(join(dist, 'manifest.json'), 'utf8'));
    assert.ok(manifest.action, 'action is declared');
    assert.equal(manifest.action.default_popup, undefined, 'a popup would swallow the click');
    assert.equal(manifest.action.default_title, '__MSG_actionTitle__');
    assert.ok(manifest.action.default_icon['16'] && manifest.action.default_icon['128']);
    assert.deepEqual(manifest.permissions, ['scripting', 'storage']);
  });

  test('clicking the toolbar icon opens editor.html in a new tab', async () => {
    const page = await clickIcon();
    assert.equal(page.url(), `chrome-extension://${extId}/editor.html`);
    assert.equal(await page.title(), 'Markdown Editor');
    const ta = page.locator('textarea');
    assert.equal(await ta.getAttribute('spellcheck'), 'false');
    assert.equal(await ta.getAttribute('aria-label'), 'Markdown source');
    assert.match((await ta.getAttribute('placeholder')) || '', /Markdown/);
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'TEXTAREA', 'the text box has the focus');
    assert.equal(await page.locator('[data-action="toggle-raw"]').count(), 0, 'no Raw switch on the editor page');
    assert.equal(await page.locator('[data-action="toggle-refresh"]').count(), 0);
    assert.equal(await page.locator('[data-action="theme"]').count(), 1);
    assert.equal(await page.locator('[data-action="font"]').count(), 1);
    assert.equal(await preview(page).innerText(), '', 'empty text gives an empty preview');
  });

  test('typing Markdown with the real keyboard shows it rendered at once', async () => {
    const page = await newEditor();
    await page.locator('textarea').click();
    await page.keyboard.type('# Hello');
    // the heading exists from `# H` on and the last letter lands a frame later: wait for the whole text
    await page.waitForFunction(() => document.querySelector('.mv-root h1')?.textContent === 'Hello', null, { timeout: 1000 });
    await page.keyboard.type('\n\nSome *emphasis*');
    await page.waitForSelector('.mv-root em', { timeout: 1000 });
    assert.equal(await page.locator('.mv-root em').textContent(), 'emphasis');
  });

  test('fast typing ends on the latest text', async () => {
    const page = await newEditor();
    await page.locator('textarea').click();
    await page.keyboard.type('# Start\n\n', { delay: 0 });
    await page.keyboard.type('x'.repeat(300), { delay: 0 });
    await page.keyboard.type('\n\n# Final', { delay: 0 });
    await page.waitForFunction(() => document.querySelector('.mv-root h1:last-of-type')?.textContent === 'Final', null, { timeout: 3000 });
    assert.equal(await page.locator('.mv-root h1').count(), 2);
  });

  test('pasting Persian Markdown: the preview is rtl, the panes keep their sides, <html> is not flipped', async () => {
    const page = await newEditor();
    let how = 'clipboard';
    try {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']); // no origin: it is rejected for chrome-extension://
      await page.evaluate((t) => navigator.clipboard.writeText(t), FA_DOC);
      await page.locator('textarea').click();
      await page.keyboard.press('Control+V');
    } catch {
      how = 'insertText';
      await page.locator('textarea').click();
      await page.keyboard.insertText(FA_DOC);
    }
    await context.clearPermissions();
    console.log(`paste done through the ${how}`);
    await page.waitForSelector('.mv-root h1', { timeout: 2000 });
    assert.equal(await page.locator('textarea').inputValue(), FA_DOC, 'the whole text arrived');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.mv-root')).direction), 'rtl');
    assert.equal(await page.locator('.mv-root').getAttribute('dir'), 'rtl');
    const e = await editorBox(page);
    const p = await previewBox(page);
    assert.ok(e.x + e.width <= p.x + 1, `the editor stays on the left (${e.x}+${e.width} vs ${p.x})`);
    assert.equal(await page.evaluate(() => document.documentElement.dir), '', '<html> keeps its direction');
    assert.equal(await page.evaluate(() => document.body.dir), '');
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).direction), 'ltr');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('textarea')).unicodeBidi), 'plaintext');
    // the toolbar language does not flip with the text
    assert.equal(await page.locator('.mv-toolbar').getAttribute('dir'), 'ltr');
    assert.match(await page.locator('.mv-toolbar').innerText(), /Theme/);
  });

  test('the panes do not overlap, the toolbar does not cover the text box and the page does not scroll', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    await type(page, longDoc);
    await page.waitForSelector('.mv-root h2');
    const e = await editorBox(page);
    const p = await page.locator('.mv-pane-preview').boundingBox();
    const bar = await page.locator('.mv-toolbar').boundingBox();
    assert.ok(e.x + e.width <= p.x + 1, 'no horizontal overlap');
    assert.ok(Math.abs(e.width - p.width) <= 2, `50/50 split (${e.width} vs ${p.width})`);
    assert.ok(bar.y + bar.height <= e.y + 1, `toolbar (${bar.y}+${bar.height}) is above the text box (${e.y})`);
    assert.ok(bar.y + bar.height <= p.y + 1, 'toolbar is above the preview, too');
    assert.ok(e.y + e.height <= 800 + 1 && p.y + p.height <= 800 + 1, 'the panes fit the window');
    const scroll = await page.evaluate(() => ({
      y: document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight,
      x: document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth,
      bodyOverflow: getComputedStyle(document.body).overflow,
      bodyDisplay: getComputedStyle(document.body).display,
    }));
    assert.ok(scroll.y <= 0 && scroll.x <= 0, `the page itself does not scroll ${JSON.stringify(scroll)}`);
    assert.equal(scroll.bodyOverflow, 'hidden');
    assert.equal(scroll.bodyDisplay, 'block', 'body is not a flex/grid container (mermaid measures in it)');
    // each pane scrolls on its own
    const own = await page.evaluate(() => ({
      ta: document.querySelector('textarea').scrollHeight > document.querySelector('textarea').clientHeight,
      pv: (() => { const el = document.querySelector('.mv-pane-preview'); return el.scrollHeight > el.clientHeight; })(),
    }));
    assert.deepEqual(own, { ta: true, pv: true });
  });

  test('the table of contents is a dropdown that stays on screen and does not push the panes', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    await type(page, '# One\n\n## Two\n\n## Three\n');
    await page.waitForSelector('[data-action="toggle-toc"]');
    const before = await editorBox(page);
    await page.click('[data-action="toggle-toc"]');
    const toc = await page.locator('.mv-toc').boundingBox();
    assert.ok(toc.x >= 0 && toc.y >= 0 && toc.x + toc.width <= 1280 && toc.y + toc.height <= 800, JSON.stringify(toc));
    assert.deepEqual(await editorBox(page), before, 'opening the list does not move the text box');
    const bar = await page.locator('.mv-bar').boundingBox();
    assert.ok(toc.y >= bar.y + bar.height - 1, 'the dropdown is below the buttons');
    // a heading link scrolls the preview instead of leaving the page
    await page.locator('.mv-toc a', { hasText: 'Three' }).click();
    assert.equal(page.url(), `chrome-extension://${extId}/editor.html`);
    // the list follows the headings and keeps its open state
    await page.locator('textarea').fill('# One\n\n## Two\n\n## Thirty\n');
    await page.waitForSelector('.mv-toc a:has-text("Thirty")');
    assert.equal(await page.locator('.mv-toc').isVisible(), true);
  });

  test('a mermaid block gives an svg; a broken one the error box, and fixing it gives the svg', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    await type(page, '```mermaid\nflowchart LR\n  A[Start] --> B[End]\n```\n');
    await page.waitForSelector('.mv-root .mv-mermaid svg', { timeout: 30000 });
    // break it
    await page.locator('textarea').fill('```mermaid\nflowchart LR\n  A[Start] --> ((\n```\n');
    await page.waitForSelector('.mv-root .mv-mermaid-error', { timeout: 30000 });
    assert.equal(await page.locator('.mv-root .mv-mermaid svg').count(), 0);
    // fix it
    await page.locator('textarea').fill('```mermaid\nflowchart LR\n  A[Start] --> C[Fixed]\n```\n');
    await page.waitForSelector('.mv-root .mv-mermaid svg', { timeout: 30000 });
    assert.equal(await page.locator('.mv-root .mv-mermaid-error').count(), 0);
    assert.match(await page.locator('.mv-root .mv-mermaid svg').first().textContent(), /Fixed/);
    // mermaid's measuring node does not stay in <body>
    assert.equal(await page.evaluate(() => document.querySelectorAll('body > [id^="dmv-mermaid"], body > [id^="mv-mermaid"]').length), 0);
  });

  test('unsafe HTML does not run and leaves no handler or script behind', async () => {
    const page = await newEditor();
    const seen = errors.length;
    await type(page, [
      '<img src=x onerror="window.__pwned = 1">', '',
      '<script>window.__pwned = 2</script>', '',
      '<a href="javascript:window.__pwned = 3">click</a>', '',
      '<svg onload="window.__pwned = 4"><circle r="1"/></svg>', '',
      'Visible text', '',
    ].join('\n'));
    await page.waitForFunction(() => document.querySelector('.mv-root')?.textContent.includes('Visible text'), null, { timeout: 2000 });
    await sleep(500);
    assert.equal(await page.evaluate(() => window.__pwned), undefined);
    const html = await page.locator('.mv-root').innerHTML();
    assert.ok(!/onerror|onload|<script|javascript:/i.test(html), html);
    assert.equal(await page.evaluate(() => window.__pwned), undefined);
    // Chromium reports the handler attributes it meets while DOMPurify parses the text (the CSP
    // blocks them there too, nothing runs) and the unresolvable <img src=x>: these are expected here
    const expected = errors.splice(seen);
    assert.ok(expected.every((m) => /Executing inline event handler violates|Failed to load resource/.test(m)), expected.join('\n'));
  });

  test('an external link opens in a new tab; an in-page link scrolls the preview', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    await type(page, `[site](https://example.com/a) and <a href="https://example.org/b">raw</a> and [rel](other.md)\n\n[down](#last-heading)\n\n${longDoc}\n\n# Last heading\n`);
    await page.waitForSelector('.mv-root a[href="https://example.com/a"]');
    for (const href of ['https://example.com/a', 'https://example.org/b', 'other.md']) {
      const a = page.locator(`.mv-root a[href="${href}"]`);
      assert.equal(await a.getAttribute('target'), '_blank', href);
      assert.match((await a.getAttribute('rel')) || '', /noopener/);
      assert.match((await a.getAttribute('rel')) || '', /noreferrer/);
    }
    const inPage = page.locator('.mv-root a[href="#last-heading"]');
    assert.equal(await inPage.getAttribute('target'), null);
    const top = await page.evaluate(() => document.querySelector('.mv-pane-preview').scrollTop);
    await page.evaluate(() => { document.querySelector('.mv-pane-preview').scrollTop = 0; });
    await inPage.click();
    await page.waitForFunction(() => document.querySelector('.mv-pane-preview').scrollTop > 500, null, { timeout: 2000 });
    assert.equal(page.url(), `chrome-extension://${extId}/editor.html`);
    assert.notEqual(top, undefined);
    // clicking an external link opens a tab and leaves the editor where it is
    await page.locator('textarea').fill(`[local](${base}/other.md)`);
    await page.waitForSelector(`.mv-root a[href="${base}/other.md"]`);
    const [popup] = await Promise.all([
      context.waitForEvent('page', { timeout: 5000 }),
      page.locator('.mv-root a').click(),
    ]);
    assert.equal(popup.url().startsWith(`${base}/other.md`) || popup.url() === 'about:blank' || popup.url() === '', true, popup.url());
    await popup.close().catch(() => {});
    assert.equal(page.url(), `chrome-extension://${extId}/editor.html`);
  });

  test('links inside SVG (href and xlink:href) open in a new tab too, and an untagged link is caught on click', async () => {
    const page = await newEditor();
    await type(page, [
      `<svg width="140" height="30"><a href="${base}/one.md"><text x="5" y="20">one</text></a></svg>`, '',
      `<svg width="140" height="30" xmlns:xlink="http://www.w3.org/1999/xlink"><a xlink:href="${base}/two.md"><text x="5" y="20">two</text></a></svg>`, '',
    ].join('\n'));
    await page.waitForFunction(() => document.querySelectorAll('.mv-root svg a').length === 2, null, { timeout: 2000 });
    const attrs = await page.evaluate(() => [...document.querySelectorAll('.mv-root svg a')].map((a) => [a.getAttribute('target'), a.getAttribute('rel')]));
    assert.deepEqual(attrs, [['_blank', 'noopener noreferrer'], ['_blank', 'noopener noreferrer']]);
    // a link without the attributes (a diagram redrawn later) must not navigate the editor
    await page.evaluate(() => document.querySelectorAll('.mv-root svg a').forEach((a) => { a.removeAttribute('target'); a.removeAttribute('rel'); }));
    for (const name of ['one', 'two']) {
      const [popup] = await Promise.all([
        context.waitForEvent('page', { timeout: 5000 }),
        page.locator('.mv-root svg a', { hasText: name }).click(),
      ]);
      await popup.waitForURL(`${base}/${name}.md`, { timeout: 5000 });
      await popup.close();
      assert.equal(page.url(), `chrome-extension://${extId}/editor.html`);
      assert.equal(await page.locator('textarea').isVisible(), true);
    }
  });

  test('the theme picker recolours the page and the text box, and a second editor tab follows', async () => {
    const page = await newEditor();
    const other = await newEditor();
    const colours = (p) => p.evaluate(() => ({
      ta: getComputedStyle(document.querySelector('textarea')).backgroundColor,
      fg: getComputedStyle(document.querySelector('textarea')).color,
      page: getComputedStyle(document.querySelector('.mv-pane-preview')).backgroundColor,
      theme: document.documentElement.dataset.mvTheme,
    }));
    const was = await colours(page);
    await page.locator('[data-action="theme"]').selectOption('dracula');
    await page.waitForFunction(() => document.documentElement.dataset.mvTheme === 'dracula');
    const now = await colours(page);
    assert.notEqual(now.ta, was.ta);
    assert.equal(now.ta, now.page, 'both panes share the theme background');
    assert.notEqual(now.fg, now.ta, 'the text stays readable');
    await other.waitForFunction(() => document.documentElement.dataset.mvTheme === 'dracula', null, { timeout: 5000 });
    assert.equal(await other.locator('[data-action="theme"]').inputValue(), 'dracula');
    assert.deepEqual(await colours(other), now);
    await resetStorage();
  });

  test('a theme change redraws the diagrams', async () => {
    const page = await newEditor();
    await type(page, '```mermaid\nflowchart LR\n  A[Start] --> B[End]\n```\n');
    await page.waitForSelector('.mv-root .mv-mermaid svg', { timeout: 30000 });
    const fill = () => page.evaluate(() => getComputedStyle(document.querySelector('.mv-mermaid svg .node rect')).fill);
    const was = await fill();
    await page.locator('[data-action="theme"]').selectOption('dracula');
    await page.waitForFunction((w) => {
      const n = document.querySelector('.mv-mermaid svg .node rect');
      return n && getComputedStyle(n).fill !== w;
    }, was, { timeout: 15000 });
    await resetStorage();
  });

  test('the text survives a reload (per tab, in sessionStorage only)', async () => {
    const page = await newEditor();
    await type(page, '# Draft title\n\nunsaved words');
    await page.waitForSelector('.mv-root h1');
    await page.reload();
    await page.waitForSelector('.mv-root h1');
    assert.equal(await page.locator('textarea').inputValue(), '# Draft title\n\nunsaved words');
    assert.equal(await page.locator('.mv-root h1').textContent(), 'Draft title');
    const stored = await page.evaluate(() => ({ local: Object.keys(localStorage).length, session: Object.keys(sessionStorage).length }));
    assert.deepEqual(stored, { local: 0, session: 1 });
    assert.deepEqual(await sw.evaluate(() => chrome.storage.local.get(null).then((o) => Object.keys(o).filter((k) => !/^mv(Theme|Font)$/.test(k)))), [], 'nothing of the text goes to extension storage');
    // another tab starts empty
    const fresh = await newEditor();
    assert.equal(await fresh.locator('textarea').inputValue(), '');
  });

  test('long text: the preview scrolls along with the editor', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    await type(page, longDoc);
    await page.waitForSelector('.mv-root h2');
    const read = () => page.evaluate(() => {
      const ta = document.querySelector('textarea');
      const pv = document.querySelector('.mv-pane-preview');
      return { ratio: ta.scrollTop / (ta.scrollHeight - ta.clientHeight), pratio: pv.scrollTop / (pv.scrollHeight - pv.clientHeight), pv: pv.scrollTop };
    });
    await page.evaluate(() => { document.querySelector('textarea').scrollTop = 0; });
    await page.waitForFunction(() => document.querySelector('.mv-pane-preview').scrollTop === 0);
    await page.evaluate(() => { const t = document.querySelector('textarea'); t.scrollTop = (t.scrollHeight - t.clientHeight) / 2; });
    await page.waitForFunction(() => document.querySelector('.mv-pane-preview').scrollTop > 100, null, { timeout: 2000 });
    const mid = await read();
    assert.ok(Math.abs(mid.ratio - mid.pratio) < 0.02, JSON.stringify(mid));
    assert.ok(mid.ratio > 0.4 && mid.ratio < 0.6);
    await page.evaluate(() => { const t = document.querySelector('textarea'); t.scrollTop = t.scrollHeight; });
    await page.waitForFunction(() => { const pv = document.querySelector('.mv-pane-preview'); return pv.scrollTop >= pv.scrollHeight - pv.clientHeight - 2; }, null, { timeout: 2000 });
    // typing at the end keeps the preview near the end after the swap
    await page.locator('textarea').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\n\n# The very end');
    await page.waitForFunction(() => document.querySelector('.mv-root h1')?.textContent === 'The very end', null, { timeout: 2000 });
    const end = await read();
    assert.ok(end.pratio > 0.98, JSON.stringify(end));
  });

  test('when the text fits, the preview keeps its own scroll position', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    // a short source (the text box does not scroll) with tall output (the preview does)
    const short = Array.from({ length: 20 }, (_, i) => `# H${i}`).join('\n');
    await page.locator('textarea').fill(short);
    await page.waitForFunction(() => document.querySelectorAll('.mv-root h1').length === 20);
    const overflow = await page.evaluate(() => {
      const ta = document.querySelector('textarea');
      const pv = document.querySelector('.mv-pane-preview');
      return { editor: ta.scrollHeight - ta.clientHeight, preview: pv.scrollHeight - pv.clientHeight };
    });
    assert.ok(overflow.editor <= 0 && overflow.preview > 400, JSON.stringify(overflow));
    const at = await page.evaluate(() => { const pv = document.querySelector('.mv-pane-preview'); pv.scrollTop = 300; return pv.scrollTop; });
    assert.equal(at, 300);
    await page.locator('textarea').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('x');
    await page.waitForFunction(() => document.querySelectorAll('.mv-root h1')[19].textContent === 'H19x');
    assert.equal(await page.evaluate(() => document.querySelector('.mv-pane-preview').scrollTop), 300, 'the preview stayed where the reader left it');
  });

  test('when mermaid cannot be loaded the diagram shows an error, the preview keeps working and a later pass retries', async () => {
    const file = join(dist, 'vendor', 'mermaid.min.js');
    const hidden = file + '.hidden';
    const page = await newEditor();
    await rename(file, hidden);
    try {
      await type(page, '```mermaid\nflowchart LR\n  A --> B\n```\n');
      await page.waitForSelector('.mv-root .mv-mermaid-error', { timeout: 10000 });
      assert.equal(await page.locator('.mv-root .mv-mermaid svg').count(), 0);
      await page.keyboard.type('\n# Still alive');
      await page.waitForFunction(() => document.querySelector('.mv-root h1')?.textContent === 'Still alive', null, { timeout: 3000 });
    } finally {
      await rename(hidden, file);
    }
    await page.keyboard.type('!');
    await page.waitForSelector('.mv-root .mv-mermaid svg', { timeout: 30000 });
    assert.equal(await page.locator('.mv-root .mv-mermaid-error').count(), 0);
    // the expected load failure is logged by the browser: not an editor error
    errors.splice(0, errors.length, ...errors.filter((m) => !/Failed to load resource/.test(m)));
  });

  // A document of many blocks, each with a distinct text, for the tests that watch what a pass touches.
  const sections = (n) => Array.from({ length: n }, (_, i) => `## Section ${i}\n\nParagraph ${i} with **bold** text.\n`).join('\n');

  test('a pass leaves the blocks it did not change in place (typing at the end, then in the middle)', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    const text = sections(80);
    await page.locator('textarea').fill(text);
    await page.waitForFunction(() => document.querySelectorAll('.mv-root h2').length === 80);
    await page.evaluate(() => {
      const hs = document.querySelectorAll('.mv-root h2');
      const ps = document.querySelectorAll('.mv-root p');
      hs[0].__mark = 'first'; hs[40].__mark = 'middle'; hs[79].__mark = 'last'; ps[79].__mark = 'lastp';
      window.__article = document.querySelector('.mv-root .mv-article');
    });
    // typing at the very end changes only the last paragraph
    await page.locator('textarea').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('Z');
    await page.waitForFunction(() => document.querySelectorAll('.mv-root p')[79].textContent.endsWith('Z'));
    const afterEnd = await page.evaluate(() => ({
      first: document.querySelectorAll('.mv-root h2')[0].__mark,
      middle: document.querySelectorAll('.mv-root h2')[40].__mark,
      last: document.querySelectorAll('.mv-root h2')[79].__mark,
      sameArticle: document.querySelector('.mv-root .mv-article') === window.__article,
    }));
    assert.deepEqual(afterEnd, { first: 'first', middle: 'middle', last: 'last', sameArticle: true });
    // editing the middle keeps the blocks before and after it
    await page.evaluate((at) => {
      const ta = document.querySelector('textarea');
      ta.focus();
      ta.setSelectionRange(at, at);
    }, text.indexOf('Paragraph 40') + 'Paragraph 40'.length);
    await page.keyboard.type('Q');
    await page.waitForFunction(() => document.querySelectorAll('.mv-root p')[40].textContent.startsWith('Paragraph 40Q'));
    const afterMiddle = await page.evaluate(() => ({
      first: document.querySelectorAll('.mv-root h2')[0].__mark,
      last: document.querySelectorAll('.mv-root h2')[79].__mark,
      lastp: document.querySelectorAll('.mv-root p')[79].__mark,
    }));
    assert.deepEqual(afterMiddle, { first: 'first', last: 'last', lastp: undefined }, 'the last paragraph was rebuilt by the earlier edit, the rest stays');
    // the preview still equals a from-scratch render of the text
    assert.equal(await page.locator('.mv-root h2').count(), 80);
  });

  test('a burst of inputs on a large document ends on the latest text with far fewer passes', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    await page.locator('textarea').fill(sections(300));
    await page.waitForFunction(() => document.querySelectorAll('.mv-root h2').length === 300);
    // one mutation callback per pass that changed something
    await page.evaluate(() => {
      window.__passes = 0;
      new MutationObserver(() => { window.__passes += 1; }).observe(document.querySelector('.mv-root'), { subtree: true, childList: true, characterData: true, attributes: true });
    });
    const inputs = await page.evaluate(async (base) => {
      const ta = document.querySelector('textarea');
      let n = 0;
      // 30 inputs in one task, then 30 more, each in a task of its own
      for (let i = 0; i < 30; i++, n++) { ta.value = `${base}\n\nBurst ${n}`; ta.dispatchEvent(new Event('input', { bubbles: true })); }
      for (let i = 0; i < 30; i++, n++) {
        await new Promise((r) => setTimeout(r, 0));
        ta.value = `${base}\n\nBurst ${n}`;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return n;
    }, sections(300));
    assert.equal(inputs, 60);
    await page.waitForFunction(() => [...document.querySelectorAll('.mv-root p')].pop().textContent === 'Burst 59', null, { timeout: 5000 });
    await sleep(600); // nothing is left over
    const passes = await page.evaluate(() => window.__passes);
    assert.ok(passes >= 1, 'it did render');
    assert.ok(passes <= 15, `${passes} passes for 60 inputs`);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.mv-root p')].pop().textContent), 'Burst 59');
    assert.equal(await page.locator('.mv-root h2').count(), 300);
  });

  test('a theme change right after an edit leaves every diagram in the new colours', async () => {
    const page = await newEditor({ width: 1280, height: 800 });
    const diagrams = '```mermaid\nflowchart LR\n  A[One] --> B[Two]\n```\n\n```mermaid\nflowchart TD\n  C[Three] --> D[Four]\n```\n\n';
    await page.locator('textarea').fill(`${diagrams}end`);
    await page.waitForFunction(() => document.querySelectorAll('.mv-mermaid svg').length === 2, null, { timeout: 30000 });
    const fills = () => page.evaluate(() => [...document.querySelectorAll('.mv-mermaid')].map((d) => getComputedStyle(d.querySelector('svg .node rect')).fill));
    const old = await fills();
    assert.equal(old[0], old[1]);
    await page.locator('textarea').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('!');
    await page.locator('[data-action="theme"]').selectOption('dracula'); // while the pass for "!" may still be running
    await page.waitForFunction((was) => {
      const f = [...document.querySelectorAll('.mv-mermaid')].map((d) => d.querySelector('svg .node rect') && getComputedStyle(d.querySelector('svg .node rect')).fill);
      return f.length === 2 && f.every((x) => x && x !== was);
    }, old[0], { timeout: 30000 });
    // and a later edit does not bring the old colours back
    await page.locator('textarea').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('?');
    await page.waitForFunction(() => document.querySelector('.mv-article > p:last-child')?.textContent === 'end!?');
    await sleep(500);
    const now = await fills();
    assert.ok(now.every((x) => x === now[0] && x !== old[0]), JSON.stringify({ old, now }));
    await resetStorage();
  });

  test('deleting all the text empties the preview, and a draft typed just before a reload is kept whole', async () => {
    const page = await newEditor();
    await page.locator('textarea').fill(`# One\n\n${sections(5)}`);
    await page.waitForSelector('.mv-root h1');
    await page.locator('textarea').fill('');
    await page.waitForFunction(() => document.querySelector('.mv-root .mv-article').childNodes.length === 0, null, { timeout: 2000 });
    assert.equal(await page.locator('[data-action="toggle-toc"]').count(), 0, 'the contents list is gone as well');
    // keystrokes right before a reload are not lost, even if their pass has not run
    await page.locator('textarea').click();
    await page.keyboard.type('# last words');
    await page.reload();
    await page.waitForSelector('.mv-toolbar');
    assert.equal(await page.locator('textarea').inputValue(), '# last words');
    await page.waitForSelector('.mv-root h1');
  });

  test('no page error and no CSP violation in any editor tab', async () => {
    assert.deepEqual(errors, []);
  });

  test('screenshots: English and Persian samples at 1280x800', async () => {
    await mkdir(artifacts, { recursive: true });
    const en = await newEditor({ width: 1280, height: 800 });
    await en.locator('textarea').fill(EN_SAMPLE);
    await en.waitForSelector('.mv-root .mv-mermaid svg', { timeout: 30000 });
    await en.evaluate(() => document.fonts.ready);
    await en.screenshot({ path: join(artifacts, 'editor-en.png') });
    const fa = await newEditor({ width: 1280, height: 800 });
    await fa.locator('textarea').fill([
      '# یادداشت جلسه', '', 'این یک **پاراگراف فارسی** است با `کد درون‌خطی` و یک [پیوند](https://example.com).', '',
      '## دستور کار', '', '- بررسی نقشهٔ راه', '- رفع اشکال نوار ابزار', '- انتشار نسخهٔ جدید', '',
      '```bash', 'npm run build', '```', '',
      '| کار | مسئول |', '| --- | --- |', '| مستندات | سارا |', '| آزمون‌ها | علی |', '',
      '```mermaid', 'flowchart LR', '  A[نوشتن] --> B[پیش‌نمایش] --> C[انتشار]', '```', '',
    ].join('\n'));
    await fa.waitForSelector('.mv-root .mv-mermaid svg', { timeout: 30000 });
    await fa.evaluate(() => document.fonts.ready);
    await fa.screenshot({ path: join(artifacts, 'editor-fa.png') });
    assert.equal(await fa.locator('.mv-root').getAttribute('dir'), 'rtl');
    assert.deepEqual(errors, []);
  });
});
