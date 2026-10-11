فرصت‌های LLM در AMLAK CRM
بر اساس فیچرهای واقعی کد و مستندات · بدون AI فعلی در پروژه · پیشنهادهای اولویت‌بندی‌شده برای مشاور املاک ایران

۰
کد AI / LLM فعلی
۱۲
پیشنهاد اولویت‌دار
۳
فاز پیشنهادی اجرا
matchedPropertyIds
رزرو خالی برای matching
اصل طراحی
LLM را فقط جایی بیاورید که مشاور الان متن می‌نویسد، قضاوت می‌کند، یا بین فایل و تقاضا جست‌وجو می‌کند — نه برای جایگزینی RBAC، state machine معامله، یا KPIهای محاسباتی که همین الان deterministic هستند.
وضعیت محصول (خلاصه رصد)
هسته CRM
Customer چندنقش · Lead قیف · Property ویزارد کامل · Deal + مدارک · Activity/پیگیری · SMS قرار · نوتیفیکیشن inbox/push · KPI v1/v2 · نقشه · جستجوی پیشرفته فیلتری · لندینگ CMS

هنوز نیست
inbound لید از لندینگ · OCR مدارک · تیکت واقعی · SMTP · خروجی PDF/Excel گزارش

دستیار LLM (فاز ۱ خواندنی)
پیاده‌سازی: [CRM_ASSISTANT.md](./CRM_ASSISTANT.md) — داشبورد پرسنل + tool-calling روی دادهٔ scoped

Matching Lead↔Property
فازهای M0–M3 پیاده شده‌اند (قواعد، AI explain، synonym محله، embedding cosine) — جزئیات در [CRM_MATCHING.md](./CRM_MATCHING.md).

فاز ۱ — ارزش سریع، ریسک کم
تولید/بازنویسی متن با human-in-the-loop؛ بدون تغییر schema دامنه

پیشنهاد	ماژول	ورودی موجود	خروجی	چرا الان
دستیار آگهی دیوار / توضیحات فایل	Properties	فیلدهای ساخت‌یافته + publicNotes؛ الان builder قاعده‌محور دارید	عنوان/بدنه پیشنهادی قابل ویرایش	همین الان مشاور متن می‌نویسد؛ LLM کیفیت را بالا می‌برد
خلاصه‌ساز کارت مشتری / لید	Customers · Leads	notes + activities + stage + budget/areas	خلاصه ۱۰۰–۱۵۰ کلمه‌ای قبل از تماس	کاهش زمان آماده‌سازی تماس روزمره
پیش‌نویس یادداشت فعالیت از outcome	Follow-ups	type + outcome + outcomeNote	متن استاندارد برای description / next step	داده ساختاریافته از قبل هست؛ فقط نوشتن آزاد سخت است
بریف مدیر از KPI JSON	Reports · Dashboard	GET /reports/kpi	متن فارسی مدیریتی برای جلسه صبح	اعداد از قبل درست‌اند؛ تفسیر دستی وقت‌گیر است
دستیار کپی لندینگ / FAQ	Landing CMS	بخش‌های SEO/hero/FAQ/testimonials	پیش‌نویس فارسی برند آژانس	متن زیاد، مهارت کپی‌رایتینگ کم
فاز ۲ — هسته رقابتی املاک
نیاز به ابزار (tools) روی داده CRM + احتمالاً embedding روی Property/Lead

پیشنهاد	ماژول	نکته فنی	تأثیر کسب‌وکار
Matching هوشمند Lead ↔ Property	Leads · Search	ابتدا فیلتر deterministic روی بودجه/محله/نوع؛ LLM برای رتبه‌بندی توضیح‌دار؛ پر کردن matchedPropertyIds	شکاف اصلی محصول که در دامنه رزرو شده
جستجوی معنایی / دستیار «فایل شبیه این»	Search · Map	embedding روی title+publicNotes+specs؛ cmdk فعلی فقط keyword است	یافتن فایل وقتی مشاور محله را غلط می‌نویسد
استخراج ساخت‌یافته از متن آزاد	Leads · Customers	پیام واتساپ/یادداشت → budget/areas/rooms با تأیید مشاور	ثبت لید سریع‌تر، خطای کمتر
پیشنهاد مرحله قیف + دلیل	Leads · Activities	الان lead-link-utils قاعده‌محور است؛ LLM فقط پیشنهاد + توضیح	مشاور تازه‌کار را هدایت می‌کند بدون override اجباری
پیش‌نویس شرایط پرداخت / دلیل لغو Deal	Deals	paymentTerms · cancelReason · notes	یکدست‌سازی پرونده قبل از بستن
فاز ۳ — اسناد و کانال‌ها
OCR + استخراج مدارک Deal
CONTRACT / ID_CARD / DEED_COPY روی MinIO آپلود می‌شوند ولی پردازش نمی‌شوند.

LLM+OCR برای پرکردن شماره قرارداد، طرفین، مبلغ — با تأیید انسانی قبل از نوشتن در Deal.

ورود لید از چت / لندینگ
inbound landing leads در scope نوتیفیکیشن خارج است؛ EMAIL/WHATSAPP فقط enum فعالیت‌اند.

وقتی کانال واقعی وصل شد: LLM برای نرمال‌سازی پیام به Lead؛ نه قبل از داشتن کانال.

نقشه اتصال به ماژول‌های موجود
سطح تعامل	مثال در AMLAK	الگوی LLM
کنار فیلد متن	publicNotes · Divar · paymentTerms · Landing	generate / rewrite / tone
کنار رکورد	کارت مشتری، لید، معامله	summarize + suggest next action
ابزار روی داده	matching، جستجو، استخراج	tool-calling: query properties/leads با RBAC کاربر
پس‌زمینه	بریف صبح مدیر (مثل morning digest)	job دوره‌ای؛ خروجی به notification inbox
چه چیزهایی را با LLM نکنید
محاسبات KPI
median response time، on-time rate، funnel drop-off باید deterministic بمانند. LLM فقط روایت روی عددهاست.

State machine Deal
OPEN→CLOSED/CANCELLED و side-effect روی Property/Lead قانون کسب‌وکار است؛ LLM پیشنهاد می‌دهد، نه transition خودکار.

SMS قالب sms.ir
پارامترهای NAME/DATE/TIME ثابت‌اند. تولید متن آزاد برای SMS معمولاً با سیاست اپراتور و هزینه ناسازگار است.

اولویت پیشنهادی شروع
ترتیب اجرا
۱) دستیار متن فایل + دیوار (روی Divar builder فعلی)

۲) خلاصه کارت مشتری/لید قبل از تماس

۳) Matching توضیح‌دار که matchedPropertyIds را پر کند

۴) بریف صبح مدیر از /reports/kpi به inbox — پیاده‌سازی: [CRM_AI_KPI_BRIEF.md](./CRM_AI_KPI_BRIEF.md) (`manager.kpi_brief` + `AI/` `POST /v1/kpi/brief`).

زیرساخت مشترک: سایدکار `AI/` (OpenRouter؛ همان مسیر matching). بریف صبح مستقیم به inbox می‌رود؛ سایر پیشنهادهای متنی همچنان human-in-the-loop.

منبع رصد
docs/CRM_DOMAIN_MODEL · CRM_DEALS · NOTIFICATIONS · KPI · CRM_MATCHING · CRM_AI_KPI_BRIEF · کد property/lead/deal/activity/sms/landing/kpi/match/notification · frontend Divar builder و global-search.