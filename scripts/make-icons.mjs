// Regenerate assets/icons/*.png from assets/icon.svg using the system Chromium.
// Not part of the normal build; the PNGs are committed.
import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svg = await readFile(join(root, 'assets', 'icon.svg'), 'utf8');
await mkdir(join(root, 'assets', 'icons'), { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const size of [16, 32, 48, 128]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await writeFile(join(root, 'assets', 'icons', `icon${size}.png`), await page.screenshot({ omitBackground: true }));
  await page.close();
}
await browser.close();
