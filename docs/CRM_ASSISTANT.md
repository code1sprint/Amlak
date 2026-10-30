# دستیار CRM (Staff Assistant)

دستیار فارسی داخل داشبورد برای پرسنل؛ پرسش روی دادهٔ قابل‌مشاهدهٔ همان کاربر با tool-calling.

## فازها

| فاز | محتوا | تست |
|-----|--------|-----|
| A | `AI/` — `POST /v1/assistant/turn` + زنجیره مدل چت رایگان | `AI/tests/test_assistant.py` |
| B | `Backend/internal/assistant` — threads/messages، loop ابزار، RBAC | `go test ./internal/assistant/` |
| C | Frontend `/assistant` + آیکون top-nav | دستی در داشبورد |
| D | قابلیت STT (تبدیل گفتار به متن) و TTS (تبدیل متن به گفتار) با AvalAI | `AI/tests/test_audio.py` + Go tests |
| E | env + این سند + لینک از `CRM_LLM_AI.md` | — |

## معماری

- Frontend → `POST /api/v1/assistant/threads/:id/messages` (JWT)
- Go اجراکنندهٔ tools با سرویس‌های lead/property/deal/activity/customer (ownership همان LIST/GET)
- AI sidecar فقط یک نوبت LLM با `tools`؛ بدون state و بدون Mongo
- کلید OpenRouter فقط در AI؛ Vector DB لازم نیست

## فعال‌سازی

**AI `.env`:**
```env
OPENROUTER_API_KEY=...
OPENROUTER_CHAT_MODEL=google/gemma-4-31b-it:free
OPENROUTER_CHAT_FALLBACK_MODELS=nvidia/nemotron-3-super-120b-a12b:free,google/gemma-4-26b-a4b-it:free
```

**Backend `.env`:**
```env
AI_SERVICE_URL=http://127.0.0.1:8090
ASSISTANT_ENABLED=true
ASSISTANT_TIMEOUT=30s
```

سپس سایدکار AI روی `:8090` و API Go را اجرا کنید.

## ابزارهای خواندنی (فاز ۱)

`search_leads`, `get_lead`, `search_properties`, `get_property`, `search_deals`, `get_deal`, `search_activities`, `search_customers`, `get_customer`, `get_staff_performance`, `search_staff`

`get_staff_performance` همان `GET /reports/kpi` است (با RBAC نقش): مدیر org یا یک نفر با `consultantId` / `consultantName`؛ مشاور فقط خودش. preset: `current_month` / `last_7_days` / `last_30_days` / `last_90_days`. نام فارسی با `search_staff` یا resolve داخل همان ابزار پیدا می‌شود.

سقف ۴ دور tool؛ حداکثر ۱۰ ردیف در هر جستجو. بدون mutate / SMS / transition Deal.

## قابلیت‌های صوتی دستیار (STT & TTS)

دستیار دارای قابلیت ضبط صدا (ویس به متن) و خواندن پاسخ‌ها (متن به صوت) از طریق پلتفرم **AvalAI** با زنجیره مدل اقتصادی و فال‌بک است:

### ۱. تبدیل گفتار به متن (STT)
- **اندپوینت‌ها:**
  - AI Sidecar: `POST /v1/audio/transcribe` (پشتیبانی از فرمت خام بایت یا JSON base64)
  - Backend API: `POST /api/v1/assistant/transcribe`
- **مدل‌های پیش‌فرض:**
  - مدل اصلی: `groq.whisper-large-v3-turbo` (فوق‌العاده سریع و اقتصادی)
  - مدل فال‌بک: `whisper-1` (پایداری و دقت بالا)
- **پرامپت دامنه ملکی:** دارای vocabulary guide تخصصی فارسی (شامل کلمات کلیدی، اصطلاحات املاک و محله‌های تهران) جهت حذف خطای تشخیص اصطلاحات ملکی.

### ۲. تبدیل متن به گفتار (TTS)
- **اندپوینت‌ها:**
  - AI Sidecar: `POST /v1/audio/speech` (پشتیبانی از استریمینگ مستقیم یا JSON base64)
  - Backend API: `POST /api/v1/assistant/speech`
- **مدل‌های پیش‌فرض:**
  - مدل اصلی: `eleven_flash_v2_5` (موتور فوق‌العاده باکیفیت و سریع ElevenLabs با لحن طبیعی فارسی)
  - مدل‌های فال‌بک: `eleven_multilingual_v2` و `tts-1`
- **موتور اعراب‌گذاری و تصحیح هوشمند اصطلاحات ملکی:** پیش‌پردازشگر خودکار واژگان (مانند مِلک، رَهْن، اِجاره، وَدیعه، مِتراژ، مُشاوِر و...) جهت تضمین تلفظ دقیق فارسی بدون سوگیری عربی.
- **فرانت‌اند:** دارای دکمه بلندگو کنار هر پاسخ با کش کلاینت برای جلوگیری از درخواست‌های مکرر.

### پیکربندی صوتی در `AI/.env`
```env
AVALAI_STT_MODEL=groq.whisper-large-v3-turbo
AVALAI_STT_FALLBACK_MODELS=whisper-1
AVALAI_TTS_MODEL=eleven_flash_v2_5
AVALAI_TTS_FALLBACK_MODELS=eleven_multilingual_v2,tts-1
AVALAI_TTS_VOICE=alloy
AI_AUDIO_TIMEOUT_SEC=15
```

## سناریوهای تست خودکار (Go)

- لیدهای مذاکره + citation
- فایل بر اساس محله
- دسترسی ردشده به لید
- سلام بدون tool
- سقف tool rounds
- ایزوله بودن thread بین کاربران
- تاریخچه چندنوبته
- گزارش عملکرد مشاوران (KPI)
