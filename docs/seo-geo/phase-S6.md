# فاز S6 — اطلاعات تماس و نشانه‌های اعتماد

**وضعیت برچسب:** **[Grounded]**  
**تاریخ گزارش:** 2026-11-19  
**دامنهٔ کار:** ممیزی + پیشنهاد artifact برای تماس/اعتماد روی سایت عمومی؛ بدون تغییر کد محصول، بدون commit، بدون دست‌زدن به phaseهای دیگر یا اسرار.

---

## ۱. عنوان فاز و Grounded vs Aspirational

| بخش | برچسب | توضیح |
| --- | --- | --- |
| منبع واحد `AgencyProfile` (API + `default-agency.ts` + seed بک‌اند) | **[Grounded]** | فیلدها و seed هم‌نام‌اند؛ footer/`/about` از `useAgency()` می‌خوانند |
| مخفی‌کردن ردیف خالی؛ بدون «به‌زودی» روی سطح عمومی | **[Grounded] ناقص** | ردیف‌های خالی در بسیاری جاها حذف می‌شوند، ولی دو placeholder فارسی هنوز render می‌شوند |
| کامپوننت تماس یکسان footer + `/about` با `tel:` / `mailto:` | **[Grounded] ناقص** | منطق تکراری است؛ about لینک دارد، footer فقط متن دارد |
| `sameAs` هم‌تراز `entity.ts` / JSON-LD | **[Grounded] مسدود** | نه `Frontend/src/lib/seo/entity.ts` وجود دارد، نه هیچ `application/ld+json` |
| `contactPoint` روی Organization فقط وقتی phone/email هست | **[Grounded] مسدود** | وابسته به JSON-LD (فاز S3) که هنوز در ریپو نیست |
| اسلات اختیاری e-trust / enamad از settings | **[Grounded] پیشنهاد پیاده‌سازی** | فیلد/اسلات وجود ندارد؛ فعلاً بج جعلی هم hard-code نشده (خوب) |
| عدم نشت موبایل شخصی مشاور CRM به سایت مگر بخش agents عمدی | **[Grounded] ریسک آگاهانه** | `resolve_agents.go` فیلد `User.Phone` را برای `userIds` انتخاب‌شده پابلیش می‌کند |

**خروجی این فاز:** گزارش شکاف‌ها + artifactهای پیشنهادی (کامپوننت مشترک، نرمال‌سازی schema، قرارداد enamad، قواعد PII) فقط داخل `docs/seo-geo/`.

---

## ۲. آنچه در ریپو تأیید شد

### ۲.۱ منبع واحد تماس — `AgencyProfile`

| لایه | مسیر | وضعیت |
| --- | --- | --- |
| TypeScript | `Frontend/src/types/index.ts` → `AgencyProfile` | فیلدها: `phone`, `mobile`, `whatsapp`, `email`, `supportEmail`, `address`, `website`, `instagram`, `telegram`, `linkedin` |
| Seed فرانت | `Frontend/src/lib/default-agency.ts` → `DEFAULT_AGENCY` | `phone=021-91002030`, `email`/`supportEmail=info@paliz.ir`, `address=سعادت‌آباد…`؛ social/`mobile`/`whatsapp`/`website` خالی |
| Seed بک‌اند | `Backend/internal/agency/entity.go` → `DefaultPaliz()` | هم‌تراز seed فرانت |
| DTO/API | `Backend/internal/agency/dto.go` + `GET/PATCH /api/v1/agency` | JSON keys camelCase مطابق فرانت؛ `auth: false` برای خواندن عمومی |
| ادیتور CRM | `Frontend/src/modules/settings/agency-identity-form.tsx` | همهٔ فیلدهای تماس/social قابل ویرایش |
| مصرف کلاینت | `AgencyProvider` (`components/agency-provider.tsx`) | قبل از fetch = `DEFAULT_AGENCY`؛ شکست API → همان default |
| مصرف SSR metadata | `fetchAgencyForMetadata` در `lib/agency-icons.ts` | برای layout؛ جدا از بلوک تماس UI |

