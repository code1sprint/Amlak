# فاز S7 — کیفیت فنی و عملکرد (میزبان عمومی)

**وضعیت برچسب:** **[Grounded]**  
**تاریخ گزارش:** 2026-11-19  
**دامنهٔ کار:** ممیزی فنی/عملکرد روی `https://amlakepaliz.ir` و کد عمومی؛ بدون تغییر محصول، بدون commit، بدون secrets.  
**خارج از scope:** عملکرد CRM (`crm.amlakepaliz.ir`)، matching engine، FCM، websockets.

---

## ۱. عنوان فاز و Grounded vs Aspirational

| بخش | برچسب | توضیح |
| --- | --- | --- |
| اهداف Core Web Vitals موبایل روی `/`، `/about`، `/listings`، یک `/listings/[id]` | **[Grounded]** | قابل اندازه‌گیری روی میزبان عمومی |
| Hero/featured images، Vazirmatn preload، motion، PWA SW، کش nginx/HTML | **[Grounded]** | در کد و پروداکشن قابل تأیید |
| Lighthouse موبایل ≥ ۹۰ Performance و ۱۰۰ SEO/Best-practices → `reports/seo-after.md` | **[Grounded] پذیرش** — هنوز اجرا/ثبت نشده | خروجی پذیرش فاز؛ فایل `reports/seo-after.md` در ریپو نیست |
| بهینه‌سازی عمیق زیرساخت VPS / Cloudflare / TTFB جغرافیایی | **[Aspirational]/ops** | اندازه‌گیری TTFB لازم است؛ tuning عمیق زیرساخت خارج از فقط-فرانت |

**خروجی این فاز:** نقشهٔ شکاف‌های عملکردی Grounded + artifactهای اجرایی پیشنهادی (اینجا فقط مستند؛ روی کد اعمال نشده).

---

## ۲. آنچه در ریپو و پروداکشن تأیید شد

### ۲.۱ اهداف پذیرش (از پرامپت)

| متریک (موبایل) | هدف | وضعیت امروز |
| --- | --- | --- |
| LCP | < 2.5s | اندازه‌گیری Lighthouse ثبت‌شده نیست؛ TTFB خام از نقطهٔ تست ≈ 1.3–4.2s → احتمال نقض LCP بالاست |
| CLS | < 0.1 | تصاویر `<img>` بدون `width`/`height` روی hero/کارت‌ها → ریسک CLS |
| INP | < 200ms | اندازه‌گیری نشده؛ لندینگ پر از `framer-motion` + client islands |
| Lighthouse Perf ≥ 90 / SEO+BP = 100 | پذیرش | `reports/seo-after.md` وجود ندارد |

### ۲.۲ تصاویر Hero و Featured

| مورد | مسیر | یافته |
| --- | --- | --- |
| Hero background | `Frontend/src/components/landing/sections/hero.tsx` | `<img src={backgroundSrc} alt="">` — بدون `width`/`height`/`sizes`/`fetchPriority`/`priority`؛ فرمت seed: `/Images/939-1600x900.webp` (~147KB) |
| Preload زنده | HTML `/` روی `amlakepaliz.ir` | `<link rel="preload" as="image" href="/Images/939-1600x900.webp">` + دو کارت شناور `216`/`689` — خوب برای LCP تصویر، اما priority صریح Next/`fetchPriority` نیست |
| Featured cards | `mockup/property-card.tsx` + `featured-properties.tsx` | `<img>` خام + `loading={priority ? "eager" : "lazy"}`؛ `priority={i < 3}` برای سه کارت اول — خلاف یادداشت S7 («priority فقط برای home hero») |
| Listing detail gallery | `property-detail-view.tsx` | `motion.img` بدون ابعاد صریح؛ بدون `next/image` |
| Brand logo | `brand/brand-logo.tsx` | `next/image` با `width`/`height`؛ در `site-nav` با `priority` — رقابت bandwidth با LCP hero |
| `next.config.ts` `images` | remote `/uploads/**` + localPatterns | فرمت‌های AVIF/WebP صریح تنظیم نشده؛ اکثر تصاویر لندینگ اصلاً از `next/image` عبور نمی‌کنند → بدون resize/CDN optimization خودکار |

