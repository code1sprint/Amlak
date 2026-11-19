# فاز S1 — ممیزی وضعیت فعلی (قبل از هر تغییر)

**وضعیت برچسب:** **[Grounded]**  
**تاریخ گزارش:** 2026-11-19  
**دامنهٔ کار:** فقط ممیزی + گزارش؛ **بدون تغییر کد محصول**، بدون commit، بدون ساخت `robots`/`sitemap`/`JSON-LD`.  
**منبع حقیقت فاز:** `پرامپت سئو و GEO.md` → «فاز S1». هم‌ترازی با `docs/seo-geo/phase-S0.md`.

**میزبان‌های محدوده:**  
- اولیه / ایندکس‌شونده: `https://amlakepaliz.ir`  
- خارج از sitemap عمومی (باید بمانند): `https://crm.amlakepaliz.ir`، `https://api.amlakepaliz.ir`

**روش ممیزی:** `@playwright/test` در `Frontend/package.json` به‌عنوان dependency مستقیم/اسکریپت نیست → به‌جای `Frontend/scripts/seo-audit.ts`، چک‌لیست دستی مستند + نمونه‌گیری زنده با `curl`/`fetch` (۲۰۲۶-۱۱-۱۹) انجام شد. Artifactهای خواسته‌شدهٔ پرامپت (`reports/seo-before.md`، `reports/seo-todo.md`) داخل همین فایل به‌صورت بخش‌های **۶** و **۷** آمده‌اند تا فقط زیر `docs/seo-geo/` بمانند.

---

## ۱. عنوان فاز و Grounded vs Aspirational

| بخش | برچسب | توضیح |
| --- | --- | --- |
| ممیزی مسیرهای عمومی موجود (`/`, `/about`, `/listings`, `/listings/[id]`, `/tv`, `/offline`, `/login`) | **[Grounded]** | در ریپو و روی apex زنده قابل مشاهده |
| ثبت غیاب `app/robots.ts` / `app/sitemap.ts` / JSON-LD / `metadataBase` / canonical / hreflang | **[Grounded]** | تأیید کد + پاسخ زنده |
| ریدایرکت‌های Nginx/`proxy.ts` و شکاف مسیرهای CRM روی apex | **[Grounded]** | `deploy/nginx/conf.d/amlak.conf` + `Frontend/src/proxy.ts` + تست زنده |
| اسکن برند و ادعای کپی (اپ موبایل، آمار اعتماد، کارمزد) | **[Grounded]** | از `DEFAULT_LANDING` / پاسخ `GET /api/v1/landing` |
| صفحات محله، بلاگ عمومی، کاتالوگ کامل غیر از featured، hreflang چندزبانه | **[Aspirational]** | خارج از سطح عمومی امروز؛ فقط به‌عنوان شکاف آینده ثبت شد |
| اسکریپت Playwright اختصاصی `seo-audit.ts` | **[Grounded] پیشنهاد بعدی** | امروز Playwright در Frontend wired نیست |

---

## ۲. تأیید ریپو (مسیرها، metadata، robots، sitemap، schema)

### ۲.۱ سطوح عمومی و فایل‌ها

