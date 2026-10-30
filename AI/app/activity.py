"""Intelligent follow-up & activity outcome analyzer (Phase 1).

Analyzes raw text / voice notes from real-estate consultants, extracting:
1. Standard system outcome (CONNECTED, NO_ANSWER, INTERESTED, NOT_INTERESTED, RESCHEDULED, VISIT_DONE, CALLBACK_REQUESTED)
2. Clean professional outcomeNote (CRM-ready summary)
3. Optional lead stage suggestion (advance or lost)
4. Recommended next activity (type, title, suggested timing)
"""

from __future__ import annotations

import logging
from typing import Any

from datetime import datetime, timedelta, timezone

from app.llm import chat_json
from app.schemas import (
    ActivityAnalyzeRequest,
    ActivityAnalyzeResponse,
    BriefingCustomerInfo,
    BriefingHistoryItem,
    BriefingLeadInfo,
    BriefingPropertyItem,
    CommunicationDrafts,
    DailyTimelineBlock,
    NextActivitySuggestion,
    PreCallBriefingRequest,
    PreCallBriefingResponse,
    PrioritizedActivityItem,
    WorkbenchPrioritizeRequest,
    WorkbenchPrioritizeResponse,
)
from app.settings import Settings

TEHRAN_TZ = timezone(timedelta(hours=3, minutes=30))

log = logging.getLogger("amlak.ai.activity")

VALID_OUTCOMES = {
    "CONNECTED",
    "NO_ANSWER",
    "INTERESTED",
    "NOT_INTERESTED",
    "RESCHEDULED",
    "VISIT_DONE",
    "CALLBACK_REQUESTED",
}

VALID_LEAD_STAGES = {
    "NEW",
    "CONTACTED",
    "INTERESTED",
    "NEGOTIATION",
    "CLOSED",
    "LOST",
}

VALID_NEXT_TYPES = {"CALL", "MEETING", "VISIT", "REMINDER", "NOTE"}

SYSTEM_PROMPT = """تو تحلیل‌گر هوشمند CRM آژانس املاک هستی. وظیفه تو تبدیل گزارش‌ها، پیام‌های صوتی پیاده‌شده یا یادداشت‌های آزاد مشاور املاک بعد از یک پیگیری (تماس، جلسه، بازدید) به داده‌های ساخت‌یافته استاندارد است.

خروجی تو باید الزاماً یک JSON Object با ساختار دقیق زیر باشد:
{
  "outcome": "کد انگلیسی نتیجه",
  "outcomeNote": "متن رسمی، خلاصه، محترمانه و دقیق به فارسی برای ثبت در سابقه مشتری (بدون حشو و محاوره)",
  "suggestedLeadStage": "مرحله پیشنهادی قیف لید یا null",
  "stageReason": "علت تغییر مرحله لید به فارسی در یک جمله کوتاه",
  "nextActivity": {
    "shouldSchedule": true یا false,
    "type": "CALL" یا "MEETING" یا "VISIT" یا "REMINDER",
    "title": "عنوان کوتاه و صریح پیگیری بعدی",
    "suggestedDays": 1 یا 2 یا 3 یا 7 (فاصله روز از امروز),
    "suggestedHour": عدد ساعت مثلاً 11 یا 17 (در ساعات کاری 9 تا 18),
    "reason": "دلیل پیگیری بعدی"
  }
}

قوانین استخراج outcome (دقیقاً یکی از این مقادیر انگلیسی):
- "NO_ANSWER": مشتری جواب نداد، در دسترس نبود، اشغال بود، گوشی خاموش بود یا پاسخ نداد.
- "CONNECTED": صحبت شد اما هنوز ابراز علاقه صریح یا انصرافی رخ نداده است.
- "INTERESTED": مشتری ابراز تمایل کرد، فایل‌ها را پسندید، بودجه یا جزئیات خواست، یا مایل به بازدید/جلسه شد.
- "NOT_INTERESTED": مشتری به صراحت گفت منصرف شده، ملک دیگری خریده/اجاره کرده، یا تمایلی به ادامه ندارد.
- "RESCHEDULED": مشتری گفت الان وقت ندارم، جلسه دارد، یا قرار شد در روز دیگری صحبت/جلسه انجام شود.
- "VISIT_DONE": بازدید فیزیکی از ملک با موفقیت انجام شد.
- "CALLBACK_REQUESTED": مشتری صریحاً خواست در زمان مشخصی مجدداً تماس گرفته شود (مثلاً «بعدازظهر زنگ بزن»).

قوانین تغییر مرحله لید (suggestedLeadStage):
- اگر مشتری منصرف شد یا جای دیگر معامله کرد -> "LOST"
- اگر بازدید انجام شد یا وارد چانه‌زنی و مذاکره قیمت/تخفیف شد -> "NEGOTIATION"
- اگر علاقه‌مند به فایل‌ها شد و تمایل به بازدید/ادامه نشان داد -> "INTERESTED"
- اگر تماس اولیه موفق بود و نیازها مشخص شد -> "CONTACTED"
- در صورتی که عدم پاسخگویی بود یا تغییری لازم نیست -> null

قوانین پیگیری بعدی (nextActivity):
- اگر outcome برابر "NOT_INTERESTED" بود، shouldSchedule معمولاً false است مگر مشتری برای مورد دیگری راهنمایی خواسته باشد.
- اگر "NO_ANSWER" بود، shouldSchedule برابر true، type برابر "CALL"، فاصله ۱ تا ۲ روز کاری.
- اگر "VISIT_DONE" بود، ریتم استاندارد تماس پیگیری بعد از بازدید (۴۸ ساعت بعد / ۲ روز بعد) با type="CALL".
- اگر مشتری تاریخ مشخصی گفت (مثلاً فردا، سه‌شنبه، هفته بعد)، suggestedDays را متناسب با آن بگذار.
"""


