# فاز S2 — متادیتا، canonical و ایندکس‌پذیری

**وضعیت برچسب:** **[Grounded]** برای `/`، `/about`، `/listings`، `/listings/[id]` و قوانین `noindex`؛ **[Aspirational]** برای hreflang چندزبانه، صفحات محله، بلاگ.  
**تاریخ گزارش:** 2026-11-19  
**دامنهٔ کار:** طراحی سیستم متادیتا + قالب‌های title/description/canonical/robots؛ **بدون commit** و بدون پیاده‌سازی اجباری در این فایل. پیشنهادهای اجرایی فقط زیر `docs/seo-geo/` می‌مانند مگر فاز پیاده‌سازی جداگانه تأیید شود.

**منبع حقیقت فاز:** `پرامپت سئو و GEO.md` → «فاز S2». هم‌ترازی با `docs/seo-geo/phase-S0.md`.

---

## ۱. عنوان فاز و Grounded vs Aspirational

| بخش | برچسب | توضیح |
| --- | --- | --- |
| `metadataBase`، `Frontend/src/lib/seo/metadata.ts`، `generateMetadata` روی `/` `/about` `/listings` `/listings/[id]` | **[Grounded]** | مسیرها و CMS موجودند |
| canonical مطلق self، OG `fa_IR`، Twitter `summary_large_image`، `robots` | **[Grounded]** | امروز ناقص یا غایب |
| قوانین index/noindex برای `/tv`، `/offline`، `not-found`، CRM، `/api/*`، print، draft | **[Grounded]** | بخشی از قبل (`/tv`، `not-found`)؛ بقیه شکاف |
| Soft-404 واقعی برای listing ناشناس (`notFound()`) | **[Grounded]** | UI فعلی soft است، HTTP 200 |
| Verification از env روی public layout | **[Grounded]** | env هنوز تعریف نشده |
| hreflang `en` / مسیرهای `/en` | **[Aspirational]** | سایت فقط `lang="fa"` — **نساختن** `/en` |
| صفحات محله، بلاگ ایندکس‌شونده | **[Aspirational]** | `sections.blog = false`؛ route عمومی مقاله نیست |

---

## ۲. یافته‌های ریپو (وضعیت فعلی)

### ۲.۱ آنچه هست

| مسیر | فایل | متادیتا امروز | شکاف نسبت به S2 |
| --- | --- | --- | --- |
| Root | `Frontend/src/app/layout.tsx` | title/description hard-coded پالیز؛ icons از `fetchAgencyForMetadata`؛ **بدون** `metadataBase` / canonical / robots / verification / twitter | هم‌پوشانی با home؛ بدون پایهٔ مطلق URL |
| `/` | `Frontend/src/app/page.tsx` | `generateMetadata` از `LandingSeo` (+ fallback `DEFAULT_LANDING.seo`)؛ OG فقط اگر `ogImage` باشد (title/desc/images) | بدون `locale`/`siteName`/`url`؛ بدون canonical؛ description کوتاه‌تر از ۱۴۰ |
| `/about` | `Frontend/src/app/about/page.tsx` | `title: درباره ما \| ${DEFAULT_AGENCY.name}`؛ `description` = `tagline` یا fallback | بدون OG کامل / canonical / robots صریح |
| `/listings` | `Frontend/src/app/listings/page.tsx` | **`"use client"`** — بدون `generateMetadata` | ربات‌ها فقط metadata ریشه را می‌بینند؛ عنوان اختصاصی ندارند |
| `/listings/[id]` | `Frontend/src/app/listings/[id]/page.tsx` | title/desc/OG از `LandingFeaturedProperty`؛ برند `DEFAULT_AGENCY.name` | بدون canonical مطلق؛ ناشناس → title «جزئیات ملک» + **HTTP 200** با `ListingNotFound` در کلاینت |
| `/tv` | `Frontend/src/app/tv/page.tsx` | `robots: { index: false, follow: false }` | OK برای S2 |
| `not-found` | `Frontend/src/app/not-found.tsx` | `robots: { index: false, follow: false }` | OK |
| `/offline` | `Frontend/src/app/offline/page.tsx` | client-only؛ بدون metadata | باید `noindex` |
| `/login` | `Frontend/src/app/login/page.tsx` | client-only؛ روی apex → CRM (`proxy.ts` / Nginx) | روی `crm.` هنوز metadata ریشهٔ عمومی ممکن است بدون `noindex` بماند |
| `(dashboard)` | `Frontend/src/app/(dashboard)/layout.tsx` | title template CRM؛ **بدون robots noindex** | شکاف بحرانی برای میزبان CRM |
| `(print)` | `Frontend/src/app/(print)/layout.tsx` + `properties/layout.tsx` | فقط title PDF؛ بدون robots | باید `noindex` |