| URL عمومی | فایل | رندر | Metadata امروز |
| --- | --- | --- | --- |
| `/` | `Frontend/src/app/page.tsx` → `LandingPageView` (`"use client"`) | Server page + بدنهٔ client | `generateMetadata` از `LandingSeo` (+ fallback `DEFAULT_LANDING.seo`)؛ OG اگر `ogImage` باشد |
| `/about` | `Frontend/src/app/about/page.tsx` → `AboutPageView` | Server + client view | `metadata` ثابت: `درباره ما \| ${DEFAULT_AGENCY.name}` + `tagline` |
| `/listings` | `Frontend/src/app/listings/page.tsx` | **`"use client"` کامل** | **بدون** `generateMetadata` → ارث از root layout |
| `/listings/[id]` | `Frontend/src/app/listings/[id]/page.tsx` → `PropertyDetailView` (`"use client"`) | Server metadata + بدنهٔ client | title/desc/OG از `featured.items`؛ برند `DEFAULT_AGENCY` |
| `/tv` | `Frontend/src/app/tv/page.tsx` | Server | `robots: { index: false, follow: false }` |
| `/offline` | `Frontend/src/app/offline/page.tsx` | `"use client"` | بدون metadata اختصاصی / بدون `noindex` |
| `/login` | `Frontend/src/app/login/page.tsx` | `"use client"` | روی apex با Nginx/`proxy` به CRM می‌رود |
| `not-found` | `Frontend/src/app/not-found.tsx` | Server | `robots: { index: false, follow: false }` |
| Root | `Frontend/src/app/layout.tsx` | — | title/description hard-coded پالیز؛ `lang="fa"` `dir="rtl"`؛ **بدون** `metadataBase` |
| CRM shell | `Frontend/src/app/(dashboard)/layout.tsx` | AuthGuard | title CRM؛ **بدون** `robots: noindex` |
| Print | `Frontend/src/app/(print)/…` | — | title PDF؛ بدون `noindex` |
| PWA | `Frontend/src/app/manifest.ts` | — | `start_url: "/dashboard"` (سیگنال CRM روی پکیج عمومی) |

شناسهٔ عمومی آگهی: prefix `lst_` (`Backend/internal/landing/public_listing.go`) — URL نمونه زنده: `/listings/lst_e773260af0b2`.

### ۲.۲ زیرساخت SEO غایب در کد

| قابلیت | انتظار S1 | وضعیت ریپو |
| --- | --- | --- |
| `Frontend/src/app/robots.ts` | انتظار نبودن | **غایب** |
| `Frontend/src/app/sitemap.ts` | انتظار نبودن | **غایب** |
| `metadataBase` / `alternates.canonical` / hreflang | انتظار نبودن | **غایب** (هیچ match معناداری در `Frontend/src`) |
| JSON-LD / `application/ld+json` | انتظار نبودن | **غایب** |
| `Frontend/src/lib/seo/*` | پیشنهادی S0 | **غایب** |
| `Frontend/scripts/seo-audit.ts` | گزینهٔ پرامپت | **غایب**؛ Playwright در `package.json` اسکریپت/dep مستقیم ندارد |
| `X-Robots-Tag` در Nginx | — | در `deploy/nginx/snippets/security-headers.conf` **نیست** |

### ۲.۳ ریدایرکت و جداسازی میزبان

| لایه | مدرک | پوشش |
| --- | --- | --- |
| Nginx apex | `deploy/nginx/conf.d/amlak.conf` | `www`→apex؛ `/login`→CRM؛ regex: `dashboard\|properties\|customers\|deals\|leads\|users\|settings\|permissions\|reports\|follow-ups\|archive\|trash\|support\|map\|search\|admin` |
| Next `proxy.ts` | `Frontend/src/proxy.ts` (قرارداد Next 16 به‌جای `middleware`) | همان + `activity-log` + `notifications`؛ شرط: `NEXT_PUBLIC_CRM_URL` و host عمومی |
| CRM root | Nginx `crm.amlakepaliz.ir` `location = /` | `302` → `/login` |
| API | Nginx | `api.amlakepaliz.ir` → `:8080` |

**شکاف ریدایرکت روی apex (نه در Nginx و نه در `proxy` matcher):**  
`/assistant`, `/chat`, `/marketing`, `/live-location` (+ مسیرهای print مثل `/properties/[id]/sheet` که با prefix `properties` به CRM می‌روند — خود `/tv` عمداً عمومیِ noindex است).

### ۲.۴ برند / SoT

| منبع | نقش |
| --- | --- |
| `Frontend/src/lib/default-agency.ts` | نام فارسی/انگلیسی، تماس، آدرس؛ socialها خالی |
| `LandingSeo` در `DEFAULT_LANDING` + CMS | title/description/keywords/ogImage |
| Hard-code در `layout.tsx` / `manifest.ts` / `(dashboard)/layout.tsx` | تکرار «املاک پالیز» خارج از hub واحد |

