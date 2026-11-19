# فاز S9 — تست رگرسیون و گزارش نهایی

**برچسب:** `[Grounded]`  
**منبع:** `پرامپت سئو و GEO.md` → «فاز S9 — تست رگرسیون و گزارش نهایی»  
**دامنهٔ هدف:** `https://amlakepaliz.ir` (نه `crm.` / `api.`)  
**وضعیت پذیرش (Acceptance):** ❌ **رد — هنوز قابل سبز شدن نیست**  
**تاریخ ممیزی ریپو + probe زنده:** 2026-11-19

---

## خلاصهٔ اجرایی

فاز S9 می‌گوید پس از پیاده‌سازی S1–S8، باید **آزمون‌های رگرسیون CI** (Playwright و/یا Vitest/`node:test`) روی ادعاهای grounded سئو fail شوند، سپس ممیزی مجدد در `reports/seo-after.md` با چک‌لیست دستی بسته شود.

در وضعیت فعلی ریپو:

- **هیچ harness سئو در CI وجود ندارد** (نه Playwright، نه Vitest سئو، نه workflow GitHub Actions برای Frontend).
- زیرساخت فازهای قبلی (`app/robots.ts`، `app/sitemap.ts`، `lib/seo/*`، JSON-LD، `metadataBase`/canonical، `reports/seo-before.md`) **هنوز در درخت سورس دیده نمی‌شود**.
- probe زندهٔ apex نشان می‌دهد چند assertion همین امروز **قرمز** می‌شوند (از جمله `sitemap.xml` = 404، OG با host اشتباه `localhost:3000`، نبود H1 در HTML اولیهٔ `/listings` و `/listings/[id]`، نبود لینک `Sitemap:` در `robots.txt`).

**نتیجه:** S9 به‌عنوان دروازهٔ نهایی درست تعریف شده، اما **پیش‌نیازهای فنی و گزارش before هنوز کامل نیست**؛ تا قبل از S2–S4 (حداقل) و سیم‌کشی CI، Acceptance سبز نمی‌شود.

---

## دامنهٔ Assertionهای S9 (از پرامپت)

| # | Assertion (fail در CI) | وضعیت امروز |
| --- | --- | --- |
| A1 | title/description موجود و بدون duplicate روی مسیرهای عمومی | ⚠️ جزئی — `/` و `/about` و listing detail متای اختصاصی دارند؛ `/listings` متای ریشه را تکرار می‌کند (duplicate با `/`)؛ description خانه کوتاه‌تر از هدف ۱۴۰–۱۶۰ |
| A2 | دقیقاً یک H1 روی `/`، `/about`، listing detail | ⚠️ `/` و `/about` = 1؛ `/listings/[id]` در HTML اولیه **۰** (فقط skeleton کلاینت)؛ `/listings` هم در SSR **۰** |
| A3 | canonical مطلق و self برای صفحات عمومی | ❌ هیچ `rel=canonical` در HTML زنده دیده نشد؛ `metadataBase` در کد نیست |
| A4 | JSON-LD قابل parse؛ `Organization.name` = `agency.name`؛ تماس هم‌خوان | ❌ هیچ `application/ld+json` در سورس/زنده |
| A5 | sitemap شامل featured عمومی فعلی؛ بدون `/tv`، `/dashboard`، مسیرهای host CRM | ❌ `https://amlakepaliz.ir/sitemap.xml` → **404**؛ `Frontend/src/app/sitemap.ts` وجود ندارد |
| A6 | `robots.txt` سیاست عمومی درست؛ لینک Sitemap؛ بدون اجازهٔ پیشوندهای CRM روی policy عمومی | ❌ پاسخ ۲۰۰ ولی محتوای Cloudflare **content-signals**؛ بدون `Sitemap:`، بدون `Disallow` برای CRM |
| A7 | املای برند فقط از فهرست entity تأییدشده | ⚠️ برند «املاک پالیز» / `PALIZ` در UI و defaults هست؛ hub `Frontend/src/lib/seo/entity.ts` هنوز نیست → assertion برند قابل اتکا در CI تعریف نشده |
| A8 | bot UA روی `/` باعث collapse محتوا نشود (مثلاً shell خالی) | ✅ probe: Googlebot / bingbot / GPTBot / ClaudeBot / PerplexityBot همگی **200** و **size ≈ 339300** مثل مرورگر عادی |
| A9 | OG image خانه و listing → نه 404 | ❌ `og:image` به `http://localhost:3000/...` resolve می‌شود (بدون `metadataBase`) → عملاً برای خزنده/اشتراک‌گذاری مرده است؛ فایل استاتیک پیش‌فرض `/Images/939-1600x900.webp` در `Frontend/public` موجود است |