### ۲.۲ زیرساخت غایب

- **پوشهٔ** `Frontend/src/lib/seo/` وجود ندارد (`metadata.ts` / `entity.ts` / `jsonld.ts` نیستند — JSON-LD مال S3).
- **هیچ** `metadataBase`، `alternates.canonical`، `alternates.languages`، `twitter`، `metadata.verification` در Frontend پیدا نشد.
- **هیچ** `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` در `Frontend/.env.example` نیست (فقط `NEXT_PUBLIC_API_URL` و `NEXT_PUBLIC_CRM_URL`).
- Seed SEO لندینگ: `Frontend/src/lib/default-landing.ts` و `Backend/internal/landing/defaults.go` — title هم‌تراز پرامپت؛ description فعلی ~۱۰۷ کاراکتر (زیر بازهٔ ۱۴۰–۱۶۰).

### ۲.۳ رفتار listing ناشناس (Soft-404)

- Server page همیشه `PropertyDetailView` را رندر می‌کند.
- `PropertyDetailView` (`Frontend/src/components/landing/property-detail-view.tsx`) اگر آیتم در `featured.items` نباشد، `ListingNotFound` را با UI دوستانه نشان می‌دهد — **`notFound()` صداده نمی‌شود** → وضعیت HTTP احتمالاً ۲۰۰ + ایندکس‌پذیر بودن metadata fallback.

### ۲.۴ فیلترهای `/listings`

- Query از `landing-property-filter` (UX فیلتر) — طبق S2 باید canonical همیشه به `/listings` بدون query noise باشد؛ facets جدا ایندکس نشوند تا وقتی صفحات محله ساخته شوند.

### ۲.۵ فیلدهای امن برای metadata جزئیات

از `LandingFeaturedProperty` برای meta مجاز: `title`, `type`, `status`, `place`, `price`, `img` / `images`.  
**هرگز** در meta: `ownerMobile`، `nationalCode`، `privateNotes`، CRM `propertyId` خام، ObjectId — این‌ها روی کارت عمومی نیستند / نباید به OG بروند. شناسهٔ URL = `id` عمومی (`lst_…`).

---

## ۳. آرتیفکت‌های مشخص S2 (پیشنهاد اجرایی)

### ۳.۱ ثابت‌ها و ماژول مرکزی

**فایل پیشنهادی:** `Frontend/src/lib/seo/metadata.ts`

```ts
// پیشنهاد API — هنوز در ریپو پیاده نشده
export const PUBLIC_SITE_ORIGIN = "https://amlakepaliz.ir";

export type BuildPageMetaInput = {
  title: string;
  description: string;
  path: string; // e.g. "/", "/about", "/listings", "/listings/lst_…"
  images?: string[]; // relative or absolute
  siteName: string; // agency.name
  keywords?: string[];
  robots?: { index: boolean; follow: boolean };
  noIndex?: boolean;
};

export function absoluteUrl(path: string): string;
export function buildPageMetadata(input: BuildPageMetaInput): Metadata;
export function publicLayoutMetadataBase(): Metadata; // metadataBase + verification + default robots
```

**قوانین ساخت:**

