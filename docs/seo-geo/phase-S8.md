# فاز S8 — اندازه‌گیری و دیده شدن در AI

**وضعیت برچسب:** **[Grounded]** برای Search Console / Bing checklist و چک‌لیست پرامپت‌های AI؛ **[Aspirational]** برای کانال analytics اختصاصی `ai-assistant` و `/llms.txt`.  
**تاریخ گزارش:** 2026-11-19  
**دامنهٔ کار:** اندازه‌گیری، تأیید کنسول‌ها، چک‌لیست GEO ماهانه؛ **بدون** پیاده‌سازی `/llms.txt` تا `entity` hub؛ **بدون** commit؛ **بدون** اسرار.

منبع فاز: `پرامپت سئو و GEO.md` → «فاز S8 — اندازه‌گیری و دیده شدن در AI».

---

## ۱. عنوان فاز و Grounded vs Aspirational

| بخش | برچسب | توضیح |
| --- | --- | --- |
| Verify Search Console + Bing روی `https://amlakepaliz.ir`؛ submit sitemap؛ URL Inspection | **[Grounded]** عملیاتی | نیاز به دسترسی انسانی به کنسول‌ها؛ پیش‌نیاز فنی: `sitemap.xml` (فاز S4) هنوز در ریپو نیست |
| Analytics حریم‌خصوصی‌محور + طبقهٔ `ai-assistant` برای referrerهای دستیارها | **[Aspirational]** | در محصول امروز گزارش referrer/ترافیک سایت عمومی وجود ندارد |
| `docs/ai-visibility-check.md` با ~۲۰ پرامپت فارسی ثابت | **[Grounded]** | artifact ساخته شد؛ اجرای ماهانه دستی |
| `/llms.txt` روی host عمومی | **[Aspirational]** | صریحاً: Skip until entity hub (`Frontend/src/lib/seo/entity.ts`) وجود دارد — هنوز نیست |

**ACCEPTANCE (از پرامپت):** Consoles verified؛ checklist doc usable؛ هیچ URL مربوط به CRM به‌عنوان صفحهٔ بازاریابی به crawlerهای AI تبلیغ نشود.

| معیار پذیرش | وضعیت این فاز |
| --- | --- |
| Consoles verified + sitemap submitted + URL Inspection | **باز** — دستی؛ وابسته به S4 و توکن‌های verification (S2) |
| Checklist doc usable | **انجام‌شده** → `docs/ai-visibility-check.md` |
| No CRM URLs as marketing to AI crawlers | **جزئی** — در چک‌لیست و این گزارش قفل شد؛ هنوز `robots.ts` / سیاست صریح AI crawler در کد نیست (S4) |

---

## ۲. یافته‌های ریپو (مرتبط با S8)

### ۲.۱ میزبان‌ها و جداسازی بازاریابی / CRM

| میزبان | نقش | قانون S8 |
| --- | --- | --- |
| `https://amlakepaliz.ir` | سایت عمومی | **تنها** property اولیه برای Search Console / Bing / sitemap marketing |
| `https://crm.amlakepaliz.ir` | CRM کارکنان | **هرگز** primary property سئوی بازاریابی نباشد؛ noindex / Disallow مورد انتظار (S4) |
| `https://api.amlakepaliz.ir` | API | خارج از اندازه‌گیری SEO عمومی |

مدرک Nginx: `deploy/nginx/conf.d/amlak.conf` — apex عمومی، `www`→apex `301`، مسیرهای CRM روی apex به `crm.amlakepaliz.ir`.

### ۲.۲ زیرساخت اندازه‌گیری در کد — وضعیت فعلی

