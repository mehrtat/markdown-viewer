import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSource, createPoller, isMarkdownContentType, isMarkdownUrl, decodeBody } from '../../src/refresh.js';

describe('normalizeSource', () => {
  test('strips a BOM and unifies line endings', () => {
    assert.equal(normalizeSource('﻿a\r\nb\rc\n'), 'a\nb\nc\n');
  });
  test('null and undefined become an empty string', () => {
    assert.equal(normalizeSource(undefined), '');
    assert.equal(normalizeSource(null), '');
  });
});

describe('isMarkdownUrl / isMarkdownContentType', () => {
  test('accepts the four markdown extensions on file and http(s) only', () => {
    for (const ext of ['md', 'markdown', 'mdown', 'mkd', 'MD']) assert.ok(isMarkdownUrl(`file:///tmp/a.${ext}`), ext);
    assert.ok(isMarkdownUrl('https://example.com/a/b.md?x=1#h'));
    assert.equal(isMarkdownUrl('https://example.com/a.txt'), false);
    assert.equal(isMarkdownUrl('ftp://example.com/a.md'), false);
    assert.equal(isMarkdownUrl('chrome://x/a.md'), false);
    assert.equal(isMarkdownUrl('not a url'), false);
  });
  test('content types: text/plain and markdown pass, html and a missing header decide as expected', () => {
    assert.ok(isMarkdownContentType('text/plain; charset=utf-8'));
    assert.ok(isMarkdownContentType('text/markdown'));
    assert.ok(isMarkdownContentType('TEXT/X-MARKDOWN'));
    assert.ok(isMarkdownContentType(null), 'file: responses carry no content type');
    assert.equal(isMarkdownContentType('text/html'), false);
    assert.equal(isMarkdownContentType('application/octet-stream'), false);
  });
});

describe('decodeBody', () => {
  test('decodes with the given charset and falls back to utf-8', () => {
    const utf8 = new TextEncoder().encode('سلام');
    assert.equal(decodeBody(utf8, 'utf-8'), 'سلام');
    assert.equal(decodeBody(utf8, 'no-such-charset'), 'سلام');
    assert.equal(decodeBody(new Uint8Array([0xe9]), 'windows-1252'), 'é');
  });
});

const flush = () => new Promise((r) => setImmediate(r));

/** Advance fake time and let pending promises settle. */
async function advance(ms) {
  mock.timers.tick(ms);
  await flush();
  await flush();
}

