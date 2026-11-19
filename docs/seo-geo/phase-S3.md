# فاز S3 — دادهٔ ساختاریافته (JSON-LD)

| فیلد | مقدار |
| --- | --- |
| عنوان | Structured Data / JSON-LD برای سایت عمومی املاک پالیز |
| برچسب | **[Grounded]** برای Organization/RealEstateAgent، WebSite، WebPage، BreadcrumbList، RealEstateListing+Offer روی جزئیات عمومی، FAQPage فقط وقتی FAQ واقعی روی `/` رندر می‌شود |
| Aspirational | Article/BlogPosting، CollectionPage محله‌ها، AggregateRating، SearchAction تا وقتی `/listings` SSR نشود |
| دامنهٔ هدف | `https://amlakepaliz.ir` — هرگز CRM/API |
| وضعیت اجرا در ریپو | **هنوز پیاده‌سازی نشده** — این سند ممیزی + مشخصات آرتیفکت‌هاست؛ کد JSON-LD در ریپو یافت نشد |
| وابستگی پیشنهادی | S2 (`metadataBase` / canonical / هاب `seo/`) هنوز کامل نیست؛ JSON-LD می‌تواند موازی شروع شود ولی `@id` و `url` باید همان apex مطلق باشند |

---

## ۱. یافته‌های ریپو (Grounded)

### ۱.۱ وضعیت فعلی اسکیما

- هیچ رخداده‌ای از `application/ld+json`، `schema.org`، `JsonLd`، یا `jsonld` در `Frontend/` نیست.
- پوشهٔ پیشنهادی فاز (`Frontend/src/lib/seo/`) وجود ندارد؛ نه `jsonld.ts`، نه `entity.ts`، نه `metadata.ts`.
- `schema-dts` در `Frontend/package.json` نیست؛ `zod` (^4.4.3) هست و برای اعتبارسنجی خروجی هلپرها کافی است.
- `metadataBase` / canonical مطلق روی مسیرهای عمومی هنوز دیده نمی‌شود (جز `robots: noindex` روی `/tv` و `not-found`).

### ۱.۲ مسیرهای عمومی و محل تزریق

| مسیر | رندر محتوا | metadata امروز | JSON-LD امروز | نکتهٔ S3 |
| --- | --- | --- | --- | --- |
| `/` | `LandingPageView` — `"use client"` | `generateMetadata` از `LandingSeo` | هیچ | اسکریپت ld+json باید از `app/page.tsx` (سرور) بیاید، نه از کلاینت |
| `/about` | `AboutPageView` — کلاینت | metadata ثابت + `DEFAULT_AGENCY` | هیچ | همان الگو: سرور page + دادهٔ agency |
| `/listings` | تمام صفحه `"use client"` | بدون `generateMetadata` اختصاصی | هیچ | WebPage ممکن؛ SearchAction **فعلاً ممنوع** (نتایج SSR نیست) |
| `/listings/[id]` | `PropertyDetailView` — `"use client"`؛ page سرور فقط metadata می‌سازد | title/description/OG از featured item | هیچ | Ideal برای RealEstateListing از همان `fetchLanding` سرور |
| `/tv`, `/offline`, CRM | — | `/tv` و not-found → noindex | نباید اسکیما بازاریابی بگیرند | |

نتیجهٔ معماری: **تزریق فقط سمت سرور** با کامپوننت `<JsonLd />` (escaped `JSON.stringify`) داخل `page.tsx`های عمومی. تزریق `useEffect`/کلاینت ممنوع است تا بات‌ها HTML اولیه را ببینند.

### ۱.۳ منبع هویت و تماس (برای Organization / RealEstateAgent)

`AgencyProfile` + `Frontend/src/lib/default-agency.ts`:

- `name`: املاک پالیز  
- `shortName`: پالیز → کاندید `alternateName`  
- `englishName` + `suffix`: PALIZ / REAL ESTATE  
- `tagline` موجود است؛ **جملهٔ تعریف برند جدا (S5) هنوز قفل نشده** — تا تأیید کسب‌وکار، `description` اسکیما را یا از tagline تأییدشده بگیر یا خالی نگذار با ادعای جعلی  
- تماس seed: `phone` `021-91002030`، `email`/`supportEmail` `info@paliz.ir`، `address` سعادت‌آباد  
- `instagram` / `telegram` / `linkedin` / `website` / `whatsapp` / `mobile` در پیش‌فرض **خالی** → در `sameAs` و فیلدهای اختیاری **emit نکن**  
- لوگو: `logoLightUrl` `/images/light.png` (برای `ImageObject` با URL مطلق روی apex)

`/about` تماس را از `useAgency()` نشان می‌دهد — شرط «هر فکت اسکیما روی صفحهٔ عمومی دیده شود» برای phone/email/address برقرار است؛ social خالی را در UI هم پنهان کن و در اسکیما نگذار.

### ۱.۴ FAQ و خطر محتوای نادرست

- `visibility.faq = true` (پیش‌فرض) → `FaqSection` روی `/` رندر می‌شود؛ داده از `LandingContent.faq.items` (`q`/`a`).
- آیتم‌های seed در `default-landing.ts` شامل ادعاهای پرریسک‌اند:
  - اپلیکیشن اندروید/iOS (بخش `mobile` هم `visibility.mobile: true`)
  - «هزاران ملک / هزاران خریدار»
  - پشتیبانی ۲۴/۷ و چت/اپ
  - تضمین بررسی سندی/حقوقی مطلق‌گونه
- **قانون S3:** FAQPage فقط برای آیتم‌هایی که واقعاً در DOM هستند **و** از نظر کسب‌وکار تأیید شده‌اند. تا اصلاح CMS، یا FAQPage را کامل نساز، یا فقط زیرمجموعهٔ امن را از CMS فیلتر کن — کپی seed فعلی را کورکورانه به اسکیما نده.

### ۱.۵ Testimonials ≠ AggregateRating

- `visibility.testimonials = true` با `rating: 5` روی نقل‌قول‌های نمونه.
- این‌ها کپی بازاریابی‌اند، نه ریویو first-party تأییدشده.
- **هرگز** `AggregateRating` / `Review` از این آرایه نساز (قفل پرامپت + چک‌لیست «انجام نده»).

### ۱.۶ کارت عمومی ملک (`LandingFeaturedProperty`)

فیلدهای قابل‌اسکیما وقتی روی جزئیات دیده می‌شوند:

| فیلد کارت | استفادهٔ پیشنهادی schema.org |
| --- | --- |
| `id` (`publicId`) | بخش path در `url` — نه ObjectId داخلی CRM |
| `title` | `name` |
| editorial / type+status+place+price | `description` (متن قابل‌استناد؛ ترجیحاً همان copy مرئی) |
| `img` / `images` | `image[]` (URL مطلق) |
| `place` / `city` / `district` | آدرس سطح عمومی فقط — نه پلاک مالک |
| `area` | `floorSize` (QuantitativeValue، متر مربع) اگر `area > 0` |
| `rooms` | `numberOfRooms` اگر `> 0` |
| `status` / `dealType` | دسته‌بندی معامله: فروش / پیش‌فروش / رهن‌اجاره / مشارکت / اجاره |
| `type` | هم‌تراز برچسب مرئی (آپارتمان، ویلا، …) |
| `price` + `priceValue` | `offers` فقط اگر عدد قابل‌اعتماد باشد؛ رشتهٔ خالی/«توافقی» → بدون Offer |
| `isSold` / `isRented` | در نظر گرفتن availability؛ ملک خارج از پنجرهٔ عمومی → اصلاً نود نساز |

**Breadcrumb مرئی روی جزئیات** (`property-detail-view.tsx`):  
`خانه` → `/` ، `املاک ویژه` → `/listings` ، سپس **`property.type`** (نه عنوان ملک).  
`BreadcrumbList` باید با همین زنجیره هم‌خوان باشد — نه نسخهٔ ایده‌آل «عنوان فایل» اگر در UI نیست.

### ۱.۷ شکاف SSR / soft-404 (تأثیر روی S3)

