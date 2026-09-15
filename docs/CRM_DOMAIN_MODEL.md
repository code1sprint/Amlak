# مدل دامنه CRM املاک — Customers, Leads & Properties

تاریخ: ۱۴۰۴/۰۶/۲۰ (Sep 11, 2026)  
آخرین اصلاح: ۱۴۰۴/۰۶/۲۱ — پیاده‌سازی فاز ۱الف/۱ب  
وضعیت: مدل قفل + API پیاده‌سازی‌شده (جزئیات کامل API در [`CRM_CUSTOMERS_LEADS_PROPERTIES.md`](./CRM_CUSTOMERS_LEADS_PROPERTIES.md))  
مرجع تایپ فعلی: `Frontend/src/types/index.ts`  
مرجع مجوزها: ماژول‌های `CUSTOMERS` · `LEADS` · `PROPERTIES` در `docs/AUTH_USERS_PERMISSIONS.md`

---

## ۱) اصل‌های ثابت

1. **`User` ≠ `Customer`**  
   کاربر سیستم (مشاور/مدیر) لاگین می‌کند؛ مشتری فقط طرف معامله در CRM است.

2. **مشتری = هویت یک‌بار**  
   یک نفر/شرکت یک رکورد دارد. نقش‌ها روی همان رکورد چندتایی‌اند.

3. **نقش ثابت روی کارت مشتری نیست؛ قصد فعال است**  
   خریدار / فروشنده / موجر / مستأجر / سرمایه‌گذار / شریک مشارکت می‌توانند هم‌زمان فعال باشند.

4. **فایل ملکی = عرضه (`Supply`)**  
   `dealType` روی فایل است (فروش، پیش‌فروش، رهن‌اجاره، مشارکت)، نه روی مشتری.

5. **هر قصد تقاضا = یک Lead در قیف**  
   بودجه، محله، متراژ و … + مرحله قیف متعلق به **Lead** است، نه فیلد دائمی روی هویت مشتری.  
   (نام قبلی در پیش‌نویس: `Demand` — حذف شد؛ با ماژول/صفحه `leads` یکی است.)

6. **تکراری ممنوع**  
   کلید یکتایی عملیاتی مشتری: `mobile` (الزامی) و در صورت وجود `nationalCode`.

---

## ۲) موجودیت‌های فاز ۱ (حداقل قابل‌ساخت)

### 2.1 Customer — هویت مشتری

| فیلد | نوع | توضیح |
|------|-----|--------|
| `id` | ObjectId/string | |
| `name` | string | الزامی |
| `mobile` | string | الزامی، یکتا در آژانس |
| `phone` | string? | ثابت |
| `email` | string? | |
| `nationalCode` | string? | یکتا در صورت پر بودن |
| `roles` | `CustomerRole[]` | **چندتایی** — جایگزین `customerType` |
| `assignedConsultantId` | User.id | مشاور مسئول پیش‌فرض کارت |
| `tags` | string[] | |
| `notes` | string? | یادداشت کلی کارت |
| `isActive` | bool | soft-disable |
| `createdAt` / `updatedAt` | datetime | |

**`CustomerRole` (enum):**

| مقدار | معنی |
|--------|------|
| `BUYER` | خریدار (تقاضا → Lead) |
| `SELLER` | فروشنده (عرضه → Property) |
| `TENANT` | مستأجر (تقاضا → Lead) |
| `LANDLORD` | موجر (عرضه → Property) |
| `INVESTOR` | سرمایه‌گذار (معمولاً Lead با intent مناسب) |
| `PARTICIPATION_PARTNER` | طرف مشارکت (عرضه/مذاکره روی Property) |

**حذف از مدل فعلی Customer:**

- `customerType` (تک‌نقش) → `roles[]`
- `budget`, `propertyType`, `preferredArea` → به **Lead**
- `followUpStatus` → به **Lead.stage** (دیگر روی Customer نیست)

---

### 2.2 Lead — قصد + قیف (تقاضا)

هر قصد خرید یا اجارهٔ فعال = **یک لید** در قیف.  
محتوای نیاز و مرحله پیگیری در **همان موجودیت** هستند (مدل سادهٔ پیشنهادی برای AMLAK).

