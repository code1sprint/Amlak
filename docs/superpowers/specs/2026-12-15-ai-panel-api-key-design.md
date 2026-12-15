# طراحی بارگذاری API Key سرویس هوش مصنوعی از پنل

**تاریخ:** 2026-12-15  
**اندازه کار:** تغییر کوچک (Small change)

## هدف و چرایی
امکان ثبت، تغییر و حذف `AVALAI_API_KEY` از داخل صفحه **پایش هوش مصنوعی (`/admin/ai-usage`)** توسط `SUPER_ADMIN`، بدون نیاز به دسترسی به سرور یا ویرایش دستی `.env` و ری‌استارت کانتینر `AI`.

## محدودیت‌ها و غیرهدف‌ها (Non-goals)
- تغییر تنظیمات مدل‌ها یا `AVALAI_BASE_URL` از پنل در این مرحله انجام نمی‌شود (فقط `API Key`).
- سرویس `AI` همچنان stateless باقی می‌ماند و به دیتابیس متصل نمی‌شود.
- دسترسی تغییر یا مشاهده تنظیمات کلید فقط برای `SUPER_ADMIN` است.

## رویکردهای بررسی‌شده
1. **ذخیره در MongoDB بک‌اند + ارسال با هدر داخلی به سرویس `AI` (انتخاب‌شده):**  
   تنظیمات در کالکشن `ai_settings` در MongoDB ذخیره می‌شود. کلاینت‌های Go در هر درخواست، کلید فعال را در هدر `X-Avalai-Api-Key` به سرویس `AI` می‌فرستند و سرویس `AI` در نبود هدر از `AVALAI_API_KEY` موجود در `.env` استفاده می‌کند. با معماری `--workers 2` و stateless بودن `AI` کاملاً سازگار است و بلافاصله اعمال می‌شود.
2. **ذخیره در حافظه سرویس `AI`:** به دلیل ۲ ورکر بودن `uvicorn` بین ورکرها هماهنگ نمی‌شود و با ری‌استارت از بین می‌رود.
3. **اتصال مستقیم سرویس `AI` به MongoDB:** نیازمند افزودن درایور و کانفیگ دیتابیس به سرویس سبک پایتون است.

## جزئیات طراحی

### ۱. سرویس `AI` (Python / FastAPI)
- پشتیبانی از هدر `X-Avalai-Api-Key` در درخواست‌های `/v1/*` (`match/explain`، `embed`، `kpi/brief`، `assistant/turn`، `activity/*`، `usage/*`).
- اگر هدر غیرخالی ارسال شده باشد، به جای `settings.avalai_api_key` استفاده می‌شود؛ در غیر این صورت fallback به `AVALAI_API_KEY` داخل `.env` سرویس `AI`.
- بررسی `is_configured` در endpointهای `/v1/*` بر اساس کلید مؤثر (`header_key or settings.avalai_api_key`) انجام می‌شود.

### ۲. بک‌اند (Go / Echo / MongoDB)
- افزودن تنظیمات در پکیج `aiusage` (یا `aisettings` متصل به `aiusage`):
  - کالکشن `ai_settings` با سند singleton (`key: "default"`، فیلد `apiKey` و زمان‌های `createdAt` / `updatedAt`).
  - الگوی امنیتی مشابه `sms`:
    - `GET /api/v1/admin/ai-usage/settings` (فقط `SUPER_ADMIN`): بازگرداندن `apiKeyConfigured`، `apiKeyMasked` (نمایش ۴ کاراکتر آخر مثل `••••abcd`) و `apiKeyFromPanel` (بدون افشای کلید کامل در خروجی).
    - `PUT /api/v1/admin/ai-usage/settings` (فقط `SUPER_ADMIN`): ثبت/بروزرسانی `apiKey` (اگر خالی ارسال شود کلید فعلی حفظ می‌شود؛ با `clearApiKey: true` کلید پنل پاک و به `.env` برمی‌گردد).
  - متد `ResolveAPIKey(ctx)` برای کلاینت‌های `aiusage`، `assistant`، `match` و `activity` تا در هر درخواست به `AI_SERVICE_URL` هدر `X-Avalai-Api-Key` را ست کنند (در صورت وجود کلید در DB یا `AVALAI_API_KEY` بک‌اند).

### ۳. فرانت‌اند (Next.js / `/admin/ai-usage`)
- افزودن سرویس‌های `getAISettings` و `updateAISettings` در `Frontend/src/services/ai-usage-service.ts`.
- افزودن بخش/کارت تنظیمات کلید API در صفحه `Frontend/src/app/(dashboard)/admin/ai-usage/page.tsx`:
  - نمایش وضعیت فعلی (تنظیم‌شده از پنل / از `.env` / تنظیم‌نشده + کلید ماسک‌شده).
  - فیلد ورودی رمز (`password` با دکمه نمایش/مخفی موقت تایپ)، دکمه ذخیره، دکمه حذف کلید پنل (بازگشت به `.env`) و بروزرسانی خودکار آمار صفحه پس از تغییر کلید.
