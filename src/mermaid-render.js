// Mermaid glue: lazily loads vendor/mermaid.min.js (via the service worker), renders every
// .mv-mermaid block with the colours of the active viewer theme (mermaid's `base` theme plus
// themeVariables derived from the theme palette) and re-renders when the theme changes.

import { DEFAULT_THEME, isThemeId, mermaidThemeVariables, resolveTheme } from './themes.js';

const FONT = '"Vazirmatn MV", "Segoe UI", Roboto, Arial, sans-serif';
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
const cacheKey = (themeId, source) => `${themeId}\n${source}`;

/**
 * Render (or re-render, e.g. after a theme change) all mermaid blocks under root.
 * If the theme changes while a pass is running, that pass writes nothing stale: it runs again.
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
  // Mermaid measures label text with the first font it finds: make sure Vazirmatn is
  // already loaded, otherwise the boxes are sized for the fallback font and clip the text.
  try {
    await document.fonts.load('16px "Vazirmatn MV"', 'سلام abc');
  } catch { /* the fallback font is fine */ }
  for (;;) {
    const theme = currentTheme();
    if (await renderPass(mermaid, blocks, theme)) return;
  }
}

/** One pass over `blocks` in `theme`. Resolves false when the theme changed meanwhile (run again). */
async function renderPass(mermaid, blocks, theme) {
  const stale = () => currentTheme().id !== theme.id;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: mermaidThemeVariables(theme, FONT),
    fontFamily: FONT,
    suppressErrorRendering: true,
  });
  const reused = new Set(); // a cached SVG is used once per pass: ids must stay unique
  for (const block of blocks) {
    const source = block.dataset.source;
    const key = cacheKey(theme.id, source);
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