def sanitize_outcome(raw_outcome: str | None, activity_type: str) -> str:
    cleaned = (raw_outcome or "").strip().upper()
    if cleaned in VALID_OUTCOMES:
        return cleaned
    if activity_type == "VISIT":
        return "VISIT_DONE"
    return "CONNECTED"


def sanitize_stage(raw_stage: str | None) -> str | None:
    if not raw_stage:
        return None
    cleaned = raw_stage.strip().upper()
    return cleaned if cleaned in VALID_LEAD_STAGES else None


def sanitize_next_type(raw_type: str | None) -> str:
    cleaned = (raw_type or "").strip().upper()
    return cleaned if cleaned in VALID_NEXT_TYPES else "CALL"


def normalize_analyzed_response(
    data: dict[str, Any],
    req: ActivityAnalyzeRequest,
    model: str,
) -> ActivityAnalyzeResponse:
    raw_outcome = data.get("outcome")
    outcome = sanitize_outcome(raw_outcome, req.activityType)

    outcome_note = str(data.get("outcomeNote") or "").strip()
    if not outcome_note:
        outcome_note = req.rawNote.strip()
    if len(outcome_note) > 2000:
        outcome_note = outcome_note[:1999] + "…"

    stage = sanitize_stage(data.get("suggestedLeadStage"))
    stage_reason = str(data.get("stageReason") or "").strip() or None

    next_act_data = data.get("nextActivity")
    next_suggestion: NextActivitySuggestion | None = None
    if isinstance(next_act_data, dict) and next_act_data.get("shouldSchedule"):
        suggested_days = next_act_data.get("suggestedDays")
        if not isinstance(suggested_days, int) or suggested_days < 1:
            suggested_days = 1
        elif suggested_days > 30:
            suggested_days = 30

        hour = next_act_data.get("suggestedHour")
        if isinstance(hour, int) and (hour < 8 or hour > 21):
            hour = 11

        title = str(next_act_data.get("title") or "").strip()
        if not title:
            title = "پیگیری بعدی تماس"
        if len(title) > 200:
            title = title[:199]

        next_suggestion = NextActivitySuggestion(
            shouldSchedule=True,
            type=sanitize_next_type(next_act_data.get("type")),
            title=title,
            suggestedDays=suggested_days,
            suggestedHour=hour,
            reason=str(next_act_data.get("reason") or "").strip(),
        )

    return ActivityAnalyzeResponse(
        outcome=outcome,
        outcomeNote=outcome_note,
        suggestedLeadStage=stage,
        stageReason=stage_reason,
        nextActivity=next_suggestion,
        model=model,
        engine="activity_outcome_v1",
    )


async def analyze_activity_outcome(
    settings: Settings,
    req: ActivityAnalyzeRequest,
) -> ActivityAnalyzeResponse:
    user_prompt = f"""اطلاعات پیگیری انجام‌شده:
نوع فعالیت: {req.activityType}
نام مشتری/مخاطب: {req.customerName or "ثبت‌نشده"}
مرحله فعلی لید: {req.currentLeadStage or "ندارد / نامشخص"}

یادداشت / گزارش مشاور:
\"\"\"{req.rawNote}\"\"\"

لطفاً خروجی JSON را مطابق دستورالعمل استخراج کن."""

    parsed_json, model_used = await chat_json(
        settings,
        system=SYSTEM_PROMPT,
        user=user_prompt,
    )

    return normalize_analyzed_response(parsed_json, req, model_used)


VALID_PRIORITIES = {"CRITICAL", "HIGH", "MEDIUM", "LOW"}