**نتیجهٔ بند ۱ پرامپت:** SoT تماس از نظر مدل داده **موجود و هم‌تراز** است. مشکل اصلی مصرف UI/schema است، نه نبود فیلد.

### ۲.۲ Footer و `/about` — مصرف فیلدها

#### `SiteFooter` — `Frontend/src/components/landing/sections/footer.tsx`

| رفتار | یافته |
| --- | --- |
| منبع | `useAgency()` ✓ |
| ردیف‌های تماس | فقط `address`, `phone`, `supportEmail \|\| email` — **بدون** `mobile`، **بدون** `linkedin` در socials |
| خالی → مخفی | هر ردیف جداگانه با spread شرطی ✓ |
| `tel:` / `mailto:` | **ندارد** — فقط `<li>` متنی |
| Social | `instagram`, `whatsapp` (با `wa.me`)، `telegram`, `website` |
| وقتی هیچ social نیست | `<p>به‌زودی</p>` — **نقض ACCEPTANCE** («No placeholder contact copy») |
| `sameAs` | آرایهٔ صریح/`JSON-LD` نیست؛ فقط آیکون‌های `<a>` |

#### `ContactSection` در `/about` — `Frontend/src/components/landing/about-page-view.tsx`

| رفتار | یافته |
| --- | --- |
| منبع | `useAgency()` ✓ |
| ردیف‌ها | `address`, `phone` (+ `tel:`)، `supportEmail \|\| email` (+ `mailto:`) |
| خالی → مخفی | هر ردیف null-filter ✓ |
| وقتی همه خالی | «اطلاعات تماس به‌زودی تکمیل می‌شود.» — **نقض ACCEPTANCE** |
| Social / whatsapp / mobile / linkedin | در این بلوک نیست |
| اشتراک با footer | **کامپوننت مشترک نیست** — منطق duplicate |

با seed فعلی (phone/email/address پر)، روی `/about` و footer ردیف تماس واقعی دیده می‌شود؛ ولی ستون social footer با seed خالی همیشه «به‌زودی» نشان می‌دهد.

### ۲.۳ سایر سطوح عمومی مرتبط با تماس

| سطح | فایل | رفتار |
| --- | --- | --- |
| جزئیات آگهی | `property-detail-view.tsx` | CTA تماس از `agency.phone \|\| agency.mobile` با `tel:`؛ واتساپ فقط اگر `agency.whatsapp` پر باشد |
| بخش مشاوران لندینگ | `sections/agents.tsx` | دکمهٔ تماس: ابتدا `LandingAgent.phone`، وگرنه `agency.mobile \|\| agency.phone` |
| پیش‌نمایش تیم در about | `TeamPreview` | **شماره نشان نمی‌دهد** (فقط نام/نقش/امتیاز) |
| ثابت کهنه | `content.ts` → `CONTACT_INFO` | از `DEFAULT_AGENCY`؛ **مصرف‌کننده‌ای در ریپو ندارد** (dead export) |

### ۲.۴ JSON-LD / `entity.ts` / `sameAs` / `contactPoint`

| artifact مورد نیاز S6 | وضعیت ریپو |
| --- | --- |
| `Frontend/src/lib/seo/entity.ts` | **وجود ندارد** (جستجوی `lib/seo` خالی) |
| `application/ld+json` / Organization / LocalBusiness | **هیچ** در `Frontend/src` |
| `sameAs` ساختاریافته | **وجود ندارد** |
| `contactPoint` | **وجود ندارد** |

تا وقتی S3 hub/اسکیما ساخته نشود، بندهای ۳ و ۵ S6 قابل بستن کامل نیستند؛ ولی قرارداد خروجی آن‌ها در بخش ۳ همین سند آمده است.

### ۲.۵ e-trust / enamad

