// Mermaid glue: lazily loads vendor/mermaid.min.js (via the service worker), renders every
// .mv-mermaid block with the colours of the active viewer theme (mermaid's `base` theme plus
// themeVariables derived from the theme palette) and the chosen Persian font, and re-renders
// when the theme or the font changes (label sizes depend on the font).

import { DEFAULT_FONT, fontById, fontStack, isFontId } from './fonts.js';
import { DEFAULT_THEME, isThemeId, mermaidThemeVariables, resolveTheme } from './themes.js';

let loading = null;

function ensureMermaid() {
  if (globalThis.mermaid) return Promise.resolve(globalThis.mermaid);
  if (!loading) {
    loading = chrome.runtime
      .sendMessage({ type: 'mv-load-mermaid' })
      .then((res) => {
        if (!res || !res.ok) throw new Error((res && res.error) || 'could not load mermaid');
        if (!globalThis.mermaid) throw new Error('mermaid did not initialise');
        return globalThis.mermaid;
      })
      .catch((err) => {
        loading = null;
        throw err;
      });
  }
  return loading;
}

const isDark = () => matchMedia('(prefers-color-scheme: dark)').matches;

let activeTheme = DEFAULT_THEME;

/** Select the viewer theme diagrams are drawn with; call `renderMermaidBlocks` afterwards to apply it. */
export function setMermaidTheme(id) {
  activeTheme = isThemeId(id) ? id : DEFAULT_THEME;
}

let activeFont = DEFAULT_FONT;

/** Select the font diagrams are measured and drawn with; call `renderMermaidBlocks` afterwards to apply it. */
export function setMermaidFont(id) {
  activeFont = isFontId(id) ? id : DEFAULT_FONT;
}

// What a rendered diagram depends on: the concrete theme and the font.
const stateKey = () => `${currentTheme().id}|${activeFont}`;

// The concrete theme right now: `auto` resolves through the system colour scheme.
const currentTheme = () => resolveTheme(activeTheme, isDark());

function showError(block, source, err) {
  block.replaceChildren();
  const box = document.createElement('div');
  box.className = 'mv-mermaid-error';
  const title = document.createElement('strong');
  title.textContent = 'Mermaid error';
  const msg = document.createElement('pre');
  msg.textContent = String((err && err.message) || err);
  const src = document.createElement('pre');
  src.className = 'mv-mermaid-source';
  src.textContent = source;
  box.append(title, msg, src);
  block.append(box);
}

let counter = 0;

// Rendered SVG by theme + source: an unchanged diagram is not laid out again on refresh.
const svgCache = new Map();
const CACHE_LIMIT = 60;
const cacheKey = (state, source) => `${state}\n${source}`;

/**
 * Render (or re-render, e.g. after a theme change) all mermaid blocks under root.
 * If the theme or font changes while a pass is running, that pass writes nothing stale: it runs again.
 */
export async function renderMermaidBlocks(root) {
  const blocks = [...root.querySelectorAll('.mv-mermaid')];
  if (!blocks.length) return;
  for (const block of blocks) {
    if (block.dataset.source === undefined) {
      const pre = block.querySelector('.mv-mermaid-source');
      block.dataset.source = pre ? pre.textContent : block.textContent;
    }
  }
  let mermaid;
  try {
    mermaid = await ensureMermaid();
  } catch (err) {
    for (const block of blocks) showError(block, block.dataset.source, err);
    return;
  }
  for (;;) {
    // Mermaid measures label text with the first font it finds: make sure the chosen font is
    // already loaded, otherwise the boxes are sized for the fallback font and clip the text.
    const family = fontById(activeFont).family;
    if (family) {
      try {
        await document.fonts.load(`16px "${family}"`, 'سلام abc');
      } catch { /* the fallback font is fine */ }
    }
    const theme = currentTheme();
    if (await renderPass(mermaid, blocks, theme, activeFont)) return;
  }
}

/** One pass over `blocks` in `theme` and `fontId`. Resolves false when either changed meanwhile (run again). */
async function renderPass(mermaid, blocks, theme, fontId) {
  const state = `${theme.id}|${fontId}`;
  const stale = () => stateKey() !== state;
  const font = fontStack(fontId);
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: mermaidThemeVariables(theme, font),
    fontFamily: font,
    suppressErrorRendering: true,
  });
  const reused = new Set(); // a cached SVG is used once per pass: ids must stay unique
  for (const block of blocks) {
    const source = block.dataset.source;
    const key = cacheKey(state, source);
    if (svgCache.has(key) && !reused.has(key)) {
      reused.add(key);
      const hit = svgCache.get(key);
      block.innerHTML = hit.svg;
      block.dataset.rendered = 'true';
      if (hit.bindFunctions) hit.bindFunctions(block);
      continue;
    }
    const id = `mv-mermaid-${counter++}`;
    try {
      await mermaid.parse(source);
      const { svg, bindFunctions } = await mermaid.render(id, source);
      if (stale()) {
        document.getElementById('d' + id)?.remove();
        return false;
      }
      block.innerHTML = svg;
      block.dataset.rendered = 'true';
      if (bindFunctions) bindFunctions(block);
      reused.add(key);
      svgCache.set(key, { svg, bindFunctions });
      if (svgCache.size > CACHE_LIMIT) svgCache.delete(svgCache.keys().next().value);
    } catch (err) {
      if (stale()) {
        document.getElementById(id)?.remove();
        document.getElementById('d' + id)?.remove();
        return false;
      }
      delete block.dataset.rendered;
      showError(block, source, err);
      // mermaid may leave its temporary container (and an error svg) in <body>
      document.getElementById(id)?.remove();
    }
    document.getElementById('d' + id)?.remove();
  }
  return !stale();
}

/**
 * Re-render diagrams when the system colour scheme flips (only matters for `auto`).
 * `getRoot` returns the current article. Returns the same re-render step as a function, so a
 * theme change can reuse this path.
 */
export function followTheme(getRoot) {
  const rerender = () => {
    const root = getRoot();
    return root.querySelector('.mv-mermaid') ? renderMermaidBlocks(root) : Promise.resolve();
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (activeTheme === DEFAULT_THEME) rerender();
  });
  return rerender;
}
