// Markdown -> sanitized HTML. Pure logic, no extension APIs: works in the
// content script and under jsdom in the unit tests.

import { Marked } from 'marked';
import { gfmHeadingId } from 'marked-gfm-heading-id';
import createDOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// DOMPurify's default URI policy plus file: (relative links are always allowed).
const ALLOWED_URI = /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix|file):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i;

/** Turn leading YAML front matter into a fenced yaml block so it stays readable. */
export function wrapFrontMatter(text) {
  const m = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return text;
  return '```yaml\n' + m[1] + '\n```\n' + text.slice(m[0].length);
}

/**
 * @param {Window} win a window (or jsdom window) used by DOMPurify
 * @returns {{ render(markdown: string): { html: string, hasMermaid: boolean, mermaidCount: number } }}
 */
export function createRenderer(win) {
  const purify = createDOMPurify(win);
  let mermaidCount = 0;

  const marked = new Marked(
    { gfm: true, breaks: false, async: false },
    gfmHeadingId(),
    {
      renderer: {
        code({ text, lang }) {
          const language = ((lang || '').match(/^\S+/) || [''])[0].toLowerCase();
          if (language === 'mermaid') {
            mermaidCount += 1;
            return `<div class="mv-mermaid" dir="ltr"><pre class="mv-mermaid-source">${escapeHtml(text)}</pre></div>\n`;
          }
          let body;
          let cls = 'hljs';
          if (language && hljs.getLanguage(language)) {
            body = hljs.highlight(text, { language, ignoreIllegals: true }).value;
            cls += ` language-${language}`;
          } else {
            body = escapeHtml(text);
          }
          return `<pre dir="ltr"><code class="${cls}">${body}\n</code></pre>\n`;
        },
      },
    },
  );

  function render(markdown) {
    mermaidCount = 0;
    const raw = marked.parse(wrapFrontMatter(String(markdown ?? '')));
    const html = purify.sanitize(raw, {
      ALLOWED_URI_REGEXP: ALLOWED_URI,
      FORBID_TAGS: ['style', 'form'],
      FORBID_ATTR: ['style'],
    });
    return { html, hasMermaid: mermaidCount > 0, mermaidCount };
  }

  return { render };
}
