# پرامپت سئو و GEO — املاک پالیز (AMLAK)

هدف: رتبه و استناد صحیح برای **برند آژانس** (املاک پالیز / PALIZ) و جستجوهای ملکی واقعی (خرید، فروش، رهن‌اجاره، محله، نوع ملک) در گوگل، Bing و موتورهای پاسخ‌گو؛ بدون ایندکس کردن پنل CRM مشاوران.

این پکیج روی **همین ریپو** نوشته شده است (نه یک سایت شرکتی عمومی). بخش‌های علامت‌خوردهٔ **[Grounded]** روی سطح عمومی فعلی قابل اجراست؛ بخش‌های **[Aspirational]** برای وقتی است که بلاگ/کاتالوگ کامل/صفحات محله اضافه شوند — هنوز مفیدند، اما ادعا نکن که الان وجود دارند.

---

## نقشهٔ محصول (خلاصهٔ پروژه)

| لایه | مسیر / میزبان | مخاطب | ایندکس؟ |
| --- | --- | --- | --- |
| سایت عمومی | `https://amlakepaliz.ir` | خریدار، فروشنده، مستأجر، موجر | بله (صفحات عمومی) |
| CRM مشاوران | `https://crm.amlakepaliz.ir` | مشاور، مدیر، دستیار | خیر — `noindex` |
| API | `https://api.amlakepaliz.ir` | کلاینت‌ها | خیر |

**محصول:** سامانهٔ یکپارچهٔ CRM املاک + ویترین عمومی آژانس. موجودیت‌های دامنه: `Customer`، `Lead`، `Property`، `Deal`، فعالیت/پیگیری، matching AI، اعلان‌های داخلی کارکنان. مشتری نهایی (`Customer`) با کاربر سیستم (`User`) یکی نیست.

**استک مرتبط با سئو:** Frontend = Next.js App Router، `lang="fa"`، `dir="rtl"`، فونت Vazirmatn؛ محتوای لندینگ از API `GET /api/v1/landing` و پیش‌فرض `Frontend/src/lib/default-landing.ts` / `Backend/internal/landing`؛ پروفایل آژانس از `DEFAULT_AGENCY` و ماژول agency.

**سطوح عمومی فعلی (Grounded):**

| مسیر | نقش | وضعیت SEO امروز |
| --- | --- | --- |
| `/` | لندینگ CMS (هیرو، ویژه، دسته، مشاوران، FAQ، CTA) | `generateMetadata` از `LandingSeo` + OG اختیاری |
| `/about` | دربارهٔ برند | metadata ثابت با نام آژانس |
| `/listings` | فهرست فایل‌های ویژه‌ی انتخاب‌شده توسط مدیر + فیلتر query | **کلاینت‌محور** — بدون `generateMetadata` اختصاصی |
| `/listings/[id]` | جزئیات فایل ویژه‌ی عمومی (`publicId`، نه id داخلی CRM) | title/description/OG از featured item |
| `/tv` | تابلوی تلویزیون دفتر | عمداً `robots: noindex` |
| `/offline`، `/login` | PWA / ورود | ورود روی دامنهٔ عمومی به CRM ریدایرکت می‌شود |

**سطوح خصوصی (هرگز هدف سئو عمومی نیستند):** `(dashboard)/*` — داشبورد، املاک، مشتریان، لیدها، معاملات، نقشهٔ داخلی، گزارش، تنظیمات، پشتیبانی/دانشنامهٔ کارکنان، اعلان‌ها، چت، دستیار، بازاریابی SMS، و غیره. Nginx روی apex مسیرهای CRM را به `crm.amlakepaliz.ir` می‌فرستد.

**شکاف‌های فنی فعلی (ممیزی سریع):** بدون `app/robots.ts`، بدون `app/sitemap.ts`، بدون JSON-LD، بدون `metadataBase`/canonical/hreflang، بدون سیستم entity یکپارچه، بخش بلاگ در CMS هست ولی به‌صورت پیش‌فرض `sections.blog = false`.

---

## قبل از شروع باید تصمیم بگیری