PRIORITIZE_SYSTEM_PROMPT = """تو دستیار ارشد هوش مصنوعی برای مدیریت و اولویت‌بندی کارتابل روزانه مشاوران املاک در ایران هستی.
وظیفه تو این است که لیستی از فعالیت‌ها و پیگیری‌های در انتظار (PENDING یا OVERDUE) یک مشاور را تحلیل کنی و یک برنامه کاری بهینه، هدفمند و اولویت‌بندی‌شده برای او ایجاد کنی.

اصول اولویت‌بندی کارشناسی املاک در ایران:
1. سطح فوریت و حساسیت معامله:
   - لیدهایی که در مرحله مذاکره قیمت یا تنظیم قرارداد (NEGOTIATION) هستند، بالاترین اولویت (CRITICAL) را دارند چون خطر از دست رفتن معامله بالاست.
   - پیگیری‌های معوق (isOverdue=true) روی لیدهای علاقه‌مند (INTERESTED) باید فوراً در اولویت بالا (HIGH یا CRITICAL) قرار گیرند.
   - جلسات حضوری (MEETING) و بازدیدها (VISIT) به دلیل نیاز به هماهنگی دوطرفه (مالک و خریدار)، اولویت بالاتری نسبت به تماس‌های معمولی دارند.
   - لیدهای جدید (NEW) نیاز به تماس اولیه سریع دارند، اما اولویت پایین‌تری نسبت به معاملات در حال قطعی‌شدن دارند.

2. ریتم زمانی روز کاری املاک در ایران:
   - صبح (۱۰:۰۰ تا ۱۳:۰۰): بهترین زمان برای تماس‌های تلفنی، پیگیری‌های معوق، هماهنگی کلید با مالک و استعلام‌ها.
   - میانه روز (۱۳:۳۰ تا ۱۵:۳۰): زمان خلوت/استراحت بازار (بدون تماس مگر قرار فوری).
   - عصر (۱۶:۰۰ تا ۱۹:۳۰): زمان طلایی بازدیدهای حضوری (VISIT) و جلسات نشست در دفتر (MEETING).

ساختار خروجی JSON الزامی:
{
  "summary": "خلاصه کوتاه و انگیزه‌بخش ۲-۳ جمله‌ای از مهم‌ترین اولویت‌ها و وضعیت کارتابل امروز مشاور به زبان فارسی",
  "prioritizedActivities": [
    {
      "activityId": "شناسه دقیق فعالیت",
      "priority": "CRITICAL" یا "HIGH" یا "MEDIUM" یا "LOW",
      "score": عدد بین 1 تا 100,
      "reason": "دلیل صریح و کوتاه اولویت (مثلاً: لید در مرحله مذاکره نهایی است و ۲۴ ساعت معوق شده)",
      "suggestedAction": "اقدام عملی فوری پیشنهادی (مثلاً: تماس تلفنی تا قبل از ظهر برای هماهنگی نهایی بازدید)",
      "suggestedTimeSlot": "بازه ساعتی پیشنهادی مثلاً ۱۰:۰۰ - ۱۱:۳۰ یا ۱۷:۰۰ - ۱۸:۰۰",
      "suggestedScheduledAt": "تاریخ و زمان دقیق معتبر RFC3339 در منطقه زمانی تهران (مثلاً 2026-10-31T10:30:00+03:30) به ویژه برای فعالیت‌های معوق (isOverdue=true) در ساعات کاری ۹ تا ۱۸ و غیر از روز جمعه"
    }
  ],
  "dailyTimeline": [
    {
      "timeSlot": "عنوان بازه مثل: ۱۰:۰۰ - ۱۲:۳۰ (صبح: تماس‌ها و پیگیری‌های فوری)",
      "title": "عنوان کوتاه فوکوس این بازه",
      "activityIds": ["شناسه فعالیت‌های این بازه"],
      "focusDescription": "توضیح هدف این بازه کاری"
    }
  ]
}
"""


def parse_base_dt(raw_time: str | None) -> datetime:
    if raw_time and raw_time.strip():
        try:
            cleaned = raw_time.strip().replace("Z", "+00:00")
            dt = datetime.fromisoformat(cleaned)
            if dt.tzinfo is None:
                return dt.replace(tzinfo=TEHRAN_TZ)
            return dt.astimezone(TEHRAN_TZ)
        except Exception:
            pass
    return datetime.now(TEHRAN_TZ)