| فیلد | نوع | توضیح |
|------|-----|--------|
| `id` | | |
| `customerId` | Customer.id | الزامی |
| `intent` | `BUY` \| `RENT` | نوع قصد تقاضا |
| `stage` | `LeadStage` | مرحله قیف — جایگزین `FollowUpStatus` روی مشتری |
| `source` | string? | منبع ورود (تماس، معرفی، آنلاین، …) — اختیاری فاز ۱ |
| `budgetMin` / `budgetMax` | number? | برای خرید |
| `mortgageMax` / `rentMax` | number? | وقتی `intent=RENT` |
| `propertyTypes` | PropertyType[] | |
| `preferredAreas` | string[] | محله‌ها |
| `areaMin` / `areaMax` | number? | متراژ |
| `roomsMin` | number? | |
| `notes` | string? | |
| `assignedConsultantId` | User.id | مشاور این لید (می‌تواند با کارت مشتری فرق کند) |
| `matchedPropertyIds` | string[]? | رزرو برای matching بعدی |
| `createdAt` / `updatedAt` | | |
| `closedAt` | datetime? | وقتی `CLOSED` / `LOST` |

**`LeadStage` (همان منطق فعلی `FollowUpStatus`):**

| مقدار | معنی در قیف |
|--------|----------------|
| `NEW` | جدید / ورودی |
| `CONTACTED` | تماس گرفته شده |
| `INTERESTED` | علاقه‌مند / در حال بررسی فایل |
| `NEGOTIATION` | مذاکره / بازدید جدی |
| `CLOSED` | به نتیجه رسیده (معامله) |
| `LOST` | از دست رفته |

> نام فیلد: در API/تایپ جدید از `stage` استفاده شود. مقدارها می‌توانند فعلاً همان enum فعلی `FollowUpStatus` باشند تا مهاجرت ساده بماند؛ بعداً در صورت نیاز rename به `LeadStage`.

**قانون UI / دامنه:**

- اگر هنگام ثبت مشتری نقش `BUYER` یا `TENANT` انتخاب شد → اختیاری یک **Lead** اولیه با `stage=NEW`.
- یک مشتری می‌تواند چند Lead هم‌زمان داشته باشد (مثلاً خرید ویلا + اجاره دفتر).
- صفحه/ماژول `leads` لیست همین موجودیت است (فیلتر بر اساس `stage`, مشاور, intent).
- **Visibility:** مشاور/دستیار فقط لیدهای خودش؛ مدیر همه؛ انتقال مالکیت با `LEADS:REASSIGN`.
- نقش‌های عرضه‌ای (`SELLER` / `LANDLORD` / …) در فاز ۱ لزوماً Lead نمی‌سازند؛ مسیر اصلی‌شان **فایل ملکی** است.

---

### 2.3 Property — فایل ملکی (عرضه)

پایه همان مدل فعلی `Property` + فیلدهای wizard، با این اصلاحات رابطه‌ای:

| فیلد رابطه‌ای | معنی |
|----------------|------|
| `ownerCustomerId` | مشتری اصلی طرف عرضه (جایگزین نام `ownerId` برای وضوح) |
| `consultantId` | مشاور فایل (User) |
| `dealType` | `SALE` \| `PRE_SALE` \| `RENT` \| `PARTICIPATION` — **الزامی در فاز ۱** |
| `status` | AVAILABLE / RESERVED / SOLD / RENTED / ARCHIVED |
| `partyLinks` | اختیاری فاز ۱ب — لیست `{ customerId, role }` برای چندمالکی ساده |

بقیه فیلدهای فیزیکی/قیمت/مشارکت (`participation`, deed, …) از فرانت فعلی **نگه داشته می‌شوند**.

**قانون نقش هنگام ثبت فایل:**

| `dealType` | نقش پیشنهادی روی Customer مالک |
|------------|----------------------------------|
| `SALE` / `PRE_SALE` | اطمینان از وجود `SELLER` در `roles` |
| `RENT` | اطمینان از وجود `LANDLORD` |
| `PARTICIPATION` | اطمینان از وجود `PARTICIPATION_PARTNER` (و مالکان داخل `participation.owners` در صورت چندمالکی) |

اگر نقش نبود → سیستم هنگام ذخیره فایل، نقش را به `roles` مشتری **اضافه** می‌کند (نه جایگزین).

---

## ۳) موجودیت‌های فاز ۲

### 3.1 Deal / Case — پرونده معامله رسمی

> **مشخصات کامل اسکیما + API (قفل طراحی):** [`CRM_DEALS_SCHEMA_API.md`](./CRM_DEALS_SCHEMA_API.md)  
> وضعیت: طراحی تأییدشده برای پیاده‌سازی فاز ۲الف — هنوز در کد نیست.

