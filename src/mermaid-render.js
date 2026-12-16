// Mermaid glue: lazily loads vendor/mermaid.min.js (via the service worker),
// renders every .mv-mermaid block and follows the light/dark theme.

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

/** Render (or re-render, e.g. after a theme change) all mermaid blocks under root. */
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
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: isDark() ? 'dark' : 'default',
    fontFamily: FONT,
    suppressErrorRendering: true,
  });
  for (const block of blocks) {
    const source = block.dataset.source;
    const id = `mv-mermaid-${counter++}`;
    try {
      await mermaid.parse(source);
      const { svg, bindFunctions } = await mermaid.render(id, source);
      block.innerHTML = svg;
      block.dataset.rendered = 'true';
      if (bindFunctions) bindFunctions(block);
    } catch (err) {
      delete block.dataset.rendered;
      showError(block, source, err);
      // mermaid may leave its temporary container (and an error svg) in <body>
      document.getElementById(id)?.remove();
    }
    document.getElementById('d' + id)?.remove();
  }
}

/** Re-render diagrams whenever the system colour scheme flips. */
export function followTheme(root) {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', () => {
    if (root.querySelector('.mv-mermaid')) renderMermaidBlocks(root);
  });
}