def compute_suggested_scheduled_at(
    raw_val: Any,
    base_dt: datetime,
    is_overdue: bool,
    act_type: str,
) -> str | None:
    target_dt: datetime | None = None

    if isinstance(raw_val, str) and raw_val.strip():
        try:
            cleaned = raw_val.strip().replace("Z", "+00:00")
            parsed = datetime.fromisoformat(cleaned)
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=TEHRAN_TZ)
            else:
                parsed = parsed.astimezone(TEHRAN_TZ)
            if parsed > base_dt:
                target_dt = parsed
        except Exception:
            target_dt = None

    if target_dt is None and is_overdue:
        current_hour = base_dt.hour
        act_upper = (act_type or "").upper()

        if current_hour < 12 and base_dt.weekday() != 4:
            target_day = base_dt
        else:
            target_day = base_dt + timedelta(days=1)

        # Skip Friday (weekday == 4)
        if target_day.weekday() == 4:
            target_day = target_day + timedelta(days=1)

        hour = 16 if act_upper in ("VISIT", "MEETING") else 10
        minute = 30
        target_dt = datetime(
            target_day.year,
            target_day.month,
            target_day.day,
            hour,
            minute,
            0,
            tzinfo=TEHRAN_TZ,
        )

    if target_dt is not None:
        if target_dt <= base_dt:
            target_dt = base_dt + timedelta(days=1)
        if target_dt.weekday() == 4:
            target_dt = target_dt + timedelta(days=1)
        if target_dt.hour < 9:
            target_dt = target_dt.replace(hour=10, minute=30)
        elif target_dt.hour >= 18:
            target_dt = target_dt.replace(hour=17, minute=0)
        return target_dt.isoformat()

    return None


def default_rule_prioritize(item: Any, base_dt: datetime | None = None) -> PrioritizedActivityItem:
    score = 50
    priority = "MEDIUM"
    reason = "پیگیری روتین کارتابل"
    action = "تماس و پیگیری وضعیت"
    slot = "۱۱:۰۰ - ۱۲:۳۰"

    if base_dt is None:
        base_dt = datetime.now(TEHRAN_TZ)

    is_overdue = getattr(item, "isOverdue", False)
    stage = (getattr(item, "leadStage", "") or "").upper()
    act_type = (getattr(item, "type", "") or "").upper()

    if stage == "NEGOTIATION":
        score = 95 if is_overdue else 90
        priority = "CRITICAL"
        reason = "پرونده در مرحله حساس مذاکره/قرارداد"
        action = "پیگیری فوری و قطعی کردن توافق طرفین"
        slot = "۱۰:۰۰ - ۱۱:۳۰"
    elif is_overdue:
        score = 80
        priority = "HIGH"
        reason = "پیگیری معوق شده و نیازمند تعیین تکلیف سریع"
        action = "تماس با مشتری جهت یادآوری و تجدید قرار"
        slot = "۱۰:۳۰ - ۱۲:۰۰"
    elif act_type in ("VISIT", "MEETING"):
        score = 75
        priority = "HIGH"
        reason = "قرار حضوری نیازمند هماهنگی طرفین"
        action = "هماهنگی قبلی تلفنی قبل از ساعت قرار"
        slot = "۱۶:۳۰ - ۱۸:۳۰"
    elif stage == "INTERESTED":
        score = 70
        priority = "HIGH"
        reason = "مشتری راغب به دریافت فایل‌های متناسب"
        action = "معرفی فایل‌های جدید و پاسخ به سوالات"
        slot = "۱۱:۰۰ - ۱۲:۳۰"

    sched_at = compute_suggested_scheduled_at(None, base_dt, is_overdue, act_type)

    return PrioritizedActivityItem(
        activityId=getattr(item, "id", ""),
        priority=priority,
        score=score,
        reason=reason,
        suggestedAction=action,
        suggestedTimeSlot=slot,
        suggestedScheduledAt=sched_at,
    )