**اسکن برند در `Frontend/src` (تعداد فایل‌های دارای رشته):**

| رشته | تعداد فایل |
| --- | --- |
| `املاک پالیز` | ۱۲ |
| `پالیز` | ۱۸ |
| `PALIZ` | ۱ |
| `Paliz` | ۳ |
| `amlakepaliz` | ۱ (`proxy.ts`) |

---

## ۳. جدول ممیزی URL (زنده — ۲۰۲۶-۱۱-۱۹)

نمونه‌گیری با `curl` روی production. طول‌ها بر حسب نویسهٔ Unicode رشتهٔ meta است.

| URL | HTTP (اولیه) | Redirect | title (طول) | description (طول) | canonical | robots meta | H1 در HTML اولیه | JSON-LD | OG/Twitter | SSR بدنه |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | ۲۰۰ | — | `املاک پالیز \| خرید، فروش و اجاره املاک` (۳۸) | ۱۰۷ | **ندارد** | ندارد | ۱: «خانهٔ رویایی‌تان، اینجا پیدا می‌شود» | ۰ | OG+Twitter هست؛ **تصویر → `http://localhost:3000/...`** | RSC غنی (~۳۳۹KB؛ ~۱۰k نویسهٔ قابل‌استخراج) |
| `/about` | ۲۰۰ | — | `درباره ما \| املاک پالیز` (۲۳) | ۵۴ (کوتاه) | **ندارد** | ندارد | ۱: `املاک پالیز` | ۰ | ندارد | متوسط (~۵۷KB) |
| `/listings` | ۲۰۰ | — | همان root (۳۸) — عنوان اختصاصی ندارد | همان root (۱۰۷) | **ندارد** | ندارد | **۰**؛ متن «در حال بارگذاری نتایج…» | ۰ | ندارد | **thin** (~۳۰KB، ~۶۰۹ نویسه) |
| `/listings/lst_e773260af0b2` | ۲۰۰ | — | `آپارتمان در عطایی \| املاک پالیز` (۳۱) | ۶۲ | **ندارد** | ندارد | **۰** در HTML اولیه | ۰ | OG image → **`http://localhost:3000/uploads/...`** | thin نسبی (~۳۱KB)؛ جزئیات در کلاینت |
| `/tv` | ۲۰۰ | — | `TV Room \| نمایش املاک ویژه` (۲۶) | ۶۶ | **ندارد** | `noindex, nofollow` | ۰ | ۰ | ندارد | نازک (عمدی) |
| `/offline` | ۲۰۰ | — | ارث root | ارث root | **ندارد** | **ندارد** (باید noindex) | ۱: آفلاین | ۰ | ندارد | صفحهٔ PWA |
| `/login` | **۳۰۱** | → `https://crm.amlakepaliz.ir/login` | — | — | — | — | — | — | — | Nginx |
| `/robots.txt` | ۲۰۰ | — | — | — | — | — | — | — | — | فقط preamble سیگنال‌های Cloudflare (~۱.۲KB)؛ **بدون** `User-agent` / `Sitemap` / `Disallow` |
| `/sitemap.xml` | **۴۰۴** | — | صفحهٔ 404 اپ | — | — | `noindex` | — | — | — | مطابق انتظار S1 |
| `https://www.amlakepaliz.ir/` | ۳۰۱ | → apex `/` | — | — | — | — | — | — | — | OK |
| `http://amlakepaliz.ir/` | ۳۰۱ | → `https://amlakepaliz.ir/` | — | — | — | — | — | — | — | OK |
| `https://crm.amlakepaliz.ir/` | ۳۰۲→۲۰۰ | → `/login` | CRM | — | — | — | — | — | — | خارج از sitemap |
| `https://api.amlakepaliz.ir/health` | ۲۰۰ | — | — | — | — | — | — | — | — | خارج از sitemap |

