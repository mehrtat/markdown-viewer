import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

let createToolbar;

before(async () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  globalThis.document = dom.window.document;
  globalThis.window = dom.window;
  ({ createToolbar } = await import('../../src/toolbar.js'));
});

function build(...extra) {
  const root = document.createElement('main');
  root.dataset.view = 'rendered';
  const article = document.createElement('article');
  article.innerHTML = '<h1 id="a">One</h1><h2 id="b">Two</h2>';
  return createToolbar(root, article, 'ltr', undefined, { value: 'auto', onChange() {} }, { value: 'vazirmatn', onChange() {} }, ...extra);
}

describe('createToolbar', () => {
  test('has the Raw switch by default', () => {
    assert.ok(build().element.querySelector('[data-action="toggle-raw"]'));
  });

  test('`raw: false` leaves the switch out and keeps the rest', () => {
    const el = build({ raw: false }).element;
    assert.equal(el.querySelector('[data-action="toggle-raw"]'), null);
    assert.ok(el.querySelector('[data-action="toggle-toc"]'));
    assert.ok(el.querySelector('[data-action="theme"]'));
    assert.ok(el.querySelector('[data-action="font"]'));
  });

  test('stays without the switch after update()', () => {
    const tb = build({ raw: false });
    const next = document.createElement('article');
    next.innerHTML = '<h1 id="x">X</h1><h2 id="y">Y</h2>';
    tb.update(next, 'rtl');
    assert.equal(tb.element.querySelector('[data-action="toggle-raw"]'), null);
    assert.equal(tb.element.dir, 'rtl');
  });
});
