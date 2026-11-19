# مستندات تغییرات — احراز هویت، مدیریت کاربران و مجوزها

تاریخ: ۱۴۰۴/۰۶/۲۰ (Sep 11, 2026)  
محدوده: Backend (Go/Echo/Mongo) + Frontend (Next.js)  
پایه API: `http://localhost:8080`  
پیشوند: `/api/v1`  
فرمت JSON: **camelCase**

---

## ۱) خلاصه تغییرات

### Backend
- تکمیل ماژول **User** (Mongo واقعی، CRUD بدون hard-delete)
- ماژول جدید **Permission** (ماتریس نقش×ماژول×عملیات)
- **Auth واقعی** با JWT + session در Mongo (login / refresh / logout / logout-all / change-password)
- Middleware **RequirePermission** برای RBAC
- Seed خودکار در `APP_ENV=development`
- Bootstrap خودکار `SUPER_ADMIN` در همه محیط‌ها (اگر هیچ مدیر ارشدی نباشد): نام `سوپرادمین`، ایمیل `superadmin@amlak.ir` با رمز از `BOOTSTRAP_SUPERADMIN_PASSWORD`

### Frontend
- اتصال Login، Users، Permissions به API واقعی
- فیلد رمز عبور در فرم کاربر
- فعال/غیرفعال به‌جای حذف
- صفحه مجوزها فقط برای `SUPER_ADMIN`
- Logout در نوبار، سایدبار و تنظیمات
- پاپ‌آپ پروفایل روی آواتار نوبار
- گارد مسیر (`PermissionGuard`) برای هدایت URL غیرمجاز به داشبورد
- بارگذاری مجوزهای کاربر از `/permissions/me` (نه ماتریس کامل)

---

## ۲) نقش‌ها، ماژول‌ها و عملیات

### Roles
| مقدار | توضیح |
|--------|--------|
| `SUPER_ADMIN` | مدیر ارشد — همه مجوزها؛ ویرایش ماتریس فقط برای او |
| `MANAGER` | مدیر |
| `CONSULTANT` | مشاور |
| `ASSISTANT` | دستیار |

### Modules
`CUSTOMERS` · `PROPERTIES` · `ACTIVITIES` · `LEADS` · `DEALS` · `REPORTS` · `USERS` · `SETTINGS` · `CHAT` · `MARKETING`

### Actions
`VIEW` · `CREATE` · `UPDATE` · `DELETE` · `EXPORT` · `DOWNLOAD` · `PRINT` · `REASSIGN` · `VIEW_ORG`

`REASSIGN` روی ماژول‌های `LEADS` و `DEALS`: انتقال مالکیت (`assignedConsultantId` / `primaryConsultantId`) به کاربر دیگر. Seed پیش‌فرض فقط برای `SUPER_ADMIN` و `MANAGER`.

`VIEW_ORG` روی ماژول `REPORTS`: مشاهده KPI/گزارش با دانهٔ سازمانی (کل آژانس). مدیران ارشد/مدیر بدون این مجوز هم سازمانی می‌بینند (بر اساس نقش). Seed پیش‌فرض فقط برای `SUPER_ADMIN` و `MANAGER`؛ برای `CONSULTANT` / `ASSISTANT` پیش‌فرض خاموش است و از ماتریس مجوزها روشن می‌شود.

### Row-level visibility (Leads / Deals)

| نقش | لید | دیال |
|-----|-----|------|
| `SUPER_ADMIN` / `MANAGER` | همه | همه |
| `CONSULTANT` / `ASSISTANT` | فقط `assignedConsultantId = خود` | `primaryConsultantId = خود` یا عضو `collaboratorIds` |

تغییر مالک بدون `REASSIGN` → `403`. استخر Claim در این فاز نیست.

ایجاد معامله روی یک فایل و بستن آن (`CLOSED`) فقط برای مشاور صاحب فایل (`property.consultantId`) یا مدیر است؛ اعضای تیم فایل مجاز نیستند.