describe('createPoller', () => {
  let calls;
  let responses; // queue of strings or Error
  let changes;
  let hidden;

  const make = (extra = {}) =>
    createPoller({
      initial: 'v1',
      intervalMs: 1000,
      maxIntervalMs: 8000,
      isHidden: () => hidden,
      fetchText: async () => {
        calls += 1;
        const next = responses.length > 1 ? responses.shift() : responses[0];
        if (next instanceof Error) throw next;
        return next;
      },
      onChange: async (text) => {
        changes.push(text);
      },
      ...extra,
    });

  beforeEach(() => {
    mock.timers.enable({ apis: ['setTimeout'] });
    calls = 0;
    responses = ['v1'];
    changes = [];
    hidden = false;
  });
  afterEach(() => mock.timers.reset());

  test('polls once per interval and ignores unchanged content', async () => {
    const p = make();
    p.start();
    assert.equal(calls, 0);
    await advance(1000);
    assert.equal(calls, 1);
    await advance(1000);
    assert.equal(calls, 2);
    assert.deepEqual(changes, []);
    p.stop();
  });

  test('line-ending and BOM differences are not changes', async () => {
    responses = ['﻿v1'];
    const p = make({ initial: 'v1' });
    p.start();
    await advance(1000);
    assert.deepEqual(changes, []);
    p.stop();
  });

  test('reports a change once, then again only when it changes again', async () => {
    responses = ['v2', 'v2', 'v3'];
    const p = make();
    p.start();
    await advance(1000);
    await advance(1000);
    await advance(1000);
    assert.deepEqual(changes, ['v2', 'v3']);
    p.stop();
  });

  test('pauses while the tab is hidden and polls at once when it becomes visible', async () => {
    const p = make();
    p.start();
    hidden = true;
    p.onVisibilityChange();
    await advance(5000);
    assert.equal(calls, 0);
    responses = ['v2'];
    hidden = false;
    p.onVisibilityChange();
    await flush();
    assert.equal(calls, 1, 'immediate poll, no waiting for the interval');
    assert.deepEqual(changes, ['v2']);
    p.stop();
  });

  test('a hidden tab never schedules a timer when started', async () => {
    hidden = true;
    const p = make();
    p.start();
    await advance(5000);
    assert.equal(calls, 0);
    p.stop();
  });

  test('failures back off exponentially (capped) and recovery resets the interval', async () => {
    responses = [new Error('x')];
    const p = make();
    p.start();
    await advance(1000); // fails -> next in 2000
    assert.equal(calls, 1);
    await advance(1999);
    assert.equal(calls, 1);
    await advance(1);
    assert.equal(calls, 2); // fails -> next in 4000
    await advance(3999);
    assert.equal(calls, 2);
    await advance(1);
    assert.equal(calls, 3); // fails -> next in 8000 (cap)
    await advance(8000);
    assert.equal(calls, 4); // fails -> still 8000
    await advance(7999);
    assert.equal(calls, 4);
    responses = ['v1'];
    await advance(1);
    assert.equal(calls, 5); // success -> back to 1000
    await advance(1000);
    assert.equal(calls, 6);
    assert.deepEqual(changes, [], 'failures keep the page as it is');
    p.stop();
  });

  test('a fatal error stops polling for good', async () => {
    responses = [Object.assign(new Error('gone'), { fatal: true })];
    const p = make();
    p.start();
    await advance(1000);
    await advance(60000);
    assert.equal(calls, 1);
  });

  test('disabling stops polling; enabling polls immediately', async () => {
    const p = make();
    p.start();
    p.setEnabled(false);
    await advance(5000);
    assert.equal(calls, 0);
    responses = ['v2'];
    p.setEnabled(true);
    await flush();
    assert.equal(calls, 1);
    assert.deepEqual(changes, ['v2']);
    p.stop();
  });

  test('a result that arrives after disabling is discarded', async () => {
    let release;
    const p = createPoller({
      initial: 'v1',
      isHidden: () => false,
      fetchText: () => new Promise((r) => { release = r; }),
      onChange: async (t) => changes.push(t),
    });
    p.start();
    await advance(1000);
    p.setEnabled(false);
    release('v2');
    await flush();
    assert.deepEqual(changes, []);
    p.stop();
  });

  test('never runs two fetches at once', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const releases = [];
    const p = createPoller({
      initial: 'v1',
      isHidden: () => false,
      fetchText: () => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        return new Promise((r) => releases.push(() => { inFlight -= 1; r('v1'); }));
      },
      onChange: async () => {},
    });
    p.start();
    await advance(1000);
    p.poke(); // while the first fetch is still running
    p.onVisibilityChange();
    assert.equal(maxInFlight, 1);
    releases.shift()();
    await flush();
    await flush();
    assert.equal(maxInFlight, 1);
    p.stop();
  });

  test('the next poll waits until onChange has finished', async () => {
    responses = ['v2', 'v3'];
    let finish;
    const p = make({ onChange: (t) => { changes.push(t); return new Promise((r) => { finish = r; }); } });
    p.start();
    await advance(1000);
    assert.deepEqual(changes, ['v2']);
    await advance(5000);
    assert.equal(calls, 1, 'no new fetch while the render is running');
    finish();
    await flush();
    await advance(1000);
    assert.equal(calls, 2);
    p.stop();
  });

  test('an onChange error does not stop polling and the text is not re-delivered', async () => {
    responses = ['v2'];
    const p = make({ onChange: async (t) => { changes.push(t); throw new Error('render failed'); } });
    p.start();
    await advance(1000);
    await advance(1000);
    assert.deepEqual(changes, ['v2']);
    assert.equal(calls, 2);
    p.stop();
  });
});