**خروجی گزارش نهایی پرامپت:** `reports/seo-after.md` (before/after + باقی‌مانده + چک‌لیست دستی) — **هنوز ساخته نشده**؛ `reports/seo-before.md` هم در ریپو نیست.

---

## یافته‌های ریپو (کد)

### تست و CI

| مورد | واقعیت |
| --- | --- |
| Playwright | وابستگی / `playwright.config.*` / اسکریپت `seo-audit` یافت نشد |
| Vitest | یافت نشد؛ واحدها با `node:test` در `Frontend/package.json` → `test:unit` فقط روی `src/modules/properties/*.test.ts` |
| تست‌های موجود | دامنهٔ CRM داخلی (completeness، publish، deals، …) — **هیچ assertion سئوی عمومی** |
| GitHub Actions / CI SEO | `.github/workflows` برای پروژه وجود ندارد |
| `Frontend/scripts/seo-audit.ts` | وجود ندارد (هدف S1) |

### متادیتا و مسیرهای عمومی

| مسیر | کد | مشاهدهٔ زنده |
| --- | --- | --- |
| `/` | `Frontend/src/app/page.tsx` → `generateMetadata` از `LandingSeo` | title/description/OG؛ یک `motion.h1` در `sections/hero.tsx` |
| `/about` | `Frontend/src/app/about/page.tsx` metadata ثابت + `DEFAULT_AGENCY` | یک H1 = `agency.name` |
| `/listings` | **`"use client"`** تمام‌صفحه؛ بدون `generateMetadata` اختصاصی | title/description = کپی ریشه؛ H1 در HTML اولیه نیست |
| `/listings/[id]` | `generateMetadata` از featured؛ UI در `property-detail-view.tsx` (**client**) | متا OK نسبی؛ بدنهٔ اولیه فقط skeleton → **بدون H1 برای رگرسیون HTML** |
| `/tv` | `robots: { index: false, follow: false }` | زنده: `noindex, nofollow` ✅ |
| `(dashboard)/*` | layout بدون `noindex` صریح | روی apex با Nginx به `crm.` ریدایرکت می‌شود (۳۰۱) — دفاع شبکه، نه assertion متای سئو در اپ |

### زیرساخت غایب (پیش‌نیاز assertهای S9)

- `Frontend/src/app/robots.ts` / `sitemap.ts`
- `Frontend/src/lib/seo/metadata.ts`، `jsonld.ts`، `entity.ts`
- کامپوننت سرور `<JsonLd>`
- `metadataBase = https://amlakepaliz.ir`
- `reports/seo-before.md`، `reports/seo-todo.md`، `reports/seo-after.md`
- `docs/ai-visibility-check.md` (S8؛ در چک‌لیست دستی S9 ارجاع می‌شود)

### نقاط مثبت usable برای S9

- `lang="fa"` / `dir="rtl"` در root layout
- `DEFAULT_AGENCY.name = "املاک پالیز"`، `englishName = "PALIZ"` — منبع برند/تماس seed
- `/tv` و `not-found` از قبل `noindex`
- Nginx: مسیرهای CRM روی apex → `crm.amlakepaliz.ir` (مستند در `docs/Nginx.md` / `docs/DEPLOYMENT.md`)
- Parity اندازهٔ HTML برای bot UAهای اصلی روی `/` (ضد shell خالی)

---

## یافته‌های زنده (نمونهٔ 2026-11-19)

> Probe از محیط عامل؛ reachability از VPS خارجی همچنان در چک‌لیست دستی می‌ماند.

