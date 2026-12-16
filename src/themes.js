// Theme table: page palettes and syntax-highlighting colours for every selectable theme,
// plus everything derived from it (CSS custom properties, Mermaid theme variables, WCAG
// contrast). Pure data and functions: no DOM and no extension APIs, so it is used by the
// content script, the build script and the unit tests alike.
//
// The colour values follow the published palettes of well-known editor themes (GitHub,
// One Dark Pro, Dracula, Monokai, Solarized, Nord, Tokyo Night). A few values were moved
// slightly where the original palette misses the contrast floors enforced by
// test/unit/themes.test.js; those are marked "was #xxxxxx".

/** Keys of the page palette (each becomes --mv-<kebab-case>). */
export const PAGE_KEYS = [
  'bg', 'fg', 'muted', 'border', 'link', 'accent', 'codeBg', 'inlineCodeBg', 'quote', 'tableAlt', 'panel', 'errorBg', 'errorFg',
];

/** Keys of the highlight.js token palette (each becomes --mv-hl-<kebab-case>). */
export const SYNTAX_KEYS = [
  'fg', 'comment', 'keyword', 'string', 'number', 'title', 'type', 'builtIn', 'attr', 'variable',
  'literal', 'meta', 'regexp', 'symbol', 'tag', 'operator', 'section', 'deletion', 'addition',
];

export const DEFAULT_THEME = 'auto';