| فیلد | مقدار |
| --- | --- |
| `metadataBase` | `new URL("https://amlakepaliz.ir")` روی **public** root layout (نه الزاماً روی CRM-only اگر جدا شود؛ حداقل روی layout عمومی) |
| `alternates.canonical` | همیشه مطلق self؛ برای `/listings?*` → `https://amlakepaliz.ir/listings` |
| `openGraph.locale` | `fa_IR` |
| `openGraph.type` | `website` (listing detail: همان، تا S3 schema جدا) |
| `openGraph.siteName` | `agency.name` (fallback `DEFAULT_AGENCY.name` = `املاک پالیز`) |
| `openGraph.url` | همان canonical |
| `openGraph.images` | absolute از `metadataBase` |
| `twitter.card` | `summary_large_image` |
| `twitter.title` / `description` / `images` | هم‌تراز OG |
| طول `title` | ≤ ۶۰ |
| طول `description` | ۱۴۰–۱۶۰ (unique per URL) |
| hreflang | **[Aspirational]** اگر لازم شد فقط `fa` + `x-default` به **همان** URL — **بدون** ساخت `/en` |

### ۳.۲ قالب‌های title / description (Grounded)

طول‌ها با شمارش یونیکد فارسی در زمان نگارش این گزارش اندازه‌گیری شده‌اند.

#### Home — `/`

| فیلد | مقدار پیشنهادی | طول |
| --- | --- | --- |
| title | `املاک پالیز \| خرید، فروش و اجاره املاک` | ۳۸ |
| description | `جستجو و معرفی فایل‌های تأییدشده، مشاوران متخصص و مسیر شفاف معامله در املاک پالیز؛ خرید خانه، اجاره آپارتمان، رهن و ویلا با کارت عمومی قابل مشاهده.` | ۱۴۶ |
| keywords (بدون stuffing) | `املاک پالیز`, `خرید خانه`, `اجاره آپارتمان`, `رهن`, `ویلا`, `مشاور املاک`, `پالیز` | — |
| منبع اولویت | CMS `LandingSeo` اگر پر باشد → وگرنه این defaults؛ seed فعلی را در CMS/`DEFAULT_LANDING.seo` + backend defaults **tune** کنید (description فعلی کوتاه است) |
| canonical | `https://amlakepaliz.ir/` | |
| robots | `index, follow` | |
| OG image | `LandingSeo.ogImage` یا seed `/Images/939-1600x900.webp` | |

**یادداشت:** جملهٔ کوتاه پرامپت (~۸۱ کاراکتر) به‌عنوان هسته حفظ شد و تا بازهٔ ۱۴۰–۱۶۰ گسترش یافت تا ACCEPTANCE طول رعایت شود.

#### About — `/about`

| فیلد | مقدار پیشنهادی | طول |
| --- | --- | --- |
| title | `درباره ما \| املاک پالیز` (`درباره ما \| ${agency.name}`) | ۲۳ |
| description | `با ماموریت، ارزش‌ها و تیم مشاوران املاک پالیز آشنا شوید. خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای در تهران و مسیر شفاف معامله.` | ۱۴۰ |
| منبع | title از agency name؛ description ترجیحاً ترکیب کوتاه از tagline + ماموریت دیده‌شده در صفحه — نه ادعای خارج از UI |
| canonical | `https://amlakepaliz.ir/about` | |
| robots | `index, follow` | |

امروز description عملاً فقط `DEFAULT_AGENCY.tagline` (~۵۴ کاراکتر) است → زیرحد.

#### Listings index — `/listings`

| فیلد | مقدار پیشنهادی | طول |
| --- | --- | --- |
| title | `املاک ویژه \| املاک پالیز` | ۲۴ |
| description | `فهرست فایل‌های ویژهٔ منتشرشده روی سایت آژانس املاک پالیز؛ خرید، فروش، رهن و اجاره با جزئیات عمومی کارت — فیلترها فقط برای تجربهٔ کاربری هستند.` | ۱۴۲ |
| canonical | همیشه `https://amlakepaliz.ir/listings` (حتی با `?deal=` / فیلترها) | |
| robots | `index, follow` | |

**الگوی کد [Grounded]:** جدا کردن server wrapper:

```
Frontend/src/app/listings/page.tsx          → server: export generateMetadata + <ListingsPageClient />
Frontend/src/app/listings/listings-page-client.tsx  → "use client" (منطق فعلی)
```

#### Listing detail — `/listings/[id]`