---

## ۳) احراز هویت (Header)

برای مسیرهای محافظت‌شده:

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

خطاهای رایج:
| HTTP | معنی |
|------|------|
| `400` | بدنه نامعتبر / اعتبارسنجی |
| `401` | توکن نامعتبر یا منقضی / لاگین اشتباه |
| `403` | عدم دسترسی (مجوز یا نقش) |
| `404` | یافت نشد |
| `409` | تداخل (مثلاً ایمیل تکراری) |

---

## ۴) API — Health

### `GET /health`
عمومی (بدون JWT)

**خروجی `200`:**
```json
{
  "status": "ok",
  "service": "amlak-api",
  "env": "development",
  "mongo": true,
  "redis": true
}
```

---

## ۵) API — Auth

### `POST /api/v1/auth/login`
عمومی

**ورودی:**
```json
{
  "email": "sohrab.kiani@paliz.ir",
  "password": "123456"
}
```

| فیلد | نوع | قوانین |
|------|-----|--------|
| `email` | string | required, email |
| `password` | string | required, min=6 |

**خروجی `200`:**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "expiresAt": "2026-09-11T17:00:00Z",
  "user": {
    "id": "66f1a2b3c4d5e6f7a8b9c0d1",
    "name": "سهراب کیانی",
    "email": "sohrab.kiani@paliz.ir",
    "phone": "09121110001",
    "role": "SUPER_ADMIN",
    "avatar": "https://i.pravatar.cc/150?img=12",
    "department": "مدیریت",
    "isActive": true,
    "createdAt": "2025-01-05T08:00:00Z",
    "updatedAt": "2026-09-11T16:00:00Z"
  }
}
```

**خطاها:** `401` — ایمیل/رمز اشتباه یا حساب غیرفعال

---

### `POST /api/v1/auth/refresh`
عمومی

**ورودی:**
```json
{
  "refreshToken": "<jwt>"
}
```

**خروجی `200`:** همان شکل `TokenResponse` لاگین (توکن‌های جدید + `user`)

**خطاها:** `401` — refresh نامعتبر/منقضی

---

### `POST /api/v1/auth/logout`
عمومی (بدنه اختیاری)

**ورودی:**
```json
{
  "refreshToken": "<jwt>"
}
```

**خروجی `200`:**
```json
{
  "ok": true,
  "message": "logged out"
}
```

اثر: حذف session مربوط به refreshToken از Mongo. فرانت همزمان localStorage را پاک می‌کند.

---

### `POST /api/v1/auth/logout-all`
نیاز به JWT

**ورودی:** بدنه خالی `{}` کافی است

**خروجی `200`:**
```json
{
  "ok": true,
  "message": "logged out from all sessions"
}
```

اثر: حذف همه sessionهای همان `userId`

---

### `POST /api/v1/auth/change-password`
نیاز به JWT — تغییر رمز خود کاربر

**ورودی:**
```json
{
  "currentPassword": "123456",
  "newPassword": "new-secret-1"
}
```

| فیلد | قوانین |
|------|--------|
| `currentPassword` | الزامی |
| `newPassword` | الزامی، حداقل ۸ نویسه، باید با رمز فعلی متفاوت باشد |

**رفتار امنیتی:**
- تأیید رمز فعلی قبل از تغییر
- حداکثر ۵ تلاش ناموفق در ۱۵ دقیقه برای هر کاربر (`429`)
- پس از موفقیت: همه sessionها باطل می‌شوند و یک جفت توکن تازه برای همین دستگاه برمی‌گردد (همان شکل `TokenResponse` لاگین)

**خروجی `200`:** `TokenResponse`  
**خطاها:** `401` رمز فعلی اشتباه · `400` اعتبارسنجی · `429` rate limit

---

### `GET /api/v1/auth/sessions`
نیاز به JWT — لیست نشست‌های فعال (منقضی‌نشده)

برای تشخیص نشست فعلی، هدر اختیاری:
```http
X-Refresh-Token: <refresh jwt>
```

**خروجی `200`:**
```json
{
  "sessions": [
    {
      "id": "...",
      "userAgent": "Mozilla/5.0 ...",
      "ip": "127.0.0.1",
      "createdAt": "RFC3339",
      "lastSeenAt": "RFC3339",
      "expiresAt": "RFC3339",
      "isCurrent": true
    }
  ]
}
```

`refreshToken` هرگز در پاسخ برنمی‌گردد.

---

### `DELETE /api/v1/auth/sessions/:id`
نیاز به JWT — ابطال یک نشست متعلق به کاربر فعلی

**خروجی `200`:**
```json
{ "ok": true, "message": "session revoked" }
```

---

## ۶) API — Users

همه به‌جز موارد ذکرشده نیاز به JWT دارند.  
مجوزها روی ماژول `USERS` اعمال می‌شود (به‌جز `/users/active`).

### شکل مشترک `User` در پاسخ
```json
{
  "id": "string",
  "name": "string",
  "email": "string",
  "phone": "string",
  "role": "SUPER_ADMIN|MANAGER|CONSULTANT|ASSISTANT",
  "avatar": "string",
  "department": "string",
  "isActive": true,
  "createdAt": "RFC3339",
  "updatedAt": "RFC3339"
}
```
رمز عبور به‌طور پیش‌فرض در پاسخ برنمی‌گردد. فقط برای **مدیر ارشد (`SUPER_ADMIN`)** و فقط روی نقش‌های `MANAGER` / `CONSULTANT` / `ASSISTANT` فیلد اختیاری `password` (رمز قابل‌نمایش) در پاسخ `GET/PUT /users` و لیست کاربران برمی‌گردد. رمز سایر مدیران ارشد و پاسخ `/users/me` هرگز شامل رمز نیست.

### شکل Pagination
```json
{
  "page": 1,
  "limit": 10,
  "total": 7,
  "totalPages": 1,
  "hasNextPage": false,
  "hasPrevPage": false
}
```

---

### `GET /api/v1/users`
مجوز: `USERS.VIEW`

**Query:**
| پارامتر | پیش‌فرض | توضیح |
|---------|---------|--------|
| `page` | `1` | شماره صفحه |
| `limit` | `10` | حداکثر ۱۰۰ |
| `search` | — | جستجو در name / email / phone |
| `sortBy` | `name` | `name` \| `email` \| `createdAt` \| `role` |
| `sortOrder` | `asc` | `asc` \| `desc` |
| `role` | — | فیلتر نقش |
| `isActive` | — | `true` / `false` |

**خروجی `200`:**
```json
{
  "data": [ /* User[] */ ],
  "pagination": { /* PaginationMeta */ }
}
```

---

### `GET /api/v1/users/active`
JWT (بدون چک `USERS.VIEW`) — برای dropdownها

**خروجی `200`:**
```json
[ /* User[] — فقط isActive=true، تا ۱۰۰ مورد */ ]
```

---

### `GET /api/v1/users/me`
JWT — پروفایل کاربر لاگین‌شده

**خروجی `200`:** یک `User`

---

### `PUT /api/v1/users/me`
JWT — به‌روزرسانی پروفایل خود کاربر

**ورودی (همه اختیاری):**
```json
{
  "name": "نام جدید",
  "email": "new@paliz.ir",
  "phone": "0912..."
}
```

**خروجی `200`:** `User`  
**خطا:** `409` ایمیل تکراری

---

### `POST /api/v1/users/me/avatar`
JWT — آپلود آواتار (multipart)

| فیلد فرم | نوع | توضیح |
|----------|-----|--------|
| `avatar` | file | jpeg / png / webp / gif — حداکثر `UPLOAD_MAX_MB` (پیش‌فرض ۵MB) |

**خروجی `200`:** `User` با `avatar` مثل `/uploads/avatars/{userId}.jpg`  
فایل‌ها به‌صورت استاتیک از `GET /uploads/...` سرو می‌شوند.

---

### `DELETE /api/v1/users/me/avatar`
JWT — حذف آواتار

**خروجی `200`:** `User` با `avatar: ""`

---

### `GET /api/v1/users/:id`
مجوز: `USERS.VIEW`

**خروجی `200`:** یک `User`  
**خطا:** `404`

---

### `POST /api/v1/users`
مجوز: `USERS.CREATE`

**ورودی:**
```json
{
  "name": "علی رضایی",
  "email": "ali@paliz.ir",
  "password": "123456",
  "phone": "09120000000",
  "role": "CONSULTANT",
  "avatar": "",
  "department": "فروش",
  "isActive": true
}
```

| فیلد | الزامی | قوانین |
|------|--------|--------|
| `name` | بله | min 2 |
| `email` | بله | email, یکتا |
| `password` | بله | min 6 |
| `role` | بله | یکی از ۴ نقش |
| `phone` | خیر | — |
| `avatar` | خیر | — |
| `department` | خیر | — |
| `isActive` | خیر | پیش‌فرض `true` |

**قوانین کسب‌وکار:**
- فقط `SUPER_ADMIN` می‌تواند کاربر با نقش `SUPER_ADMIN` بسازد

**خروجی `201`:** `User`  
**خطا:** `409` ایمیل تکراری · `403` ارتقا نقش غیرمجاز

---

### `PUT /api/v1/users/:id`
مجوز: `USERS.UPDATE`

**ورودی (همه فیلدها اختیاری):**
```json
{
  "name": "نام جدید",
  "email": "new@paliz.ir",
  "password": "optional-new-password",
  "phone": "0912...",
  "role": "MANAGER",
  "avatar": "",
  "department": "...",
  "isActive": true
}
```

**قوانین:**
- تغییر به `SUPER_ADMIN` فقط توسط سوپرادمین
- تنزیل/غیرفعال کردن آخرین سوپرادمین فعال ممنوع
- کاربر نمی‌تواند خودش را غیرفعال کند (از طریق status)

**خروجی `200`:** `User`

---

### `PATCH /api/v1/users/:id/status`
مجوز: `USERS.UPDATE`

**ورودی:**
```json
{
  "isActive": false
}
```

**خروجی `200`:** `User` به‌روزشده

**نکته:** حذف سخت (hard delete) وجود ندارد؛ فقط فعال/غیرفعال.

---

## ۶ب) API — Agency (هویت برند)

پروفایل singleton آژانس برای نام، لوگو، رنگ، تماس و شبکه‌های اجتماعی.

### `GET /api/v1/agency`
عمومی (بدون JWT) — برای لندینگ و صفحه ورود

**خروجی `200`:** آبجکت Agency با فیلدهای camelCase  
(`name`, `shortName`, `englishName`, `suffix`, `tagline`, `logoLightUrl`, `logoDarkUrl`, `primaryColor`, `phone`, `mobile`, `whatsapp`, `email`, `supportEmail`, `address`, `website`, `instagram`, `telegram`, `linkedin`, `welcomeMessage`, …)

### `PUT /api/v1/agency`
JWT + `SETTINGS.UPDATE`  
بدنه: partial update (همه فیلدها اختیاری؛ `primaryColor` باید hex باشد مثل `#480010`)