- `/listings/[id]` اگر `publicId` پیدا نشود، UI خالی/پیام «یافت نشد» سمت کلاینت نشان می‌دهد؛ `notFound()` سرور در page دیده نشد → احتمال soft-404 (HTTP 200).
- تا وقتی soft-404 رفع نشده: برای id نامعتبر **هیچ** RealEstateListing emit نکن؛ بهتر است همراه S4 به `notFound()` واقعی وصل شود.
- `SearchAction` به `https://amlakepaliz.ir/listings?…` فقط بعد از SSR نتایج (فاز S2/S4) — الان aspirational علامت بزن.

### ۱.۸ خارج از محدوده

- `(dashboard)/*`، دانشنامهٔ `/support`، اعلان کارکنان، SMS، deals/leads/customers → بدون JSON-LD بازاریابی.
- `sections.blog = false` و route مقاله نیست → بدون `Article`/`BlogPosting`.
- صفحات محله وجود ندارد → بدون `CollectionPage` محله.

---

## ۲. تصمیم‌های قفل‌شده برای پیاده‌سازی S3

1. **نوع اصلی برند:** `RealEstateAgent` (مناسب آژانس). در صورت نیاز ابزارها: `@type: ["RealEstateAgent", "Organization"]` با یک `@id` ثابت.
2. **`@id` پایدار:**
   - `https://amlakepaliz.ir/#organization`
   - `https://amlakepaliz.ir/#website`
3. **زبان:** `inLanguage: "fa-IR"` روی WebSite / WebPage.
4. **واحد پول Offer:** نمایش UI «تومان» است (`formatPublicTomanAmount`). در اسکیما یا:
   - `price` عددی از `priceValue` + `priceCurrency: "IRR"` با مستندسازی تبدیل توافق‌شده با کسب‌وکار، **یا**
   - اگر تبدیل قطعی نیست، Offer را حذف کن و فقط متن قیمت را در `description` بگذار — **هرگز قیمت اختراع نکن**.
5. **اولویت نوع آگهی:** `RealEstateListing` + `offers` (Offer). اگر Rich Results Tool ضعیف بود، در گزارش بعدی Product+Offer را به‌عنوان fallback مستند کن؛ پیش‌فرض اول RealEstateListing است.
6. **اعتبارسنجی:** zod روی خروجی هلپرها (بدون اجبار به افزودن `schema-dts`؛ اختیاری است).
7. **بدون Review/AggregateRating** تا سیاست و دادهٔ واقعی تأیید شود.

---

## ۳. آرتیفکت‌های مشخص S3 (باید ساخته شوند)

### ۳.۱ `Frontend/src/lib/seo/jsonld.ts` **[Grounded]**

هلپرهای خالص (بدون React) که آبجکت‌های JSON-LD برمی‌گردانند:

| تابع پیشنهادی | ورودی | خروجی |
| --- | --- | --- |
| `buildOrganizationNode(agency, opts?)` | `AgencyProfile` + جملهٔ description تأییدشده | RealEstateAgent با telephone/email/address/sameAs فقط غیرخالی؛ `logo` ImageObject؛ `knowsAbout` لیست ثابت intentهای واقعی؛ `areaServed` فقط پس از تأیید (مثلاً Tehran) |
| `buildWebSiteNode()` | name از agency | WebSite + `publisher: { "@id": …#organization }`؛ **بدون** SearchAction تا SSR listings |
| `buildWebPageNode({ url, name, description, breadcrumbId? })` | per-route | WebPage + `isPartOf` → WebSite `@id` + `inLanguage` |
| `buildBreadcrumbList(items)` | آرایهٔ `{ name, item }` مطابق UI | BreadcrumbList |
| `buildFaqPage(items)` | `LandingFaqItem[]` فیلترشده | FAQPage یا `null` اگر خالی/غیرفعال |
| `buildRealEstateListing(property, canonicalUrl)` | `LandingFeaturedProperty` | RealEstateListing (+ Offer شرطی) یا `null` |
| `graph(...nodes)` | نودها | `{ "@context": "https://schema.org", "@graph": [...] }` با حذف `null` |