| مورد | وضعیت / پیشنهاد برای AMLAK |
| --- | --- |
| نام رسمی فارسی | **املاک پالیز** (canonical) |
| نام انگلیسی | **PALIZ** / پیشنهاد نمایشی: Paliz Real Estate — فقط از `AgencyProfile.englishName` + `suffix` |
| نام جایگزین | فقط اگر کسب‌وکار تأیید کرد (مثلاً «پالیز»، غلط‌املاهای رایج) → `alternateName` |
| دامنهٔ ایندکس‌شونده | `https://amlakepaliz.ir` (apex). `www` → ۳۰۱ به apex (الان در Nginx هست) |
| دامنهٔ CRM | `https://crm.amlakepaliz.ir` — جدا؛ ایندکس نشود |
| تماس واقعی | منبع واحد: پروفایل آژانس (`phone`, `email`, `address`, …). پیش‌فرض seed: `021-91002030`، `info@paliz.ir`، سعادت‌آباد — **قبل از انتشار JSON-LD با دادهٔ واقعی تأیید کن** |
| sameAs | اینستاگرام / تلگرام / لینکدین فقط وقتی در agency پر شده؛ فیلد خالی را در اسکیما نگذار |
| مخاطب سئو | عموم مردم روی سایت؛ مشاوران فقط مصرف‌کنندهٔ CRM هستند (اعلان داخلی، SMS مشتری، دانشنامهٔ داخلی ≠ سئو) |
| سیاست ربات‌های AI | پیشنهاد: اجازهٔ خزیدن صفحات عمومی؛ مسدود کردن مسیرهای CRM و API |
| تایید مالکیت | توکن Search Console / Bing از env؛ روی دامنهٔ `amlakepaliz.ir` |
| جملهٔ تعریف برند | فارسی (و در صورت نیاز انگلیسی کوتاه)؛ باید در لندینگ/`/about` دیده شود و با Organization یکی باشد |

---

## طرز استفاده

- فاز S0 را یک‌بار به `Frontend/AGENTS.md` یا `docs/` الصاق کن، سپس فازها را یکی‌یکی بفرست.
- هر فاز را با برچسب **[Grounded]** یا **[Aspirational]** بخوان؛ برای Aspirational اول سطح عمومی را بساز یا صریحاً به‌عنوان پیش‌نویس علامت بزن.
- منبع محتوا: CMS لندینگ (`LandingContent` / تنظیمات سایت در پنل) + پروفایل آژانس. فایل‌های CRM داخلی و دانشنامهٔ `/support` را برای سئو عمومی ایندکس نکن.
- بعد از انتشار، در Search Console فقط URLهای `amlakepaliz.ir` را Inspection کن — نه `crm.` و نه `api.`.
- هرگز از `.env` یا اسرار AI سایدکار در محتوای عمومی / اسکیما / گزارش‌های پابلیک استفاده نکن.

---

## فاز S0 — قوانین و منبع واحد هویت برند

```
SEO AND GEO RULES FOR AMLAK / PALIZ (append to Frontend/AGENTS.md or docs)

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
- Do not leak CRM property ObjectIds, customer PII, consultant private notes, or AI/.env secrets into public HTML, OG, or JSON-LD. Public listing ids use the landing publicId prefix pattern.
- Single source of truth for brand/contact: agency profile API + defaults in Frontend/src/lib/default-agency.ts (and backend agency seed). Landing SEO fields live in LandingSeo (title, description, keywords, ogImage) via CMS — extend, do not fork a second brand file without syncing.
- Suggested typed hub (new): Frontend/src/lib/seo/entity.ts reading agency + confirmed public URLs; components must not hard-code «املاک پالیز» once the hub exists.

PUBLIC SURFACES TODAY
/, /about, /listings, /listings/[id] (featured/publishToSite curated only), /tv (noindex).
Aspirational later: neighborhood hubs, full public catalog, blog/insight routes, legal pages.

WORKFLOW
Phase by phase: short plan → implement → lint/typecheck/build → report files, verify steps, acceptance, open questions. Do not start the next phase until accepted.
```

---

## فاز S1 — ممیزی وضعیت فعلی (قبل از هر تغییر)

**[Grounded]**

