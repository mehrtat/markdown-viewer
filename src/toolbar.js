// Small fixed toolbar: Raw/Rendered toggle, a collapsible table of contents and the
// auto-refresh switch. Its state (raw view, TOC open, auto-refresh) lives in a closure,
// so `update()` can rebuild the buttons and the TOC after a refresh without losing it.

const LABELS = {
  en: { raw: 'Raw', rendered: 'Rendered', toc: 'Contents', tocTitle: 'Table of contents', refresh: 'Auto-refresh', refreshTitle: 'Reload the page when the file changes' },
  fa: { raw: 'متن خام', rendered: 'نمایش', toc: 'فهرست', tocTitle: 'فهرست مطالب', refresh: 'تازه‌سازی خودکار', refreshTitle: 'با تغییر فایل، صفحه خودکار تازه می‌شود' },
};

/** Pick the label set from the document direction (Persian for RTL documents). */
export function labelsFor(dir) {
  return dir === 'rtl' ? LABELS.fa : LABELS.en;
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

/**
 * @param {HTMLElement} root   the .mv-root element (holds data-view)
 * @param {HTMLElement} article rendered article (headings are read from it)
 * @param {'rtl'|'ltr'} docDir
 * @param {{ enabled: boolean, onToggle(enabled: boolean): void }} [autoRefresh] omit for no switch
 * @returns {{ element: HTMLElement, update(article: HTMLElement, docDir: 'rtl'|'ltr'): void, setAutoRefresh(enabled: boolean): void }}
 */
export function createToolbar(root, article, docDir, autoRefresh) {
  const state = { raw: root.dataset.view === 'raw', tocOpen: false, auto: !!(autoRefresh && autoRefresh.enabled) };
  const toolbar = el('div', { className: 'mv-toolbar' });

  function build() {
    const t = labelsFor(docDir);
    toolbar.dir = docDir;
    toolbar.dataset.open = String(state.tocOpen);
    const bar = el('div', { className: 'mv-bar' });

    const toggle = el('button', { className: 'mv-btn', type: 'button', textContent: state.raw ? t.rendered : t.raw });
    toggle.setAttribute('aria-pressed', String(state.raw));
    toggle.dataset.action = 'toggle-raw';
    toggle.addEventListener('click', () => {
      state.raw = !state.raw;
      root.dataset.view = state.raw ? 'raw' : 'rendered';
      toggle.setAttribute('aria-pressed', String(state.raw));
      toggle.textContent = state.raw ? t.rendered : t.raw;
    });
    bar.append(toggle);

    const parts = [bar];
    const headings = [...article.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.id);
    if (headings.length > 1) {
      const tocBtn = el('button', { className: 'mv-btn', type: 'button', textContent: t.toc });
      tocBtn.dataset.action = 'toggle-toc';
      tocBtn.setAttribute('aria-expanded', String(state.tocOpen));
      const toc = el('nav', { className: 'mv-toc' });
      toc.setAttribute('aria-label', t.tocTitle);
      for (const h of headings) {
        const a = el('a', { href: '#' + encodeURIComponent(h.id).replace(/%2F/g, '/'), textContent: h.textContent });
        a.dataset.level = h.tagName.slice(1);
        a.dir = h.getAttribute('dir') || docDir;
        toc.append(a);
      }
      const setOpen = (open) => {
        state.tocOpen = open;
        toolbar.dataset.open = String(open);
        tocBtn.setAttribute('aria-expanded', String(open));
      };
      tocBtn.addEventListener('click', () => setOpen(!state.tocOpen));
      toc.addEventListener('click', (e) => {
        if (e.target.closest('a') && window.innerWidth < 700) setOpen(false);
      });
      bar.append(tocBtn);
      parts.push(toc);
    }

    if (autoRefresh) {
      const btn = el('button', { className: 'mv-btn', type: 'button', textContent: t.refresh, title: t.refreshTitle });
      btn.dataset.action = 'toggle-refresh';
      btn.setAttribute('aria-pressed', String(state.auto));
      btn.addEventListener('click', () => {
        state.auto = !state.auto;
        btn.setAttribute('aria-pressed', String(state.auto));
        autoRefresh.onToggle(state.auto);
      });
      bar.append(btn);
    }
    toolbar.replaceChildren(...parts);
  }

  build();
  return {
    element: toolbar,
    /** Rebuild the labels and the table of contents for a freshly rendered article. */
    update(nextArticle, nextDir) {
      article = nextArticle;
      docDir = nextDir;
      build();
    },
    /** Reflect the stored setting without calling `onToggle` (it was changed elsewhere). */
    setAutoRefresh(enabled) {
      state.auto = !!enabled;
      const btn = toolbar.querySelector('[data-action="toggle-refresh"]');
      if (btn) btn.setAttribute('aria-pressed', String(state.auto));
    },
  };
}
