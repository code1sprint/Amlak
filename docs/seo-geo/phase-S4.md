# فاز S4 — خزش، ایندکس و sitemap

**برچسب:** [Grounded] (بند ۵ IndexNow/RSS → [Aspirational])  
**منبع حقیقت:** `پرامپت سئو و GEO.md` → «فاز S4 — خزش، ایندکس و sitemap»  
**دامنهٔ ایندکس:** `https://amlakepaliz.ir`  
**خارج از دامنهٔ ایندکس:** `https://crm.amlakepaliz.ir`، `https://api.amlakepaliz.ir`  
**وضعیت این سند:** گزارش ممیزی + طرح پیاده‌سازی؛ کد هنوز اعمال نشده. بدون commit / بدون اسرار.

---

## خلاصهٔ حکم

امروز **هیچ** `Frontend/src/app/robots.ts` و **هیچ** `Frontend/src/app/sitemap.ts` در ریپو نیست؛ در نتیجه `/robots.txt` و `/sitemap.xml` از App Router تولید نمی‌شوند. ریدایرکت‌های Nginx برای `www→apex` و بخشی از مسیرهای CRM روی apex موجودند، اما host مربوط به CRM فاقد `Disallow: /` است. جزئیات فایل عمومی برای شناسهٔ ناموجود **soft-404 با HTTP 200** می‌دهد. محتوای اصلی `/` و `/listings` و بدنهٔ `/listings/[id]` عملاً **client-hydrated** است و برای ربات‌ها HTML نازک/اسکلتون می‌ماند. پذیرش S4 تا زمان پیاده‌سازی artifacts زیر برآورده نمی‌شود.

---

## یافته‌های ریپو (Grounded)

### ۱) `robots.ts` / `robots.txt`

| بررسی | نتیجه |
| --- | --- |
| `Frontend/src/app/robots.ts` | **وجود ندارد** (جستجوی کل workspace صفر فایل) |
| `robots.txt` استاتیک | یافت نشد |
| ارجاعات `GPTBot` / `ClaudeBot` / `PerplexityBot` / `OAI-SearchBot` / `Google-Extended` / `CCBot` / `AI_CRAWLERS` در کد | فقط در پرامپت سئو؛ در Frontend/Backend/nginx **پیاده نشده** |
| `middleware.ts` برای host-awareness | **وجود ندارد** |

`robots: { index: false, follow: false }` فقط روی `/tv` (`Frontend/src/app/tv/page.tsx`) و `not-found.tsx` دیده می‌شود. `/offline` metadata/robots ندارد.

### ۲) `sitemap.ts` / `sitemap.xml`

| بررسی | نتیجه |
| --- | --- |
| `Frontend/src/app/sitemap.ts` | **وجود ندارد** |
| پوشش URLهای ایندکس‌شونده | غیرممکن — خروجی sitemap نیست |
| `lastModified` | `LandingContent.updatedAt` در `Backend/internal/landing/entity.go` هست؛ کارت عمومی `LandingFeaturedProperty` فیلد `updatedAt` جدا ندارد (فقط `soldAt` اختیاری) |
| split sitemap | موضوعی نیست تا وقتی featured بزرگ شود |

منبع URL جزئیات: `featured.items[].id` همان `publicId` پایدار با پیشوند `lst_` (`Backend/internal/landing/public_listing.go` → `publicListingID` / `publicListingIDPrefix`).

### ۳) پنجرهٔ فروش عمومی (باید در sitemap رعایت شود)

`isPubliclyListable` در `Backend/internal/landing/public_listing.go`:

- `PublishToSite == false` → خارج از ویترین
- `StatusArchived` / `StatusDraft` → خارج
- `StatusSold` / `StatusRented` → فقط اگر از `SoldAt` (یا fallback `UpdatedAt`) ≤ **۵ روز** گذشته باشد
- بقیهٔ وضعیت‌های قابل‌نمایش با `PublishToSite` → داخل

API لندینگ فقط آیتم‌های listable را در `featured.items` برمی‌گرداند؛ sitemap باید **همان مجموعه** را مصرف کند، نه کل CRM و نه `listings[].propertyId` خام.

### ۴) Soft-404 در جزئیات فایل

`Frontend/src/app/listings/[id]/page.tsx` هرگز `notFound()` صدا نمی‌زند؛ همیشه `<PropertyDetailView />` را رندر می‌کند.

`PropertyDetailView` (`property-detail-view.tsx`):

- داده از `useLandingContent()` (کلاینت)
- اگر `loading` → `ListingSkeleton`
- اگر بعد از لود پیدا نشد → UI فارسی «این ملک در دسترس نیست» (`ListingNotFound`) با **وضعیت HTTP 200**
- `generateMetadata` برای id ناموجود همچنان title/description عمومی برمی‌گرداند (`جزئیات ملک | …`) نه 404