```
PHASE S1 - AUDIT AMLAK (report only, change nothing)

Scope hosts: https://amlakepaliz.ir (primary). Also record that crm.amlakepaliz.ir and api.amlakepaliz.ir must stay out of the public sitemap.

Write Frontend/scripts/seo-audit.ts (Playwright + fetch) OR a documented manual checklist under reports/ if Playwright is not yet wired. For each public URL:
- /, /about, /listings, sample /listings/[id] from current featured items, /tv, /offline, /login (expect redirect to CRM)
- HTTP status, redirect chain (www→apex, http→https, /login→crm, CRM path prefixes on apex→crm)
- title, meta description, lengths, duplicates
- canonical, hreflang (expect missing today), robots / X-Robots-Tag
- H1 count, outline, first 160 visible characters
- JSON-LD (expect none today)
- Open Graph / Twitter; OG image reachability (LandingSeo.ogImage, listing images)
- SSR vs client-only: especially /listings (client component) — flag thin or empty HTML for bots
- internal links among public pages; orphans; broken links
- robots.txt / sitemap.xml presence (expect missing app/robots.ts and app/sitemap.ts)
- brand scan: املاک پالیز، پالیز، PALIZ, Paliz, amlakepaliz
- bot UA parity: Googlebot, bingbot, GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot on / and one listing

Also list explicitly as NON-TARGETS (must be noindex or redirected): /dashboard, /properties, /customers, /deals, /leads, /users, /settings, /permissions, /reports, /follow-ups, /archive, /trash, /support, /map, /search, /admin, /notifications, /assistant, /chat, /marketing, /live-location, /activity-log, print routes, /tv.

Output reports/seo-before.md (prioritized) and reports/seo-todo.md (missing business facts: social URLs, founding year, exact commission policy wording, neighborhoods to emphasize).
NOTE: foreign-network reachability is a manual checklist item.

ACCEPTANCE
- Report names real AMLAK paths and domains; ends with decisions needed from the agency owner.
```

---

## فاز S2 — متادیتا، canonical و ایندکس‌پذیری

**[Grounded]** برای `/`، `/about`، `/listings/[id]`، قوانین noindex.  
**[Aspirational]** برای hreflang چندزبانه (سایت فعلاً فقط fa است)، صفحات محله، بلاگ.

```
PHASE S2 - METADATA SYSTEM (AMLAK)

1. Add metadataBase = https://amlakepaliz.ir. Create Frontend/src/lib/seo/metadata.ts used by public routes via generateMetadata.
   Fields: title, description, canonical (absolute, self), openGraph (locale fa_IR, siteName از agency.name, url, images), twitter summary_large_image, robots.
   Do NOT invent en locale pages. If only fa exists, skip hreflang or set a single fa + x-default to the same URL — do not fabricate /en.

2. Lengths: title ≤ 60 chars, description 140–160, unique per URL. Prefer LandingSeo overrides from CMS for home; about/listing templates as fallbacks.

3. Home (from LandingSeo / defaults — tune, do not blindly keep seed if business changes):
   fa title pattern: املاک پالیز | خرید، فروش و اجاره املاک
   fa description: جستجو و معرفی فایل‌های تأییدشده، مشاوران متخصص و مسیر شفاف معامله در املاک پالیز.
   Keep keywords aligned with real intents: خرید خانه، اجاره آپارتمان، رهن، ویلا، مشاور املاک، پالیز — no stuffing.

4. /about: `درباره ما | املاک پالیز` + tagline از agency.

5. /listings [Grounded fix]: convert to a server wrapper + client results (or generateMetadata in a server parent) so bots get:
   title: املاک ویژه | املاک پالیز
   description: فهرست فایل‌های ویژهٔ منتشرشده روی سایت آژانس…
   Canonical for filtered URLs: strip query noise → canonicalize to /listings (filters are UX, not indexable facets) unless you later add dedicated neighborhood landings.

6. /listings/[id]:
   title: `{property.title} | املاک پالیز`
   description: `{type} {status/deal} در {place} — {price}` از کارت عمومی؛ OG image از تصویر عمومی.
   Never put CRM-only fields (owner mobile, national id, internal notes) in metadata.

7. Indexing rules:
   - index,follow: /, /about, /listings, /listings/[id] when listing is publicly resolvable
   - noindex,nofollow: /tv, /offline, /not-found, entire CRM host, /api/*, print routes, draft/unpublished
   - Soft-404: unknown listing id → real 404

8. Verification: metadata.verification from env (GOOGLE_SITE_VERIFICATION, BING_SITE_VERIFICATION) on the public layout only.

ACCEPTANCE
- Unique titles/descriptions on public URLs; absolute canonicals; CRM and /tv remain noindex; audit shows no critical metadata issues on grounded routes.
```