**featured زنده:** `GET https://api.amlakepaliz.ir/api/v1/landing` → **۱۳۷** آیتم؛ نمونهٔ ممیزی: `lst_e773260af0b2` («آپارتمان در عطایی»).  
**نکتهٔ کیفیت داده:** `price` نمونه `حدود ۳۵٬۰۰۰٬۰۰۰٬۰۰۰٬۰۰۰ تومان` (`priceValue: 35000000000000`) — ریسک اعتماد/سئو اگر در snippet ایندکس شود.

**دسترسی OG واقعی:** فایل استاتیک `/Images/939-1600x900.webp` روی apex **۲۰۰** است؛ اما URL مطلقِ تزریق‌شده در meta به‌خاطر نبود `metadataBase` به `localhost:3000` می‌رود → برای خزنده/شبکه‌های اجتماعی **غیرقابل‌دسترس**.

### ۳.۱ زنجیرهٔ ریدایرکت CRM روی apex (follow)

| مسیر | نتیجه زنده |
| --- | --- |
| `/dashboard` | ۳۰۱ → `crm…/dashboard` |
| `/notifications` | ۳۰۱ → `crm…/notifications` (`proxy.ts`؛ در regex Nginx نیست) |
| `/activity-log` | ۳۰۱ → CRM |
| `/assistant`, `/chat`, `/marketing`, `/live-location` | **۲۰۰ روی apex**؛ title `املاک پالیز CRM`؛ **بدون** meta robots |
| `/tv` | ۲۰۰ + noindex (عمومی دفتر) |
| `/properties/…/sheet` | با prefix `properties` → CRM |

### ۳.۲ برابری User-Agent ربات‌ها

روی `/` اندازهٔ بدنه برای `Googlebot`, `bingbot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, `OAI-SearchBot`, مرورگر عادی: **همه ۳۳۹۳۰۰ بایت**.  
روی نمونهٔ listing: Googlebot / GPTBot / Mozilla = **۳۰۹۰۲ بایت**.  
→ نشانه‌ای از cloaking دیده نشد (parity خوب).

### ۳.۳ لینک داخلی / یتیم / شکسته (عمومی)

| از → به | وضعیت |
| --- | --- |
| Nav CMS → `/about`, `#featured`, … | هست |
| Featured CTA → `/listings` | هست |
| `/listings` ↔ `/` و کارت‌ها → `/listings/[id]` | هست |
| About ↔ `/listings` | هست |
| Footer «راهنمای خرید» / «قوانین و مقررات» | `href: "#"` → **بن‌بست** |
| `/tv`, `/offline` | از nav/footer لینک بازاریابی ندارند (orphan برای کاربر؛ برای سئو `/tv` noindex است) |
| Social agency | `instagram`/`telegram`/`linkedin`/`website` در defaults **خالی** → بلوک «ما را دنبال کنید» اغلب خالی |

---

## ۴. NON-TARGETS (باید noindex یا redirect به CRM)

| مسیر / سطح | وضعیت امروز | اقدام لازم (پیشنهاد — خارج از scope پیاده‌سازی S1) |
| --- | --- | --- |
| `/dashboard`, `/properties`, `/customers`, `/deals`, `/leads`, `/users`, `/settings`, `/permissions`, `/reports`, `/follow-ups`, `/archive`, `/trash`, `/support`, `/map`, `/search`, `/admin` | روی apex → CRM (Nginx) | حفظ؛ روی خود CRM هنوز layout بدون `noindex` |
| `/notifications`, `/activity-log` | روی apex → CRM (`proxy.ts`) | هم‌تراز کردن Nginx با proxy |
| `/assistant`, `/chat`, `/marketing`, `/live-location` | **روی apex ۲۰۰ و ایندکس‌پذیر بالقوه** | redirect یا `noindex` فوری در S2 |
| Print routes | وابسته به prefix؛ metadata بدون noindex | `noindex` در `(print)/layout` |
| `/tv` | noindex ✓ | حفظ؛ در sitemap نیاید |
| `/offline` | ایندکس‌پذیر بالقوه | `noindex` |
| `crm.*` / `api.*` | خارج از برندینگ عمومی | از sitemap عمومی حذف؛ robots CRM سخت‌گیرانه |