ثابت‌ها: `PUBLIC_ORIGIN = "https://amlakepaliz.ir"` (هم‌تراز metadataBase آینده).

### ۳.۲ `Frontend/src/components/seo/json-ld.tsx` (یا هم‌مسیر lib) **[Grounded]**

```tsx
// الگوی پذیرش: سرور-فقط، escape امن
export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
```

هیچ `"use client"`ای روی این کامپوننت نباشد.

### ۳.۳ اتصال به routeها **[Grounded]**

| فایل | گراف پیشنهادی |
| --- | --- |
| `Frontend/src/app/page.tsx` | Organization + WebSite + WebPage(Home) + FAQPage؟ + Breadcrumb اختیاری Home |
| `Frontend/src/app/about/page.tsx` | Organization (یا فقط reference `@id`) + WebPage(About) + Breadcrumb Home→About |
| `Frontend/src/app/listings/page.tsx` | فعلاً کلاینت کامل است → **حداقل** یک server wrapper اضافه شود که فقط `<JsonLd>` (+ بعداً metadata S2) را SSR کند؛ WebPage + Breadcrumb Home→املاک ویژه؛ بدون CollectionPage جعلی از فیلتر query |
| `Frontend/src/app/listings/[id]/page.tsx` | بعد از resolve شدن item: Organization ref + WebPage + BreadcrumbList (خانه→املاک ویژه→type) + RealEstateListing؛ اگر item نیست → بدون listing node (+ ترجیحاً `notFound()` در S4) |

fetch مشترک: همان الگوی موجود `GET /api/v1/landing` با `revalidate: 60`؛ agency از API agency یا `DEFAULT_AGENCY` — فیلد خالی را در نود نگذار.

### ۳.۴ `knowsAbout` پیشنهادی (ثابت، بدون اغراق موجودی)

`خرید ملک`، `فروش ملک`، `رهن و اجاره`، `پیش‌فروش`، `مشارکت در ساخت`، `آپارتمان`، `ویلا`، `دفتر`، `مغازه`، `زمین` — فقط اگر با خدمات واقعی آژانس هم‌خوان است (تأیید مالک).

### ۳.۵ آرتیفکت‌های Aspirational (نساز تا پیش‌شرط)

| آرتیفکت | پیش‌شرط |
| --- | --- |
| `SearchAction` روی WebSite | `/listings` SSR با نتایج پایدار query |
| `Article` / `BlogPosting` | `visibility.blog` + route واقعی مقاله (نه `#blog`) |
| `CollectionPage` محله | route SSR محله با محتوای یکتا |
| `AggregateRating` | ریویو first-party مرئی + تأیید سیاست |
| `/llms.txt` | فاز S8؛ وابسته به entity hub |

### ۳.۶ تست پذیرش (دستی / بعدی در S9)

- Rich Results Test / Schema Markup Validator روی `/`، `/about`، یک `/listings/[id]` عمومی.
- هر `@id` یکتا؛ نام Organization = `agency.name`.
- مقادیر با کپی فارسی مرئی یکی باشند؛ بدون فیلد CRM محرمانه.
- صفحه با testimonials ستاره‌دار → **بدون** AggregateRating در JSON.

---

## ۴. شکاف‌ها (Gaps)

