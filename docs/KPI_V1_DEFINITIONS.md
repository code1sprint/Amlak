# تعاریف KPI — نسخه ۱

تاریخ قفل: ۱۴۰۴/۰۷/۰۱ (۲۳ سپتامبر ۲۰۲۶)  
وضعیت: **تأییدشده — پیاده‌سازی‌شده**  
محصول: AMLAK CRM (Go/Echo + MongoDB + Next.js)  
کلکسیون‌ها: `leads` · `activities` · `deals` · `properties` · `users`

---

## هدف و محدوده

**هست:** پنج متریک فاز ۱ با فرمول و دانهٔ ثابت؛ محاسبهٔ **سمت سرور** (aggregation)؛ دو نما — سازمانی و شخصی.

**نیست:** افت مرحله‌به‌مرحلهٔ قیف، زمان چرخهٔ دقیق، snapshot شبانه، کش Redis، یا جمع‌زدن سمت کلاینت از لیست API.  
`GET /api/v1/deals/stats/summary` منبع حقیقت نیست: فقط `financials.agreedPrice` را جمع می‌زند و `deletedAt` را فیلتر نمی‌کند. نسخه ۱ باید هر دو را اصلاح کند. APIهای لیست سقف `limit ≤ 100` دارند؛ KPI هرگز از آن مسیر ساخته نمی‌شود.

---

## تعاریف قفل‌شده

| مفهوم | تعریف قفل |
|--------|-----------|
| **تماس مؤثر** | فعالیت `type ∈ {CALL, MEETING}` و `status = COMPLETED` و `outcome ∈ {CONNECTED, INTERESTED}`. `NO_ANSWER` مؤثر نیست. |
| **بازدید قیف** | فعالیت `type = VISIT` و `status = COMPLETED` و `outcome = VISIT_DONE` و `leadId` پر. بدون `leadId` در تبدیل لید→بازدید شمرده نمی‌شود. |
| **معامله بسته‌شده** | `deals.status = CLOSED` و `deletedAt = null` و `closedAt` داخل بازه. وضعیت مشاور معامله الان `OPEN` / `CLOSED` / `CANCELLED` است؛ KPI همچنان فقط `CLOSED` + `closedAt` را می‌شمارد. |
| **ارزش ریالی** | `SALE` / `PRE_SALE` = `financials.agreedPrice`. `RENT` = `mortgageAmount + (rentAmount × rentDurationMonths)` (هر جزء خالی = ۰). `PARTICIPATION` **جدا** گزارش می‌شود؛ وارد حجم فروش نمی‌شود مگر `agreedPrice` داشته باشد — آنگاه فقط در ردیف مشارکت. |
| **اولین تماس مؤثر** | کمینهٔ `completedAt` تماس‌های مؤثر همان لید → `leads.firstEffectiveContactAt`. |
| **به‌موقع — پاسخ اول** | `firstEffectiveContactAt − createdAt ≤ ۲ ساعت کاری`. ساعت کاری قفل: `Asia/Tehran`، شنبه–پنج‌شنبه ۰۹:۰۰–۱۸:۰۰؛ جمعه و خارج این بازه شمرده نمی‌شود. تعطیلات رسمی نسخه ۱ نیست. |
| **به‌موقع — پیگیری بعدی** | `completedAt ≤ scheduledAt`؛ اگر `dueAt` وجود داشت همان ملاک است (فعلاً فیلد نیست). |
| **بازهٔ پیش‌فرض** | ماه جاری جلالی (`Asia/Tehran`)؛ فیلتر اختیاری `from` / `to` روی فیلد تاریخ هر KPI (جدول زیر). |
| **دانهٔ سازمانی** | همهٔ رکوردهای آژانس؛ فیلتر اختیاری کارشناس. بیننده: `SUPER_ADMIN` یا `MANAGER` با `REPORTS.VIEW`. |
| **دانهٔ شخصی** | فقط اعداد همان کارشناس. بیننده: `CONSULTANT` (و در صورت دسترسی، `ASSISTANT`) فقط خود. |