**جمع‌بندی تصاویر:** seedها WebP مدرن دارند؛ ابعاد intrinsic در DOM نیست؛ priority به‌اشتباه روی کارت‌ها/لوگو پخش شده؛ hero `alt` خالی است (decorative با `aria` روی ظرف بهتر است، اما LCP element بدون ابعاد = CLS).

### ۲.۳ Vazirmatn

| مورد | مدرک | یافته |
| --- | --- | --- |
| Intent در کد | `Frontend/src/app/layout.tsx` | Core: 400/500/700 با `preload: true`؛ Extended: 100–300/600/800/900 با `preload: false` |
| CSS stack | `globals.css` `--font-sans` / `--font-heading` | هر دو `--font-vazirmatn` و `--font-vazirmatn-extended` |
| استفادهٔ وزن سنگین در first paint | `hero.tsx` `font-extrabold` روی `<h1>` | وزن ۸۰۰ → خانوادهٔ extended |
| **HTML زنده** | `https://amlakepaliz.ir/` | **۹ preload از نوع `font/ttf`** شامل Thin/ExtraLight/Light/SemiBold/ExtraBold/Black — خلاف intent کد؛ ~۱٫۵MB TTF در مسیر بحرانی |
| فرمت فایل | `Frontend/public/Fonts/*.ttf` | فقط TTF؛ WOFF2 در ریپو نیست |

**ریسک:** حتی اگر `preload: false` در سورس درست باشد، بیلد/دیپلوی فعلی همه وزن‌ها را preload می‌کند — بلوکر جدی Performance موبایل.

### ۲.۴ Motion (`framer-motion`) و SSR

| مورد | مدرک | یافته |
| --- | --- | --- |
| لندینگ | تقریباً همهٔ `components/landing/**` | `"use client"` |
| محتوای اولیه | `LandingContentProvider` | SSR با `DEFAULT_LANDING`؛ fetch واقعی در `useEffect` |
| H1 زنده | HTML `/` | `<h1 … style="opacity:0;filter:blur(10px);transform:translateY(24px)">` — متن در DOM هست ولی برای ربات/کاربر بدون JS «پنهان» است |
| Nav | همان HTML | `header … style="opacity:0;transform:translateY(-80px)"` |
| `Reveal` / `StaggerItem` | `motion/primitives.tsx` | `initial.opacity: 0` (+ blur اختیاری) |

**نتیجه نسبت به S7:** motion تزئینی **محتوای اصلی را در HTML اولیه با opacity/blur صفر می‌کند** — با عبارت پرامپت «decorative motion must not hide text from bots» ناسازگار است. Google اغلب متن را می‌خواند، اما این الگو برای GEO/ربات‌های ساده‌تر و برای CWV (تاخیر paint معنادار) مضر است.

### ۲.۵ PWA Service Worker و soft-404

| مورد | مسیر | یافته |
| --- | --- | --- |
| ثبت | `service-worker-register.tsx` → `/sw.js` (فقط production) | فعال |
| استراتژی navigate | `Frontend/public/sw.js` | **NetworkFirst** برای `request.mode === "navigate"`؛ fallback کش → سپس `/offline` |
| استاتیک | همان | CacheFirst برای `/_next/static/`، `/Fonts/`، `/Images/`، webp/png/… |
| RSC / API | همان | NetworkOnly (`_rsc`، header `RSC`، `/api/`، `/uploads/`) |
| no-cache SW | `next.config.ts` + `deploy/nginx/conf.d/amlak.conf` | `sw.js` / `manifest.webmanifest` → `no-store` — تأیید زنده: `cache-control: no-cache, no-store, must-revalidate` |
| ریسک soft-404 برای listing | `listings/[id]/page.tsx` + `PropertyDetailView` | صفحهٔ سرور فقط shell کلاینت رندر می‌کند؛ با `loading===true` → `ListingSkeleton`؛ بعد از fetch اگر نبود → `ListingNotFound` با HTTP همچنان ۲۰۰. Googlebot آنلاین معمولاً NetworkFirst می‌گیرد، اما **HTML اولیه = اسکلتون/پوسته** — همان «soft-404 shell» که S7/S9 هشدار می‌دهند. SW در آفلاین می‌تواند `/offline` را برای URL فایل سرو کند. |