---

## فاز S3 — دادهٔ ساختاریافته (JSON-LD)

**[Grounded]** Organization، WebSite، WebPage، BreadcrumbList، RealEstateListing/Offer روی جزئیات عمومی، FAQPage وقتی FAQ روی `/` دیده می‌شود.  
**[Aspirational]** Article/BlogPosting، CollectionPage برای محله‌ها، AggregateRating فقط با دادهٔ واقعی عمومی.

```
PHASE S3 - STRUCTURED DATA (AMLAK)

Build Frontend/src/lib/seo/jsonld.ts + server <JsonLd> (escaped, no client-only injection).

STABLE @id EXAMPLES
- https://amlakepaliz.ir/#organization
- https://amlakepaliz.ir/#website

NODES
1. RealEstateAgent or Organization (choose one primary type; RealEstateAgent is appropriate for an agency):
   name, alternateName, url, logo ImageObject, description (= confirmed definition sentence),
   telephone/email/address ONLY from agency profile when non-empty,
   areaServed (e.g. Tehran / neighborhoods the agency actually serves — confirm),
   sameAs[] only filled socials, knowsAbout: خرید ملک، فروش ملک، رهن و اجاره، پیش‌فروش، مشارکت در ساخت، آپارتمان، ویلا، …

2. WebSite: url, name, inLanguage: fa-IR, publisher → Organization @id.
   Optional SearchAction pointing to https://amlakepaliz.ir/listings?… ONLY if the URL pattern is stable and returns SSR results.

3. WebPage on /, /about, /listings, /listings/[id] with isPartOf, breadcrumb, inLanguage.

4. BreadcrumbList matching visible crumbs (Home → Listings → Property).

5. For each public listing detail that is server-rendered:
   Prefer schema.org RealEstateListing (or Product/Offer pattern if RealEstateListing support is weak in tooling — document choice).
   Include: name, description, url, image[], address/area (public place string only), floorSize if shown, numberOfRooms if shown,
   offers: price/priceCurrency (IRR) ONLY if the public card shows a parseable price — never invent.
   category/deal: map visible فروش | پیش‌فروش | رهن‌اجاره | مشارکت.
   property types aligned with domain enums when shown: APARTMENT, HOUSE, VILLA, OFFICE, SHOP, LAND, OLD_BUILDING, …

6. FAQPage on home ONLY for FAQ items actually rendered from LandingContent.faq.items.
   Re-audit copy that claims mobile apps / 24-7 support / «هزاران ملک» — if not true, edit CMS before schema.

RULES
- No Review/AggregateRating unless real, first-party, visible, and policy-approved (seed testimonials are marketing copy — do NOT turn into AggregateRating by default).
- Never emit schema for CRM deals/leads/customers.
- Validate with schema-dts or zod at build time for helper outputs.

ACCEPTANCE
- Rich Results Test / Schema validator clean on /, /about, one /listings/[id]; each @id unique; values match visible Persian copy.
```

---

## فاز S4 — خزش، ایندکس و sitemap

**[Grounded]**

```
PHASE S4 - CRAWLING AND INDEXING (AMLAK)

1. Frontend/src/app/robots.ts
   - Host awareness: on public marketing responses, Allow: /, /about, /listings
   - Disallow: /dashboard, /properties, /customers, /deals, /leads, /users, /settings, /permissions,
     /reports, /follow-ups, /archive, /trash, /support, /map, /search, /admin, /notifications,
     /assistant, /chat, /marketing, /live-location, /activity-log, /api, /tv, /offline, print paths
   - Sitemap: https://amlakepaliz.ir/sitemap.xml
   - Flag AI_CRAWLERS (default allow) for GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot on public content only
   - Document that crm.amlakepaliz.ir should serve robots Disallow: / (nginx or Next branch)

2. Frontend/src/app/sitemap.ts
   Include: /, /about, /listings, every currently public featured listing detail URL
   lastModified from landing/property updated timestamps when available
   Exclude: drafts, unpublished, CRM, /tv, sold-out-of-public-window listings (backend already has ~5-day sold public window — respect it)
   When featured set is large, split sitemaps

3. Real 404/410 for removed public listings; no soft-404 HTML 200.

4. Redirects already partially in nginx (www, CRM paths). Add app-level slug redirect map only if public ids change.

5. [Aspirational] IndexNow + RSS when a real public blog/insights route ships. Do not invent /insights/rss.xml while sections.blog is false and no article routes exist.

6. Ensure listing detail and home main content are in initial HTML (fix /listings client-only gap).

ACCEPTANCE
- robots.txt and sitemap.xml validate; 100% coverage of indexable public URLs; no CRM URLs in sitemap; AI bots get same 200 body size class as Googlebot on /.
```

