# فاز S0 — قوانین و منبع واحد هویت برند

**وضعیت برچسب:** **[Grounded]**  
**تاریخ گزارش:** 2026-11-19  
**دامنهٔ کار:** فقط تعریف قوانین SEO/GEO + ثبت منبع واحد هویت برند؛ بدون تغییر کد محصول، بدون `robots`/`sitemap`/`JSON-LD`، بدون commit.

---

## ۱. عنوان فاز و Grounded vs Aspirational

| بخش | برچسب | توضیح |
| --- | --- | --- |
| قوانین یک‌entity، سطوح عمومی فعلی، SoT برند/تماس، ممنوعیت نشت CRM | **[Grounded]** | روی کد و مسیرهای موجود قابل اعمال است |
| hub تایپ‌شدهٔ `Frontend/src/lib/seo/entity.ts` | **[Grounded] پیشنهاد پیاده‌سازی** — هنوز در ریپو نیست | S0 فقط پیشنهاد می‌کند؛ ساخت در فازهای بعدی (S2/S3/S6) |
| neighborhood hubs، کاتالوگ کامل عمومی، بلاگ/insights واقعی، صفحات حقوقی | **[Aspirational]** | `sections.blog = false`؛ مسیر مقالهٔ عمومی وجود ندارد |
| hreflang چندزبانه، IndexNow/RSS | **[Aspirational]** | سایت فقط `lang="fa"` است |

**خروجی این فاز:** منبع حقیقت قوانین + نقشهٔ SoT برند/تماس + متن پیشنهادی الصاق به `Frontend/AGENTS.md` (اینجا فقط به‌صورت artifact؛ روی ریپو اعمال نشده مگر داخل `docs/seo-geo/`).

---

## ۲. آنچه در ریپو تأیید شد (مسیرها و یافته‌ها)

### ۲.۱ میزبان‌ها و جداسازی CRM / عمومی

| مورد | مسیر / مدرک | یافته |
| --- | --- | --- |
| دامنهٔ عمومی | `deploy/nginx/conf.d/amlak.conf` | `amlakepaliz.ir` → frontend؛ `www` → `301` به apex |
| CRM | همان فایل | `crm.amlakepaliz.ir`؛ `/login` و prefixهای CRM روی apex به CRM ریدایرکت می‌شوند |
| API | همان فایل | `api.amlakepaliz.ir` → `:8080` |
| پوشش ریدایرکت CRM روی apex | `location ~ ^/(dashboard\|properties\|…\|admin)` | زیرمجموعه‌ای از مسیرهای `(dashboard)`؛ برخی مسیرها مثل `/notifications`، `/assistant`، `/chat`، `/marketing`، `/live-location`، `/activity-log` در این regex نیستند (ریسک ایندکس تصادفی اگر از apex reachable باشند — برای S1/S2) |

### ۲.۲ سطوح عمومی فعلی

| مسیر | فایل | SEO امروز |
| --- | --- | --- |
| `/` | `Frontend/src/app/page.tsx` | `generateMetadata` از `GET /api/v1/landing` → `LandingSeo`؛ fallback `DEFAULT_LANDING.seo` |
| `/about` | `Frontend/src/app/about/page.tsx` | `metadata` ثابت با `DEFAULT_AGENCY.name` + `tagline` |
| `/listings` | `Frontend/src/app/listings/page.tsx` | `"use client"` — بدون `generateMetadata` اختصاصی |
| `/listings/[id]` | `Frontend/src/app/listings/[id]/page.tsx` | title/description/OG از featured item؛ برند از `DEFAULT_AGENCY` |
| `/tv` | `Frontend/src/app/tv/page.tsx` | `robots: { index: false, follow: false }` |
| `/offline`، `/login` | `app/offline`، `app/login` | ورود روی apex توسط Nginx به CRM می‌رود |
| `(dashboard)/*`، `(print)/*` | زیر `Frontend/src/app/` | هدف سئو عمومی نیستند |

### ۲.۳ شکاف‌های فنی تأییدشده (هم‌خوان با پرامپت)