### ۲.۶ Caching

| لایه | مدرک | یافته |
| --- | --- | --- |
| `/_next/static/` | nginx `amlak.conf` | `Cache-Control: public, max-age=31536000, immutable` — تأیید زنده روی chunk CSS |
| HTML `/` | پاسخ زنده | `cache-control: s-maxage=60, stale-while-revalidate=31535940`؛ `x-nextjs-cache: HIT`؛ `x-nextjs-prerender: 1` |
| Fetch لندینگ | `app/page.tsx`، `listings/[id]/page.tsx` | `next: { revalidate: 60 }` — هم‌تراز پرامپت (~60s) |
| Cloudflare | هدرها | `server: cloudflare`؛ HTML `cf-cache-status: DYNAMIC` |

### ۲.۷ TTFB (نمونهٔ نقطه‌ای — 2026-11-19)

اندازه‌گیری از محیط agent (نه lab موبایل ایران). فقط برای سیگنال؛ تکرار با PageSpeed/CrUX لازم است.

| URL | TTFB تقریبی (s) | HTTP |
| --- | --- | --- |
| `https://amlakepaliz.ir/` | ~4.1 | 200 |
| `https://amlakepaliz.ir/about` | ~1.3–3.5 | 200 |
| `https://amlakepaliz.ir/listings` | ~2.7–3.5 | 200 |

اگر TTFB اغلب > ~1.5–2s باشد، رسیدن به LCP < 2.5s روی موبایل 4G بسیار سخت است — حتی با تصاویر بهینه.

### ۲.۸ مسیرهای هدف S7 در کد

| مسیر | رندر محتوا | پیامد عملکرد/سئو |
| --- | --- | --- |
| `/` | Client view + DEFAULT_LANDING در SSR | متن هست ولی motion-hidden؛ فونت‌های سنگین |
| `/about` | Client `about-page-view` | مشابه؛ تصویر پس‌زمینه `<img>` |
| `/listings` | کل صفحه `"use client"` | بدون RSC HTML غنی برای نتایج |
| `/listings/[id]` | metadata سرور + body کلاینت | اسکلتون در HTML اولیه |

---

## ۳. خروجی‌های مشخص / Artifactهای پیشنهادی فاز S7

> این‌ها قرارداد اجرایی Grounded هستند؛ در این فاز فقط مستند شده‌اند (کد عوض نشده).

### ۳.۱ قرارداد تصاویر عمومی (LCP/CLS)

```
PUBLIC IMAGE CONTRACT (amlakepaliz.ir)
======================================
LCP candidate (/):
  - Element: hero background (content.hero.backgroundImage)
  - Use next/image OR explicit width/height + sizes on <img>
  - fetchPriority="high" / priority ONLY on this LCP image
  - Modern format (WebP/AVIF); max display width ~1280–1600px
  - Meaningful alt OR role="presentation" if purely decorative

Featured / listing cards:
  - loading="lazy" (no priority/eager on first N cards)
  - aspect-ratio box already present (aspect-[4/3]) — add width/height or fill+sizes
  - Prefer next/image for /uploads and static /Images

Listing detail:
  - First gallery image: fetchPriority high only on that page’s LCP
  - Reserve space to avoid CLS when gallery swaps
```

