# مشخصات فاز ۲الف — Deals (معاملات)

تاریخ: ۱۴۰۴/۰۶/۲۲ (Sep 13, 2026)  
وضعیت: **Backend فاز ۲الف پیاده‌سازی شد** — UI هنوز نیست  
مرجع کد: `Backend/internal/deal/` · مسیر API: `/api/v1/deals`  

پایه API: `http://localhost:8080`  
پیشوند: `/api/v1`  
فرمت JSON: **camelCase**  
مرجع دامنه: [`CRM_DOMAIN_MODEL.md`](./CRM_DOMAIN_MODEL.md)  
مرجع فاز ۱: [`CRM_CUSTOMERS_LEADS_PROPERTIES.md`](./CRM_CUSTOMERS_LEADS_PROPERTIES.md)  
مرجع Auth: [`AUTH_USERS_PERMISSIONS.md`](./AUTH_USERS_PERMISSIONS.md)  
تحقیق UX/فرآیند: Canvas `deals-module-architecture`

---

## ۱) خلاصه تصمیم‌ها

| تصمیم | مقدار |
|--------|--------|
| نام موجودیت | `Deal` (پرونده معامله رسمی) |
| Collection | `deals` |
| پکیج Backend | `Backend/internal/deal/` |
| مسیر API | `/api/v1/deals` |
| ماژول مجوز | `DEALS` |
| الگوی لایه | `entity → dto → mapper → repository → service → handler` (مثل Lead) |
| شناسه خارجی API | `id` = hex(`ObjectId`) مثل Lead؛ به‌علاوه `code` خوانا (`D-0001`) |
| Lead ≠ Deal | Lead قیف تقاضاست؛ Deal پرونده توافق تا بستن |
| `Property.dealType` ≠ `Deal.type` | اولی نوع فایل عرضه؛ دومی نوع پرونده معامله (معمولاً هم‌خوان) |
| کمیسیون MVP | embed روی Deal (نه collection جدا) |
| مدارک MVP | آرایه `documents[]` embed |
| طرفین | آرایه `parties[]` embed |
| Activity | در این فاز فقط رزرو فیلد/`dealId` در قرارداد آینده؛ endpoint جدا فعلاً نه |

---

## ۲) Enumها

### ۲.۱ `DealType` (`type`)
| مقدار | معنی | سازگاری با Lead.intent / Property.dealType |
|--------|------|---------------------------------------------|
| `SALE` | فروش | Lead `BUY` ↔ Property `SALE` |
| `PRE_SALE` | پیش‌فروش | Lead `BUY` ↔ Property `PRE_SALE` |
| `RENT` | رهن و اجاره | Lead `RENT` ↔ Property `RENT` |
| `PARTICIPATION` | مشارکت | بدون Lead الزامی؛ Property `PARTICIPATION` |

> در MVP، `PARTICIPATION` پشتیبانی API دارد ولی UI می‌تواند بعداً فعال شود.

### ۲.۲ `DealStatus` (`status`)
| مقدار | گزارش‌پذیر به‌عنوان موفق؟ | معنی |
|--------|---------------------------|------|
| `DRAFT` | خیر | پیش‌نویس ناقص |
| `ACTIVE_NEGOTIATION` | خیر | مذاکره جدی روی ترکیب مشخص |
| `AGREED` | خیر | توافق مبلغ/شرایط اصلی |
| `CONTRACT_PENDING` | خیر | در حال تنظیم/ثبت قرارداد |
| `UNDER_CONTRACT` | خیر | قرارداد امضا/ثبت‌شده؛ در حال اجرا |
| `CLOSED` | **بله** | نهایی موفق |
| `CANCELLED` | خیر (ریزش) | لغو قبل از موفقیت |

ترتیب پیش‌فرض پایپ‌لاین (Kanban چپ→راست):  
`DRAFT → ACTIVE_NEGOTIATION → AGREED → CONTRACT_PENDING → UNDER_CONTRACT → CLOSED`  
و `CANCELLED` ستون/فیلتر جدا.

