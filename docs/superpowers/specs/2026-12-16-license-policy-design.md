# طراحی اعمال سیاست فروش و لایسنس KaraPardaz در AMLAK CRM

**تاریخ:** ۲۰۲۶-۱۲-۱۶  
**برنچ:** `feature/license-policy`  
**مرجع سیاست فروش:** `/home/soheil/My/Code1Sprint/KaraPardaz/src/lib/products/definitions/amlak-crm.ts` و `docs/billing/api-contract.md`

---

## ۱. هدف و چرایی (Intent & Why)
پلتفرم **کاراپرداز (KaraPardaz)** به‌عنوان Control Plane مرکزی، سیاست فروش سه سطحی (`core`، `professional`، `enterprise`)، محدودیت‌های کمی (تعداد کاربر، سهمیه پیامک، سهمیه چت‌بات، مناطق دیوار)، چرخه حیات اشتراک (`trialing`، `active`، `past_due`، `read_only`، `canceled`، `suspended`) و گزارش مصرف (Heartbeat) را مدیریت می‌کند.  
هدف این طراحی، پیاده‌سازی سمت کلاینت (Product Enforcement) در **AMLAK CRM** است تا قراردادهای امنیتی، سهمیه‌ای و تجربه کاربری سیاست فروش به‌صورت واقعی و قابل اتکا در Backend (Go) و Frontend (Next.js) اعمال شوند.

---

## ۲. اهداف، غیرهدف‌ها و ضدهدف‌ها
### اهداف (Goals)
- دریافت دوره‌ای و دستی توکن لایسنس **Ed25519 (EdDSA)** از `GET /api/v1/control/license` و اعتبارسنجی امضا، `iss`، `aud` و `iid`.
- پشتیبانی از کارکرد آفلاین تا پایان پنجره بافر ۷ روزه (`exp = max(periodEnd, graceEnd) + 7d`) با ذخیره آخرین توکن معتبر در MongoDB.
- ارسال دوره‌ای Heartbeat امضاشده با **HMAC-SHA256** به `POST /api/v1/control/heartbeat` شامل آمار تجمعی بدون PII.
- اعمال دقیق ۱۷ فلگ فیچر در مسیرها و سرویس‌های Backend و نمایش هوشمند در Frontend.
- اعمال چرخه وضعیت اشتراک: مسدودسازی عملیات نوشتن در `read_only` / `canceled` / `suspended` با حفظ دسترسی خواندن و خروجی گرفتن (`export`).
- اعمال سقف کاربران فعال (`maxUsers`)، سهمیه ماهانه پیامک ۷۰ کاراکتری (`smsSegments`) و پیام چت‌بات (`chatbotMessages`) با هشدار ۸۰٪ و توقف ۱۰۰٪ (با لحاظ `creditsRemaining` و استثنای پنل پیامک اختصاصی در `enterprise`).

### غیرهدف‌ها (Non-Goals)
- پیاده‌سازی درگاه پرداخت، صدور فاکتور یا پنل خرید داخل AMLAK (این موارد در پرتال KaraPardaz انجام می‌شود).
- پیاده‌سازی ماژول جدید اسکرپر خودکار دیوار (`divar_scraper`) یا اتصال API انتشار مستقیم دیوار (`divar_publish` فعلاً دیالوگ تولید آگهی موجود را gate می‌کند).

### ضدهدف‌ها (Anti-Goals)
- نباید در محیط توسعه محلی (وقتی متغیرهای `CONTROL_PLANE_URL` / `INSTANCE_ID` تنظیم نشده‌اند) سیستم از کار بیفتد یا تست‌های فعلی بشکنند.
- نباید در حالت `read_only` دسترسی مدیر به مشاهده داده‌ها یا خروجی گرفتن (Export) مسدود شود.

---

## ۳. رویکردهای بررسی‌شده و انتخاب نهایی
1. **گزینه ۱ (انتخاب‌شده): معماری جامع Control-Plane Client + Backend Enforcement + UX آگاه از پلن**
   - ایجاد ماژول مستقل `internal/license` در Go، کش + ذخیره توکن آفلاین، میدل‌ورهای سطح روتر و گاردهای سطح سرویس، شمارنده دقیق بخش پیامک/چت‌بات، اندپوینت وضعیت برای فرانت‌اند، بنرهای هشدار، قفل بصری منوها و تب «اشتراک و لایسنس» در تنظیمات.
   - *توازن:* امنیت واقعی سمت سرور و تطابق کامل با سیاست فروش، با تفکیک تمیز از منطق دامنه.