// page: bg fg muted border link accent codeBg inlineCodeBg quote tableAlt panel errorBg errorFg
// syntax: fg comment keyword string number title type builtIn attr variable literal meta regexp symbol tag operator section deletion addition
export const THEMES = [
  {
    id: 'github-light',
    label: 'GitHub Light',
    dark: false,
    page: {
      bg: '#ffffff', fg: '#1f2328', muted: '#59636e', border: '#d1d9e0', link: '#0969da', accent: '#0969da',
      codeBg: '#f6f8fa', inlineCodeBg: '#818b981f', quote: '#59636e', tableAlt: '#f6f8fa', panel: '#ffffff',
      errorBg: '#ffebe9', errorFg: '#82071e',
    },
    syntax: {
      fg: '#1f2328', comment: '#57606a', keyword: '#cf222e', string: '#0a3069', number: '#0550ae', title: '#8250df',
      type: '#953800', builtIn: '#953800', attr: '#0550ae', variable: '#953800', literal: '#0550ae', meta: '#0550ae',
      regexp: '#0a3069', symbol: '#953800', tag: '#116329', operator: '#0550ae', section: '#0550ae',
      deletion: '#82071e', addition: '#116329',
    },
  },
  {
    id: 'github-dark',
    label: 'GitHub Dark',
    dark: true,
    page: {
      bg: '#0d1117', fg: '#e6edf3', muted: '#9198a1', border: '#3d444d', link: '#4493f8', accent: '#4493f8',
      codeBg: '#151b23', inlineCodeBg: '#656c7633', quote: '#9198a1', tableAlt: '#151b23', panel: '#161b22',
      errorBg: '#3c1618', errorFg: '#ffa198',
    },
    syntax: {
      fg: '#e6edf3', comment: '#8b949e', keyword: '#ff7b72', string: '#a5d6ff', number: '#79c0ff', title: '#d2a8ff',
      type: '#ffa657', builtIn: '#ffa657', attr: '#79c0ff', variable: '#ffa657', literal: '#79c0ff', meta: '#79c0ff',
      regexp: '#a5d6ff', symbol: '#ffa657', tag: '#7ee787', operator: '#79c0ff', section: '#4493f8',
      deletion: '#ffa198', addition: '#7ee787',
    },
  },
  {
    id: 'one-dark-pro',
    label: 'One Dark Pro',
    dark: true,
    page: {
      bg: '#282c34', fg: '#abb2bf', muted: '#8b93a1', border: '#3e4451', link: '#61afef', accent: '#61afef',
      codeBg: '#21252b', inlineCodeBg: '#abb2bf26', quote: '#8b93a1', tableAlt: '#2c313a', panel: '#21252b',
      errorBg: '#3c2226', errorFg: '#ff8a94',
    },
    syntax: {
      fg: '#abb2bf', comment: '#7f848e', keyword: '#c678dd', string: '#98c379', number: '#d19a66', title: '#61afef',
      type: '#e5c07b', builtIn: '#56b6c2', attr: '#d19a66', variable: '#e06c75', literal: '#d19a66', meta: '#61afef',
      regexp: '#56b6c2', symbol: '#61afef', tag: '#e06c75', operator: '#56b6c2', section: '#e06c75',
      deletion: '#e06c75', addition: '#98c379',
    },
  },
  {
    id: 'dracula',
    label: 'Dracula',
    dark: true,
    page: {
      bg: '#282a36', fg: '#f8f8f2', muted: '#a9b4dc', border: '#44475a', link: '#8be9fd', accent: '#bd93f9',
      codeBg: '#21222c', inlineCodeBg: '#44475a99', quote: '#a9b4dc', tableAlt: '#303241', panel: '#21222c',
      errorBg: '#44242b', errorFg: '#ff9a9a',
    },
    syntax: {
      fg: '#f8f8f2', comment: '#6272a4', keyword: '#ff79c6', string: '#f1fa8c', number: '#bd93f9', title: '#50fa7b',
      type: '#8be9fd', builtIn: '#8be9fd', attr: '#50fa7b', variable: '#ffb86c', literal: '#bd93f9', meta: '#8be9fd',
      regexp: '#ff5555', symbol: '#ffb86c', tag: '#ff79c6', operator: '#ff79c6', section: '#bd93f9',
      deletion: '#ff5555', addition: '#50fa7b',
    },
  },
  {
    id: 'monokai',
    label: 'Monokai',
    dark: true,
    page: {
      bg: '#272822', fg: '#f8f8f2', muted: '#a8a28b', border: '#49483e', link: '#66d9ef', accent: '#66d9ef',
      codeBg: '#1e1f1c', inlineCodeBg: '#f8f8f21a', quote: '#b3ad95', tableAlt: '#2d2e27', panel: '#1e1f1c',
      errorBg: '#3c1d22', errorFg: '#ff8aa8',
    },
    syntax: {
      fg: '#f8f8f2', comment: '#75715e', keyword: '#f92672', string: '#e6db74', number: '#ae81ff', title: '#a6e22e',
      type: '#66d9ef', builtIn: '#66d9ef', attr: '#a6e22e', variable: '#fd971f', literal: '#ae81ff', meta: '#fd971f',
      regexp: '#e6db74', symbol: '#ae81ff', tag: '#f92672', operator: '#f92672', section: '#a6e22e',
      deletion: '#f92672', addition: '#a6e22e',
    },
  },
  {
    id: 'solarized-light',
    label: 'Solarized Light',
    dark: false,
    page: {
      bg: '#fdf6e3', fg: '#46585e', muted: '#566a71', border: '#ddd6c1', link: '#2074af', accent: '#2074af',
      codeBg: '#eee8d5', inlineCodeBg: '#93a1a133', quote: '#566a71', tableAlt: '#f5eed9', panel: '#eee8d5',
      errorBg: '#fbe3d8', errorFg: '#8a1f0d',
    },
    syntax: {
      fg: '#46585e', comment: '#788484', keyword: '#788a00', string: '#258f87', number: '#d33682', title: '#268bd2',
      type: '#a47c00', builtIn: '#cb4b16', attr: '#a47c00', variable: '#268bd2', literal: '#d33682', meta: '#cb4b16',
      regexp: '#dc322f', symbol: '#6c71c4', tag: '#268bd2', operator: '#788a00', section: '#268bd2',
      deletion: '#dc322f', addition: '#788a00',
    },
  },
  {
    id: 'solarized-dark',
    label: 'Solarized Dark',
    dark: true,
    page: {
      bg: '#002b36', fg: '#93a1a1', muted: '#839496', border: '#0f4552', link: '#3b96d6', accent: '#3b96d6',
      codeBg: '#073642', inlineCodeBg: '#586e7530', quote: '#839496', tableAlt: '#05303b', panel: '#073642',
      errorBg: '#3a1c1a', errorFg: '#f08a84',
    },
    syntax: {
      fg: '#93a1a1', comment: '#6e8187', keyword: '#859900', string: '#2aa198', number: '#d6468c', title: '#268bd2',
      type: '#b58900', builtIn: '#cf5928', attr: '#b58900', variable: '#268bd2', literal: '#d6468c', meta: '#cf5928',
      regexp: '#df4643', symbol: '#7277c6', tag: '#268bd2', operator: '#859900', section: '#268bd2',
      deletion: '#df4643', addition: '#859900',
    },
  },
  {
    id: 'nord',
    label: 'Nord',
    dark: true,
    page: {
      bg: '#2e3440', fg: '#d8dee9', muted: '#9aa5ba', border: '#434c5e', link: '#88c0d0', accent: '#88c0d0',
      codeBg: '#272c36', inlineCodeBg: '#4c566a80', quote: '#a3acbf', tableAlt: '#333a47', panel: '#3b4252',
      errorBg: '#4a2f36', errorFg: '#e5949c',
    },
    syntax: {
      fg: '#d8dee9', comment: '#6d7991', keyword: '#81a1c1', string: '#a3be8c', number: '#b48ead', title: '#88c0d0',
      type: '#8fbcbb', builtIn: '#81a1c1', attr: '#8fbcbb', variable: '#d8dee9', literal: '#81a1c1', meta: '#5e81ac',
      regexp: '#ebcb8b', symbol: '#ebcb8b', tag: '#81a1c1', operator: '#81a1c1', section: '#88c0d0',
      deletion: '#bf616a', addition: '#a3be8c',
    },
  },
  {
    id: 'tokyo-night',
    label: 'Tokyo Night',
    dark: true,
    page: {
      bg: '#1a1b26', fg: '#a9b1d6', muted: '#80849f', border: '#292e42', link: '#7aa2f7', accent: '#7aa2f7',
      codeBg: '#16161e', inlineCodeBg: '#3b426180', quote: '#9099c0', tableAlt: '#1f2335', panel: '#16161e',
      errorBg: '#3a1f2b', errorFg: '#f7768e',
    },
    syntax: {
      fg: '#a9b1d6', comment: '#5d658e', keyword: '#bb9af7', string: '#9ece6a', number: '#ff9e64', title: '#7aa2f7',
      type: '#2ac3de', builtIn: '#7dcfff', attr: '#73daca', variable: '#c0caf5', literal: '#ff9e64', meta: '#7dcfff',
      regexp: '#b4f9f8', symbol: '#e0af68', tag: '#f7768e', operator: '#89ddff', section: '#7aa2f7',
      deletion: '#f7768e', addition: '#9ece6a',
    },
  },
];