### ۲.۳ `DealPartyRole` (`parties[].role`)
`BUYER` · `SELLER` · `TENANT` · `LANDLORD` · `PARTICIPATION_PARTNER` · `GUARANTOR` · `OTHER`

### ۲.۴ `ContractStatus` (`contract.status`)
`NONE` · `DRAFT` · `SIGNED` · `REGISTERED`

### ۲.۵ `ContractKind` (`contract.kind`)
`SALE_AGREEMENT` · `LEASE` · `PRE_SALE` · `PARTICIPATION` · `OTHER`

### ۲.۶ `CommissionSettlementStatus`
`UNSETTLED` · `PARTIAL` · `SETTLED`

### ۲.۷ `DealDocumentType`
`CONTRACT` · `ID_CARD` · `DEED_COPY` · `RECEIPT` · `OTHER`

---

## ۳) اسکیما Mongo — collection `deals`

### ۳.۱ سند کامل (BSON / منطقی)

```text
deals {
  _id: ObjectId

  code: string                    // یکتا، مثلاً D-0001
  title: string                   // نمایشی؛ می‌تواند خودکار ساخته شود
  type: DealType                  // الزامی
  status: DealStatus              // الزامی؛ پیش‌فرض DRAFT یا ACTIVE_NEGOTIATION
  statusChangedAt: datetime

  propertyId: string              // الزامی از ACTIVE_NEGOTIATION به بعد
  leadId: string?                 // اختیاری ولی توصیه‌شده برای تقاضامحور
  primaryConsultantId: string     // User.id — الزامی
  collaboratorIds: string[]       // User.id[]

  parties: [{
    customerId: string            // Customer.id
    role: DealPartyRole
    isPrimary: bool               // طرف اصلی آن نقش
    note: string?
  }]

  financials: {
    // فروش / پیش‌فروش
    agreedPrice: number?          // ریال
    depositAmount: number?

    // رهن و اجاره
    mortgageAmount: number?
    rentAmount: number?
    rentDurationMonths: number?
    leaseStart: datetime?
    leaseEnd: datetime?

    paymentTerms: string?         // متن آزاد MVP
    currency: string              // پیش‌فرض "IRR"
  }

  commission: {
    totalAmount: number?          // کل کمیسیون بنگاه
    fromDemandSide: number?       // سهم دریافتی از خریدار/مستأجر
    fromSupplySide: number?       // سهم دریافتی از فروشنده/موجر
    consultantShareAmount: number?
    agencyShareAmount: number?
    settlementStatus: CommissionSettlementStatus  // پیش‌فرض UNSETTLED
    settledAt: datetime?
    notes: string?
  }

  contract: {
    status: ContractStatus        // پیش‌فرض NONE
    kind: ContractKind?
    number: string?               // شماره قرارداد بنگاه
    trackingCode: string?         // کد رهگیری / سامانه
    signedAt: datetime?
    registeredAt: datetime?
    notes: string?
  }

  documents: [{
    id: string                    // uuid/hex داخلی
    type: DealDocumentType
    fileName: string
    fileUrl: string               // مسیر ذخیره‌شده (مثل avatar/logo)
    mimeType: string?
    sizeBytes: number?
    uploadedAt: datetime
    uploadedBy: string            // User.id
  }]

  // Snapshot در زمان CLOSED (اختیاری ولی توصیه‌شده در سرویس بستن)
  closedSnapshot: {
    propertyCode: string?
    propertyTitle: string?
    propertyAddress: string?
    partyNames: string[]?
    agreedPrice: number?
    mortgageAmount: number?
    rentAmount: number?
  }?

  expectedCloseDate: datetime?
  agreedAt: datetime?
  contractSignedAt: datetime?     // convenience mirror از contract.signedAt
  closedAt: datetime?
  cancelledAt: datetime?
  cancelReason: string?           // الزامی وقتی status=CANCELLED

  notes: string?
  createdBy: string               // User.id
  createdAt: datetime
  updatedAt: datetime
}
```

### ۳.۲ ایندکس‌ها

