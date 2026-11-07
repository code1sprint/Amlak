# مستندات فنی و محصول جامع — سامانه مدیریت ارتباط مشتریان املاک (AMLAK CRM)

> **نسخه مستند:** 1.1.0
> **محصول:** AMLAK Real Estate CRM  
> **نوع مستند:** مرجع فنی و محصولی کامل  
> **زبان پایه محصول:** فارسی (RTL) — تقویم جلالی  
> **مخاطب:** توسعه‌دهندگان، مدیران محصول، تحلیل‌گان کسب‌وکار، مدیران سیستم و تیم‌های پشتیبانی

---

## فهرست مندرجات

1. [نمای کلی معماری و هدف محصول](#1-نمای-کلی-معماری-و-هدف-محصول)
2. [تکنولوژی‌ها و پشته فنی](#2-تکنولوژی‌ها-و-پشته-فنی)
3. [ساختار پروژه و لایه‌بندی](#3-ساختار-پروژه-و-لایه‌بندی)
4. [مدل داده‌ای و دامنه کسب‌وکار](#4-مدل-داده‌ای-و-دامنه-کسبوکار)
5. [معماری جریان داده (Data Flow)](#5-معماری-جریان-داده-data-flow)
6. [احراز هویت، نشست و کنترل دسترسی (Auth & RBAC)](#6-احراز-هویت-نشست-و-کنترل-دسترسی-auth--rbac)
7. [ویژگی‌های کلیدی و امکانات سیستم](#7-ویژگیهای-کلیدی-و-امکانات-سیستم)
8. [مستندات تفکیک‌شده صفحات و ماژول‌ها](#8-مستندات-تفکیکشده-صفحات-و-ماژولها)
   - 8.1 [داشبورد (Dashboard)](#81-داشبورد-dashboard)
   - 8.2 [مشتریان (Customers)](#82-مشتریان-customers)
   - 8.3 [مشتری — صفحه جزئیات](#83-مشتری--صفحه-جزئیات)
   - 8.4 [املاک (Properties)](#84-املاک-properties)
   - 8.5 [ملک — صفحه جزئیات](#85-ملک--صفحه-جزئیات)
   - 8.6 [نقشه املاک (Map)](#86-نقشه-املاک-map)
   - 8.7 [جستجوی هوشمند (Smart Search)](#87-جستجوی-هوشمند-smart-search)
   - 8.8 [پیگیری‌ها و فعالیت‌ها (Follow-Ups)](#88-پیگیریها-و-فعالیتها-follow-ups)
   - 8.9 [آرشیو (Archive)](#89-آرشیو-archive)
   - 8.10 [گزارش‌ها (Reports)](#810-گزارشها-reports)
   - 8.11 [کاربران (Users)](#811-کاربران-users)
   - 8.12 [مجوزها (Permissions)](#812-مجوزها-permissions)
   - 8.13 [پشتیبانی (Support)](#813-پشتیبانی-support)
   - 8.14 [تنظیمات (Settings)](#814-تنظیمات-settings)
9. [پوسته اپلیکیشن (App Shell) و عناصر مشترک](#9-پوسته-اپلیکیشن-app-shell-و-عناصر-مشترک)
10. [وضعیت‌های سیستم، خطاها و پیغام‌ها](#10-وضعیت‌های-سیستم-خطاها-و-پیغام‌ها)
11. [قوانین تجاری (Business Rules)](#11-قوانین-تجاری-business-rules)
12. [پیکربندی، راه‌اندازی و توسعه](#12-پیکربندی-راهاندازی-و-توسعه)

---

## 1. نمای کلی معماری و هدف محصول

### ۱.۱ هدف محصول

**AMLAK CRM** یک سامانهٔ یکپارچهٔ مدیریت ارتباط با مشتری (CRM) است که به‌طور اختصاصی برای **صنعت املاک و مستغلات** در بازار ایران طراحی شده است. هدف اصلی این محصول، متمرکزسازی و اتوماسیون فرآیندهای روزمرهٔ یک آژانس املاک است، از جمله:

- مدیریت سرنخ‌ها (Leads) و مشتریان (خریدار، فروشنده، مستأجر، مؤجر، سرمایه‌گذار) در طول چرخهٔ عمر فروش.
- مدیریت فهرست املاک (Listings) با وضعیت‌های موجود، رزرو، فروخته و اجاره.
- برنامه‌ریزی و پیگیری فعالیت‌های فروش (تماس، جلسه، بازدید، یادآور، ایمیل، واتساپ).
- ارائهٔ داشبورد تحلیلی و گزارش‌های عملکردی برای مدیران و مشاوران.
- اعمال کنترل دسترسی مبتنی بر نقش (RBAC) در سطح ماژول و عملیات.

محصول به‌صورت یک **پنل مدیریتی تک‌صفحه‌ای (SPA-like)** با رابط کاربری فارسی و راست‌چین (RTL) ارائه می‌شود و در نسخهٔ فعلی روی **داده‌های شبیه‌سازی‌شده (Mock JSON)** اجرا می‌گردد؛ اما لایهٔ دسترسی به داده به‌گونه‌ای ایزوله شده که اتصال به یک بک‌اند واقعی تنها با بازنویسی یک ماژول ممکن باشد.

> **ورود و دسترسی:** تمام صفحات داخل گروه مسیر `(dashboard)` توسط یک [`AuthGuard`](src/components/auth/auth-guard.tsx:20) محافظت می‌شوند؛ کاربر احراز-هویت‌نشده به صفحهٔ [`/login`](src/app/login/page.tsx:26) هدایت می‌شود و نشست او (id کاربر) در `localStorage` ماندگار است (جزئیات در بخش ۶).

### ۱.۲ الگوی معماری

سامانه از الگوی **لایه‌بندی تمیز (Layered Architecture)** در سمت کلاینت پیروی می‌کند:

```
┌──────────────────────────────────────────────────────────┐
│  لایه UI  (app router + modules + components)            │
├──────────────────────────────────────────────────────────┤
│  لایه State  (Zustand stores — منبع حقیقت وضعیت UI)       │
├──────────────────────────────────────────────────────────┤
│  لایه Service  (api-client + entity services — CRUD)     │
├──────────────────────────────────────────────────────────┤
│  لایه داده  (Mock JSON در حافظه — قابل تعویض با REST)    │
└──────────────────────────────────────────────────────────┘
```

ویژگی کلیدی معماری **جداسازی سخت‌گیرانهٔ لایه‌ها** است: کامپوننت‌های UI هرگز مستقیماً با JSON خام ارتباط برقرار نمی‌کنند، بلکه همواره از طریق Store‌های Zustand و در نهایت Service‌ها با داده تعامل دارند. این امر امکان جایگزینی لایهٔ داده با یک بک‌اند واقعی را بدون تغییر در UI و State فراهم می‌سازد (به شرط حفظ امضای توابع سرویس).

---

## 2. تکنولوژی‌ها و پشته فنی

| دسته | تکنولوژی | نسخه | نقش در محصول |
|---|---|---|---|
| فریم‌ورک | Next.js (App Router) | 16.2.10 | چارچوب اصلی، مسیریابی، SSR/SSG، گروه‌بندی مسیرها |
| کتابخانه UI | React | 19.2.4 | رندرینگ اعلانی |
| زبان | TypeScript | 5.x | تایپ‌گذاری قوی دامنه (بدون `any`) |
| استایل | Tailwind CSS | 4.x | استایل‌نویسی Utility-first + پشتیبانی RTL و Dark Mode |
| کامپوننت‌ها | shadcn + Base UI | 4.12 / 1.6 | کتابخانهٔ کامپوننت‌های Headless و قابل سفارشی‌سازی |
| مدیریت وضعیت | Zustand | 5.x | استورهای مرکزی برای هر دامنه |
| داده سمت کلاینت | TanStack React Query | 5.x | کشینگ، stale-while-revalidate (از طریق [`Providers`](src/components/providers.tsx:49)) |
| جدول داده | TanStack React Table | 8.x | مرتب‌سازی، صفحه‌بندی، ستون‌های داینامیک |
| فرم‌ها | React Hook Form + Zod | 7.x / 4.x | اعتبارسنجی schema-driven |
| نمودارها | Recharts | 2.x | موتور رندر نمودارها (خطی، میله‌ای، دونات، شعاعی، Heatmap)؛ زیرساختِ لایهٔ Analytics |
| نقشهٔ تعاملی | MapLibre GL | 5.x | نقشهٔ برداری واقعی، نشانگرها، flyTo و Popup |
| خوشه‌بندی | Supercluster | 8.x | clustering نشانگرهای نقشهٔ املاک بر اساس سطح زوم |
| انتخاب تاریخ | react-day-picker | 10.x | تقویم/انتخابگر تاریخ شمسی برای فرم‌ها |
| پالت دستور | cmdk | 1.x | جستجوی فرمان (Command Palette) و Combobox‌ها |
| انیمیشن | Framer Motion | 12.x | رابط کاربری پویا و انتقال‌ها |
| تقویم/زمان | date-fns + date-fns-jalali | 4.x | تقویم جلالی (شمسی) برای نمایش تاریخ |
| اعلان‌ها | Sonner | 2.x | Toast‌های موفقیت/خطا |
| تم | next-themes | 0.4.x | سوییچ Light/Dark/System |
| آیکون‌ها | Lucide React | 1.x | سیستم آیکون یکپارچه |
| قلم | Vazirmatn (Self-hosted) | — | قلم رسمی فارسی، بارگذاری شده با `next/font/local` (وزن‌های 100 تا 900) |

**نکته بومی‌سازی:** تمام نمایش تاریخ‌ها به تقویم جلالی انجام می‌شود (از طریق [`src/lib/jalali.ts`](src/lib/jalali.ts) و [`src/utils/format.ts`](src/utils/format.ts:1))، اما مقادیر در لایهٔ داده همواره به‌صورت **ISO-8601 (میلادی)** ذخیره و منتقل می‌شوند تا بک‌اند مستقل از تقویم بماند.

---

## 3. ساختار پروژه و لایه‌بندی

```
src/
├── app/                      # مسیریابی مبتنی بر فایل (App Router)
│   ├── layout.tsx            # Layout ریشه: فونت، تم RTL، Toaster
│   ├── page.tsx              # ورودی ریشه → redirect به /dashboard
│   ├── login/                # صفحهٔ ورود (خارج از داشبورد، بدون AppShell)
│   ├── api/map/              # Route Handler کمکی نقشه
│   └── (dashboard)/          # گروه مسیرهای محافظت‌شده با AuthGuard + AppShell
│       ├── layout.tsx        # Providers → AuthGuard → AppShell
│       ├── dashboard/        # داشبورد تحلیلی
│       ├── customers/        # مدیریت مشتریان (لیست + [id])
│       ├── properties/       # مدیریت املاک (لیست + [id])
│       ├── map/              # نقشهٔ املاک (MapLibre GL)
│       ├── search/           # جستجوی هوشمند
│       ├── follow-ups/       # پیگیری‌ها و تقویم فعالیت‌ها
│       ├── archive/          # آرشیو اسناد/فایل‌ها
│       ├── reports/          # گزارش‌ها و خروجی
│       ├── users/            # مدیریت کارکنان
│       ├── permissions/      # ماتریس مجوزها (RBAC)
│       ├── settings/         # پروفایل، تنظیمات سیستم و امنیت
│       └── support/          # مرکز پشتیبانی و تیکت
├── modules/                  # ماژول‌های ویژگی (feature-scoped)
│   ├── auth/                 # فرم ورود + ورود سریع نقش‌ها
│   ├── customers/            # فیلتر، فرم، تایم‌لاین، یادداشت، اسکیمای Zod
│   ├── properties/           # کارت، فیلتر، فرم، گالری، آپلود تصویر، اسکیما
│   ├── followups/            # کارت فعالیت، فرم، تقویم، پنل روز
│   ├── settings/             # فرم و اسکیمای تنظیمات سیستم
│   └── dashboard/            # نمودارها، KPI، لیدربورد
├── components/
│   ├── auth/                 # AuthGuard, LoadingScreen
│   ├── layout/               # Sidebar, TopNav, AppShell, ThemeSwitcher
│   ├── map/                  # نقشهٔ MapLibre (Map, Marker, Cluster, Popup, ...)
│   ├── analytics/            # کتابخانهٔ نمودارهای قابل‌استفاده‌مجدد (Recharts)
│   ├── shared/               # DataTable, PageHeader, StatusBadge, ...
│   └── ui/                   # کامپوننت‌های پایه shadcn
├── store/                    # استورهای Zustand (یک به ازای هر دامنه + auth)
├── services/                 # لایهٔ دسترسی به داده + api-client + auth-service
├── types/                    # تایپ‌ها و Enum‌های دامنه
├── constants/                # مسیرها، برچسب‌ها، رنگ‌ها، داده‌های مرجع
├── hooks/                    # useDashboardData, useDebounce, useMounted
├── lib/                      # jalali, utils (cn)
├── utils/                    # فرمت‌کننده‌های محلی
└── mock/                     # داده‌های seed به‌صورت JSON (شامل settings)
```

**اصول سازمان‌دهی:**
- **مسیر = گروه `(dashboard)`**: تمام صفحات CRM در یک گروه مسیر قرار دارند که به‌ترتیب با [`Providers`](src/components/providers.tsx:49) → [`AuthGuard`](src/components/auth/auth-guard.tsx:20) → [`AppShell`](src/components/layout/app-shell.tsx:20) پیچیده می‌شوند (مرجع: [`dashboard/layout.tsx`](src/app/(dashboard)/layout.tsx:22)).
- **مسیر عمومی**: صفحهٔ [`/login`](src/app/login/page.tsx:26) خارج از گروه `(dashboard)` است و هیچ محافظ/پوسته‌ای ندارد.
- **ماژول‌های ویژگی**: منطق پیچیدهٔ هر صفحه در پوشهٔ `modules/<feature>` کپسوله شده (مانند فرم‌ها، اسکیماها، زیرکامپوننت‌ها) تا صفحات سبک بمانند.
- **استور یکپارچهٔ دامنه**: هر موجودیت دارای یک Store اختصاصی (مثلاً [`useCustomerStore`](src/store/customer-store.ts:79)) است که تنها نقطهٔ تماس با سرویس مربوطه است.
- **کتابخانه‌های مشترک**: دو لایهٔ قابل‌استفاده‌مجدد وجود دارد — [`components/analytics`](src/components/analytics/index.ts:1) (نمودارها) و [`components/map`](src/components/map/Map.tsx:81) (نقشهٔ MapLibre) — که در چندین صفحه به‌کار می‌روند.

---

## 4. مدل داده‌ای و دامنه کسب‌وکار

تمام اشکال دامنه در [`src/types/index.ts`](src/types/index.ts:1) به‌صورت strongly-typed تعریف شده‌اند. زیر هیچ شرایطی از نوع `any` استفاده نمی‌شود.

### ۴.۱ شمارش‌های دامنه (Enums)

| Enum | مقادیر | توضیح |
|---|---|---|
| `CustomerType` | BUYER, SELLER, TENANT, LANDLORD, INVESTOR | نقش مشتری در تراکنش |
| `PropertyType` | APARTMENT, HOUSE, VILLA, OFFICE, SHOP, LAND | نوع فیزیکی/حقوقی ملک |
| `FollowUpStatus` | NEW, CONTACTED, INTERESTED, NEGOTIATION, CLOSED, LOST | مرحلهٔ قیف فروش مشتری |
| `PropertyStatus` | AVAILABLE, RESERVED, SOLD, RENTED | وضعیت دسترس‌پذیری ملک |
| `UserRole` | SUPER_ADMIN, MANAGER, CONSULTANT, ASSISTANT | نقش‌های کارکنان |
| `ActivityType` | CALL, MEETING, VISIT, REMINDER, NOTE, EMAIL, WHATSAPP | انواع فعالیت |
| `ActivityStatus` | PENDING, COMPLETED, CANCELLED | وضعیت چرخهٔ حیات فعالیت |
| `PermissionModule` | CUSTOMERS, PROPERTIES, ACTIVITIES, REPORTS, USERS, SETTINGS | ماژول‌های قابل کنترل دسترسی |
| `PermissionAction` | VIEW, CREATE, UPDATE, DELETE, EXPORT, DOWNLOAD, COPY, PRINT | عملیات‌های ریزدانه |
| `ArchiveCategory` | DOCUMENT, CONTRACT, IMAGE, CUSTOMER, PROPERTY | دسته‌بندی آرشیو |
| `TicketStatus` | OPEN, IN_PROGRESS, RESOLVED, CLOSED | وضعیت تیکت پشتیبانی |
| `TicketPriority` | LOW, MEDIUM, HIGH, URGENT | اولویت تیکت |
| `SettingCategory` | GENERAL, NOTIFICATION, APPEARANCE, INTEGRATION, SECURITY | دسته‌بندی تنظیمات سیستم |
| `SettingType` | TEXT, NUMBER, BOOLEAN, SELECT, COLOR, TEXTAREA | نوع فیلدِ مقدار تنظیم |

### ۴.۲ موجودیت‌های اصلی

- **`Customer`** — سرنخ/مشتری: نام، تماس‌ها، کد ملی، نوع، بودجه، نوع ملک موردنظر، منطقهٔ ترجیحی، وضعیت پیگیری، مشاور مسئول، تگ‌ها و مهرهای زمانی.
- **`Property`** — ملک: کد، عنوان، آدرس، شهر، منطقه، متراژ، قیمت/رهن/اجاره، نوع، اتاق، طبقه، امکانات (پارکینگ/آسانسور/انباری)، تصاویر، مختصات جغرافیایی، وضعیت، مالک و مشاور.
- **`User`** — کارمند: نام، ایمیل، تلفن، نقش، آواتار، دپارتمان، وضعیت فعال/غیرفعال.
- **`Activity`** — فعالیت متصل به مشتری: نوع، عنوان، توضیحات، وضعیت، زمان برنامه‌ریزی‌شده، زمان تکمیل، مشاور.
- **`Note`** — یادداشت آزاد متصل به مشتری.
- **`FollowUp`** — وظیفهٔ پیگیری برنامه‌ریزی‌شده.
- **`Permission`** — مجوز نقش×ماژول با لیست عملیات.
- **`ArchiveItem`** — فایل/سند آرشیو شده.
- **`SupportTicket`** — تیکت پشتیبانی.
- **`Setting`** — رکورد پیکربندی سیستم: `key` (شناسه)، `label`، `value` (رشته‌ای)، `category`، `type`، `description`، `options` (برای نوع `SELECT`)، `isActive` و مهرهای زمانی (تعریف در [`types/index.ts`](src/types/index.ts:239)).

### ۴.۳ انواع ترابری API

تمام پاسخ‌های لیست در پاکت استاندارد [`PaginatedResponse<T>`](src/types/index.ts:234) با متادیتای صفحه‌بندی (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`) برگردانده می‌شوند و پاسخ‌های واحد در [`ApiResponse<T>`](src/types/index.ts:240) پیچیده می‌شوند. این قراردادها اجازهٔ تعویض بک‌اند را بدون تغییر UI می‌دهند.

---

## 5. معماری جریان داده (Data Flow)

### ۵.۱ لایهٔ API Client شبیه‌سازی‌شده

[`src/services/api-client.ts`](src/services/api-client.ts:1) یک بک‌اند REST درون‌حافظه‌ای و بدون شبکه را شبیه‌سازی می‌کند:

- **`simulateDelay()`** — تأخیر تصادفی ۲۰۰–۵۰۰ میلی‌ثانیه برای تقلید از زمان رفت‌وبرگشت شبکه.
- **`applySearch()`** — جستجوی متنی fuzzy روی تمام فیلدهای رشته‌ای/عددی.
- **`applyFilters()`** — فیلتر ساختاریافته با پشتیبانی از منطق «شامل می‌شود» برای آرایه‌ها و تطبیق دقیق برای سایر موارد.
- **`applySort()`** — مرتب‌سازی بر اساس هر فیلد با جهت صعودی/نزولی.
- **`runQuery()`** — اجرای پایپ‌لاین کامل (search → filter → sort → paginate) و بازگرداندن [`PaginatedResponse`](src/types/index.ts:234).
- **`createCrudFactory()`** — کارخانهٔ générique CRUD که توابع `getAll/getById/create/update/delete` را برای هر موجودیت تولید می‌کند.

### ۵.۲ سرویس‌های دامنه

هر موجودیت دارای یک سرویس اختصاصی (مثلاً [`customer-service.ts`](src/services/customer-service.ts:1) یا [`setting-service.ts`](src/services/setting-service.ts:1)) است که از `runQuery` استفاده کرده و امضای async را حفظ می‌کند. این‌ها تنها نقاطی هستند که به فایل‌های [`mock/*.json`](src/mock/) دسترسی دارند. سرویس احراز هویت ([`auth-service.ts`](src/services/auth-service.ts:1)) استثناست: مستقیماً به mock نمی‌رسد، بلکه از [`getAllUsers`](src/services/user-service.ts:1) برای اعتبارسنجی استفاده می‌کند.

### ۵.۳ استورهای Zustand

هر دامنه دارای یک Store است که:
1. وضعیت داده (لیست، صفحه‌بندی، فیلترها، جستجو) را نگه می‌دارد.
2. پرچم‌های `loading` و `error` را مدیریت می‌کند.
3. پس از هر جهش (mutation)، به‌صورت خودکار لیست را مجدداً بارگذاری می‌کند.
4. API تمیز (setSearch/setPage/setSort/setFilters) را برای کامپوننت‌ها فراهم می‌سازد.

به‌عنوان مثال، در [`useCustomerStore`](src/store/customer-store.ts:79)، هر جهش (`createCustomer`/`updateCustomer`/`deleteCustomer`) پس از انجام، `fetchCustomers()` را فراخوانی می‌کند تا UI همواره با دادهٔ به‌رو در دسترس باشد.

### ۵.۴ Providers

[`Providers`](src/components/providers.tsx:49) در بالاترین سطح گروه `(dashboard)` قرار می‌گیرد و یک [`QueryClient`](src/components/providers.tsx:16) با `staleTime: 60s`، `refetchOnWindowFocus: false` و `retry: 1` را تزریق می‌کند. در سرور به ازای هر درخواست یک نمونهٔ جدید و در کلاینت یک نمونهٔ پایدار (HMR-safe) ایجاد می‌شود.

---

## 6. احراز هویت، نشست و کنترل دسترسی (Auth & RBAC)

### ۶.۱ احراز هویت و نشست (Authentication & Session)

سیستم احراز هویت به‌صورت شبیه‌سازی‌شده پیاده شده است؛ لایهٔ [`auth-service.ts`](src/services/auth-service.ts:1) اعتبارسنجی را بر اساس کاربران seed شده در [`mock/users.json`](src/mock/users.json:1) انجام می‌دهد.

- **رمز عبور دمو:** همهٔ حساب‌ها با یک رمز عمومی `DEMO_PASSWORD = "123456"` پذیرفته می‌شوند (ثابت [`DEMO_PASSWORD`](src/services/auth-service.ts:17)).
- **حساب‌های غیرفعال:** هر کاربر با `isActive === false` نمی‌تواند وارد شود.
- **ماندگاری نشست:** پس از ورود موفق، id کاربر در `localStorage` با کلید `amlak-auth-session` (ثابت [`SESSION_KEY`](src/services/auth-service.ts:20)) ذخیره می‌شود تا با بازخوانی صفحه، نشست بازگردانده شود.
- **توابع کلیدی سرویس:** [`authenticate()`](src/services/auth-service.ts:28)، [`resolveSession()`](src/services/auth-service.ts:47) (بازگردانی نشست)، [`getDemoUserForRole()`](src/services/auth-service.ts:59) (ورود سریع) و کمک‌توابع `saveSession`/`clearSession`/`readSession`.

**صفحهٔ ورود** ([`/login`](src/app/login/page.tsx:26)) خارج از گروه `(dashboard)` است و هیچ پوسته/محافظی ندارد: چیدمان دوستونی شامل پنل برندینگ و فرم [`LoginForm`](src/modules/auth/login-form.tsx:42) با اعتبارسنجی inline ایمیل، حالت loading، خطای فارسی و **کارت‌های ورود سریع به ازای هر نقش** (پر کردن خودکار ایمیل دمو و ارسال). کاربرِ ازپیش‌واردشده به‌صورت خودکار به مسیر هدف (`?redirect=`) هدایت می‌شود.

**محافظ مسیر** ([`AuthGuard`](src/components/auth/auth-guard.tsx:20)) کل گروه `(dashboard)` را می‌پوشاند:

1. هنگام mount، [`initSession()`](src/store/user-store.ts:64) برای بازگردانی نشستِ ماندگار اجرا می‌شود.
2. تا زمان اعلام `sessionReady`، یک [`LoadingScreen`](src/components/auth/loading-screen.tsx) تمام‌صفحه نمایش داده می‌شود (جلوگیری از پرشِ redirect ورود).
3. اگر کاربر احراز هویت‌نشده باشد، به `/login?redirect=<مسیر اصلی>` هدایت می‌شود (حفظ deep-link).
4. در صورت احراز هویت، محتوا رندر می‌شود.

**وضعیت نشست در استور:** [`useUserStore`](src/store/user-store.ts:80) افزون بر CRUD کارکنان، فیلدهای احراز هویت را نگه می‌دارد: `currentUser`، `isAuthenticated`، `authLoading`، `authError` و `sessionReady`، و اعمال `initSession()`، `login(email, password)` و `logout()`. مقدار `currentUser` منبع حقیقت «چه کسی وارد شده» است و هم‌زمان نقش فعلیِ مجوزها را تغذیه می‌کند.

> **قانون تجاری:** نقش فعلی سیستم همواره از `currentUser.role` استخراج می‌شود؛ خروج (`logout`) نشست و کلید localStorage را پاک کرده و کاربر را به `/login` بازمی‌گرداند.

### ۶.۲ نقش‌های کاربری

| کلید نقش | برچسب فارسی | شرح مسئولیت |
|---|---|---|
| `SUPER_ADMIN` | مدیر ارشد | دسترسی کامل به تمام بخش‌ها و تنظیمات سیستم |
| `MANAGER` | مدیر | مدیریت املاک، مشتریان و گزارش‌گیری کامل |
| `CONSULTANT` | مشاور | مدیریت مشتریان و املاک اختصاصی خود |
| `ASSISTANT` | دستیار | دسترسی مشاهده و ثبت اطلاعات محدود |

### ۶.۳ مکانیزم اعمال دسترسی

کنترل دسترسی مبتنی بر **ماتریس نقش × ماژول × عملیات** است که در [`mock/permissions.json`](src/mock/permissions.json:1) ذخیره می‌شود:

1. پس از احراز هویت توسط [`AuthGuard`](src/components/auth/auth-guard.tsx:20)، [`AppShell`](src/components/layout/app-shell.tsx:20) `currentUser` را از [`useUserStore`](src/store/user-store.ts:80) می‌خواند (تنظیم‌شده توسط ورود/بازگردانی نشست) و کاربران و مجوزها را bootstrap می‌کند. (در نسخه‌های پیشین، کاربر فعلی به‌صورت پیش‌فرض اولین `SUPER_ADMIN` بود؛ این رفتار حذف شده است.)
2. نقش کاربر فعلی با [`usePermissionStore.setRole()`](src/store/permission-store.ts:51) همگام می‌شود.
3. تابع همگام [`hasPermission(module, action)`](src/store/permission-store.ts:55) بررسی می‌کند آیا نقش فعلی مجاز به انجام عملیات است یا خیر.

**اجرا در سه سطح:**
- **پنهان‌سازی آیتم‌های منوی سایدبار** — تنها ماژول‌هایی که نقش دارای `VIEW` آن‌هاست نمایش داده می‌شوند (در [`NavList`](src/components/layout/sidebar.tsx:99)).
- **پنهان‌سازی دکمه‌های عملیاتی** — دکمه‌های ایجاد/ویرایش/حذف بر اساس مجوز `CREATE/UPDATE/DELETE` شرطی می‌شوند (مثلاً در [`customers/page.tsx`](src/app/(dashboard)/customers/page.tsx:105)).
- **جلوگیری از بارگذاری داده** — در صورت فقدان مجوز `VIEW`، فراخوانی `fetchCustomers` انجام نمی‌شود.

### ۶.۴ ماتریس مجوزهای پیش‌فرض (Seed)

| نقش | مشتریان | املاک | فعالیت‌ها | گزارش‌ها | کاربران | تنظیمات |
|---|---|---|---|---|---|---|
| **SUPER_ADMIN** | همهٔ عملیات | همهٔ عملیات | همهٔ عملیات | VIEW, EXPORT, DOWNLOAD, PRINT | همه به‌جز DOWNLOAD/COPY/PRINT روی برخی | VIEW, UPDATE |
| **MANAGER** | همهٔ عملیات | همهٔ عملیات | VIEW, CREATE, UPDATE, DELETE, EXPORT | VIEW, EXPORT, DOWNLOAD, PRINT | VIEW, CREATE, UPDATE | VIEW |
| **CONSULTANT** | VIEW, CREATE, UPDATE, EXPORT, COPY, PRINT | VIEW, CREATE, UPDATE, COPY, PRINT | VIEW, CREATE, UPDATE, EXPORT | VIEW, DOWNLOAD | VIEW | — |
| **ASSISTANT** | VIEW, CREATE, UPDATE | VIEW, CREATE, UPDATE | VIEW, CREATE, UPDATE | VIEW | VIEW | — |

> **قانون تجاری:** مجوزهای `SUPER_ADMIN` همواره کامل و **غیرقابل تغییر** تلقی می‌شوند؛ سوییچ‌های ماتریس برای این نقش غیرفعال و قفل می‌شوند و هر تلاش برای تغییر با اعلان اطلاعاتی پاسخ داده می‌شود.

---

## 7. ویژگی‌های کلیدی و امکانات سیستم

- **داشبورد تحلیلی یکپارچه**: ۶ کارت KPI، نمودار روند فروش، توزیع نوع مشتری، وضعیت املاک، فعالیت ماهانه، Heatmap فعالیت، لیدربورد مشاوران، و فیدهای اخیر.
- **مدیریت کامل چرخهٔ عمر مشتری**: ثبت، ویرایش، حذف، فیلتر پیشرفته، جستجوی متنی، صفحه‌بندی و مرتب‌سازی سمت «سرور».
- **پروفایل غنی مشتری**: کارت اطلاعات، تایم‌لاین، یادداشت‌ها، فعالیت‌ها و املاک مرتبط (با تب‌بندی).
- **مدیریت املاک با دو نمای جدول و کارت**: فیلتر چندوجهی، فرم اعتبارسنجی‌شده، گالری تصاویر، و املاک مرتبط.
- **نقشهٔ تعاملی املاک**: نقشهٔ برداری واقعی مبتنی بر **MapLibre GL** با نشانگرهای رنگی بر اساس وضعیت، خوشه‌بندی (Supercluster)، Popup با جزئیات و مسیریابی، فیلتر شهر و کارت پیش‌نمایش.
- **جستجوی هوشمند**: فیلترهای پیشرفته (قیمت، متراژ، اتاق، امکانات)، ذخیرهٔ فیلترها، جستجوهای اخیر (در `localStorage`).
- **مدیریت پیگیری‌ها**: تب‌بندی (امروز، تکمیل‌شده، تقویم، همه)، آمار سریع، تکمیل سریع بهینه‌سازانه، تقویم ماهانهٔ جلالی.
- **آرشیو اسناد**: تب‌بندی دسته‌ای، فیلتر تگ، آپلود شبیه‌سازی‌شده با نوار پیشرفت، پیش‌نمایش، تغییر نام و حذف.
- **گزارش‌گیری**: چندنوع گزارش، انتخاب بازهٔ زمانی، نمودارهای متنوع، خروجی PDF/Excel/چاپ (شبیه‌سازی‌شده).
- **مدیریت کارکنان**: جدول کامل با ایجاد/ویرایش/حذف و جستجو.
- **کنترل دسترسی ماتریسی**: ویرایش زندهٔ مجوزها به ازای هر نقش.
- **احراز هویت و نشست**: صفحهٔ ورود چندنقشه با ورود سریع، محافظ مسیر، و ماندگاری نشست در `localStorage`.
- **تنظیمات یکپارچه**: مدیریت پروفایل کاربری، تنظیمات سیستم (CRUD) و امنیت حساب در یک صفحهٔ تب‌دار.
- **مرکز پشتیبانی**: پایگاه دانش، FAQ، ویدیوهای آموزشی و سیستم تیکت.
- **بومی‌سازی کامل**: تقویم جلالی، ارقام فارسی، فونت Vazirmatn، چیدمان RTL، حالت روشن/تاریک/سیستمی.
- **تجربهٔ کاربری پویا**: انیمیشن‌های Framer Motion، Skeleton‌های بارگذاری، Empty State‌ها، و Toast‌های بازخورد.

---

## 8. مستندات تفکیک‌شده صفحات و ماژول‌ها

> برای هر صفحه: عناصر رابط کاربری، تعاملات کاربر، جریان اطلاعات، وضعیت‌های سیستم (موفقیت/خطا)، قوانین تجاری و سطح دسترسی شرح داده شده است.

---

### 8.1 داشبورد (Dashboard)

**مسیر:** `/dashboard` | **فایل:** [`dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:35)

داشبورد، صفحهٔ تحلیلی اصلی و نقطهٔ ورود پیش‌فرض (ریشه `/` به این مسیر redirect می‌شود) است.

#### عناصر رابط کاربری (چیدمان واکنش‌گرا)
- **سرصفحهٔ صفحه** ([`PageHeader`](src/components/shared/)): عنوان «داشبورد»، شرح، breadcrumb (خانه ← داشبورد) و نشان «نمای کلی».
- **ردیف ۱ — ۶ کارت KPI** ([`DashboardMetrics`](src/modules/dashboard/dashboard-metrics.tsx)): تعداد کل مشتریان، کل املاک، بازدیدهای امروز، تماس‌های امروز، جلسات این هفته، نرخ تبدیل.
- **ردیف ۲**: نمودار **روند فروش** ([`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx) — ⅔ عرض) + **نمودار دونات نوع مشتری** ([`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx) — ⅓).
- **ردیف ۳**: **وضعیت املاک** (میله‌ای) + **فعالیت ماهانه** (خطی چندسری).
- **ردیف ۴**: **Heatmap فعالیت** (روز×ساعت) + **لیدربورد مشاوران** ([`ConsultantLeaderboard`](src/modules/dashboard/consultant-leaderboard.tsx)).
- **ردیف ۵**: فیدهای **فعالیت‌های اخیر**، **مشتریان اخیر**، **املاک اخیر**.

#### جریان اطلاعات
تمام داده‌ها توسط هوک یکپارچهٔ [`useDashboardData`](src/hooks/use-dashboard-data.ts:1) از لایهٔ سرویس تجمیع و مشتق می‌شوند. این هوک KPIها و داده‌های آمادهٔ نمودار را در یک مرز بارگذاری واحد ارائه می‌دهد.

#### وضعیت‌های سیستم
- **بارگذاری**: نمایش [`CardSkeleton`](src/components/shared/loading-skeleton.tsx) برای کارت‌های KPI در حین بارگذاری.
- **خطا**: اگر خطایی رخ دهد، بنر قرمز با آیکن `AlertCircle` و پیام خطا نمایش داده می‌شود (مستقل از سایر بخش‌ها).
- **موفقیت**: نمودارها و فیدها با انیمیشن ظریف Framer Motion نمایان می‌شوند.

#### سطح دسترسی
صفحه به‌محض ورود بارگذاری می‌شود؛ اجزای آن بر اساس مجوز VIEW ماژول‌های مرتبط نقش قابل‌مشاهده‌اند. تمام نقش‌ها حداقل دسترسی مشاهدهٔ گزارش دارند.

---

### 8.2 مشتریان (Customers)

**مسیر:** `/customers` | **فایل:** [`customers/page.tsx`](src/app/(dashboard)/customers/page.tsx:75)

صفحهٔ مدیریت کامل مشتریان با جدول دادهٔ پیشرفته.

#### عناصر رابط کاربری
- **PageHeader**: عنوان + breadcrumb + دکمهٔ «افزودن مشتری» (مشروط به مجوز `CREATE`).
- **SearchBar**: جستجوی متنی که با debounc در استور اعمال می‌شود.
- **پنل فیلتر پیشرفته** ([`CustomerFilters`](src/modules/customers/customer-filters.tsx)): نوع مشتری، وضعیت پیگیری، مشاور مسئول؛ با **ActiveFilterBadge** برای نمایش فیلترهای فعال و شمارش آن‌ها.
- **DataTable** ([`DataTable`](src/components/shared/data-table.tsx)): ستون‌های کد/آواتار+نام، نوع، نوع ملک، وضعیت پیگیری ([`StatusBadge`](src/components/shared/status-badge.tsx))، مشاور، بودجه. قابلیت مرتب‌سازی و صفحه‌بندی سمت «سرور».
- **ستون عملیات**: دکمه‌های مشاهده، ویرایش و حذف (هرکدام مشروط به مجوز مربوطه).
- **Dialog فرم** ([`CustomerForm`](src/modules/customers/customer-form.tsx)): مودال ایجاد/ویرایش با اعتبارسنجی Zod (از [`customer-schema.ts`](src/modules/customers/customer-schema.ts)).
- **ConfirmDialog** حذف.

#### تعاملات کاربر
- جستجو/فیلتر/مرتب‌سازی/تغییر صفحه → هر تغییر در Store ذخیره و `fetchCustomers()` مجدداً اجرا می‌شود.
- کلیک روی کد مشتری → هدایت به صفحهٔ جزئیات.
- ثبت/ویرایش موفق → Toast موفقیت و بازنشانی لیست.
- تلاش حذف → تأییدیه، سپس Toast «مشتری حذف شد» یا در صورت خطا «حذف مشتری ناموفق بود».

#### جریان اطلاعات
UI ← [`useCustomerStore`](src/store/customer-store.ts:79) ← [`customer-service`](src/services/customer-service.ts:1) ← `runQuery` ← [`mock/customers.json`](src/mock/customers.json). استور `users` و `permissions` نیز برای lookup نام مشاور و اعمال مجوز بارگذاری می‌شوند.

#### قوانین تجاری
- اگر کاربر مجوز `VIEW` نداشته باشد، داده‌ها بارگذاری نمی‌شوند.
- بودجه با [`formatCurrency`](src/utils/format.ts:31) به‌صورت فشردهٔ IRR نمایش داده می‌شود.
- فقط کاربران دارای مجوز `DELETE` می‌توانند حذف کنند.

---

### 8.3 مشتری — صفحه جزئیات

**مسیر:** `/customers/[id]` | **فایل:** [`customers/[id]/page.tsx`](src/app/(dashboard)/customers/[id]/page.tsx:91)

پروفایل کامل یک مشتری.

#### عناصر رابط کاربری
- **سرصفحه**: آواتار، نام، نوع، وضعیت پیگیری، دکمه‌های بازگشت/ویرایش/حذف.
- **کارت‌های اطلاعاتی**: تماس (ثابت/موبایل)، ایمیل، کد ملی، بودجه، نوع ملک موردنظر، منطقهٔ ترجیحی، مشاور مسئول.
- **تب‌ها**:
  - **مرور (Overview)**: خلاصهٔ یادداشت‌ها و اطلاعات کلیدی.
  - **تایم‌لاین** ([`CustomerTimeline`](src/modules/customers/customer-timeline.tsx)): وقایع زمانی مرتبط.
  - **یادداشت‌ها** ([`CustomerNotes`](src/modules/customers/customer-notes.tsx)): افزودن/ویرایش/حذف یادداشت آزاد.
  - **فعالیت‌ها**: لیست فعالیت‌های مرتبط با مشتری.
  - **املاک**: املاک مرتبط (مالک یا علاقه‌مندی).

#### وضعیت‌های سیستم
- **یافت نشد (`notFound`)**: اگر `getCustomerById` مقدار `null` برگرداند، حالت «یافت نشد» نمایش داده می‌شود.
- **بارگذاری**: [`ListSkeleton`](src/components/shared/loading-skeleton.tsx).
- **حذف**: پس از تأیید، مشتری حذف شده و کاربر به `/customers` هدایت می‌شود.

#### سطح دسترسی
ویرایش و حذف مشروط به مجوز `UPDATE` و `DELETE` ماژول `CUSTOMERS` هستند.

---

### 8.4 املاک (Properties)

**مسیر:** `/properties` | **فایل:** [`properties/page.tsx`](src/app/(dashboard)/properties/page.tsx:72)

صفحهٔ مدیریت املاک با قابلیت سوییچ بین **نمای جدول** و **نمای کارت**.

#### عناصر رابط کاربری
- **PageHeader** + دکمهٔ «افزودن ملک» (مجوز `CREATE`).
- **SearchBar** + **PropertyFilters** ([`property-filters.tsx`](src/modules/properties/property-filters.tsx)): شهر، منطقه، نوع، وضعیت، بازهٔ قیمت، امکانات.
- **سوییچ نمای جدول/کارت** (`viewMode` در [`usePropertyStore`](src/store/property-store.ts)).
- **نمای کارت** ([`PropertyCard`](src/modules/properties/property-card.tsx)): گالری کوچک، عنوان، قیمت، متراژ، امکانات، وضعیت.
- **نمای جدول**: کد، عنوان، نوع، قیمت، متراژ، وضعیت، مشاور و عملیات.
- **فرم ملک** ([`PropertyForm`](src/modules/properties/property-form.tsx)) با اعتبارسنجی Zod ([`property-schema.ts`](src/modules/properties/property-schema.ts)).
- **ConfirmDialog** حذف.

#### تعاملات کاربر و جریان اطلاعات
همانند مشتریان؛ اما استور `customers` نیز بارگذاری می‌شود تا انتخاب مالک ممکن باشد. حذف موفق → Toast «ملک حذف شد».

#### قوانین تجاری
- سوییچ viewMode بدون از دست رفتن فیلترها/صفحه انجام می‌شود.
- قیمت با [`formatCurrency`](src/utils/format.ts:31) نمایش داده می‌شود.

---

### 8.5 ملک — صفحه جزئیات

**مسیر:** `/properties/[id]` | **فایل:** [`properties/[id]/page.tsx`](src/app/(dashboard)/properties/[id]/page.tsx:67)

پروفایل کامل ملک.

#### عناصر رابط کاربری
- **گالری تصاویر** ([`PropertyGallery`](src/modules/properties/property-gallery.tsx)).
- **کارت‌های کلیدی**: قیمت کل، رهن، اجاره، متراژ، طبقه، اتاق.
- **کارت امکانات**: پارکینگ، آسانسور، انباری (با آیکون وضعیت).
- **بخش مکان**: آدرس کامل و یک mini-map placeholder.
- **بخش توضیحات** و **اطلاعات مالک/مشاور**.
- **املاک مرتبط**: املاک هم‌شهر یا هم‌نوع در پایین صفحه.
- دکمه‌های ویرایش/حذف (مشروط به مجوز).

#### وضعیت‌های سیستم
- بارگذاری با Skeleton، حالت یافت‌نشده در صورت نبود ملک، و هدایت به `/properties` پس از حذف.

---

### 8.6 نقشه املاک (Map)

**مسیر:** `/map` | **فایل:** [`map/page.tsx`](src/app/(dashboard)/map/page.tsx:56)

نقشهٔ برداری تعاملی واقعی مبتنی بر **MapLibre GL** که تمام املاک را با مختصات معتبر به‌صورت نشانگرهای رنگی (بر اساس وضعیت) همراه با خوشه‌بندی و Popup نمایش می‌دهد.

> **تغییر بنیادین:** نسخهٔ قبلی یک «بوم سبک‌سازی‌شده» SVG بود. این نسخه از نقشهٔ واقعی MapLibre با تایل‌های برداری، نشانگرها، zoom/pan و flyTo استفاده می‌کند.

#### عناصر رابط کاربری
- **کامپوننت نقشه** ([`Map`](src/components/map/Map.tsx:81)): کانتینر MapLibre با مدیریت امری نشانگرها، خوشه‌بندی، انتخاب، کنترل‌ها و راهنما.
- **نشانگرهای رنگی** بر اساس وضعیت ملک — نگاشت رنگ در [`STATUS_COLORS`](src/components/map/lib/map-config.ts:26) (مثلاً AVAILABLE=سبز، SOLD=قرمز).
- **خوشه‌بندی (Clustering)**: با **Supercluster** نشانگرهای نزدیک در زوم‌های پایین ادغام می‌شوند و با کلیک باز می‌شوند ([`MapCluster`](src/components/map/MapCluster.tsx)).
- **Popup جزئیات** ([`MapPopup`](src/components/map/MapPopup.tsx)): کد ملک، قیمت، عنوان، آدرس، متراژ/اتاق و دکمه‌های **مشاهدهٔ جزئیات**، **مسیریابی (Google Maps)** و **کپی مکان**.
- **کنترل‌های نقشه** ([`MapControls`](src/components/map/MapControls.tsx)) و **راهنما/Legend** ([`MapLegend`](src/components/map/MapLegend.tsx)).
- **فیلتر شهر** در سرصفحه (SelectField) و **کارت پیش‌نمایش** کناری برای ملک انتخاب‌شده.
- **انتخابگر مکان** ([`LocationPicker`](src/components/map/LocationPicker.tsx)): نسخهٔ قابل‌استفاده‌مجدد نقشه برای انتخاب مختصات در فرم ملک.

#### منطق پیاده‌سازی و جریان اطلاعات
- نقشه با [`next/dynamic`](src/app/(dashboard)/map/page.tsx:39) و `ssr: false` بارگذاری می‌شود، چون MapLibre به `window` وابسته است (هنگام بارگذاری، یک اسپینر نمایش داده می‌شود).
- تمام املاک با `getProperties({ limit: 9999 })` بارگذاری شده، فیلتر شهر سمت کلاینت اعمال می‌شود، و سپس به آرایهٔ [`MapMarkerData`](src/components/map/types/map.ts:1) نگاشت می‌گردند.
- مختصات به‌صورت `{ lat, lng }` در دامنه ذخیره می‌شوند اما در API نقشه به ترتیب MapLibre یعنی **`[lng, lat]`** ارسال می‌شوند. مرکز پیش‌فرض تهران است ([`DEFAULT_CENTER`](src/components/map/lib/map-config.ts:4)).
- هوک‌های داخلی نقشه: [`useMap`](src/components/map/hooks/useMap.ts:1) (مقداردهی/چرخه‌حیات)، [`useMapMarkers`](src/components/map/hooks/useMapMarkers.ts:1) (تبدیل نشانگرها به نقاط خوشه‌بندی) و [`useFlyTo`](src/components/map/hooks/useFlyTo.ts:1) (انیمیشن دوربین و fitBounds).
- نقشه یک API امری (`flyToMarker`/`getMap` از طریق ref) برای والد فراهم می‌کند تا کارت پیش‌نمایش بتواند به ملک پرواز کند.

#### وضعیت‌ها و قوانین تجاری
- **بارگذاری**: اسپینر در کانتینر نقشه؛ سپس نمایش نشانگرها.
- املاک بدون مختصات معتبر (`coordinates` نامحدود یا غیر‌عددی) از نقشه فیلتر می‌شوند.
- تغییر فیلتر شهر → بازمحاسبهٔ نشانگرها و fitBounds روی مجموعهٔ جدید.
- رنگ نشانگرها همواره با پالت وضعیت سیستم همگام است.

---

### 8.7 جستجوی هوشمند (Smart Search)

**مسیر:** `/search` | **فایل:** [`search/page.tsx`](src/app/(dashboard)/search/page.tsx:84)

جستجوی پیشرفته با امکان ذخیره‌سازی و تاریخچه.

#### عناصر رابط کاربری
- **پنل فیلتر ۱۳وجهی** (`SmartFilter`): شهر، منطقه، نوع ملک، وضعیت، تعداد اتاق (شامل «۴+»)، بازهٔ قیمت (min/max)، بازهٔ متراژ (min/max)، و سوییچ‌های امکانات (پارکینگ/آسانسور/انباری).
- **مرتب‌سازی**: جدیدترین / قیمت صعودی / قیمت نزولی / متراژ نزولی.
- **بخش فیلترهای ذخیره‌شده**: نام‌گذاری، اعمال مجدد، حذف (با `localStorage` کلید `amlak-saved-filters`).
- **جستجوهای اخیر**: ۵ مورد آخر (کلید `amlak-recent-searches`).
- **لیست نتایج**: کارت‌های مINI با لینک به جزئیات.

#### تعاملات و قوانین تجاری
- جستجو کل املاک را (limit 9999) بارگذاری کرده و فیلترها را سمت کلاینت اعمال می‌کند.
- شمارش فیلترهای فعال با [`countActiveFilters`](src/app/(dashboard)/search/page.tsx:199) محاسبه و نمایش داده می‌شود.
- ذخیرهٔ فیلتر → Toast «فیلتر ذخیره شد»؛ اعمال مجدد → Toast «فیلتر X اعمال شد».

#### وضعیت‌ها
- قبل از جستجو: پیام راهنما؛ پس از جستجو با نتیجهٔ خالی: EmptyState.

---

### 8.8 پیگیری‌ها و فعالیت‌ها (Follow-Ups)

**مسیر:** `/follow-ups` | **فایل:** [`follow-ups/page.tsx`](src/app/(dashboard)/follow-ups/page.tsx:123)

ماژول مدیریت پیگیری — بزرگ‌ترین صفحهٔ سیستم با چهار نما.

#### عناصر رابط کاربری
- **۴ کارت آماری**: فعالیت‌های امروز، در انتظار، تکمیل‌شدهٔ این هفته، و **سررسید گذشته (overdue)** — محاسبه‌شده با [`date-utils`](src/modules/followups/date-utils.ts).
- **پنل گزارش پیامک‌های من ([`MySmsReport`](src/modules/followups/my-sms-report.tsx))**: پایش وضعیت پیامک‌های ارسالی مشاور با سه تب «زمان‌بندی‌شده»، «ارسال‌نشده» و «ارسال‌شده» به همراه دکمهٔ تلاش مجدد (Retry).
- **دکمهٔ «فعالیت جدید»** (مجوز `CREATE`) و باز کردن [`ActivityForm`](src/modules/followups/activity-form.tsx) با قابلیت **ثبت سریع مشتری جدید** درون فرم (مودال مستقل با فوتر چسبان).
- **تب‌ها**:
  1. **آینده (Upcoming)**: فعالیت‌ها بر اساس امروز/فردا/این هفته/بعدتر گروه‌بندی می‌شوند ([`groupUpcomingActivities`](src/modules/followups/date-utils.ts)).
     - مجهز به **برنامه‌ریز هوشمند روزانه هوش مصنوعی ([`AIWorkbenchPlanner`](src/modules/followups/ai-workbench-planner.tsx))** جهت ارائه خلاصه اجرایی روز، بلوک‌بندی زمانی (صبح/عصر) و تمدید هوشمند معوقات به زمان پیشنهادی.
     - هر کارت ([`ActivityCard`](src/modules/followups/activity-card.tsx)) دارای دکمهٔ **آماده‌سازی قبل از تماس ([`PreCallBriefingDialog`](src/modules/followups/pre-call-briefing-dialog.tsx))** با خلاصه ۳ خطی، تطبیق بلادرنگ فایل و پیش‌نویس پیامک/واتساپ، و دکمهٔ **«تکمیل سریع»** یا تکمیل با دستاورد است.
  2. **تکمیل‌شده**: با فیلتر نوع فعالیت.
  3. **تقویم** ([`CalendarView`](src/modules/followups/calendar-view.tsx)): شبکهٔ ماهانهٔ جلالی + پنل جزئیات روز ([`DayDetailPanel`](src/modules/followups/day-detail-panel.tsx)).
  4. **همه**: DataTable کامل با فیلتر نوع/وضعیت/مشاور/تاریخ.

#### تعاملات کاربر
- آماده‌سازی قبل از پیگیری با هوش مصنوعی (خلاصه پرونده متقاضی، پیشنهاد فایل‌های ملکی منطبق پشت خط، کپی متن پیامک).
- تکمیل با دستاورد ([`CompleteActivityDialog`](src/modules/followups/complete-activity-dialog.tsx)): ثبت بازخورد، ارتقای مستقیم مرحله لید در قیف فروش و راه‌اندازی پیگیری بعدی.
- هماهنگی پیامکی دو مرحله‌ای با متغیر پویا و داینامیک `#ACTIVITY_TYPE#` متناسب با نوع تماس/جلسه/بازدید.
- ویرایش/حذف فعالیت از هر تب با ConfirmDialog.
- Toast‌های فارسی برای هر عملیات موفق/ناموفق.

#### جریان اطلاعات
از [`useActivityStore`](src/store/activity-store.ts) تغذیه می‌شود؛ اطلاعات مشتریان مستقیماً از [`customer-service`](src/services/customer-service.ts:1) با limit بالا بارگذاری می‌شود تا lookup نام در فیدها سریع باشد.

#### قوانین تجاری
- فعالیت «سررسید گذشته» اگر `status === PENDING` و `scheduledAt < now` باشد.
- «تکمیل‌شدهٔ این هفته» بر اساس هفتهٔ جاری (از یکشنبه) محاسبه می‌شود.
- مجوزهای ACTIVITIES (VIEW/CREATE/UPDATE/DELETE) اعمال می‌شود.

---

### 8.9 آرشیو (Archive)

**مسیر:** `/archive` | **فایل:** [`archive/page.tsx`](src/app/(dashboard)/archive/page.tsx:68)

آرشیو اسناد/فایل‌ها با مدیریت دسته و تگ.

#### عناصر رابط کاربری
- **تب‌های دسته**: همه، اسناد، قراردادها، تصاویر، مشتریان، املاک (با رنگ‌بندی متمایز).
- **SearchBar** + **فیلتر تگ** (ابر تگ‌های یکتا).
- **شبکهٔ فایل‌ها**: آیکون دسته‌بندی، نام، اندازه، تاریخ، تگ‌ها.
- **آپلود شبیه‌سازی‌شده**: دکمهٔ آپلود با نوار پیشرفت (`uploadProgress`).
- **عملیات**: پیش‌نمایش (Dialog)، تغییر نام، دانلود، حذف.

#### جریان اطلاعات
از [`useArchiveStore`](src/store/archive-store.ts) با متدهای `uploadItem`/`renameItem`/`deleteItem` تغذیه می‌شود.

#### وضعیت‌ها و قوانین
- اندازهٔ فایل با [`formatFileSize`](src/utils/format.ts)، تاریخ با [`formatDate`](src/utils/format.ts).
- Toast فارسی برای آپلود/تغییر نام/حذف؛ EmptyState هنگام نبود فایل.

---

### 8.10 گزارش‌ها (Reports)

**مسیر:** `/reports` | **فایل:** [`reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:65)

هاب گزارش‌گیری و خروجی.

#### عناصر رابط کاربری
- **انتخاب نوع گزارش**: کلی، مشتریان، املاک، عملکرد مشاوران.
- **انتخاب بازهٔ زمانی** (۷/۳۰/۹۰ روز).
- **کارتهای خلاصه MetricCard**: تعداد مشتریان، املاک و ...
- **نمودارها**: لید/معامله ماهانه، توزیع نوع مشتری، نوع ملک، عملکرد مشاوران.
- **دکمه‌های خروجی**: PDF، Excel، چاپ.

#### تعاملات و قوانین تجاری
- خروجی «چاپ» واقعاً `window.print()` را فراخوانی می‌کند؛ PDF/Excel شبیه‌سازی‌شده با Toast توصیفی هستند.
- نمودارها از پالت یکپارچهٔ [`chart-palette.ts`](src/modules/dashboard/chart-palette.ts) استفاده می‌کنند.
- مجوز EXPORT/DOWNLOAD/PRINT ماژول REPORTS بر اساس نقش متفاوت است.

---

### 8.11 کاربران (Users)

**مسیر:** `/users` | **فایل:** [`users/page.tsx`](src/app/(dashboard)/users/page.tsx:57)

مدیریت کارکنان با جدول.

#### عناصر رابط کاربری
- **PageHeader** + دکمهٔ «افزودن کاربر».
- **SearchBar** (جستجوی نام/ایمیل سمت کلاینت).
- **DataTable**: آواتار+نام، ایمیل، تلفن، نقش (با Badge رنگی)، دپارتمان، وضعیت، تاریخ ایجاد، عملیات.
- **فرم ایجاد/ویرایش** (Dialog با Input/Label/SelectField).
- **ConfirmDialog** حذف.

#### قوانین تجاری
- برچسب و رنگ نقش از ثابت‌ها گرفته می‌شود.
- Toast فارسی برای هر عملیات؛ مدیریت کامل از [`useUserStore`](src/store/user-store.ts:50).

---

### 8.12 مجوزها (Permissions)

**مسیر:** `/permissions` | **فایل:** [`permissions/page.tsx`](src/app/(dashboard)/permissions/page.tsx:37)

ویرایشگر زندهٔ ماتریس RBAC.

#### عناصر رابط کاربری
- **انتخابگر نقش** (۴ نقش) + شرح نقش.
- **ماتریس**: ردیف‌ها = ماژول‌ها (۶)، ستون‌ها = عملیات‌ها (۸)، هر سلول یک سوییچ.
- **شمارش مجوزهای فعال/کل**.
- **دکمه‌ها**: بازنشانی نقش + ذخیرهٔ تغییرات.

#### تعاملات و قوانین تجاری
- `SUPER_ADMIN` همیشه کامل و **قفل** است؛ سوییچ‌ها غیرفعال و تغییر با Toast اطلاعاتی رد می‌شود.
- تغییر هر سوییچ از طریق [`togglePermission`](src/services/permission-service.ts:54) در سرویس ذخیره و سپس استور مجدداً بارگذاری می‌شود.
- «بازنشانی» از [`resetRolePermissions`](src/services/permission-service.ts:80) استفاده می‌کند (SUPER_ADMIN همه، بقیه هیچ).
- شمارش مجوز برای SUPER_ADMIN برابر MODULES×ACTIONS است.

---

### 8.13 پشتیبانی (Support)

**مسیر:** `/support` | **فایل:** [`support/page.tsx`](src/app/(dashboard)/support/page.tsx:87)

مرکز کمک و تیکت.

#### عناصر رابط کاربری
- **PageHeader** + دکمهٔ «تیکت جدید».
- **تب‌ها**:
  1. **تیکت‌ها** ([`useSupportStore`](src/store/support-store.ts)): لیست، ایجاد، مشاهدهٔ جزئیات و مدیریت وضعیت با Badge وضعیت/اولویت رنگی.
  2. **پایگاه دانش**: کارت‌های مقالات راهنما دسته‌بندی‌شده.
  3. **سوالات متداول (FAQ)**: آکاردئون قابل بازشو.
  4. **آموزش‌ها**: ویدیوهای آموزشی با مدت‌زمان.

#### قوانین تجاری
- تیکت با `OPEN` ایجاد می‌شود و سپس می‌تواند به IN_PROGRESS → RESOLVED → CLOSED منتقل شود.
- اولویت (LOW/MEDIUM/HIGH/URGENT) و وضعیت هرکدام رنگ/برچسب مخصوص خود را دارند.

---

### 8.14 تنظیمات (Settings)

**مسیر:** `/settings` | **فایل:** [`settings/page.tsx`](src/app/(dashboard)/settings/page.tsx:80)

مرکز مدیریت پروفایل، تنظیمات سیستم و امنیت حساب در سه تب.

#### عناصر رابط کاربری (سه تب)
- **اطلاعات پروفایل**: ویرایش نام/ایمیل/تلفن کاربر فعلی (از [`useUserStore`](src/store/user-store.ts:80) تغذیه می‌شود) با کارت آواتار، Badge نقش و ذخیره‌سازی از طریق `updateUser`.
- **تنظیمات سیستم**: جدول کامل CRUD برای رکوردهای `Setting` (از [`useSettingStore`](src/store/setting-store.ts:79)) با جستجو، فیلتر دسته/وضعیت فعال، صفحه‌بندی و فرم اعتبارسنجی‌شده با Zod ([`setting-schema.ts`](src/modules/settings/setting-schema.ts:24)).
- **امنیت**: تغییر رمز عبور (شبیه‌سازی‌شده) و سوییچ‌های ترجیحات امنیتی.

#### فرم تنظیم سیستم ([`SettingForm`](src/modules/settings/setting-form.tsx))
- فیلدها: `key` (فقط حروف کوچک/عدد/زیرخط)، `label`، `value`، `category`، `type`، `description`، `options` (رشتهٔ جدا شده با کاما، فقط برای نوع `SELECT`) و `isActive`.
- برچسب/رنگ دسته و برچسب نوع از ثابت‌ها ([`SETTING_CATEGORY_LABELS`](src/constants/index.ts:196)، [`SETTING_TYPE_LABELS`](src/constants/index.ts:204)، [`SETTING_CATEGORY_COLORS`](src/constants/index.ts:213)) خوانده می‌شوند.
- تبدیل مقادیر فرم به ورودی سرویس با [`formValuesToCreateInput`](src/modules/settings/setting-schema.ts:98) و اعتبارسنجی نوع-محور با [`validateSettingValue`](src/modules/settings/setting-schema.ts:119) (مثلاً NUMBER باید عدد باشد، COLOR باید هگز معتبر باشد).

#### جریان اطلاعات
UI ← [`useSettingStore`](src/store/setting-store.ts:79) ← [`setting-service`](src/services/setting-service.ts:1) ← `runQuery` ← [`mock/settings.json`](src/mock/settings.json:1). هر جهش (`createSetting`/`updateSetting`/`deleteSetting`) پس از انجام، `fetchSettings()` را فراخوانی می‌کند.

#### قوانین تجاری و سطح دسترسی
- این مسیر به ماژول `SETTINGS` تعلق دارد و نمایش آن منوط به مجوز `VIEW` همان ماژول است.
- کلید (`key`) یکتا و بر اساس الگوی `^[a-z0-9_]+$` اعتبارسنجی می‌شود.
- Toast فارسی برای ایجاد/ویرایش/حذف موفق و ناموفق؛ ConfirmDialog پیش از حذف.

---

## 9. پوسته اپلیکیشن (App Shell) و عناصر مشترک

### ۹.۱ AppShell
[`AppShell`](src/components/layout/app-shell.tsx:20) در زمان mount، کاربران و مجوزها را bootstrap می‌کند، نقش کاربر فعلی (`currentUser` که پیش‌تر توسط [`AuthGuard`](src/components/auth/auth-guard.tsx:20) تنظیم شده) را با استور مجوز همگام می‌کند و چیدمان (Sidebar + TopNav + محتوای اسکرول‌شونده) را ارائه می‌دهد. چون احراز هویت در `AuthGuard` (بالای این پوسته در layout) انجام می‌شود، `AppShell` با اطمینان فرض می‌کند `currentUser` مقدار دارد.

### ۹.۲ Sidebar ([`sidebar.tsx`](src/components/layout/sidebar.tsx:1))
- **Brand**: لوگوی «املک CRM» با انیمیشن جمع‌شدگی.
- **NavList**: آیتم‌های منو بر اساس [`NAV_ITEMS`](src/constants/index.ts:47) که بر اساس مجوز VIEW فیلتر می‌شوند؛ با هایلایت مسیر فعال (با `layoutId` انیمیشن مشترک Framer Motion).
- **حالت جمع‌شده**: با Tooltip برای آیکن‌ها (ذخیره در [`useUIStore`](src/store/ui-store.ts)).
- **UserFooter**: پروفایل mini کاربر فعلی (`currentUser`) با آواتار، نام و برچسب نقش.
- **Drawer موبایل**: با [`Sheet`](src/components/ui/sheet.tsx) برای صفحات کوچک.

### ۹.۳ TopNav ([`top-nav.tsx`](src/components/layout/top-nav.tsx:1))
- **Breadcrumb پویا**: ساخته‌شده از pathname و NAV_ITEMS.
- **GlobalSearch**: ورودی جستجوی بازشونده.
- **NotificationsMenu**: زنگ با لیست اعلان‌های mock و نشان تعداد.
- **UserMenu**: آواتار با منوی پروفایل/تنظیمات/**خروج** ([`logout()`](src/store/user-store.ts:68) که نشست را پاک و کاربر را به `/login` هدایت می‌کند).
- **ThemeSwitcher**: سوییچ Light/Dark/System.

### ۹.۴ کامپوننت‌های مشترک
[`components/shared`](src/components/shared/index.ts): [`DataTable`](src/components/shared/data-table.tsx)، [`DataTablePagination`](src/components/shared/data-table-pagination.tsx)، [`PageHeader`](src/components/shared/page-header.tsx)، [`SearchBar`](src/components/shared/search-bar.tsx)، [`StatusBadge`](src/components/shared/status-badge.tsx)، [`MetricCard`](src/components/shared/metric-card.tsx)، [`ChartCard`](src/components/shared/chart-card.tsx)، [`SectionCard`](src/components/shared/section-card.tsx)، [`EmptyState`](src/components/shared/empty-state.tsx)، [`ConfirmDialog`](src/components/shared/confirm-dialog.tsx)، و انواع Skeleton.

### ۹.۵ کتابخانهٔ کامپوننت‌های تحلیلی (Analytics)
پوشهٔ [`components/analytics`](src/components/analytics/index.ts:1) یک لایهٔ قابل‌استفاده‌مجدد و آگاه از تم برای مصورسازی داده است که بر پایهٔ **Recharts** ساخته شده و در داشبورد و گزارش‌ها به‌کار می‌رود.

- **کارت‌ها**: [`AnalyticsCard`](src/components/analytics/AnalyticsCard.tsx)، [`AnalyticsSection`](src/components/analytics/AnalyticsSection.tsx)، [`MetricCard`](src/components/analytics/MetricCard.tsx) (با حالت‌های Skeleton/Empty).
- **کروم نمودار**: [`ChartContainer`](src/components/analytics/ChartContainer.tsx)، [`ChartHeader`](src/components/analytics/ChartHeader.tsx)، [`ChartTooltip`](src/components/analytics/ChartTooltip.tsx)، [`ChartLegend`](src/components/analytics/ChartLegend.tsx)، [`ChartEmptyState`](src/components/analytics/ChartEmptyState.tsx)، [`ChartLoadingState`](src/components/analytics/ChartLoadingState.tsx)، [`ChartFilters`](src/components/analytics/ChartFilters.tsx)، [`Sparkline`](src/components/analytics/Sparkline.tsx).
- **نمودارها**: [`AreaChart`](src/components/analytics/charts/AreaChart.tsx)، [`LineChart`](src/components/analytics/charts/LineChart.tsx)، [`BarChart`](src/components/analytics/charts/BarChart.tsx)، [`DonutChart`](src/components/analytics/charts/DonutChart.tsx)، [`RadialChart`](src/components/analytics/charts/RadialChart.tsx)، [`TrendChart`](src/components/analytics/charts/TrendChart.tsx)، [`Heatmap`](src/components/analytics/charts/Heatmap.tsx).
- **رنگ و تم**: توکن‌های معنایی رنگ (مثل `blue/emerald/amber/rose` که به متغیرهای CSS `--chart-<color>` نگاشت می‌شوند)، [`DOMAIN_COLORS`](src/components/analytics/types/analytics.ts:37)، و هوک‌های [`useChartColors`](src/components/analytics/hooks/useChartColors.ts:1)، [`useChartTheme`](src/components/analytics/hooks/useChartTheme.ts:1)، [`useChartFormatter`](src/components/analytics/hooks/useChartFormatter.ts:1) و [`useSeriesVisibility`](src/components/analytics/hooks/useSeriesVisibility.ts:1).
- **چرخه‌حیات یکنواخت**: هر نمودار وضعیت‌های `loading`/`empty`/`error`/`success` (نوع [`ChartStatus`](src/components/analytics/types/analytics.ts:93)) را پشتیبانی می‌کند.

### ۹.۶ کتابخانهٔ نقشهٔ تعاملی (Map)
پوشهٔ [`components/map`](src/components/map/Map.tsx:81) نقشهٔ MapLibre GL را به‌صورت یک کامپوننت مستقل و قابل‌استفاده‌مجدد کپسوله می‌کند (مصرف‌کنندگان: صفحهٔ [`/map`](src/app/(dashboard)/map/page.tsx:56) و انتخابگر مکان [`LocationPicker`](src/components/map/LocationPicker.tsx) در فرم ملک). ساختار شامل: کامپوننت اصلی [`Map`](src/components/map/Map.tsx:81)، زیرکامپوننت‌های نشانگر/خوشه/پاپ‌آپ/کنترل/راهنما، هوک‌های `useMap`/`useMapMarkers`/`useFlyTo`، پیکربندی ثابت در [`map-config.ts`](src/components/map/lib/map-config.ts:1)، و تایپ‌ها در [`types/map.ts`](src/components/map/types/map.ts:1) است. جزئیات رفتار در بخش ۸.۶ آمده است.

---

## 10. وضعیت‌های سیستم، خطاها و پیغام‌ها

سیستم دارای الگوی یکنواخت برای مدیریت وضعیت‌ها است:

| وضعیت | رفتار | نمونه پیام فارسی |
|---|---|---|
| **Loading** | نمایش Skeleton/ListSkeleton/CardSkeleton | — |
| **موفقیت** | Toast سبز `toast.success` + بازنشانی داده | «مشتری حذف شد»، «ملک اضافه شد»، «مجوز به‌روزرسانی شد» |
| **خطا** | Toast قرمز `toast.error` یا بنر خطا | «حذف مشتری ناموفق بود»، «عملیات ناموفق بود» |
| **Empty** | [`EmptyState`](src/components/shared/empty-state.tsx) با آیکن و راهنما | — |
| **یافت‌نشده** | حالت notFound در صفحات جزئیات | — |
| **بدون مجوز** | پنهان‌سازی عنصر/جلوگیری از fetch | «مجوزهای مدیر ارشد قابل تغییر نیست» (Toast اطلاعاتی) |

هر Store دارای پرچم‌های `loading` و `error` است؛ خطاها به‌صورت پیام فارسی قابل‌فهم به کاربر نمایش داده می‌شوند و خطاهای سیستمی در لایهٔ سرویس با `throw` منتشر می‌شوند تا در UI گرفته شوند.

---

## 11. قوانین تجاری (Business Rules)

1. **چرخهٔ عمر مشتری**: یک مشتری از `NEW` آغاز کرده و می‌تواند از CONTACTED → INTERESTED → NEGOTIATION → CLOSED (یا LOST) عبور کند؛ این وضعیت در فیلدهای فیلتر و StatusBadge منعکس می‌شود.
2. **وضعیت ملک**: AVAILABLE قابل رزرو/فروش/اجاره است؛ RESERVED نقطهٔ میانی پیش از SOLD/RENTED است.
3. **فعالیت سررسید**: فعالیت PENDING با `scheduledAt < now` به‌عنوان overdue شمارش و در آمار برجسته می‌شود.
4. **تکمیل سریع**: فعالیت‌ها می‌توانند بدون باز کردن فرم به‌صورت بهینه‌سازانه تکمیل شوند (`completedAt` ست می‌شود).
5. **عدم تغییر در SUPER_ADMIN**: ماتریس مجوز این نقش غیرقابل ویرایش است.
6. **ذخیره‌سازی فیلترها**: فیلترهای هوشمند و جستجوهای اخیر در `localStorage` مرورگر نگهداری می‌شوند (دادهٔ کاربر، نه سرور).
7. **بومی‌سازی تقویم**: تمام تاریخ‌ها در UI جلالی نمایش داده می‌شوند اما در لایهٔ داده ISO-8601 باقی می‌مانند.
8. **ارزش پولی**: مبالغ به‌صورت IRR فشرده نمایش داده می‌شوند تا اعداد بزرگ املاک خوانا بمانند.
9. **تاریخچهٔ جهش**: هر موجودیت دارای `updatedAt` است که پس از هر ویرایش به‌روز می‌شود.
10. **همگام‌سازی نقش**: نقش مجوز همواره با کاربر فعلی همگام است؛ تغییر کاربر فعلی فوراً دسترسی‌ها را تغییر می‌دهد.
11. **احراز هویت پیش‌نیاز دسترسی**: هیچ صفحه‌ای در `(dashboard)` بدون نشست معتبر نمایش داده نمی‌شود؛ [`AuthGuard`](src/components/auth/auth-guard.tsx:20) کاربر احراز‌نشده را به `/login` هدایت و مسیر اصلی را برای بازگشت (deep-link) حفظ می‌کند.
12. **ترتیب مختصات نقشه**: مختصات در دامنه به‌صورت `{ lat, lng }` ذخیره می‌شوند اما در API نقشه به ترتیب MapLibre یعنی `[lng, lat]` ارسال می‌گردند.
13. **رمز دمو یکپارچه**: در محیط نمایشی، همهٔ حساب‌ها با رمز `123456` وارد می‌شوند و حساب‌های غیرفعال مسدود هستند.
14. **تنظیمات سیستم تایپ‌محور**: مقدار هر `Setting` بر اساس `type` اعتبارسنجی می‌شود (NUMBER عدد، COLOR هگز معتبر، SELECT محدود به `options`).

---

## 12. پیکربندی، راه‌اندازی و توسعه

### ۱۲.۱ پیش‌نیازها
- Node.js (مطابق `@types/node ^20`)
- npm (همراه `package-lock.json`)

### ۱۲.۲ دستورات
| دستور | توصیف |
|---|---|
| `npm run dev` | اجرای سرور توسعهٔ Next.js |
| `npm run build` | ساخت نسخهٔ production |
| `npm run start` | اجرای نسخهٔ build‌شده |
| `npm run lint` | اجرای ESLint |

### ۱۲.۳ مسیر توسعهٔ آینده (اتصال به بک‌اند واقعی)
به‌دلیل ایزوله‌بندی لایهٔ داده، اتصال به یک بک‌اند واقعی تنها نیازمند بازنویسی [`api-client.ts`](src/services/api-client.ts:1) و سرویس‌های موجود است؛ به‌شرطی که امضای توابع و قراردادهای [`PaginatedResponse`](src/types/index.ts:234)/[`ApiResponse`](src/types/index.ts:240) حفظ شوند، Storeها و کامپوننت‌ها بدون تغییر خواهند کار کرد.

### ۱۲.۴ قراردادهای کدنویسی
- بدون استفاده از `any` — تمام اشکال دامنه صریحاً تایپ‌شده‌اند.
- کامپوننت‌ها همواره از Store تغذیه می‌کنند، نه از سرویس مستقیم (به‌استثنای صفحات جزئیاتی که نیاز به fetch مستقیم دارند).
- برچسب‌ها و رنگ‌های وضعیت متمرکز در [`constants/index.ts`](src/constants/index.ts:1) نگهداری می‌شوند.
- رابط کاربری کاملاً RTL و دو-حالته (Light/Dark) است و باید برای هر ویژگی جدید رعایت شود.
- نقشهٔ MapLibre به‌دلیل وابستگی به `window` باید همواره با `next/dynamic` و `ssr: false` بارگذاری شود.

### ۱۲.۵ سابقهٔ تغییرات (Changelog)

#### نسخهٔ ۱.۵.۰ (۱۴۰۵/۰۸/۱۵)
- **ماژول بازاریابی و کمپین‌های پیامکی**: افزودن ارسال انبوه (Bulk) و نظیربه‌نظیر (Like-to-Like)، مدیریت قالب‌ها، تاریخچه کمپین‌ها و انتخابگر زمان شمسی.
- **انتشار خودکار در سایت و ویترین عمومی**: تاگل مستقیم `publishToSite` در لیست و فرم املاک، انتساب نام مشاور به فایل و برچسب ۵ روزه «فروخته شد» (`soldAt`).
- **یکپارچه‌سازی تیکتینگ کاراپرداز**: اتصال مرکز پشتیبانی به سرویس کاراپرداز با پشتیبانی از مکانیزم پورت ایمن.
- **داشبورد مصرف هوش مصنوعی**: پایش درخواست‌ها، لاگ‌ها و توکن‌های مصرفی هوش مصنوعی در مسیر [`/admin/ai-usage`](src/app/(dashboard)/admin/ai-usage/page.tsx).
- **پیامک‌های پیگیری پویا**: متغیر داینامیک `{ACTIVITY_TYPE}` برای جلسات، تماس‌ها و بازدیدها.

#### نسخهٔ ۱.۴.۰ (۱۴۰۵/۰۸/۰۸)
- **ماژول چت سازمانی**: سیستم کامل گفتگوی همکاران، کانال‌ها، پیام صوتی و اشتراک فایل‌های ملکی.
- **خلاصه هوشمند پیش از تماس (Pre-call Briefing)** و **میز کار هوش مصنوعی (AI Workbench)**.
- **کلیدهای میانبر کیبورد**: تعریف میانبرهای سریع در پنل و پنجره راهنما با کلید `?`.
- **بازطراحی سایدبار و ناوبری**: سایدبار مدرن با انیمیشن‌های روان و پشتیبانی کامل موبایل.

#### نسخهٔ ۱.۳.۰ (۱۴۰۵/۰۸/۰۳)
- **پشتیبانی از PWA**: قابلیت نصب وب‌اپلیکیشن و کارایی آفلاین.
- **مرکز آموزش و دانشنامه**: پایگاه دانش جامع و کاوشگر فیلدهای ملکی.
- **پشتیبانی از طرف دوم در پیگیری‌ها**: ثبت طرفین قرارداد و ارسال همزمان پیامک اطلاع‌رسانی.

#### نسخهٔ ۱.۲.۰ (۱۴۰۵/۰۷/۲۶)
- **سامانه آخرین تغییرات (What's New)**: ماژول اعلان نسخه‌ها و پنجره مودال تاریخچه تغییرات.

#### نسخهٔ ۱.۱.۰
- **احراز هویت**: افزودن صفحهٔ [`/login`](src/app/login/page.tsx:26)، [`AuthGuard`](src/components/auth/auth-guard.tsx:20)، [`auth-service`](src/services/auth-service.ts:1) و وضعیت نشست در [`useUserStore`](src/store/user-store.ts:80)؛ حذفِ رفتارِ انتخاب خودکار اولین `SUPER_ADMIN` به‌عنوان کاربر فعلی.
- **نقشهٔ واقعی**: جایگزینی بوم SVG با نقشهٔ **MapLibre GL** + خوشه‌بندی **Supercluster**، Popup و مسیریابی (بخش ۸.۶).
- **تنظیمات**: افزودن صفحهٔ [`/settings`](src/app/(dashboard)/settings/page.tsx:80) با سه تب پروفایل/سیستم/امنیت، موجودیت `Setting` و سرویس/استور/اسکیمای اختصاصی (بخش ۸.۱۴).
- **کتابخانهٔ Analytics**: لایهٔ قابل‌استفاده‌مجدد نمودارها بر پایهٔ Recharts (بخش ۹.۵).
- **اصلاح پشته**: Recharts ۳.x → **۲.x**؛ افزودن maplibre-gl، supercluster، react-day-picker و cmdk.
- **مدل داده**: افزودن Enum های `SettingCategory`/`SettingType` و موجودیت `Setting`.
- **پیمایش**: افزودن آیتم «تنظیمات» به [`NAV_ITEMS`](src/constants/index.ts:51) و `UserMenu` با خروج واقعی.

---

> **پایان مستندات** — این سند به‌عنوان مرجع واحد برای درک معماری، مدل داده، جریان‌های کاری، قوانین تجاری و رفتار صفحه‌به‌صفحهٔ سامانه AMLAK CRM تدوین شده است و باید همگام با تغییرات محصول به‌روزرسانی گردد.
