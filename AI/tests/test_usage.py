"""Unit tests for AvalAI User API usage monitoring helpers."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.settings import Settings
from app.usage import (
    _CACHE,
    get_avalai_credit,
    get_avalai_summary,
    get_avalai_transactions,
)


@pytest.fixture(autouse=True)
def clear_usage_cache():
    _CACHE.clear()
    yield
    _CACHE.clear()


@pytest.mark.asyncio
async def test_get_avalai_credit_success():
    settings = Settings(avalai_api_key="test-key")
    mock_payload = {
        "limit": 0.0,
        "remaining_irt": 750000.0,
        "remaining_unit": 6.5,
        "total_unit": 10.0,
        "exchange_rate": 115000,
        "account_tier": 2,
        "credit_sources": {
            "grants": [],
            "packages": [
                {
                    "id": "pkg-1",
                    "template_id": "tpl-1",
                    "name": "پکیج تست",
                    "amount_irt": "500000.00",
                    "remaining_irt": "450000.00",
                    "end_date": "2026-12-31T00:00:00Z",
                    "allowed_services": ["api"],
                }
            ],
        },
    }

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_payload
    mock_resp.raise_for_status.return_value = None

    with patch("httpx.AsyncClient.get", return_value=mock_resp):
        res = await get_avalai_credit(settings)
        assert res.remaining_irt == 750000.0
        assert res.account_tier == 2
        assert len(res.credit_sources.packages) == 1
        assert res.credit_sources.packages[0].name == "پکیج تست"

        # Verify caching returns cached item without calling httpx again
        with patch("httpx.AsyncClient.get", side_effect=RuntimeError("should not call")):
            res2 = await get_avalai_credit(settings, force_refresh=False)
            assert res2.remaining_irt == 750000.0


@pytest.mark.asyncio
async def test_get_avalai_summary_success():
    settings = Settings(avalai_api_key="test-key")
    mock_payload = {
        "summary": [
            {
                "model": "deepseek-chat",
                "count": 120,
                "total_tokens": 45000,
                "total_cost_unit": "0.15",
                "total_cost_irt": "17250.0",
            }
        ],
        "period": {
            "start": "2026-11-04T00:00:00Z",
            "end": "2026-11-05T00:00:00Z",
            "hours": 24,
        },
    }

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_payload
    mock_resp.raise_for_status.return_value = None

    with patch("httpx.AsyncClient.get", return_value=mock_resp):
        res = await get_avalai_summary(settings, hours_ago=24, group_by="model")
        assert len(res.summary) == 1
        assert res.summary[0].model == "deepseek-chat"
        assert res.summary[0].count == 120


@pytest.mark.asyncio
async def test_get_avalai_transactions_success():
    settings = Settings(avalai_api_key="test-key")
    mock_payload = {
        "transactions": [
            {
                "id": "tx-123",
                "created_at": "2026-11-05T12:00:00Z",
                "requested_at": "2026-11-05T11:59:58Z",
                "model": "deepseek-chat",
                "provider": "deepseek",
                "status_code": 200,
                "stream": False,
                "tokens": {
                    "total": 350,
                    "prompt": 200,
                    "completion": 150,
                    "reasoning": 0,
                    "cached": 50,
                },
            }
        ],
        "total": 1,
        "page": 1,
        "page_size": 50,
        "has_more": False,
    }

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_payload
    mock_resp.raise_for_status.return_value = None

    with patch("httpx.AsyncClient.get", return_value=mock_resp):
        res = await get_avalai_transactions(settings, hours_ago=24)
        assert len(res.transactions) == 1
        assert res.transactions[0].id == "tx-123"
        assert res.transactions[0].tokens.total == 350


def test_endpoints_via_test_client():
    client = TestClient(app)
    # When api key is configured, mock usage methods
    with patch("app.settings.Settings.is_configured", True):
        with patch("app.main.get_avalai_credit", AsyncMock(return_value={"remaining_irt": 500000.0, "account_tier": 1})):
            resp = client.get("/v1/usage/credit")
            assert resp.status_code == 200
            assert resp.json()["remaining_irt"] == 500000.0

        with patch("app.main.get_avalai_summary", AsyncMock(return_value={"summary": [], "period": {"hours": 24}})):
            resp = client.get("/v1/usage/summary?hours_ago=24")
            assert resp.status_code == 200
            assert resp.json()["period"]["hours"] == 24
