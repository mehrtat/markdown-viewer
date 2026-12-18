// Service worker:
//  - lazily injects the (large) mermaid bundle into the content script's isolated world,
//    only for tabs whose document contains a mermaid block;
//  - re-reads the Markdown source of a tab for auto-refresh. A page script cannot do this
//    for file:/// (its origin is opaque), but the service worker may fetch file: URLs
//    when the extension has file access;
//  - opens the editor page (editor.html) in a new tab when the toolbar icon is clicked.

import { isMarkdownUrl, isMarkdownContentType, decodeBody } from './refresh.js';

async function fetchSource(sender, charset) {
  // Only ever fetch the page the message came from, never a URL supplied by the message.
  const url = new URL(sender.url || '');
  url.hash = '';
  if (!isMarkdownUrl(url.href)) throw new Error('not a markdown url');
  const res = await fetch(url.href, { cache: 'no-store', credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!isMarkdownContentType(res.headers.get('content-type'))) throw new Error('not plain text any more');
  return decodeBody(await res.arrayBuffer(), charset);
}

// The action has no popup, so the click arrives here. Registered at the top level, as MV3 requires.
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !sender.tab) return false;
  if (msg.type === 'mv-load-mermaid') {
    chrome.scripting
      .executeScript({
        target: { tabId: sender.tab.id, frameIds: [sender.frameId ?? 0] },
        files: ['vendor/mermaid.min.js'],
        world: 'ISOLATED',
      })
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message ? err.message : err) }));
    return true; // async response
  }
  if (msg.type === 'mv-fetch-source') {
    fetchSource(sender, msg.charset)
      .then((text) => sendResponse({ ok: true, text }))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message ? err.message : err) }));
    return true;
  }
  return false;
});
