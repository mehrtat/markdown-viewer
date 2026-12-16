// Service worker: lazily injects the (large) mermaid bundle into the content
// script's isolated world, only for tabs whose document contains a mermaid block.

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'mv-load-mermaid' || !sender.tab) return false;
  chrome.scripting
    .executeScript({
      target: { tabId: sender.tab.id, frameIds: [sender.frameId ?? 0] },
      files: ['vendor/mermaid.min.js'],
      world: 'ISOLATED',
    })
    .then(() => sendResponse({ ok: true }))
    .catch((err) => sendResponse({ ok: false, error: String(err && err.message ? err.message : err) }));
  return true; // async response
});