| فیلد | قالب |
| --- | --- |
| title | `{property.title} \| املاک پالیز` — truncate هوشمند اگر > ۶۰ (اولویت: عنوان ملک، سپس `\| املاک پالیز`) |
| description | `{type} {status} در {place} — {price}` سپس در صورت نیاز پد تا ≥ ۱۴۰ با عبارت ثابت کوتاه مثل ` — فایل ویژهٔ املاک پالیز` **فقط اگر** هنوز زیر ۱۴۰ است و ادعا اضافه نمی‌کند |
| OG image | `property.img` یا اولین `images[]` |
| canonical | `https://amlakepaliz.ir/listings/{encodeURIComponent(id)}` |
| robots | `index, follow` فقط اگر listing در `featured.items` resolve شود |
| ناشناس / unpublished | `notFound()` → HTTP 404 + metadata `not-found` (`noindex`) — نه title «جزئیات ملک» ایندکس‌شونده |

### ۳.۳ ماتریس indexing (robots)

| سطح | robots | یادداشت پیاده‌سازی |
| --- | --- | --- |
| `/`, `/about`, `/listings` | `index, follow` | از `buildPageMetadata` |
| `/listings/[id]` قابل resolve | `index, follow` | |
| `/listings/[id]` نامعتبر | 404 واقعی | `notFound()` در server page پس از fetch landing |
| `/tv` | `noindex, nofollow` | از قبل موجود |
| `/offline` | `noindex, nofollow` | نیاز به server metadata یا layout کوچک |
| `not-found` | `noindex, nofollow` | موجود |
| کل CRM host / `(dashboard)/*` | `noindex, nofollow` | روی `(dashboard)/layout.tsx` و ترجیحاً هدر/layout مخصوص crm |
| `(print)/*` | `noindex, nofollow` | روی `(print)/layout.tsx` |
| `/api/*` | خارج از Next public HTML؛ در S4 با `robots.ts` Disallow | |
| draft / unpublished featured | هرگز در `featured.items` عمومی نباید بیاید؛ اگر id قدیمی ماند → 404 | |

### ۳.۴ Verification (فقط public layout)

```env
# پیشنهاد افزودن به Frontend/.env.example — مقادیر واقعی secret نیستند؛ توکن کنسول است
GOOGLE_SITE_VERIFICATION=
BING_SITE_VERIFICATION=
```

```ts
// در generateMetadata ریشهٔ public
verification: {
  google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  other: process.env.BING_SITE_VERIFICATION
    ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
    : undefined,
},
```

فقط وقتی مقدار غیرخالی است در metadata قرار گیرد.

### ۳.۵ هماهنگ‌سازی seed CMS (بدون fork برند)

به‌روزرسانی هم‌زمان (وقتی پیاده‌سازی شروع شد):

1. `Frontend/src/lib/default-landing.ts` → `seo.description` (+ keywords شامل `رهن` طبق پرامپت)
2. `Backend/internal/landing/defaults.go` → `SEO.Description` / `Keywords` همان
3. رکورد Mongo لندینگ در پروداکشن اگر از seed قدیمی پر شده — از پنل CMS یا migration محتوا

Root `layout.tsx` نباید title/description عمومی را hard-code نگه دارد؛ یا default خنثی + template، یا فراخوانی همان helper تا با home تداخل تکراری نسازد.

### ۳.۶ [Aspirational] — صریحاً خارج از پیاده‌سازی فعلی

| مورد | وضعیت |
| --- | --- |
| hreflang چندزبانه | نساز؛ در صورت اجبار فقط `fa` + `x-default` = URL فعلی |
| `/neighborhoods/[slug]` | وجود ندارد |
| Blog routes | `sections.blog = false`؛ پست‌های seed در CMS برای UI خاموش‌اند — metadata بلاگ نساز |
| Faceted indexable URLs | نه؛ canonical به `/listings` |

---

## ۴. شکاف‌ها (اولویت‌دار)

