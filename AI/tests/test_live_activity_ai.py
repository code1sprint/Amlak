"""Live end-to-end test for Activity AI Analyzer against real AvalAI LLM.

Tests 4 realistic Iranian real-estate scenarios:
1. Scenario 1: Customer interested in apartment purchase + wants to visit tomorrow.
2. Scenario 2: Unanswered phone call.
3. Scenario 3: Completed property visit + negotiation on price discount.
4. Scenario 4: Customer cancelled / bought elsewhere.
"""

import asyncio
import os
import sys
from pathlib import Path

# Load AI app into path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.activity import analyze_activity_outcome
from app.schemas import ActivityAnalyzeRequest
from app.settings import get_settings


async def run_scenario(name: str, req: ActivityAnalyzeRequest):
    settings = get_settings()
    if not settings.is_configured:
        print(f"[{name}] Skipped: AVALAI_API_KEY not configured")
        return

    print(f"\n==========================================")
    print(f"🎬 اجرا: {name}")
    print(f"ورودی مشاور: {req.rawNote}")
    print(f"------------------------------------------")

    try:
        res = await analyze_activity_outcome(settings, req)
        print(f"✅ خروجی سیستم (Outcome): {res.outcome}")
        print(f"📝 متن اداری نتیجه (OutcomeNote): {res.outcomeNote}")
        print(f"📈 مرحله پیشنهادی لید (LeadStage): {res.suggestedLeadStage}")
        print(f"💡 دلیل تغییر مرحله: {res.stageReason}")
        if res.nextActivity and res.nextActivity.shouldSchedule:
            print(
                f"📅 پیگیری بعدی: نوع={res.nextActivity.type} | عنوان={res.nextActivity.title} | فاصله={res.nextActivity.suggestedDays} روز | ساعت={res.nextActivity.suggestedHour}"
            )
        else:
            print("🚫 پیگیری بعدی: نیاز به زمان‌بندی جدید ندارد")
        print(f"🤖 مدل استفاده‌شده: {res.model}")
        return res
    except Exception as e:
        print(f"❌ خطا در اجرا: {e}")
        raise


async def main():
    # سناریو ۱: مشتری علاقه‌مند به خرید واحد در شهرک کارشناسان + درخواست بازدید
    await run_scenario(
        "سناریو ۱: ابراز علاقه به فایل و تعیین قرار بازدید",
        ActivityAnalyzeRequest(
            activityType="CALL",
            rawNote="با آقای سهرابی صحبت کردم، آپارتمان ۱۲۰ متری شهرک کارشناسان رو خیلی پسندید و قرار شد فردا ساعت ۵ عصر بریم با هم بازدید حضوری کنیم.",
            currentLeadStage="CONTACTED",
            customerName="آقای سهرابی",
        ),
    )

    # سناریو ۲: تماس بی‌پاسخ
    await run_scenario(
        "سناریو ۲: عدم پاسخگویی به تماس",
        ActivityAnalyzeRequest(
            activityType="CALL",
            rawNote="دو بار باهاش تماس گرفتم ولی هر دوبار بوق آزاد خورد و جواب نداد.",
            currentLeadStage="NEW",
            customerName="خانم حسینی",
        ),
    )

    # سناریو ۳: بازدید انجام‌شده و درخواست تخفیف / مذاکره
    await run_scenario(
        "سناریو ۳: بازدید موفق و شروع مذاکره قیمت",
        ActivityAnalyzeRequest(
            activityType="VISIT",
            rawNote="بازدید انجام شد. مشتری واحد حافظ رو پسندیده ولی میگه قیمتش متری ۲ میلیون بالاست و اگه تخفیف پای معامله بدید قرارداد می‌بندیم. قرار شد پس‌فردا با مالک صحبت کنم و بهش خبر بدم.",
            currentLeadStage="INTERESTED",
            customerName="دکتر کریمی",
        ),
    )

    # سناریو ۴: انصراف قطعی مشتری
    await run_scenario(
        "سناریو ۴: انصراف مشتری و خرید از جای دیگر",
        ActivityAnalyzeRequest(
            activityType="CALL",
            rawNote="مشتری گفت دیروز یه آپارتمان توی حافظ از یه دفتر املاک دیگه قولنامه کرده و دیگه نیازی به فایل نداره و پرونده رو ببندید.",
            currentLeadStage="CONTACTED",
            customerName="مهندس اکبری",
        ),
    )


if __name__ == "__main__":
    asyncio.run(main())