| اولویت | شکاف | اثر |
| --- | --- | --- |
| P0 | نبود کامل JSON-LD / `seo/jsonld.ts` / `<JsonLd>` | صفر rich result ساختاریافته؛ استناد AI ضعیف‌تر |
| P0 | FAQ و mobile seed با ادعای اپ/هزاران ملک/۲۴-۷ | اگر FAQPage همین الان emit شود → ناسازگاری با واقعیت محصول |
| P0 | `/listings` و جزئیات عمدتاً کلاینت | ریسک لاغری HTML؛ اسکیما باید حتماً از server page بیاید |
| P1 | نبود server wrapper برای `/listings` | WebPage/Breadcrumb روی listings سخت‌تر است |
| P1 | soft-404 احتمالی برای publicId نامعتبر | خطر emit اشتباه یا سیگنال کیفیت ضعیف |
| P1 | social/`sameAs` خالی؛ `areaServed` و جملهٔ تعریف برند تأییدنشده | نود Organization ناقص یا بیش‌ازحد محتاط |
| P1 | مبهم بودن IRR vs تومان برای Offer | Offer نادرست بدتر از نبود Offer است |
| P2 | نبود `schema-dts` | اختیاری؛ zod کافی است |
| P2 | نبود breadcrumbs مرئی روی `/` و `/listings` | BreadcrumbList فقط جایی که UI crumb دارد اجباری است؛ در غیر این صورت WebPage بدون breadcrumb یا crumb مینیمال |
| P2 | S2 metadata hub هنوز نیست | `@id`/`url` را از الان روی apex سخت کد کن تا بعداً با `metadataBase` یکی شود |
| Block (Aspirational) | بلاگ/محله/SearchAction | خارج از Grounded S3 |

---

## ۵. اقدامات بعدی به‌ترتیب

1. **تأیید کسب‌وکار (بلاک‌کنندهٔ کیفیت اسکیما):** جملهٔ تعریف برند؛ `areaServed`؛ سیاست کارمزد در FAQ؛ حذف/بازنویسی FAQ اپ و «هزاران»؛ پر کردن یا خالی گذاشتن صریح social URLs؛ تصمیم تومان→IRR برای Offer.
2. **ساخت `Frontend/src/lib/seo/jsonld.ts` + zod schemas** برای نودهای Grounded (بدون SearchAction/AggregateRating/Article).
3. **ساخت `<JsonLd>` سرور-فقط** و اتصال به `app/page.tsx`، `about/page.tsx`، `listings/[id]/page.tsx` با `@graph` و `@id`های ثابت.
4. **Server wrapper نازک برای `/listings`** فقط برای JsonLd (+ هماهنگی با S2 metadata) بدون ایندکس کردن queryهای فیلتر.
5. **گیت FAQPage:** فقط اگر `visibility.faq` و پس از فیلتر آیتم‌های تأییدشده؛ در غیر این صورت omit.
6. **Offer شرطی** از `priceValue` وقتی `> 0` و قیمت مرئی غیر«توافقی»؛ وگرنه بدون offers.
7. **هم‌ترازی BreadcrumbList** با nav مرئی جزئیات (`خانه` / `املاک ویژه` / `property.type`).
8. **اعتبارسنجی دستی** Rich Results روی سه URL؛ ثبت نتیجه در گزارش اجرا (نه در این فایل فاز مگر به‌روزرسانی «What shipped»).
9. **هماهنگی S4:** `notFound()` برای listing نامعتبر تا اسکیما روی soft-404 ننشیند؛ بعداً SearchAction اگر SSR listings آماده شد.
10. **عمداً نکن:** schema برای CRM؛ AggregateRating از testimonials؛ sameAs خالی؛ JSON-LD کلاینت‌ساید؛ اسرار `.env` در نودها.

---

## ۶. معیار پذیرش فاز (از پرامپت)

- Rich Results / Schema validator تمیز روی `/`، `/about`، یک `/listings/[id]`.
- هر `@id` یکتا؛ مقادیر = کپی فارسی مرئی.
- بدون Review/AggregateRating پیش‌فرض؛ بدون نود برای deals/leads/customers.
- هلپرها با zod (یا schema-dts) قابل اعتبارسنجی در بیلد/یونیت.

**وضعیت فعلی نسبت به پذیرش:** برآورده نشده — زیرساخت و emit صفر است؛ پیش‌نیاز محتوایی FAQ/تعریف برند باز است.

---

## ۷. خلاصهٔ یک‌خطی

فاز S3 روی ریپوی فعلی کاملاً **Grounded-قابل‌اجرا اما پیاده‌نشده** است: دادهٔ agency و کارت featured برای Organization و RealEstateListing کافی است، FAQ روی خانه روشن است ولی کپی seed برای FAQPage خطرناک است، و تزریق باید از pageهای سرور انجام شود چون ویوهای عمومی کلاینت‌اند.
