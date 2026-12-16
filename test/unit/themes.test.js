import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  THEMES,
  THEME_IDS,
  DEFAULT_THEME,
  PAGE_KEYS,
  SYNTAX_KEYS,
  isThemeId,
  resolveTheme,
  contrastRatio,
  mermaidThemeVariables,
  themeCss,
} from '../../src/themes.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const EXPECTED = ['auto', 'github-light', 'github-dark', 'one-dark-pro', 'dracula', 'monokai', 'solarized-light', 'solarized-dark', 'nord', 'tokyo-night'];

describe('theme table', () => {
  test('lists the required themes in order, auto first and default', () => {
    assert.deepEqual(THEME_IDS, EXPECTED);
    assert.equal(DEFAULT_THEME, 'auto');
    assert.deepEqual(THEMES.map((t) => t.id), EXPECTED.slice(1));
  });

  test('isThemeId accepts only known ids', () => {
    for (const id of EXPECTED) assert.equal(isThemeId(id), true, id);
    for (const bad of ['', 'Dracula', 'x', null, undefined, 3, '__proto__']) assert.equal(isThemeId(bad), false, String(bad));
  });

  test('every theme has every page and syntax key, all valid hex colours, and no extras', () => {
    for (const t of THEMES) {
      assert.equal(typeof t.label, 'string', t.id);
      assert.equal(typeof t.dark, 'boolean', t.id);
      assert.deepEqual(Object.keys(t.page).sort(), [...PAGE_KEYS].sort(), `${t.id} page keys`);
      assert.deepEqual(Object.keys(t.syntax).sort(), [...SYNTAX_KEYS].sort(), `${t.id} syntax keys`);
      for (const [k, v] of [...Object.entries(t.page), ...Object.entries(t.syntax)]) {
        assert.match(v, HEX, `${t.id}.${k} = ${v}`);
      }
    }
  });

  test('the required syntax tokens exist', () => {
    for (const k of ['keyword', 'string', 'number', 'comment', 'title', 'type', 'builtIn', 'attr', 'variable', 'literal', 'meta', 'regexp', 'symbol', 'deletion', 'addition']) {
      assert.ok(SYNTAX_KEYS.includes(k), k);
    }
  });

  test('resolveTheme maps auto to github light/dark and passes concrete ids through', () => {
    assert.equal(resolveTheme('auto', false).id, 'github-light');
    assert.equal(resolveTheme('auto', true).id, 'github-dark');
    assert.equal(resolveTheme('dracula', false).id, 'dracula');
    assert.equal(resolveTheme('nonsense', true).id, 'github-dark', 'unknown ids fall back to auto');
  });
});