- هیچ فیلد `enamad` / `eTrust` / `trustBadgeUrl` در `AgencyProfile` یا landing settings نیست.
- هیچ بج اعتماد hard-codeشده در footer/about یافت نشد (مطابق «never hard-code a fake badge»).
- اسلات اختیاری settings هنوز پیاده نشده.

### ۲.۶ موبایل/تلفن مشاوران CRM روی سایت عمومی

```
Backend/internal/landing/resolve_agents.go → userToAgentItem
  Phone: u.Phone   // از CRM User
LandingAgents.userIds  // انتخاب عمدی در CMS (landing-agent-picker)
```

- پابلیش فقط برای کاربرانی که مدیر در `agents.userIds` گذاشته — پس «بخش agents عمداً عمومی» است.
- ریسک: اگر `User.Phone` موبایل شخصی باشد و مشاور نداند روی سایت می‌آید، نقض روح بند ۶ است حتی اگر از نظر کد «عمدی» باشد.
- `AgentsSection` لینک `tel:` می‌سازد؛ شماره به‌صورت متن جدا در کارت نمایش داده نمی‌شود، ولی در `href` و احتمالاً payload JSON لندینگ هست.

### ۲.۷ نمایش رقم و نرمال‌سازی

- `toFa` فقط برای **اعداد** (امتیاز، متراژ، …) است؛ رشته‌های `phone`/`email` همان‌طور که در agency ذخیره شده‌اند نشان داده می‌شوند (مثلاً `021-91002030` لاتین).
- برای `tel:` / `wa.me` رقم‌ها با `replace(/[^\d+]/g, "")` / `\D` نرمال می‌شوند — الگوی درست برای href.
- پرامپت: UI می‌تواند نمایش فارسی داشته باشد؛ schema باید فرم پایدار بین‌المللی/محلی داشته باشد — امروز schema اصلاً نیست.

---

## ۳. Artifactهای مشخص فاز S6

### ۳.۱ ماتریس فیلد × سطح عمومی (وضعیت امروز)

| فیلد AgencyProfile | Footer تماس | Footer social | About `#contact` | Listing CTA | Agents fallback | JSON-LD امروز |
| --- | --- | --- | --- | --- | --- | --- |
| `phone` | متن | — | `tel:` | `tel:` (اولویت) | fallback | — |
| `mobile` | — | — | — | fallback بعد phone | اولویت قبل phone | — |
| `whatsapp` | — | `wa.me`/URL | — | CTA اگر پر | — | — |
| `email` | اگر support خالی | — | `mailto:` (fallback) | — | — | — |
| `supportEmail` | اولویت | — | اولویت | — | — | — |
| `address` | متن | — | متن (بدون نقشه) | — | — | — |
| `instagram` | — | لینک | — | — | — | — |
| `telegram` | — | لینک | — | — | — | — |
| `linkedin` | — | **غایب** | — | — | — | — |
| `website` | — | لینک | — | — | — | — |

### ۳.۲ قرارداد پیشنهادی — کامپوننت مشترک تماس (پیاده‌سازی بعدی)

مسیر پیشنهادی: `Frontend/src/components/landing/agency-contact.tsx` (یا زیر `lib/seo` بعد از hub).

```ts
// پیشنهادی — هنوز در ریپو اعمال نشده
export type AgencyContactFields = Pick<
  AgencyProfile,
  | "phone"
  | "mobile"
  | "whatsapp"
  | "email"
  | "supportEmail"
  | "address"
  | "instagram"
  | "telegram"
  | "linkedin"
  | "website"
>;

/** ردیف خالی → null؛ هرگز متن «به‌زودی» برنگردان */
export function buildAgencyContactRows(a: AgencyContactFields): ContactRow[];

/** فقط URLهای غیرخالی؛ ترتیب پایدار برای sameAs */
export function buildAgencySameAs(a: AgencyContactFields): string[];

/** برای Organization JSON-LD — فقط اگر phone یا email موجود باشد */
export function buildOrganizationContactPoint(a: AgencyContactFields): object | undefined;
```

