import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = join(root, 'dist');
const fixtures = join(root, 'test', 'fixtures');
const artifacts = join(root, 'test', 'artifacts');
const CHROMIUM = process.env.CHROMIUM || '/usr/bin/chromium';

let server;
let base;
let context;
let userDataDir;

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
  await context?.close();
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
  });

  test('screenshot', async () => {
    await mkdir(artifacts, { recursive: true });
    await page.locator('.mv-mermaid').screenshot({ path: join(artifacts, 'mermaid-rtl.png') });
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