| ایندکس | نوع | توضیح |
|--------|-----|--------|
| `code` | unique | شماره خوانا |
| `status` + `updatedAt` | compound | لیست/Kanban |
| `type` + `status` | compound | فیلتر ترکیبی |
| `propertyId` + `status` | compound | معاملات یک فایل؛ جلوگیری از چند ACTIVE |
| `leadId` | sparse | معاملات یک لید |
| `primaryConsultantId` + `status` | compound | کارتابل مشاور |
| `parties.customerId` | multikey | معاملات یک مشتری |
| `createdAt` | | گزارش زمانی |
| `closedAt` | sparse | گزارش موفق |

### ۳.۳ قیود uniqueness منطقی (در Service)

1. در هر لحظه حداکثر **یک** Deal با `propertyId=X` و `status ∈ {ACTIVE_NEGOTIATION, AGREED, CONTRACT_PENDING, UNDER_CONTRACT}`  
   → در غیر این صورت `409 property already has an active deal`
2. اگر `leadId` ست شده: حداکثر یک Deal غیر`CANCELLED`/`CLOSED` برای همان لید  
   → `409 lead already has an open deal`  
   (Dealهای `CLOSED`/`CANCELLED` قبلی مانع نیستند.)
3. `code` یکتا در کل collection.

### ۳.۴ تولید `code` و `title`

- `code`: اگر خالی → `D-0001`, `D-0002`, … (الگوی مشابه `P-####` در Property)
- `title` پیش‌فرض پیشنهادی سرویس:  
  `"{typeLabel} — {propertyTitle|propertyCode} — {primaryDemandPartyName}"`  
  کاربر می‌تواند override کند.

---

## ۴) قوانین دامنه و Side-effectها

### ۴.۱ سازگاری نوع

| `Deal.type` | `Property.dealType` مورد انتظار | نقش‌های حداقلی در `parties` |
|-------------|----------------------------------|------------------------------|
| `SALE` | `SALE` | حداقل یک `BUYER` + یک `SELLER` (از AGREED به بعد) |
| `PRE_SALE` | `PRE_SALE` | `BUYER` + `SELLER` |
| `RENT` | `RENT` | `TENANT` + `LANDLORD` |
| `PARTICIPATION` | `PARTICIPATION` | حداقل یک `PARTICIPATION_PARTNER` |

اگر `propertyId` با `dealType` ناسازگار باشد → `400 property dealType mismatch`.

اگر `leadId` داده شود:

| Lead.intent | Deal.type مجاز |
|-------------|----------------|
| `BUY` | `SALE`, `PRE_SALE` |
| `RENT` | `RENT` |

→ وگرنه `400 lead intent mismatch`.

### ۴.۲ حداقل فیلد برای هر status

| Status هدف | پیش‌نیاز |
|------------|----------|
| `DRAFT` | `type` + `primaryConsultantId` (ملک/طرفین می‌تواند ناقص باشد) |
| `ACTIVE_NEGOTIATION` | `propertyId` + حداقل یک party طرف تقاضا |
| `AGREED` | طرفین حداقلی جدول ۴.۱ + مبلغ مرتبط با type |
| `CONTRACT_PENDING` | همان AGREED |
| `UNDER_CONTRACT` | `contract.status ∈ {SIGNED, REGISTERED}` یا حداقل یک document از نوع `CONTRACT` |
| `CLOSED` | پیش‌نیاز UNDER_CONTRACT یا AGREED (اجارهٔ سریع مجاز با تأیید مبلغ) + مبالغ نهایی |
| `CANCELLED` | `cancelReason` غیرخالی |

**مبلغ مرتبط با type در AGREED+:**

- `SALE` / `PRE_SALE`: `financials.agreedPrice > 0`
- `RENT`: حداقل یکی از `mortgageAmount` یا `rentAmount` > 0
- `PARTICIPATION`: در MVP فقط `notes`/`paymentTerms` کافی؛ مبلغ سخت‌گیرانه الزامی نیست

### ۴.۳ انتقال وضعیت مجاز (State machine)

