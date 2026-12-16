# Markdown Viewer — نمایشگر مارک‌داون

[![CI](https://github.com/mehrtat/markdown-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/mehrtat/markdown-viewer/actions/workflows/ci.yml)

افزونهٔ Opera (و هر مرورگر مبتنی بر Chromium) با Manifest V3 که فایل‌های Markdown را زیبا نمایش می‌دهد.

## امکانات

- نمایش فایل‌های `.md`، `.markdown`، `.mdown` و `.mkd` از آدرس‌های `file:///…` و هم‌چنین `http(s)` (وقتی سند متن ساده است).
- ظاهر تمیز شبیه گیت‌هاب، با جدول، لیست کارها (checkbox)، نقل‌قول و تصویر. پوستهٔ پیش‌فرض (`Auto`) همان گیت‌هاب روشن یا تیره است و زنده از تنظیم روشن/تیرهٔ سیستم پیروی می‌کند.
- **پوسته‌های رنگی قابل انتخاب** از نوار ابزار: `Auto`، `GitHub Light`، `GitHub Dark`، `One Dark Pro`، `Dracula`، `Monokai`، `Solarized Light`، `Solarized Dark`، `Nord` و `Tokyo Night` (رنگ‌ها از پالت‌های منتشرشدهٔ همین پوسته‌های VS Code با مجوز MIT گرفته شده است). هر پوسته رنگ صفحه (پس‌زمینه، متن، پیوند، حاشیه، کد، نقل‌قول، راه‌راه جدول، نوار ابزار، جعبهٔ خطا) و رنگ‌بندی کد highlight.js و رنگ نمودارهای Mermaid را تعیین می‌کند. با عوض‌شدن پوسته نمودارها دوباره کشیده می‌شوند. انتخاب شما در `chrome.storage.local` ذخیره می‌شود، برای همهٔ زبانه‌ها اعمال می‌شود، در زبانه‌های بازِ دیگر هم همان لحظه عوض می‌شود و پیش از اولین نمایش صفحه اعمال می‌شود تا چشمک نزند. تازه‌سازی خودکار پوسته را حفظ می‌کند. نسبت کنتراست متن به پس‌زمینه در همهٔ پوسته‌ها دست‌کم ۴٫۵ به ۱ و برای کد و توضیحات (comment) دست‌کم ۳ به ۱ است و یک آزمون واحد آن را بررسی می‌کند.
- پیوندها و تصویرهای نسبی (مثل `other.md` یا `img/a.png`) درست کار می‌کنند.
- رنگ‌بندی کد با highlight.js.
- نمودارهای **Mermaid** در بلوک‌های ` ```mermaid `. اگر نمودار خطای نحوی داشته باشد، پیام خطا و متن نمودار نمایش داده می‌شود و بقیهٔ صفحه سالم می‌ماند. کتابخانهٔ Mermaid فقط وقتی بارگذاری می‌شود که سند بلوک Mermaid داشته باشد.
- **راست‌چین خودکار**: جهت هر بلوک (پاراگراف، عنوان، آیتم لیست، نقل‌قول، سلول جدول و …) از روی اکثریت حروف قوی راست‌به‌چپ یا چپ‌به‌راست تعیین می‌شود. متن داخل `code`، نشانی‌های اینترنتی و Mermaid شمرده نمی‌شود. جهت لیست‌ها و جدول‌ها بر اساس اکثریت آیتم‌هایشان تعیین می‌شود (نقطهٔ لیست و ستون‌های جدول سمت درست قرار می‌گیرند). جهت کل سند بر اساس اکثریت **بلوک‌ها** تعیین می‌شود، نه شمار حروف: سندی که بیشتر بلوک‌هایش فارسی است راست‌چین می‌ماند، حتی اگر مسیرها و نام‌های لاتین یا یک بخش انگلیسی بلند شمار حروف لاتین را بالا ببرند. اگر شمار بلوک‌های راست‌به‌چپ و چپ‌به‌راست برابر باشد، شمار حروف تصمیم می‌گیرد. بلوکی که خودش تعیین نشود (مثلاً عنوانی با ۵ حرف فارسی و ۵ حرف لاتین) جهت را از نزدیک‌ترین والد می‌گیرد.
- **کد همیشه چپ‌به‌راست** است، حتی داخل سند، لیست یا نقل‌قول فارسی. کد درون‌خطی در متن فارسی به‌صورت یک تکهٔ LTR جدا (isolate) نمایش داده می‌شود تا جمله به‌هم نریزد.
- **فونت فارسی قابل انتخاب** از نوار ابزار: «وزیرمتن» (Vazirmatn، پیش‌فرض)، «ساحل» (Sahel)، «صمیم» (Samim)، «شبنم» (Shabnam)، «تنها» (Tanha)، «استعداد» (Estedad)، `Noto Naskh Arabic`، `Noto Sans Arabic` و «سیستم» (Tahoma و Segoe UI و فونت پیش‌فرض سیستم، بدون فایل همراه). فایل‌ها به‌صورت woff2 همراه افزونه‌اند (برای هر فونت یک فایل معمولی و یک فایل ضخیم، برای وزیرمتن یک فایل متغیر؛ فایل‌های Estedad و Noto فقط زیرمجموعهٔ عربی را دارند) و همه با مجوز آزاد (OFL، یا Apache و مالکیت عمومی برای تنها)؛ مجوز هر فونت هنگام build در `dist/licenses/` کپی می‌شود. فونت برای متن راست‌به‌چپ (بلوک‌های فارسی، نوار ابزار) و برای حروف فارسی داخل کد اعمال می‌شود؛ در کد، حروف لاتین هم‌چنان تک‌فاصله (monospace) می‌مانند و فقط حروف عربی/فارسی با فونت انتخابی کشیده می‌شوند (همان ترفند `unicode-range`). انتخاب شما مثل پوسته در `chrome.storage.local` ذخیره می‌شود، در زبانه‌های بازِ دیگر همان لحظه عوض می‌شود، پیش از اولین نمایش صفحه اعمال می‌شود و تازه‌سازی خودکار آن را حفظ می‌کند. با عوض‌شدن فونت نمودارهای Mermaid دوباره کشیده می‌شوند، چون اندازهٔ برچسب‌ها به فونت بستگی دارد (برای دو فونت Noto که قد خط‌شان از جعبهٔ برچسب Mermaid بلندتر است، `ascent-override` و `descent-override` در `@font-face` تنظیم شده است).
- نوار ابزار کوچک در گوشهٔ صفحه: سوییچ «متن خام / نمایش»، فهرست مطالب (قابل بازشدن)، سوییچ «تازه‌سازی خودکار»، فهرست انتخاب «پوسته» و فهرست انتخاب «فونت». برچسب‌ها برای سند فارسی فارسی (متن خام، فهرست، تازه‌سازی خودکار، پوسته، فونت) و برای بقیه انگلیسی است؛ نام پوسته‌ها همیشه انگلیسی و نام فونت‌ها همیشه به نام خودشان می‌ماند.
- **تازه‌سازی خودکار**: وقتی فایل Markdown روی دیسک (یا روی سرور) تغییر کند، صفحه خودش دوباره رندر می‌شود؛ بدون نیاز به F5. جای اسکرول، حالت «متن خام / نمایش» و باز بودن فهرست مطالب حفظ می‌شود، جهت‌ها و نمودارهای Mermaid دوباره اعمال می‌شوند و اگر متن تغییری نکرده باشد هیچ چیز دست نمی‌خورد. فایل هر یک ثانیه فقط وقتی زبانهٔ مرورگر دیده می‌شود بررسی می‌شود (در زبانهٔ پنهان متوقف است و با برگشتن به آن فوراً یک بار بررسی می‌شود). اگر خواندن فایل شکست بخورد (مثلاً سرور قطع باشد) پیام خطایی نمایش داده نمی‌شود، فاصلهٔ بررسی‌ها بیشتر می‌شود و صفحه همان‌طور که هست می‌ماند. با دکمهٔ «تازه‌سازی خودکار» در نوار ابزار می‌توان آن را خاموش کرد؛ این تنظیم در `chrome.storage.local` ذخیره می‌شود و پیش‌فرض روشن است.
- محتوای رندرشده با DOMPurify پاک‌سازی می‌شود (فایل‌های مارک‌داون ممکن است قابل‌اعتماد نباشند). هیچ کد از راه دور بارگذاری نمی‌شود؛ همهٔ کتابخانه‌ها داخل افزونه هستند.

## نحوهٔ کار

نمودار زیر مسیر یک صفحه را از باز شدن تا نمایش نهایی نشان می‌دهد.

```mermaid
flowchart TD
    A["صفحه باز می‌شود"] --> B{"پسوند آدرس md یا markdown (یا mdown و mkd) است؟"}
    B -- "خیر" --> N["صفحه دست‌نخورده می‌ماند"]
    B -- "بله" --> C{"نوع محتوا متن ساده است؟"}
    C -- "خیر" --> N
    C -- "بله" --> D["رندر با marked<br/>و پاک‌سازی با DOMPurify"]
    D --> E["تعیین جهت‌ها<br/>متن راست‌به‌چپ راست‌چین می‌شود<br/>و کد همیشه چپ‌به‌راست است"]
    E --> F{"سند بلوک mermaid دارد؟"}
    F -- "خیر" --> H["نمایش صفحه"]
    F -- "بله" --> G["سرویس‌ورکر فایل زیر را تزریق می‌کند"]
    G --> J["vendor/<br/>mermaid.min.js"]
    J --> I["نمودارها کشیده می‌شوند"]
    I --> H
    H --> R["هر ثانیه سرویس‌ورکر فایل را دوباره می‌خواند<br/>و محتوا را با آخرین نسخه مقایسه می‌کند"]
    R -- "محتوا تغییر کرده" --> D
```

بارگذاری Mermaid تنبل است: فقط وقتی سند بلوک `mermaid` داشته باشد، محتوای اسکریپت از سرویس‌ورکر خواسته می‌شود.

```mermaid
sequenceDiagram
    participant C as Content script
    participant S as Service worker
    participant M as Mermaid
    C->>S: mv-load-mermaid
    S->>M: inject vendor/mermaid.min.js
    S-->>C: ok: true
    C->>M: parse and render each block
    M-->>C: SVG
```

تازه‌سازی خودکار: اسکریپت صفحه نمی‌تواند آدرس `file:///` را خودش بخواند (مبدأ صفحه مبهم است و `fetch` رد می‌شود)، اما سرویس‌ورکر با دسترسی به آدرس‌های فایل می‌تواند. اسکریپت صفحه هر ثانیه از سرویس‌ورکر متن فعلی را می‌خواهد.

```mermaid
sequenceDiagram
    participant C as Content script
    participant S as Service worker
    participant F as File or server
    loop every second while the tab is visible
        C->>S: mv-fetch-source
        S->>F: fetch URL (no-store)
        F-->>S: current text
        S-->>C: text
        Note over C: same text, do nothing
    end
    Note over C: text changed: render off-screen,<br/>swap the article, restore scroll
```

## ساخت (Build)

نیاز: Node.js 20 یا جدیدتر.

```bash
npm install
npm run build      # پوشهٔ dist/ (افزونهٔ آمادهٔ بارگذاری)
npm run package    # dist/markdown-viewer-<version>.zip
```

## نصب در Opera

1. `npm run build` را اجرا کنید.
2. در Opera آدرس `opera://extensions` را باز کنید.
3. گزینهٔ **Developer mode** را روشن کنید.
4. روی **Load unpacked** بزنید و پوشهٔ `dist/` را انتخاب کنید. (یا فایل zip ساخته‌شده را روی صفحه بکشید و رها کنید.)
5. **مهم:** برای دیدن فایل‌های محلی (`file:///…`) در صفحهٔ همین افزونه گزینهٔ **Allow access to file URLs** را روشن کنید. بدون این گزینه افزونه فقط روی آدرس‌های `http(s)` کار می‌کند.

> نکته: اگر سرور فایل `.md` را با نوع `application/octet-stream` یا مشابه بفرستد، مرورگر آن را دانلود می‌کند و افزونه نمی‌تواند چیزی نمایش دهد. افزونه فقط روی اسنادی کار می‌کند که مرورگر آن‌ها را به‌صورت متن ساده (`text/plain`، `text/markdown`، `text/x-markdown`) نشان می‌دهد.

## آزمون‌ها

```bash
npm test           # آزمون واحد (node:test + jsdom) و آزمون سرتاسری (Chromium + افزونه)
```

آزمون سرتاسری از `/usr/bin/chromium` استفاده می‌کند (با متغیر `CHROMIUM` قابل تغییر است) و افزونه را با `--load-extension` بارگذاری می‌کند. تصویر نمونه در `test/artifacts/sample.png`، تصویر نمونه در هر پوسته در `test/artifacts/themes/<theme>.png` و تصویر نمونه در هر فونت در `test/artifacts/fonts/<font>.png` ذخیره می‌شود (با متغیرهای `MV_SHOT_DIR` برای پوسته‌ها و `MV_FONT_SHOT_DIR` برای فونت‌ها در یک پوشهٔ دوم هم ذخیره می‌شود). آزمون سرتاسری خود `README.md` این مخزن را هم رندر می‌کند.

## ساختار

| مسیر | کار |
| --- | --- |
| `src/direction.js` | تشخیص جهت متن و اعمال `dir` روی بلوک‌ها |
| `src/render.js` | Markdown به HTML پاک‌سازی‌شده، استخراج بلوک‌های Mermaid |
| `src/content.js` | چسب افزونه (شرط‌های ورود، جایگزینی صفحه) |
| `src/mermaid-render.js` | بارگذاری تنبل و رندر Mermaid با رنگ‌های پوستهٔ فعال، رندر دوباره با تغییر پوسته یا فونت، حافظهٔ نمودارهای بدون تغییر |
| `src/toolbar.js` | نوار ابزار، فهرست مطالب، دکمهٔ تازه‌سازی خودکار و انتخاب پوسته و فونت |
| `src/themes.js` | جدول پوسته‌ها (پالت صفحه و کد)، تولید CSS هر پوسته، متغیرهای تم Mermaid و محاسبهٔ کنتراست WCAG |
| `src/theme-store.js` | ذخیره و خواندن پوسته در `chrome.storage.local` و هم‌گام‌سازی بین زبانه‌ها |
| `src/fonts.js` | جدول فونت‌های فارسی، تولید `@font-face` و متغیرهای CSS هر فونت (با نسخهٔ `Code` فقط برای حروف عربی در کد) و پشتهٔ فونت Mermaid |
| `src/font-store.js` | ذخیره و خواندن فونت در `chrome.storage.local` و هم‌گام‌سازی بین زبانه‌ها |
| `src/early.js` | اسکریپت `document_start` که پوسته و فونت را پیش از اولین نمایش روی صفحه می‌گذارد |
| `src/refresh.js` | تشخیص تغییر و زمان‌بند بررسی دوره‌ای (بدون وابستگی به API افزونه) |
| `src/background.js` | سرویس‌ورکر: تزریق `vendor/mermaid.min.js` در صورت نیاز و خواندن دوبارهٔ متن فایل |
| `scripts/build.mjs` | ساخت `dist/` و zip |
| `scripts/font-sources.mjs` | مسیر هر فایل فونت و مجوزش در `node_modules` |

## دسترسی‌های افزونه

- `scripting`: تزریق تنبل `vendor/mermaid.min.js` فقط در صفحه‌هایی که نمودار دارند.
- `storage`: فقط برای یادآوری تنظیم «تازه‌سازی خودکار»، پوسته و فونت انتخابی (`chrome.storage.local`).
- دسترسی به میزبان‌های `file:///*` و `http(s)://*/*`: برای نمایش فایل‌ها و خواندن دوبارهٔ همان صفحه. سرویس‌ورکر فقط آدرس همان زبانه‌ای را که پیام فرستاده می‌خواند، نه آدرسی که در پیام آمده باشد.

## انتشار خودکار

- **ادغام پیوسته (CI):** با هر push به `main`، `develop` و شاخه‌های `feature/**` و با هر pull request، GitHub Actions آزمون واحد، build و آزمون سرتاسری را روی Chromium نصب‌شده با Playwright اجرا می‌کند.
- **انتشار:** پس از `git flow release finish` و push شدن تگ (مثل `1.3.1`، بدون پیشوند `v`)، Action تگ را بیرون می‌کشد، بررسی می‌کند که تگ با `version` در `package.json` برابر باشد، همان مجموعه آزمون‌های CI را اجرا می‌کند، با `npm run package` فایل `markdown-viewer-<version>.zip` را می‌سازد و همراه با فایل `.sha256` آن در صفحهٔ Releases منتشر می‌کند (با یادداشت‌های تولیدشدهٔ خودکار).
- **ساخت دوبارهٔ یک تگ موجود:** در GitHub به Actions، سپس Release بروید، Run workflow را بزنید و تگ را وارد کنید (یا `gh workflow run release.yml -f tag=1.3.0`). اگر Release از قبل باشد، فایل‌هایش جایگزین می‌شود.

## مجوزها

کد این پروژه با مجوز MIT منتشر می‌شود. مجوز کتابخانه‌های همراه (Mermaid، marked، DOMPurify، highlight.js، marked-gfm-heading-id) و فونت‌های همراه (Vazirmatn، Sahel، Samim، Shabnam، Tanha، Estedad، Noto Naskh Arabic و Noto Sans Arabic) هنگام build در `dist/licenses/` کپی می‌شود. فونت‌های تجاری (مثل IRANSans و Yekan) همراه نیستند.

---

## English

**Markdown Viewer** is a Manifest V3 extension for Opera and other Chromium browsers that renders Markdown files opened in the browser (`file:///` and `http(s)` URLs ending in `.md`, `.markdown`, `.mdown`, `.mkd` and served as plain text).

**CI and releases:** GitHub Actions runs the unit tests, the build and the e2e tests (Playwright's Chromium) on every push to `main`, `develop` and `feature/**` and on every pull request. Pushing a version tag (`x.y.z`, no `v`) after `git flow release finish` runs the same suite, checks that the tag equals `package.json`'s version, packages the extension and publishes `markdown-viewer-<version>.zip` plus a `.sha256` file on the Releases page; an existing tag can be rebuilt with the `Release` workflow (`workflow_dispatch`, input `tag`).

- GitHub-like layout, GFM tables, task lists, syntax highlighting.
- Colour themes, picked from a `<select>` in the toolbar: `Auto` (default: GitHub Light/Dark, following `prefers-color-scheme` live), `GitHub Light`, `GitHub Dark`, `One Dark Pro`, `Dracula`, `Monokai`, `Solarized Light`, `Solarized Dark`, `Nord` and `Tokyo Night`. The colours are taken from the published palettes of the well-known VS Code themes of the same names (MIT-licensed; colour values only). A theme sets the page palette (background, text, muted text, borders, links, code and inline-code backgrounds, blockquote, table stripes, toolbar, error box), the highlight.js token colours and the Mermaid colours (`theme: 'base'` with `themeVariables` derived from the palette; diagrams are re-rendered on a theme change). Themes are generated from one table (`src/themes.js`) as `[data-mv-theme="..."]` custom-property sets on `<html>`. The choice is stored in `chrome.storage.local`, applies to all tabs, syncs live to other open viewer tabs and is applied before the first paint (a `document_start` script reads it). Auto-refresh keeps the theme. Body text is at least 4.5:1 against the background and code text and comments at least 3:1 against the code background in every theme (a unit test computes WCAG contrast from the table; a few palette values are nudged where the original misses that, e.g. the Solarized greys and the Nord, Tokyo Night comment colours).
- Mermaid diagrams (loaded lazily, only when a document has a `mermaid` block; errors show the message and the source).
- Automatic RTL: every block gets `dir` by counting strong RTL vs LTR letters (ignoring inline code, URLs and Mermaid); lists and tables follow the majority of their items. The whole document follows the majority of its decided blocks, not of its letters, so a Persian document stays RTL although its paths, identifiers or a long English section hold more Latin letters; only an exact block tie falls back to the letter count. A block that is itself undecided (for example a heading with 5 Persian and 5 Latin letters) inherits the direction of its nearest ancestor. Code is always LTR; inline code is an isolated LTR run.
- Selectable Persian font, picked in the toolbar: Vazirmatn (default), Sahel, Samim, Shabnam, Tanha, Estedad, Noto Naskh Arabic, Noto Sans Arabic and `System` (Tahoma, Segoe UI, sans-serif; no bundled file). All files are woff2, regular + bold (a variable file for Vazirmatn; Estedad and the Noto fonts are Arabic-script subsets) and under free licences (OFL; Apache-2.0 and public domain for Tanha), copied with their licence texts to `dist/licenses/`; no commercial font is bundled. The font applies to RTL text and to the Persian characters inside code blocks (the `Code` variant of each face is restricted to Arabic-script ranges with `unicode-range`, so Latin code stays monospace). Like the theme, it is stored in `chrome.storage.local`, syncs live to other open viewer tabs, is applied before the first paint (`early.js`) and kept by auto-refresh. Mermaid diagrams are drawn again on a font change, because label sizes depend on the font (the two Noto faces get `ascent-override`/`descent-override` so their content area fits Mermaid's one-line label box; an e2e test checks label fit in every font).
- Output is sanitized with DOMPurify; all libraries are bundled (no remote code).
- Toolbar: Raw/Rendered toggle, a collapsible table of contents, an auto-refresh switch, the theme picker and the font picker (labels in Persian for RTL documents, English otherwise: "پوسته"/"Theme", "فونت"/"Font"; theme names stay in English and font names stay in their own names).
- Auto-refresh (live reload): when the opened file changes on disk or on the server, the page re-renders by itself. Scroll position, the raw/rendered view and the open table of contents are kept; directions and Mermaid diagrams are applied again; nothing happens if the text is unchanged. The file is polled every second while the tab is visible (paused in hidden tabs, polled at once when the tab becomes visible), with a quiet back-off when reading fails. The text is re-read by the service worker, because a content script cannot fetch its own `file:///` URL. The switch defaults to on and is stored in `chrome.storage.local`.
- Permissions: `scripting` (lazy Mermaid injection), `storage` (the auto-refresh, theme and font settings) and host access to `file:///*` and `http(s)://*/*`.

Build and install:

```bash
npm install
npm run build     # -> dist/
npm run package   # -> dist/markdown-viewer-<version>.zip
```

Open `opera://extensions`, enable Developer mode, click "Load unpacked" and pick `dist/`. To view local files, enable **Allow access to file URLs** on the extension's details page.

Tests: `npm test` (unit tests with `node:test` + jsdom, then an end-to-end run in Chromium with the built extension loaded; the end-to-end run also renders this repository's own `README.md` and takes a screenshot of the sample in every font, into `test/artifacts/fonts/`, or additionally into `$MV_FONT_SHOT_DIR`).