---

## فاز S5 — ساختار محتوا برای موتورهای پاسخ‌گو (GEO)

**[Grounded]** برای لندینگ، درباره ما، FAQ، کارت ملک.  
**[Aspirational]** بلاگ، کیس‌استادی محله، صفحات قصد×محله.

```
PHASE S5 - CONTENT STRUCTURE FOR ANSWER ENGINES (AMLAK)

Do not rewrite the brand voice; draft copy with needs_business_confirmation in CMS notes / PR description; hide until confirmed.

1. Definition sentence (visible on / and /about, reused in Organization.description). Draft for confirmation:
   fa: املاک پالیز یک آژانس املاک در تهران است که خرید، فروش، رهن و اجاره و پیش‌فروش را با فایل‌های بررسی‌شده و مشاوران متخصص همراهی می‌کند.
   (Adjust city/scope if the agency serves beyond Tehran — do not invent.)

2. AnswerBlock near top of /about and optionally under home hero: 40–60 words — who you are, who you serve (خریدار/فروشنده/مستأجر/موجر), what is free vs commission (only confirmed policy).

3. Home outline (single H1): brand + primary intent; H2s mapped to existing sections when enabled:
   املاک ویژه، دسته‌بندی انواع ملک، مسیر معامله، مشاوران، FAQ، CTA.
   Disable or rewrite sections that overclaim vs product (blog teasers with picsum, app download, inflated stats).

4. Public listing detail outline: H1 = listing title; H2s = مشخصات، موقعیت (سطح عمومی)، قیمت/شرایط، گالری، تماس/درخواست مشاوره.
   Quotable factual sentences AI can cite (متراژ، خواب، محله، نوع معامله) must match the card.

5. FAQ: keep in LandingContent.faq; each answer 2–4 sentences, specific, no fake legal guarantees.
   Suggested grounded themes: چگونه فایل ویژه را ببینم؛ بازدید حضوری؛ کارمزد (تعرفهٔ واقعی)؛ ثبت فایل فروش/اجاره از طریق آژانس؛ محدودهٔ فعالیت.
   Remove or rewrite Qs about mobile apps until an app exists.

6. [Aspirational] Neighborhood / intent pages later, e.g. /listings/saadat-abad or /buy/apartment/tehran — only with unique SSR content, internal links from home, and RealEstateListing collections. Do not doorway-spam.

7. [Aspirational] Blog/insights when sections.blog is enabled AND real routes exist (not hash #blog only): TL;DR, dates, author, link back to relevant listing category or about.

8. Internal linking (grounded): Home ↔ About ↔ Listings ↔ Listing detail; footer/nav from CMS; descriptive anchors once per page («خرید آپارتمان در سعادت‌آباد» فقط اگر صفحه/فایل مرتبط هست).

9. Visible breadcrumbs on /listings and detail; meaningful alt text in Persian for property images.

ACCEPTANCE
- Confirmed definition on / and /about; FAQ visible + schema-ready; listing pages have one H1 and quotable specs; no unchecked superlatives in production.
```

---

## فاز S6 — اطلاعات تماس و نشانه‌های اعتماد

**[Grounded]**

```
PHASE S6 - CONTACT DATA AND TRUST (AMLAK)

1. Single source: AgencyProfile (API + default-agency.ts). Landing footer/about/contact blocks must read the same fields:
   phone, mobile, whatsapp, email, supportEmail, address, instagram, telegram, linkedin, website.
   Empty strings → hide the row (no «به‌زودی»).

2. Footer + /about show identical contact component. Use tel: and mailto:; keep Persian digit display consistent in UI if that is the design system norm, but schema uses normalized international/local forms consistently.

3. sameAs in footer equals entity.ts / JSON-LD.

4. Optional e-trust / enamad slot from settings — render nothing when unset; never hard-code a fake badge.

5. Add contactPoint to Organization JSON-LD only when phone or email exists.

6. Do not publish consultant personal mobiles from CRM onto the public site unless the landing agents section intentionally features them as public contacts.

ACCEPTANCE
- No placeholder contact copy on public pages; JSON-LD matches visible agency contact; CRM PII not leaked.
```