- **بدون** `Frontend/src/app/robots.ts`
- **بدون** `Frontend/src/app/sitemap.ts`
- **بدون** `Frontend/src/lib/seo/` (هیچ `entity.ts` / `metadata.ts` / `jsonld.ts`)
- **بدون** `metadataBase`، canonical، hreflang، JSON-LD (`application/ld+json`)
- Root layout (`Frontend/src/app/layout.tsx`): `lang="fa"`، `dir="rtl"`، فونت Vazirmatn؛ title/description ریشه هنوز **hard-coded** به متن پالیز (هم‌تراز seed لندینگ، نه خوانده‌شده از agency برای title)

### ۲.۴ منبع واحد هویت برند — هم‌ترازی Frontend / Backend

| فیلد seed | `Frontend/src/lib/default-agency.ts` (`DEFAULT_AGENCY`) | `Backend/internal/agency/entity.go` (`DefaultPaliz`) |
| --- | --- | --- |
| `name` | `املاک پالیز` | یکسان |
| `shortName` | `پالیز` | یکسان |
| `englishName` | `PALIZ` | یکسان |
| `suffix` | `REAL ESTATE` | یکسان |
| `tagline` | خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای | یکسان |
| `phone` | `021-91002030` | یکسان |
| `email` / `supportEmail` | `info@paliz.ir` | یکسان |
| `address` | تهران، سعادت‌آباد، خیابان بیست‌ویک، پلاک ۱۲۰ | یکسان |
| `website`, `instagram`, `telegram`, `linkedin`, `mobile`, `whatsapp` | رشتهٔ خالی | یکسان |
| API | `GET /api/v1/agency` (مصرف در `fetchAgencyForMetadata`، `AgencyProvider`) | singleton `EnsureDefault` / `DefaultPaliz` |

**نوع TypeScript:** `AgencyProfile` در `Frontend/src/types/index.ts` (حدود خطوط 1405–1432) — فیلدهای برند/تماس/لوگو/social با backend هم‌نام‌اند.

**Landing SEO (جدا از agency، اما وابسته به برند در copy):**

- `LandingSeo`: `title`, `description`, `keywords[]`, `ogImage`
- پیش‌فرض: `Frontend/src/lib/default-landing.ts` → `seo.title = "املاک پالیز | خرید، فروش و اجاره املاک"`
- Backend mirror: `Backend/internal/landing` (`DefaultPalizLanding`، `sections.blog: false` در defaults)

### ۲.۵ شناسهٔ عمومی فایل (نه ObjectId داخلی CRM)

- Prefix پایدار: `lst_` در `Backend/internal/landing/public_listing.go` (`publicListingIDPrefix`, `publicListingID` = `lst_` + ۱۲ کاراکتر hex از SHA-256)
- کارت عمومی `FeaturedPropertyItem.ID` از `PublicID` پر می‌شود (`resolve_featured.go`) — URL عمومی `/listings/{id}` باید همین `publicId` باشد، نه Mongo ObjectId
- کامنت نوع: `LandingFeaturedProperty.id` = «Stable public listing id — not the CRM property id»

### ۲.۶ Hard-code برند در UI (قبل از hub)

شمارش تقریبی رخدادهای `املاک پالیز` / `PALIZ` در Frontend (نمونه):

| ناحیه | نقش |
| --- | --- |
| `default-agency.ts` / `default-landing.ts` | SoT seed — مجاز |
| `app/layout.tsx` | title/description/appleWebApp hard-coded |
| `components/landing/data/content.ts` | copy لندینگ تکراری |
| `about/page.tsx` fallback description | یک رخداد |
| CRM/PWA (`dashboard/layout`, `manifest`, `offline`, …) | خارج از سئو عمومی؛ بعداً از hub بخوانند اگر مشترک شدند |

`/about` H1 از `agency.name` می‌آید (`about-page-view.tsx`) — الگوی درست برای entity واحد.

### ۲.۷ ادعاهای محتوایی پرریسک برای GEO/اسکیما (یادداشت برای فازهای بعد؛ خارج از scope پیاده‌سازی S0)

در `DEFAULT_LANDING` (و احتمالاً CMS زنده):