| URL | HTTP | نکته |
| --- | --- | --- |
| `/` | 200 (~339KB) | title برند؛ بدون canonical/JSON-LD؛ OG → `localhost:3000` |
| `/about` | 200 | title یکتا؛ H1=1؛ description کوتاه (~۵۴ نویسه) |
| `/listings` | 200 | متای تکراری با خانه؛ بدون H1 در SSR |
| `/listings/lst_e773260af0b2` | 200 | متای فایل؛ بدنه skeleton؛ OG → `localhost:3000/uploads/...` |
| `/tv` | 200 | `noindex, nofollow` |
| `/robots.txt` | 200 | فقط content-signals؛ بدون Sitemap / Disallow CRM |
| `/sitemap.xml` | **404** | |
| `/dashboard` (apex) | 301 → `crm…/dashboard` | |
| `/login` (apex) | 301 → `crm…/login` | |

---

## آرتیفکت‌های مشخص S9 (باید ساخته شوند — هنوز نیستند)

این‌ها خروجی‌های concrete فاز هستند؛ مسیرها پیشنهادی و هم‌تراز با پرامپت + الگوی فعلی `node:test` ریپو.

### 1) سوئیت رگرسیون خودکار

| آرتیفکت | نقش |
| --- | --- |
| `Frontend/scripts/seo-regression.ts` (یا `e2e/seo/*.spec.ts` با Playwright وقتی اضافه شد) | fetch HTML مسیرهای عمومی + parse Cheerio/regex؛ fail روی A1–A9 |
| `Frontend/src/lib/seo/*.test.ts` (بعد از وجود hub) | واحد: طول title/description، canonical builder، brand allowlist، JSON-LD stringify/parse، فیلتر URLهای sitemap |
| اسکریپت npm مثلاً `test:seo` | ورود واحد به CI |
| Job CI (وقتی pipeline اضافه شد) | `test:seo` روی PR؛ اختیاری smoke علیه staging با `BASE_URL` |

**حداقل مسیرهای تحت آزمون:** `/`, `/about`, `/listings`, یک `/listings/{publicId}` از `GET /api/v1/landing` → `featured.items`, `/tv` (انتظار noindex), `/robots.txt`, `/sitemap.xml`.

**Negative paths (نباید در sitemap / نباید ایندکس بازاریابی):** `/tv`, پیشوندهای `(dashboard)`, hostهای `crm.` / `api.`.

### 2) گزارش نهایی

| آرتیفکت | نقش |
| --- | --- |
| `reports/seo-after.md` | قبل/بعد در برابر `seo-before`؛ باقی‌ماندهٔ critical/high؛ استثناهای مستند |
| بخش Manual checklist داخل همان فایل (یا لینک) | Search Console + Bing روی apex؛ Rich Results برای `/` و یک listing؛ reachability از شبکهٔ خارجی؛ اولین اجرای `docs/ai-visibility-check.md` |

### 3) قرارداد داده برای تست‌ها (بدون secret)

- `BASE_URL` پیش‌فرض تست: `https://amlakepaliz.ir` یا `http://localhost:3000` در dev
- برند مجاز: از `DEFAULT_AGENCY` / آیندهٔ `entity.ts` — نه hard-code پراکنده
- `publicId` فقط از landing featured — هرگز ObjectId داخلی CRM

---

## شکاف‌ها (Gaps) — اولویت‌بندی برای سبز شدن Acceptance