قواعد UI:

1. Footer و `ContactSection` هر دو همین helper را مصرف کنند (ظاهر می‌تواند متفاوت باشد؛ داده یکی).
2. Phone/email همیشه با `tel:` / `mailto:` وقتی مقدار دارند.
3. اگر هیچ ردیف و هیچ social نبود → کل بلوک social/تماس را render نکن (نه placeholder).
4. عنوان «ما را دنبال کنید» فقط وقتی `buildAgencySameAs().length > 0`.

### ۳.۳ نرمال‌سازی برای schema (پیشنهاد)

| فیلد | نمایش UI (اختیاری) | مقدار schema |
| --- | --- | --- |
| تلفن ثابت تهران seed | همان `021-91002030` یا ارقام فارسی | `telephone: "+982191002030"` یا فرم محلی یکنواخت تأییدشده توسط آژانس |
| موبایل | نمایش ذخیره‌شده | E.164 اگر با `09…` شروع شود → `+98…` |
| واتساپ | لینک `wa.me` | در `sameAs` یا `ContactPoint` جدا؛ فقط اگر پر |
| ایمیل | همان | `email` روی Organization / ContactPoint |
| آدرس | فارسی مرئی | `PostalAddress` فقط وقتی صفحه آدرس را نشان می‌دهد (اصل S0: fact visible) |

**قبل از پابلیش JSON-LD:** مالک آژانس باید تأیید کند شماره/ایمیل/آدرس seed واقعی‌اند (یادآوری پرامپت اصلی).

### ۳.۴ `sameAs` — قرارداد هم‌ترازی footer ↔ entity ↔ JSON-LD

```
sameAs = filter non-empty:
  agency.instagram
  agency.telegram
  agency.linkedin
  agency.website   // فقط اگر URL عمومی برند باشد، نه crm.*
  // whatsapp: ترجیحاً ContactPoint یا لینک جدا؛ اگر در sameAs می‌آید باید URL مطلق پایدار باشد
```

امروز footer `linkedin` را اصلاً نشان نمی‌دهد → حتی بعد از پر شدن در settings، UI و schema از هم منحرف می‌شوند مگر اصلاح شود.

### ۳.۵ اسلات e-trust / enamad (پیشنهاد اسکیما؛ اختیاری)

```ts
// پیشنهاد گسترش AgencyProfile — فقط با تأیید محصول
enamadCode?: string;      // اسکریپت/شناسه؛ خالی = هیچ خروجی
enamadHref?: string;      // لینک اعتبارسنجی رسمی
```

رندر: اگر unset → `null`. هرگز تصویر/SVG جعلی در ریپو نگذار.

### ۳.۶ قواعد PII مشاور (بند ۶)

| مجاز | غیرمجاز |
| --- | --- |
| نمایش تماس برای `userIds` انتخاب‌شده در CMS لندینگ، با آگاهی که عمومی است | کشیدن خودکار همهٔ `User.Phone` بدون انتخاب |
| fallback دکمه به `agency.phone` / `agency.mobile` | پابلیش موبایل مشاور داخل JSON-LD Organization به‌جای آژانس |
| فیلد جدا `publicPhone` روی پروفایل مشاور (آینده) | کپی شماره مشتری/مالک از CRM به HTML عمومی |

پیشنهاد کوتاه برای بک‌اند (آینده): فقط وقتی `u.Phone` غیرخالی و کاربر در `userIds` است پابلیش کن؛ در UI تنظیمات agents یک هشدار فارسی: «این شماره روی سایت عمومی دیده می‌شود.»

### ۳.۷ چک‌لیست ACCEPTANCE (وضعیت)