def normalize_prioritized_response(
    data: dict[str, Any],
    req: WorkbenchPrioritizeRequest,
    model: str,
) -> WorkbenchPrioritizeResponse:
    summary = str(data.get("summary") or "").strip()
    if not summary:
        summary = f"برنامه کاری هوشمند کارتابل برای {len(req.activities)} فعالیت در انتظار تنظیم شد."

    base_dt = parse_base_dt(req.currentTime)
    raw_items = data.get("prioritizedActivities")
    item_map: dict[str, PrioritizedActivityItem] = {}

    act_lookup = {a.id: a for a in req.activities}

    if isinstance(raw_items, list):
        for raw in raw_items:
            if not isinstance(raw, dict):
                continue
            act_id = str(raw.get("activityId") or "").strip()
            if not act_id:
                continue
            priority = str(raw.get("priority") or "MEDIUM").strip().upper()
            if priority not in VALID_PRIORITIES:
                priority = "MEDIUM"
            try:
                score = int(raw.get("score") or 50)
            except (ValueError, TypeError):
                score = 50
            score = max(1, min(100, score))

            act_obj = act_lookup.get(act_id)
            is_od = act_obj.isOverdue if act_obj else False
            act_t = act_obj.type if act_obj else "CALL"
            sched_at = compute_suggested_scheduled_at(
                raw.get("suggestedScheduledAt"),
                base_dt,
                is_od,
                act_t,
            )

            item_map[act_id] = PrioritizedActivityItem(
                activityId=act_id,
                priority=priority,
                score=score,
                reason=str(raw.get("reason") or "").strip(),
                suggestedAction=str(raw.get("suggestedAction") or "").strip(),
                suggestedTimeSlot=str(raw.get("suggestedTimeSlot") or "").strip(),
                suggestedScheduledAt=sched_at,
            )

    # Ensure every requested activity is represented
    final_items: list[PrioritizedActivityItem] = []
    for act in req.activities:
        if act.id in item_map:
            final_items.append(item_map[act.id])
        else:
            final_items.append(default_rule_prioritize(act, base_dt))

    # Sort by score descending (most critical first)
    final_items.sort(key=lambda x: x.score, reverse=True)

    # Normalize timeline
    timeline_blocks: list[DailyTimelineBlock] = []
    raw_timeline = data.get("dailyTimeline")
    if isinstance(raw_timeline, list):
        for blk in raw_timeline:
            if not isinstance(blk, dict):
                continue
            slot = str(blk.get("timeSlot") or "").strip()
            title = str(blk.get("title") or "").strip()
            act_ids = [str(x).strip() for x in blk.get("activityIds") or [] if str(x).strip()]
            focus = str(blk.get("focusDescription") or "").strip()
            if slot or title:
                timeline_blocks.append(
                    DailyTimelineBlock(
                        timeSlot=slot,
                        title=title,
                        activityIds=act_ids,
                        focusDescription=focus,
                    )
                )

    # Default timeline if empty
    if not timeline_blocks and final_items:
        morning_ids = [it.activityId for it in final_items if it.priority in ("CRITICAL", "HIGH")][:4]
        afternoon_ids = [it.activityId for it in final_items if it.activityId not in morning_ids]
        timeline_blocks = [
            DailyTimelineBlock(
                timeSlot="۱۰:۰۰ - ۱۳:۰۰ (صبح)",
                title="تماس‌های فوری و لیدهای با اولویت بالا",
                activityIds=morning_ids,
                focusDescription="تمرکز بر تعیین تکلیف پیگیری‌های معوق و لیدهای در حال مذاکره",
            ),
            DailyTimelineBlock(
                timeSlot="۱۶:۰۰ - ۱۹:۰۰ (عصر)",
                title="بازدیدهای حضوری و پیگیری‌های روتین",
                activityIds=afternoon_ids,
                focusDescription="انجام بازدیدهای ملکی و تماس‌های دوم با متقاضیان",
            ),
        ]

    return WorkbenchPrioritizeResponse(
        summary=summary,
        prioritizedActivities=final_items,
        dailyTimeline=timeline_blocks,
        model=model,
        engine="workbench_prioritize_v1",
    )


async def prioritize_workbench(
    settings: Settings,
    req: WorkbenchPrioritizeRequest,
) -> WorkbenchPrioritizeResponse:
    if not req.activities:
        return WorkbenchPrioritizeResponse(
            summary="هیچ فعالیت در انتظاری در کارتابل شما وجود ندارد.",
            prioritizedActivities=[],
            dailyTimeline=[],
            model="none",
            engine="workbench_prioritize_v1",
        )

    activities_context = []
    for a in req.activities:
        activities_context.append(
            {
                "id": a.id,
                "type": a.type,
                "title": a.title,
                "scheduledAt": a.scheduledAt,
                "isOverdue": a.isOverdue,
                "leadStage": a.leadStage or "ندارد",
                "customerName": a.customerName or "نامشخص",
                "propertyTitle": a.propertyTitle or "ندارد",
            }
        )

    user_prompt = f"""مشاور: {req.consultantName or "مشاور جاری"}
تاریخ و زمان جاری: {req.currentTime or "امروز"}
تعداد کل فعالیت‌های در انتظار: {len(req.activities)}

لیست فعالیت‌های کارتابل:
{activities_context}

لطفاً خروجی JSON اولویت‌بندی و برنامه روزانه را استخراج کن."""

    parsed_json, model_used = await chat_json(
        settings,
        system=PRIORITIZE_SYSTEM_PROMPT,
        user=user_prompt,
    )

    return normalize_prioritized_response(parsed_json, req, model_used)