```text
DRAFT → ACTIVE_NEGOTIATION | CANCELLED
ACTIVE_NEGOTIATION → AGREED | CANCELLED | DRAFT
AGREED → CONTRACT_PENDING | UNDER_CONTRACT | CANCELLED | ACTIVE_NEGOTIATION
CONTRACT_PENDING → UNDER_CONTRACT | AGREED | CANCELLED
UNDER_CONTRACT → CLOSED | CANCELLED | CONTRACT_PENDING
CLOSED → (پایان؛ reopen فقط با endpoint جدا در فاز بعد)
CANCELLED → (پایان؛ در فاز بعد می‌توان reopen به DRAFT داد)
```

انتقال غیرمجاز → `400 invalid status transition`.

هر تغییر status باید `statusChangedAt = now` ست کند و timestampهای مرتبط:

| رسیدن به | فیلد زمانی |
|----------|------------|
| `AGREED` | `agreedAt` اگر خالی بود |
| `UNDER_CONTRACT` | `contractSignedAt` اگر خالی بود |
| `CLOSED` | `closedAt` |
| `CANCELLED` | `cancelledAt` |

خروج از `CLOSED`/`CANCELLED` در MVP ممنوع است مگر endpoint آینده `POST /:id/reopen`.

### ۴.۴ Side-effect روی Property

| رویداد Deal | اثر روی Property.status |
|-------------|-------------------------|
| ورود به `AGREED` یا `CONTRACT_PENDING` یا `UNDER_CONTRACT` | اگر الان `AVAILABLE` → `RESERVED` |
| ورود به `CLOSED` و type∈{SALE,PRE_SALE} | → `SOLD` |
| ورود به `CLOSED` و type=`RENT` | → `RENTED` |
| ورود به `CLOSED` و type=`PARTICIPATION` | → `RESERVED` یا نگه؛ **پیشنهاد MVP:** `RESERVED` (فروش قطعی نیست) |
| ورود به `CANCELLED` | اگر این Deal باعث RESERVED شده و Deal فعال دیگری نیست → `AVAILABLE` |

> تغییر status فایل فقط از مسیر Deal service (تراکنش منطقی) انجام شود؛ از API Property به‌صورت دستی همچنان ممکن است ولی گزارش Deal منبع حقیقت معامله است.

### ۴.۵ Side-effect روی Lead

| رویداد | اثر |
|--------|------|
| ایجاد Deal با `leadId` | اگر Lead در `NEW`/`CONTACTED`/`INTERESTED` است → پیشنهاد ارتقا به `NEGOTIATION` (انجام خودکار در سرویس) |
| `CLOSED` | `Lead.stage = CLOSED` و `closedAt = now` |
| `CANCELLED` | Lead را **خودکار LOST نکنید**؛ در MVP بدون تغییر بماند (مشاور تصمیم بگیرد). اختیاری در request: `leadOutcome: KEEP | LOST | NEGOTIATION` |

### ۴.۶ نقش مشتری

هنگام افزودن party، اگر نقش متناظر روی Customer نباشد، مثل Property آن را به `roles[]` **اضافه** کنید (نه جایگزین).

---

## ۵) RBAC

### ۵.۱ ماژول جدید
`DEALS` به `permission.AllModules` و seed پیش‌فرض اضافه شود.

### ۵.۲ ماتریس پیشنهادی seed

| نقش | VIEW | CREATE | UPDATE | DELETE | EXPORT | REASSIGN |
|------|------|--------|--------|--------|--------|----------|
| SUPER_ADMIN | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| MANAGER | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| CONSULTANT | ✓ | ✓ | ✓ | — | ✓ | — |
| ASSISTANT | ✓ | ✓ | ✓ | — | — | — |

> حذف سخت (`DELETE`) فقط برای مدیر؛ مشاور معمولاً `CANCELLED` می‌کند نه پاک کردن.  
> در MVP می‌توان `DELETE` را soft-delete نکرد و فقط برای DRAFT/CANCELLED فیزیکی مجاز دانست.

### ۵.۳ Visibility (row-level)