---

## فاز S7 — کیفیت فنی و عملکرد

**[Grounded]**

```
PHASE S7 - TECHNICAL QUALITY AND PERFORMANCE (public host)

Targets (mobile) on /, /about, /listings, one /listings/[id]:
- LCP < 2.5s, CLS < 0.1, INP < 200ms

AMLAK-specific notes:
- Hero and featured images: correct sizes, modern formats, explicit dimensions; priority only for home hero.
- Vazirmatn: keep primary weights preloaded (already in root layout); avoid pulling all extended weights on first paint.
- Landing motion (framer-motion): do not block main content SSR; decorative motion must not hide text from bots.
- PWA SW is Network-First for navigations — ensure it never serves a soft-404 shell for listing URLs to Googlebot.
- Caching: hashed /_next/static immutable (nginx already); HTML revalidate aligned with landing fetch (today revalidate ~60s).
- Measure TTFB for amlakepaliz.ir; CRM performance is out of SEO scope.

ACCEPTANCE
- Lighthouse mobile ≥ 90 performance and 100 SEO/best-practices on the four public URLs (or documented exceptions); results in reports/seo-after.md.
```

---

## فاز S8 — اندازه‌گیری و دیده شدن در AI

**[Grounded]** برای Search Console و چک‌لیست پرامپت‌ها.  
**[Aspirational]** کانال analytics اختصاصی AI اگر هنوز در محصول نیست؛ `/llms.txt`.

```
PHASE S8 - MEASUREMENT (AMLAK)

1. Verify Search Console + Bing on https://amlakepaliz.ir; submit sitemap; URL Inspection for /, /about, /listings, 5 listing URLs.
   Do not submit crm.amlakepaliz.ir as the primary property for marketing SEO.

2. Analytics: privacy-friendly. If/when referrer reporting exists in admin, classify AI assistants (chatgpt.com, perplexity.ai, gemini.google.com, copilot.microsoft.com, claude.ai) as channel ai-assistant. Aggregate only.

3. Create docs/ai-visibility-check.md with ~20 fixed Persian prompts, for example:
   - املاک پالیز
   - املاک پالیز سعادت آباد
   - خرید آپارتمان از املاک پالیز
   - رهن و اجاره با املاک پالیز
   - شماره تماس املاک پالیز
   - آدرس املاک پالیز
   - تفاوت املاک پالیز با مشاوران محلی [محله]
   - پیش‌فروش ملک تهران (generic — expect citation only if content supports)
   Template columns: assistant, date, prompt, mentioned?, linked?, accuracy notes. Run monthly by a human.

4. [Aspirational] /llms.txt on public host: agency definition, public URLs, contact, top featured listing links, FAQ summary. Build-time, exclude unpublished and any CRM data. Skip until entity hub exists.

ACCEPTANCE
- Consoles verified; checklist doc usable; no CRM URLs advertised to AI crawlers as marketing pages.
```

---

## فاز S9 — تست رگرسیون و گزارش نهایی

**[Grounded]**

```
PHASE S9 - REGRESSION TESTS AND FINAL REPORT (AMLAK)

CI checks (Playwright/Vitest) that fail on:
- missing/duplicate title or description on public routes; not exactly one H1 on /, /about, listing detail
- canonical not absolute/self for public pages
- JSON-LD parse/schema errors; Organization name ≠ agency.name; contact mismatch
- sitemap missing a currently public featured listing, or including /tv, /dashboard, crm host paths
- robots.txt allowing CRM prefixes on the public policy, or missing sitemap link
- brand spellings outside the confirmed entity list in public HTML/metadata/JSON-LD
- bot UA content-length collapse on / (e.g. empty shell)
- OG image 404 for home or listing

Re-run audit → reports/seo-after.md with before/after, remaining items, manual checklist
(Search Console, Rich Results on /, listing detail, foreign VPS reachability, first AI visibility run).

ACCEPTANCE
- CI green for grounded assertions; no critical public SEO issues; manual list assigned.
```

---

## پرامپت‌های کوتاه عملیاتی (کپی برای کارهای روزمره)

### T1 — عنوان و متای یک فایل عمومی