### ۳.۲ قرارداد فونت (first paint)

```
VAZIRMATN FIRST-PAINT CONTRACT
==============================
Preload ONLY: 400, 500, 700 (layout.tsx intent)
Do NOT preload: 100,200,300,600,800,900
Above-the-fold landing type:
  - Prefer font-bold (700) for H1 instead of font-extrabold/black
  - Avoid font-light/semibold on hero until after paint
Ship WOFF2 (subset fa if possible) via next/font; drop TTF from critical path
VERIFY in production HTML that <link rel="preload" as="font"> count ≤ 3
```

### ۳.۳ قرارداد Motion × ربات‌ها

```
MOTION / SSR CONTRACT
=====================
- Critical text (H1, subtitle, primary CTA labels) must render visible in SSR HTML
  (no inline opacity:0 / blur on first paint for those nodes)
- Prefer CSS @media (prefers-reduced-motion) + animate only after hydration
  OR initial={false} / useReducedMotion defaults that keep opacity:1 for SSR
- Decorative Aurora/CursorGlow may stay client-only (aria-hidden)
- Listing detail: server-render ListingBody fields from fetchLanding() —
  never ship ListingSkeleton as the only bot-visible body for a public URL
```

### ۳.۴ قرارداد SW × URLهای فایل

```
SW × LISTING URLS
=================
- NetworkFirst for navigate: KEEP
- Offline fallback /offline MUST NOT be treated as success for crawlers
  (crawlers are online — OK today)
- Do not cache soft shells: consider excluding /listings/* from RUNTIME_CACHE
  put(), or only cache when response includes a stable marker
  (e.g. data-listing-id on <main>)
- Prefer HTTP 404 (or soft-404 signal) for unknown publicId after server resolve —
  avoid 200 + «این ملک در دسترس نیست» بدون نشانه‌گذاری واضح برای ربات‌ها
```

### ۳.۵ چک‌لیست اندازه‌گیری پذیرش

```
MEASUREMENT CHECKLIST → reports/seo-after.md
============================================
Tooling: PageSpeed Insights (mobile) + Lighthouse CI optional
URLs:
  1. https://amlakepaliz.ir/
  2. https://amlakepaliz.ir/about
  3. https://amlakepaliz.ir/listings
  4. https://amlakepaliz.ir/listings/{one live publicId}

Record per URL: LCP, CLS, INP (or TBT proxy), TTFB, Performance, SEO, Best Practices
Pass: Perf ≥ 90 AND SEO=100 AND BP=100 OR document exception with owner sign-off
Also note: foreign VPS / Cloudflare path (پرامپت S9)
```

### ۳.۶ ماتریس شکاف → اقدام (خلاصهٔ اجرایی)

| ID | شکاف | شدت | اقدام پیشنهادی |
| --- | --- | --- | --- |
| S7-01 | ۹ فونت TTF preload در پروداکشن | بحرانی | رفع preload extended؛ H1→700؛ WOFF2؛ تأیید HTML |
| S7-02 | TTFB بالا روی apex | بحرانی | اندازه‌گیری از ایران + بررسی origin cold start / CF |
| S7-03 | H1/متن با opacity:0 در SSR | بالا | تغییر initial motion برای متن حیاتی |
| S7-04 | Listing detail = اسکلتون SSR | بالا | SSR داده از `fetchLanding` در page |
| S7-05 | `<img>` بدون ابعاد / بدون next/image | بالا | قرارداد ۳٫۱ |
| S7-06 | priority روی ۳ کارت + لوگو | متوسط | فقط LCP hero |
| S7-07 | SW ممکن است پوسته/آفلاین را با URL فایل ربط دهد | متوسط | استثناء cache برای `/listings/*` |
| S7-08 | نبود `reports/seo-after.md` | پذیرش | اجرای Lighthouse پس از اصلاحات |

---