2. **گزینه ۲ (ردشده): پیاده‌سازی مینیمال فقط برای Feature Flag**
   - بدون شمارش سهمیه پیامک/چت‌بات، هشدار ۸۰٪ و داشبورد مصرف؛ ناقص‌کننده هسته سیاست فروش.
3. **گزینه ۳ (ردشده): گزینه ۱ + پیاده‌سازی کامل فیچرهای غایب (مثل اسکرپر دیوار و VIP جدید)**
   - اسکوپ بیش از حد بزرگ می‌شود و ریسک تداخل با فیچرهای در حال توسعه را بالا می‌برد.

---

## ۴. معماری و جزئیات فنی

### ۴.۱. پیکربندی محیطی (Backend Config)
در `Backend/pkg/config/config.go` ساختار `LicenseConfig` اضافه می‌شود:
- `CONTROL_PLANE_URL` (مثلاً `https://karapardazavand.ir` یا `http://localhost:3000`)
- `INSTANCE_ID` (شناسه یکتای نمونه)
- `INSTANCE_KEY` (کلید خام نمونه برای Bearer و HMAC-SHA256)
- `LICENSE_ED25519_PUBLIC_KEY` (کلید عمومی SPKI PEM)
- `LICENSE_REFRESH_INTERVAL` (پیش‌فرض `15m`)
- `HEARTBEAT_INTERVAL` (پیش‌فرض `15m`)
- `CRM_VERSION` (پیش‌فرض نسخه اپلیکیشن، مثلاً `1.0.0`)
- `LICENSE_FAIL_CLOSED` (بولین؛ در حالت پیکربندی‌شده، اگر هیچ توکن معتبری در کش/دیتابیس نباشد دسترسی نوشتنی یا فیچرها بسته می‌شوند؛ وقتی `CONTROL_PLANE_URL` یا `INSTANCE_ID` خالی باشد، حالت `disabled/dev` فعال است و همه قابلیت‌ها آزادند).

### ۴.۲. ماژول `Backend/internal/license`
- **Verify توکن:** استفاده از `github.com/golang-jwt/jwt/v5` (موجود در `go.mod`) با `jwt.SigningMethodEdDSA` و `x509.ParsePKIXPublicKey` برای کلید عمومی Ed25519. بررسی `iss == "karapardaz-control"`، `aud == "amlak-crm"`، `iid == cfg.InstanceID` و زمان انقضا (`exp`).
- **ذخیره‌سازی (`license_state` در MongoDB):** ذخیره آخرین توکن معتبر، زمان آخرین همگام‌سازی موفق، وضعیت آخرین خطا (مثل `INSTANCE_SUSPENDED`) و کلیدهای ارسالی هشدار ۸۰٪ / ۱۰۰٪ (`alertSentKeys` برای جلوگیری از اسپم نوتیفیکیشن در یک دوره).
- **شمارشگرهای دوره (`period_start` تا `period_end`):**
  - `smsSegmentsUsedPeriod`: جمع بخش‌های پیامک ارسالی موفق/پذیرفته‌شده در دوره جاری از دو منبع:
    1. `sms` (اتوماسیون یادآوری و تایید قرار) — محاسبه بخش ۷۰ کاراکتری روی متن ارسالی/پیشنمایش.
    2. `marketing` (کمپین‌های گروهی و Like-to-Like) — محاسبه بخش ۷۰ کاراکتری روی پیام هر گیرنده.
  - **استثنای Enterprise:** اگر `plan == "enterprise"` و سوپرادمین کلید اختصاصی `sms.ir` را در تنظیمات پنل (`sms_settings` یا `marketing_settings` غیر از مقدار `env`) ثبت کرده باشد، `enterpriseCustomSmsActive = true` شده و ارسال پیامک از سهمیه KaraPardaz کسر/مسدود نمی‌شود (ولی آمار مصرف کماکان در گزارش داخلی قابل مشاهده است).
  - `chatbotMessagesUsedPeriod`: شمارش پیام‌های ارسالی کاربر در `assistant` در بازه `[period_start, period_end)`.
