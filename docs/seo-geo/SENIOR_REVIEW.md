# مرور ارشد SEO و GEO — املاک پالیز (AMLAK)

**نقش:** Senior SEO & GEO Engineer  
**تاریخ:** 2026-11-19  
**منابع:** `پرامپت سئو و GEO.md` + `docs/seo-geo/phase-S0.md` … `phase-S9.md` + `docs/ai-visibility-check.md`  
**محدوده:** فقط مرور و نقشهٔ راه — بدون پیاده‌سازی کد محصول در این پاس

---

## ۱. حکم کلی (Overall Verdict)

**بلوغ SEO/GEO عمومی امروز: Early / Pre-foundation (حدود ۲ از ۱۰).**

سایت عمومی `https://amlakepaliz.ir` یک ویترین واقعی دارد (`/`, `/about`, `/listings`, `/listings/[id]` با `publicId` از نوع `lst_…`)، جداسازی دامنهٔ CRM در Nginx تا حد زیادی کار می‌کند، و parity اندازهٔ HTML بین Googlebot و ربات‌های AI روی `/` خوب است. اما **پایهٔ ایندکس و استناد هنوز ساخته نشده**:

| لایه | وضعیت امروز |
| --- | --- |
| Metadata / canonical / `metadataBase` | غایب یا ناقص → `og:image` به `localhost:3000` |
| `robots.ts` / `sitemap.ts` | غایب → sitemap زنده ۴۰۴ |
| JSON-LD / entity hub | غایب |
| SSR محتوای لیست و جزئیات | نازک / اسکلتون برای ربات |
| کپی قابل‌استناد GEO | FAQ و آمار overclaim؛ جملهٔ تعریف تأییدنشده |
| اندازه‌گیری (GSC/Bing/Lighthouse CI) | باز؛ فقط چک‌لیست AI نوشته شده |
| رگرسیون CI سئو | غایب |

**جمع‌بندی یک‌خطی:** فازهای تخصصی عمدتاً **ممیزی و مشخصات قوی** تحویل داده‌اند، نه پیاده‌سازی. محصول از نظر SEO «قابل رتبه‌گیری جدی» نیست تا اسپرینت‌های P0 زیر بسته شوند. کیفیت گزارش‌ها بالاست؛ کیفیت سطح عمومی زنده پایین است.

---

## ۲. سنتز بین‌فازی (آنچه همهٔ متخصصان هم‌نظرند)

این موارد در S0–S9 (و چک‌لیست AI) **ثابت و قابل اتکا** هستند:

1. **دامنه‌ها:** فقط `amlakepaliz.ir` ایندکس بازاریابی؛ `crm.` و `api.` خارج از sitemap و GSC اصلی.
2. **سطوح Grounded امروز:** `/`, `/about`, `/listings`, `/listings/[id]`؛ `/tv` عمداً `noindex`.
3. **SoT برند/تماس:** `AgencyProfile` + `DEFAULT_AGENCY` ↔ `DefaultPaliz` هم‌تراز؛ socialها در seed خالی.
4. **شناسهٔ عمومی:** `lst_` — نه Mongo ObjectId.
5. **شکاف زیرساخت:** بدون `Frontend/src/lib/seo/*`، بدون `robots.ts`/`sitemap.ts`، بدون JSON-LD، بدون `metadataBase`.
6. **`/listings` کلاینت کامل** و جزئیات فایل عمدتاً client-hydrated → HTML نازک برای ربات.
7. **Soft-404:** `/listings/[unknown]` → HTTP ۲۰۰ + UI «در دسترس نیست»؛ `notFound()` صدا نمی‌شود.
8. **Overclaim:** FAQ/بخش mobile ادعا می‌کند اپ اندروید/iOS هست؛ آمار هیرو/analytics تأییدنشده — خطر GEO و FAQPage.
9. **Nginx regex ناقص** نسبت به مسیرهای CRM واقعی؛ `proxy.ts` هم `assistant|chat|marketing|live-location` را پوشش نمی‌دهد.
10. **Aspirational درست علامت خورده:** بلاگ واقعی، صفحات محله، IndexNow/RSS، `/llms.txt`، SearchAction، AggregateRating — الان نسازید.
11. **هیچ فاز پیاده‌سازی محصول نکرده** (عمداً docs-only) — Acceptance فنی پرامپت برای S2–S9 هنوز باز است.

