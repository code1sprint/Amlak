from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.embed import embed_texts
from app.main import app
from app.settings import Settings


def test_embed_texts_requires_key():
    s = Settings(AVALAI_API_KEY="")
    object.__setattr__(s, "avalai_api_key", "")

    with pytest.raises(RuntimeError, match="AVALAI_API_KEY is not configured"):
        asyncio.run(embed_texts(s, ["متن نمونه"]))


def test_embed_texts_empty_list():
    s = Settings(AVALAI_API_KEY="test-key", AVALAI_EMBED_MODEL="text-embedding-3-small")
    vectors, model = asyncio.run(embed_texts(s, []))
    assert vectors == []
    assert model == "text-embedding-3-small"


def test_embed_texts_success():
    s = Settings(
        AVALAI_API_KEY="test-key",
        AVALAI_BASE_URL="https://api.avalai.ir/v1",
        AVALAI_EMBED_MODEL="text-embedding-3-small",
    )

    mock_item_0 = MagicMock()
    mock_item_0.index = 0
    mock_item_0.embedding = [0.1, 0.2, 0.3]

    mock_item_1 = MagicMock()
    mock_item_1.index = 1
    mock_item_1.embedding = [0.4, 0.5, 0.6]

    mock_response = MagicMock()
    # Out of order to verify sorting by index
    mock_response.data = [mock_item_1, mock_item_0]
    mock_response.model = "text-embedding-3-small"

    mock_client = AsyncMock()
    mock_client.embeddings.create = AsyncMock(return_value=mock_response)

    with patch("app.embed.AsyncOpenAI", return_value=mock_client):
        vectors, model = asyncio.run(embed_texts(s, ["متن اول", "متن دوم"]))

    assert len(vectors) == 2
    assert vectors[0] == [0.1, 0.2, 0.3]
    assert vectors[1] == [0.4, 0.5, 0.6]
    assert model == "text-embedding-3-small"


def test_http_embed_endpoint():
    client = TestClient(app)
    s = Settings(AVALAI_API_KEY="test-key", AVALAI_EMBED_MODEL="text-embedding-3-small")

    with patch("app.main.get_settings", return_value=s):
        with patch("app.main.embed_texts", new_callable=AsyncMock) as mock_embed:
            mock_embed.return_value = ([[0.1, 0.2], [0.3, 0.4]], "text-embedding-3-small")
            resp = client.post("/v1/embed", json={"texts": ["یک", "دو"]})

    assert resp.status_code == 200
    data = resp.json()
    assert data["model"] == "text-embedding-3-small"
    assert len(data["vectors"]) == 2
    assert data["vectors"][0] == [0.1, 0.2]


def test_http_embed_max_texts_limit():
    client = TestClient(app)
    s = Settings(AVALAI_API_KEY="test-key")

    with patch("app.main.get_settings", return_value=s):
        resp = client.post("/v1/embed", json={"texts": [f"t{i}" for i in range(33)]})

    assert resp.status_code == 400
    assert "too many texts" in resp.json()["detail"]


def test_http_embed_unconfigured_key():
    client = TestClient(app)
    s = Settings(AVALAI_API_KEY="")
    object.__setattr__(s, "avalai_api_key", "")

    with patch("app.main.get_settings", return_value=s):
        resp = client.post("/v1/embed", json={"texts": ["تست"]})

    assert resp.status_code == 503
