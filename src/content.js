// Content script glue. Exits immediately unless this is a plain-text Markdown file.

import { createRenderer } from './render.js';
import { applyDirections } from './direction.js';
import { createToolbar } from './toolbar.js';
import { renderMermaidBlocks, followTheme, setMermaidFont, setMermaidTheme } from './mermaid-render.js';
import { EARLY_STYLE_ID, loadTheme, saveTheme, watchTheme } from './theme-store.js';
import { loadFont, saveFont, watchFont } from './font-store.js';
import { FONT_BASE_MARKER } from './fonts.js';
import { createPoller, MD_EXT, MD_TYPES } from './refresh.js';

/* global __CSS__ */

const AUTO_REFRESH_KEY = 'mvAutoRefresh';

function isMarkdownTextDocument() {
  // Cheapest check first: the URL path.
  if (!MD_EXT.test(location.pathname)) return false;
  if (!MD_TYPES.has((document.contentType || '').toLowerCase())) return false;
  // Chromium shows plain text as a single <pre> inside <body>.
  const body = document.body;
  return !!body && body.children.length === 1 && body.firstElementChild.tagName === 'PRE';
}

function fileName() {
  try {
    return decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  } catch {
    return location.pathname;
  }
}

/** Ask the service worker for the current source of this page (see background.js). */
async function fetchSource() {
  if (!chrome.runtime?.id) throw Object.assign(new Error('extension context invalidated'), { fatal: true });
  let res;
  try {
    res = await chrome.runtime.sendMessage({ type: 'mv-fetch-source', charset: document.characterSet });
  } catch (err) {
    const fatal = /context invalidated/i.test(String(err && err.message));
    throw Object.assign(new Error(String(err && err.message)), { fatal });
  }
  if (!res || !res.ok) throw new Error((res && res.error) || 'no response');
  return res.text;
}

async function loadAutoRefreshSetting() {
  try {
    const stored = await chrome.storage.local.get({ [AUTO_REFRESH_KEY]: true });
    return stored[AUTO_REFRESH_KEY] !== false;
  } catch {
    return true;
  }
}

async function main() {
  const source = document.body.firstElementChild.textContent;
  // early.js (document_start) already asked storage for the theme; wait for that answer so the
  // viewer is built in the right theme and never flashes the wrong one.
  let themeId = await (globalThis.__mvTheme || loadTheme());
  document.documentElement.dataset.mvTheme = themeId;
  setMermaidTheme(themeId);
  let fontId = await (globalThis.__mvFont || loadFont());
  document.documentElement.dataset.mvFont = fontId;
  setMermaidFont(fontId);

  const { render } = createRenderer(window);
  const { html, hasMermaid } = render(source);

  const style = document.createElement('style');
  style.textContent = __CSS__.replaceAll(FONT_BASE_MARKER, chrome.runtime.getURL('fonts/'));
  document.head.append(style);
  document.getElementById(EARLY_STYLE_ID)?.remove(); // the stylesheet now paints the background itself

  const root = document.createElement('main');
  root.className = 'mv-root';
  root.dataset.view = 'rendered';
  const makeArticle = (innerHtml) => {
    const node = document.createElement('article');
    node.className = 'mv-article markdown-body';
    node.innerHTML = innerHtml; // sanitized by DOMPurify in render()
    return node;
  };
  let article = makeArticle(html);
  const raw = document.createElement('pre');
  raw.className = 'mv-raw';
  raw.textContent = source;
  root.append(article, raw);

  const docDir = applyDirections(article);
  root.dir = docDir;
  document.documentElement.dir = docDir;
  document.documentElement.dataset.mvViewer = 'true';

  let poller = null;
  let rerenderDiagrams = () => Promise.resolve();
  // Switch the whole page (colours, code, diagrams) to a theme. Used for the picker, for a
  // change made in another tab and for the first paint.
  const applyTheme = (id) => {
    if (id === themeId) return;
    themeId = id;
    document.documentElement.dataset.mvTheme = id;
    setMermaidTheme(id);
    toolbar.setTheme(id);
    rerenderDiagrams();
  };
  // Same for the Persian font; the diagrams are drawn again because label sizes depend on it.
  const applyFont = (id) => {
    if (id === fontId) return;
    fontId = id;
    document.documentElement.dataset.mvFont = id;
    setMermaidFont(id);
    toolbar.setFont(id);
    rerenderDiagrams();
  };
  const toolbar = createToolbar(
    root,
    article,
    docDir,
    {
      enabled: true,
      onToggle: (enabled) => {
        poller?.setEnabled(enabled);
        try {
          chrome.storage.local.set({ [AUTO_REFRESH_KEY]: enabled });
        } catch { /* storage unavailable: the switch still works for this page */ }
      },
    },
    {
      value: themeId,
      onChange: (id) => {
        applyTheme(id);
        saveTheme(id);
      },
    },
    {
      value: fontId,
      onChange: (id) => {
        applyFont(id);
        saveFont(id);
      },
    },
  );
  document.body.replaceChildren(toolbar.element, root);

  const setTitle = () => {
    const h1 = article.querySelector('h1');
    document.title = (h1 && h1.textContent.trim()) || fileName() || document.title;
  };
  setTitle();

  const scrollToHash = () => {
    if (!location.hash) return;
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch { /* keep raw id */ }
    const target = document.getElementById(id);
    if (target) target.scrollIntoView();
  };
  scrollToHash();

  // re-renders diagrams of the current article when the colour scheme flips; a theme change reuses it
  rerenderDiagrams = followTheme(() => article);
  watchTheme(applyTheme);
  watchFont(applyFont);
  if (hasMermaid) renderMermaidBlocks(article).then(scrollToHash);

  // ---- auto-refresh -------------------------------------------------------------------
  // The new article is built and its diagrams are rendered while detached, then swapped in
  // one synchronous step with the scroll position put back: no flash of half-rendered content.
  async function applyNewSource(text) {
    const next = render(text);
    const nextArticle = makeArticle(next.html);
    const nextDir = applyDirections(nextArticle);
    if (next.hasMermaid) {
      await renderMermaidBlocks(nextArticle);
    }
    const { scrollX, scrollY } = window;
    article.replaceWith(nextArticle);
    article = nextArticle;
    raw.textContent = text;
    root.dir = nextDir;
    document.documentElement.dir = nextDir;
    toolbar.update(article, nextDir);
    setTitle();
    window.scrollTo(scrollX, scrollY);
  }

  poller = createPoller({
    initial: source,
    fetchText: fetchSource,
    onChange: applyNewSource,
    isHidden: () => document.hidden,
    enabled: false, // until the stored setting is known
  });
  document.addEventListener('visibilitychange', () => poller.onVisibilityChange());
  poller.start();
  loadAutoRefreshSetting().then((enabled) => {
    toolbar.setAutoRefresh(enabled);
    poller.setEnabled(enabled);
  });
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes[AUTO_REFRESH_KEY]) return;
      const enabled = changes[AUTO_REFRESH_KEY].newValue !== false;
      toolbar.setAutoRefresh(enabled);
      poller.setEnabled(enabled);
    });
  } catch { /* no storage events: settings changed in other tabs apply on next load */ }
}

if (isMarkdownTextDocument()) {
  main();
} else {
  // early.js may have prepared the theme for a page that turned out not to be a viewer page
  document.getElementById(EARLY_STYLE_ID)?.remove();
  delete document.documentElement.dataset.mvTheme;
  delete document.documentElement.dataset.mvFont;
}
