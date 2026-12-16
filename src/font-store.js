// The chosen Persian font lives in chrome.storage.local next to the theme, so it applies to
// every tab and every open viewer hears about a change through storage.onChanged.

import { DEFAULT_FONT, isFontId } from './fonts.js';

export const FONT_KEY = 'mvFont';

const valid = (id) => (isFontId(id) ? id : DEFAULT_FONT);

/** The stored font id; the default when nothing (or something unknown) is stored or storage fails. */
export async function loadFont() {
  try {
    const stored = await chrome.storage.local.get({ [FONT_KEY]: DEFAULT_FONT });
    return valid(stored[FONT_KEY]);
  } catch {
    return DEFAULT_FONT;
  }
}

export function saveFont(id) {
  try {
    chrome.storage.local.set({ [FONT_KEY]: valid(id) });
  } catch { /* storage unavailable: the choice still applies to this page */ }
}

/** Call `onChange(id)` whenever another page (or this one) stores a new font. */
export function watchFont(onChange) {
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[FONT_KEY]) onChange(valid(changes[FONT_KEY].newValue));
    });
  } catch { /* no storage events: other tabs pick the font up on their next load */ }
}
