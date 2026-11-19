# SEO و GEO — املاک پالیز (AMLAK)

اسناد فازبندی‌شده برای رتبه و استناد برند **املاک پالیز / PALIZ** روی `https://amlakepaliz.ir` (نه CRM و نه API).

**منبع الزامات:** [`پرامپت سئو و GEO.md`](../../پرامپت%20سئو%20و%20GEO.md) در ریشهٔ ریپو.

---

## مرور ارشد (شروع از اینجا)

| سند | توضیح |
| --- | --- |
| **[SENIOR_REVIEW.md](./SENIOR_REVIEW.md)** | حکم بلوغ، سنتز بین‌فازی، تعارض‌ها، نمرهٔ S0–S9، بک‌لاگ P0/P1/P2، مرز Grounded/Aspirational، بلاکرهای کسب‌وکار، توالی اسپرینت |
| **[P0_SHIPPED.md](./P0_SHIPPED.md)** | وضعیت پیاده‌سازی اسپرینت P0 (Foundation) |
| **[GROUNDED_SHIPPED.md](./GROUNDED_SHIPPED.md)** | JSON-LD + home SSR H1 + contact + S7 hotfixes (پس از P0) |

### خارج از محدودهٔ محصول

**بلاگ (routes / Article schema / blog sitemap / CMS عمومی مقاله) به‌صورت دائمی خارج از scope است** — نسازید. صفحات محله، IndexNow، `/llms.txt` و SearchAction هم تا پیش‌شرط Grounded نسازید.

---

## گزارش فازها

| فاز | سند | برچسب | نقش |
| --- | --- | --- | --- |
| S0 | [phase-S0.md](./phase-S0.md) | Grounded | قوانین + SoT هویت برند |
| S1 | [phase-S1.md](./phase-S1.md) | Grounded | ممیزی وضعیت فعلی (قبل از تغییر) |
| S2 | [phase-S2.md](./phase-S2.md) | Grounded (+ Aspirational hreflang) | متادیتا، canonical، ایندکس‌پذیری |
| S3 | [phase-S3.md](./phase-S3.md) | Grounded (+ Aspirational Article/محله) | JSON-LD |
| S4 | [phase-S4.md](./phase-S4.md) | Grounded (+ Aspirational IndexNow/RSS) | robots / sitemap / خزش |
| S5 | [phase-S5.md](./phase-S5.md) | Grounded (+ Aspirational محله/بلاگ) | ساختار محتوا برای موتورهای پاسخ‌گو |
| S6 | [phase-S6.md](./phase-S6.md) | Grounded | تماس و نشانه‌های اعتماد |
| S7 | [phase-S7.md](./phase-S7.md) | Grounded | کیفیت فنی و عملکرد |
| S8 | [phase-S8.md](./phase-S8.md) | Grounded (+ Aspirational analytics/llms.txt) | اندازه‌گیری و دیده شدن در AI |
| S9 | [phase-S9.md](./phase-S9.md) | Grounded | رگرسیون CI و گزارش نهایی |

---

## اسناد وابسته

| سند | توضیح |
| --- | --- |
| [`docs/ai-visibility-check.md`](../ai-visibility-check.md) | چک‌لیست ~۲۰ پرامپت فارسی ماهانه برای دستیارهای AI (خروجی S8) |

---

## وضعیت یک‌خطی (۲۰۲۶-۱۱-۱۹)

P0 Foundation + Grounded follow-up در کد اعمال شده‌اند — جزئیات: [P0_SHIPPED.md](./P0_SHIPPED.md) و [GROUNDED_SHIPPED.md](./GROUNDED_SHIPPED.md). **بلاگ خارج از محصول است.** باقی‌ماندهٔ دستی: GSC/Bing verify، Lighthouse، تأیید کسب‌وکار برای Offer/definition.
