"""Unit tests for Phase 2: Workbench daily prioritization & Next Best Action."""

import pytest
from app.activity import default_rule_prioritize, normalize_prioritized_response
from app.schemas import ActivityItemIn, WorkbenchPrioritizeRequest


def test_default_rule_prioritize_negotiation():
    item = ActivityItemIn(
        id="act-1",
        type="CALL",
        title="مذاکره روی تخفیف واحد حافظ",
        leadStage="NEGOTIATION",
        isOverdue=True,
    )
    p = default_rule_prioritize(item)
    assert p.priority == "CRITICAL"
    assert p.score >= 90
    assert "مذاکره" in p.reason


def test_default_rule_prioritize_visit():
    item = ActivityItemIn(
        id="act-2",
        type="VISIT",
        title="بازدید آپارتمان کارشناسان",
        leadStage="INTERESTED",
        isOverdue=False,
    )
    p = default_rule_prioritize(item)
    assert p.priority == "HIGH"
    assert p.score >= 70
    assert "هماهنگی" in p.suggestedAction or "قرار" in p.reason


def test_normalize_prioritized_response_sorting_and_missing_items():
    req = WorkbenchPrioritizeRequest(
        consultantName="سهیل فیضی",
        activities=[
            ActivityItemIn(id="a1", type="CALL", title="تماس عادی", leadStage="NEW"),
            ActivityItemIn(id="a2", type="MEETING", title="جلسه قرارداد", leadStage="NEGOTIATION"),
            ActivityItemIn(id="a3", type="VISIT", title="بازدید ملک", leadStage="INTERESTED"),
        ],
    )
    # LLM returned only a2 and a1, but missed a3
    data = {
        "summary": "امروز جلسه قرارداد در اولویت نخست است.",
        "prioritizedActivities": [
            {
                "activityId": "a1",
                "priority": "LOW",
                "score": 30,
                "reason": "لید اولیه",
                "suggestedAction": "تماس معرفی فایل",
                "suggestedTimeSlot": "۱۲:۰۰ - ۱۲:۳۰",
            },
            {
                "activityId": "a2",
                "priority": "CRITICAL",
                "score": 98,
                "reason": "جلسه سرنوشت‌ساز قرارداد",
                "suggestedAction": "آماده‌سازی مدارک و پیش‌نویس",
                "suggestedTimeSlot": "۱۷:۰۰ - ۱۹:۰۰",
            },
        ],
        "dailyTimeline": [
            {
                "timeSlot": "۱۷:۰۰ - ۱۹:۰۰",
                "title": "جلسه قرارداد",
                "activityIds": ["a2"],
                "focusDescription": "بستن معامله",
            }
        ],
    }

    res = normalize_prioritized_response(data, req, model="test-model")
    assert "جلسه قرارداد" in res.summary
    assert len(res.prioritizedActivities) == 3
    # Top score must be first
    assert res.prioritizedActivities[0].activityId == "a2"
    assert res.prioritizedActivities[0].priority == "CRITICAL"
    # a3 must have been recovered via fallback
    a3_found = next((x for x in res.prioritizedActivities if x.activityId == "a3"), None)
    assert a3_found is not None
    assert a3_found.priority == "HIGH"
    # Timeline
    assert len(res.dailyTimeline) >= 1


def test_suggested_scheduled_at_reschedule_overdue():
    from datetime import datetime, timezone, timedelta
    from app.activity import compute_suggested_scheduled_at, TEHRAN_TZ

    # Base time: Thursday 16:00 (in Python, Thursday is weekday 3)
    base_thursday = datetime(2026, 10, 29, 16, 0, 0, tzinfo=TEHRAN_TZ)
    # Since it's Thursday afternoon, next day is Friday (holiday). It must skip to Saturday (2026-10-31)!
    iso_res = compute_suggested_scheduled_at(None, base_thursday, is_overdue=True, act_type="CALL")
    assert iso_res is not None
    parsed = datetime.fromisoformat(iso_res)
    assert parsed.weekday() == 5  # Saturday
    assert parsed.day == 31
    assert parsed.hour == 10
    assert parsed.minute == 30
    assert "+03:30" in iso_res