### `POST /api/v1/agency/logo`
JWT + `SETTINGS.UPDATE`  
multipart: فیلد `logo` + `variant` = `light` | `dark`

Seed پیش‌فرض با برندینگ پالیز؛ در `APP_ENV=development` برای نقش `MANAGER` نیز `SETTINGS.UPDATE` در seed جدید اضافه شده (روی دیتابیس از قبل seed‌شده باید از صفحه مجوزها فعال شود).

---

## ۷) API — Permissions

### `GET /api/v1/permissions/me`
JWT — بدون نیاز به `USERS.VIEW`  
برای bootstrap سایدبار و گارد مسیر

**خروجی `200`:**
```json
[
  {
    "id": "...",
    "role": "MANAGER",
    "module": "CUSTOMERS",
    "actions": ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT", "DOWNLOAD", "PRINT"]
  }
]
```

---

### `GET /api/v1/permissions`
مجوز: `USERS.VIEW`  
ماتریس کامل همه نقش‌ها

**خروجی `200`:** `Permission[]`

---

### `GET /api/v1/permissions/roles/:role`
مجوز: `USERS.VIEW`  
مثال: `/api/v1/permissions/roles/MANAGER`

**خروجی `200`:** `Permission[]` برای همان نقش

---

### `PATCH /api/v1/permissions`
JWT — **فقط `SUPER_ADMIN`** (در سرویس enforce می‌شود)  
Toggle فوری یک action

