from __future__ import annotations

import pytest
from unittest.mock import AsyncMock, patch

from app.activity import default_pre_call_briefing, generate_pre_call_briefing
from app.schemas import (
    BriefingCustomerInfo,
    BriefingHistoryItem,
    BriefingLeadInfo,
    BriefingPropertyItem,
    PreCallBriefingRequest,
)
from app.settings import Settings


def test_default_pre_call_briefing_buyer_scenario():
    req = PreCallBriefingRequest(
        activityId="act-1",
        activityType="CALL",
        activityTitle="تماس پیگیری پس از بازدید و بررسی نظر نهایی",
        activityDescription="تماس جهت بررسی نظر مشتری درباره فایل P-014",
        consultantName="سهراب سپهری",
        agencyName="املاک پالیز",
        customer=BriefingCustomerInfo(
            id="cust-1",
            name="علی محمدی",
            mobile="09123456789",
            notes="مشتری خوش‌برخورد و با تصمیم‌گیری قطعی",
        ),
        lead=BriefingLeadInfo(
            id="lead-1",
            intent="BUY",
            stage="INTERESTED",
            budgetMin=3_500_000_000,
            budgetMax=4_000_000_000,
            propertyTypes=["APARTMENT"],
            preferredAreas=["حافظ"],
            roomsMin=3,
            notes="به دنبال نورگیر مناسب و پارکینگ اختصاصی",
        ),
        recentHistory=[
            BriefingHistoryItem(
                activityId="act-0",
                type="VISIT",
                title="بازدید حضوری از فایل P-014",
                outcome="VISIT_DONE",
                outcomeNote="مشتری از متراژ و نور خوشش آمد اما در تماس قبلی نگران پارکینگ بود",
                propertyCode="P-014",
                completedAt="2026-10-28T16:00:00+03:30",
            ),
        ],
        matchingProperties=[
            BriefingPropertyItem(
                propertyId="prop-1",
                code="P-018",
                title="آپارتمان ۱۴۰ متری تک‌واحدی حافظ",
                dealType="BUY",
                price=3_900_000_000,
                district="حافظ",
                rooms=3,
                area=140,
                score=95,
                reasons=["بودجه کاملاً منطبق", "دارای پارکینگ سندی اختصاصی", "۳ خوابه در محله حافظ"],
            )
        ],
    )

    res = default_pre_call_briefing(req)

    assert len(res.threeLineSummary) == 3
    # Line 1 checks: buyer, 3 rooms, Hafez, 4 billion budget
    assert "علی محمدی خریدار" in res.threeLineSummary[0]
    assert "۳ خوابه" in res.threeLineSummary[0]
    assert "حافظ" in res.threeLineSummary[0]
    assert "۴ میلیارد تومان" in res.threeLineSummary[0]

    # Line 2 checks: parking concern mentioned in outcome note
    assert "پارکینگ" in res.threeLineSummary[1]

    # Line 3 checks: visited P-014, matched property P-018 ready
    assert "P-014" in res.threeLineSummary[2]
    assert "P-018" in res.threeLineSummary[2]

    # Talking points & drafts
    assert len(res.keyTalkingPoints) >= 2
    assert "علی محمدی" in res.communicationDrafts.visitReminder
    assert "املاک پالیز" in res.communicationDrafts.visitReminder
    assert "P-018" in res.communicationDrafts.newOptionsPitch
    assert res.engine == "pre_call_briefing_v1"


def test_default_pre_call_briefing_tenant_scenario():
    req = PreCallBriefingRequest(
        activityId="act-2",
        activityType="CALL",
        activityTitle="پیگیری فایل‌های رهن و اجاره",
        consultantName="رضا رضایی",
        agencyName="املاک پالیز",
        customer=BriefingCustomerInfo(
            id="cust-2",
            name="سارا ابراهیمی",
            mobile="09351112233",
            notes="حساس به نورگیر و موقعیت دسترسی",
        ),
        lead=BriefingLeadInfo(
            id="lead-2",
            intent="RENT",
            stage="INTERESTED",
            mortgageMax=400_000_000,
            rentMax=12_000_000,
            propertyTypes=["APARTMENT"],
            preferredAreas=["قائم", "آزادی"],
            roomsMin=2,
            notes="موعد تخلیه تا آخر ماه جاری است",
        ),
        recentHistory=[
            BriefingHistoryItem(
                activityId="act-prev-call",
                type="CALL",
                title="تماس اولیه استعلام مشخصات",
                outcome="INTERESTED",
                outcomeNote="موعد تخلیه مستاجر آخر ماه است و به نور سالن بسیار حساس است",
                completedAt="2026-10-29T11:00:00+03:30",
            )
        ],
        matchingProperties=[
            BriefingPropertyItem(
                propertyId="prop-rent-1",
                code="P-022",
                title="آپارتمان ۹۵ متری تخلیه نورگیر عالی آزادی",
                dealType="RENT",
                mortgage=350_000_000,
                rent=10_000_000,
                district="آزادی",
                rooms=2,
                area=95,
                score=92,
                reasons=["تخلیه فوری آماده تحویل", "نورگیر مستقیم جنوب", "پایین‌تر از سقف بودجه رهن و اجاره"],
            )
        ],
    )

    res = default_pre_call_briefing(req)
    assert len(res.threeLineSummary) == 3
    assert "سارا ابراهیمی متقاضی رهن و اجاره" in res.threeLineSummary[0]
    assert "۲ خوابه" in res.threeLineSummary[0]
    assert "۴۰۰ میلیون تومان" in res.threeLineSummary[0]
    assert "۱۲ میلیون تومان" in res.threeLineSummary[0]
    assert "تخلیه" in res.threeLineSummary[1] or "نور" in res.threeLineSummary[1]
    assert "P-022" in res.threeLineSummary[2]
    assert "سارا ابراهیمی" in res.communicationDrafts.visitReminder
    assert "P-022" in res.communicationDrafts.newOptionsPitch


