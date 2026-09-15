# مستندات تغییرات — Customers، Leads و Properties (CRM)

تاریخ: ۱۴۰۴/۰۶/۲۱ (Sep 12, 2026)  
محدوده: Backend (Go/Echo/Mongo) + Frontend (Next.js)  
پایه API: `http://localhost:8080`  
پیشوند: `/api/v1`  
فرمت JSON: **camelCase**  
مرجع دامنه: [`docs/CRM_DOMAIN_MODEL.md`](./CRM_DOMAIN_MODEL.md)  
مرجع Auth/RBAC: [`docs/AUTH_USERS_PERMISSIONS.md`](./AUTH_USERS_PERMISSIONS.md)

---

## ۱) خلاصه تغییرات

### ۱.۱ مدل دامنه (اصول)
| مفهوم | معنی |
|--------|------|
| **Customer** | هویت یک‌بار مشتری؛ نقش‌ها چندتایی (`roles[]`) |
| **Lead** | قصد تقاضا (خرید/اجاره) + مرحله قیف |
| **Property** | فایل ملکی / عرضه؛ `dealType` روی فایل است |
| **User** | کاربر سیستم (مشاور) — جدا از Customer |

نقش‌های مشتری (`CustomerRole`):  
`BUYER` · `SELLER` · `TENANT` · `LANDLORD` · `INVESTOR` · `PARTICIPATION_PARTNER`

مراحل قیف لید (`Lead.stage` / همان `FollowUpStatus`):  
`NEW` · `CONTACTED` · `INTERESTED` · `NEGOTIATION` · `CLOSED` · `LOST`

قصد لید (`Lead.intent`): `BUY` · `RENT`

نوع معامله فایل (`Property.dealType`):  
`SALE` · `PRE_SALE` · `RENT` · `PARTICIPATION`

وضعیت فایل (`Property.status`):  
`AVAILABLE` · `RESERVED` · `SOLD` · `RENTED` · `ARCHIVED`

نوع ملک (`propertyType`):  
`APARTMENT` · `HOUSE` · `VILLA` · `OFFICE` · `SHOP` · `LAND`

### ۱.۲ Backend
ماژول‌های جدید زیر `Backend/internal/`:

| پکیج | Collection Mongo | مسیر API |
|------|------------------|----------|
| `customer/` | `customers` | `/api/v1/customers` |
| `lead/` | `leads` | `/api/v1/leads` |
| `property/` | `properties` | `/api/v1/properties` |

الگوی لایه‌ها (مثل User): `entity` → `dto` → `mapper` → `repository` → `service` → `handler`  
RBAC با ماژول‌های `CUSTOMERS` / `LEADS` / `PROPERTIES`  
ایندکس یکتا: `customers.mobile`؛ `customers.nationalCode` (partial، فقط اگر پر باشد)؛ `properties.code`

### ۱.۳ Frontend
| بخش | وضعیت |
|-----|--------|
| Types (`Customer.roles`، موجودیت `Lead`) | انجام شد |
| فرم/لیست مشتری چندنقش | انجام شد |
| صفحه قیف و لید + ایجاد لید | انجام شد |
| تب لید روی کارت مشتری | انجام شد |
| `customer-service` / `lead-service` → API واقعی | انجام شد |
| ویزارد افزودن ملک (`/properties/new`) | UI موجود |
| `property-service` | **هنوز mock** (به API واقعی وصل نشده) |

### ۱.۴ جریان کاری مشاور (خلاصه)
- **خرید/اجاره:** مشتری + لید در قیف  
- **فروش/اجاره‌دادن/مشارکت:** مشتری + فایل ملکی (`Property`)  
- یک مشتری می‌تواند هم‌زمان چند نقش، چند لید و چند فایل داشته باشد

---

## ۲) احراز هویت و خطاها

همه endpointهای زیر JWT لازم دارند:

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

| HTTP | معنی |
|------|------|
| `400` | اعتبارسنجی / مشتری مالک نامعتبر |
| `401` | توکن نامعتبر یا منقضی |
| `403` | بدون مجوز ماژول |
| `404` | یافت نشد |
| `409` | تداخل (موبایل/کدملی/کد فایل تکراری) |

ساختار خطای رایج:
```json
{ "message": "mobile already exists" }
```

---

## ۳) Pagination مشترک (لیست‌ها)