| نقش | چه می‌بیند / ویرایش می‌کند |
|-----|------------------------------|
| `SUPER_ADMIN` / `MANAGER` | همه معاملات |
| `CONSULTANT` / `ASSISTANT` | `primaryConsultantId = خود` **یا** عضو `collaboratorIds` |

- تغییر `primaryConsultantId` فقط با `DEALS:REASSIGN`
- تغییر `collaboratorIds`: مدیر یا مشاور primary (با `UPDATE`)
- List/Stats برای غیرمدیر خودکار به کارتابل خود scoped می‌شود
- ایجاد معامله با `propertyId` و بستن (`CLOSED`): فقط مشاور صاحب فایل (`property.consultantId`) یا مدیر. اعضای تیم فایل مجاز نیستند.

---

## ۶) قرارداد API

همه endpointها JWT لازم دارند. خطاها مثل فاز ۱:

| HTTP | معنی |
|------|------|
| `400` | اعتبارسنجی / transition / mismatch |
| `401` | توکن |
| `403` | بدون مجوز `DEALS` / خارج از کارتابل / بدون `REASSIGN` |
| `404` | یافت نشد |
| `409` | تداخل active deal / code |

```json
{ "message": "property already has an active deal" }
```

Pagination لیست‌ها همان ساختار فاز ۱.

---

### ۶.۱ `GET /api/v1/deals`
مجوز: `DEALS:VIEW`

**Query:**

| پارامتر | مثال | توضیح |
|---------|------|--------|
| `page` / `limit` | | پیش‌فرض 1 / 10 (max 100) |
| `search` | `ونک` | `code`, `title`, `notes`, `contract.number`, `contract.trackingCode` |
| `sortBy` | `updatedAt` | `updatedAt` \| `createdAt` \| `expectedCloseDate` \| `status` \| `code` |
| `sortOrder` | `desc` | |
| `type` | `SALE` | |
| `status` | `UNDER_CONTRACT` | یک مقدار؛ یا `statuses=A,B` چندتایی |
| `propertyId` | | |
| `leadId` | | |
| `customerId` | | هر party |
| `primaryConsultantId` | | |
| `settlementStatus` | `UNSETTLED` | روی commission |
| `closedFrom` / `closedTo` | ISO date | فیلتر `closedAt` |
| `createdFrom` / `createdTo` | | |

**خروجی `200`:**
```json
{
  "data": [ /* DealListItem */ ],
  "pagination": { "page": 1, "limit": 10, "total": 3, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
}
```

`DealListItem` (سبک برای جدول/Kanban):
```json
{
  "id": "6bb46cd1eaf5a068581bf401",
  "code": "D-0012",
  "title": "فروش — آپارتمان سعادت‌آباد — علی رضایی",
  "type": "SALE",
  "status": "AGREED",
  "propertyId": "aa11...",
  "leadId": "bb22...",
  "primaryConsultantId": "cc33...",
  "demandPartyName": "علی رضایی",
  "supplyPartyName": "مریم کاظمی",
  "displayAmount": 12500000000,
  "commissionTotal": 250000000,
  "settlementStatus": "UNSETTLED",
  "expectedCloseDate": "2026-10-01T00:00:00Z",
  "statusChangedAt": "2026-09-13T18:00:00Z",
  "updatedAt": "2026-09-13T18:00:00Z",
  "createdAt": "2026-09-10T10:00:00Z"
}
```

`displayAmount` قانون:
- SALE/PRE_SALE → `agreedPrice`
- RENT → ترجیح `mortgageAmount` وگرنه `rentAmount`
- PARTICIPATION → `null` مگر بعداً تعریف شود

---

### ۶.۲ `GET /api/v1/deals/:id`
مجوز: `DEALS:VIEW`  
**خروجی `200`:** `DealResponse` کامل  
**خروجی `404`:** `deal not found`

---

### ۶.۳ `POST /api/v1/deals`
مجوز: `DEALS:CREATE`  
موفقیت: **`201`**