## ۴. شکاف‌ها / ریسک‌ها / سؤالات باز

1. **چرا پروداکشن ۹ وزن را preload می‌کند** در حالی که `layout.tsx` برای extended `preload: false` دارد؟ آیا دیپلوی عقب است یا رفتار `next/font` با دو `localFont` روی `<html className>`؟
2. **بودجهٔ LCP واقعی در CrUX ایران** چیست؟ TTFB نقطه‌ای از خارج کشور ممکن است بدتر/بهتر از کاربر تهرانی باشد.
3. آیا **hero image** همیشه WebP استاتیک است یا CMS می‌تواند JPEG بزرگ از `/uploads` بگذارد؟ (مسیر `resolveMediaUrl`)
4. برای listingهای حذف‌شده: **۴۰۴ واقعی** مطلوب‌تر است یا ۲۰۰ + `noindex`؟ (تأثیر soft-404 در Search Console)
5. آیا باید `framer-motion` را از مسیر critical لندینگ جدا کرد (dynamic import) تا INP/TBT پایین بیاید؟
6. عملکرد CRM عمداً خارج است — مطمئن شوید اندازه‌گیری‌ها فقط روی apex است نه `crm.`.

---

## ۵. اقدامات بعدی پیشنهادی (به‌ترتیب)

1. **تأیید فوری HTML پروداکشن:** تعداد `rel=preload as=font` باید ≤ ۳؛ اگر ۹ است، hotfix فونت قبل از هر Lighthouse رسمی.
2. **اصلاح first-paint type:** H1/hero از `font-extrabold`/`font-black` به `font-bold` (۷۰۰)؛ حذف preload وزن‌های extended؛ ترجیحاً WOFF2.
3. **قابل‌رؤیت کردن متن SSR:** برداشتن `opacity:0`/`blur` از H1 و زیرعنوان در initial؛ motion بعد از mount.
4. **SSR برای `/listings/[id]`:** resolve `featured.items` در Server Component؛ رندر محتوا یا ۴۰۴؛ اسکلتون فقط برای enhancement کلاینت.
5. **قرارداد تصویر:** `next/image` یا ابعاد صریح؛ `fetchPriority` فقط روی LCP؛ برداشتن `priority` از کارت‌های featured و بازنگری لوگو.
6. **سفت‌کردن SW:** عدم `cache.put` برای navigateهای `/listings/*` بدون محتوای قطعی؛ اطمینان که `/offline` به Googlebot سرو نمی‌شود (امروز NetworkFirst آنلاین کافی است).
7. **اندازه‌گیری:** PSI موبایل روی ۴ URL → نوشتن `reports/seo-after.md` با اعداد و استثناهای مستند.
8. پس از سبز شدن پذیرش S7: ادامهٔ زنجیرهٔ فازها (S8 اندازه‌گیری/AI visibility؛ S9 رگرسیون CI شامل «bot UA content-length collapse»).

---

## Acceptance (S7)

- [x] اهداف CWV و نکات AMLAK-specific از پرامپت به ریپو/پروداکشن map شد  
- [x] وضعیت تصاویر، فونت، motion، SW، کش، TTFB نمونه‌ای مستند شد  
- [x] Artifactهای قراردادی (تصویر/فونت/motion/SW/اندازه‌گیری) نوشته شد  
- [ ] Lighthouse موبایل ≥ ۹۰ / SEO+BP = ۱۰۰ روی ۴ URL — **انجام نشده** (نیاز به اصلاحات + `reports/seo-after.md`)  
- [x] هیچ تغییر خارج از `docs/seo-geo/phase-S7.md`، هیچ commit، هیچ دست‌زدن به secrets/.env  

**فاز بعدی پس از پذیرش و بستن شکاف‌های بحرانی S7-01…04:** اجرای اندازه‌گیری پذیرش → سپس S8 (Search Console / AI visibility) طبق برنامهٔ کلی.