---

## جدول KPI نسخه ۱

| KPI | فرمول | منبع فیلد / کلکسیون | دانه | نقش بیننده | وضعیت داده |
|-----|--------|----------------------|------|------------|------------|
| ۱. تعداد فعالیت بر اساس نوع | `COUNT` فعالیت‌های `status=COMPLETED` با `completedAt ∈ بازه`، گروه `type` × کارشناس (`consultantId`) | `activities`: `type`, `status`, `completedAt`, `consultantId` | سازمان / شخصی | سازمان: SA+مدیر+`REPORTS.VIEW`؛ شخصی: خود | **موجود** |
| ۲. فایل ثبت‌شده | `COUNT` فایل با `createdAt ∈ بازه` و `deletedAt = null` و `status ≠ DRAFT`، گروه `consultantId` | `properties`: `consultantId`, `createdAt`, `deletedAt`, `status` | سازمان / شخصی | همان | **موجود** — `DRAFT` از KPI خارج است |
| ۳. تعداد و ارزش معاملهٔ بسته | تعداد: `COUNT` معاملهٔ بسته‌شده. ارزش: جمع فرمول ریالی، گروه `type` × `primaryConsultantId` | `deals`: `type`, `status`, `primaryConsultantId`, `closedAt`, `deletedAt`, `financials.*` | سازمان / شخصی | همان | **موجود ناقص** — `stats/summary` فقط `agreedPrice` و بدون `deletedAt` |
| ۴. زمان پاسخ به لید | میانه و سهم به‌موقع روی لیدهای `createdAt ∈ بازه` که `firstEffectiveContactAt` دارند؛ تأخیر = ساعت کاری بین `createdAt` و `firstEffectiveContactAt` | `leads`: `createdAt`, `assignedConsultantId`, **`firstEffectiveContactAt`** + `activities` برای پر کردن | سازمان / شخصی | همان | **باید اضافه شود** |
| ۵. تبدیل لید → بازدید → معامله | کوهورت: لیدهای `createdAt ∈ بازه`. نرخ بازدید = لید با `firstVisitAt` / کوهورت. نرخ معامله = لید با `convertedDealId` و معاملهٔ `CLOSED` / کوهورت. نرخ بازدید→معامله = همان صورت روی مخرجِ دارای بازدید. فقط معاملات تقاضامحور (`SALE`/`PRE_SALE`/`RENT` با `leadId`) | `leads`: `createdAt`, **`firstVisitAt`**, **`convertedDealId`**؛ `activities` بازدید قیف؛ `deals.leadId` + `status` + `deletedAt` | سازمان / شخصی | همان | **باید اضافه شود** — `leadId` روی VISIT و Deal تقاضامحور الزامی است |

شاخص‌های کمکی (نه متریک متعهد جدا): سهم پاسخ به‌موقع؛ تعداد مشارکت جدا از حجم فروش.

---

## فیلدها و رویدادهای حداقل

**موجود — استفاده شود:**  
`leads.stage` · `assignedConsultantId` · `createdAt` · `closedAt` · `nextContactAt`  
`activities.type` · `status` · `outcome` · `consultantId` · `leadId` · `scheduledAt` · `completedAt` · `customerId`  
`deals.type` · `status` · `primaryConsultantId` · `collaboratorIds` · `leadId` · `closedAt` · `deletedAt` · `financials.agreedPrice` / `mortgageAmount` / `rentAmount` / `rentDurationMonths`  
`properties.consultantId` · `createdAt` · `deletedAt` · `status`  
`users.id` + نقش

**باید اضافه شود روی `leads`:**  
`firstEffectiveContactAt` · `firstVisitAt` · `convertedDealId` · `stageChangedAt`

