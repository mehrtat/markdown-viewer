<div align="center">

<img src="assets/icons/icon128.png" width="96" height="96" alt="نشان نمایشگر مارک‌داون">

# نمایشگر مارک‌داون

**فایل `.md` را در مرورگر باز کنید و همان‌طور که باید دیده شود بخوانید: ظاهر شبیه گیت‌هاب، نمودار Mermaid، ده پوسته و راست‌چین واقعی.**

[![CI](https://github.com/mehrtat/markdown-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/mehrtat/markdown-viewer/actions/workflows/ci.yml)
[![آخرین نسخه](https://img.shields.io/github/v/release/mehrtat/markdown-viewer)](https://github.com/mehrtat/markdown-viewer/releases/latest)
[![مجوز MIT](https://img.shields.io/github/license/mehrtat/markdown-viewer)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285f4)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Remote code: none](https://img.shields.io/badge/remote%20code-none-2ea44f)](#privacy)

[English](README.md) | **فارسی**

<img src="docs/images/hero.png" alt="یک سند فارسی در نمایشگر مارک‌داون: متن راست‌چین، کد چپ‌چین و یک نمودار Mermaid" width="900">

</div>

نمایشگر مارک‌داون یک افزونهٔ Manifest V3 برای Opera و دیگر مرورگرهای مبتنی بر Chromium است. وقتی فایل Markdown را از روی دیسک (`file:///`) یا از یک سرور (`http(s)://`) باز می‌کنید و مرورگر آن را فقط به‌صورت متن ساده نشان می‌دهد، افزونه همان‌جا آن را رندر می‌کند. تنظیم خاصی لازم نیست، هیچ داده‌ای به جایی فرستاده نمی‌شود و با سندهای فارسی، عربی و عبری هم درست کار می‌کند.

## امکانات

| امکان | توضیح |
| --- | --- |
| **رندر شبیه گیت‌هاب** | Markdown گیت‌هاب (GFM): جدول، فهرست کارها، نقل‌قول، تصویر و پیوندهای نسبی (`other.md`، `img/a.png`). لنگر عنوان‌ها کار می‌کند و front matter ابتدای فایل (YAML) به‌صورت یک بلوک `yaml` نشان داده می‌شود. |
| **ایمن به‌طور پیش‌فرض** | خروجی با DOMPurify پاک‌سازی می‌شود، چون مارک‌داونی که از وب می‌آید همیشه قابل‌اعتماد نیست. |
| **رنگ‌بندی کد** | بلوک‌های کد با highlight.js رنگ‌آمیزی می‌شوند. |
| **نمودار Mermaid** | بلوک‌های `` ```mermaid `` به نمودار تبدیل می‌شوند. Mermaid فقط وقتی بارگذاری می‌شود که سند نمودار داشته باشد. اگر نمودار خطا داشته باشد، پیام خطا و متن نمودار نشان داده می‌شود و بقیهٔ صفحه سالم می‌ماند. |
| **راست‌چین خودکار** | جهت هر بلوک جدا تعیین می‌شود و جهت کل سند از روی اکثریت بلوک‌ها می‌آید. کد همیشه چپ‌به‌راست است و کد درون‌خطی جدا (isolate) می‌شود، پس جملهٔ فارسی با `دستور` وسطش به‌هم نمی‌ریزد. [نحوهٔ کار](#how-it-works) را ببینید. |
| **۱۰ پوسته** | `Auto` (پیرو تنظیم روشن یا تیرهٔ سیستم) و نه پوستهٔ رنگی. پوسته کد و نمودارها را هم رنگ می‌کند. |
| **۹ فونت فارسی** | هشت فونت آزاد همراه افزونه و یک گزینهٔ سیستمی. فونت برای حروف فارسی داخل کد هم اعمال می‌شود. |
| **تازه‌سازی خودکار** | فایل را در ویرایشگر تغییر دهید تا صفحه خودش به‌روز شود. جای اسکرول، حالت «متن خام» یا «نمایش» و باز بودن فهرست مطالب حفظ می‌شود. |
| **صفحهٔ ویرایشگر** | روی نشان افزونه در نوار ابزار مرورگر بزنید تا صفحه‌ای باز شود که در سمت چپ یک کادر متن و در سمت راست پیش‌نمایش زندهٔ آن را دارد. مارک‌داون را بنویسید یا جای‌گذاری کنید؛ رندر، پوسته‌ها، فونت‌ها، نمودارها و راست‌چین خودکار همان‌هایی است که در نمایشگر هست. متن فقط در همان زبانه می‌ماند. [صفحهٔ ویرایشگر](#editor-page) را ببینید. |
| **نوار ابزار** | سوییچ متن خام و نمایش، فهرست مطالب قابل‌بازشدن، سوییچ تازه‌سازی خودکار، انتخاب پوسته و انتخاب فونت. برچسب‌ها برای سند راست‌به‌چپ فارسی و برای بقیه انگلیسی است. |
| **بدون کد از راه دور** | همهٔ کتابخانه‌ها و فونت‌ها داخل خود افزونه هستند. |

## تصویرها

<table>
  <tr>
    <td width="50%"><img src="docs/images/rtl-persian.png" alt="سند فارسی: پاراگراف‌های راست‌چین، بلوک کد چپ‌چین، جدول و فهرست کارها"><br><sub><b>سند فارسی.</b> متن راست‌چین، کد چپ‌چین، جدول و فهرست کارها.</sub></td>
    <td width="50%"><img src="docs/images/english.png" alt="سند انگلیسی با یک بلوک کد و یک نمودار Mermaid در ادامه"><br><sub><b>سند انگلیسی.</b> تایپوگرافی شبیه گیت‌هاب و کد رنگ‌بندی‌شده.</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/images/mermaid.png" alt="یک نمودار توالی Mermaid در پوستهٔ GitHub Dark" width="50%"><br><sub><b>نمودار Mermaid</b> با رنگ‌های پوستهٔ فعال (GitHub Dark).</sub></td>
  </tr>
</table>

### نگاهی به پوسته‌ها

<table>
  <tr>
    <td width="33%"><img src="docs/images/theme-github-light.png" alt="پوستهٔ GitHub Light"><br><sub><b>GitHub Light</b></sub></td>
    <td width="33%"><img src="docs/images/theme-github-dark.png" alt="پوستهٔ GitHub Dark"><br><sub><b>GitHub Dark</b></sub></td>
    <td width="33%"><img src="docs/images/theme-dracula.png" alt="پوستهٔ Dracula"><br><sub><b>Dracula</b></sub></td>
  </tr>
  <tr>
    <td width="33%"><img src="docs/images/theme-tokyo-night.png" alt="پوستهٔ Tokyo Night"><br><sub><b>Tokyo Night</b></sub></td>
    <td width="33%"><img src="docs/images/theme-solarized-light.png" alt="پوستهٔ Solarized Light"><br><sub><b>Solarized Light</b></sub></td>
    <td width="33%"><sub>پوسته‌های دیگر: <b>One Dark Pro</b>، <b>Monokai</b>، <b>Solarized Dark</b>، <b>Nord</b> و <b>Auto</b>.</sub></td>
  </tr>
</table>

## نصب

> [!IMPORTANT]
> برای نمایش فایل‌های محلی (`file:///…`) باید در صفحهٔ جزئیات افزونه (`opera://extensions` یا `chrome://extensions` و سپس *Details*) گزینهٔ **Allow access to file URLs** را روشن کنید. بدون آن افزونه فقط روی صفحه‌های `http(s)` کار می‌کند.

### از GitHub Releases

1. فایل `markdown-viewer-<version>.zip` را از [آخرین نسخه](https://github.com/mehrtat/markdown-viewer/releases/latest) دانلود کنید. فایل `.sha256` کنار آن برای بررسی سلامت فایل است و دانلودش اختیاری است.
2. زیپ را در پوشه‌ای باز کنید که نگهش می‌دارید (مرورگر افزونه را از همان‌جا بارگذاری می‌کند).
3. آدرس `opera://extensions` (یا `chrome://extensions`) را باز کنید.
4. گزینهٔ **Developer mode** را روشن کنید.
5. روی **Load unpacked** بزنید و پوشهٔ بازشده را انتخاب کنید.
6. در **Details** افزونه، گزینهٔ **Allow access to file URLs** را روشن کنید (یادداشت بالا را ببینید).

### از سورس

Node.js نسخهٔ ۲۲٫۲۲ یا بالاتر لازم است (CI از Node 24 استفاده می‌کند).

```bash
git clone https://github.com/mehrtat/markdown-viewer.git
cd markdown-viewer
npm ci
npm run build      # unpacked extension in dist/
npm run package    # also writes dist/markdown-viewer-<version>.zip
```

سپس پوشهٔ `dist/` را مثل بالا با **Load unpacked** بارگذاری کنید.

## استفاده

هر فایلی را که نامش به `.md`، `.markdown`، `.mdown` یا `.mkd` ختم می‌شود باز کنید، مثلاً با کشیدن آن به مرورگر یا باز کردن `file:///home/you/notes/todo.md`. یک نوار ابزار کوچک در گوشهٔ صفحه ظاهر می‌شود:

| کنترل | کارش |
| --- | --- |
| **متن خام / نمایش** | جابه‌جایی میان صفحهٔ رندرشده و متن اصلی فایل. |
| **فهرست** | باز کردن فهرست مطالب که از عنوان‌ها ساخته می‌شود (وقتی سند بیش از یک عنوان داشته باشد). |
| **تازه‌سازی خودکار** | به‌طور پیش‌فرض روشن است. تا وقتی زبانه دیده می‌شود، فایل هر ثانیه دوباره خوانده می‌شود و اگر متن عوض شده باشد صفحه دوباره رندر می‌شود. اگر تغییری نباشد هیچ چیز دست نمی‌خورد. وضعیت این سوییچ ذخیره می‌شود. |
| **پوسته** | `Auto`، `GitHub Light`، `GitHub Dark`، `One Dark Pro`، `Dracula`، `Monokai`، `Solarized Light`، `Solarized Dark`، `Nord` یا `Tokyo Night`. |
| **فونت** | فونت فارسی برای متن راست‌به‌چپ. |

پوسته و فونت در `chrome.storage.local` ذخیره می‌شوند، برای همهٔ زبانه‌ها اعمال می‌شوند، در زبانه‌های بازِ دیگر همان لحظه عوض می‌شوند و پیش از اولین نمایش صفحه اعمال می‌شوند تا چشمک نزند.

<a id="editor-page"></a>

### صفحهٔ ویرایشگر

روی نشان نمایشگر مارک‌داون در نوار ابزار مرورگر بزنید تا زبانهٔ تازه‌ای با دو بخش کنار هم باز شود:

- **سمت چپ:** یک کادر متن. مارک‌داون را بنویسید یا جای‌گذاری کنید. غلط‌یاب خاموش است و جهت هر خط از اولین حرف همان خط می‌آید، پس خط‌های فارسی و انگلیسی را می‌شود کنار هم داشت.
- **سمت راست:** پیش‌نمایش زنده. همزمان با نوشتن به‌روز می‌شود و همان مسیر نمایشگر را می‌رود: خروجی پاک‌سازی‌شده با ظاهر گیت‌هاب، کد رنگی، نمودار Mermaid و جهت هر بلوک. با اسکرول کادر متن هماهنگ حرکت می‌کند. جهت سند فقط برای پیش‌نمایش اعمال می‌شود، پس جای دو بخش هرگز عوض نمی‌شود.

نوار ابزار بالای دو بخش فهرست مطالب، انتخاب پوسته و انتخاب فونت را دارد و تنظیم‌های پوسته و فونت را با نمایشگر به‌اشتراک می‌گذارد. سوییچ متن خام و تازه‌سازی خودکار در این صفحه نیست. اگر زبان رابط مرورگر فارسی باشد برچسب‌ها فارسی است، وگرنه انگلیسی. پیوندهای پیش‌نمایش در زبانهٔ تازه باز می‌شوند و پیوندهای `#عنوان` پیش‌نمایش را اسکرول می‌کنند.

متن فقط در همان زبانه نگه داشته می‌شود (`sessionStorage`): با بارگذاری دوبارهٔ صفحه می‌ماند و با بستن زبانه از بین می‌رود. جایی فرستاده نمی‌شود و برای همیشه هم ذخیره نمی‌شود. این صفحه به گزینهٔ **Allow access to file URLs** نیاز ندارد.

<a id="how-it-works"></a>

## نحوهٔ کار

```mermaid
flowchart TD
    A["صفحه باز می‌شود"] --> B{"آدرس به md یا markdown<br/>(یا mdown و mkd) ختم می‌شود؟"}
    B -- "خیر" --> N["صفحه دست‌نخورده می‌ماند"]
    B -- "بله" --> C{"نوع محتوا متن ساده است؟"}
    C -- "خیر" --> N
    C -- "بله" --> D["رندر با marked<br/>و پاک‌سازی با DOMPurify"]
    D --> E["تعیین جهت هر بلوک<br/>کد چپ‌به‌راست می‌ماند"]
    E --> F{"سند بلوک mermaid دارد؟"}
    F -- "خیر" --> H["نمایش صفحه"]
    F -- "بله" --> G["سرویس‌ورکر فایل<br/>vendor/mermaid.min.js را تزریق می‌کند"]
    G --> I["نمودارها کشیده می‌شوند"]
    I --> H
    H --> R["هر ثانیه سرویس‌ورکر فایل را دوباره می‌خواند<br/>و با نسخهٔ فعلی مقایسه می‌کند"]
    R -- "متن تغییر کرده" --> D
```

یک اسکریپت محتوا روی هر صفحهٔ `file:` و `http(s)` اجرا می‌شود، اما اگر صفحه یک سند Markdown متن‌ساده نباشد (مسیری شبیه `.md` با نوع `text/plain`، `text/markdown` یا `text/x-markdown`) همان لحظه خارج می‌شود. Mermaid را سرویس‌ورکر فقط برای سندی که بلوک `mermaid` دارد تزریق می‌کند.

[صفحهٔ ویرایشگر](#editor-page) یک صفحهٔ جداگانهٔ خود افزونه (`editor.html`) است که سرویس‌ورکر با زدن روی نشان نوار ابزار باز می‌کند و اسکریپت محتوا در آن اجرا نمی‌شود. این صفحه هر تغییر را خودش بیرون از صفحه رندر می‌کند و بعد پیش‌نمایش را جایگزین می‌کند. سرویس‌ورکر نمی‌تواند در صفحهٔ افزونه اسکریپت تزریق کند، برای همین صفحه فایل `vendor/mermaid.min.js` را خودش با تگ script بارگذاری می‌کند، آن هم فقط وقتی متنش بلوک `mermaid` داشته باشد.

اسکریپت صفحه نمی‌تواند آدرس `file:///` خودش را بخواند، برای همین تازه‌سازی خودکار از مسیر سرویس‌ورکر می‌گذرد. سرویس‌ورکر، وقتی دسترسی به فایل‌ها داده شده باشد، این کار را می‌تواند:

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

### قاعدهٔ جهت

1. **کد همیشه چپ‌به‌راست است.** بلوک‌های کد `ltr` می‌شوند و کد درون‌خطی یک تکهٔ چپ‌به‌راستِ جداشده (isolate) است، پس جملهٔ فارسی که دستوری وسطش آمده به‌هم نمی‌ریزد.
2. **هر بلوک خودش تصمیم می‌گیرد.** برای پاراگراف، عنوان، آیتم لیست، نقل‌قول و سلول جدول، شمار حروف قوی راست‌به‌چپ (عربی، عبری، سریانی، تانا و …) با حروف چپ‌به‌راست مقایسه می‌شود. نشانی‌های اینترنتی، ایمیل، کد و نمودار شمرده نمی‌شوند. اگر دست‌کم ۶۰٪ حروف راست‌به‌چپ باشند جهت `rtl` است، اگر حداکثر ۴۰٪ باشند `ltr` است و در بازهٔ میان این دو، اولین حرف قوی تصمیم می‌گیرد. بلوکی که نتواند تصمیم بگیرد (بدون حرف یا دقیقاً مساوی) جهت را از نزدیک‌ترین والدِ تعیین‌شده می‌گیرد.
3. **لیست‌ها و جدول‌ها از اکثریت آیتم‌هایشان پیروی می‌کنند**، تا نقطهٔ لیست و ستون‌ها سمت درست قرار بگیرند.
4. **جهت سند از اکثریت بلوک‌های تعیین‌شده می‌آید، نه از شمار حروف.** سند فارسی راست‌چین می‌ماند، حتی اگر مسیر فایل‌ها، نام‌های لاتین یا یک بخش بلند انگلیسی شمار حروف لاتین را بالا ببرند. فقط اگر شمار بلوک‌ها دقیقاً برابر باشد، شمار حروف تصمیم می‌گیرد.

<a id="themes"></a>

## پوسته‌ها

هر پوسته رنگ صفحه (پس‌زمینه، متن، پیوند، حاشیه، کد، نقل‌قول، راه‌راه جدول، نوار ابزار، جعبهٔ خطا)، رنگ‌بندی کد highlight.js و رنگ نمودارهای Mermaid را تعیین می‌کند. با عوض‌شدن پوسته نمودارها دوباره کشیده می‌شوند.

| پوسته | نوع |
| --- | --- |
| Auto (پیش‌فرض) | GitHub Light یا GitHub Dark، پیرو تنظیم سیستم و زنده |
| GitHub Light | روشن |
| GitHub Dark | تیره |
| One Dark Pro | تیره |
| Dracula | تیره |
| Monokai | تیره |
| Solarized Light | روشن |
| Solarized Dark | تیره |
| Nord | تیره |
| Tokyo Night | تیره |

رنگ‌ها از پالت‌های منتشرشدهٔ پوسته‌های هم‌نام در VS Code (با مجوز MIT و فقط مقدار رنگ‌ها) گرفته شده‌اند. یک آزمون واحد همهٔ پوسته‌ها را بررسی می‌کند: متن اصلی دست‌کم ۴٫۵ به ۱ در برابر پس‌زمینه و کد و توضیحات (comment) دست‌کم ۳ به ۱ در برابر پس‌زمینهٔ کد کنتراست دارند. جایی که پالت اصلی به این حد نمی‌رسید، چند رنگ کمی جابه‌جا شده است.

<a id="fonts"></a>

## فونت‌ها

همهٔ فایل‌ها woff2 و همراه افزونه‌اند و هنگام ساخت، متن مجوزشان در `dist/licenses/` کپی می‌شود. هیچ فونت تجاری همراه نیست. فونت برای متن راست‌به‌چپ (بلوک‌های فارسی و نوار ابزار) و برای حروف فارسی داخل کد اعمال می‌شود؛ حروف لاتین در کد هم‌چنان تک‌فاصله (monospace) می‌مانند.

| فونت | مجوز |
| --- | --- |
| وزیرمتن (Vazirmatn، پیش‌فرض) | OFL-1.1 |
| ساحل (Sahel) | OFL-1.1 |
| صمیم (Samim) | OFL-1.1 (گلیف‌های Open Sans: Apache-2.0) |
| شبنم (Shabnam) | OFL-1.1 (گلیف‌های Roboto: Apache-2.0) |
| تنها (Tanha) | تغییرات در مالکیت عمومی؛ گلیف‌های Roboto: Apache-2.0؛ مجوز DejaVu و Bitstream Vera |
| استعداد (Estedad) | OFL-1.1 (فقط زیرمجموعهٔ عربی) |
| Noto Naskh Arabic | OFL-1.1 (فقط زیرمجموعهٔ عربی) |
| Noto Sans Arabic | OFL-1.1 (فقط زیرمجموعهٔ عربی) |
| سیستم | Tahoma و Segoe UI و فونت پیش‌فرض مرورگر؛ بدون فایل همراه |

<a id="privacy"></a>

## دسترسی‌ها و حریم خصوصی

افزونه هیچ داده‌ای جمع نمی‌کند و چیزی به جایی نمی‌فرستد. تحلیل رفتار (analytics)، حساب کاربری یا سروری از ما در کار نیست. هیچ کد از راه دور بارگذاری نمی‌شود: Mermaid، فونت‌ها و همهٔ کتابخانه‌ها داخل خود افزونه‌اند.

| دسترسی | دلیل |
| --- | --- |
| `scripting` | تزریق تنبل `vendor/mermaid.min.js`، فقط در زبانه‌هایی که سندشان نمودار Mermaid دارد. |
| `storage` | یادآوری انتخاب شما برای تازه‌سازی خودکار، پوسته و فونت در `chrome.storage.local`. |
| دسترسی به میزبان‌های `file:///*`، `http://*/*` و `https://*/*` | نمایش فایل‌های Markdown و خواندن دوبارهٔ همان صفحه برای تازه‌سازی خودکار. سرویس‌ورکر فقط آدرس همان زبانه‌ای را می‌خواند که پیام فرستاده، نه آدرسی که در پیام آمده باشد. |

متنی که در صفحهٔ ویرایشگر می‌نویسید به جایی فرستاده نمی‌شود و بیرون از همان زبانه ذخیره نمی‌شود: در `chrome.storage` نوشته نمی‌شود و فقط در `sessionStorage` همان زبانه می‌ماند. با این حال، تصویرهایی از راه دور که متن به آن‌ها پیوند دارد به‌محض دیده‌شدن در پیش‌نمایش از سوی مرورگر درخواست می‌شوند.

مثل هر صفحهٔ وب دیگر، اگر سند Markdown به تصویری از راه دور پیوند داشته باشد، مرورگر آن تصویر را درخواست می‌کند.

## توسعه

Node.js نسخهٔ ۲۲٫۲۲ یا بالاتر لازم است (CI از Node 24 استفاده می‌کند).

```bash
npm ci
npm run build         # dist/
npm run package       # dist/markdown-viewer-<version>.zip
npm run test:unit     # node:test + jsdom
npm test              # unit tests, then build and end-to-end tests
npm run screenshots   # regenerate docs/images/ from docs/demo/
```

آزمون سرتاسری افزونهٔ ساخته‌شده را با Playwright در Chromium بارگذاری می‌کند و فایل‌های نمونه را از یک سرور محلی با نوع `text/plain` می‌خواند. Chromium را در `/usr/bin/chromium` جست‌وجو می‌کند؛ برای مسیر دیگر متغیر `CHROMIUM` را بگذارید. Google Chrome نسخهٔ ۱۳۷ به بعد سوییچ `--load-extension` را نادیده می‌گیرد، پس از Chromium یا نسخهٔ Playwright استفاده کنید (CI همین را نصب می‌کند). این آزمون‌ها `README.md` و `README.fa.md` را هم رندر می‌کنند و از هر پوسته و هر فونت یک تصویر در `test/artifacts/` می‌گذارند.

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

## انتشار

انتشار با git flow انجام می‌شود و push کردن تگ نسخه، Action انتشار را راه می‌اندازد:

1. `git flow release start <x.y.z>`، افزایش `version` در `package.json` و سپس `git flow release finish <x.y.z>`.
2. شاخه‌های `main` و `develop` و تگ را push کنید. تگ‌ها به شکل `x.y.z` هستند، بدون پیشوند `v`.
3. Action با نام `Release` تگ را بیرون می‌کشد، برابر بودنش با `version` در `package.json` را بررسی می‌کند، همان مجموعه آزمون CI (واحد و سرتاسری) را اجرا می‌کند، با `npm run package` بسته می‌سازد و فایل `markdown-viewer-<version>.zip` را همراه با `.sha256` آن، با یادداشت‌های تولیدشدهٔ خودکار، در صفحهٔ Releases منتشر می‌کند.

برای ساخت دوبارهٔ یک نسخهٔ منتشرشده، workflow با نام `Release` را از تب Actions اجرا کنید و تگ را وارد کنید (یا `gh workflow run release.yml -f tag=1.3.1`). فایل‌های آن نسخه جایگزین می‌شوند.

خود CI (آزمون واحد، build و آزمون سرتاسری روی Chromium نصب‌شده با Playwright) با هر push به `main`، `develop` و `feature/**` و با هر pull request اجرا می‌شود.

## مشارکت

issue و pull request خوش‌آمد است. از `develop` شاخهٔ `feature/<name>` بسازید، از [Conventional Commits](https://www.conventionalcommits.org/) استفاده کنید (`feat:`، `fix:`، `docs:`، `test:`، `ci:`، `chore:`)، برای تغییرتان آزمون بنویسید و مطمئن شوید `npm test` سبز است. اگر README را عوض می‌کنید، `README.md` و `README.fa.md` را هم‌گام نگه دارید.

<a id="credits"></a>

## سپاس

کتابخانه‌هایی که داخل افزونه‌اند:

| کتابخانه | مجوز |
| --- | --- |
| [Mermaid](https://github.com/mermaid-js/mermaid) | MIT |
| [marked](https://github.com/markedjs/marked) و [marked-gfm-heading-id](https://github.com/markedjs/marked-gfm-heading-id) | MIT |
| [DOMPurify](https://github.com/cure53/DOMPurify) | MPL-2.0 یا Apache-2.0 |
| [highlight.js](https://github.com/highlightjs/highlight.js) | BSD-3-Clause |

متن مجوز این کتابخانه‌ها هنگام ساخت در `dist/licenses/` کپی می‌شود. فونت‌ها و مجوزشان در بخش [فونت‌ها](#fonts) آمده و رنگ پوسته‌ها از پوسته‌های MIT در VS Code گرفته شده که در بخش [پوسته‌ها](#themes) نام‌شان هست. ابزارهای ساخت و آزمون: esbuild، archiver، jsdom و Playwright.

## محدودیت‌ها

- فقط سندهایی رندر می‌شوند که مسیر آدرسشان به `.md`، `.markdown`، `.mdown` یا `.mkd` ختم شود و مرورگر آن‌ها را متن ساده (`text/plain`، `text/markdown`، `text/x-markdown`) نشان دهد. اگر سرور `application/octet-stream` بفرستد، مرورگر فایل را دانلود می‌کند و افزونه چیزی نمی‌بیند.
- فایل‌های محلی به گزینهٔ **Allow access to file URLs** نیاز دارند.
- رندر همان GFM ساده است. فرمول ریاضی، پانویس و کادرهای هشدار به سبک گیت‌هاب ویژه رندر نمی‌شوند.
- HTML داخل Markdown پاک‌سازی می‌شود: اسکریپت، `<style>`، `<form>` و ویژگی `style` درون‌خطی حذف می‌شوند.
- صفحهٔ ویرایشگر نمای متن خام و تازه‌سازی خودکار ندارد. پیوند و تصویر نسبی در آن حل نمی‌شود، چون متن آدرسی ندارد.
- highlight.js با بستهٔ زبان‌های رایج کار می‌کند؛ زبان‌های دیگر به‌صورت کد ساده نشان داده می‌شوند.

<a id="license"></a>

## مجوز

نمایشگر مارک‌داون با [مجوز MIT](LICENSE) منتشر می‌شود. کتابخانه‌ها و فونت‌های همراه افزونه مجوز خودشان را دارند؛ جزئیات در بخش [سپاس](#credits) آمده است.
