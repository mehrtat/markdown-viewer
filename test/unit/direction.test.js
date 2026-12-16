import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { detectDirection, applyDirections } from '../../src/direction.js';

describe('detectDirection', () => {
  test('pure Persian is rtl', () => {
    assert.equal(detectDirection('این یک متن فارسی است'), 'rtl');
  });
  test('pure English is ltr', () => {
    assert.equal(detectDirection('This is plain English text'), 'ltr');
  });
  test('Persian with a few English words is rtl', () => {
    assert.equal(detectDirection('برای نصب از دستور npm install استفاده کنید و سپس اجرا کنید'), 'rtl');
  });
  test('English with a Persian word is ltr', () => {
    assert.equal(detectDirection('The Persian word for book is کتاب and it is common in many texts'), 'ltr');
  });
  test('Arabic is rtl', () => {
    assert.equal(detectDirection('مرحبا بكم في هذا المستند'), 'rtl');
  });
  test('Hebrew is rtl', () => {
    assert.equal(detectDirection('שלום עולם זה מסמך'), 'rtl');
  });
  test('numbers and punctuation only give null', () => {
    assert.equal(detectDirection('12345 - (6.7) ... !?'), null);
    assert.equal(detectDirection('۱۲۳۴ ، ؛ ؟'), null);
  });
  test('empty and blank give null', () => {
    assert.equal(detectDirection(''), null);
    assert.equal(detectDirection('   \n\t '), null);
    assert.equal(detectDirection(undefined), null);
  });
  test('exact tie gives null', () => {
    assert.equal(detectDirection('abc سلا'), null);
  });
  test('mixed zone: the first strong letter decides (like dir=auto)', () => {
    assert.equal(detectDirection('ساخت (Build)'), 'rtl'); // 4 rtl, 5 ltr letters
    assert.equal(detectDirection('Build ساخت'), 'ltr');
    assert.equal(detectDirection('نصب در Opera'), null); // 5 vs 5 letters: an exact tie stays null
  });
  test('a clear majority still wins over the first letter', () => {
    assert.equal(detectDirection('The word سلام means hello'), 'ltr');
    assert.equal(detectDirection('برای اجرا از npm و Node.js استفاده کنید'), 'rtl');
  });
  test('URLs do not count as LTR letters', () => {
    assert.equal(detectDirection('سایت https://example.com/some/long/path/to/resource را ببینید'), 'rtl');
  });
});

function render(html) {
  const dom = new JSDOM(`<!doctype html><body><div id="root">${html}</div></body>`);
  const root = dom.window.document.getElementById('root');
  return { root, doc: dom.window.document };
}

