// Runs at document_start on every page, but only does something for plain-text Markdown
// documents: it starts reading the stored theme right away and, as soon as it is known, sets
// data-mv-theme and the page background on <html>. content.js (document_end) awaits the same
// promise, so the viewer is built with the right theme from its first paint.

import { MD_EXT, MD_TYPES } from './refresh.js';
import { loadFont } from './font-store.js';
import { EARLY_STYLE_ID, loadTheme } from './theme-store.js';
import { DEFAULT_THEME, THEMES } from './themes.js';

if (MD_EXT.test(location.pathname) && MD_TYPES.has((document.contentType || '').toLowerCase())) {
  globalThis.__mvFont = loadFont();
  globalThis.__mvFont.then((id) => {
    if (document.documentElement) document.documentElement.dataset.mvFont = id;
  });
  const pending = loadTheme();
  globalThis.__mvTheme = pending;
  pending.then((id) => {
    const html = document.documentElement;
    if (!html) return;
    html.dataset.mvTheme = id;
    const theme = id !== DEFAULT_THEME && THEMES.find((t) => t.id === id);
    if (!theme) return; // `auto` is the browser default: nothing to paint early
    const style = document.createElement('style');
    style.id = EARLY_STYLE_ID;
    style.textContent = `:root{background:${theme.page.bg};color-scheme:${theme.dark ? 'dark' : 'light'}}`;
    html.append(style);
  });
}
