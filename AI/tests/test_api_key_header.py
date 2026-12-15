from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.settings import get_settings


def test_header_overrides_empty_env_key(monkeypatch):
    monkeypatch.setenv("AVALAI_API_KEY", "")
    get_settings.cache_clear()
    client = TestClient(app)

    mock_resp = AsyncMock(return_value=([], "text-embedding-3-small"))
    with patch("app.main.embed_texts", new=mock_resp) as mocked:
        res = client.post(
            "/v1/embed",
            json={"texts": ["hello"]},
            headers={"X-Avalai-Api-Key": "sk-panel-1234"},
        )
        assert res.status_code == 200
        called_settings = mocked.call_args.args[0]
        assert called_settings.avalai_api_key == "sk-panel-1234"


def test_missing_header_and_empty_env_returns_503(monkeypatch):
    monkeypatch.setenv("AVALAI_API_KEY", "")
    get_settings.cache_clear()
    client = TestClient(app)
    res = client.post("/v1/embed", json={"texts": ["hello"]})
    assert res.status_code == 503


def test_usage_cache_isolated_by_api_key():
    from app.usage import _CACHE, _cache_key_for

    _CACHE.clear()
    k1 = _cache_key_for("avalai:credit", "sk-key-one")
    k2 = _cache_key_for("avalai:credit", "sk-key-two")
    assert k1 != k2