**خروجی لیست‌ها:**
```json
{
  "data": [ /* آرایه آیتم‌ها */ ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

Query مشترک (در صورت پشتیبانی endpoint):
| پارامتر | پیش‌فرض | توضیح |
|---------|---------|--------|
| `page` | `1` | |
| `limit` | `10` (max `100`) | |
| `search` | — | جستجوی متنی |
| `sortBy` | بسته به ماژول | |
| `sortOrder` | `asc` یا `desc` | |

---

## ۴) API — Customers

ماژول مجوز: `CUSTOMERS`  
اقدامات: `VIEW` · `CREATE` · `UPDATE`

### ۴.۱ `GET /api/v1/customers`
مجوز: `CUSTOMERS:VIEW`

**Query:**
| پارامتر | مثال | توضیح |
|---------|------|--------|
| `page` | `1` | |
| `limit` | `10` | |
| `search` | `حسین` | نام، موبایل، تلفن، ایمیل، کدملی |
| `sortBy` | `createdAt` \| `name` \| `mobile` \| `updatedAt` | پیش‌فرض `createdAt` |
| `sortOrder` | `asc` \| `desc` | |
| `role` | `BUYER` | فیلتر روی آرایه `roles` (contains) |
| `assignedConsultantId` | ObjectId کاربر | |
| `isActive` | `true` \| `false` | |

**خروجی `200`:** `PaginatedCustomersResponse` (شکل §۳ با آیتم‌های `CustomerResponse`)

مثال آیتم:
```json
{
  "id": "6aa46c2ddaf96be7c400b2c5",
  "name": "تست مشتری",
  "phone": "02122009999",
  "mobile": "09122900341",
  "email": "test.customer@example.com",
  "nationalCode": "0065079735",
  "roles": ["BUYER", "SELLER"],
  "notes": "از API",
  "assignedConsultantId": "6aa4316501e89213702bd410",
  "tags": ["تست"],
  "isActive": true,
  "createdAt": "2026-09-11T21:01:33Z",
  "updatedAt": "2026-09-11T21:01:33Z"
}
```

---

### ۴.۲ `GET /api/v1/customers/:id`
مجوز: `CUSTOMERS:VIEW`

**خروجی `200`:** یک `CustomerResponse`  
**خروجی `404`:** یافت نشد

---

### ۴.۳ `POST /api/v1/customers`
مجوز: `CUSTOMERS:CREATE`  
وضعیت موفقیت: **`201`**

**ورودی:**
```json
{
  "name": "حسین عباسی",
  "phone": "02122001001",
  "mobile": "09121001001",
  "email": "hossein@example.com",
  "nationalCode": "0012345001",
  "roles": ["BUYER"],
  "notes": "به دنبال آپارتمان",
  "assignedConsultantId": "<userId>",
  "tags": ["فوری"],
  "isActive": true
}
```

| فیلد | الزامی | قوانین |
|------|--------|--------|
| `name` | بله | min 2 |
| `mobile` | بله | min 11؛ **یکتا** |
| `roles` | بله | حداقل ۱ نقش از enum بالا |
| `assignedConsultantId` | بله | id کاربر سیستم |
| `phone` | خیر | |
| `email` | خیر | فرمت email |
| `nationalCode` | خیر | اگر پر باشد **یکتا** |
| `notes` | خیر | |
| `tags` | خیر | آرایه رشته |
| `isActive` | خیر | پیش‌فرض `true` |

**خروجی `201`:** `CustomerResponse`  
**خروجی `409`:** `mobile already exists` / `nationalCode already exists`

---

### ۴.۴ `PUT /api/v1/customers/:id`
مجوز: `CUSTOMERS:UPDATE`

**ورودی (همه فیلدها اختیاری — partial):**
```json
{
  "name": "حسین عباسی",
  "roles": ["BUYER", "SELLER", "LANDLORD"],
  "notes": "به‌روز شد",
  "assignedConsultantId": "<userId>",
  "tags": ["فوری", "نقد"],
  "isActive": true
}
```

همان فیلدهای Create به‌صورت pointer/اختیاری.  
اگر `roles` ارسال شود باید حداقل یک نقش معتبر باشد.

**خروجی `200`:** `CustomerResponse`  
**خروجی `409`:** تداخل موبایل/کدملی

---

### ۴.۵ `PATCH /api/v1/customers/:id/status`
مجوز: `CUSTOMERS:UPDATE`  
(جایگزین hard-delete — soft-disable)

**ورودی:**
```json
{ "isActive": false }
```

**خروجی `200`:** `CustomerResponse` با `isActive` به‌روزشده

---

## ۵) API — Leads

ماژول مجوز: `LEADS`  
اقدامات: `VIEW` · `CREATE` · `UPDATE` · `REASSIGN` (انتقال `assignedConsultantId`)

لید باید به `customerId` موجود وصل شود؛ در غیر این صورت `400 customer not found`.

**Visibility (row-level):**
- `SUPER_ADMIN` / `MANAGER`: همه لیدها
- `CONSULTANT` / `ASSISTANT`: فقط لیدهایی که `assignedConsultantId` برابر کاربر جاری است (query `assignedConsultantId` برای دیگران نادیده گرفته می‌شود)
- تغییر `assignedConsultantId` فقط با `LEADS:REASSIGN`؛ در غیر این صورت `403`

### ۵.۱ `GET /api/v1/leads`
مجوز: `LEADS:VIEW`

**Query:**
| پارامتر | مثال | توضیح |
|---------|------|--------|
| `page` / `limit` | | |
| `search` | `سعادت` | notes، preferredAreas، source |
| `sortBy` | `updatedAt` \| `createdAt` \| `stage` | پیش‌فرض `updatedAt` |
| `sortOrder` | `asc` \| `desc` | پیش‌فرض desc |
| `intent` | `BUY` \| `RENT` | |
| `stage` | `NEW` … `LOST` | |
| `customerId` | ObjectId مشتری | |
| `assignedConsultantId` | ObjectId کاربر | فقط برای مدیر معنا دارد؛ مشاور همیشه به خود محدود است |

**خروجی `200`:** `PaginatedLeadsResponse`

مثال آیتم:
```json
{
  "id": "6aa46cd1eaf5a068581bf3ad",
  "customerId": "6aa46cd1eaf5a068581bf3ac",
  "intent": "BUY",
  "stage": "NEW",
  "source": "WALK_IN",
  "budgetMax": 8000000000,
  "propertyTypes": ["APARTMENT"],
  "preferredAreas": ["سعادت‌آباد"],
  "notes": "لید تست",
  "assignedConsultantId": "6aa4316501e89213702bd40e",
  "matchedPropertyIds": [],
  "createdAt": "2026-09-11T21:04:17Z",
  "updatedAt": "2026-09-11T21:04:17Z",
  "closedAt": null
}
```

---

### ۵.۲ `GET /api/v1/leads/:id`
مجوز: `LEADS:VIEW`  
**خروجی `200`:** `LeadResponse`  
**خروجی `404`:** یافت نشد

---

### ۵.۳ `POST /api/v1/leads`
مجوز: `LEADS:CREATE`  
وضعیت موفقیت: **`201`**

**ورودی:**
```json
{
  "customerId": "<customerId>",
  "intent": "BUY",
  "stage": "NEW",
  "source": "WALK_IN",
  "budgetMin": 5000000000,
  "budgetMax": 8000000000,
  "mortgageMax": null,
  "rentMax": null,
  "propertyTypes": ["APARTMENT"],
  "preferredAreas": ["سعادت‌آباد", "ولنجک"],
  "areaMin": 80,
  "areaMax": 140,
  "roomsMin": 2,
  "notes": "آپارتمان نوساز ترجیح دارد",
  "assignedConsultantId": "<userId>"
}
```

| فیلد | الزامی | قوانین |
|------|--------|--------|
| `customerId` | بله | باید وجود داشته باشد |
| `intent` | بله | `BUY` \| `RENT` |
| `assignedConsultantId` | خیر | پیش‌فرض کاربر جاری؛ assign به دیگری نیاز به `LEADS:REASSIGN` |
| `stage` | خیر | پیش‌فرض `NEW` |
| `source` | خیر | |
| `budgetMin` / `budgetMax` | خیر | معمولاً برای خرید |
| `mortgageMax` / `rentMax` | خیر | معمولاً برای اجاره |
| `propertyTypes` | خیر | مثلاً `APARTMENT` |
| `preferredAreas` | خیر | محله‌ها |
| `areaMin` / `areaMax` / `roomsMin` | خیر | |
| `notes` | خیر | |

اگر `stage` برابر `CLOSED` یا `LOST` باشد، `closedAt` خودکار ست می‌شود.

**خروجی `201`:** `LeadResponse`  
**خروجی `400`:** `customer not found` / stage نامعتبر

---

### ۵.۴ `PUT /api/v1/leads/:id`
مجوز: `LEADS:UPDATE`

**ورودی (partial):**
```json
{
  "stage": "NEGOTIATION",
  "budgetMax": 7500000000,
  "preferredAreas": ["سعادت‌آباد"],
  "notes": "بازدید اول انجام شد",
  "matchedPropertyIds": ["<propertyId>"]
}
```

| فیلد اختیاری | توضیح |
|---------------|--------|
| `intent` | `BUY` \| `RENT` |
| `stage` | با تغییر به CLOSED/LOST مقدار `closedAt` ست؛ در غیر این صورت `null` |
| `source` | |
| `budgetMin` / `budgetMax` / `mortgageMax` / `rentMax` | |
| `propertyTypes` / `preferredAreas` | |
| `areaMin` / `areaMax` / `roomsMin` | |
| `notes` | |
| `assignedConsultantId` | |
| `matchedPropertyIds` | رزرو برای matching بعدی |

**خروجی `200`:** `LeadResponse`

---

## ۶) API — Properties (پایه)

ماژول مجوز: `PROPERTIES`  
اقدامات: `VIEW` · `CREATE` · `UPDATE`

مالک باید مشتری موجود باشد (`ownerCustomerId`)؛ وگرنه `400 owner customer not found`.  
اگر `code` خالی باشد، به‌صورت خودکار `P-0001`، `P-0002`، … تولید می‌شود.

> **نکته فاز فعلی:** فیلدهای پایه فایل ملکی پیاده شده‌اند. فیلدهای گسترده ویزارد فرانت (مشارکت کامل، deed، amenities و …) هنوز در API ذخیره نمی‌شوند و فرانت همچنان mock است.

### ۶.۱ `GET /api/v1/properties`
مجوز: `PROPERTIES:VIEW`

**Query:**
| پارامتر | مثال | توضیح |
|---------|------|--------|
| `page` / `limit` | | |
| `search` | `سعادت` | title، code، address، city، district |
| `sortBy` | `createdAt` \| `price` \| `title` \| `updatedAt` | پیش‌فرض `createdAt` |
| `sortOrder` | `asc` \| `desc` | پیش‌فرض desc |
| `status` | `AVAILABLE` | |
| `dealType` | `SALE` | |
| `propertyType` | `APARTMENT` | |
| `ownerCustomerId` یا `ownerId` | ObjectId مشتری | |
| `consultantId` | ObjectId کاربر | |
| `city` | `تهران` | |

**خروجی `200`:** `PaginatedPropertiesResponse`

مثال آیتم:
```json
{
  "id": "6aa46de9d5b25df5cc51acfc",
  "code": "P-0001",
  "title": "آپارتمان تست سعادت‌آباد",
  "address": "",
  "city": "تهران",
  "district": "سعادت‌آباد",
  "area": 120,
  "price": 15000000000,
  "mortgage": 0,
  "rent": 0,
  "propertyType": "APARTMENT",
  "rooms": 3,
  "floor": 5,
  "parking": true,
  "elevator": true,
  "warehouse": false,
  "images": [],
  "coordinates": { "lat": 0, "lng": 0 },
  "status": "AVAILABLE",
  "ownerCustomerId": "6aa46c2ddaf96be7c400b2c5",
  "ownerId": "6aa46c2ddaf96be7c400b2c5",
  "consultantId": "6aa4316501e89213702bd40e",
  "description": "فایل تست API",
  "dealType": "SALE",
  "createdAt": "2026-09-11T21:08:57Z",
  "updatedAt": "2026-09-11T21:08:57Z"
}
```

`ownerId` alias همان `ownerCustomerId` برای سازگاری با فرانت قدیمی است.

---

### ۶.۲ `GET /api/v1/properties/:id`
مجوز: `PROPERTIES:VIEW`  
**خروجی `200`:** `PropertyResponse`  
**خروجی `404`:** یافت نشد

---

### ۶.۳ `POST /api/v1/properties`
مجوز: `PROPERTIES:CREATE`  
وضعیت موفقیت: **`201`**

**ورودی:**
```json
{
  "code": "",
  "title": "آپارتمان سعادت‌آباد",
  "address": "خیابان سرو",
  "city": "تهران",
  "district": "سعادت‌آباد",
  "area": 120,
  "price": 15000000000,
  "mortgage": 0,
  "rent": 0,
  "propertyType": "APARTMENT",
  "rooms": 3,
  "floor": 5,
  "parking": true,
  "elevator": true,
  "warehouse": false,
  "images": [],
  "coordinates": { "lat": 35.78, "lng": 51.37 },
  "status": "AVAILABLE",
  "ownerCustomerId": "<customerId>",
  "consultantId": "<userId>",
  "description": "نورگیر، نوساز",
  "dealType": "SALE"
}
```

| فیلد | الزامی | قوانین |
|------|--------|--------|
| `title` | بله | min 2 |
| `propertyType` | بله | enum نوع ملک |
| `dealType` | بله | `SALE` \| `PRE_SALE` \| `RENT` \| `PARTICIPATION` |
| `ownerCustomerID` | بله | مشتری موجود |
| `consultantId` | بله | کاربر سیستم |
| `code` | خیر | اگر خالی → تولید خودکار؛ اگر پر → **یکتا** |
| `status` | خیر | پیش‌فرض `AVAILABLE` |
| بقیه | خیر | مشخصات فیزیکی/قیمت/تصاویر |

**خروجی `201`:** `PropertyResponse`  
**خروجی `400`:** `owner customer not found`  
**خروجی `409`:** `property code already exists`

---

### ۶.۴ `PUT /api/v1/properties/:id`
مجوز: `PROPERTIES:UPDATE`

**ورودی (partial):**
```json
{
  "status": "RESERVED",
  "price": 14500000000,
  "description": "رزرو شد"
}
```

همه فیلدهای Create به‌صورت اختیاری قابل ارسال‌اند (pointer).  
تغییر `ownerCustomerId` دوباره وجود مشتری را چک می‌کند.

**خروجی `200`:** `PropertyResponse`

---

## ۷) جدول سریع endpointها

| Method | Path | مجوز | توضیح |
|--------|------|------|--------|
| GET | `/api/v1/customers` | CUSTOMERS:VIEW | لیست |
| GET | `/api/v1/customers/:id` | CUSTOMERS:VIEW | جزئیات |
| POST | `/api/v1/customers` | CUSTOMERS:CREATE | ایجاد (`201`) |
| PUT | `/api/v1/customers/:id` | CUSTOMERS:UPDATE | ویرایش |
| PATCH | `/api/v1/customers/:id/status` | CUSTOMERS:UPDATE | فعال/غیرفعال |
| GET | `/api/v1/leads` | LEADS:VIEW | لیست |
| GET | `/api/v1/leads/:id` | LEADS:VIEW | جزئیات |
| POST | `/api/v1/leads` | LEADS:CREATE | ایجاد (`201`) |
| PUT | `/api/v1/leads/:id` | LEADS:UPDATE | ویرایش / تغییر stage |
| GET | `/api/v1/properties` | PROPERTIES:VIEW | لیست |
| GET | `/api/v1/properties/:id` | PROPERTIES:VIEW | جزئیات |
| POST | `/api/v1/properties` | PROPERTIES:CREATE | ایجاد (`201`) |
| PUT | `/api/v1/properties/:id` | PROPERTIES:UPDATE | ویرایش |

---

## ۸) نگاشت Frontend

| سرویس فرانت | منبع داده |
|-------------|-----------|
| `services/customer-service.ts` | API واقعی `/api/v1/customers` |
| `services/lead-service.ts` | API واقعی `/api/v1/leads` |
| `services/property-service.ts` | **mock** `mock/properties.json` |
| حذف مشتری در UI | `PATCH .../status` با `isActive:false` |
| حذف لید در UI (اگر فراخوانی شود) | فعلاً stage → `LOST` |

صفحات مهم:
- `/customers` · `/customers/[id]` (تب لیدها + ایجاد لید)
- `/leads` (فیلتر stage/intent + دکمه لید جدید)
- `/properties` · `/properties/new` (ویزارد — هنوز mock)

---

## ۹) فایل‌های کلیدی Backend

```
Backend/internal/customer/   entity.go dto.go mapper.go repository.go service.go handler.go
Backend/internal/lead/       entity.go dto.go mapper.go repository.go service.go handler.go
Backend/internal/property/   entity.go dto.go mapper.go repository.go service.go handler.go
Backend/cmd/api/bootstrap/app.go      # wiring + EnsureIndexes
Backend/cmd/api/bootstrap/routes.go   # route registration + RBAC
```

---

## ۱۰) کارهای باقی‌مانده (خارج از این سند پیاده‌سازی)

1. اتصال `property-service` فرانت به API پایه  
2. گسترش API Property برای فیلدهای ویزارد (مشارکت، deed، amenities، …)  
3. Matching Lead ↔ Property  
4. **موجودیت Deal (فاز ۲الف)** — مشخصات قفل: [`CRM_DEALS_SCHEMA_API.md`](./CRM_DEALS_SCHEMA_API.md)  
5. Activity/Note با لینک به `leadId` / `propertyId` / `dealId`

---

## ۱۱) خلاصه یک‌خطی

**Customer = هویت چندنقشی؛ Lead = تقاضا در قیف؛ Property = عرضه فایل ملکی — هر سه API روی Mongo با JWT/RBAC آماده‌اند؛ فرانت مشتری و لید واقعی است، ملک هنوز mock.**