describe('applyDirections', () => {
  test('RTL paragraph gets dir=rtl, LTR paragraph gets dir=ltr', () => {
    const { root } = render('<p id="a">این یک پاراگراف فارسی است</p><p id="b">An English paragraph here</p>');
    applyDirections(root);
    assert.equal(root.querySelector('#a').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#b').getAttribute('dir'), 'ltr');
  });

  test('a block that is an exact tie has no dir of its own and inherits the RTL document direction', () => {
    const { root } = render('<p>این یک سند فارسی با متن کافی است</p><h2 id="h">نصب در Opera</h2>');
    assert.equal(applyDirections(root), 'rtl');
    assert.equal(root.querySelector('#h').hasAttribute('dir'), false);
    assert.equal(root.getAttribute('dir'), 'rtl');
  });

  test('neutral block inherits (no dir attribute)', () => {
    const { root } = render('<p id="a">این یک پاراگراف فارسی است</p><p id="n">12345</p>');
    applyDirections(root);
    assert.equal(root.querySelector('#n').hasAttribute('dir'), false);
  });

  test('headings, blockquote, table cells are decided per block', () => {
    const { root } = render(
      '<h2 id="h">عنوان فارسی</h2>' +
      '<blockquote id="q"><p>نقل قول فارسی</p></blockquote>' +
      '<table id="t"><tr><th id="c1">نام</th><th id="c2">Name</th></tr><tr><td id="c3">علی</td><td id="c4">42</td></tr></table>',
    );
    applyDirections(root);
    assert.equal(root.querySelector('#h').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#q').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#c1').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#c2').getAttribute('dir'), 'ltr');
    assert.equal(root.querySelector('#c4').hasAttribute('dir'), false);
  });

  test('table direction follows the majority of cells', () => {
    const { root } = render(
      '<table id="t"><tr><td>یک</td><td>دو</td><td>three</td></tr></table>' +
      '<table id="u"><tr><td>one</td><td>two</td><td>سه</td></tr></table>',
    );
    applyDirections(root);
    assert.equal(root.querySelector('#t').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#u').getAttribute('dir'), 'ltr');
  });

  test('list direction follows the majority of its items', () => {
    const { root } = render(
      '<ul id="a"><li>مورد اول</li><li>مورد دوم</li><li>third</li></ul>' +
      '<ol id="b"><li>first</li><li>second</li><li>سوم</li></ol>',
    );
    applyDirections(root);
    assert.equal(root.querySelector('#a').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#b').getAttribute('dir'), 'ltr');
  });

  test('loose list items (li > p) get the direction through the paragraph', () => {
    const { root } = render('<ul id="a"><li id="i"><p id="p">مورد فارسی</p></li></ul>');
    applyDirections(root);
    assert.equal(root.querySelector('#a').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#p').getAttribute('dir'), 'rtl');
  });

  test('nested list items are decided by their own text only', () => {
    const { root } = render('<ul><li id="o">متن فارسی<ul id="n"><li id="x">nested english item</li></ul></li></ul>');
    applyDirections(root);
    assert.equal(root.querySelector('#o').getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#x').getAttribute('dir'), 'ltr');
  });

  test('pre inside an RTL list stays ltr', () => {
    const { root } = render('<ul dir="rtl"><li id="i">مورد فارسی<pre id="p"><code>const x = 1;</code></pre></li></ul>');
    applyDirections(root);
    assert.equal(root.querySelector('#p').getAttribute('dir'), 'ltr');
    assert.equal(root.querySelector('#i').getAttribute('dir'), 'rtl');
  });

  test('code text does not influence the block direction', () => {
    const { root } = render('<p id="p">سلام <code>some_english_identifier_name</code></p>');
    applyDirections(root);
    assert.equal(root.querySelector('#p').getAttribute('dir'), 'rtl');
  });

  test('inline code is isolated LTR, also inside RTL text', () => {
    const { root } = render('<p>برای اجرا از <code id="c">npm run build</code> استفاده کنید</p>');
    applyDirections(root);
    const code = root.querySelector('#c');
    assert.equal(code.getAttribute('dir'), 'ltr');
    assert.match(code.getAttribute('style') || '', /unicode-bidi:\s*isolate/);
  });

  test('mermaid blocks are LTR and excluded from direction counting', () => {
    const { root } = render(
      '<div id="m" class="mv-mermaid"><pre class="mv-mermaid-source">graph TD; A[english english english] --> B</pre></div>' +
      '<p id="p">سلام</p>',
    );
    applyDirections(root);
    assert.equal(root.querySelector('#m').getAttribute('dir'), 'ltr');
    assert.equal(root.querySelector('#p').getAttribute('dir'), 'rtl');
    assert.equal(root.getAttribute('dir'), 'rtl');
  });

  test('document direction is the majority and is set on the root', () => {
    const a = render('<p>یک سند فارسی با متن زیاد</p><p>short</p>');
    assert.equal(applyDirections(a.root), 'rtl');
    assert.equal(a.root.getAttribute('dir'), 'rtl');
    const b = render('<p>An English document with lots of text</p><p>کوتاه</p>');
    assert.equal(applyDirections(b.root), 'ltr');
    assert.equal(b.root.getAttribute('dir'), 'ltr');
  });

  test('a Persian document whose Latin letters dominate is rtl by blocks, and a tie heading computes rtl', () => {
    const english = 'This closing section is written in English and it is intentionally long, so that it holds more letters than every Persian block of the document taken together. '.repeat(6);
    const { root, doc } = render(
      '<h1>نمایشگر مارک‌داون</h1>' +
      '<p>این افزونه فایل‌ها را نمایش می‌دهد.</p>' +
      '<h2>ساخت</h2>' +
      '<p>فایل <code>src/content.js</code> و <code>scripts/build.mjs</code> را ببینید.</p>' +
      '<h2 id="tie">نصب در Opera</h2>' +
      '<ul><li>پوشهٔ dist را انتخاب کنید</li><li>گزینهٔ Developer mode را روشن کنید</li></ul>' +
      '<h2>English</h2>' +
      `<p>${english}</p>`,
    );
    const letters = (s) => (s.match(/\p{L}/gu) || []).length;
    const persian = [...root.querySelectorAll('h1, h2, p, li')].filter((e) => /[\u0600-\u06FF]/.test(e.textContent) && !/^English/.test(e.textContent) && !e.textContent.startsWith('This')).map((e) => e.textContent).join(' ');
    assert.ok(letters(english) > letters(persian), 'the fixture must have more Latin than Persian letters');
    assert.equal(applyDirections(root), 'rtl');
    assert.equal(root.getAttribute('dir'), 'rtl');
    assert.equal(root.querySelector('#tie').hasAttribute('dir'), false);
    const view = doc.defaultView;
    assert.equal(view.getComputedStyle(root.querySelector('#tie')).direction, 'rtl');
    assert.equal(root.querySelector('p:last-child').getAttribute('dir'), 'ltr');
  });

  test('a document with more English blocks than Persian ones is ltr even if the Persian text is long', () => {
    const { root } = render(
      '<p>This is English one.</p><p>Another English paragraph.</p><p>And a third one here.</p>' +
      '<p>یک پاراگراف فارسی بسیار بلند که حروف فراوانی دارد و از همهٔ بخش‌های انگلیسی بیشتر حرف دارد، چون سند باید بر پایهٔ شمار بلوک‌ها تصمیم بگیرد و نه شمار حرف‌ها.</p>',
    );
    assert.equal(applyDirections(root), 'ltr');
  });

  test('equal rtl and ltr block counts fall back to the letter count', () => {
    const a = render('<p>یک سند فارسی با متن زیاد و طولانی</p><p>short</p>');
    assert.equal(applyDirections(a.root), 'rtl');
    const b = render('<p>An English document with lots of text in it</p><p>کوتاه</p>');
    assert.equal(applyDirections(b.root), 'ltr');
  });

  test('a loose list item and its paragraph count as one block', () => {
    // 2 Persian blocks (one loose item) against 1 English block: rtl by blocks although English has more letters
    const { root } = render(
      '<ul><li><p>مورد فارسی</p></li></ul><p>دومین بلوک فارسی</p>' +
      '<p>One English paragraph that is much longer than the two Persian blocks put together, with many letters.</p>',
    );
    assert.equal(applyDirections(root), 'rtl');
  });

  test('document without letters defaults to ltr', () => {
    const a = render('<p>1 2 3</p>');
    assert.equal(applyDirections(a.root), 'ltr');
  });

  test('is idempotent', () => {
    const { root } = render('<ul><li>مورد فارسی</li></ul><p>English</p>');
    applyDirections(root);
    const first = root.innerHTML;
    applyDirections(root);
    assert.equal(root.innerHTML, first);
  });
});