def test_default_pre_call_briefing_commercial_new_lead_scenario():
    req = PreCallBriefingRequest(
        activityId="act-comm",
        activityType="CALL",
        activityTitle="تماس با لید جدید اداری",
        consultantName="پیمان نوری",
        agencyName="املاک پالیز",
        customer=BriefingCustomerInfo(
            id="cust-comm",
            name="مهندس مرادی",
            mobile="09129998877",
        ),
        lead=BriefingLeadInfo(
            id="lead-comm",
            intent="BUY",
            stage="NEW",
            budgetMax=7_000_000_000,
            propertyTypes=["COMMERCIAL"],
            preferredAreas=["شریعتی"],
            notes="دفتر کار برای شرکت بازرگانی",
        ),
        recentHistory=[],
        matchingProperties=[
            BriefingPropertyItem(
                propertyId="prop-comm-1",
                code="P-030",
                title="واحد اداری ۸۵ متری سند اداری شریعتی",
                dealType="BUY",
                price=6_800_000_000,
                district="شریعتی",
                area=85,
                rooms=2,
                score=94,
                reasons=["سند اداری تک‌برگ", "موقعیت عالی تابلوخور", "در محدوده بودجه ۷ میلیاردی"],
            )
        ],
    )

    res = default_pre_call_briefing(req)
    assert len(res.threeLineSummary) == 3
    assert "مهندس مرادی خریدار" in res.threeLineSummary[0]
    assert "تجاری" in res.threeLineSummary[0]
    assert "۷ میلیارد تومان" in res.threeLineSummary[0]
    assert "P-030" in res.threeLineSummary[2]
    assert "مهندس مرادی" in res.communicationDrafts.newOptionsPitch



@pytest.mark.asyncio
async def test_generate_pre_call_briefing_llm_success():
    req = PreCallBriefingRequest(
        activityId="act-3",
        activityType="CALL",
        activityTitle="تماس ارزیابی",
        consultantName="مشاور علی",
        customer=BriefingCustomerInfo(name="آقای احمدی"),
    )

    mock_llm_json = {
        "threeLineSummary": [
            "مشتری خریدار ۲ خوابه در شریعتی با بودجه ۳ میلیارد",
            "در تماس قبلی روی قیمت واحد چانه‌زنی داشت",
            "تماس جهت پیشنهاد تخفیف مالک و تنظیم قرار بازدید حضوری",
        ],
        "keyTalkingPoints": [
            "اعلام موافقت اولیه مالک با ۵٪ تخفیف",
            "دعوت به بازدید ساعت ۱۷ امروز",
        ],
        "communicationDrafts": {
            "visitReminder": "یادآوری قرار ساعت ۱۷",
            "postMeetingFollowup": "تشکر از حضور شما",
            "newOptionsPitch": "معرفی فایل جدید",
        },
    }

    settings = Settings(avalai_api_key="mock_key")
    with patch("app.activity.chat_json", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = (mock_llm_json, "gpt-4o-mini")
        res = await generate_pre_call_briefing(settings, req)

        assert res.model == "gpt-4o-mini"
        assert res.threeLineSummary[0] == "مشتری خریدار ۲ خوابه در شریعتی با بودجه ۳ میلیارد"
        assert res.threeLineSummary[1] == "در تماس قبلی روی قیمت واحد چانه‌زنی داشت"
        assert res.threeLineSummary[2] == "تماس جهت پیشنهاد تخفیف مالک و تنظیم قرار بازدید حضوری"
        assert len(res.keyTalkingPoints) == 2
        assert res.communicationDrafts.visitReminder == "یادآوری قرار ساعت ۱۷"


@pytest.mark.asyncio
async def test_generate_pre_call_briefing_fastapi_endpoint():
    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app)
    payload = {
        "activityId": "act-4",
        "activityType": "CALL",
        "activityTitle": "پیگیری مشتری",
        "customer": {"name": "امیر حسینی"},
    }
    resp = client.post("/v1/activity/pre-call-briefing", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["threeLineSummary"]) == 3
    assert len(data["keyTalkingPoints"]) >= 1
    assert "visitReminder" in data["communicationDrafts"]


def test_pre_call_briefing_uses_custom_agency_name():
    req = PreCallBriefingRequest(
        activityId="act-custom",
        activityType="CALL",
        activityTitle="تماس",
        agencyName="املاک البرز",
        customer=BriefingCustomerInfo(id="c1", name="سارا"),
    )
    res = default_pre_call_briefing(req)
    assert "املاک البرز" in res.communicationDrafts.visitReminder


def test_pre_call_briefing_empty_agency_uses_neutral_fallback():
    req = PreCallBriefingRequest(
        activityId="act-empty",
        activityType="CALL",
        activityTitle="تماس",
        agencyName="",
        customer=BriefingCustomerInfo(id="c2", name="سارا"),
    )
    res = default_pre_call_briefing(req)
    assert "پالیز" not in res.communicationDrafts.visitReminder
    assert "آژانس املاک" in res.communicationDrafts.visitReminder