/** All selectable ids: `auto` first (GitHub Light/Dark following the system), then the fixed themes. */
export const THEME_IDS = [DEFAULT_THEME, ...THEMES.map((t) => t.id)];

/** Display names for the picker; they stay in English in every UI language. */
export const THEME_LABELS = { [DEFAULT_THEME]: 'Auto', ...Object.fromEntries(THEMES.map((t) => [t.id, t.label])) };

export function isThemeId(id) {
  return typeof id === 'string' && Object.hasOwn(THEME_LABELS, id);
}

/** The concrete theme behind an id; `auto` (and unknown ids) resolve by the system colour scheme. */
export function resolveTheme(id, prefersDark) {
  const found = isThemeId(id) && THEMES.find((t) => t.id === id);
  if (found) return found;
  return THEMES.find((t) => t.id === (prefersDark ? 'github-dark' : 'github-light'));
}

// ---- colour maths ---------------------------------------------------------------------------

function parseHex(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i.exec(hex);
  if (!m) throw new Error(`not a hex colour: ${hex}`);
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16), a: m[4] ? parseInt(m[4], 16) / 255 : 1 };
}

const toHex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Paint `top` (alpha allowed) over the opaque colour `bottom`; opaque #rrggbb result. */
function over(top, bottom) {
  const t = parseHex(top);
  const b = parseHex(bottom);
  return toHex({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a) });
}

