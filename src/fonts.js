// The selectable Persian fonts. One table drives the picker, the generated @font-face / custom
// property CSS (fontCss), the Mermaid font and the build (scripts/font-sources.mjs maps every
// `file` below to its npm package). Only fonts under free licences (OFL, Apache, public domain)
// are bundled.

export const DEFAULT_FONT = 'vazirmatn';

// Arabic-script ranges (plus ZWNJ/ZWJ) for the code-block face: Latin glyphs in code stay
// monospace, Persian/Arabic text in code falls back per character to the chosen font.
const ARABIC_RANGE = 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200D';

/**
 * id        stored value (chrome.storage.local `mvFont`)
 * label     the font's own name, shown in the picker in every UI language
 * family    CSS family name of the bundled faces (`<family> Code` is the code-block variant)
 * files     bundled woff2 files (names inside dist/fonts/) with the weight each face covers
 * fallback  stack used when `files` is empty (no bundled file)
 * metrics   optional {ascent, descent} font-face overrides: Noto's own vertical metrics are so tall
 *           (content area 1.7em and 2.1em) that Mermaid's one-line label boxes (1.5em) would cut
 *           the text range off; the overrides bring the content area to 1.45em without touching
 *           the glyphs
 * match     what the browser reports as the platform font name (checked by the e2e tests)
 */
export const FONTS = [
  { id: 'vazirmatn', label: 'وزیرمتن', family: 'Vazirmatn MV', files: [{ file: 'Vazirmatn-Variable.woff2', weight: '100 900' }], match: 'Vazirmatn' },
  { id: 'sahel', label: 'ساحل', family: 'Sahel MV', files: [{ file: 'Sahel-Regular.woff2', weight: '400' }, { file: 'Sahel-Bold.woff2', weight: '700' }], match: 'Sahel' },
  { id: 'samim', label: 'صمیم', family: 'Samim MV', files: [{ file: 'Samim-Regular.woff2', weight: '400' }, { file: 'Samim-Bold.woff2', weight: '700' }], match: 'Samim' },
  { id: 'shabnam', label: 'شبنم', family: 'Shabnam MV', files: [{ file: 'Shabnam-Regular.woff2', weight: '400' }, { file: 'Shabnam-Bold.woff2', weight: '700' }], match: 'Shabnam' },
  { id: 'tanha', label: 'تنها', family: 'Tanha MV', files: [{ file: 'Tanha-Regular.woff2', weight: '400' }], match: 'Tanha' },
  { id: 'estedad', label: 'استعداد', family: 'Estedad MV', files: [{ file: 'Estedad-Regular.woff2', weight: '400' }, { file: 'Estedad-Bold.woff2', weight: '700' }], match: 'Estedad' },
  { id: 'noto-naskh-arabic', label: 'Noto Naskh Arabic', family: 'Noto Naskh Arabic MV', files: [{ file: 'NotoNaskhArabic-Regular.woff2', weight: '400' }, { file: 'NotoNaskhArabic-Bold.woff2', weight: '700' }], metrics: { ascent: '100%', descent: '45%' }, match: 'Noto Naskh Arabic' },
  { id: 'noto-sans-arabic', label: 'Noto Sans Arabic', family: 'Noto Sans Arabic MV', files: [{ file: 'NotoSansArabic-Regular.woff2', weight: '400' }, { file: 'NotoSansArabic-Bold.woff2', weight: '700' }], metrics: { ascent: '100%', descent: '45%' }, match: 'Noto Sans Arabic' },
  { id: 'system', label: 'سیستم', family: null, files: [], fallback: 'Tahoma, "Segoe UI"', match: null },
];

export const FONT_IDS = FONTS.map((f) => f.id);
export const FONT_LABELS = Object.fromEntries(FONTS.map((f) => [f.id, f.label]));

export const isFontId = (id) => FONT_IDS.includes(id);
export const fontById = (id) => FONTS.find((f) => f.id === id) || FONTS.find((f) => f.id === DEFAULT_FONT);

/** Where the font files are served from; content.js swaps the marker for chrome.runtime.getURL('fonts/'). */
export const FONT_BASE_MARKER = '__MV_FONTS__/';

/**
 * The `font-family` list to use for the chosen font in non-CSS contexts (Mermaid): the bundled
 * family, then the usual Persian-capable system fonts.
 */
export function fontStack(id) {
  const f = fontById(id);
  return `${f.family ? `"${f.family}"` : f.fallback}, "Segoe UI", Tahoma, Roboto, Arial, sans-serif`;
}

/**
 * CSS for every font: the @font-face rules (plain and the Arabic-only `Code` variant) and, on
 * `<html data-mv-font="id">`, the two custom properties the stylesheet uses:
 *   --mv-fa       the Persian font family (also the Arabic-script fallback of the LTR sans stack)
 *   --mv-fa-code  its code-block variant, first in the monospace stack
 * Font files are only downloaded for a family that is actually used.
 */
export function fontCss() {
  const out = [];
  for (const f of FONTS) {
    const m = f.metrics;
    const metrics = m ? `ascent-override:${m.ascent};descent-override:${m.descent};line-gap-override:0%;` : '';
    for (const { file, weight } of f.files) {
      const src = `url("${FONT_BASE_MARKER}${file}") format("woff2")`;
      const face = (family, range) =>
        `@font-face{font-family:"${family}";src:${src};font-weight:${weight};font-style:normal;font-display:swap;${range ? `unicode-range:${range};` : ''}${metrics}}`;
      out.push(face(f.family, null), face(`${f.family} Code`, ARABIC_RANGE));
    }
  }
  for (const f of FONTS) {
    const fa = f.family ? `"${f.family}"` : f.fallback;
    // a family that does not exist keeps `system` from putting Latin letters of code into Tahoma
    const code = f.family ? `"${f.family} Code"` : '"MV No Code Font"';
    const sel = f.id === DEFAULT_FONT ? ':root' : `[data-mv-font="${f.id}"]`;
    out.push(`${sel}{--mv-fa:${fa};--mv-fa-code:${code}}`);
  }
  return out.join('\n');
}