describe('contrast helper', () => {
  test('matches the WCAG reference values', () => {
    assert.equal(contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(contrastRatio('#ffffff', '#ffffff'), 1);
    assert.ok(Math.abs(contrastRatio('#777777', '#ffffff') - 4.48) < 0.01);
    assert.ok(Math.abs(contrastRatio('#767676', '#ffffff') - 4.54) < 0.01);
  });

  test('a translucent foreground is blended over the background first', () => {
    // 0x80/255 black over white is #7f7f7f
    assert.equal(contrastRatio('#00000080', '#ffffff'), contrastRatio('#7f7f7f', '#ffffff'));
    assert.ok(Math.abs(contrastRatio('#00000080', '#ffffff') - 4.0) < 0.05);
  });
});

describe('contrast of every theme', () => {
  for (const t of THEMES) {
    const { page: p, syntax: s } = t;
    test(`${t.id}: body text, muted text, quotes and links are at least 4.5:1 on the page background`, () => {
      for (const k of ['fg', 'muted', 'quote', 'link']) {
        const r = contrastRatio(p[k], p.bg);
        assert.ok(r >= 4.5, `${t.id} ${k} ${p[k]} on ${p.bg} is ${r.toFixed(2)}`);
      }
    });
    test(`${t.id}: toolbar text and the error box are at least 4.5:1`, () => {
      assert.ok(contrastRatio(p.fg, p.panel) >= 4.5, 'toolbar');
      assert.ok(contrastRatio(p.accent, p.panel) >= 3, 'toolbar accent');
      assert.ok(contrastRatio(p.errorFg, p.errorBg) >= 4.5, 'error box');
    });
    test(`${t.id}: inline code text is at least 4.5:1 on its background`, () => {
      const bg = blend(p.inlineCodeBg, p.bg);
      assert.ok(contrastRatio(p.fg, bg) >= 4.5, `fg on inline code ${bg}`);
    });
    test(`${t.id}: code text is at least 4.5:1 and comments at least 3:1 on the code background`, () => {
      assert.ok(contrastRatio(s.fg, p.codeBg) >= 4.5, `code text ${contrastRatio(s.fg, p.codeBg).toFixed(2)}`);
      assert.ok(contrastRatio(s.comment, p.codeBg) >= 3, `comment ${s.comment} on ${p.codeBg} is ${contrastRatio(s.comment, p.codeBg).toFixed(2)}`);
    });
    test(`${t.id}: every syntax colour is at least 3:1 on the code background`, () => {
      for (const [k, v] of Object.entries(s)) {
        const r = contrastRatio(v, p.codeBg);
        assert.ok(r >= 3, `${t.id} ${k} ${v} on ${p.codeBg} is ${r.toFixed(2)}`);
      }
    });
  }
});

// Opaque result of painting `top` (hex, optional alpha) over `bottom`.
function blend(top, bottom) {
  const n = (h, i) => parseInt(h.slice(i, i + 2), 16);
  const a = top.length === 9 ? n(top, 7) / 255 : 1;
  const out = [1, 3, 5].map((i) => Math.round(n(top, i) * a + n(bottom, i) * (1 - a)));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('');
}

describe('mermaid theme variables', () => {
  const REQUIRED = ['primaryColor', 'primaryTextColor', 'primaryBorderColor', 'lineColor', 'secondaryColor', 'tertiaryColor', 'background', 'mainBkg', 'nodeBorder', 'clusterBkg', 'edgeLabelBackground', 'fontFamily'];

  test('has every required variable, as parseable hex colours', () => {
    for (const t of THEMES) {
      const v = mermaidThemeVariables(t, 'Vazirmatn');
      for (const k of REQUIRED) assert.ok(v[k], `${t.id} ${k}`);
      for (const k of REQUIRED.filter((x) => x !== 'fontFamily')) assert.match(v[k], /^#[0-9a-f]{6}$/i, `${t.id} ${k} = ${v[k]}`);
      assert.equal(v.fontFamily, 'Vazirmatn');
      assert.equal(v.darkMode, t.dark);
    }
  });

  test('maps palette entries to the diagram colours', () => {
    for (const t of THEMES) {
      const v = mermaidThemeVariables(t, 'x');
      assert.equal(v.background, t.page.bg, `${t.id} background`);
      assert.equal(v.edgeLabelBackground, t.page.bg, `${t.id} edgeLabelBackground`);
      assert.equal(v.primaryTextColor, t.page.fg, `${t.id} primaryTextColor`);
      assert.equal(v.primaryBorderColor, t.page.accent, `${t.id} primaryBorderColor`);
      assert.equal(v.clusterBkg, t.page.codeBg, `${t.id} clusterBkg`);
      assert.equal(v.mainBkg, v.primaryColor, `${t.id} mainBkg`);
      assert.equal(v.nodeBorder, v.primaryBorderColor, `${t.id} nodeBorder`);
    }
  });

  test('diagrams are readable: text on every node fill is 4.5:1, lines and borders 3:1 on the page', () => {
    for (const t of THEMES) {
      const v = mermaidThemeVariables(t, 'x');
      for (const k of ['primaryColor', 'secondaryColor', 'tertiaryColor', 'clusterBkg']) {
        const r = contrastRatio(v.primaryTextColor, v[k]);
        assert.ok(r >= 4.5, `${t.id} text on ${k} ${v[k]} is ${r.toFixed(2)}`);
      }
      assert.ok(contrastRatio(v.lineColor, v.background) >= 3, `${t.id} line ${contrastRatio(v.lineColor, v.background).toFixed(2)}`);
      assert.ok(contrastRatio(v.primaryBorderColor, v.background) >= 3, `${t.id} border`);
      assert.ok(contrastRatio(v.primaryTextColor, v.edgeLabelBackground) >= 4.5, `${t.id} edge label`);
    }
  });

  test('themes differ from each other', () => {
    const fills = new Set(THEMES.map((t) => mermaidThemeVariables(t, 'x').primaryColor));
    assert.equal(fills.size, THEMES.length);
  });
});

describe('generated css', () => {
  const css = themeCss();

  test('has a [data-mv-theme] block for every theme with all its variables', () => {
    for (const t of THEMES) {
      const m = new RegExp(`\\[data-mv-theme="${t.id}"\\]\\s*\\{([^}]*)\\}`).exec(css);
      assert.ok(m, `block for ${t.id}`);
      assert.match(m[1], new RegExp(`--mv-bg:\\s*${t.page.bg}`), `${t.id} bg`);
      assert.match(m[1], new RegExp(`--mv-hl-keyword:\\s*${t.syntax.keyword}`), `${t.id} keyword`);
      assert.match(m[1], new RegExp(`color-scheme:\\s*${t.dark ? 'dark' : 'light'}`), `${t.id} color-scheme`);
    }
  });

  test('auto follows prefers-color-scheme: github light by default, github dark in the dark media query', () => {
    const gl = THEMES.find((t) => t.id === 'github-light');
    const gd = THEMES.find((t) => t.id === 'github-dark');
    const base = /(?:^|\})\s*:root,\s*\[data-mv-theme="auto"\]\s*\{([^}]*)\}/.exec(css);
    assert.ok(base, 'light base block');
    assert.match(base[1], new RegExp(`--mv-bg:\\s*${gl.page.bg}`));
    const media = /@media \(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-mv-theme\]\),\s*\[data-mv-theme="auto"\]\s*\{([^}]*)\}\s*\}/.exec(css);
    assert.ok(media, 'dark media block');
    assert.match(media[1], new RegExp(`--mv-bg:\\s*${gd.page.bg}`));
  });

  test('every --mv-* variable that style.css reads is defined by the theme css', () => {
    const style = readFileSync(join(root, 'src', 'style.css'), 'utf8');
    const defined = new Set([...css.matchAll(/(--mv-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    for (const own of style.matchAll(/(--mv-[a-z0-9-]+)\s*:/g)) defined.add(own[1]);
    const used = new Set([...style.matchAll(/var\((--mv-[a-z0-9-]+)/g)].map((m) => m[1]));
    for (const v of used) assert.ok(defined.has(v), `${v} is used but never defined`);
  });
});
