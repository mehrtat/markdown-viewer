// Automatic text-direction detection for rendered Markdown.
//
// detectDirection(text)  -> 'rtl' | 'ltr' | null   (strong-letter share, first letter in the mixed zone)
// applyDirections(root)  -> 'rtl' | 'ltr'          (sets dir attributes in place)

const RTL_LETTER = /(?=\p{L})[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Mandaic}\p{Script=Samaritan}\p{Script=Adlam}]/gu;
const ANY_LETTER = /\p{L}/gu;
const ANY_LETTER_FIRST = /\p{L}/u;
const RTL_ONE = new RegExp(RTL_LETTER.source, 'u');
const URL_LIKE = /\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S+|\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+/giu;

const RTL_SHARE = 0.6; // r >= this: rtl; r <= 1 - this: ltr; in between: the first strong letter decides

/**
 * Decide the direction of a piece of text from its strong letters, with
 * r = rtlLetters / (rtl + ltr):
 *   r >= 0.6        -> 'rtl'
 *   r <= 0.4        -> 'ltr'
 *   0.4 < r < 0.6   -> the direction of the first strong letter (the HTML dir=auto rule),
 *                      except an exact tie (r === 0.5), which is null
 * URLs and e-mail addresses are ignored. Text without letters returns null (caller inherits).
 */
export function detectDirection(text) {
  if (!text) return null;
  const clean = String(text).replace(URL_LIKE, ' ');
  const rtl = (clean.match(RTL_LETTER) || []).length;
  const all = (clean.match(ANY_LETTER) || []).length;
  const ltr = all - rtl;
  if (!all) return null;
  const r = rtl / all;
  if (r >= RTL_SHARE) return 'rtl';
  if (r <= 1 - RTL_SHARE) return 'ltr';
  if (rtl === ltr) return null;
  const first = clean.match(ANY_LETTER_FIRST)[0];
  return RTL_ONE.test(first) ? 'rtl' : 'ltr';
}

// Content that never takes part in direction counting.
const EXCLUDED = new Set(['CODE', 'PRE', 'KBD', 'SAMP', 'SVG', 'SCRIPT', 'STYLE', 'MATH', 'TEXTAREA', 'INPUT']);
const isExcluded = (el) => EXCLUDED.has(el.tagName.toUpperCase()) || el.classList.contains('mv-mermaid');

// Blocks that are decided from their own text.
const LEAF_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, td, th, dt, dd, summary, figcaption, caption, div';
// Blocks that are decided from everything they contain.
const CONTAINER_SELECTOR = 'ul, ol, table, blockquote, dl, details';

const BLOCK_TAGS = new Set([
  'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'TABLE', 'DL', 'DT', 'DD',
  'DETAILS', 'SUMMARY', 'DIV', 'FIGURE', 'FIGCAPTION', 'SECTION', 'ARTICLE', 'HR', 'TR', 'TD', 'TH',
  'THEAD', 'TBODY', 'TFOOT', 'CAPTION',
]);
// Wrappers that pass through a single paragraph level (loose list items, cells...).
const PASS_THROUGH = { LI: new Set(['P']), TD: new Set(['P']), TH: new Set(['P']), DD: new Set(['P']) };

function collect(node, mode, ownerTag, out) {
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      out.push(child.nodeValue);
    } else if (child.nodeType === 1) {
      if (isExcluded(child)) continue;
      if (mode === 'own' && BLOCK_TAGS.has(child.tagName.toUpperCase())) {
        const allowed = PASS_THROUGH[ownerTag];
        if (!allowed || !allowed.has(child.tagName.toUpperCase())) continue;
      }
      collect(child, mode, ownerTag, out);
    }
  }
}

function textOf(el, mode) {
  const out = [];
  collect(el, mode, el.tagName.toUpperCase(), out);
  return out.join(' ');
}

// Items whose directions are tallied to decide a list/table/definition list.
function itemsOf(el) {
  const tag = el.tagName.toUpperCase();
  if (tag === 'UL' || tag === 'OL') return [...el.children].filter((c) => c.tagName === 'LI');
  if (tag === 'DL') return [...el.children].filter((c) => c.tagName === 'DT' || c.tagName === 'DD');
  if (tag === 'TABLE') {
    return [...el.querySelectorAll('td, th')].filter((c) => c.closest('table') === el);
  }
  return [];
}

/** Direction of a container: majority of its items, else of all its letters. */
function containerDirection(el) {
  let rtl = 0;
  let ltr = 0;
  for (const item of itemsOf(el)) {
    const d = detectDirection(textOf(item, 'own'));
    if (d === 'rtl') rtl += 1;
    else if (d === 'ltr') ltr += 1;
  }
  if (rtl > ltr) return 'rtl';
  if (ltr > rtl) return 'ltr';
  return detectDirection(textOf(el, 'all'));
}

// A loose list item / cell whose text sits in a <p> child: the paragraph is the block that counts.
function delegatesToParagraph(el) {
  return el.tagName in PASS_THROUGH && [...el.children].some((c) => c.tagName === 'P' && !isExcluded(c));
}

function setDir(el, dir) {
  if (dir) el.setAttribute('dir', dir);
}

/**
 * Walk a rendered-HTML root and set `dir` per block, force code to LTR and
 * return the direction of the whole document ('rtl' or 'ltr').
 */
export function applyDirections(root) {
  // 1. Code is always LTR; inline code is an isolated LTR run.
  for (const pre of root.querySelectorAll('pre')) {
    pre.setAttribute('dir', 'ltr');
  }
  for (const code of root.querySelectorAll('code, kbd, samp')) {
    if (code.closest('pre')) continue;
    code.setAttribute('dir', 'ltr');
    code.style.setProperty('direction', 'ltr');
    code.style.setProperty('unicode-bidi', 'isolate');
  }
  for (const m of root.querySelectorAll('.mv-mermaid')) {
    m.setAttribute('dir', 'ltr');
  }

  // 2. Containers: majority of their items (lists, tables) or of their text.
  for (const el of root.querySelectorAll(CONTAINER_SELECTOR)) {
    setDir(el, containerDirection(el));
  }

  // 3. Leaf blocks: their own text only; neutral blocks inherit. The decided blocks are
  //    tallied: they vote for the direction of the whole document.
  let rtlBlocks = 0;
  let ltrBlocks = 0;
  for (const el of root.querySelectorAll(LEAF_SELECTOR)) {
    if (isExcluded(el)) continue;
    if (el.tagName === 'DIV' && el.closest('.mv-mermaid')) continue;
    const dir = detectDirection(textOf(el, 'own'));
    setDir(el, dir);
    if (!dir || delegatesToParagraph(el)) continue; // a loose item and its <p> are one block
    if (dir === 'rtl') rtlBlocks += 1;
    else ltrBlocks += 1;
  }

  // 4. Whole document: the majority of decided blocks (a Persian document stays rtl although
  //    paths, identifiers and an English section hold more Latin letters than Persian ones);
  //    a tie falls back to the letter count.
  let docDir;
  if (rtlBlocks !== ltrBlocks) docDir = rtlBlocks > ltrBlocks ? 'rtl' : 'ltr';
  else docDir = detectDirection(textOf(root, 'all')) || 'ltr';
  root.setAttribute('dir', docDir);
  return docDir;
}
