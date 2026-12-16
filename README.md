# Markdown Viewer — نمایشگر مارک‌داون

افزونهٔ Opera (و هر مرورگر مبتنی بر Chromium) با Manifest V3 که فایل‌های Markdown را زیبا نمایش می‌دهد.

## امکانات

- نمایش فایل‌های `.md`، `.markdown`، `.mdown` و `.mkd` از آدرس‌های `file:///…` و هم‌چنین `http(s)` (وقتی سند متن ساده است).
- ظاهر تمیز شبیه گیت‌هاب، با تم روشن و تیره (طبق تنظیم سیستم)، جدول، لیست کارها (checkbox)، نقل‌قول و تصویر.
- پیوندها و تصویرهای نسبی (مثل `other.md` یا `img/a.png`) درست کار می‌کنند.
- رنگ‌بندی کد با highlight.js.
- نمودارهای **Mermaid** در بلوک‌های ` ```mermaid `. اگر نمودار خطای نحوی داشته باشد، پیام خطا و متن نمودار نمایش داده می‌شود و بقیهٔ صفحه سالم می‌ماند. کتابخانهٔ Mermaid فقط وقتی بارگذاری می‌شود که سند بلوک Mermaid داشته باشد.
- **راست‌چین خودکار**: جهت هر بلوک (پاراگراف، عنوان، آیتم لیست، نقل‌قول، سلول جدول و …) از روی اکثریت حروف قوی راست‌به‌چپ یا چپ‌به‌راست تعیین می‌شود. متن داخل `code`، نشانی‌های اینترنتی و Mermaid شمرده نمی‌شود. جهت کل سند، لیست‌ها و جدول‌ها هم بر اساس اکثریت تعیین می‌شود (نقطهٔ لیست و ستون‌های جدول سمت درست قرار می‌گیرند).
- **کد همیشه چپ‌به‌راست** است، حتی داخل سند، لیست یا نقل‌قول فارسی. کد درون‌خطی در متن فارسی به‌صورت یک تکهٔ LTR جدا (isolate) نمایش داده می‌شود تا جمله به‌هم نریزد.
- فونت وزیرمتن (Vazirmatn، مجوز OFL) برای متن راست‌به‌چپ.
- نوار ابزار کوچک در گوشهٔ صفحه: سوییچ «متن خام / نمایش» و فهرست مطالب (قابل بازشدن). برچسب‌ها برای سند فارسی فارسی و برای بقیه انگلیسی است.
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

آزمون سرتاسری از `/usr/bin/chromium` استفاده می‌کند (با متغیر `CHROMIUM` قابل تغییر است) و افزونه را با `--load-extension` بارگذاری می‌کند. تصویر نمونه در `test/artifacts/sample.png` ذخیره می‌شود.

## ساختار

| مسیر | کار |
| --- | --- |
| `src/direction.js` | تشخیص جهت متن و اعمال `dir` روی بلوک‌ها |
| `src/render.js` | Markdown به HTML پاک‌سازی‌شده، استخراج بلوک‌های Mermaid |
| `src/content.js` | چسب افزونه (شرط‌های ورود، جایگزینی صفحه) |
| `src/mermaid-render.js` | بارگذاری تنبل و رندر Mermaid، پیروی از تم |
| `src/toolbar.js` | نوار ابزار و فهرست مطالب |
| `src/background.js` | سرویس‌ورکر: تزریق `vendor/mermaid.min.js` در صورت نیاز |
| `scripts/build.mjs` | ساخت `dist/` و zip |

## مجوزها

کد این پروژه با مجوز MIT منتشر می‌شود. مجوز کتابخانه‌های همراه (Mermaid، marked، DOMPurify، highlight.js، marked-gfm-heading-id و فونت Vazirmatn) هنگام build در `dist/licenses/` کپی می‌شود.

---

## English

**Markdown Viewer** is a Manifest V3 extension for Opera and other Chromium browsers that renders Markdown files opened in the browser (`file:///` and `http(s)` URLs ending in `.md`, `.markdown`, `.mdown`, `.mkd` and served as plain text).

- GitHub-like layout, light/dark theme, GFM tables, task lists, syntax highlighting.
- Mermaid diagrams (loaded lazily, only when a document has a `mermaid` block; errors show the message and the source).
- Automatic RTL: every block gets `dir` by counting strong RTL vs LTR letters (ignoring inline code, URLs and Mermaid); the document, lists and tables follow their majority. Code is always LTR; inline code is an isolated LTR run.
- Output is sanitized with DOMPurify; all libraries are bundled (no remote code).
- Toolbar: Raw/Rendered toggle and a collapsible table of contents.

Build and install:

```bash
npm install
npm run build     # -> dist/
npm run package   # -> dist/markdown-viewer-<version>.zip
```

Open `opera://extensions`, enable Developer mode, click "Load unpacked" and pick `dist/`. To view local files, enable **Allow access to file URLs** on the extension's details page.

Tests: `npm test` (unit tests with `node:test` + jsdom, then an end-to-end run in Chromium with the built extension loaded).