- **کارگرهای پس‌زمینه (Workers در `app.go`):**
  1. **License Sync Worker:** هنگام استارت و هر `LICENSE_REFRESH_INTERVAL` توکن را از Control Plane می‌گیرد؛ در صورت دریافت `403 INSTANCE_SUSPENDED` وضعیت محلی را فوری به `suspended` تغییر می‌دهد؛ در صورت خطای شبکه از آخرین توکن معتبر تا زمان انقضای بافر آفلاین (`exp`) استفاده می‌کند.
  2. **Heartbeat Worker:** هر `HEARTBEAT_INTERVAL` بدنه JSON را ساخته و با `HMAC-SHA256(INSTANCE_KEY, "${ts}.${rawBody}")` امضا کرده و به `POST /api/v1/control/heartbeat` ارسال می‌کند.

### ۴.۳. نگاشت ۱۷ فلگ و اعمال در Backend
| کلید فلگ | پلن پایه | نقاط اعمال در Backend (`routes.go` / Services) |
|---|---|---|
| `trash` | Core | `/trash/*`, `/admin/deletion-log/*` |
| `smart_matching` | Pro | `POST /leads/:id/match` |
| `lead_followup` | Pro | `/leads/*`, `/activities/*` |
| `deals_commission` | Pro | `/deals/*` (شامل ثبت معامله و کمیسیون) |
| `contracts` | Pro | بخش `Contract` در `deal.Service` (ایجاد/ویرایش قرارداد معامله) |
| `activity_log` | Pro | `/reports/activity-logs*` |
| `live_location` | Pro | `/live-location*` (REST + WebSocket) |
| `vip_files` | Pro | تنظیم/ویرایش `FileOwnership` شخصی یا `IsConfidential` در `property.Service` |
| `sms_automation` | Pro | `/sms/*` (غیر از خواندن تنظیمات در صورت نیاز؛ ارسال/زمان‌بندی/تغییر تنظیمات) + Worker یادآور |
| `sms_marketing_basic` | Pro | `/marketing/*` (`SendBulk`, قالب‌ها، کمپین‌ها) |
| `push_notifications` | Pro | `/notifications/push-subscribe` و ارسال WebPush |
| `divar_scraper` | Pro | کلید آماده در API وضعیت (ماژول در AMLAK وجود ندارد) |
| `divar_publish` | Ent | کلید آماده در API وضعیت + گیت در فرانت‌اند (`divar-ad-dialog`) |
| `ai_chatbot` | Ent | `/assistant/*` (ایجاد ترد و ارسال پیام) |
| `sms_marketing_advanced` | Ent | `POST /marketing/campaigns/send-like-to-like` و زمان‌بندی کمپین (`SendDateTime != nil`) |
| `landing_site` | Ent | `PUT /landing`, `POST /landing/media`, `GET /landing` (در حالت بسته بودن، سایت عمومی/لندینگ غیرفعال یا به صفحه ورود/وضعیت هدایت می‌شود) |
| `tv_display` | Ent | کلید آماده در API وضعیت + گیت در صفحه `/tv` |

### ۴.۴. قوانین نوشتن (`read_only` / `suspended`) و محدودیت‌های کمی
- **حالت `read_only` یا `canceled`:** میدل‌ور `RequireWritableSubscription()` روی گروه `protected` (به‌جز `/auth/*`, `/license/*`, `/notifications/*/read*` اختیاری، و تمام متدهای `GET`/`HEAD`/`OPTIONS`) وضعیت `403` با کد `SUBSCRIPTION_READ_ONLY` برمی‌گرداند. تمام مسیرهای `GET` از جمله خروجی CSV/ZIP باز می‌مانند.
- **حالت `suspended`:** علاوه بر مسدودسازی نوشتن (`403 SUBSCRIPTION_SUSPENDED`)، دسترسی به ماژول‌های عملیاتی مسدود و بنر تعلیق نمایش داده می‌شود.
- **سقف کاربران (`maxUsers`):** در `user.Service.Create` و `user.Service.UpdateStatus(..., true)` تعداد کاربران فعال با `limits.maxUsers` (اگر `>= 0`) مقایسه و در صورت تکمیل ظرفیت خطای `403 USER_LIMIT_REACHED` برگردانده می‌شود.
- **سهمیه پیامک و چت‌بات:**
  - ظرفیت کل دوره = `limits.<metric> + creditsRemaining.<metric>` (اگر محدودیت `-1` باشد نامحدود است).
  - در عبور از **۸۰٪** ظرفیت، یک نوتیفیکیشن درون‌سیستمی برای کاربران `SUPER_ADMIN` ثبت می‌شود (یک بار در هر دوره).
  - در **۱۰۰٪** ظرفیت، ارسال پیامک یا پیام چت‌بات با خطای `403 QUOTA_EXCEEDED` متوقف و یک نوتیفیکیشن توقف برای `SUPER_ADMIN` ثبت می‌شود.