---

## ۳. تعارض‌ها و رفع آن‌ها (Judgment)

| موضوع | گزارش‌ها | حکم ارشد |
| --- | --- | --- |
| مسیرهای CRM روی apex (`/assistant`, `/chat`, `/marketing`, `/live-location`) | S1: زنده ۲۰۰ + title CRM؛ S0/S4: شکاف Nginx؛ S2: noindex/redirect لازم | **تأیید S1.** Spot-check: `proxy.ts` این چهار مسیر را ندارد. **P0:** redirect در Nginx+proxy **و** `noindex` روی `(dashboard)`. |
| پاسخ زندهٔ `/robots.txt` | S1/S9: ۲۰۰ + preamble Cloudflare؛ S8: از IP عامل گاهی ۴۰۳ | **تعارض شبکه، نه کد.** در ریپو `robots.ts` نیست — قطعی است. ۴۰۳ احتمالاً WAF/geo است؛ سیاست واقعی را از ایران/GSC بعد از deploy `robots.ts` بسنجید. |
| محل `seo-before` / `seo-todo` | S1 داخل `phase-S1.md`؛ S9 می‌گوید `reports/seo-before.md` نیست | **هر دو درست.** محتوا در S1 هست؛ artifact مسیر پرامپت (`reports/`) ساخته نشده. در اسپرینت پیاده‌سازی، baseline را به `reports/seo-before.md` کپی/لینک کنید. |
| آیا `/listings` باید ایندکس شود؟ | S1 به‌عنوان تصمیم مالک؛ S2/S4 فرض می‌کنند index + SSR | **حکم:** بله، ایندکس کنید — ولی فقط بعد از server wrapper + metadata اختصاصی. تا آن زمان canonical/`noindex` موقت بهتر از thin index است. پیش‌فرض محصول: ایندکس پس از SSR. |
| Offer currency IRR vs تومان | S3 باز گذاشته | **حکم:** تا تأیید کسب‌وکار، **Offer نساز** اگر `priceValue` مبهم است یا UI فقط «تومان» رشته‌ای دارد. متن قیمت در `description` کافی است. بعد از تأیید: `priceCurrency: "IRR"` + مستند تبدیل (مثلاً تومان×۱۰ = ریال) یا فقط عدد نمایش‌داده‌شده با واحد توافق‌شده. |
| SearchAction روی WebSite | S3: تا SSR listings ممنوع | **تأیید.** بعد از SSR پایدار `/listings` دوباره ارزیابی شود. |
| BreadcrumbList با عنوان فایل vs `property.type` | S3 درست با UI هم‌خوان کرده | **با UI برو:** خانه → املاک ویژه → `type`. عنوان فایل فقط اگر در crumb مرئی شد. |
| S8 «Consoles verified» | باز / دستی | **قبول:** S8 فقط چک‌لیست و doc ساخته؛ verification انسانی است — Fail پذیرش پرامپت تا GSC/Bing واقعاً verify شوند. |
| کیفیت فازها | همه پر؛ هیچ فاز خالی نیست | S2–S6 مشخصات اجرایی قوی‌اند. ضعیف‌ترین از نظر «بستن acceptance»: S7 (بدون عدد Lighthouse)، S8 (بدون verify واقعی)، S9 (دروازه قرمز — درست گزارش شده). |

---

## ۴. نمرهٔ کیفیت هر فاز (S0–S9)

