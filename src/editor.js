// Editor page (editor.html, opened by the toolbar icon): Markdown on the left, live preview on
// the right. It mirrors the pipeline of content.js (render -> directions -> diagrams -> swap) but
// the text comes from the text box instead of a file.

import { createRenderer } from './render.js';
import { applyDirections } from './direction.js';
import { createToolbar } from './toolbar.js';
import { renderMermaidBlocks, followTheme, setMermaidFont, setMermaidTheme } from './mermaid-render.js';
import { loadTheme, saveTheme, watchTheme } from './theme-store.js';
import { loadFont, saveFont, watchFont } from './font-store.js';

const DRAFT_KEY = 'mvEditorDraft';

const input = document.querySelector('.mv-input');
const previewPane = document.querySelector('.mv-pane-preview');
const root = document.querySelector('.mv-root');
const bar = document.querySelector('.mv-editor-bar');

// The UI language is fixed for the page's lifetime, so it cannot flip while typing: Persian when
// the browser UI is Persian, English otherwise. The previewed document has its own direction.
const uiDir = /^fa\b/i.test(chrome.i18n.getUILanguage()) ? 'rtl' : 'ltr';
document.documentElement.lang = uiDir === 'rtl' ? 'fa' : 'en';
bar.dir = uiDir;
document.title = chrome.i18n.getMessage('editorTitle') || document.title;
input.setAttribute('aria-label', chrome.i18n.getMessage('editorLabel'));
input.placeholder = chrome.i18n.getMessage('editorPlaceholder');

// The text lives in this tab's sessionStorage only: it survives a reload, never leaves the tab.
function loadDraft() {
  try {
    return sessionStorage.getItem(DRAFT_KEY) || '';
  } catch {
    return '';
  }
}
function saveDraft(text) {
  try {
    sessionStorage.setItem(DRAFT_KEY, text);
  } catch { /* storage unavailable: the text still works for this page */ }
}

// The service worker cannot inject into an extension page, so Mermaid is loaded with a script
// element; mermaid-render.js finds `globalThis.mermaid` and skips its own message to the worker.
let mermaidScript = null;
function loadMermaid() {
  if (globalThis.mermaid) return Promise.resolve();
  if (!mermaidScript) {
    mermaidScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('vendor/mermaid.min.js');
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error('could not load mermaid'));
      };
      document.head.append(script);
    }).catch((err) => {
      mermaidScript = null; // a later pass tries again
      throw err;
    });
  }
  return mermaidScript;
}

// Links in the preview never replace the editor: `#heading` links scroll the preview (see the
// click handler), everything else opens in a new tab.
function openLinksInNewTab(article) {
  for (const a of article.querySelectorAll('a[href], area[href]')) {
    if (a.getAttribute('href').startsWith('#')) continue;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
}

async function main() {
  let themeId = await loadTheme();
  document.documentElement.dataset.mvTheme = themeId;
  setMermaidTheme(themeId);
  let fontId = await loadFont();
  document.documentElement.dataset.mvFont = fontId;
  setMermaidFont(fontId);

  const { render } = createRenderer(window);
  const makeArticle = (html) => {
    const node = document.createElement('article');
    node.className = 'mv-article markdown-body';
    node.innerHTML = html; // sanitized by DOMPurify in render(); this page has chrome.* access
    return node;
  };
  let article = root.querySelector('.mv-article');

  let rerenderDiagrams = () => Promise.resolve();
  const applyTheme = (id) => {
    if (id === themeId) return;
    themeId = id;
    document.documentElement.dataset.mvTheme = id;
    setMermaidTheme(id);
    toolbar.setTheme(id);
    rerenderDiagrams();
  };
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
    uiDir,
    undefined, // no auto-refresh: the text is typed, not read from a file
    { value: themeId, onChange: (id) => { applyTheme(id); saveTheme(id); } },
    { value: fontId, onChange: (id) => { applyFont(id); saveFont(id); } },
    { raw: false },
  );
  bar.replaceChildren(toolbar.element);
  rerenderDiagrams = followTheme(() => article);
  watchTheme(applyTheme);
  watchFont(applyFont);

  // ---- scroll sync: the preview follows the editor by proportion ----------------------------
  // Returns false (and leaves the preview alone) while the editor has nothing to scroll.
  function syncScroll() {
    const editorMax = input.scrollHeight - input.clientHeight;
    if (editorMax <= 0) return false;
    const previewMax = previewPane.scrollHeight - previewPane.clientHeight;
    previewPane.scrollTop = (input.scrollTop / editorMax) * Math.max(previewMax, 0);
    return true;
  }
  input.addEventListener('scroll', syncScroll);

  // ---- live rendering -----------------------------------------------------------------------
  // One pass at a time and the latest text wins: every finished pass is swapped in (a long
  // diagram cannot starve the preview), then the loop runs again if the text moved on meanwhile.
  async function renderPass(text) {
    const next = render(text);
    const nextArticle = makeArticle(next.html);
    const dir = applyDirections(nextArticle);
    openLinksInNewTab(nextArticle);
    if (next.hasMermaid) {
      try {
        await loadMermaid();
      } catch { /* renderMermaidBlocks shows the failure in every diagram's error box */ }
      await renderMermaidBlocks(nextArticle);
    }
    const previous = previewPane.scrollTop;
    article.replaceWith(nextArticle);
    article = nextArticle;
    root.dir = dir;
    toolbar.update(article, uiDir);
    if (!syncScroll()) previewPane.scrollTop = previous;
  }

  let shown = null; // the text of the last finished pass
  let running = false;
  async function update() {
    if (running) return;
    running = true;
    try {
      while (shown !== input.value) {
        const text = input.value;
        shown = text; // also when the pass fails: a broken pass must not spin or block the next one
        try {
          await renderPass(text);
        } catch (err) {
          console.error('editor: preview pass failed', err);
        }
      }
    } finally {
      running = false;
    }
  }

  input.addEventListener('input', () => {
    saveDraft(input.value);
    update();
  });

  // `#heading` links (in the preview and in the contents list) scroll the preview pane
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element && e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    let id = a.getAttribute('href').slice(1);
    try { id = decodeURIComponent(id); } catch { /* keep raw id */ }
    const target = [...article.querySelectorAll('[id]')].find((n) => n.id === id);
    if (target) target.scrollIntoView();
  });

  input.value = loadDraft();
  await update();
  input.focus();
}

main();
