from __future__ import annotations

import logging

import httpx

from app.settings import Settings

log = logging.getLogger("amlak.ai.embed")

DEFAULT_EMBED_MODEL = "nvidia/nemotron-3-embed-1b:free"


async def embed_texts(settings: Settings, texts: list[str]) -> tuple[list[list[float]], str]:
    key = (settings.openrouter_api_key or "").strip()
    if not key:
        raise RuntimeError("OPENROUTER_API_KEY is not configured")
    if not texts:
        return [], settings.openrouter_embed_model

    model = settings.openrouter_embed_model or DEFAULT_EMBED_MODEL
    timeout = max(settings.ai_llm_timeout_sec, 20.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            f"{settings.openrouter_base_url.rstrip('/')}/embeddings",
            headers={
                "Authorization": f"Bearer {key}",
                "Content-Type": "application/json",
                "HTTP-Referer": settings.openrouter_site_url,
                "X-Title": settings.openrouter_app_name,
            },
            json={
                "model": model,
                "input": texts,
                "encoding_format": "float",
            },
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"OpenRouter embeddings HTTP {resp.status_code}: {resp.text[:400]}")
        data = resp.json()
        items = data.get("data") or []
        # OpenAI-style: each item has index + embedding
        by_index: dict[int, list[float]] = {}
        for item in items:
            if not isinstance(item, dict):
                continue
            idx = int(item.get("index", len(by_index)))
            emb = item.get("embedding")
            if isinstance(emb, list):
                by_index[idx] = [float(x) for x in emb]
        vectors: list[list[float]] = []
        for i in range(len(texts)):
            if i not in by_index:
                raise RuntimeError(f"missing embedding for index {i}")
            vectors.append(by_index[i])
        used_model = str(data.get("model") or model)
        return vectors, used_model