| معیار | وضعیت |
| --- | --- |
| No placeholder contact copy on public pages | **Fail** — `به‌زودی` در footer؛ جملهٔ به‌زودی در about وقتی تماس خالی |
| JSON-LD matches visible agency contact | **Fail** — JSON-LD وجود ندارد |
| CRM PII not leaked | **Partial** — ملک/مشتری نشت تماس عمومی دیده نشد؛ `User.Phone` برای agents عمدی پابلیش می‌شود (نیاز به سیاست/هشدار) |

---

## ۴. شکاف‌ها / ریسک‌ها / سؤالات باز برای مهندس ارشد

1. **Placeholder «به‌زودی»** مستقیماً ACCEPTANCE را می‌شکند حتی وقتی تماس اصلی پر است (ستون social).
2. **ناهم‌سانی footer vs about:** لینک‌پذیری و پوشش فیلد (`linkedin`, `mobile`, whatsapp در about).
3. **وابستگی سخت به S3:** بدون `entity.ts` و Organization JSON-LD، بندهای sameAs/contactPoint بسته نمی‌شوند.
4. **تأیید کسب‌وکار:** آیا `021-91002030` و `info@paliz.ir` و آدرس سعادت‌آباد برای انتشار schema تأیید شده‌اند؟
5. **سیاست موبایل مشاور:** آیا `User.Phone` شمارهٔ کاری عمومی است یا شخصی؟ آیا هشدار CMS کافی است یا باید فیلد `publicPhone` جدا شود؟
6. **enamad:** آیا آژانس نماد دارد؟ اگر نه، اسلات را در backlog بگذار و پیاده‌سازی را به تعویق بینداز.
7. **`CONTACT_INFO` مرده** در `content.ts` — ریسک انحراف آینده اگر کسی دوباره hard-code کند.
8. **فرم خبرنامهٔ footer** (`preventDefault`) اعتماد کاذب ایجاد می‌کند — خارج از scope سخت S6 ولی مرتبط با trust UI.

---

## ۵. اقدامات بعدی (مرتب)

1. **حذف placeholderهای تماس/social** در `footer.tsx` و `about-page-view.tsx` (خالی = عدم رندر).
2. **استخراج helper/کامپوننت مشترک تماس** + افزودن `tel:`/`mailto:` به footer؛ افزودن `linkedin` (و در صورت نیاز `mobile`) به همان منبع.
3. **هم‌ترازی با S3:** پیاده‌سازی `buildAgencySameAs` / `contactPoint` داخل `Frontend/src/lib/seo/entity.ts` و تزریق به Organization JSON-LD فقط با فیلدهای مرئی.
4. **تأیید مالک آژانس** روی phone/email/address/social واقعی قبل از پابلیش schema.
5. **هشدار CMS** در `landing-agent-picker` دربارهٔ عمومی‌شدن `User.Phone`؛ در صورت نیاز فیلد `publicPhone` جدا.
6. **اسلات enamad اختیاری** فقط پس از دریافت کد واقعی — در غیر این صورت هیچ UI نساز.
7. **پاکسازی** `CONTACT_INFO` مرده یا تبدیل صریح به re-export از helper مشترک تا fork نشود.
8. **بازآزمایی ACCEPTANCE** روی `/` و `/about` با seed خالی social و با social پر؛ سپس Rich Results پس از آمدن JSON-LD.

---

## ۶. خلاصه برای جمع‌بندی ارشد

S6 از نظر **مدل داده** تقریباً آماده است (`AgencyProfile` یک SoT واقعی است)، ولی از نظر **سطح عمومی قابل‌استناد** هنوز Fail است: placeholder فارسی، کامپوننت تماس غیریکسان، نبود `sameAs`/JSON-LD/`contactPoint`، و ریسک آگاهانهٔ پابلیش `User.Phone` در agents. پیاده‌سازی کد در این فاز انجام نشد؛ فقط قرارداد و شکاف‌ها در `docs/seo-geo/phase-S6.md` ثبت شد.