---

## ۵. چک‌لیست دستی ممیزی (جایگزین Playwright)

استفاده وقتی `Frontend/scripts/seo-audit.ts` هنوز ساخته نشده. برای هر URL عمومی:

1. **HTTP و زنجیره:** وضعیت اولیه، `Location`، تعداد hop؛ www→apex، http→https، `/login`→CRM.
2. **`<title>` / meta description:** مقدار، طول، تکراری بودن با صفحات دیگر.
3. **canonical / hreflang / robots meta / `X-Robots-Tag`.**
4. **H1:** تعداد، متن، outline؛ ۱۶۰ نویسهٔ اول متن قابل‌مشاهده در HTML بدون JS.
5. **JSON-LD:** وجود `application/ld+json`.
6. **OG / Twitter:** وجود؛ مطلق بودن URL تصویر؛ `HEAD/GET` تصویر (۲۰۰ + `image/*`).
7. **SSR vs client:** آیا محتوا/H1 قبل از JS هست؟ آیا «بارگذاری…» برای ربات می‌ماند؟
8. **لینک داخلی:** از nav/footer/CTA؛ یتیم‌ها؛ `href="#"` مرده.
9. **`/robots.txt` و `/sitemap.xml`:** وجود، `Sitemap:`، عدم وجود URLهای CRM.
10. **اسکن برند** در HTML: `املاک پالیز`، `پالیز`، `PALIZ`، `Paliz`، `amlakepaliz`.
11. **Bot UA parity** روی `/` و یک listing با UAهای فهرست پرامپت.
12. **شبکهٔ خارجی:** این مورد دستی است (از محیط CI/agent ممکن است فیلتر شود) — در این فاز از ماشین محلی تأیید شد.

**دستور نمونه‌گیری سریع (غیر مخرب):**

```bash
curl -sSIL https://amlakepaliz.ir/
curl -sSIL https://www.amlakepaliz.ir/
curl -sSIL https://amlakepaliz.ir/login
curl -sS https://amlakepaliz.ir/robots.txt
curl -sS -o /dev/null -w '%{http_code}\n' https://amlakepaliz.ir/sitemap.xml
curl -sS -A 'Googlebot' -o /dev/null -w '%{size_download}\n' https://amlakepaliz.ir/
```

---

## ۶. Artifact — `seo-before` (اولویت‌بندی یافته‌ها)

> معادل محتوایی `reports/seo-before.md` که پرامپت خواسته؛ اینجا نگه‌داری می‌شود.

### P0 — قبل از هر فاز ایندکس‌سازی جدی

1. **`metadataBase` غایب** → تمام `og:image` / `twitter:image` مطلق به `http://localhost:3000/...` resolve می‌شوند (تأیید روی `/` و listing). اشتراک/پیش‌نمایش اجتماعی شکسته است.
2. **مسیرهای CRM روی apex بدون redirect:** `/assistant`, `/chat`, `/marketing`, `/live-location` با title CRM و بدون `noindex`.
3. **`(dashboard)/layout` و CRM host بدون `robots: noindex`** + `robots.txt` فعلی فقط preamble Cloudflare است (هیچ سیاست خزشی معناداری ندارد).
4. **`/sitemap.xml` = ۴۰۴** و هیچ `app/sitemap.ts` نیست — کشف URLهای `lst_*` فقط از لینک داخلی/شانس.

### P1 — کیفیت ایندکس صفحات هدف