1. **پیش‌نیاز فازها:** بدون S2 (`metadataBase`, canonical, متای `/listings`) و S3 (JSON-LD) و S4 (`robots.ts`/`sitemap.ts`) بیشتر assertهای A3–A6 ذاتاً قرمزند.
2. **SSR نازک برای listing:** `PropertyDetailView` و صفحهٔ `/listings` کلاینت‌محورند → H1/محتوا در HTML اولیه غایب؛ رگرسیون «exactly one H1» روی listing detail امروز fail است مگر SSR/Server Component یا prerender محتوا.
3. **OG با host غلط:** نبود `metadataBase` → `og:image` به `http://localhost:3000/...`؛ A9 قرمز حتی اگر فایل روی دیسک موجود باشد.
4. **robots زنده ≠ policy اپ:** پاسخ فعلی content-signals است؛ لینک Sitemap و Disallow CRM در اپ تعریف نشده؛ باید روشن شود آیا Cloudflare لایه را می‌بلعد یا `app/robots.ts` هنوز deploy نشده.
5. **نبود harness تست سئو و CI.**
6. **نبود `reports/seo-before.md` / `seo-after.md`** → «بازاجرای ممیزی» قابل مقایسه نیست.
7. **`(dashboard)` بدون `robots: noindex` در metadata** — وابستگی صرف به Nginx؛ برای defense-in-depth و تست، بهتر است در layout CRM هم قفل شود (مرتبط با S2/S4، قابل assert در S9).
8. **Entity hub و brand allowlist** برای A7 هنوز قفل نشده.
9. **چک‌لیست دستی S8/S9** (Search Console، Rich Results، VPS خارجی، AI visibility) تخصیص‌نیافته.

---

## اقدامات بعدی (مرتب)

1. **بستن S1 گزارش‌محور:** تولید `reports/seo-before.md` + `reports/seo-todo.md` با همین یافته‌ها به‌عنوان baseline (بدون ادعای سبز بودن S9).
2. **S2:** `metadataBase=https://amlakepaliz.ir`، helper `lib/seo/metadata.ts`، canonical مطلق self، متای یکتای `/listings`، `noindex` صریح CRM layout؛ اصلاح OG تا دیگر به `localhost` اشاره نکند.
3. **SSR یا RSC برای H1 listing:** حداقل یک H1 معنادار در HTML اولیهٔ `/listings/[id]` (و ترجیحاً `/listings`) تا A2 قابل سبز شدن باشد.
4. **S3:** `jsonld.ts` + Organization هم‌تراز `agency.name`/تماس مرئی؛ FAQ/RealEstateListing فقط با فیلد موجود.
5. **S4:** `app/robots.ts` (Allow عمومی، Disallow پیشوندهای CRM، `Sitemap: https://amlakepaliz.ir/sitemap.xml`) و `app/sitemap.ts` فقط URLهای ایندکس‌پذیر؛ تأیید اینکه پاسخ apex دیگر فقط content-signals خالی نباشد (یا با CF هماهنگ شود).
6. **پیاده‌سازی آرتیفکت‌های S9:** `test:seo` + اسکریپت رگرسیون روی A1–A9؛ اتصال به CI وقتی pipeline موجود شد.
7. **بازاجرای ممیزی → `reports/seo-after.md`** با جدول before/after و استثناهای مستند.
8. **تخصیص چک‌لیست دستی:** مالک Search Console/Bing، Rich Results روی `/` + یک listing، reachability از خارج، اولین دور AI visibility — نام مسئول + تاریخ در `seo-after.md`.
9. **دروازهٔ Acceptance:** فقط وقتی CI سئو سبز است و هیچ critical عمومی باز نیست و لیست دستی assigned شده، S9 را Accepted علامت بزنید.

---

## خارج از دامنه / قفل‌ها (یادآوری)

- ایندکس کردن `crm.amlakepaliz.ir` یا مسیرهای `(dashboard)` به‌عنوان صفحهٔ بازاریابی
- نشت PII / ObjectId داخلی در HTML، OG، JSON-LD
- خواندن یا پابلیش اسرار `AI/.env`
- فرض کردن اعلان کارکنان / SMS / `security.Notifier` به‌عنوان کانال سئو
- ویرایش فایل‌های فازهای دیگر در این تحویل — فقط این سند

---

## Acceptance چک‌لیست (وضعیت فعلی)

| معیار پرامپت | وضعیت |
| --- | --- |
| CI green برای grounded assertions | ❌ harness وجود ندارد؛ ادعاها روی live قرمزند |
| بدون critical SEO عمومی | ❌ sitemap 404، OG localhost، نبود canonical/JSON-LD، H1 listing در SSR |
| manual list assigned | ❌ هنوز تخصیص داده نشده |

**حکم فاز S9:** گزارش‌شده و اندازه‌گیری‌شده؛ **پیاده‌سازی و پذیرش نهایی موکول به S2–S4 (+ بخشی از SSR listing) و سپس سبز کردن سوئیت رگرسیون.**