این خلاف پذیرش S4 («Real 404/410 … no soft-404 HTML 200») است. **410** فعلاً در کد/nginx تعریف نشده؛ برای حذف قطعی می‌توان بعداً تصمیم گرفت؛ حداقل باید **404 واقعی** باشد.

### ۵) ریدایرکت‌ها (Nginx + Next)

`deploy/nginx/conf.d/amlak.conf` (عمومی):

- HTTP→HTTPS برای همهٔ hostها
- `www.amlakepaliz.ir` → `301 https://amlakepaliz.ir`
- `=/login` → `301 https://crm.amlakepaliz.ir/login`
- regex مسیرهای CRM روی apex → `301` به `crm.…`  
  پوشش فعلی:  
  `dashboard|properties|customers|deals|leads|users|settings|permissions|reports|follow-ups|archive|trash|support|map|search|admin`

**جاافتاده نسبت به لیست Disallow فاز S4 (و مسیرهای واقعی App Router):**  
`notifications`, `assistant`, `chat`, `marketing`, `live-location`, `activity-log` — این‌ها در `(dashboard)` هستند ولی در regex Nginx apex **نیستند**. مسیرهای print (`/properties/.../sheet`, `/properties/sheets`, `/reports/sheet`) هم روی apex به CRM هدایت نمی‌شوند و `robots` جدا ندارند.

CRM host (`crm.amlakepaliz.ir`):

- `/` → `302 /login`
- **هیچ** `location = /robots.txt` با `Disallow: /` ندارد
- همان اپ Next را پروکسی می‌کند → در صورت اضافه شدن `robots.ts` بدون host-branch، ممکن است Allow عمومی اشتباهاً روی CRM هم سرو شود

`Frontend/next.config.ts`: فقط `rewrites` برای `/api`، `/uploads`، `/health`؛ **بدون** `redirects` map برای تغییر `publicId`.

Slug redirect map در اپ: **نیاز فعلی نیست** (شناسه با hash پایدار `lst_…` است)؛ فقط اگر قرارداد `publicId` عوض شود اضافه شود.

### ۶) SSR / HTML اولیه برای ربات‌ها

| مسیر | وضعیت |
| --- | --- |
| `/` | `page.tsx` سرور است ولی `LandingPageView` = `"use client"`؛ محتوا از `LandingContentProvider` بعد از mount با `landingService.getLanding()` پر می‌شود (شروع با `DEFAULT_LANDING` + `loading: true`) |
| `/listings` | کل صفحه `"use client"` — بدون `generateMetadata` اختصاصی (شکاف S2 هم هست) |
| `/listings/[id]` | wrapper سرور + metadata؛ بدنه کلاینت؛ در SSR اولیه به‌خاطر `loading: true` عملاً **اسکلتون** |
| `/about` | صفحهٔ عمومی موجود (جزئیات metadata خارج از محدودهٔ صرف S4) |

بند ۶ فاز S4 («Ensure listing detail and home main content are in initial HTML») هنوز باز است؛ وابستگی مشترک با S2 برای `/listings`.

### ۷) [Aspirational] IndexNow + RSS

- `sections.blog` در پیش‌فرض‌ها `false` (`default-landing.ts`, form تنظیمات، `landing-service`)
- مسیر مقالهٔ عمومی / `/insights` / `rss.xml` **وجود ندارد**
- **اقدام الان:** نساز؛ فقط بعد از فعال‌شدن بلاگ واقعی و routeهای SSR

---

## Artifacts مشخص فاز S4 (باید ساخته شوند)

### A. `Frontend/src/app/robots.ts` [Grounded]

رفتار پیشنهادی:

```ts
// شبه-کد قراردادی — پیاده‌سازی واقعی در PR بعدی
import type { MetadataRoute } from "next";

const PUBLIC_HOST = "amlakepaliz.ir";
const SITEMAP = "https://amlakepaliz.ir/sitemap.xml";

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "CCBot",
] as const;

const DISALLOW_PUBLIC = [
  "/dashboard",
  "/properties",
  "/customers",
  "/deals",
  "/leads",
  "/users",
  "/settings",
  "/permissions",
  "/reports",
  "/follow-ups",
  "/archive",
  "/trash",
  "/support",
  "/map",
  "/search",
  "/admin",
  "/notifications",
  "/assistant",
  "/chat",
  "/marketing",
  "/live-location",
  "/activity-log",
  "/api",
  "/tv",
  "/offline",
  // print (مسیرهای واقعی App Router)
  "/properties/*/sheet",
  "/properties/sheets",
  "/reports/sheet",
  "/login",
] as const;
```

قواعد:

1. **Host awareness:** اگر `headers().get("host")` برابر `crm.amlakepaliz.ir` (یا env معادل) بود → فقط `{ userAgent: "*", disallow: "/" }` و **بدون** sitemap عمومی.
2. روی host عمومی: `Allow: /` به‌علاوهٔ Disallow لیست بالا؛ صریحاً مسیرهای بازاریابی (`/`, `/about`, `/listings`) مسدود نشوند.
3. `sitemap: SITEMAP` فقط روی پاسخ marketing.
4. `AI_CRAWLERS` (پیش‌فرض **allow** روی محتوای عمومی): برای هر UA یک rule با همان Allow/Disallow عمومی — نه بلاک سراسری. فلگ env اختیاری مثل `AI_CRAWLERS=allow|block` فقط اگر محصول بخواهد بعداً سفت کند؛ پیش‌فرض پرامپت = allow.
5. مستندسازی در همین فایل/کامنت: CRM باید `Disallow: /` بگیرد (شاخهٔ Next **یا** `location = /robots.txt` در nginx برای `crm.`).

**تکمیل دفاعی Nginx (توصیهٔ موازی، خارج از فایل Next ولی لازم برای پذیرش):**

- روی `server_name crm.amlakepaliz.ir`: `location = /robots.txt { return 200 "User-agent: *\nDisallow: /\n"; }` (یا `add_header` معادل)
- گسترش regex ریدایرکت apex برای مسیرهای جاافتادهٔ CRM
- روی `api.amlakepaliz.ir` هم ترجیحاً `Disallow: /` (API ایندکس نشود)

### B. `Frontend/src/app/sitemap.ts` [Grounded]

```ts
// قرارداد خروجی
// 1) https://amlakepaliz.ir/
// 2) https://amlakepaliz.ir/about
// 3) https://amlakepaliz.ir/listings
// 4) https://amlakepaliz.ir/listings/{publicId} برای هر featured item فعلی
```

جزئیات پیاده‌سازی:

- Fetch سرور به `GET /api/v1/landing` با `next: { revalidate: 60 }` (هم‌تراز home/listing)
- فقط `featured.items` (خروجی resolveشدهٔ backend که `isPubliclyListable` را رعایت کرده)
- `lastModified`: ترجیحاً `LandingContent.updatedAt`؛ در صورت نبود، بدون تاریخ جعلی
- **Exclude:** `/tv`, `/offline`, `/login`, تمام CRM، draft/unpublished، هر چیزی خارج از `items`
- Queryهای فیلتر `/listings?...` وارد sitemap نشوند (canonical UX در S2)
- اگر تعداد آیتم‌ها از آستانهٔ عملی (مثلاً > ۴۵k URL یا نیاز محصول) گذشت → `sitemap` چندتکه / `generateSitemaps`؛ امروز با curated featured بعید است لازم شود
- هرگز `propertyId` داخلی Mongo و هرگز host `crm.` / `api.`

### C. 404 واقعی برای فایل حذف‌شده [Grounded]

در `listings/[id]/page.tsx` (سرور):

1. همان `fetchLanding()` موجود را استفاده کن
2. اگر `items` شناسه را نداشت → `notFound()` از `next/navigation`
3. metadata برای حالت موجود بماند؛ برای ناموجود نیازی به title فیک نیست چون 404 می‌رود
4. `ListingNotFound` کلاینت می‌تواند به‌عنوان UX اضافی بماند ولی **نباید** جایگزین وضعیت HTTP شود
5. 410 اختیاری بعداً (مثلاً اگر API صریحاً «حذف دائمی» بدهد)؛ فعلاً 404 کافی است

### D. تثبیت HTML اولیه (هم‌پوشانی S2/S4) [Grounded]

حداقل برای پذیرش S4 بند ۶:

- Home: یا server-fetch لندینگ و پاس‌دادن به view، یا RSC shell که H1/بخش‌های کلیدی را بدون انتظار کلاینت در HTML بگذارد
- Listing detail: رندر سرور کارت از `fetchLanding()` (نه فقط اسکلتون)
- `/listings`: server wrapper + `generateMetadata` (الزام S2) تا ربات‌ها title/فهرست حداقلی ببینند

بدون این‌ها، حتی با sitemap درست، Googlebot ممکن است thin content ببیند.

### E. [Aspirational] — صریحاً خارج از اسپرینت فعلی

| مورد | شرط شروع |
| --- | --- |
| IndexNow | بعد از وجود سطح عمومی پایدار + فرآیند انتشار فایل/مقاله |
| `/insights/rss.xml` یا مشابه | فقط وقتی `sections.blog === true` **و** route مقالهٔ SSR واقعی وجود دارد |

---

## شکاف‌ها (اولویت‌دار)

