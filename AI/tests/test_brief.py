"""Unit tests for KPI brief normalize/slim (no OpenRouter call)."""

from pathlib import Path

import pytest

from app.brief import BODY_MAX, TITLE_MAX, normalize_brief, slim_kpi_for_prompt

FIXTURE = Path(__file__).parent / "fixtures" / "kpi_sample.json"


def test_slim_drops_consultant_breakdowns():
    import json

    kpi = json.loads(FIXTURE.read_text(encoding="utf-8"))
    slim = slim_kpi_for_prompt(kpi)
    assert "activitiesByConsultant" not in slim
    assert "byConsultant" not in slim["propertiesRegistered"]
    assert "byConsultant" not in slim["closedDeals"]
    assert slim["responseTime"]["onTimeRate"] == 0.72
    assert slim["closedDeals"]["byType"]["SALE"]["count"] == 2
    # Original fixture unchanged.
    assert "byConsultant" in kpi["propertiesRegistered"]


def test_normalize_brief_ok():
    title, body = normalize_brief(
        {
            "title": "بریف صبح — پاسخ‌گویی خوب",
            "body": "نرخ پاسخ به‌موقع ۷۲٪ است. سه معامله بسته شده.",
        }
    )
    assert "پاسخ" in title
    assert "۷۲" in body or "معامله" in body


def test_normalize_brief_defaults_title_and_clamps():
    title, body = normalize_brief(
        {
            "title": "",
            "body": "x" * (BODY_MAX + 40),
        }
    )
    assert title == "بریف صبح هوش مصنوعی"
    assert len(body) == BODY_MAX
    assert body.endswith("…")


def test_normalize_brief_clamps_title():
    title, body = normalize_brief(
        {
            "title": "ت" * (TITLE_MAX + 10),
            "body": "خلاصه کوتاه.",
        }
    )
    assert len(title) == TITLE_MAX
    assert title.endswith("…")
    assert body == "خلاصه کوتاه."


def test_normalize_brief_rejects_empty_body():
    with pytest.raises(RuntimeError, match="body"):
        normalize_brief({"title": "ok", "body": "  "})


def test_normalize_brief_rejects_non_object():
    with pytest.raises(RuntimeError, match="JSON object"):
        normalize_brief(["nope"])