**ورودی:**
```json
{
  "type": "SALE",
  "status": "ACTIVE_NEGOTIATION",
  "title": "",
  "propertyId": "<propertyId>",
  "leadId": "<leadId>",
  "primaryConsultantId": "<userId>",
  "collaboratorIds": [],
  "parties": [
    { "customerId": "<buyerId>", "role": "BUYER", "isPrimary": true },
    { "customerId": "<sellerId>", "role": "SELLER", "isPrimary": true }
  ],
  "financials": {
    "agreedPrice": 12000000000,
    "depositAmount": 500000000,
    "paymentTerms": "۳۰٪ هنگام قرارداد، مانده هنگام سند",
    "currency": "IRR"
  },
  "commission": {
    "totalAmount": 240000000,
    "fromDemandSide": 120000000,
    "fromSupplySide": 120000000,
    "consultantShareAmount": 168000000,
    "agencyShareAmount": 72000000,
    "settlementStatus": "UNSETTLED"
  },
  "contract": {
    "status": "NONE",
    "kind": "SALE_AGREEMENT"
  },
  "expectedCloseDate": "2026-10-15T00:00:00Z",
  "notes": "مذاکره بعد از بازدید دوم"
}
```

| فیلد | الزامی | قوانین |
|------|--------|--------|
| `type` | بله | enum |
| `primaryConsultantId` | بله | User موجود |
| `status` | خیر | پیش‌فرض: اگر `propertyId` دارد → `ACTIVE_NEGOTIATION` وگرنه `DRAFT` |
| `propertyId` | شرطی | برای غیر`DRAFT` الزامی؛ باید وجود داشته باشد |
| `leadId` | خیر | در صورت وجود باید متعلق به طرف تقاضا باشد (توصیه) |
| `parties` | شرطی | برای غیر`DRAFT` حداقل طرف تقاضا |
| `financials` / `commission` / `contract` | خیر | |
| `code` / `title` | خیر | تولید خودکار |

**خروجی `201`:** `DealResponse`

خطاهای رایج:
- `400 property not found`
- `400 lead not found`
- `400 property dealType mismatch`
- `400 lead intent mismatch`
- `409 property already has an active deal`

**رفتار کمکی ایجاد از Lead (توصیه سرویس):**  
اگر `leadId` ست شود و `parties` طرف تقاضا خالی باشد، یک party از `Lead.customerId` با نقش `BUYER` یا `TENANT` (بر اساس intent) بسازید.  
اگر `propertyId` ست شود و مالک در parties نیست، party عرضه از `Property.ownerCustomerId` با نقش متناظر `dealType` اضافه شود (قابل غیرفعال با `skipAutoParties: true`).

---

### ۶.۴ `PUT /api/v1/deals/:id`
مجوز: `DEALS:UPDATE`  
به‌روزرسانی **جزئی فیلدها** (مثل Lead) — **تغییر status از این مسیر فقط اگر transition مجاز باشد**.

برای وضوح بهتر، تغییر وضعیت ترجیحاً از endpoint جدا (۶.۵) انجام شود؛ اگر در PUT هم `status` آمد، همان state machine اعمال شود.

فیلدهای قابل ویرایش:  
`title`, `type` (فقط قبل از AGREED), `propertyId` (فقط DRAFT/ACTIVE_NEGOTIATION), `leadId`, `primaryConsultantId`, `collaboratorIds`, `parties`, `financials`, `commission`, `contract`, `expectedCloseDate`, `notes`, `status`, `cancelReason`

`code`, `createdBy`, `createdAt`, `closedSnapshot` از کلاینت قابل تغییر نیستند.

**خروجی `200`:** `DealResponse`

---

### ۶.۵ `POST /api/v1/deals/:id/transition`
مجوز: `DEALS:UPDATE`  
موفقیت: **`200`**

هدف: تغییر وضعیت صریح با اعتبارسنجی gateها و side-effectها.

```json
{
  "toStatus": "CLOSED",
  "cancelReason": null,
  "leadOutcome": "KEEP",
  "note": "سند زده شد؛ کلید تحویل شد"
}
```

