// Small fixed toolbar: Raw/Rendered toggle and a collapsible table of contents.

const LABELS = {
  en: { raw: 'Raw', rendered: 'Rendered', toc: 'Contents', tocTitle: 'Table of contents' },
  fa: { raw: 'متن خام', rendered: 'نمایش', toc: 'فهرست', tocTitle: 'فهرست مطالب' },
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
 */
export function createToolbar(root, article, docDir) {
  const t = labelsFor(docDir);
  const bar = el('div', { className: 'mv-bar' });
  const toolbar = el('div', { className: 'mv-toolbar' }, [bar]);
  toolbar.dir = docDir;

  const toggle = el('button', { className: 'mv-btn', type: 'button', textContent: t.raw });
  toggle.setAttribute('aria-pressed', 'false');
  toggle.dataset.action = 'toggle-raw';
  toggle.addEventListener('click', () => {
    const raw = root.dataset.view !== 'raw';
    root.dataset.view = raw ? 'raw' : 'rendered';
    toggle.setAttribute('aria-pressed', String(raw));
    toggle.textContent = raw ? t.rendered : t.raw;
  });
  bar.append(toggle);

  const headings = [...article.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.id);
  if (headings.length > 1) {
    const tocBtn = el('button', { className: 'mv-btn', type: 'button', textContent: t.toc });
    tocBtn.dataset.action = 'toggle-toc';
    tocBtn.setAttribute('aria-expanded', 'false');
    const toc = el('nav', { className: 'mv-toc' });
    toc.setAttribute('aria-label', t.tocTitle);
    for (const h of headings) {
      const a = el('a', { href: '#' + encodeURIComponent(h.id).replace(/%2F/g, '/'), textContent: h.textContent });
      a.dataset.level = h.tagName.slice(1);
      a.dir = h.getAttribute('dir') || docDir;
      toc.append(a);
    }
    tocBtn.addEventListener('click', () => {
      const open = toolbar.dataset.open !== 'true';
      toolbar.dataset.open = String(open);
      tocBtn.setAttribute('aria-expanded', String(open));
    });
    toc.addEventListener('click', (e) => {
      if (e.target.closest('a') && window.innerWidth < 700) {
        toolbar.dataset.open = 'false';
        tocBtn.setAttribute('aria-expanded', 'false');
      }
    });
    bar.append(tocBtn);
    toolbar.append(toc);
  }
  return toolbar;
}