- بخش `mobile` پیش‌فرض **روشن** + FAQ «آیا اپلیکیشن موبایل … در دسترس است؟» → پاسخ مثبت؛ اگر اپ واقعی منتشر نشده، **نباید** وارد JSON-LD شود و copy باید اصلاح شود (اصل S0)
- آمار/عبارات «هزاران ملک / هزاران نفر»
- `sections.blog = false` ولی محتوای blog با تصاویر picsum در seed مانده

### ۲.۸ `Frontend/AGENTS.md`

فعلاً فقط بلوک قوانین Next.js agent است — **قوانین SEO/GEO الصاق نشده‌اند**. طبق دستور والد، متن پیشنهادی فقط در این گزارش آمده و روی `AGENTS.md` اعمال نشده است.

---

## ۳. خروجی‌های مشخص فاز S0

### ۳.۱ Brand entity — منبع واحد حقیقت (SoT)

```
BRAND ENTITY SOURCE OF TRUTH — املاک پالیز / PALIZ
=================================================

Canonical Persian name:  AgencyProfile.name          → «املاک پالیز»
Short / colloquial:      AgencyProfile.shortName     → «پالیز» (alternateName / keywords؛ نه H1 رقیب)
English lockup:          AgencyProfile.englishName   → «PALIZ»
Optional lockup suffix:  AgencyProfile.suffix        → «REAL ESTATE»
Tagline:                 AgencyProfile.tagline
Definition sentence:     [NOT IN SCHEMA YET] — draft in S5; must appear on / and /about before Organization.description

Contact (schema only if non-empty & visible on public pages):
  phone, mobile, whatsapp, email, supportEmail, address, website

sameAs (only filled URLs):
  instagram, telegram, linkedin  (+ website if distinct from canonical site URL)

Logos / icons:
  logoLightUrl, logoDarkUrl, faviconUrl, faviconAppleUrl

Runtime reads:
  1) Live: GET /api/v1/agency  (AgencyProvider, fetchAgencyForMetadata)
  2) Fallback seed (must stay in sync):
       Frontend/src/lib/default-agency.ts  → DEFAULT_AGENCY
       Backend/internal/agency/entity.go → DefaultPaliz()

Landing marketing SEO (NOT a second brand file — extend LandingSeo, sync copy with agency.name):
  Frontend/src/lib/default-landing.ts → DEFAULT_LANDING.seo
  Backend/internal/landing defaults
  CMS: GET/PUT /api/v1/landing → LandingSeo { title, description, keywords, ogImage }

Suggested typed hub (not built yet):
  Frontend/src/lib/seo/entity.ts
  - reads agency profile + confirmed public base URL https://amlakepaliz.ir
  - exports: canonicalName, alternateNames[], englishName, siteUrl, organizationId,
    contact (filtered empties), sameAs[], logos
  - UI/metadata/JSON-LD must consume this hub; stop hard-coding «املاک پالیز» outside seeds

Public URL id pattern for listings:
  lst_<12 hex>  — never CRM ObjectId in public HTML/OG/JSON-LD

Hosts:
  indexable:  https://amlakepaliz.ir
  noindex:    https://crm.amlakepaliz.ir , https://api.amlakepaliz.ir
```

**پیش‌نویس جملهٔ تعریف برند (برای تأیید مالک؛ پیاده‌سازی در S5):**  
> املاک پالیز یک آژانس املاک در تهران است که خرید، فروش، رهن و اجاره و پیش‌فروش را با فایل‌های بررسی‌شده و مشاوران متخصص همراهی می‌کند.

### ۳.۲ Artifact قابل کپی — قوانین برای الصاق به `Frontend/AGENTS.md` یا `docs/`

> **اعمال نشده روی ریپو.** مهندس ارشد می‌تواند عیناً به انتهای `Frontend/AGENTS.md` یا به `docs/seo-geo/RULES.md` الصاق کند.