| # | شکاف | شدت | مسیر مرتبط |
| --- | --- | --- | --- |
| 1 | `/listings` کلاینت‌محور بدون metadata اختصاصی | بحرانی | `listings/page.tsx` |
| 2 | نبود `metadataBase` / canonical مطلق | بحرانی | `layout.tsx`, همه public routes |
| 3 | CRM layout بدون `noindex` | بحرانی | `(dashboard)/layout.tsx`؛ host `crm.amlakepaliz.ir` |
| 4 | Soft-404 listing (۲۰۰ + UI) | بالا | `listings/[id]/page.tsx` + `PropertyDetailView` |
| 5 | descriptionهای کوتاه‌تر از ۱۴۰ (home seed، about tagline) | بالا | `DEFAULT_LANDING.seo`, `about/page.tsx` |
| 6 | OG ناقص (locale/siteName/url) و Twitter غایب | متوسط | home + listing detail |
| 7 | `/offline` و print بدون noindex | متوسط | `offline/page.tsx`, `(print)/layout.tsx` |
| 8 | verification env غایب | متوسط | `.env.example` + layout |
| 9 | تکرار hard-coded meta در root vs home | پایین–متوسط | `layout.tsx` vs `page.tsx` |
| 10 | hreflang / محله / بلاگ | Aspirational | — |

---

## ۵. اقدامات بعدی مرتب (برای پیاده‌سازی پس از تأیید)

1. **ساخت** `Frontend/src/lib/seo/metadata.ts` با `PUBLIC_SITE_ORIGIN`، `buildPageMetadata`، helpers طول/absolute URL.  
2. **تنظیم** `metadataBase` + `verification` در `Frontend/src/app/layout.tsx` (یا لایهٔ public جدا اگر بعداً split شد).  
3. **بازنویسی** `generateMetadata` در `/` با helper؛ sync description/keywords در `DEFAULT_LANDING` + backend defaults.  
4. **ارتقای** `/about` به `generateMetadata`/`buildPageMetadata` با description ۱۴۰–۱۶۰.  
5. **شکافتن** `/listings` به server wrapper + client؛ metadata ثابت + canonical بدون query.  
6. **تکمیل** `/listings/[id]`: canonical، twitter، robots شرطی؛ در server اگر آیتم نبود → `notFound()`.  
7. **اعمال** `robots: { index: false, follow: false }` روی `(dashboard)/layout.tsx`، `(print)/layout.tsx`، و metadata برای `/offline`.  
8. **افزودن** کلیدهای verification به `.env.example` (بدون مقدار secret).  
9. **ممیزی دستی** بعد از پیاده‌سازی: View Source روی `/`، `/about`، `/listings`، یک `/listings/lst_…`، `/tv` — title یکتا، canonical مطلق، CRM/TV noindex.  
10. **توقف** قبل از S3 (JSON-LD) تا ACCEPTANCE متادیتا پاس شود؛ hreflang/محله/بلاگ را وارد S2 پیاده‌سازی نکنید.

---

## ۶. ACCEPTANCE (چک‌لیست فاز)

- [ ] عناوین و توضیحات یکتا روی URLهای عمومی Grounded  
- [ ] canonical مطلق self؛ فیلترهای `/listings?*` → `/listings`  
- [ ] CRM و `/tv` (و offline/print/not-found) `noindex`  
- [ ] listing ناشناس = Soft-404 واقعی (HTTP 404)  
- [ ] بدون ساخت locale انگلیسی جعلی  
- [ ] ممیزی metadata روی مسیرهای Grounded بدون issue بحرانی  

---

## ۷. تصمیم‌های لازم از صاحب آژانس / محصول

1. تأیید نهایی **description خانه** (نسخهٔ ۱۴۶ کاراکتری بالا vs متن کوتاه‌تر بازاریابی اگر عمداً زیر ۱۴۰ بماند — خلاف قانون طول S2).  
2. توکن‌های Search Console / Bing برای env verification.  
3. آیا description about باید دقیقاً از `tagline` بماند یا متن اختصاصی about (پیشنهاد این گزارش) در CMS/صفحه دیده شود؟  
4. تأیید که فیلترهای query هرگز landing ایندکس‌شونده نیستند تا صفحات محله ساخته شوند.

---

*پایان گزارش فاز S2 — فقط مستند؛ کد محصول در این فاز تغییر داده نشده است.*