### ۴.۵. اندپوینت‌های داخلی AMLAK
- `GET /api/v1/license/status` (کاربر لاگین‌شده): برگرداندن ساختار امن بدون افشای کلیدها شامل: `configured`, `plan`, `status`, `features`, `limits`, `usage` (`activeUsers`, `smsSegmentsUsed`, `chatbotMessagesUsed`), `creditsRemaining`, `periodStart`, `periodEnd`, `graceEnd`, `lastSyncedAt`, `enterpriseCustomSmsActive`.
- `POST /api/v1/license/refresh` (`SUPER_ADMIN`): همگام‌سازی فوری توکن از KaraPardaz.

### ۴.۶. تغییرات Frontend (Next.js)
1. **سرویس و Store:** `src/services/license-service.ts` و `src/store/license-store.ts` (دریافت وضعیت در `AuthGuard`/`AppShell`).
2. **بنر وضعیت (`SubscriptionBanner`):** نمایش نوار اطلاع‌رسانی در بالای پنل برای:
   - `trialing` (تعداد روز باقی‌مانده آزمایشی)
   - `past_due` (هشدار مهلت تمدید ۷ روزه)
   - `read_only` / `suspended` (هشدار قرمز توقف عملیات نوشتن)
   - مصرف ۸۰٪ یا ۱۰۰٪ پیامک/چت‌بات (برای مدیران).
3. **سایدبار و مسیرها:** آیتم‌های منوی `NAV_ITEMS` که به فلگ نیاز دارند (`assistant`, `marketing`, `live-location`, `activity-log`, `trash` و...) در صورت نبود فلگ با نشان «ارتقای پلن» نمایش داده یا قفل می‌شوند و در صفحه مقصد پیام ارتقا نشان داده می‌شود.
4. **بخش‌های اختصاصی UI:**
   - دکمه «آگهی دیوار» در املاک (`divar_publish`)
   - بخش قرارداد در جزئیات معامله (`contracts`)
   - گزینه‌های فایل شخصی/محرمانه در فرم ملک (`vip_files`)
   - صفحه عمومی `/tv` (`tv_display`) و سایت عمومی/لندینگ (`landing_site`)
   - نمایش محدودیت ساخت کاربر جدید در `/users` هنگام پر شدن `maxUsers`.
5. **تب «اشتراک و لایسنس» در `/settings`:** قابل مشاهده برای `SUPER_ADMIN` شامل کارت پلن فعلی، تاریخ انقضا/مهلت، نوار پیشرفت مصرف کاربران، پیامک و چت‌بات، لیست امکانات فعال/غیرفعال و دکمه «بروزرسانی لایسنس».

---

## ۵. تست و راستی‌آزمایی
- **Backend Unit Tests (`go test ./...`):**
  - تست امضا و اعتبارسنجی Ed25519 JWT (معتبر، منقضی، `aud` اشتباه، `iid` اشتباه، حالت بافر آفلاین).
  - تست امضای HMAC-SHA256 Heartbeat.
  - تست محاسبه بخش پیامک فارسی (۷۰ کاراکتری / چندبخشی).
  - تست گاردهای `read_only`, `suspended`, `RequireFeature`, `maxUsers`, هشدار ۸۰٪، توقف ۱۰۰٪ و استثنای پنل اختصاصی Enterprise.
- **Frontend Tests & Build:**
  - تست‌های واحد helperهای لایسنس/فیچر، `npm run lint` و `npm run build`.
