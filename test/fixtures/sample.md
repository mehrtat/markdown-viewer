# نمایشگر مارک‌داون

این یک پاراگراف فارسی است که باید راست‌چین نمایش داده شود و جهت آن `rtl` باشد.

This is an English paragraph that must stay left-to-right.

## فهرست ویژگی‌ها

- نصب با دستور `npm install` انجام می‌شود
- اجرا با `npm run build` و سپس بارگذاری پوشه
- مورد سوم با یک بلوک کد:

  ```bash
  echo "inside a Persian list"
  ```

## نمونه کد

در ادامه یک بلوک کد جاوااسکریپت می‌بینید:

```js
function greet(name) {
  // این کد باید چپ‌چین بماند
  return `Hello, ${name}!`;
}
```

## جدول

| نام | سن | city |
|-----|----|------|
| علی | ۳۰ | تهران |
| مریم | ۲۵ | شیراز |

## کارها

- [x] نوشتن افزونه
- [ ] انتشار افزونه

## نمودار

```mermaid
flowchart LR
  A[Start] --> B{Is it working?}
  B -- Yes --> C[Great]
  B -- No --> D[Debug]
```

```mermaid
flowchart LR
  A --> -->
```

## پیوند و تصویر

برای ادامه [سند دیگر](other.md) را ببینید.

![تصویر نمونه](pixel.svg)

> نقل قولی به زبان فارسی که باید لبهٔ سمت راست داشته باشد.