وقتی لید به توافق نزدیک می‌شود یا فایل قطعی درگیر می‌شود، یک **Deal** ساخته می‌شود (جدا از Lead و Property):

```
Deal
  id, code (D-####), title
  type: SALE | PRE_SALE | RENT | PARTICIPATION
  status: DRAFT → ACTIVE_NEGOTIATION → AGREED → CONTRACT_PENDING
          → UNDER_CONTRACT → CLOSED | CANCELLED
  propertyId, leadId?, primaryConsultantId
  parties[]: { customerId, role, isPrimary }
  financials, commission, contract, documents[]
  closedAt / cancelledAt / cancelReason
```

در فاز ۱، بستن قیف با `Lead.stage = CLOSED` کافی بود.  
از فاز ۲ به بعد، **منبع حقیقت معاملهٔ گزارش‌پذیر = Deal** است؛ بستن موفق Deal باید Lead/Property را هم هم‌تراز کند (جزئیات در سند Deals).

### 3.2 Activity / Note / FollowUp

الان به `customerId` وصل‌اند — برای شروع قابل قبول.  
هدف بعدی: ترجیحاً `leadId` و اختیاری `propertyId` / `dealId` تا تایم‌لاین روی همان آیتم قیف بنشیند.

---

## ۴) نمودار روابط (فاز ۱)

```
User (staff)
  ↑ assignedConsultantId / consultantId
  │
Customer ──roles[]──► BUYER | SELLER | LANDLORD | ...
  │
  ├──1:N──► Lead             (قصد تقاضا + stage قیف)
  │            intent: BUY | RENT
  │            stage: NEW … CLOSED | LOST
  │
  └──1:N──► Property         (عرضه: مالک/معرف اصلی)
               └── dealType, status, participation?
```

Matching (فاز ۲+): `Lead` ↔ `Property` روی محله، بودجه، نوع ملک، و سازگاری `intent` با `dealType`  
(مثلاً `BUY` ↔ `SALE`/`PRE_SALE` ، `RENT` ↔ `RENT`).

---

## ۵) نگاشت از مدل فعلی فرانت

| الان (`types/index.ts`) | تصمیم |
|-------------------------|--------|
| `Customer.customerType` | **حذف** → `roles: CustomerRole[]` |
| `Customer.budget` | **انتقال** → `Lead.budgetMax` (و Min) |
| `Customer.propertyType` | **انتقال** → `Lead.propertyTypes[]` |
| `Customer.preferredArea` | **انتقال** → `Lead.preferredAreas[]` |
| `Customer.followUpStatus` | **حذف از Customer** → `Lead.stage` |
| `Customer.assignedConsultantId` | **نگه** (مشاور کارت؛ لید مشاور جدا هم دارد) |
| `FollowUpStatus` enum | **نگه مقادیر**؛ مصرف اصلی روی Lead (`stage`) |
| `Property.ownerId` | **rename مفهومی** → `ownerCustomerId` (Customer.id) |
| `Property.dealType` | **الزامی** |
| `Property.participation` | **نگه** |
| صفحه/ماژول `leads` | **همان موجودیت Lead** (دیگر scaffold خالی معنایی نیست) |
| `User` / Permission (`LEADS`) | **بدون تغییر مفهومی**؛ موجودیت واقعی به مجوز وصل می‌شود |
| موجودیت جدا به نام Demand | **حذف از مدل** — ادغام در Lead |
| Deal / DealParty | **فاز ۲الف** — [`CRM_DEALS_SCHEMA_API.md`](./CRM_DEALS_SCHEMA_API.md) |

---

## ۶) جریان‌های کاربری (بدون UI جزئی)

### ۶.۱ ثبت مشتری

1. جستجو با موبایل / کدملی → اگر بود، همان کارت باز شود (نه duplicate).
2. هویت پایه + `roles[]` (حداقل یک نقش).
3. مشاور مسئول کارت.
4. اگر `BUYER`/`TENANT` → فرم کوتاه **Lead** با `stage=NEW` (اختیاری در MVP سخت، توصیه‌شده).
5. اگر `SELLER`/`LANDLORD`/`PARTICIPATION_PARTNER` → CTA «ثبت فایل ملکی».

### ۶.۲ ثبت / پیشبرد Lead (قیف)

1. Lead به مشتری وصل است؛ مشخصات نیاز + `stage` اولیه.
2. فعالیت‌ها و تماس‌ها مرحله را جلو می‌برند (`CONTACTED` → …).
3. در صورت موفقیت: `CLOSED` (+ بعداً اختیاری ساخت Deal).  
   در صورت شکست: `LOST` + دلیل در `notes` یا فیلد جدا فاز بعد.

