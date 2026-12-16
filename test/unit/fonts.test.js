import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_FONT, FONTS, FONT_IDS, FONT_LABELS, FONT_BASE_MARKER, fontById, fontCss, fontStack, isFontId } from '../../src/fonts.js';
import { FONT_SOURCES } from '../../scripts/font-sources.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const nm = (parts) => join(root, 'node_modules', ...parts);
const EXPECTED = ['vazirmatn', 'sahel', 'samim', 'shabnam', 'tanha', 'estedad', 'noto-naskh-arabic', 'noto-sans-arabic', 'system'];

describe('font table', () => {
  test('lists the fonts in order, Vazirmatn first and default, system last', () => {
    assert.deepEqual(FONT_IDS, EXPECTED);
    assert.equal(DEFAULT_FONT, 'vazirmatn');
  });

  test('every entry is complete', () => {
    for (const f of FONTS) {
      assert.ok(f.label && typeof f.label === 'string', `${f.id}: label`);
      assert.equal(FONT_LABELS[f.id], f.label);
      if (f.id === 'system') {
        assert.equal(f.family, null);
        assert.deepEqual(f.files, []);
        assert.match(f.fallback, /Tahoma.*Segoe UI/);
        continue;
      }
      assert.match(f.family, /^[A-Za-z ]+ MV$/, `${f.id}: family`);
      assert.ok(f.match, `${f.id}: platform font name`);
      assert.ok(f.files.length >= 1, `${f.id}: at least one file`);
      for (const { file, weight } of f.files) {
        assert.match(file, /\.woff2$/, `${f.id}: ${file}`);
        assert.match(weight, /^\d{3}( \d{3})?$/, `${f.id}: ${file} weight`);
      }
    }
    assert.equal(new Set(FONTS.map((f) => f.family)).size, FONTS.length, 'families are unique');
    assert.equal(new Set(FONTS.flatMap((f) => f.files.map((x) => x.file))).size, FONTS.reduce((n, f) => n + f.files.length, 0), 'file names are unique');
  });

  test('labels are the font names themselves: Persian for Persian-named fonts', () => {
    assert.equal(FONT_LABELS.vazirmatn, 'وزیرمتن');
    assert.equal(FONT_LABELS['noto-naskh-arabic'], 'Noto Naskh Arabic');
  });

  test('isFontId accepts only known ids; fontById falls back to the default', () => {
    for (const id of EXPECTED) assert.equal(isFontId(id), true, id);
    for (const bad of ['', 'Sahel', 'iransans', 'yekan', null, undefined, 3, '__proto__']) assert.equal(isFontId(bad), false, String(bad));
    assert.equal(fontById('nope').id, DEFAULT_FONT);
  });

  test('no commercial font is offered', () => {
    for (const id of FONT_IDS) assert.doesNotMatch(id, /iran|yekan|sans-web|dana|koodak/i);
  });
});

describe('font files', () => {
  test('the build sources describe exactly the table', () => {
    assert.deepEqual(Object.keys(FONT_SOURCES).sort(), FONTS.filter((f) => f.files.length).map((f) => f.id).sort());
    for (const f of FONTS.filter((x) => x.files.length)) {
      assert.deepEqual(Object.keys(FONT_SOURCES[f.id].files).sort(), f.files.map((x) => x.file).sort(), f.id);
    }
  });

  test('every referenced file and licence exists in node_modules and is a real woff2', () => {
    let bytes = 0;
    for (const [id, src] of Object.entries(FONT_SOURCES)) {
      assert.ok(existsSync(nm(src.licenseFile)), `${id}: licence file ${src.licenseFile.join('/')}`);
      assert.match(readFileSync(nm(src.licenseFile), 'utf8'), /Open Font License|public domain|Apache/i, `${id}: free licence text`);
      assert.match(src.license, /OFL|public domain|Apache/i, `${id}: licence name`);
      for (const [out, parts] of Object.entries(src.files)) {
        const file = nm(parts);
        assert.ok(existsSync(file), `${id}: ${out} -> ${parts.join('/')}`);
        assert.equal(readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', `${id}: ${out} is woff2`);
        bytes += statSync(file).size;
      }
    }
    assert.ok(bytes < 800 * 1024, `bundled font files stay small (${bytes} bytes)`);
  });

  test('the manifest makes every font file web-accessible', () => {
    const manifest = JSON.parse(readFileSync(join(root, 'src', 'manifest.json'), 'utf8'));
    const patterns = manifest.web_accessible_resources.flatMap((r) => r.resources);
    const covers = (path) => patterns.some((p) => new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`).test(path));
    for (const f of FONTS) for (const { file } of f.files) assert.ok(covers(`fonts/${file}`), file);
  });
});

describe('fontCss', () => {
  const css = fontCss();

  test('declares each file twice: plain and an Arabic-range Code variant', () => {
    for (const f of FONTS) {
      for (const { file, weight } of f.files) {
        const url = `url("${FONT_BASE_MARKER}${file}")`;
        assert.equal(css.split(url).length - 1, 2, `${file} is declared by two faces`);
        assert.ok(css.includes(`font-family:"${f.family}";src:${url} format("woff2");font-weight:${weight};`), `${file} plain face`);
        assert.match(css, new RegExp(`font-family:"${f.family} Code";src:${url.replace(/[()]/g, '\\$&')}[^}]*unicode-range:U\\+0600-06FF`), `${file} code face`);
      }
    }
  });

  test('the system font has no @font-face and no Persian font in code', () => {
    assert.doesNotMatch(css, /font-family:"system|font-family:"MV No/i);
    assert.match(css, /\[data-mv-font="system"\]\{--mv-fa:Tahoma, "Segoe UI";--mv-fa-code:"MV No Code Font"\}/);
  });

  test('each font sets its custom properties, the default on :root', () => {
    assert.match(css, /:root\{--mv-fa:"Vazirmatn MV";--mv-fa-code:"Vazirmatn MV Code"\}/);
    for (const f of FONTS.filter((x) => x.id !== DEFAULT_FONT && x.family)) {
      assert.ok(css.includes(`[data-mv-font="${f.id}"]{--mv-fa:"${f.family}";--mv-fa-code:"${f.family} Code"}`), f.id);
    }
  });

  test('fontStack names the chosen family first and keeps usable fallbacks', () => {
    assert.match(fontStack('sahel'), /^"Sahel MV", "Segoe UI"/);
    assert.match(fontStack('system'), /^Tahoma, "Segoe UI", "Segoe UI"/);
    assert.match(fontStack('unknown'), /^"Vazirmatn MV"/);
  });
});