| فاز | نمره | دلیل یک‌خطی |
| --- | --- | --- |
| **S0** | **Pass** | SoT برند، قوانین قابل‌کپی، Grounded/Aspirational و ریسک overclaim واضح و هم‌تراز پرامپت. |
| **S1** | **Pass** | ممیزی زنده + کد قوی؛ P0/P1 درست؛ جایگزین Playwright مستند؛ artifact before/todo داخل گزارش. |
| **S2** | **Pass** (طراحی) / **Fail** (پذیرش محصول) | مشخصات metadata/canonical/noindex/soft-404 عالی؛ در ریپو پیاده نشده → Acceptance باز. |
| **S3** | **Pass** (طراحی) / **Fail** (پذیرش محصول) | قرارداد JSON-LD و گیت FAQ درست؛ صفر emit در کد. |
| **S4** | **Pass** (طراحی) / **Fail** (پذیرش محصول) | طرح robots/sitemap/host-branch/۵روزهٔ sold درست؛ فایل‌ها غایب. |
| **S5** | **Pass** | پیش‌نویس definition/AnswerBlock/FAQ با فلگ تأیید؛ overclaim seed شفاف؛ Aspirational جدا. |
| **S6** | **Pass** | SoT تماس تأیید؛ placeholder «به‌زودی» و duplicate footer/about درست تشخیص داده شد (spot-check تأیید). |
| **S7** | **Partial** | شکاف فونت/motion/TTFB/SSR خوب map شد؛ بدون `reports/seo-after.md` و عدد Lighthouse — پذیرش CWV باز. |
| **S8** | **Partial** | `docs/ai-visibility-check.md` usable و قفل CRM درست؛ GSC/Bing/sitemap submit هنوز باز. |
| **S9** | **Pass** (گزارش دروازه) / **Fail** (سبز شدن) | درست اعلام کرده harness نیست و A1–A9 قرمزند؛ نقش gatekeeper را درست ایفا کرده. |

**هیچ فاز خالی یا سطحی یافت نشد.** همهٔ گزارش‌ها مسیر/دامنهٔ واقعی AMLAK را نام می‌برند و عمدتاً docs-only بوده‌اند.

---

## ۵. بک‌لاگ یکپارچه P0 / P1 / P2

اولویت = **impact × effort** برای املاک پالیز (رتبه برند + فایل ویژه + استناد AI، بدون ساخت محله/بلاگ).

### P0 — این اسپرینت / بلاک‌کنندهٔ ایندکس سالم

| ID | آیتم | فاز مبدأ | تلاش تقریبی |
| --- | --- | --- | --- |
| P0-1 | `metadataBase = https://amlakepaliz.ir` + `Frontend/src/lib/seo/metadata.ts` + canonical مطلق self؛ رفع OG/`twitter:image` از `localhost` | S1, S2, S9 | S |
| P0-2 | بستن نشت CRM روی apex: redirect Nginx+`proxy.ts` برای `/assistant|/chat|/marketing|/live-location` (+ هم‌تراز کردن بقیهٔ prefixها) و `robots: noindex` روی `(dashboard)` و `(print)` و `/offline` | S0, S1, S2, S4 | S |
| P0-3 | Soft-404 → `notFound()` واقعی در `listings/[id]/page.tsx` پس از resolve سرور | S2, S3, S4, S7, S9 | S |
| P0-4 | Server wrapper برای `/listings` + `generateMetadata` اختصاصی؛ canonical بدون query | S1, S2, S4 | M |
| P0-5 | SSR محتوای معنادار برای `/` و `/listings/[id]` (حداقل H1 + مشخصات کلیدی در HTML اولیه؛ بدون اسکلتون‌تنها برای ربات) | S4, S5, S7, S9 | M |
| P0-6 | `app/robots.ts` (host-aware: CRM → `Disallow: /`) + `app/sitemap.ts` از `featured.items` فقط؛ Nginx `robots.txt` سخت روی `crm.`/`api.` | S4, S8, S9 | M |
| P0-7 | پاکسازی کپی قبل از هر FAQPage/Organization.description: خاموش `mobile` یا حذف FAQ اپ؛ حذف/صفر آمار جعلی؛ بازنویسی تضمین حقوقی مطلق | S0, S1, S3, S5, S8 | S |
| P0-8 | حذف placeholder «به‌زودی» در footer/about وقتی social/تماس خالی است | S6 | XS |

### P1 — اسپرینت بعدی (استناد + اعتماد)