```markdown
<!-- BEGIN:amlak-seo-geo-rules -->
# SEO AND GEO RULES FOR AMLAK / PALIZ

CONTEXT [Grounded]
Product: AMLAK — real-estate agency CRM + public marketing site for «املاک پالیز» (PALIZ).
Public host: https://amlakepaliz.ir (fa, RTL). Staff CRM: https://crm.amlakepaliz.ir (noindex).
API: https://api.amlakepaliz.ir (noindex).
Goals: (1) rank for brand queries املاک پالیز / PALIZ; (2) rank for local real-estate intents
(خرید آپارتمان، رهن اجاره، ویلا، دفتر، مغازه، زمین، پیش‌فروش، مشارکت — با محله وقتی صفحه وجود دارد);
(3) be cited accurately by AI assistants for agency facts that are visible on the public site.

PRINCIPLES
- One agency entity. Canonical Persian name from AgencyProfile.name; English from englishName (+ suffix if used in brand lockup). Variants only in alternateName / keywords, never as competing H1s.
- Every structured-data fact must be visible on a public page. Never invent inventory counts, commissions, ratings, awards, app-store presence, or legal claims. If Landing FAQ/copy overclaims (e.g. mobile app) and product is not shipped, fix copy or omit — do not put it in schema.
- Staff CRM routes, print sheets, TV room, offline shell, internal support articles, notifications, and API must never be marketing landing pages.
- Do not leak CRM property ObjectIds, customer PII, consultant private notes, or AI/.env secrets into public HTML, OG, or JSON-LD. Public listing ids use the landing publicId prefix pattern (`lst_…`).
- Single source of truth for brand/contact: agency profile API + defaults in Frontend/src/lib/default-agency.ts (and Backend/internal/agency DefaultPaliz). Landing SEO fields live in LandingSeo (title, description, keywords, ogImage) via CMS — extend, do not fork a second brand file without syncing.
- Suggested typed hub (new): Frontend/src/lib/seo/entity.ts reading agency + confirmed public URLs; components must not hard-code «املاک پالیز» once the hub exists.

PUBLIC SURFACES TODAY
/, /about, /listings, /listings/[id] (featured / publishToSite curated only), /tv (noindex).
Aspirational later: neighborhood hubs, full public catalog, blog/insight routes, legal pages.

HOSTS & INDEXING
- Index only https://amlakepaliz.ir public surfaces above.
- Never submit crm.amlakepaliz.ir or api.amlakepaliz.ir as the primary marketing Search Console property.
- www → apex is enforced in Nginx; keep canonicals on apex.

WORKFLOW
Phase by phase (S1→…): short plan → implement → lint/typecheck/build → report files, verify steps, acceptance, open questions.
Do not start the next phase until the previous is accepted.
Never commit secrets/.env into public content, schema, or docs.
<!-- END:amlak-seo-geo-rules -->
```

### ۳.۳ چک‌لیست تصمیم‌های کسب‌وکار (ورودی اجباری قبل از JSON-LD / انتشار سخت)

| مورد | وضعیت فعلی در کد | اقدام مالک / ارشد |
| --- | --- | --- |
| نام فارسی کانونیکال | `املاک پالیز` | تأیید |
| نام انگلیسی | `PALIZ` + `REAL ESTATE` | تأیید lockup نمایشی |
| `alternateName` | فقط `shortName=پالیز` در seed | تأیید غلط‌املاها / نام‌های رایج دیگر |
| تماس | seed: تلفن و ایمیل و آدرس سعادت‌آباد | **تأیید دادهٔ واقعی قبل از اسکیما** |
| sameAs | همه خالی | پر کردن اینستاگرام/تلگرام/لینکدین واقعی یا خالی گذاشتن |
| `website` agency | خالی | پیشنهاد: `https://amlakepaliz.ir` یا خالی بماند اگر با `url` سازمان یکی است |
| جملهٔ تعریف | فقط draft در پرامپت S5 | تأیید + قرارگیری در `/` و `/about` |
| اپ موبایل / آمار هزاران | در seed لندینگ ادعا شده | اصلاح copy یا تأیید محصول واقعی |
| محدودهٔ `areaServed` | ضمنی تهران / سعادت‌آباد | تأیید محله‌ها قبل از schema |

### ۳.۴ قرارداد نام‌گذاری برای فازهای بعدی (مرجع سریع)

| مفهوم | مقدار کانونیکال |
| --- | --- |
| Organization `@id` (پیشنهادی S3) | `https://amlakepaliz.ir/#organization` |
| WebSite `@id` | `https://amlakepaliz.ir/#website` |
| `metadataBase` | `https://amlakepaliz.ir` |
| locale OG | `fa_IR` (بدون ساخت `/en`) |
| H1 برند در about | فقط `AgencyProfile.name` |