| فیلد | الزامی | توضیح |
|------|--------|--------|
| `toStatus` | بله | وضعیت مقصد |
| `cancelReason` | اگر CANCELLED | حداقل ۳ کاراکتر |
| `leadOutcome` | خیر | فقط وقتی `toStatus=CANCELLED` و `leadId` دارد: `KEEP` (پیش‌فرض) \| `LOST` \| `NEGOTIATION` |
| `note` | خیر | به `notes` append یا activity آینده |

**خروجی `200`:** `DealResponse`  
**خروجی `400`:** `invalid status transition` / پیش‌نیاز ناقص

---

### ۶.۶ `POST /api/v1/deals/:id/documents`
مجوز: `DEALS:UPDATE`  
`Content-Type: multipart/form-data` (الگوی avatar/logo)

فیلدها: `file`, `type` (`CONTRACT`|…)

**خروجی `201`:**
```json
{
  "id": "doc_...",
  "type": "CONTRACT",
  "fileName": "mobaye.pdf",
  "fileUrl": "/uploads/deals/...",
  "uploadedAt": "2026-09-13T19:00:00Z",
  "uploadedBy": "<userId>"
}
```

و در صورت تمایل همزمان کل `DealResponse` هم برگردد — **پیشنهاد:** کل Deal را برگردان تا فرانت یک‌بار refresh کند.

---

### ۶.۷ `DELETE /api/v1/deals/:id/documents/:docId`
مجوز: `DEALS:UPDATE`  
حذف یک مدرک از آرایه.

---

### ۶.۸ `DELETE /api/v1/deals/:id`
مجوز: `DEALS:DELETE`  
فقط اگر `status ∈ {DRAFT, CANCELLED}` → حذف فیزیکی.  
وگرنه `400 only draft or cancelled deals can be deleted` (باید transition به CANCELLED).

---

### ۶.۹ `GET /api/v1/deals/stats/summary` (MVP سبک)
مجوز: `DEALS:VIEW` یا `REPORTS:VIEW` (پیشنهاد: هر دو قابل قبول؛ پیاده با `DEALS:VIEW`)

Query اختیاری: `from`, `to`, `primaryConsultantId`

```json
{
  "byStatus": {
    "DRAFT": 2,
    "ACTIVE_NEGOTIATION": 8,
    "AGREED": 3,
    "CONTRACT_PENDING": 2,
    "UNDER_CONTRACT": 4,
    "CLOSED": 15,
    "CANCELLED": 5
  },
  "openCount": 19,
  "closedCount": 15,
  "cancelledCount": 5,
  "closedVolume": 185000000000,
  "commissionTotalClosed": 3200000000,
  "commissionUnsettled": 450000000
}
```

`openCount` = همه غیر از CLOSED/CANCELLED.

---

## ۷) شکل `DealResponse` کامل

```json
{
  "id": "6bb46cd1eaf5a068581bf401",
  "code": "D-0012",
  "title": "فروش — آپارتمان سعادت‌آباد — علی رضایی",
  "type": "SALE",
  "status": "UNDER_CONTRACT",
  "statusChangedAt": "2026-09-13T18:00:00Z",
  "propertyId": "aa11...",
  "leadId": "bb22...",
  "primaryConsultantId": "cc33...",
  "collaboratorIds": [],
  "parties": [
    {
      "customerId": "buyer1",
      "role": "BUYER",
      "isPrimary": true,
      "note": ""
    },
    {
      "customerId": "seller1",
      "role": "SELLER",
      "isPrimary": true,
      "note": ""
    }
  ],
  "financials": {
    "agreedPrice": 12500000000,
    "depositAmount": 500000000,
    "mortgageAmount": null,
    "rentAmount": null,
    "rentDurationMonths": null,
    "leaseStart": null,
    "leaseEnd": null,
    "paymentTerms": "۳۰٪ قرارداد، مانده سند",
    "currency": "IRR"
  },
  "commission": {
    "totalAmount": 250000000,
    "fromDemandSide": 125000000,
    "fromSupplySide": 125000000,
    "consultantShareAmount": 175000000,
    "agencyShareAmount": 75000000,
    "settlementStatus": "UNSETTLED",
    "settledAt": null,
    "notes": ""
  },
  "contract": {
    "status": "SIGNED",
    "kind": "SALE_AGREEMENT",
    "number": "M-1404-88",
    "trackingCode": null,
    "signedAt": "2026-09-13T17:30:00Z",
    "registeredAt": null,
    "notes": ""
  },
  "documents": [],
  "closedSnapshot": null,
  "expectedCloseDate": "2026-10-15T00:00:00Z",
  "agreedAt": "2026-09-12T12:00:00Z",
  "contractSignedAt": "2026-09-13T17:30:00Z",
  "closedAt": null,
  "cancelledAt": null,
  "cancelReason": null,
  "notes": "مذاکره بعد از بازدید دوم",
  "createdBy": "cc33...",
  "createdAt": "2026-09-10T10:00:00Z",
  "updatedAt": "2026-09-13T18:00:00Z"
}
```

