// Content script glue. Exits immediately unless this is a plain-text Markdown file.

import { createRenderer } from './render.js';
import { applyDirections } from './direction.js';
import { createToolbar } from './toolbar.js';
import { renderMermaidBlocks, followTheme } from './mermaid-render.js';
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

function main() {
  const source = document.body.firstElementChild.textContent;
  const { render } = createRenderer(window);
  const { html, hasMermaid } = render(source);

  const style = document.createElement('style');
  style.textContent = __CSS__.replaceAll('__FONT_URL__', chrome.runtime.getURL('fonts/Vazirmatn-Variable.woff2'));
  document.head.append(style);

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
  const toolbar = createToolbar(root, article, docDir, {
    enabled: true,
    onToggle: (enabled) => {
      poller?.setEnabled(enabled);
      try {
        chrome.storage.local.set({ [AUTO_REFRESH_KEY]: enabled });
      } catch { /* storage unavailable: the switch still works for this page */ }
    },
  });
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

  followTheme(() => article); // re-renders diagrams of the current article when the colour scheme flips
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

if (isMarkdownTextDocument()) main();