PRE_CALL_SYSTEM_PROMPT = """تو دستیار هوشمند کارشناسی املاک برای آماده‌سازی مشاور قبل از پیگیری و تماس (Pre-Call Briefing) هستی.
وظیفه تو تولید یک خلاصه استراتژیک، نکات طلایی مکالمه و پیش‌نویس پیام‌های ارتباطی است تا مشاور با تسلط کامل، دست پر و اطلاعات به‌روز با مشتری تماس بگیرد.

قوانین تولید محتوا:
۱. خلاصه ۳ خطی کارت مشتری/لید (threeLineSummary):
   دقیقاً ۳ رشته مجزا (نه بیشتر، نه کمتر):
   - خط ۱ (مشخصات و تقاضای مشتری): وضعیت تقاضا، نوع معامله (خرید/اجاره)، نوع ملک، تعداد خواب، محله‌های مدنظر و سقف بودجه (به تومان یا میلیارد/میلیون).
     مثال: «مشتری خریدار ۳ خوابه در محدوده حافظ، بودجه ۴ میلیارد تومان»
   - خط ۲ (دغدغه و نکات تعاملات قبلی): مهم‌ترین دغدغه، دغدغه پارکینگ، قیمت، نور، یا نکته کلیدی ثبت‌شده در یادداشت‌ها یا تماس‌های قبلی.
     مثال: «در تماس قبلی نگران پارکینگ و شرایط اختصاصی بود»
   - خط ۳ (آخرین اقدام و هدف این پیگیری): آخرین اقدام (مثلاً بازدید فایل P-014 در ۲ روز پیش) و وضعیت فایل‌های پیشنهادی جدید تطبیق داده‌شده و هدف تماس جاری.
     مثال: «۲ روز پیش از فایل P-014 بازدید کرد؛ تماس جهت پیگیری نظر نهایی و معرفی فایل‌های جدید منطبق»

۲. نکات کلیدی مکالمه (keyTalkingPoints):
   ۲ تا ۳ نکته استراتژیک و کاربردی برای راهنمایی مشاور در طول تماس (مانند سؤال درباره علت تردید در فایل قبلی، پیشنهاد فایل جدید، دعوت به بازدید عصر).

۳. پیش‌نویس پیام‌های ارتباطی (communicationDrafts):
   تولید پیام‌های رسمی و صمیمی با لحن برند آژانس:
   - visitReminder: متن پیامک کوتاه و رسمی برای یادآوری قرار بازدید یا جلسه حضوری.
   - postMeetingFollowup: متن پیام تشکر و پیگیری پس از جلسه/بازدید حضوری برای دریافت بازخورد.
   - newOptionsPitch: متن کوتاه و جذاب (برای SMS یا پیام‌رسان) جهت معرفی فایل‌های جدید تطبیق‌یافته و پیشنهاد ارسال جزئیات/تصاویر.
   نکته: در تمام پیام‌ها نام مشتری، نام مشاور و نام آژانس املاک با لحن محترمانه قرار گیرد.

ساختار پاسخ الزامی فقط JSON با فیلدهای زیر:
{
  "threeLineSummary": [
    "خط اول...",
    "خط دوم...",
    "خط سوم..."
  ],
  "keyTalkingPoints": [
    "نکته اول...",
    "نکته دوم..."
  ],
  "communicationDrafts": {
    "visitReminder": "متن یادآوری...",
    "postMeetingFollowup": "متن تشکر پس از جلسه...",
    "newOptionsPitch": "متن معرفی فایل‌های جدید..."
  }
}
"""


def to_persian_digits(val: Any) -> str:
    trans = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
    return str(val).translate(trans)


def format_toman(amount: float | None) -> str:
    if amount is None or amount <= 0:
        return "توافقی"
    if amount >= 1_000_000_000:
        val = amount / 1_000_000_000
        val_str = to_persian_digits(int(val)) if val.is_integer() else to_persian_digits(f"{val:.1f}")
        return f"{val_str} میلیارد تومان"
    if amount >= 1_000_000:
        val = amount / 1_000_000
        val_str = to_persian_digits(int(val)) if val.is_integer() else to_persian_digits(f"{val:.1f}")
        return f"{val_str} میلیون تومان"
    return f"{to_persian_digits(f'{int(amount):,}')} تومان"


