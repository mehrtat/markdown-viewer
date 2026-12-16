import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createRenderer } from '../../src/render.js';

const dom = new JSDOM('<!doctype html><body></body>');
const { render } = createRenderer(dom.window);

function parse(md) {
  const r = render(md);
  const t = dom.window.document.createElement('div');
  t.innerHTML = r.html;
  return { ...r, el: t };
}

describe('render', () => {
  test('GFM table', () => {
    const { el } = parse('| a | b |\n|---|---|\n| 1 | 2 |\n');
    assert.ok(el.querySelector('table thead th'));
    assert.equal(el.querySelectorAll('tbody td').length, 2);
  });

  test('task list renders checkboxes', () => {
    const { el } = parse('- [x] done\n- [ ] todo\n');
    const boxes = el.querySelectorAll('input[type=checkbox]');
    assert.equal(boxes.length, 2);
    assert.equal(boxes[0].checked, true);
    assert.equal(boxes[1].checked, false);
  });

  test('strikethrough and autolinks', () => {
    const { el } = parse('~~gone~~ and https://example.com/x');
    assert.ok(el.querySelector('del'));
    assert.equal(el.querySelector('a').getAttribute('href'), 'https://example.com/x');
  });

  test('headings get ids (also Persian)', () => {
    const { el } = parse('# Hello World\n\n## عنوان فارسی\n');
    assert.equal(el.querySelector('h1').id, 'hello-world');
    assert.ok(el.querySelector('h2').id.length > 0);
  });

  test('mermaid block is extracted and not highlighted', () => {
    const { el, hasMermaid, mermaidCount } = parse('```mermaid\ngraph TD\n  A --> B\n```\n');
    assert.equal(hasMermaid, true);
    assert.equal(mermaidCount, 1);
    const block = el.querySelector('.mv-mermaid');
    assert.ok(block);
    assert.equal(block.getAttribute('dir'), 'ltr');
    assert.match(block.querySelector('.mv-mermaid-source').textContent, /A --> B/);
    assert.equal(el.querySelector('.hljs'), null);
    assert.equal(el.querySelector('span[class^="hljs-"]'), null);
  });

  test('no mermaid means hasMermaid is false', () => {
    assert.equal(render('# hi').hasMermaid, false);
  });

  test('code blocks are highlighted and ltr', () => {
    const { el } = parse('```js\nconst x = 1;\n```\n');
    const pre = el.querySelector('pre');
    assert.equal(pre.getAttribute('dir'), 'ltr');
    assert.ok(pre.querySelector('code.hljs'));
    assert.ok(pre.querySelector('.hljs-keyword'));
  });

  test('unknown language falls back to escaped plain code', () => {
    const { el } = parse('```nosuchlang\n<b>x</b>\n```\n');
    assert.equal(el.querySelector('pre code').textContent.trim(), '<b>x</b>');
    assert.equal(el.querySelector('pre b'), null);
  });

  test('XSS: script, event handlers and javascript: URLs are stripped', () => {
    const { html, el } = parse(
      '<script>alert(1)</script>\n\n<img src=x onerror="alert(2)">\n\n[x](javascript:alert(3))\n\n<a href="javascript:alert(4)" onclick="alert(5)">y</a>\n\n<iframe src="https://evil.example"></iframe>\n',
    );
    assert.equal(el.querySelector('script'), null);
    assert.equal(el.querySelector('iframe'), null);
    assert.equal(el.querySelector('[onerror]'), null);
    assert.equal(el.querySelector('[onclick]'), null);
    for (const a of el.querySelectorAll('a')) {
      assert.doesNotMatch(a.getAttribute('href') || '', /^javascript:/i);
    }
    assert.doesNotMatch(html, /alert\(/);
  });

  test('relative links and images are preserved', () => {
    const { el } = parse('[other](docs/other.md)\n\n![pic](img/pic.png)\n');
    assert.equal(el.querySelector('a').getAttribute('href'), 'docs/other.md');
    assert.equal(el.querySelector('img').getAttribute('src'), 'img/pic.png');
  });

  test('file: links survive sanitising', () => {
    const { el } = parse('[f](file:///tmp/a.md)');
    assert.equal(el.querySelector('a').getAttribute('href'), 'file:///tmp/a.md');
  });

  test('YAML front matter is rendered as a code block', () => {
    const { el } = parse('---\ntitle: x\n---\n\n# Body\n');
    assert.match(el.querySelector('pre code').textContent, /title: x/);
    assert.ok(el.querySelector('h1'));
  });
});