| ID | آیتم | فاز مبدأ |
| --- | --- | --- |
| P1-1 | `entity.ts` + `jsonld.ts` + `<JsonLd>` سرور: RealEstateAgent/Organization، WebSite، WebPage، BreadcrumbList هم‌تراز UI، RealEstateListing (+ Offer فقط پس از تصمیم currency) | S3, S6 |
| P1-2 | FAQPage فقط از آیتم‌های تأییدشدهٔ مرئی؛ sync seed Frontend/Backend | S3, S5 |
| P1-3 | جملهٔ تعریف + AnswerBlock پس از تأیید مالک روی `/` و `/about` | S5 |
| P1-4 | کامپوننت تماس مشترک footer↔about با `tel:`/`mailto:`؛ `linkedin` در sameAs/UI؛ `contactPoint` فقط اگر phone/email پر | S6 |
| P1-5 | Verification env (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`) روی public layout؛ GSC+Bing verify؛ submit sitemap؛ URL Inspection | S2, S8 |
| P1-6 | Hotfix فونت: ≤۳ preload وزن؛ H1 با ۷۰۰ نه extrabold؛ کاهش opacity:0 روی متن حیاتی SSR | S7 |
| P1-7 | قرارداد تصویر: ابعاد/`next/image`؛ `fetchPriority` فقط LCP hero | S7 |
| P1-8 | الصاق قوانین S0 به `Frontend/AGENTS.md` یا `docs/seo-geo/RULES.md` | S0 |
| P1-9 | بازبینی کیفیت دادهٔ featured (قیمت پرت، مکان خارج از محدودهٔ اعلامی) قبل از sitemap گسترده | S1 |

### P2 — بعداً / Aspirational یا کم‌اولویت

| ID | آیتم | فاز مبدأ |
| --- | --- | --- |
| P2-1 | Playwright/`test:seo` + CI assertions S9 (A1–A9)؛ `reports/seo-after.md` | S7, S9 |
| P2-2 | Breadcrumb مرئی روی `/listings`؛ H2های معنایی جزئیات؛ alt thumbs فارسی | S5 |
| P2-3 | هشدار CMS برای عمومی‌شدن `User.Phone` در agents؛ اختیاری `publicPhone` | S6 |
| P2-4 | اسلات enamad فقط با کد واقعی | S6 |
| P2-5 | کانال analytics `ai-assistant` وقتی ترافیک عمومی اندازه‌گیری شد | S8 |
| P2-6 | `/llms.txt` بعد از `entity.ts` | S8 |
| P2-7 | صفحات محله / بلاگ SSR / IndexNow / RSS / SearchAction / AggregateRating | S3–S5, Aspirational |
| P2-8 | اجرای ماهانهٔ `docs/ai-visibility-check.md` (baseline می‌تواند زودتر باشد) | S8 |
| P2-9 | WOFF2 / subset فونت؛ tuning TTFB/CDN | S7 |
| P2-10 | جایگزینی footer `href="#"` یا مخفی‌کردن لینک‌های مرده | S1, S5 |

---

## ۶. مرز صریح Grounded vs Aspirational (برای پیاده‌سازی)

### الان پیاده‌سازی کنید — **[Grounded]**

- Metadata hub، canonical، verification env، noindex برای CRM/TV/offline/print/not-found  
- Redirect/noindex مسیرهای CRM روی apex  
- Soft-404 → HTTP 404  
- Server wrapper + SSR حداقلی home/listings/detail  
- `robots.ts` / `sitemap.ts` فقط URLهای عمومی curated  
- JSON-LD: Organization/RealEstateAgent، WebSite (بدون SearchAction)، WebPage، BreadcrumbList، RealEstateListing، FAQPage فیلترشده  
- پاکسازی overclaim؛ definition/AnswerBlock پس از تأیید کسب‌وکار  
- Contact UI واحد؛ بدون placeholder؛ sameAs فقط URL پر  
- اصلاح فونت preload و motion-hidden روی متن حیاتی  
- چک‌لیست AI ماهانه (doc موجود است)

### عمداً نسازید تا پیش‌شرط — **[Aspirational]**

| مورد | پیش‌شرط |
| --- | --- |
| hreflang / مسیر `/en` | سایت فقط fa است |
| صفحات محله / intent×محله | محتوای یکتا + موجودی مرتبط |
| Blog/Article/RSS/IndexNow | `sections.blog` + route SSR واقعی (نه `#blog`) |
| SearchAction | SSR پایدار نتایج `/listings?…` |
| AggregateRating / Review | ریویو first-party مرئی + سیاست |
| `/llms.txt` | `Frontend/src/lib/seo/entity.ts` |
| کانال analytics `ai-assistant` | محصول اندازه‌گیری ترافیک عمومی |
| کاتالوگ کامل CRM عمومی | خارج از مدل featured/publishToSite |

**قانون ارشد:** هر PR که Aspirational را بدون پیش‌شرط merge کند رد می‌شود؛ هر fact در JSON-LD باید روی صفحهٔ عمومی مرئی و تأییدشده باشد.

---

## ۷. بلاکرهای تأیید کسب‌وکار (قبل از پابلیش سخت schema/کپی)

بدون این‌ها، اسپرینت فنی P0 می‌تواند شروع شود، ولی **Organization.description، FAQPage، Offer، sameAs، و آمار** نباید به production بروند:

| # | موضوع | وضعیت seed | تصمیم لازم |
| --- | --- | --- | --- |
| B1 | **ادعای اپ موبایل** در FAQ + `visibility.mobile` | ادعا می‌کند اپ هست | حذف/بازنویسی یا لینک استور واقعی |
| B2 | **تلفن / ایمیل / آدرس** | `021-91002030`, `info@paliz.ir`, سعادت‌آباد | تأیید نهایی قبل از JSON-LD |
| B3 | **sameAs** | instagram/telegram/linkedin/website خالی | URL واقعی یا خالی بماند (نه فیلد خالی در schema) |
| B4 | **جملهٔ تعریف برند** + محدودهٔ `areaServed` | فقط draft در docs | تهران فقط؟ پیش‌فروش در سرویس؟ |
| B5 | **سیاست کارمزد / مشاوره رایگان** | FAQ مبهم | متن قابل‌نمایش عمومی |
| B6 | **Currency Offer** | UI تومان؛ schema IRR؟ | قانون تبدیل یا حذف Offer |
| B7 | **آمار هیرو/analytics** (۱۲۵۰۰ مشتری، هزاران ملک، …) | در seed روشن | عدد واقعی یا خاموش کردن سکشن |
| B8 | **توکن GSC/Bing** | env نیست | ارائه برای verification |
| B9 | **سیاست AI crawlers** | پیشنهاد پرامپت = allow | تأیید allow vs block انتخابی |
| B10 | **موبایل مشاوران در agents** | `User.Phone` پابلیش می‌شود | کاری عمومی است یا نیاز به `publicPhone`؟ |
| B11 | **آیا `/listings` ایندکس شود؟** | thin امروز | حکم ارشد: بله پس از SSR (بخش ۳) |

---

## ۸. توالی پیاده‌سازی پیشنهادی (Sprint-ready)

### Sprint 0 — تأیید کسب‌وکار (۳–۵ روز موازی با eng)

- بستن B1–B8 (حداقل B1, B2, B3, B7 برای شروع امن).  
- الصاق قوانین S0 به AGENTS یا `docs/seo-geo/RULES.md`.  
- کپی baseline از `phase-S1.md` → `reports/seo-before.md`.

### Sprint 1 — Foundation indexing (P0 فنی)

1. P0-1 metadataBase + metadata helper + canonical + OG درست  
2. P0-2 CRM leak + noindex layouts  
3. P0-3 soft-404 → 404  
4. P0-4 `/listings` server wrapper + meta  
5. P0-8 حذف «به‌زودی»  
6. P0-7 پاکسازی کپی overclaim (حتی بدون schema)

**خروجی:** اشتراک اجتماعی کار می‌کند؛ مسیر CRM ایندکس‌پذیر روی apex نیست؛ لیست متای یکتا دارد.

### Sprint 2 — Crawl + SSR body

1. P0-5 SSR H1/مشخصات home + listing detail  
2. P0-6 `robots.ts` + `sitemap.ts` + Nginx CRM/API robots  
3. P1-5 verification + submit GSC/Bing (اگر توکن آماده)  
4. P1-6 / P1-7 فونت و تصویر LCP (حداقل hotfix preload)

**خروجی:** sitemap کامل featured؛ ربات‌ها محتوای غیرخالی می‌بینند؛ کنسول آمادهٔ Inspection.

### Sprint 3 — Structured data + GEO copy

1. P1-1 / P1-2 JSON-LD Grounded (پس از B1–B6)  
2. P1-3 definition + AnswerBlock  
3. P1-4 contact component + sameAs هم‌تراز  
4. P1-9 sanity قیمت/مکان featured

**خروجی:** Rich Results تمیز روی `/`, `/about`, یک listing؛ استناد AI روی حقایق مرئی.

### Sprint 4 — Guardrails

1. P2-1 `test:seo` + assertions S9  
2. `reports/seo-after.md` + Lighthouse چهار URL  
3. اولین اجرای کامل `docs/ai-visibility-check.md`  
4. باقی P2 اختیاری (enamad، `/llms.txt`، محله، بلاگ) فقط با پیش‌شرط

**دروازهٔ Done:** CI سئو سبز؛ بدون critical زنده؛ لیست دستی GSC/Rich Results/AI assigned.

---

## ۹. ریسک‌های باز که گزارش‌ها کم‌رنگ کرده‌اند

1. **`manifest.start_url = /dashboard`** روی پکیج عمومی — سیگنال CRM روی میزبان بازاریابی (S1 P2؛ هنوز در backlog ارشد به‌عنوان P2 نگه دارید مگر PWA عمومی جدا شود).  
2. **فرم خبرنامهٔ footer با `preventDefault`** — اعتماد کاذب (S6)؛ در UI trust بگنجانید یا حذف کنید.  
3. **Cloudflare ممکن است `robots.txt` اپ را ببلعد** — بعد از deploy، پاسخ apex را با `curl` از ایران با پاسخ Next مقایسه کنید.  
4. **۱۳۷+ فایل ویژه** — امروز split لازم نیست؛ ولی کیفیت snippet قیمت مهم‌تر از تعداد URL است.

---

## ۱۰. محل اسناد

| سند | نقش |
| --- | --- |
| `docs/seo-geo/README.md` | فهرست فازها + این مرور |
| `docs/seo-geo/phase-S0.md` … `phase-S9.md` | گزارش‌های تخصصی |
| `docs/ai-visibility-check.md` | چک‌لیست ماهانه GEO |
| `پرامپت سئو و GEO.md` | پکیج کانونیکال الزامات |

---

**امضای حکم:** پیاده‌سازی را از Sprint 1 (P0-1…P0-8) شروع کنید؛ schema و FAQPage را پشت بلاکرهای B1–B7 نگه دارید؛ Aspirational را وارد اسپرینت فعلی نکنید.

---

## ۱۱. وضعیت پیاده‌سازی (به‌روز ۲۰۲۶-۱۱-۱۹)

اسپرینت Foundation (P0) + Grounded follow-up در کد اعمال شد — [`P0_SHIPPED.md`](./P0_SHIPPED.md)، [`GROUNDED_SHIPPED.md`](./GROUNDED_SHIPPED.md).

- **Landed:** P0-1…P0-8 (home H1 SSR fixed)؛ P1-1/P1-2 JSON-LD Grounded؛ P1-4 contact links؛ P1-6/P1-7 font+LCP hotfixes.
- **Blog:** **permanently out of product scope** — do not build blog routes, Article schema, blog sitemap, or public blog CMS.
- **Still deferred (non-blog):** Offer (B6), definition/AnswerBlock publish (B4/B5), GSC/Bing verify (B8), `/llms.txt`, neighborhoods, SearchAction, full Lighthouse/CI seo.
