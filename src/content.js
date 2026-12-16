// Content script glue. Exits immediately unless this is a plain-text Markdown file.

import { createRenderer } from './render.js';
import { applyDirections } from './direction.js';
import { createToolbar } from './toolbar.js';
import { renderMermaidBlocks, followTheme } from './mermaid-render.js';

/* global __CSS__ */

const MD_EXT = /\.(?:md|markdown|mdown|mkd)$/i;
const MD_TYPES = new Set(['text/plain', 'text/markdown', 'text/x-markdown']);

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
  const article = document.createElement('article');
  article.className = 'mv-article markdown-body';
  article.innerHTML = html; // sanitized by DOMPurify in render()
  const raw = document.createElement('pre');
  raw.className = 'mv-raw';
  raw.textContent = source;
  root.append(article, raw);

  const docDir = applyDirections(article);
  root.dir = docDir;
  document.documentElement.dir = docDir;
  document.documentElement.dataset.mvViewer = 'true';

  document.body.replaceChildren(createToolbar(root, article, docDir), root);

  const h1 = article.querySelector('h1');
  document.title = (h1 && h1.textContent.trim()) || fileName() || document.title;

  const scrollToHash = () => {
    if (!location.hash) return;
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch { /* keep raw id */ }
    const target = document.getElementById(id);
    if (target) target.scrollIntoView();
  };
  scrollToHash();

  if (hasMermaid) {
    followTheme(article);
    renderMermaidBlocks(article).then(scrollToHash);
  }
}

if (isMarkdownTextDocument()) main();