### ۶.۳ ثبت فایل ملکی

1. انتخاب/ایجاد `ownerCustomerId`.
2. `dealType` + مشخصات ملک + وضعیت.
3. همگام‌سازی نقش مالک در `Customer.roles`.
4. مشارکت چندمالکی: `participation.owners`؛ فاز ۱ب لینک به Customer.

### ۶.۴ کارت مشتری (نمای ذهنی)

- هویت + نقش‌های فعال  
- تب **لیدها / قیف**  
- تب فایل‌های ملکی  
- تب فعالیت/یادداشت  

---

## ۷) محدوده پیاده‌سازی پیشنهادی

| فاز | چه چیزی | چه چیزی نه |
|-----|----------|-------------|
| **۰ — همین سند** | قفل مدل | کد |
| **۱الف** | types + mock + فرم مشتری با `roles`؛ Lead ساده + اتصال به UI لیدها | API |
| **۱ب** | API: `customers` + `properties` + `leads` | matching کامل، Deal |
| **۲الف** | Deal اسکیما+API+UI MVP — مشخصات: [`CRM_DEALS_SCHEMA_API.md`](./CRM_DEALS_SCHEMA_API.md) | موتور کمیسیون، PDF، کاتب |
| **۲ب+** | matching Lead↔Property، Activity روی `leadId`/`dealId`، کمیسیون پیشرفته | — |

---

## ۸) تصمیم‌های باز (قبل از کد فاز ۱ب)

1. **Lead در MVP اول اجباری است یا فقط `roles` کافی است؟**  
   پیشنهاد: با نقش `BUYER`/`TENANT` یک Lead اولیه در فاز ۱الف ساخته شود؛ API `leads` همراه یا بلافاصله بعد از `customers`.

2. **نام فیلد مالک فایل:** `ownerId` یا `ownerCustomerId`؟  
   پیشنهاد: در API جدید `ownerCustomerId`.

3. **شرکت حقوقی به‌عنوان مشتری؟**  
   پیشنهاد فاز ۱: فقط شخص حقیقی؛ `partyKind: PERSON | COMPANY` رزرو بعد.

4. **یکتایی موبایل:** کل سیستم یا per-branch؟  
   پیشنهاد فعلاً: کل سیستم (تک‌tenant).

5. **آیا برای فروشنده هم Lead عرضه می‌خواهید؟**  
   پیشنهاد فاز ۱: خیر — پیگیری عرضه با `Property.status`؛ Lead فقط تقاضا (`BUY`/`RENT`).

---

## ۹) قدم بعدی بعد از تأیید این سند

> انجام شد. مستندات کامل API و تغییرات پیاده‌سازی:  
> [`docs/CRM_CUSTOMERS_LEADS_PROPERTIES.md`](./CRM_CUSTOMERS_LEADS_PROPERTIES.md)

---

## ۱۱) وضعیت پیاده‌سازی فاز ۱الف + ۱ب

جزئیات ورودی/خروجی همه endpointها در  
[`CRM_CUSTOMERS_LEADS_PROPERTIES.md`](./CRM_CUSTOMERS_LEADS_PROPERTIES.md).

### فاز ۱الف (Frontend) — انجام شد
- `Customer.roles[]`، موجودیت `Lead`، صفحه `/leads` + ایجاد لید، فرم چندنقش

### فاز ۱ب (Backend API) — انجام شد و تست شد
| ماژول | مسیرها | تست |
|--------|--------|------|
| Customers | `GET/POST /api/v1/customers`, `GET/PUT /:id`, `PATCH /:id/status` | OK |
| Leads | `GET/POST /api/v1/leads`, `GET/PUT /:id` | OK |
| Properties (پایه) | `GET/POST /api/v1/properties`, `GET/PUT /:id` | OK |
| Agency (هویت برند) | `GET /api/v1/agency` (عمومی)، `PUT /api/v1/agency`، `POST /api/v1/agency/logo` | Priority 1 |
| Landing (محتوای سایت) | `GET /api/v1/landing` (عمومی)، `PUT /api/v1/landing`، `POST /api/v1/landing/media` | Priority 2 |

### اتصال Frontend
- `customer-service` و `lead-service` → API واقعی
- `property-service` فعلاً mock

**یک مشتری، چند نقش؛ فایل = عرضه؛ هر قصد تقاضا = یک Lead در قیف؛ معامله رسمی (Deal) = فاز بعد.**