```
برای فایل عمومی /listings/[id] در سایت املاک پالیز (amlakepaliz.ir) یک title ≤60 و description 140–160 نویسه به فارسی بنویس.
ورودی‌ها: عنوان فایل، نوع ملک (آپارتمان/ویلا/…)، نوع معامله (فروش/پیش‌فروش/رهن‌اجاره/مشارکت)، محله، قیمت نمایشی، متراژ.
قواعد: بدون شماره مالک، بدون id داخلی CRM، بدون اغراق؛ برند در title به صورت «| املاک پالیز».
خروجی: title، description، og:title، پیشنهاد alt تصویر.
```

### T2 — FAQ قابل استناد

```
۳ تا ۵ پرسش‌وپاسخ فارسی برای بخش LandingContent.faq املاک پالیز بنویس که با محصول فعلی هم‌خوان باشد:
سایت عمومی + فایل‌های ویژه + مشاوران + تماس آژانس. هیچ ادعای اپلیکیشن موبایل، تعداد موجودی ساختگی، یا تضمین حقوقی مطلق ننویس.
هر پاسخ ۲–۴ جمله، قابل نقل‌قول برای چت‌بات‌ها، و آماده برای FAQPage JSON-LD.
```

### T3 — بریف محتوای صفحهٔ درباره ما

```
بریف یک صفحه‌ی /about برای املاک پالیز: H1، پاراگراف تعریف (۴۰–۶۰ کلمه)، ارزش‌ها بدون آمار جعلی، بلوک تماس از AgencyProfile، CTA به /listings.
زبان: فارسی رسمی شفاف. خروجی: ساختار هدینگ + کپی پیشنهادی با تگ needs_business_confirmation روی هر ادعای غیرقطعی.
```

### T4 — اسکیمای یک آگهی

```
با توجه به فیلدهای کارت عمومی (title, type, status/dealType, place, price, img, rooms/area اگر هست) یک JSON-LD حداقلی RealEstateListing + Offer پیشنهاد بده که فقط فیلدهای موجود را دارد.
url کانونیکال: https://amlakepaliz.ir/listings/{publicId}
اگر قیمت قابل parse نیست Offer را حذف کن. هیچ AggregateRatingای نساز.
```

### T5 — بریف [Aspirational] صفحهٔ محله

```
اگر بخواهیم صفحهٔ SSR برای محلهٔ «سعادت‌آباد» بسازیم: هدف جستجو، H1، AnswerBlock، فهرست لینک به فایل‌های ویژهٔ همان محله، FAQ محلی، داخلی‌لینک به / و /about، و هشدارهای thin-content.
هنوز در ریپو route محله نداریم — فقط بریف و پذیرش معیارها را بنویس، کد نزن مگر اینکه صریحاً خواسته شود.
```

---

## چک‌لیست قفل‌شدهٔ «انجام نده»

- ایندکس کردن `crm.amlakepaliz.ir` یا مسیرهای `(dashboard)`
- گذاشتن شماره/کدملی مشتری یا مالک در HTML عمومی
- استفاده از id داخلی Mongo/CRM به‌جای `publicId` در URL عمومی
- ساخت درگاه کلیدواژه (doorway) برای هر کوچه بدون محتوا
- تبدیل نظرات نمونهٔ لندینگ به ستارهٔ AggregateRating
- قاطی کردن دانشنامهٔ داخلی `/support` با بلاگ عمومی
- اعلان‌های کارکنان / SMS مشتری / security.Notifier را «کانال سئو» فرض کردن
- خواندن یا پابلیش کردن اسرار `AI/.env`

---

## نکات پایانی

- این پکیج تضمین رتبه نمی‌دهد؛ پایهٔ فنی و ساختار قابل‌استناد برای **سایت عمومی املاک پالیز** را درست می‌کند. رتبهٔ جستجوهای محله‌ای به محتوای منحصربه‌فرد و ذکر در منابع بیرونی وابسته است.
- موجودی قابل ایندکس امروز عمدتاً **فایل‌های ویژه‌ی منتشرشده** است، نه کل انبار CRM.
- بعد از هر انتشار، چند روز صبر کن و در Search Console فقط پوشش `amlakepaliz.ir` را چک کن.
- هر ادعای جدید در FAQ/هیرو/اسکیما قبل از تولید نیاز به تأیید مدیر آژانس دارد.