| قابلیت S8 | انتظار پرامپت | یافته در ریپو |
| --- | --- | --- |
| `metadata.verification` (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`) | S2 روی public layout | **نیست** — `Frontend/src/app/layout.tsx` فقط title/description/icons/manifest؛ بدون `verification` و بدون `metadataBase` |
| env نمونه برای توکن کنسول | env غیرسری | **نیست** در `.env.production.example` (فقط API/CRM/CORS و …) |
| `app/robots.ts` / `app/sitemap.ts` | S4؛ پیش‌نیاز submit sitemap در S8 | **نیست** — تأیید `ls`: بدون این فایل‌ها |
| `Frontend/src/lib/seo/` (`entity.ts`, …) | پیش‌نیاز `/llms.txt` | **نیست** |
| JSON-LD / canonical | فازهای قبلی | **نیست** (هم‌خوان با ممیزی پرامپت) |
| Web analytics (Plausible/Umami/gtag/PostHog) روی سایت عمومی | privacy-friendly | **یافت نشد** در Frontend عمومی |
| گزارش referrer در admin برای ترافیک سایت | طبقهٔ `ai-assistant` | **نیست** — «analytics» در لندینگ = بخش CMS آمار/اعداد (`LandingAnalytics` / `sections.analytics`)، نه اندازه‌گیری ترافیک؛ `components/analytics` = نمودارهای CRM/Recharts |
| کانال‌بندی `chatgpt.com`, `perplexity.ai`, `gemini.google.com`, `copilot.microsoft.com`, `claude.ai` | S8.2 | فقط به‌عنوان **spec آینده** قابل ثبت است |

### ۲.۳ سطوح عمومی قابل Inspection (Grounded)

| URL | فایل | نکتهٔ اندازه‌گیری |
| --- | --- | --- |
| `/` | `Frontend/src/app/page.tsx` | `generateMetadata` از `LandingSeo` |
| `/about` | `Frontend/src/app/about/page.tsx` | metadata ثابت + `DEFAULT_AGENCY` |
| `/listings` | `Frontend/src/app/listings/page.tsx` | **کلاینت‌محور** — HTML نازک برای bot؛ Inspection ممکن است «خالی» ببیند تا S2 |
| `/listings/[id]` | `Frontend/src/app/listings/[id]/page.tsx` | فقط `publicId` (`lst_…`)؛ نه ObjectId CRM |
| `/tv` | `Frontend/src/app/tv/page.tsx` | `robots: noindex` — **در sitemap/Inspection بازاریابی نیاید** |

`DEFAULT_LANDING.featured.items` در seed خالی است (`[]`)؛ پنج URL فایل برای Inspection باید از **featured منتشرشدهٔ زنده** (`GET /api/v1/landing`) برداشته شوند.

### ۲.۴ برند و تماس برای ارزیابی accuracy دستیارها

منبع seed: `Frontend/src/lib/default-agency.ts`

- `name`: املاک پالیز  
- `englishName`: PALIZ  
- `phone`: `021-91002030`  
- `email` / `supportEmail`: `info@paliz.ir`  
- `address`: تهران، سعادت‌آباد، خیابان بیست‌ویک، پلاک ۱۲۰  
- `instagram` / `telegram` / `linkedin`: خالی در seed  

هشدار accuracy (برای GEO): FAQ پیش‌فرض در `DEFAULT_LANDING.faq` ادعای **اپلیکیشن موبایل** دارد؛ پرامپت S0 می‌گوید ادعای بدون محصول را در schema/نقل‌قول تقویت نکنید — در چک‌لیست AI به‌عنوان دامنهٔ hallucination ثبت شده است.

### ۲.۵ پروب زنده از محیط عامل (محدود)

از همین محیط به `https://amlakepaliz.ir/robots.txt`، `/sitemap.xml`، `/llms.txt` و `https://crm.amlakepaliz.ir/robots.txt` پاسخ **HTTP 403** با `text/plain` کوتاه برگشت (احتمال WAF/geo از IP عامل). این **اثبات نبود فایل در ریپو را عوض نمی‌کند**؛ وضعیت واقعی برای گوگل باید از کنسول و یک شبکهٔ مجاز ایران/پروداکشن دوباره چک شود.

### ۲.۶ آنچه «analytics» در این ریپو هست و نیست

- **هست:** داشبورد/گزارش CRM، `admin/ai-usage` (مصرف LLM داخلی کارکنان)، بخش اعداد لندینگ.  
- **نیست:** اندازه‌گیری بازدیدکنندهٔ سایت عمومی، channel grouping، یا ذخیرهٔ referrer دستیارهای AI.  
→ بند ۲ فاز S8 فقط به‌صورت **قرارداد آینده** مستند می‌شود، نه پیاده‌سازی.

---

## ۳. Artifactهای مشخص S8

| Artifact | مسیر | نقش |
| --- | --- | --- |
| گزارش فاز | `docs/seo-geo/phase-S8.md` (همین فایل) | یافته‌ها، شکاف‌ها، اقدامات مرتب |
| چک‌لیست GEO ماهانه | `docs/ai-visibility-check.md` | ~۲۰ پرامپت فارسی + ستون‌های `assistant, date, prompt, mentioned?, linked?, accuracy notes` |
| قرارداد کانال AI (spec، بدون کد) | بخش ۴ همین فایل | دامنه → `channel=ai-assistant`؛ فقط aggregate |
| `/llms.txt` | — | **عمداً ساخته نشد** تا `Frontend/src/lib/seo/entity.ts` |

### ۳.۱ چک‌لیست عملیاتی Search Console + Bing (دستی)

**Property اولیه:** فقط `https://amlakepaliz.ir` (Domain یا URL-prefix).  
**نکنید:** افزودن `crm.amlakepaliz.ir` یا `api.amlakepaliz.ir` به‌عنوان property اصلی بازاریابی.

| # | اقدام | پیش‌نیاز | وضعیت |
| --- | --- | --- | --- |
| 1 | مالکیت Google Search Console (DNS TXT یا `metadata.verification.google`) | توکن در env؛ ideally S2 | ☐ |
| 2 | مالکیت Bing Webmaster | `BING_SITE_VERIFICATION` یا Bing XML | ☐ |
| 3 | Submit `https://amlakepaliz.ir/sitemap.xml` | S4: `app/sitemap.ts` زنده و 200 | ☐ مسدود تا S4 |
| 4 | URL Inspection: `/` | — | ☐ |
| 5 | URL Inspection: `/about` | — | ☐ |
| 6 | URL Inspection: `/listings` | توجه به CSR | ☐ |
| 7 | URL Inspection: ۵× `/listings/{publicId}` از featured زنده | API لندینگ | ☐ |
| 8 | تأیید نبودن CRM host در sitemap و پوشش index | S4 + GSC Coverage | ☐ |

### ۳.۲ قرارداد کانال analytics — **[Aspirational]**

اگر/وقتی گزارش referrer برای ترافیک **سایت عمومی** به admin اضافه شد:

| Referrer host (مثال) | `channel` |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | `ai-assistant` |
| `perplexity.ai` | `ai-assistant` |
| `gemini.google.com`, `bard.google.com` | `ai-assistant` |
| `copilot.microsoft.com`, `bing.com` (فقط وقتی UI دستیار مشخص است) | `ai-assistant` (با احتیاط؛ Bing جستجو ≠ دستیار) |
| `claude.ai` | `ai-assistant` |

قواعد: فقط **aggregate** (بدون query کاربر، بدون PII)؛ بدون ذخیرهٔ متن پرامپت کاربر نهایی؛ CRM/staff AI usage (`admin/ai-usage`) را با این کانال قاطی نکنید.

### ۳.۳ `/llms.txt` — تعویق آگاهانه

پرامپت: agency definition، public URLs، contact، top featured links، FAQ summary؛ build-time؛ exclude unpublished و هر دادهٔ CRM؛ **Skip until entity hub exists.**

وضعیت: `Frontend/src/lib/seo/entity.ts` موجود نیست → **پیاده‌سازی `/llms.txt` خارج از محدودهٔ S8 این جلسه.** پس از S0/S3 hub، پیش‌نویس مجاز فقط با URLهای `amlakepaliz.ir`.

---

## ۴. شکاف‌ها (Gaps)

1. **S4 ناقص:** بدون `robots.ts` / `sitemap.ts` نمی‌توان sitemap را در کنسول submit کرد یا سیاست AI crawler را قفل کرد.  
2. **S2 ناقص:** بدون `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` در layout و env نمونه، تأیید HTML-tag در CI/ریپو ممکن نیست (DNS جداگانه ممکن است).  
3. **Entity hub نیست** → `/llms.txt` بلوکه.  
4. **بدون web analytics عمومی** → کانال `ai-assistant` فقط spec است.  
5. **`/listings` CSR** → URL Inspection و bot ممکن است محتوای ضعیف ببینند؛ اندازه‌گیری «ایندکس سالم» گمراه‌کننده است تا server wrapper.  
6. **Featured seed خالی** → پنج listing URL باید از پروداکشن انتخاب شوند؛ در ریپو seed نیستند.  
7. **ادعای اپ در FAQ seed** → ریسک accuracy منفی در دستیارها (پرامپت ۱۷ چک‌لیست).  
8. **پروب 403 از IP عامل** → صحت HTTP زنده برای robots از اینجا قطعی نیست؛ باید از محیط پروداکشن/ایران تکرار شود.  
9. **پذیرش «Consoles verified»** هنوز باز است — کار انسانی با دسترسی کنسول.

---

## ۵. اقدامات بعدی (مرتب‌شده)

1. **انسانی / ops:** ساخت property فقط برای `amlakepaliz.ir` در Google Search Console و Bing؛ تأیید مالکیت (ترجیحاً DNS؛ یا آماده‌سازی env برای S2).  
2. **فاز S4:** پیاده‌سازی `Frontend/src/app/robots.ts` + `sitemap.ts` (فقط URLهای عمومی؛ بدون CRM؛ لینک sitemap؛ سیاست AI crawler روی محتوای عمومی).  
3. **فاز S2:** `metadataBase`، canonical، `metadata.verification` از env روی public layout؛ رفع CSR `/listings` برای bot.  
4. **پس از S4 روی پروداکشن:** submit sitemap؛ URL Inspection برای `/`, `/about`, `/listings`, ۵× listing با `publicId` زنده.  
5. **اجرای اول چک‌لیست:** پر کردن `docs/ai-visibility-check.md` روی ۵ دستیار؛ ثبت baseline برند.  
6. **محتوا:** اصلاح/حذف ادعای اپ موبایل در FAQ لندینگ قبل از تقویت GEO (هم‌راستا با S0).  
7. **فاز S3 / entity hub:** سپس و فقط سپس `/llms.txt` build-time روی apex.  
8. **[Aspirational] محصول:** اگر ترافیک سایت عمومی اندازه‌گیری شد، پیاده‌سازی channel map بخش ۳.۲ بدون PII.  
9. **فاز S9:** گنجاندن «اولین اجرای AI visibility» و وضعیت کنسول در `reports/seo-after.md`.

---

## ۶. تأیید محدودهٔ این جلسه

- فقط artifactهای مستند S8؛ **بدون** تغییر کد Frontend/Backend.  
- **بدون** commit.  
- **بدون** خواندن/پابلیش اسرار `.env` یا `AI/.env`.  
- فایل‌های فاز دیگر (`phase-S0.md` و …) ویرایش نشدند.