---

## ۸) DTOهای Backend (پیشنهادی)

هم‌نام با الگوی Lead:

```text
CreateDealRequest
UpdateDealRequest
TransitionDealRequest
ListDealsQuery
DealResponse
DealListItem
PaginatedDealsResponse
DealStatsSummary
DealPartyInput
DealFinancialsInput
DealCommissionInput
DealContractInput
```

Validate tags مثل Lead با `oneof=...`.

---

## ۹) وابستگی به ماژول‌های موجود

| وابستگی | استفاده |
|----------|---------|
| `customer` | وجود partyها؛ sync نقش |
| `property` | وجود فایل؛ خواندن owner/dealType؛ آپدیت status |
| `lead` | وجود لید؛ sync stage |
| `user` | مشاور/ایجادکننده |
| `permission` | ماژول `DEALS` |
| `seed` | ماتریس پیش‌فرض DEALS |

ترتیب پیاده‌سازی پیشنهادی کد (بعد از تأیید این سند):

1. `permission` + seed: افزودن `DEALS`  
2. `deal` entity/dto/repo/service/handler + indexes  
3. wire در `main` / router  
4. side-effect Property/Lead داخل `deal.Service.Transition`  
5. stats endpoint  
6. سپس Frontend types + service + UI  

---

## ۱۰) خارج از MVP این سند (عمداً نیست)

- `POST /deals/:id/reopen`
- Offer history / پیشنهادهای چندمرحله‌ای
- CommissionPlan / split engine / cap
- Contract PDF templates
- اتصال سامانه کاتب / e-sign
- Activity API با `dealId` (تا وقتی Activity هنوز mock است)
- Soft-delete و archive معامله
- Multi-agency / co-broker deal
- PARTICIPATION financial schema غنی

---

## ۱۱) معیار پذیرش فاز ۲الف (Backend)

- [x] CRUD Deal با pagination/filter
- [x] Transition با state machine و پیام خطای واضح
- [x] جلوگیری از دو Deal فعال روی یک Property
- [x] Side-effect صحیح Property و Lead روی CLOSED/CANCELLED/RESERVED
- [x] کمیسیون embed + settlementStatus
- [x] آپلود/حذف document
- [x] `code` یکتا خودکار
- [x] RBAC ماژول `DEALS`
- [x] `GET /deals/stats/summary`
- [x] تست‌های واحد برای transition و mismatch type/intent

---

## ۱۲) گام بعدی پس از این سند

1. تأیید نهایی همین مشخصات (این فایل)  
2. پیاده‌سازی Backend `internal/deal`  
3. به‌روزرسانی فرانت: types + `deal-service` + صفحات لیست/جزئیات  
4. اتصال نمودارهای Reports به stats واقعی  

**این سند مرجع پیاده‌سازی است؛ در صورت تعارض با یادداشت‌های فاز ۱ دربارهٔ «بستن فقط با Lead.CLOSED»، برای گزارش معاملهٔ رسمی Deal اولویت دارد.**