**اختیاری بعدی (نسخه ۱ بدون آن کار می‌کند):** `activities.dueAt`

**رویدادها (بدون کد):**  
۱) تکمیل CALL/MEETING مؤثر → اگر `firstEffectiveContactAt` خالی است، همان `completedAt` را بنویس.  
۲) تکمیل VISIT با `VISIT_DONE` و `leadId` → اگر `firstVisitAt` خالی است، بنویس.  
۳) بستن Deal تقاضامحور با `leadId` → `convertedDealId` لید.  
۴) تغییر `leads.stage` → `stageChangedAt = now`.  
۵) KPI فقط aggregation سرور؛ هرگز صفحهٔ لیست.

---

## قوانین انتساب کارشناس

| موجودیت | فیلد مالک KPI | قانون نسخه ۱ |
|----------|----------------|---------------|
| فعالیت | `activities.consultantId` | انجام‌دهنده؛ نه مالک لید/فایل. |
| لید (پاسخ و تبدیل) | `leads.assignedConsultantId` | مالک فعلی کارت قیف. |
| فایل | `properties.consultantId` | ثبت‌کنندهٔ مسئول فایل. |
| معامله | `deals.primaryConsultantId` | **فقط مسئول اصلی** در تعداد و ارزش. `collaboratorIds` در KPI نسخه ۱ شمرده نمی‌شوند (نه نصف، نه تکراری). |

انتقال مالکیت (`REASSIGN`) اعداد تاریخی را جابه‌جا می‌کند: نسخه ۱ snapshot شبانه ندارد؛ گزارش روی مالک **فعلی** است.

---

## دادهٔ تاریخی

بک‌فیل از فعالیت‌ها و معاملات موجود مجاز است. هر عدد یا ردیف محاسبه‌شده از گذشته — نه از رویداد زنده — باید برچسب **تخمینی** داشته باشد. لید بدون تماس مؤثر قابل‌بازسازی: `firstEffectiveContactAt` خالی می‌ماند و از مخرج «سهم به‌موقع» و میانه خارج می‌شود (در مخرج کوهورت تبدیل می‌ماند).

---

## خارج از نسخه ۱

- افت قیف مرحله‌به‌مرحله (`NEW → CONTACTED → …`) و تحلیل ریزش  
- زمان چرخهٔ دقیق (لید→بازدید→بستن به‌صورت SLA چندمرحله‌ای)  
- snapshot شبانه / جدول واقعه‌نگاری KPI  
- Redis یا هر کش به‌عنوان منبع عدد  
- تعطیلات رسمی در ساعت کاری؛ `dueAt`؛ سهم همکار  

تعاریف پیشنهادی فاز ۲ (جداگانه، نسخه ۱ را تغییر نمی‌دهد): [`docs/KPI_V2_DEFINITIONS.md`](KPI_V2_DEFINITIONS.md)

---

## معیار پذیرش نسخه ۱

- [ ] پنج KPI جدول فقط با aggregation سرور و بازهٔ پیش‌فرض ماه جاری جلالی  
- [ ] تماس مؤثر و بازدید دقیقاً مطابق جدول تعاریف؛ `NO_ANSWER` و `DRAFT` فایل خارج  
- [ ] ارزش ریالی فروش/پیش‌فروش/اجاره/مشارکت جدا؛ اجاره با فرمول رهن+اجاره×مدت  
- [ ] `stats/summary` دیگر منبع نیست مگر `deletedAt = null` و فرمول ریالی نسخه ۱  
- [ ] سازمان: SA/مدیر + `REPORTS.VIEW`؛ شخصی: فقط خود کارشناس  
- [ ] انتساب معامله فقط `primaryConsultantId`  
- [ ] فیلدهای جدید لید پر می‌شوند؛ تاریخ بک‌فیل برچسب تخمینی دارد  
- [ ] افت قیف، چرخهٔ دقیق، snapshot و Redis در UI/API نسخه ۱ نیستند  