5. **`/listings` تمام‌کلاینت:** HTML اولیه بدون H1 و با «در حال بارگذاری…»؛ title تکراری با خانه.
6. **`/listings/[id]`:** metadata سرور خوب است ولی بدنه/H1 در HTML اولیه نیست؛ soft-404 برای id نامعتبر محتمل (HTTP ۲۰۰ — جزئیات در S2).
7. **Description خانه ~۱۰۷** و about ~۵۴ — زیر بازهٔ توصیه‌شدهٔ ۱۴۰–۱۶۰.
8. **بدون JSON-LD** برای Organization / RealEstateListing / FAQ / WebSite.
9. **ناهماهنگی Nginx vs `proxy.ts`** در فهرست prefixها (نگهداری دشوار؛ ریسک برگشت شکاف).

### P2 — اعتماد، GEO، محتوا

10. **ادعای اپ موبایل** در `visibility.mobile` + FAQ («بله… اندروید و iOS») در حالی که محصول عمومی shipped به‌عنوان اپ استور در SoT تأیید نشده — برای schema/GEO خطرناک (اصل S0).
11. **آمار اعتماد Hero** («بیش از ۱۲٬۵۰۰ مشتری») بدون منبع قابل‌مشاهدهٔ جدا.
12. **Social URLها خالی**؛ لینک‌های footer `#` برای راهنما/قوانین.
13. **قیمت‌های پرت** در featured (نمونهٔ ۳۵ هزار میلیارد) — ریسک snippet نادرست در AI/SERP.
14. **`manifest.start_url = /dashboard`** روی میزبان عمومی.
15. **۱۳۷ آگهی ویژه** بدون sitemap چندبخشی — بعداً در S4 باید split شود.

---

## ۷. Artifact — `seo-todo` (واقعیت‌های کسب‌وکار مفقود)

> معادل محتوایی `reports/seo-todo.md`.

| موضوع | وضعیت فعلی | تصمیم لازم از مالک آژانس |
| --- | --- | --- |
| URLهای اجتماعی | `instagram` / `telegram` / `linkedin` / `website` خالی در `DEFAULT_AGENCY` و معمولاً در API | مقادیر نهایی قابل‌نمایش عمومی |
| سال تأسیس / تاریخچه | در about/defaults به‌صورت فیلد ساخت‌یافته نیست | آیا سال تأسیس برای About + schema مجاز است؟ |
| متن دقیق سیاست کارمزد/کمیسیون | FAQ: ارجاع به «تعرفه رسمی سازمان نظام املاک» بدون رقم | آیا همین کافی است یا متن حقوقی دقیق‌تری باید روی `/about` بیاید؟ |
| اپ موبایل | کپی لندینگ ادعا می‌کند موجود است | **حذف/بازنویسی کپی** یا انتشار واقعی لینک استور — قبل از S3 |
| محله‌های اولویت‌دار برای هاب | فیلتر محله در smart-search هست؛ صفحهٔ محله نیست | فهرست ۱۰–۲۰ محله برای فاز Aspirational |
| محدودهٔ جغرافیایی برند | آدرس تهران سعادت‌آباد در agency؛ آگهی نمونه در اردبیل | بازار هدف رسمی (تهران؟ چندشهر؟) برای عنوان‌ها و Organization.areaServed |
| تأیید Search Console / Bing | توکن در env عمومی دیده نشد | ارائهٔ کد verification فقط برای `amlakepaliz.ir` |
| ogImage نهایی برند | `/Images/939-1600x900.webp` | آیا تصویر اختصاصی برند/لوگو برای اشتراک کافی است؟ |
| آیا `/listings` باید ایندکس شود یا فقط جزئیات؟ | امروز thin است | تصمیم محصول برای SSR نتایج curated |
| نام انگلیسی در H1 about | `PALIZ` به‌صورت eyebrow بالای H1 فارسی | قفل برند: آیا englishName فقط alternateName بماند؟ |

---

## ۸. شکاف‌ها / ریسک‌ها برای مرور ارشد

