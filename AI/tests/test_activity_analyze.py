"""Unit tests for intelligent activity outcome analyzer (Phase 1)."""

import pytest
from app.activity import (
    normalize_analyzed_response,
    sanitize_next_type,
    sanitize_outcome,
    sanitize_stage,
)
from app.schemas import ActivityAnalyzeRequest


def test_sanitize_outcome():
    assert sanitize_outcome("INTERESTED", "CALL") == "INTERESTED"
    assert sanitize_outcome("no_answer", "CALL") == "NO_ANSWER"
    assert sanitize_outcome("visit_done", "VISIT") == "VISIT_DONE"
    assert sanitize_outcome("callback_requested", "CALL") == "CALLBACK_REQUESTED"
    # Fallback when invalid:
    assert sanitize_outcome("SOMETHING_UNKNOWN", "CALL") == "CONNECTED"
    assert sanitize_outcome("INVALID", "VISIT") == "VISIT_DONE"


def test_sanitize_stage():
    assert sanitize_stage("NEGOTIATION") == "NEGOTIATION"
    assert sanitize_stage("lost") == "LOST"
    assert sanitize_stage("interested") == "INTERESTED"
    assert sanitize_stage("INVALID_STAGE") is None
    assert sanitize_stage(None) is None


def test_sanitize_next_type():
    assert sanitize_next_type("meeting") == "MEETING"
    assert sanitize_next_type("VISIT") == "VISIT"
    assert sanitize_next_type("something") == "CALL"


def test_normalize_interested_with_next_activity():
    req = ActivityAnalyzeRequest(
        activityType="CALL",
        rawNote="مشتری واحد ۱۲۰ متری حافظ رو پسندید، فردا ساعت ۵ عصر قرار بازدید گذاشتیم.",
        currentLeadStage="CONTACTED",
        customerName="آقای سهرابی",
    )
    data = {
        "outcome": "INTERESTED",
        "outcomeNote": "مشتری نسبت به آپارتمان ۱۲۰ متری حافظ ابراز تمایل کرد و تمایل به بازدید حضوری دارد.",
        "suggestedLeadStage": "INTERESTED",
        "stageReason": "ابراز علاقه به واحد و درخواست بازدید",
        "nextActivity": {
            "shouldSchedule": True,
            "type": "VISIT",
            "title": "بازدید حضوری واحد حافظ با آقای سهرابی",
            "suggestedDays": 1,
            "suggestedHour": 17,
            "reason": "هماهنگی بازدید ملکی",
        },
    }
    res = normalize_analyzed_response(data, req, model="test-model")
    assert res.outcome == "INTERESTED"
    assert res.suggestedLeadStage == "INTERESTED"
    assert res.nextActivity is not None
    assert res.nextActivity.shouldSchedule is True
    assert res.nextActivity.type == "VISIT"
    assert res.nextActivity.suggestedDays == 1
    assert res.nextActivity.suggestedHour == 17
    assert "سهرابی" in res.nextActivity.title


def test_normalize_no_answer_scenario():
    req = ActivityAnalyzeRequest(
        activityType="CALL",
        rawNote="دو بار زنگ زدم بوق آزاد خورد جواب نداد.",
        customerName="آقای محمدی",
    )
    data = {
        "outcome": "NO_ANSWER",
        "outcomeNote": "تماس برقرار شد اما مخاطب پاسخگو نبود.",
        "suggestedLeadStage": None,
        "nextActivity": {
            "shouldSchedule": True,
            "type": "CALL",
            "title": "تماس مجدد پیرو عدم پاسخگویی",
            "suggestedDays": 1,
            "suggestedHour": 11,
            "reason": "پیگیری مجدد تماس بی‌پاسخ",
        },
    }
    res = normalize_analyzed_response(data, req, model="test-model")
    assert res.outcome == "NO_ANSWER"
    assert res.suggestedLeadStage is None
    assert res.nextActivity is not None
    assert res.nextActivity.type == "CALL"


def test_normalize_not_interested_scenario():
    req = ActivityAnalyzeRequest(
        activityType="CALL",
        rawNote="مشتری گفت بودجه‌اش جور نشد و کلاً از خرید منصرف شده.",
    )
    data = {
        "outcome": "NOT_INTERESTED",
        "outcomeNote": "مشتری به دلیل عدم تأمین بودجه از خرید منصرف گردید.",
        "suggestedLeadStage": "LOST",
        "stageReason": "انصراف کامل مشتری",
        "nextActivity": {"shouldSchedule": False},
    }
    res = normalize_analyzed_response(data, req, model="test-model")
    assert res.outcome == "NOT_INTERESTED"
    assert res.suggestedLeadStage == "LOST"
    assert res.nextActivity is None


def test_normalize_clamps_long_note():
    req = ActivityAnalyzeRequest(activityType="CALL", rawNote="تست")
    data = {
        "outcome": "CONNECTED",
        "outcomeNote": "الف" * 2500,
    }
    res = normalize_analyzed_response(data, req, model="test-model")
    assert len(res.outcomeNote) <= 2000
    assert res.outcomeNote.endswith("…")
