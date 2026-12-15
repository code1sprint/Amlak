from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(_ENV_FILE, ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # AvalAI configuration
    avalai_api_key: str = Field(default="", alias="AVALAI_API_KEY")
    avalai_base_url: str = Field(
        default="https://api.avalai.ir/v1",
        alias="AVALAI_BASE_URL",
    )
    avalai_user_base_url: str = Field(
        default="https://api.avalai.ir/user/v1",
        alias="AVALAI_USER_BASE_URL",
    )
    avalai_embed_model: str = Field(
        default="text-embedding-3-small",
        alias="AVALAI_EMBED_MODEL",
    )

    # Text & Chat models
    avalai_model: str = Field(
        default="deepseek-chat",
        alias="AVALAI_MODEL",
    )
    avalai_fallback_models: str = Field(
        default="qwen3.6-plus,gpt-4o-mini",
        alias="AVALAI_FALLBACK_MODELS",
    )
    avalai_chat_model: str = Field(
        default="deepseek-chat",
        alias="AVALAI_CHAT_MODEL",
    )
    avalai_chat_fallback_models: str = Field(
        default="qwen3.6-plus,gpt-4o-mini",
        alias="AVALAI_CHAT_FALLBACK_MODELS",
    )

    # Server configuration
    ai_host: str = Field(default="0.0.0.0", alias="AI_HOST")
    ai_port: int = Field(default=8090, alias="AI_PORT")
    ai_llm_timeout_sec: float = Field(default=30.0, alias="AI_LLM_TIMEOUT_SEC")
    ai_chat_timeout_sec: float = Field(default=30.0, alias="AI_CHAT_TIMEOUT_SEC")

    @property
    def is_configured(self) -> bool:
        return bool((self.avalai_api_key or "").strip())

    def with_api_key(self, api_key: str | None) -> Settings:
        trimmed = (api_key or "").strip()
        if not trimmed:
            return self
        return self.model_copy(update={"avalai_api_key": trimmed})

    def model_chain(self) -> list[str]:
        models = [self.avalai_model.strip()]
        for part in self.avalai_fallback_models.split(","):
            m = part.strip()
            if m and m not in models:
                models.append(m)
        return [m for m in models if m]

    def chat_model_chain(self) -> list[str]:
        models = [self.avalai_chat_model.strip()]
        for part in self.avalai_chat_fallback_models.split(","):
            m = part.strip()
            if m and m not in models:
                models.append(m)
        return [m for m in models if m]


@lru_cache
def get_settings() -> Settings:
    return Settings()
