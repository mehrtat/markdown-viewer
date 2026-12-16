// Auto-refresh logic that needs no extension APIs: change detection, the polling
// scheduler and a few helpers shared by the content script and the service worker.

export const MD_EXT = /\.(?:md|markdown|mdown|mkd)$/i;
export const MD_TYPES = new Set(['text/plain', 'text/markdown', 'text/x-markdown']);

/** True for file:/http(s): URLs whose path ends in a Markdown extension. */
export function isMarkdownUrl(href) {
  let u;
  try {
    u = new URL(href);
  } catch {
    return false;
  }
  return ['file:', 'http:', 'https:'].includes(u.protocol) && MD_EXT.test(u.pathname);
}

/** A missing header is fine (file: responses have none); otherwise it must be a text type we render. */
export function isMarkdownContentType(contentType) {
  if (!contentType) return true;
  return MD_TYPES.has(contentType.split(';')[0].trim().toLowerCase());
}

/** Decode a response body with the charset the page itself was decoded with (utf-8 as fallback). */
export function decodeBody(bytes, charset) {
  try {
    return new TextDecoder(charset || 'utf-8').decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

/** Make two readings of the same file comparable: no BOM, LF line endings. */
export function normalizeSource(text) {
  return String(text ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
}

/**
 * Polling scheduler.
 *
 *  - polls every `intervalMs` while enabled, running and the tab is visible;
 *  - polls once right away when it becomes enabled or visible (`poke`);
 *  - never runs two fetches at once, and waits for `onChange` before the next poll;
 *  - calls `onChange(text)` only when the normalized text differs from the last one seen;
 *  - on failure keeps quiet and backs off (interval * 2^failures, capped);
 *  - an error with `fatal: true` stops polling for good.
 *
 * Timers are looked up on globalThis at call time so tests can mock them.
 */
export function createPoller({
  fetchText,
  onChange,
  initial = '',
  intervalMs = 1000,
  maxIntervalMs = 30000,
  isHidden = () => false,
  enabled = true,
}) {
  let last = normalizeSource(initial);
  let failures = 0;
  let timer = null;
  let running = false;
  let on = enabled;
  let busy = false;
  let pending = false; // a poll was requested while one was running
  let generation = 0; // bumped when polling is switched off, to drop in-flight results

  const canRun = () => running && on && !isHidden();
  const clear = () => {
    if (timer !== null) {
      globalThis.clearTimeout(timer);
      timer = null;
    }
  };
  const nextDelay = () => (failures ? Math.min(maxIntervalMs, intervalMs * 2 ** failures) : intervalMs);
  const schedule = () => {
    clear();
    if (canRun()) timer = globalThis.setTimeout(tick, nextDelay());
  };

  async function tick() {
    timer = null;
    if (!canRun()) return;
    if (busy) {
      pending = true;
      return;
    }
    busy = true;
    const gen = generation;
    try {
      const text = await fetchText();
      if (gen === generation) {
        failures = 0;
        const norm = normalizeSource(text);
        if (norm !== last) {
          last = norm;
          try {
            await onChange(text);
          } catch {
            /* the page keeps what it shows; the next change renders again */
          }
        }
      }
    } catch (err) {
      if (err && err.fatal) {
        running = false;
        busy = false;
        return;
      }
      failures += 1;
    }
    busy = false;
    if (pending) {
      pending = false;
      clear();
      if (canRun()) return tick();
    }
    schedule();
  }

  const poke = () => {
    clear();
    if (!canRun()) return;
    if (busy) pending = true;
    else tick();
  };

  return {
    start() {
      running = true;
      schedule();
    },
    stop() {
      running = false;
      generation += 1;
      pending = false;
      clear();
    },
    setEnabled(value) {
      const was = on;
      on = !!value;
      if (!on) {
        generation += 1;
        pending = false;
        clear();
      } else if (!was) {
        failures = 0;
        poke();
      }
    },
    onVisibilityChange() {
      if (isHidden()) clear();
      else poke();
    },
    poke,
  };
}