---

## ۴. شکاف‌ها / ریسک‌ها / سؤالات باز برای مهندس ارشد سئو

1. **الصاق قوانین:** به `Frontend/AGENTS.md` اضافه شود یا فایل جدا `docs/seo-geo/RULES.md` + لینک از AGENTS؟ (پرامپت هر دو را مجاز دانسته.)
2. **تأیید دادهٔ تماس و آدرس seed** قبل از هر Organization JSON-LD — آیا `021-91002030` / `info@paliz.ir` / پلاک سعادت‌آباد نهایی‌اند؟
3. **Social URLs** خالی‌اند؛ تا پر نشوند `sameAs` نباید فیلد خالی منتشر کند.
4. **Overclaim لندینگ (اپ، هزاران ملک، FAQ اپ)** با اصل «هر fact اسکیما باید روی صفحه دیده شود و واقعی باشد» در تضاد است — اولویت اصلاح copy در S5 قبل یا هم‌زمان با S3.
5. **دو مسیر SoT ظاهری:** `DEFAULT_AGENCY` vs متن hard-coded در `layout.tsx` و بخش‌هایی از `default-landing` — بدون `entity.ts` خطر drift برند باقی است.
6. **`/listings` کلاینت‌محور:** برای ربات‌ها HTML نازک؛ S2 باید server wrapper + metadata بسازد (خارج از S0 ولی بلوکر رتبهٔ لیست).
7. **پوشش ناقص Nginx برای برخی مسیرهای CRM روی apex** — آیا باید regex گسترش یابد قبل از S4 robots؟
8. **Search Console / Bing verification tokens** — فقط از env روی public layout؛ هنوز در کد metadata.verification دیده نشد (S2).
9. **آیا `shortName` تنها `alternateName` است یا برندهای دیگر (مثلاً املاکی‌پالیز) باید اضافه شوند؟**
10. **سیاست ربات‌های AI:** پرامپت پیشنهاد می‌کند صفحات عمومی اجازه + CRM/API مسدود؛ تأیید نهایی مالک برای GPTBot و مشابه.

---

## ۵. اقدامات بعدی پیشنهادی (به‌ترتیب)

1. **تأیید مالک** روی جدول بخش ۳.۳ (نام، تماس، آدرس، social، جملهٔ تعریف، اپ/آمار).
2. **الصاق** بلوک قوانین بخش ۳.۲ به `Frontend/AGENTS.md` یا `docs/seo-geo/RULES.md` (یک بار؛ سپس فازها یکی‌یکی).
3. **شروع فاز S1** — ممیزی فقط‌خواندنی (`reports/seo-before.md` / `seo-todo.md`) روی URLهای واقعی `amlakepaliz.ir`؛ بدون تغییر محصول.
4. پس از پذیرش S1: **S2** (`metadataBase`, canonical, رفع `/listings` server metadata, verification env).
5. موازی برنامه‌ریزی: اسکچ `Frontend/src/lib/seo/entity.ts` به‌عنوان پیش‌نیاز S3/S6 — فقط بعد از تأیید SoT.
6. قبل از S3: پاکسازی یا تأیید copyهای overclaim در CMS لندینگ.
7. S4: `robots.ts` / `sitemap.ts` فقط پس از تثبیت مجموعهٔ URL ایندکس‌پذیر.

---

## Acceptance (S0)

- [x] قوانین SEO/GEO برای AMLAK/PALIZ به‌صورت artifact قابل کپی مستند شد  
- [x] SoT برند/تماس به مسیرهای واقعی ریپو map شد (`default-agency` ↔ `DefaultPaliz` ↔ `AgencyProfile` ↔ `LandingSeo`)  
- [x] سطوح عمومی Grounded و شکاف‌های فنی (robots/sitemap/JSON-LD/entity hub) تأیید شدند  
- [x] موارد Aspirational از Grounded جدا علامت خوردند  
- [x] هیچ تغییر خارج از `docs/seo-geo/`، هیچ commit، هیچ دست‌زدن به secrets/.env  

**فاز بعدی پس از پذیرش:** S1 — ممیزی وضعیت فعلی.