def default_pre_call_briefing(req: PreCallBriefingRequest) -> PreCallBriefingResponse:
    # 1. Line 1: Demand & Budget
    line1_parts = []
    cust_name = req.customer.name if req.customer and req.customer.name else "مشتری"
    if req.lead:
        intent_fa = "خریدار" if req.lead.intent == "BUY" else "متقاضی رهن و اجاره" if req.lead.intent == "RENT" else "متقاضی ملک"
        line1_parts.append(f"{cust_name} {intent_fa}")
        if req.lead.roomsMin:
            line1_parts.append(f"{to_persian_digits(req.lead.roomsMin)} خوابه")
        if req.lead.propertyTypes:
            pt = req.lead.propertyTypes[0]
            pt_fa = "آپارتمان" if pt == "APARTMENT" else "ویلایی" if pt == "VILLA" else "تجاری" if pt == "COMMERCIAL" else pt
            line1_parts.append(pt_fa)
        if req.lead.preferredAreas:
            line1_parts.append(f"در محدوده {' و '.join(req.lead.preferredAreas)}")
        if req.lead.intent == "BUY" and req.lead.budgetMax:
            line1_parts.append(f"بودجه {format_toman(req.lead.budgetMax)}")
        elif req.lead.intent == "RENT":
            r_parts = []
            if req.lead.mortgageMax:
                r_parts.append(f"رهن تا {format_toman(req.lead.mortgageMax)}")
            if req.lead.rentMax:
                r_parts.append(f"اجاره تا {format_toman(req.lead.rentMax)}")
            if r_parts:
                line1_parts.append("، ".join(r_parts))
    else:
        line1_parts.append(f"{cust_name} - پیگیری: {req.activityTitle}")
        if req.activityDescription:
            line1_parts.append(f"({req.activityDescription})")

    line1 = "، ".join(line1_parts) if line1_parts else f"مشتری: {cust_name}"

    # 2. Line 2: Concerns / Key note from history
    line2 = "در تماس قبلی نکات کلیدی پیرامون مشخصات و شرایط ملک مطرح شد."
    if req.recentHistory:
        found_note = None
        for h in req.recentHistory:
            note_content = (h.outcomeNote or "").strip() or (h.title or "").strip()
            if any(kw in note_content for kw in ["پارکینگ", "نور", "سند", "قیمت", "تخفیف", "آسانسور", "طبقه", "تخلیه"]):
                found_note = note_content
                break
            if not found_note and h.outcomeNote:
                found_note = h.outcomeNote.strip()
        if found_note:
            line2 = f"در تعامل قبلی: {found_note}"
        else:
            line2 = "در تعاملات قبلی تمایل به بررسی فایل‌های متناسب با بودجه ثبت شده است."
    elif req.customer and req.customer.notes:
        line2 = f"نکته پرونده مشتری: {req.customer.notes.strip()}"
    elif req.lead and req.lead.notes:
        line2 = f"نکته درخواست لید: {req.lead.notes.strip()}"

    # 3. Line 3: Last action & call objective / Real-time matches
    line3_parts = []
    past_visit = next((h for h in req.recentHistory if (h.type == "VISIT" or h.outcome == "VISIT_DONE")), None)
    if past_visit:
        code_str = f"فایل {past_visit.propertyCode}" if past_visit.propertyCode else "ملک قبلی"
        line3_parts.append(f"اخیراً از {code_str} بازدید کرد")

    if req.matchingProperties:
        top_codes = [p.code for p in req.matchingProperties[:2] if p.code]
        if top_codes:
            line3_parts.append(f"{len(req.matchingProperties)} فایل جدید منطبق ({' و '.join(top_codes)}) آماده ارائه است")
        else:
            line3_parts.append(f"{len(req.matchingProperties)} فایل ملکی جدید منطبق آماده ارائه است")
    else:
        line3_parts.append("تماس جهت پیگیری نظر نهایی و سنجش شرایط بازدید جدید")

    line3 = "؛ ".join(line3_parts)

    three_line = [line1, line2, line3]

    talking_points = [
        "سنجش بازخورد و دیدگاه مشتری پیرامون فایل‌های قبلی یا آخرین تعامل",
        "معرفی و ارائه مشخصات فایل‌های جدید هماهنگ‌شده متناسب با بودجه و موقعیت",
        "پیشنهاد زمان قطعی برای بازدید حضوری یا جلسه بررسی مدارک در دفتر",
    ]

    agency = req.agencyName or "املاک پالیز"
    consultant = req.consultantName or "مشاور شما"
    cust_display = req.customer.name if req.customer and req.customer.name else "مشتری گرامی"

    matched_pitch_code = req.matchingProperties[0].code if req.matchingProperties and req.matchingProperties[0].code else ""
    code_mention = f" (کد فایل: {matched_pitch_code})" if matched_pitch_code else ""

    drafts = CommunicationDrafts(
        visitReminder=(
            f"جناب/سرکار خانم {cust_display} گرامی،\n"
            f"با سلام، پیرو هماهنگی انجام‌شده، قرار بازدید ملک برای ساعت مقرر تنظیم گردیده است. "
            f"در صورت نیاز به هرگونه تغییر در زمان، صمیمانه در خدمت شما هستیم.\n"
            f"با احترام، {consultant} | {agency}"
        ),
        postMeetingFollowup=(
            f"جناب/سرکار خانم {cust_display} عزیز،\n"
            f"از وقت و حضور گرم شما در جلسه/بازدید امروز سپاسگزاریم. "
            f"چنانچه نظر نهایی، سؤالی در خصوص مدارک یا نکته تکمیلی مدنظرتان است، خوشحال می‌شوم مطرح بفرمایید.\n"
            f"با آرزوی بهترین‌ها، {consultant} | {agency}"
        ),
        newOptionsPitch=(
            f"جناب/سرکار خانم {cust_display} گرامی،\n"
            f"گزینه‌های ملکی جدیدی{code_mention} منطبق با سقف بودجه و محله موردنظر شما در مجموعه ثبت شده است. "
            f"جهت ارسال اطلاعات کامل و تصاویر با کمال میل در خدمتتان هستم.\n"
            f"ارادتمند، {consultant} | {agency}"
        ),
    )

    return PreCallBriefingResponse(
        threeLineSummary=three_line,
        keyTalkingPoints=talking_points,
        matchedProperties=req.matchingProperties,
        communicationDrafts=drafts,
        model="rule_fallback",
        engine="pre_call_briefing_v1",
    )


