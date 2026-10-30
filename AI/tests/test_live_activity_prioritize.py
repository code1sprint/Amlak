"""Live end-to-end test for Phase 2 Workbench Prioritizer against real AvalAI LLM."""

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.activity import prioritize_workbench
from app.schemas import ActivityItemIn, WorkbenchPrioritizeRequest
from app.settings import get_settings


async def run_scenario():
    settings = get_settings()
    if not settings.is_configured:
        print("Skipped: AVALAI_API_KEY not configured")
        return

    print("\n=======================================================")
    print("🎬 اجرای تست زنده فاز ۲: کارتابل روزانه مشاور املاک با ۵ فعالیت واقعی")
    print("=======================================================")

    activities = [
        ActivityItemIn(
            id="act-1",
            type="CALL",
            title="تماس فوری پیگیری تخفیف قیمت با خریدار آپارتمان حافظ",
            description="مشتری منتظر تماس برای اعلام نظر نهایی مالک در مورد تخفیف است، دیروز قرار بود تماس بگیریم.",
            scheduledAt="2026-10-30T10:00:00Z",
            isOverdue=True,
            leadId="lead-101",
            leadStage="NEGOTIATION",
            customerName="دکتر کریمی",
            propertyTitle="آپارتمان ۱۵۰ متری حافظ",
        ),
        ActivityItemIn(
            id="act-2",
            type="MEETING",
            title="جلسه نشست و امضای قرارداد مشارکت در ساخت",
            description="جلسه حضوری با سازنده و مالکین در اتاق جلسات آژانس، نیازمند حضور مدیر.",
            scheduledAt="2026-10-30T17:30:00Z",
            isOverdue=False,
            leadId="lead-102",
            leadStage="NEGOTIATION",
            customerName="مهندس اکبری",
            propertyTitle="کلنگی ۴۰۰ متری آزادی",
        ),
        ActivityItemIn(
            id="act-3",
            type="VISIT",
            title="بازدید حضوری آپارتمان کارشناسان با متقاضی خرید",
            description="کلید از سرایدار هماهنگ شده است.",
            scheduledAt="2026-10-30T18:00:00Z",
            isOverdue=False,
            leadId="lead-103",
            leadStage="INTERESTED",
            customerName="خانم حسینی",
            propertyTitle="واحد ۱۲۰ متری کارشناسان",
        ),
        ActivityItemIn(
            id="act-4",
            type="CALL",
            title="تماس اولیه با متقاضی جدید رهن و اجاره",
            description="لید دیشب از لندینگ ثبت شده و نیاز به بررسی بودجه دارد.",
            scheduledAt="2026-10-30T11:30:00Z",
            isOverdue=False,
            leadId="lead-104",
            leadStage="NEW",
            customerName="آقای سهرابی",
            propertyTitle=None,
        ),
        ActivityItemIn(
            id="act-5",
            type="REMINDER",
            title="یادآوری استعلام کد رهگیری شهرداری",
            description="بررسی وضعیت بدهی عوارض ملک آزادی.",
            scheduledAt="2026-10-30T12:00:00Z",
            isOverdue=False,
            leadId=None,
            leadStage=None,
            customerName=None,
            propertyTitle=None,
        ),
    ]

    req = WorkbenchPrioritizeRequest(
        consultantName="سهیل فیضی (مشاور ارشد فروش)",
        currentTime="۱۰ صبح شنبه",
        activities=activities,
    )

    res = await prioritize_workbench(settings, req)

    print(f"\n📋 خلاصه وضعیت روز مشاور (Summary):")
    print(f"👉 {res.summary}")

    print(f"\n⏳ برنامه زمان‌بندی ساعات کاری (Daily Timeline):")
    for block in res.dailyTimeline:
        print(f"  • بازه: {block.timeSlot}")
        print(f"    عنوان: {block.title}")
        print(f"    تمرکز: {block.focusDescription}")
        print(f"    شناسه کارها: {block.activityIds}")

    print(f"\n🎯 رتبه‌بندی و اولویت فعالیت‌ها (Prioritized Activities):")
    for item in res.prioritizedActivities:
        badge = "⚡ CRITICAL" if item.priority == "CRITICAL" else ("⭐ HIGH" if item.priority == "HIGH" else ("🔷 MEDIUM" if item.priority == "MEDIUM" else "⚪ LOW"))
        print(f"\n  [{badge}] امتیاز: {item.score}/100 | شناسه: {item.activityId}")
        print(f"    دلیل: {item.reason}")
        print(f"    اقدام پیشنهادی: {item.suggestedAction}")
        print(f"    زمان مناسب: {item.suggestedTimeSlot}")
        if item.suggestedScheduledAt:
            print(f"    ⚡ زمان‌بندی ماشینی (suggestedScheduledAt): {item.suggestedScheduledAt}")

    print(f"\n🤖 مدل استفاده‌شده: {res.model} | موتور: {res.engine}")


if __name__ == "__main__":
    asyncio.run(run_scenario())
