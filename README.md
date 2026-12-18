<div align="center">

<img src="assets/icons/icon128.png" width="96" height="96" alt="Markdown Viewer icon">

# Markdown Viewer

**Open a `.md` file in your browser and read it the way it was meant to look: GitHub-style, with Mermaid diagrams, ten themes and proper right-to-left text.**

[![CI](https://github.com/mehrtat/markdown-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/mehrtat/markdown-viewer/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/mehrtat/markdown-viewer)](https://github.com/mehrtat/markdown-viewer/releases/latest)
[![License: MIT](https://img.shields.io/github/license/mehrtat/markdown-viewer)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285f4)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Remote code: none](https://img.shields.io/badge/remote%20code-none-2ea44f)](#permissions--privacy)

**English** | [فارسی](README.fa.md)

<img src="docs/images/hero.png" alt="A Persian Markdown document rendered by Markdown Viewer: right-to-left text, left-to-right code and a Mermaid flowchart" width="900">

</div>

Markdown Viewer is a Manifest V3 extension for Opera and other Chromium browsers. When you open a Markdown file from disk (`file:///`) or from a server (`http(s)://`) that the browser would otherwise show as plain text, it renders the file in place. Nothing to configure, nothing sent anywhere, and it keeps working with Persian, Arabic and Hebrew documents.

## Features

| Feature | Details |
| --- | --- |
| **GitHub-style rendering** | GitHub Flavored Markdown: tables, task lists, block quotes, images and relative links (`other.md`, `img/a.png`). Heading anchors work, and leading YAML front matter is shown as a `yaml` block. |
| **Safe by default** | Output is sanitized with DOMPurify, because Markdown from the web is not always trusted. |
| **Syntax highlighting** | Fenced code blocks are highlighted with highlight.js. |
| **Mermaid diagrams** | `` ```mermaid `` blocks become diagrams. Mermaid is loaded only when the document has one, and a broken diagram shows its error and source without breaking the page. |
| **Automatic right-to-left** | Direction is decided per block, and the document direction follows the majority of blocks. Code is always left-to-right and inline code is isolated, so Persian sentences with `commands` stay intact. See [how it works](#how-it-works). |
| **10 themes** | `Auto` (follows the system light or dark setting) plus nine colour themes. They also colour code and diagrams. |
| **9 Persian fonts** | Eight bundled free fonts and a system option. The font also applies to Persian text inside code blocks. |
| **Auto-refresh** | Edit the file in your editor and the page updates by itself. Scroll position, raw or rendered view and the open table of contents are kept. |
| **Editor page** | Click the extension's toolbar icon to open a page with a text box on the left and a live preview on the right. Type or paste Markdown and get the same rendering, themes, fonts, diagrams and right-to-left handling as in the viewer. The text stays in that tab. See [Editor page](#editor-page). |
| **Toolbar** | Raw/Rendered switch, collapsible table of contents, auto-refresh switch, theme picker and font picker. Labels are in Persian for RTL documents and English otherwise. |
| **No remote code** | Every library and font ships inside the extension. |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/rtl-persian.png" alt="Persian document: RTL paragraphs, LTR code block, table and task list"><br><sub><b>Persian document.</b> RTL text, LTR code, table and task list.</sub></td>
    <td width="50%"><img src="docs/images/english.png" alt="English document with a code block and a Mermaid diagram below"><br><sub><b>English document.</b> GitHub-style typography with highlighted code.</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/images/mermaid.png" alt="A Mermaid sequence diagram in the GitHub Dark theme" width="50%"><br><sub><b>Mermaid diagram</b> drawn in the colours of the active theme (GitHub Dark).</sub></td>
  </tr>
</table>

### Themes at a glance

<table>
  <tr>
    <td width="33%"><img src="docs/images/theme-github-light.png" alt="GitHub Light theme"><br><sub><b>GitHub Light</b></sub></td>
    <td width="33%"><img src="docs/images/theme-github-dark.png" alt="GitHub Dark theme"><br><sub><b>GitHub Dark</b></sub></td>
    <td width="33%"><img src="docs/images/theme-dracula.png" alt="Dracula theme"><br><sub><b>Dracula</b></sub></td>
  </tr>
  <tr>
    <td width="33%"><img src="docs/images/theme-tokyo-night.png" alt="Tokyo Night theme"><br><sub><b>Tokyo Night</b></sub></td>
    <td width="33%"><img src="docs/images/theme-solarized-light.png" alt="Solarized Light theme"><br><sub><b>Solarized Light</b></sub></td>
    <td width="33%"><sub>Also available: <b>One Dark Pro</b>, <b>Monokai</b>, <b>Solarized Dark</b>, <b>Nord</b> and <b>Auto</b>.</sub></td>
  </tr>
</table>

## Installation

> [!IMPORTANT]
> To render local files (`file:///…`) you must switch on **Allow access to file URLs** on the extension's details page (`opera://extensions` or `chrome://extensions`, then *Details*). Without it the extension only works on `http(s)` pages.

### From GitHub Releases

1. Download `markdown-viewer-<version>.zip` from the [latest release](https://github.com/mehrtat/markdown-viewer/releases/latest). An optional `.sha256` file is next to it.
2. Unzip it into a folder you will keep (the browser loads the extension from there).
3. Open `opera://extensions` (or `chrome://extensions`).
4. Turn on **Developer mode**.
5. Click **Load unpacked** and select the unzipped folder.
6. Open the extension's **Details** and turn on **Allow access to file URLs** (see the note above).

### From source

Requires Node.js 22.22 or newer (CI uses Node 24).

```bash
git clone https://github.com/mehrtat/markdown-viewer.git
cd markdown-viewer
npm ci
npm run build      # unpacked extension in dist/
npm run package    # also writes dist/markdown-viewer-<version>.zip
```

Then load the `dist/` folder with **Load unpacked** as described above.

## Usage

Open any file whose name ends in `.md`, `.markdown`, `.mdown` or `.mkd`, for example by dragging it into the browser or opening `file:///home/you/notes/todo.md`. A small toolbar appears in the corner of the page:

| Control | What it does |
| --- | --- |
| **Raw / Rendered** | Switch between the rendered page and the original source text. |
| **Contents** | Open a table of contents built from the headings (shown when the document has more than one heading). |
| **Auto-refresh** | On by default. While the tab is visible, the file is re-read every second and the page re-renders when the text changes. Nothing happens if it did not change. The switch is remembered. |
| **Theme** | `Auto`, `GitHub Light`, `GitHub Dark`, `One Dark Pro`, `Dracula`, `Monokai`, `Solarized Light`, `Solarized Dark`, `Nord` or `Tokyo Night`. |
| **Font** | The Persian font, for RTL text. |

Theme and font are stored in `chrome.storage.local`, apply to every tab, change live in other open viewer tabs and are applied before the first paint, so the page does not flash.

### Editor page

Click the Markdown Viewer icon in the browser toolbar and a new tab opens with two panes side by side:

- **Left:** a text box. Type or paste Markdown. Spell checking is off and every line takes the direction of its own first letter, so Persian and English lines can be mixed.
- **Right:** the live preview. It updates as you type, with the same pipeline as the viewer: sanitized GitHub-style output, highlighted code, Mermaid diagrams and per-block right-to-left. It follows the text box as you scroll. The document direction applies to the preview only, so the panes never swap sides.

The toolbar above the panes has the contents list, the theme picker and the font picker, which share their setting with the viewer. There is no Raw switch and no auto-refresh here. Its labels are Persian when the browser's UI language is Persian and English otherwise. Links in the preview open in a new tab; `#heading` links scroll the preview.

The text is kept only in that tab (`sessionStorage`): it survives a reload and is gone when the tab is closed. It is not sent anywhere and not stored permanently. This page does not need **Allow access to file URLs**.

## How it works

```mermaid
flowchart TD
    A["Page opens"] --> B{"URL ends in<br/>.md .markdown .mdown .mkd?"}
    B -- "no" --> N["Page is left untouched"]
    B -- "yes" --> C{"Served as plain text?"}
    C -- "no" --> N
    C -- "yes" --> D["Render with marked,<br/>sanitize with DOMPurify"]
    D --> E["Set direction per block<br/>code stays left-to-right"]
    E --> F{"Has a mermaid block?"}
    F -- "no" --> H["Show the page"]
    F -- "yes" --> G["Service worker injects<br/>vendor/mermaid.min.js"]
    G --> I["Diagrams are drawn"]
    I --> H
    H --> R["Every second the service worker<br/>re-reads the file and compares it"]
    R -- "text changed" --> D
```

A content script runs on every `file:` and `http(s)` page but exits at once unless the page is a plain-text Markdown document (a `.md`-style path served as `text/plain`, `text/markdown` or `text/x-markdown`). Mermaid is injected by the service worker only for documents that contain a `mermaid` block.

The [editor page](#editor-page) is a separate extension page (`editor.html`), opened by the service worker when you click the toolbar icon. The content script does not run there. The page renders each change itself, off-screen, then swaps the preview in. The service worker cannot inject a script into an extension page, so the page loads `vendor/mermaid.min.js` with a script tag, and only once its text has a `mermaid` block.

A page script cannot read its own `file:///` URL, so auto-refresh goes through the service worker, which can when file access is allowed:

```mermaid
sequenceDiagram
    participant C as Content script
    participant S as Service worker
    participant F as File or server
    loop every second while the tab is visible
        C->>S: mv-fetch-source
        S->>F: fetch the page's own URL (no-store)
        F-->>S: current text
        S-->>C: text
        Note over C: same text, do nothing
    end
    Note over C: text changed: render off-screen,<br/>swap the article, restore scroll
```

### The direction rule

1. **Code is always left-to-right.** Fenced blocks are forced to `ltr`; inline code is an isolated left-to-right run, so a Persian sentence with a command in it does not get scrambled.
2. **Every block decides for itself.** For paragraphs, headings, list items, quotes and table cells the viewer counts strong right-to-left letters (Arabic, Hebrew, Syriac, Thaana and others) against left-to-right letters. URLs, e-mail addresses, code and diagrams are not counted. At least 60% right-to-left gives `rtl`, at most 40% gives `ltr`, and in between the first strong letter decides. A block that cannot decide (no letters, or an exact tie) inherits from its nearest decided ancestor.
3. **Lists and tables follow the majority of their items**, so bullets and columns land on the correct side.
4. **The document follows the majority of its decided blocks, not of its letters.** A Persian document stays right-to-left even when file paths, identifiers or one long English section contain more Latin letters. Only an exact tie in blocks falls back to the letter count.

## Themes

Every theme sets the page colours (background, text, links, borders, code, quotes, table stripes, toolbar, error box), the highlight.js token colours and the Mermaid diagram colours. Diagrams are redrawn when the theme changes.

| Theme | Kind |
| --- | --- |
| Auto (default) | GitHub Light or GitHub Dark, following the system setting live |
| GitHub Light | light |
| GitHub Dark | dark |
| One Dark Pro | dark |
| Dracula | dark |
| Monokai | dark |
| Solarized Light | light |
| Solarized Dark | dark |
| Nord | dark |
| Tokyo Night | dark |

Colour values follow the published palettes of the VS Code themes of the same names (MIT-licensed; colour values only). A unit test checks every theme: body text is at least 4.5:1 against the background, and code and comments at least 3:1 against the code background. A few palette values were nudged where the original misses that.

## Fonts

All files are woff2 and bundled, with their licence texts copied to `dist/licenses/` at build time. No commercial font is shipped. The font applies to right-to-left text (Persian blocks, the toolbar) and to Persian letters inside code; Latin letters in code stay monospace.

| Font | Licence |
| --- | --- |
| Vazirmatn (default) | OFL-1.1 |
| Sahel | OFL-1.1 |
| Samim | OFL-1.1 (glyphs from Open Sans: Apache-2.0) |
| Shabnam | OFL-1.1 (glyphs from Roboto: Apache-2.0) |
| Tanha | public-domain changes; Roboto glyphs Apache-2.0; DejaVu/Bitstream Vera licence |
| Estedad | OFL-1.1 (Arabic-script subset) |
| Noto Naskh Arabic | OFL-1.1 (Arabic-script subset) |
| Noto Sans Arabic | OFL-1.1 (Arabic-script subset) |
| System | Tahoma, Segoe UI and the browser default; no bundled file |

## Permissions & privacy

The extension collects nothing and sends nothing. There is no analytics, no account and no server of ours. It loads no remote code: Mermaid, the fonts and every other library are packaged in the extension.

| Permission | Why it is needed |
| --- | --- |
| `scripting` | Inject `vendor/mermaid.min.js` lazily, and only into tabs whose document has a Mermaid diagram. |
| `storage` | Remember your auto-refresh, theme and font choices in `chrome.storage.local`. |
| Host access: `file:///*`, `http://*/*`, `https://*/*` | Render Markdown files and re-read the page for auto-refresh. The service worker only fetches the URL of the tab that sent the message, never a URL taken from the message. |

The text you type on the editor page is not sent anywhere and is not stored outside the tab: it is not written to `chrome.storage`, only to that tab's `sessionStorage`. The browser does still request remote images the text refers to, as soon as they show up in the preview.

Like any web page, a Markdown document that links a remote image makes the browser request that image.

## Development

Node.js 22.22 or newer is needed (CI uses 24).

```bash
npm ci
npm run build         # dist/
npm run package       # dist/markdown-viewer-<version>.zip
npm run test:unit     # node:test + jsdom
npm test              # unit tests, then build and end-to-end tests
npm run screenshots   # regenerate docs/images/ from docs/demo/
```

The end-to-end suite loads the built extension into Chromium with Playwright, from a local server that serves fixtures as `text/plain`. It looks for Chromium at `/usr/bin/chromium`; set `CHROMIUM` to use another binary. Branded Google Chrome 137 and later ignores `--load-extension`, so use Chromium or Playwright's build (CI installs the latter). The suite also renders this README and `README.fa.md`, and writes a screenshot per theme and per font to `test/artifacts/`.

```text
src/
  manifest.json      MV3 manifest
  background.js      service worker: lazy Mermaid injection, re-reading the file, icon click
  content.js         entry: gatekeeping, rendering, toolbar, auto-refresh wiring
  early.js           document_start: applies theme and font before first paint
  render.js          Markdown to sanitized HTML (marked, DOMPurify, highlight.js)
  direction.js       per-block direction detection
  mermaid-render.js  lazy loading and theming of diagrams
  editor.html/.js/.css  the editor page opened by the toolbar icon
  toolbar.js         toolbar, table of contents, pickers
  themes.js          theme table and generated CSS
  fonts.js           font table and generated @font-face CSS
  refresh.js         change detection and polling
  *-store.js         theme and font persistence and cross-tab sync
scripts/             build, font sources, icons, screenshots
test/                unit/, e2e/ and fixtures/
docs/                demo/ documents and images/ screenshots
_locales/            extension name and description, editor page texts (en, fa)
.github/workflows/   ci.yml, release.yml
```

## Releasing

Releases follow git flow. Pushing a version tag triggers the release workflow:

1. `git flow release start <x.y.z>`, bump `version` in `package.json`, then `git flow release finish <x.y.z>`.
2. Push `main`, `develop` and the tag. Tags are bare `x.y.z`, without a `v`.
3. The `Release` Action checks out the tag, verifies it equals the `package.json` version, runs the same unit and end-to-end suite as CI, runs `npm run package`, and publishes `markdown-viewer-<version>.zip` plus its `.sha256` on the Releases page with generated notes.

To rebuild an existing release, run the `Release` workflow from the Actions tab with the tag as input (or `gh workflow run release.yml -f tag=1.3.1`). Its files are replaced.

CI itself (unit tests, build, end-to-end tests on Playwright's Chromium) runs on every push to `main`, `develop` and `feature/**`, and on every pull request.

## Contributing

Issues and pull requests are welcome. Branch from `develop` as `feature/<name>`, use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `ci:`, `chore:`), add a test for what you change and make sure `npm test` passes. If you change the README, keep `README.md` and `README.fa.md` in step.

## Credits

Libraries that ship in the extension:

| Library | Licence |
| --- | --- |
| [Mermaid](https://github.com/mermaid-js/mermaid) | MIT |
| [marked](https://github.com/markedjs/marked) and [marked-gfm-heading-id](https://github.com/markedjs/marked-gfm-heading-id) | MIT |
| [DOMPurify](https://github.com/cure53/DOMPurify) | MPL-2.0 or Apache-2.0 |
| [highlight.js](https://github.com/highlightjs/highlight.js) | BSD-3-Clause |

Their licence texts are copied to `dist/licenses/` at build time. Fonts and their licences are listed [above](#fonts); theme colours come from the MIT-licensed VS Code themes named in [Themes](#themes). Build and test tooling: esbuild, archiver, jsdom and Playwright.

## Limitations

- Only documents whose URL path ends in `.md`, `.markdown`, `.mdown` or `.mkd` and that the browser shows as plain text (`text/plain`, `text/markdown`, `text/x-markdown`) are rendered. If a server sends `application/octet-stream`, the browser downloads the file and the extension never sees it.
- Local files need **Allow access to file URLs**.
- Rendering is plain GitHub Flavored Markdown. Math, footnotes and GitHub-style alert callouts are not rendered specially.
- HTML inside Markdown is sanitized: scripts, `<style>`, `<form>` and inline `style` attributes are removed.
- The editor page has no raw view and no auto-refresh. Relative links and images in it do not resolve, because the text has no location.
- highlight.js runs with its common-languages bundle; other languages are shown as plain code.

## License

Markdown Viewer is released under the [MIT License](LICENSE). Bundled third-party libraries and fonts keep their own licences; see [Credits](#credits).