**ورودی:**
```json
{
  "role": "MANAGER",
  "module": "SETTINGS",
  "action": "VIEW",
  "enabled": false
}
```

**خروجی `200`:**
```json
{
  "id": "...",
  "role": "MANAGER",
  "module": "SETTINGS",
  "actions": []
}
```

**خطاها:**
- `403` اگر caller سوپرادمین نباشد
- `403` اگر `role` هدف برابر `SUPER_ADMIN` باشد (ماتریس سوپرادمین قفل است)

---

### `POST /api/v1/permissions/roles/:role/reset`
JWT — **فقط `SUPER_ADMIN`**

رفتار reset برای نقش‌های غیر سوپرادمین: همه `actions` برای همه ماژول‌ها خالی می‌شود (`[]`).

**خروجی `200`:** `Permission[]` پس از reset

**خطا:** `403` برای reset کردن خود `SUPER_ADMIN`

---

## ۸) Seed توسعه (Development)

با `APP_ENV=development` هنگام استارت API، اگر collection خالی باشد seed می‌شود.

### Bootstrap مدیر ارشد (همه محیط‌ها شامل production)

هنگام استارت API، اگر هیچ کاربری با نقش `SUPER_ADMIN` نباشد و `BOOTSTRAP_SUPERADMIN_PASSWORD` ست شده باشد، یک حساب ساخته می‌شود:

| فیلد | مقدار |
|------|--------|
| نام | سوپرادمین |
| ایمیل | `superadmin@amlak.ir` |
| نقش | `SUPER_ADMIN` |

اگر قبلاً حداقل یک `SUPER_ADMIN` وجود داشته باشد، هیچ کاری نمی‌کند. بعد از اولین ورود رمز را عوض کنید؛ می‌توانید متغیر را از `.env` پاک کنید.

رمز همه کاربران seed توسعه: **`123456`**

| ایمیل | نقش |
|--------|------|
| `sohrab.kiani@paliz.ir` | SUPER_ADMIN |
| `negar.mohammadi@paliz.ir` | MANAGER |
| `arash.rezaei@paliz.ir` | CONSULTANT |
| `mahsa.karimi@paliz.ir` | CONSULTANT |
| `bahrad.taheri@paliz.ir` | CONSULTANT |
| `samanah.ahmadi@paliz.ir` | CONSULTANT |
| `reza.moradi@paliz.ir` | ASSISTANT |

مجوزها مطابق seed فرانت (`permissions.json`) در collection `role_permissions` ذخیره می‌شوند.

---

## ۹) مدل داده MongoDB

### Collection: `users`
```js
{
  _id: ObjectId,
  name: String,
  email: String,          // unique, lowercase
  passwordHash: String,   // bcrypt
  passwordPlain: String,  // recoverable copy for SUPER_ADMIN reveal (staff roles only in API)
  phone: String,
  role: String,
  avatar: String,
  department: String,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Collection: `role_permissions`
```js
{
  _id: ObjectId,
  role: String,
  module: String,
  actions: [String],
  updatedAt: Date,
  updatedBy: String
}
// unique index: { role: 1, module: 1 }
```

### Collection: `sessions`
```js
{
  _id: ObjectId,
  userId: String,
  refreshToken: String,   // SHA-256 hash
  expiresAt: Date,        // TTL index
  createdAt: Date
}
```

---

## ۱۰) تغییرات Frontend (جزئیات)

### سرویس‌ها
| فایل | نقش |
|------|-----|
| `services/http-client.ts` | fetch + Bearer + refresh خودکار روی ۴۰۱ |
| `services/auth-token.ts` | ذخیره token و user در localStorage |
| `services/auth-service.ts` | login / resolveSession / logout / logoutAll |
| `services/user-service.ts` | CRUD کاربران روی API |
| `services/permission-service.ts` | ماتریس + `/me` + toggle + reset |

### استورها
- `user-store`: session JWT، `loggingOut`، `logout` / `logoutAll`، `setUserActive`
- `permission-store`: `fetchMyPermissions`، `fetchAllPermissions`، `ready`، `reset`

### UI
- `/users`: رمز در create، فعال/غیرفعال، pagination سروری
- `/permissions`: فقط `SUPER_ADMIN`؛ بدون دکمه Save جعلی
- نوبار آواتار: کارت پروفایل + لینک تب‌های تنظیمات
- سایدبار: دکمه خروج + فیلتر نقش برای «مجوزها»
- `PermissionGuard`: مسیر بدون دسترسی → ریدایرکت به `/dashboard` بدون نمایش محتوا
- تنظیمات: مسیر `/settings` برای همه کاربران لاگین‌شده باز است؛ تب‌های «هویت آژانس» و «تنظیمات سیستم» با `SETTINGS.VIEW` gated می‌شوند (پروفایل و امنیت همیشه در دسترس). ویرایش هویت آژانس نیاز به `SETTINGS.UPDATE` دارد.
- هویت آژانس: `GET /api/v1/agency` عمومی؛ `PUT /api/v1/agency` و `POST /api/v1/agency/logo` با JWT + `SETTINGS.UPDATE`
- امنیت: تغییر رمز واقعی (`POST /auth/change-password`) با تأیید رمز فعلی، حداقل ۸ نویسه، rate-limit، و ابطال نشست‌های دیگر + توکن تازه برای همین دستگاه
- امنیت: لیست نشست‌های فعال (`GET /auth/sessions`) + ابطال تکی (`DELETE /auth/sessions/:id`) با برچسب «این دستگاه»
- JWT شامل `sid` است و middleware در هر درخواست فعال بودن نشست را در Mongo چک می‌کند؛ ابطال نشست → خروج فوری دستگاه مقابل (با probe دوره‌ای در فرانت)

### Env
```env
# Frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:8080
```

---

## ۱۱) اجرای محلی

```bash
# Backend
cd Backend
docker compose up -d mongo redis
go run ./cmd/api

# Frontend
cd Frontend
npm run dev
```

تست لاگین:
```bash
curl -s http://localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"sohrab.kiani@paliz.ir","password":"123456"}'
```

---

## ۱۲) خارج از محدوده این فاز

- Customers / Properties / Activities / Leads / Reports (هنوز mock در فرانت)
- Register عمومی / forgot password
- اتصال کامل داشبورد به APIهای غیر از Users

---

## ۱۳) نقشه فایل‌های کلیدی Backend

```
Backend/internal/auth/          # login, refresh, logout, sessions
Backend/internal/user/          # entity, dto, repo, service, handler (+ me/avatar)
Backend/internal/permission/    # matrix RBAC
Backend/internal/seed/          # development seed
Backend/pkg/storage/            # local avatar uploads
Backend/pkg/middleware/         # JWTAuth, RequirePermission
Backend/cmd/api/bootstrap/      # DI + routes + static /uploads
```
