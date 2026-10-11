"""Unit tests for staff assistant turn helpers (no live OpenRouter)."""

from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

from app.assistant import (
    messages_to_openai,
    normalize_tool_calls_for_openai,
    parse_tool_calls,
    tools_to_openai,
)
from app.main import app
from app.schemas import AssistantToolDef, ChatMessage
from app.settings import Settings


def test_parse_tool_calls_openai_shape():
    raw = [
        {
            "id": "call_1",
            "type": "function",
            "function": {
                "name": "search_leads",
                "arguments": '{"stage":"NEGOTIATION"}',
            },
        },
        {"id": "x", "function": {"name": "", "arguments": "{}"}},
        "bad",
    ]
    calls = parse_tool_calls(raw)
    assert len(calls) == 1
    assert calls[0].id == "call_1"
    assert calls[0].name == "search_leads"
    assert "NEGOTIATION" in calls[0].arguments


def test_parse_tool_calls_dict_arguments():
    calls = parse_tool_calls(
        [{"id": "c2", "function": {"name": "get_lead", "arguments": {"id": "L1"}}}]
    )
    assert calls[0].name == "get_lead"
    assert "L1" in calls[0].arguments


def test_messages_to_openai_roles():
    msgs = messages_to_openai(
        [
            ChatMessage(role="user", content="لیدهای من"),
            ChatMessage(
                role="assistant",
                content="",
                toolCalls=[
                    {
                        "id": "c1",
                        "type": "function",
                        "function": {"name": "search_leads", "arguments": "{}"},
                    }
                ],
            ),
            ChatMessage(role="tool", content='{"total":1}', toolCallId="c1", name="search_leads"),
            ChatMessage(role="bogus", content="skip"),
        ]
    )
    assert [m["role"] for m in msgs] == ["user", "assistant", "tool"]
    assert msgs[1]["tool_calls"][0]["function"]["name"] == "search_leads"
    assert msgs[2]["tool_call_id"] == "c1"


def test_normalize_stored_tool_calls():
    out = normalize_tool_calls_for_openai(
        [{"id": "c1", "name": "search_leads", "arguments": "{}"}]
    )
    assert out[0]["type"] == "function"
    assert out[0]["function"]["name"] == "search_leads"


def test_tools_to_openai_skips_empty_name():
    tools = tools_to_openai(
        [
            AssistantToolDef(function={"name": "search_leads", "description": "d", "parameters": {}}),
            AssistantToolDef(function={"name": "", "description": "x"}),
        ]
    )
    assert len(tools) == 1
    assert tools[0]["function"]["name"] == "search_leads"


def test_assistant_turn_text_reply():
    from app.assistant import assistant_turn
    from app.schemas import AssistantTurnRequest

    settings = Settings(
        OPENROUTER_API_KEY="test-key",
        OPENROUTER_CHAT_MODEL="google/gemma-4-31b-it:free",
        OPENROUTER_CHAT_FALLBACK_MODELS="",
    )
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {
        "choices": [{"message": {"role": "assistant", "content": "سلام، چطور کمک کنم؟"}}]
    }

    mock_client = AsyncMock()
    mock_client.post = AsyncMock(return_value=mock_resp)
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=None)

    async def _run():
        with patch("app.assistant.httpx.AsyncClient", return_value=mock_client):
            return await assistant_turn(
                settings,
                AssistantTurnRequest(messages=[ChatMessage(role="user", content="سلام")]),
            )

    out = asyncio.run(_run())
    assert out.content == "سلام، چطور کمک کنم؟"
    assert out.toolCalls == []
    assert out.model == "google/gemma-4-31b-it:free"


def test_assistant_turn_tool_calls_and_failover():
    from app.assistant import assistant_turn
    from app.schemas import AssistantTurnRequest

    settings = Settings(
        OPENROUTER_API_KEY="test-key",
        OPENROUTER_CHAT_MODEL="bad/model:free",
        OPENROUTER_CHAT_FALLBACK_MODELS="google/gemma-4-31b-it:free",
    )
    fail = MagicMock()
    fail.status_code = 429
    fail.text = "rate limited"

    ok = MagicMock()
    ok.status_code = 200
    ok.json.return_value = {
        "choices": [
            {
                "message": {
                    "role": "assistant",
                    "content": "",
                    "tool_calls": [
                        {
                            "id": "tc1",
                            "type": "function",
                            "function": {
                                "name": "search_properties",
                                "arguments": '{"district":"سعادت آباد"}',
                            },
                        }
                    ],
                }
            }
        ]
    }

    mock_client = AsyncMock()
    mock_client.post = AsyncMock(side_effect=[fail, ok])
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=None)

    async def _run():
        with patch("app.assistant.httpx.AsyncClient", return_value=mock_client):
            return await assistant_turn(
                settings,
                AssistantTurnRequest(
                    messages=[ChatMessage(role="user", content="فایل سعادت آباد")],
                    tools=[
                        AssistantToolDef(
                            function={
                                "name": "search_properties",
                                "description": "search",
                                "parameters": {"type": "object"},
                            }
                        )
                    ],
                ),
            )

    out = asyncio.run(_run())
    assert out.model == "google/gemma-4-31b-it:free"
    assert len(out.toolCalls) == 1
    assert out.toolCalls[0].name == "search_properties"


def test_http_assistant_turn_requires_messages():
    client = TestClient(app)
    with patch("app.main.get_settings") as gs:
        gs.return_value = Settings(OPENROUTER_API_KEY="k")
        resp = client.post("/v1/assistant/turn", json={"messages": []})
    assert resp.status_code == 400


def test_http_assistant_turn_requires_key():
    client = TestClient(app)
    with patch("app.main.get_settings") as gs:
        gs.return_value = Settings(OPENROUTER_API_KEY="")
        resp = client.post(
            "/v1/assistant/turn",
            json={"messages": [{"role": "user", "content": "hi"}]},
        )
    assert resp.status_code == 503