1. **localhost در OG** — باگ تولید؛ اولویت تعمیر در S2 (`metadataBase = https://amlakepaliz.ir`).
2. **نشت سطح CRM روی apex** برای چهار مسیر بدون redirect — ریسک ایندکس شدن شِل احراز هویت‌نشده با برند پالیز.
3. **Cloudflare robots preamble بدون قوانین** — هم apex و هم `crm` یکسان به نظر می‌رسند؛ هیچ `Disallow` برای CRM و هیچ `Sitemap:` برای عمومی.
4. **Overclaim اپ و آمار** — با اصل «هر fact ساختاریافته باید روی صفحه دیده شود و واقعی باشد» در تضاد است؛ اگر S3 زودتر از اصلاح کپی بیاید، GEO آسیب می‌بیند.
5. **Thin `/listings`** — با ۱۳۷ آیتم curated، فرصت ایندکس لیست از دست می‌رود مگر SSR/ RSC محتوا.
6. **دو منبع ریدایرکت (Nginx + proxy)** — احتمال drift؛ یک جدول مالکیت لازم است.
7. **کیفیت دادهٔ قیمت/مکان در featured** — سئو فنی به‌تنهایی snippet گمراه‌کننده را درست نمی‌کند.
8. **Playwright audit هنوز نیست** — رگرسیون S9 بدون اسکریپت پایدار سخت‌تر می‌شود.

---

## ۹. اقدامات بعدی (مرتب)

1. **تأیید مالک آژانس** روی جدول بخش ۷ (سوشال، کارمزد، اپ، محله‌ها، بازار جغرافیایی).  
2. **فاز S2 (اولویت P0):** `metadataBase`، canonical، robots برای عمومی/CRM/`/offline`، بستن شکاف redirect `/assistant|chat|marketing|live-location`، متادیتای اختصاصی `/listings`، soft-404 واقعی برای listing نامعتبر.  
3. **هم‌تراز کردن Nginx regex با `proxy.ts`** (یا برعکس) تا یک منبع حقیقت برای CRM prefixes.  
4. **پاکسازی کپی لندینگ** (mobile section + FAQ اپ + آمار تأییدنشده) قبل یا هم‌زمان با شروع S3.  
5. **فاز S3:** JSON-LD فقط از حقایق تأییدشده و visible.  
6. **فاز S4:** `app/robots.ts` + `app/sitemap.ts` (فقط apex؛ تقسیم اگر featured بزرگ ماند؛ حذف `/tv` و CRM).  
7. **ابزار ممیزی:** افزودن `Frontend/scripts/seo-audit.ts` (Playwright) یا حداقل CI curl checklist بر اساس بخش ۵.  
8. **کیفیت داده:** بازبینی قیمت/مکان ۱۳۷ آگهی ویژه قبل از sitemap گسترده.

---

## ۱۰. تصمیم‌های لازم از مالک آژانس (پایان پذیرش S1)

پذیرش این فاز وقتی مالک/محصول به این پرسش‌ها پاسخ دهد:

1. آیا اپ موبایل عمومی واقعاً منتشر شده؟ اگر نه، اجازهٔ حذف ادعای FAQ/بخش mobile؟  
2. URLهای رسمی Instagram / Telegram / LinkedIn / website؟  
3. متن نهایی کارمزد برای نمایش عمومی؟  
4. محله‌ها/شهرهای اولویت‌دار برای محتوا و (بعداً) هاب؟  
5. آیا `/listings` باید در SERP بیاید یا فقط `/listings/[id]`؟  
6. تأیید که `crm.*` و `api.*` هرگز property اصلی Search Console بازاریابی نشوند.

**ACCEPTANCE (S1):** این گزارش مسیرها و دامنه‌های واقعی AMLAK (`amlakepaliz.ir` / `crm.` / `api.`) را نام می‌برد، یافته‌ها با کد و نمونه‌گیری زنده هم‌خوان است، و با تصمیم‌های مالک در بخش ۱۰ بسته می‌شود.

---

*پایان گزارش فاز S1 — فقط مستند؛ تغییری در کد اعمال نشد.*