1. **P0 — نبود `robots.ts` و `sitemap.ts`:** پذیرش S4 صفر است.
2. **P0 — soft-404 جزئیات فایل:** `/listings/[unknown]` → ۲۰۰ + UI «در دسترس نیست».
3. **P0 — HTML نازک برای ربات روی `/`, `/listings`, جزئیات:** provider کلاینت + loading skeleton.
4. **P1 — CRM host بدون `Disallow: /`:** خطر ایندکس شدن سطح ورود CRM اگر زمانی لینک خارجی بگیرد.
5. **P1 — regex Nginx apex ناقص:** `notifications|assistant|chat|marketing|live-location|activity-log` و مسیرهای print روی apex ریدایرکت/مسدود نیستند.
6. **P1 — `/offline` بدون `robots: noindex`:** فقط Disallow در robots کافی نیست؛ metadata هم باید هم‌راستا شود (هم‌پوشانی S2).
7. **P2 — print layouts بدون سیاست ایندکس صریح.**
8. **P2 — نبود تست رگرسیون** که sitemap شامل CRM نشود / همهٔ `featured.items` را پوشش دهد (مال S9، ولی باید از همین فاز دادهٔ پذیرش تعریف شود).
9. **Aspirational — IndexNow/RSS:** عمداً معوق.

---

## اقدامات بعدی (مرتب)

1. پیاده‌سازی `Frontend/src/app/robots.ts` با host-branch (apex vs `crm.`) + لیست Disallow کامل + `sitemap` URL + rules برای `AI_CRAWLERS` (allow پیش‌فرض).
2. پیاده‌سازی `Frontend/src/app/sitemap.ts` از `GET /api/v1/landing` → `/`, `/about`, `/listings`, هر `featured.items[].id`؛ احترام به پنجرهٔ ۵روزهٔ sold از طریق همان API.
3. در `listings/[id]/page.tsx` برای id ناموجود `notFound()`؛ حذف وابستگی به soft-404 کلاینت برای وضعیت HTTP.
4. گسترش `deploy/nginx/conf.d/amlak.conf`:  
   - ریدایرکت مسیرهای CRM جاافتاده روی apex  
   - `robots.txt` صریح `Disallow: /` روی `crm.` (و ترجیحاً `api.`)
5. حداقل SSR محتوا برای home و listing detail (و server wrapper برای `/listings`) تا body size کلاس Googlebot و AI bots یکسان و غیرخالی باشد.
6. بعد از دیپلوی: اعتبارسنجی دستی  
   - `https://amlakepaliz.ir/robots.txt`  
   - `https://amlakepaliz.ir/sitemap.xml`  
   - مقایسهٔ UA: Googlebot vs GPTBot/ClaudeBot/PerplexityBot روی `/` (طول پاسخ هم‌کلاس)  
   - URL Inspection فقط روی property سرچ کنسول apex (نه `crm.`)
7. IndexNow/RSS را تا فعال‌شدن بلاگ/insights واقعی باز نکن.

---

## معیار پذیرش (از پرامپت) — وضعیت کنونی

| معیار | وضعیت |
| --- | --- |
| `robots.txt` و `sitemap.xml` validate | ❌ هنوز تولید نمی‌شوند |
| پوشش ۱۰۰٪ URLهای عمومی ایندکس‌شونده | ❌ |
| هیچ URL مربوط به CRM در sitemap | ➖ N/A تا وقتی sitemap ساخته شود؛ باید در تست قفل شود |
| AI bots همان کلاس اندازهٔ body ۲۰۰ مثل Googlebot روی `/` | ❌ محتوی اصلی کلاینت‌محور است؛parity تضمین نشده |

---

## وابستگی به فازهای دیگر

- **S2:** metadata/canonical برای `/listings`؛ noindex برای `/offline` و print؛ soft-404 هم‌پوشان.
- **S3:** JSON-LD روی صفحاتی که واقعاً ۲۰۰ ایندکس‌پذیرند؛ بعد از 404 واقعی، اسکیما روی URL مرده emit نشود.
- **S9:** تست CI برای حضور همهٔ public featured ids در sitemap و ممنوعیت `/tv` و hostهای CRM.

---

## سوالات باز برای مالک محصول / DevOps

1. آیا برای فایل خارج‌شده از ویترین ترجیح **404** است یا **410**؟
2. تأیید نهایی: ربات‌های AI روی محتوای عمومی **allow** بمانند (پیشنهاد پرامپت) یا برای برخی UA بلاک؟
3. آیا `robots.txt` روی CRM حتماً از Nginx سرو شود یا فقط از شاخهٔ Next کافی است؟
4. آیا باید مسیرهای print روی apex هم مثل CRM به `crm.` ریدایرکت شوند؟

---

*پایان گزارش فاز S4 — فقط این فایل؛ فازهای دیگر دست نخورده.*