/** `amount` (0..1) of `top` mixed into `base`, both #rrggbb. */
function mix(base, top, amount) {
  return over(top + Math.round(amount * 255).toString(16).padStart(2, '0'), base);
}

const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/** WCAG 2.x contrast ratio (1..21). A translucent `fg` is blended over `bg` first; `bg` must be opaque. */
export function contrastRatio(fg, bg) {
  const back = parseHex(bg);
  const front = parseHex(over(fg, bg));
  const [hi, lo] = [luminance(front), luminance(back)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// ---- Mermaid --------------------------------------------------------------------------------

/**
 * Mermaid `themeVariables` (for `theme: 'base'`) derived from a concrete theme's palette.
 * Mermaid derives lighter/darker shades with a colour library, so every value is plain #rrggbb.
 */
export function mermaidThemeVariables(theme, fontFamily) {
  const { page: p, syntax: s, dark } = theme;
  const tint = dark ? 0.14 : 0.14;
  const primary = mix(p.bg, p.accent, tint);
  const secondary = mix(p.bg, s.string, tint);
  const tertiary = mix(p.bg, s.keyword, tint);
  const note = mix(p.bg, s.number, tint);
  return {
    darkMode: dark,
    background: p.bg,
    fontFamily,
    primaryColor: primary,
    primaryTextColor: p.fg,
    primaryBorderColor: p.accent,
    secondaryColor: secondary,
    secondaryTextColor: p.fg,
    secondaryBorderColor: s.string,
    tertiaryColor: tertiary,
    tertiaryTextColor: p.fg,
    tertiaryBorderColor: s.keyword,
    lineColor: p.muted,
    textColor: p.fg,
    titleColor: p.fg,
    mainBkg: primary,
    nodeBorder: p.accent,
    nodeTextColor: p.fg,
    clusterBkg: p.codeBg,
    clusterBorder: p.border,
    edgeLabelBackground: p.bg,
    noteBkgColor: note,
    noteTextColor: p.fg,
    noteBorderColor: s.number,
    actorBkg: primary,
    actorBorder: p.accent,
    actorTextColor: p.fg,
    actorLineColor: p.muted,
    signalColor: p.muted,
    signalTextColor: p.fg,
    labelBoxBkgColor: p.codeBg,
    labelBoxBorderColor: p.border,
    labelTextColor: p.fg,
    loopTextColor: p.fg,
    activationBkgColor: secondary,
    activationBorderColor: s.string,
    sequenceNumberColor: p.bg,
  };
}

// ---- CSS ------------------------------------------------------------------------------------

const kebab = (key) => key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

function declarations(theme, colorScheme) {
  const { page: p, syntax: s } = theme;
  const out = [`color-scheme:${colorScheme}`];
  for (const k of PAGE_KEYS) out.push(`--mv-${kebab(k)}:${p[k]}`);
  out.push(`--mv-border-soft:${p.border}b3`, `--mv-panel-glass:${p.panel}ee`);
  for (const k of SYNTAX_KEYS) out.push(`--mv-hl-${kebab(k)}:${s[k]}`);
  out.push(`--mv-hl-deletion-bg:${s.deletion}26`, `--mv-hl-addition-bg:${s.addition}26`);
  return out.join(';');
}

/**
 * The stylesheet with every theme as a custom-property set on the root element.
 * `auto` (also the state before a stored choice is known) is GitHub Light, switching to GitHub
 * Dark inside `prefers-color-scheme: dark`, so it keeps following the system live.
 */
export function themeCss() {
  const byId = (id) => THEMES.find((t) => t.id === id);
  const parts = [
    `:root,[data-mv-theme="auto"]{${declarations(byId('github-light'), 'light dark')}}`,
    `@media (prefers-color-scheme:dark){:root:not([data-mv-theme]),[data-mv-theme="auto"]{${declarations(byId('github-dark'), 'light dark')}}}`,
  ];
  for (const t of THEMES) parts.push(`[data-mv-theme="${t.id}"]{${declarations(t, t.dark ? 'dark' : 'light')}}`);
  return parts.join('\n');
}