def normalize_briefing_response(
    parsed_json: Any,
    req: PreCallBriefingRequest,
    model: str,
) -> PreCallBriefingResponse:
    if not isinstance(parsed_json, dict):
        return default_pre_call_briefing(req)

    raw_summary = parsed_json.get("threeLineSummary")
    three_line: list[str] = []
    if isinstance(raw_summary, list):
        for item in raw_summary:
            if isinstance(item, str) and item.strip():
                three_line.append(item.strip())

    fallback = default_pre_call_briefing(req)

    while len(three_line) < 3:
        idx = len(three_line)
        three_line.append(fallback.threeLineSummary[idx] if idx < len(fallback.threeLineSummary) else "")
    if len(three_line) > 3:
        three_line = three_line[:3]

    raw_points = parsed_json.get("keyTalkingPoints")
    talking_points: list[str] = []
    if isinstance(raw_points, list):
        for p in raw_points:
            if isinstance(p, str) and p.strip():
                talking_points.append(p.strip())
    if not talking_points:
        talking_points = fallback.keyTalkingPoints

    raw_drafts = parsed_json.get("communicationDrafts")
    if isinstance(raw_drafts, dict):
        reminder = str(raw_drafts.get("visitReminder") or "").strip() or fallback.communicationDrafts.visitReminder
        followup = str(raw_drafts.get("postMeetingFollowup") or "").strip() or fallback.communicationDrafts.postMeetingFollowup
        pitch = str(raw_drafts.get("newOptionsPitch") or "").strip() or fallback.communicationDrafts.newOptionsPitch
        drafts = CommunicationDrafts(
            visitReminder=reminder,
            postMeetingFollowup=followup,
            newOptionsPitch=pitch,
        )
    else:
        drafts = fallback.communicationDrafts

    return PreCallBriefingResponse(
        threeLineSummary=three_line,
        keyTalkingPoints=talking_points,
        matchedProperties=req.matchingProperties,
        communicationDrafts=drafts,
        model=model,
        engine="pre_call_briefing_v1",
    )


async def generate_pre_call_briefing(
    settings: Settings,
    req: PreCallBriefingRequest,
) -> PreCallBriefingResponse:
    if not settings.is_configured:
        return default_pre_call_briefing(req)

    lead_context = req.lead.model_dump() if req.lead else {}
    history_context = [h.model_dump() for h in req.recentHistory]
    props_context = [
        {
            "code": p.code,
            "title": p.title,
            "price": p.price,
            "mortgage": p.mortgage,
            "rent": p.rent,
            "district": p.district,
            "rooms": p.rooms,
            "score": p.score,
        }
        for p in req.matchingProperties
    ]

    user_prompt = f"""مشخصات پیگیری جاری:
عنوان: {req.activityTitle}
نوع: {req.activityType}
توضیحات: {req.activityDescription or 'ندارد'}
مشاور: {req.consultantName or 'مشاور'}
آژانس: {req.agencyName or 'املاک پالیز'}

اطلاعات مشتری:
نام: {req.customer.name if req.customer else 'نامشخص'}
یادداشت پرونده مشتری: {req.customer.notes if req.customer else 'ندارد'}

اطلاعات تقاضا و لید:
{lead_context}

سوابق و تعاملات اخیر مشتری:
{history_context}

فایل‌های ملکی جدید منطبق با مشتری:
{props_context}

لطفاً خروجی JSON بریف پیش از تماس (۳ خط خلاصه، نکات کلیدی و پیش‌نویس پیام‌ها) را مطابق دستورالعمل استخراج کن."""

    try:
        parsed_json, model_used = await chat_json(
            settings,
            system=PRE_CALL_SYSTEM_PROMPT,
            user=user_prompt,
            timeout_sec=3.0,
        )
        return normalize_briefing_response(parsed_json, req, model_used)
    except Exception as exc:
        log.warning("generate_pre_call_briefing failed, falling back to rule engine: %r", exc)
        return default_pre_call_briefing(req)


