// The chosen theme lives in chrome.storage.local, so it applies to every tab and every
// open viewer hears about a change through storage.onChanged.

import { DEFAULT_THEME, isThemeId } from './themes.js';

export const THEME_KEY = 'mvTheme';
/** id of the <style> early.js adds to <html>; content.js removes it when the real stylesheet arrives. */
export const EARLY_STYLE_ID = 'mv-early';

const valid = (id) => (isThemeId(id) ? id : DEFAULT_THEME);

/** The stored theme id; `auto` when nothing (or something unknown) is stored or storage fails. */
export async function loadTheme() {
  try {
    const stored = await chrome.storage.local.get({ [THEME_KEY]: DEFAULT_THEME });
    return valid(stored[THEME_KEY]);
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(id) {
  try {
    chrome.storage.local.set({ [THEME_KEY]: valid(id) });
  } catch { /* storage unavailable: the choice still applies to this page */ }
}

/** Call `onChange(id)` whenever another page (or this one) stores a new theme. */
export function watchTheme(onChange) {
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[THEME_KEY]) onChange(valid(changes[THEME_KEY].newValue));
    });
  } catch { /* no storage events: other tabs pick the theme up on their next load */ }
}
