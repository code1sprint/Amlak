# AI Panel API Key Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow `SUPER_ADMIN` to configure, update, and clear `AVALAI_API_KEY` from `/admin/ai-usage`, persisting it in MongoDB and forwarding it to all AI sidecar calls with `.env` fallback.

**Architecture:** `Backend` stores the singleton `ai_settings` document in MongoDB (`ai_settings` collection) and resolves the effective key (`panel DB || env`). All 4 Go HTTP clients calling `AI_SERVICE_URL` (`aiusage`, `assistant`, `match`, `activity`) attach `X-Avalai-Api-Key` per request, and the stateless FastAPI `AI` sidecar uses that header when present or falls back to its own `AVALAI_API_KEY` env var.

**Tech Stack:** Python 3 / FastAPI / pytest (`AI/`), Go / Echo / MongoDB (`Backend/`), Next.js App Router / React / TypeScript (`Frontend/`)

**Spec:** [2026-12-15-ai-panel-api-key-design.md](file:///home/soheil/My/NextJs/AMLAK/docs/superpowers/specs/2026-12-15-ai-panel-api-key-design.md)

## Global Constraints

- Only `AVALAI_API_KEY` is configurable from the panel (no model or base URL changes).
- `AI/` sidecar remains stateless with no database connection.
- `GET` and `PUT` settings endpoints are strictly `SUPER_ADMIN`-only.
- Full `apiKey` is never returned in `GET` responses; only `apiKeyConfigured`, `apiKeyMasked` (`••••` + last 4 chars), and `apiKeyFromPanel`.
- Empty/omitted `apiKey` on `PUT` preserves the existing DB key; `clearApiKey: true` clears the DB key so `.env` fallback applies.

## Review Focus

- **Uvicorn multi-worker consistency:** `AI/Dockerfile` runs `--workers 2`; per-request `X-Avalai-Api-Key` header ensures both workers always use the latest key without restart.
- **Usage cache poisoning across key changes:** `AI/app/usage.py` caches credit/summary/transactions in `_CACHE`; cache keys must include a hash of the active API key so switching keys doesn't serve old data.
- **Authorization bypass:** Non-`SUPER_ADMIN` users must receive `403` on `GET`/`PUT /api/v1/admin/ai-usage/settings` in Backend even if they craft direct API calls.
- **Secret preservation on partial update:** Sending `PUT` with `apiKey: ""` or `apiKey: null` without `clearApiKey: true` must not wipe an existing DB key.
- **Fallback when `mongoDB == nil` or no DB key:** `ResolveAPIKey` and `AI` sidecar must gracefully fall back to `.env` when `ai_settings` has no `apiKey`.

---

### Task 1: AI Sidecar — `X-Avalai-Api-Key` Header Override & Usage Cache Isolation

**Files:**
- Modify: `AI/app/settings.py:59-78`
- Modify: `AI/app/main.py:46-220`
- Modify: `AI/app/usage.py:20-210`
- Create: `AI/tests/test_api_key_header.py`

**Interfaces:**
- Produces: HTTP header contract `X-Avalai-Api-Key` accepted on all `/v1/*` endpoints in `AI/app/main.py`; `Settings.with_api_key(api_key: str | None) -> Settings`.

- [ ] **Step 1: Write the failing tests in `AI/tests/test_api_key_header.py`**

```python
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch
from app.main import app
from app.settings import Settings, get_settings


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


def test_usage_cache_isolated_by_api_key(monkeypatch):
    from app.usage import _CACHE, _cache_key_for
    _CACHE.clear()
    k1 = _cache_key_for("avalai:credit", "sk-key-one")
    k2 = _cache_key_for("avalai:credit", "sk-key-two")
    assert k1 != k2
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd AI && .venv/bin/pytest tests/test_api_key_header.py -v`
Expected: FAIL (`503` on first test, `ImportError` on `_cache_key_for`).

- [ ] **Step 3: Implement `with_api_key` in `AI/app/settings.py`, `effective_settings` dependency in `AI/app/main.py`, and `_cache_key_for` in `AI/app/usage.py`**

- In `AI/app/settings.py`: add `def with_api_key(self, api_key: str | None) -> Settings:` returning `self.model_copy(update={"avalai_api_key": trimmed})` when `trimmed := (api_key or "").strip()` is non-empty, else `self`.
- In `AI/app/main.py`: add `def effective_settings(x_avalai_api_key: str | None = Header(default=None, alias="X-Avalai-Api-Key")) -> Settings: return get_settings().with_api_key(x_avalai_api_key)` and inject `s: Settings = Depends(effective_settings)` into all `/v1/*` routes (also check `s.is_configured` on `/v1/activity/pre-call-briefing` if missing, or keep consistent).
- In `AI/app/usage.py`: add `def _cache_key_for(prefix: str, api_key: str) -> str:` using `hashlib.sha256(api_key.strip().encode("utf-8")).hexdigest()[:12]` and use it in `get_avalai_credit`, `get_avalai_summary`, and `get_avalai_transactions`.

- [ ] **Step 4: Run AI tests to verify they pass**

Run: `cd AI && .venv/bin/pytest tests/test_api_key_header.py tests/test_usage.py tests/test_embed.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add AI/app/settings.py AI/app/main.py AI/app/usage.py AI/tests/test_api_key_header.py
git commit -m "feat(ai): support per-request X-Avalai-Api-Key header override"
```

---

### Task 2: Backend `aiusage` — Settings Repository, Service & `SUPER_ADMIN` Handlers

**Files:**
- Create: `Backend/internal/aiusage/settings.go`
- Modify: `Backend/internal/aiusage/service.go`
- Modify: `Backend/internal/aiusage/handler.go`
- Modify: `Backend/internal/aiusage/service_test.go`

**Interfaces:**
- Produces:
  - `type SettingsRepository interface { Get(ctx context.Context) (*Settings, error); Upsert(ctx context.Context, s *Settings) error }`
  - `NewMongoSettingsRepository(db *mongo.Database) SettingsRepository`
  - `Service.GetSettings(ctx context.Context) (*SettingsResponse, error)`
  - `Service.UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error)`
  - `Service.ResolveAPIKey(ctx context.Context) string`
  - `Handler.GetSettings(c echo.Context) error`
  - `Handler.UpdateSettings(c echo.Context) error`

- [ ] **Step 1: Write the failing unit tests in `Backend/internal/aiusage/service_test.go`**

Add tests covering:
1. `TestService_GetSettings_RequiresSuperAdmin`: non-`SUPER_ADMIN` gets `403`.
2. `TestService_UpdateSettings_SetAndPreserveAndClear`:
   - `SUPER_ADMIN` sets `apiKey: "sk-12345678"` -> `APIKeyConfigured: true`, `APIKeyFromPanel: true`, `APIKeyMasked: "••••5678"`.
   - `PUT` with empty/nil `apiKey` preserves `"sk-12345678"`.
   - `PUT` with `clearApiKey: true` clears DB key and falls back to `envAPIKey` (`APIKeyFromPanel: false`).
3. `TestService_ResolveAPIKey`: returns DB key if present, else `envAPIKey`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd Backend && go test ./internal/aiusage/... -v`
Expected: FAIL (undefined symbols `SettingsRepository`, `GetSettings`, `UpdateSettings`, `ResolveAPIKey`).

- [ ] **Step 3: Implement `Backend/internal/aiusage/settings.go`, update `service.go` and `handler.go`**

- `settings.go`: define `Settings`, `UpdateSettingsRequest`, `SettingsResponse`, `MaskAPIKey(key string) string`, and `MongoSettingsRepository` on collection `"ai_settings"` (singleton `key: "default"`).
- `service.go`: update `NewService(client *Client, repo SettingsRepository, envAPIKey string) Service` (or keep backward-compatible `NewServiceWithSettings` if needed — better: update `NewService` and its 1 call site in `bootstrap/app.go` and tests in `service_test.go`). Enforce `requestctx.UserRole(ctx) == user.RoleSuperAdmin` in `GetSettings` and `UpdateSettings`. `ResolveAPIKey(ctx)` returns DB key if `repo != nil` and non-empty, else `s.envAPIKey`.
- `handler.go`: add `GetSettings` (`GET`) and `UpdateSettings` (`PUT` binding `UpdateSettingsRequest`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd Backend && go test ./internal/aiusage/... -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add Backend/internal/aiusage/
git commit -m "feat(backend): add ai_settings persistence and SUPER_ADMIN settings API"
```

---

### Task 3: Backend — Forward `X-Avalai-Api-Key` from All 4 AI Clients & Wire Routes

**Files:**
- Modify: `Backend/internal/aiusage/client.go`
- Modify: `Backend/internal/assistant/ai_client.go`
- Modify: `Backend/internal/match/ai_client.go`
- Modify: `Backend/internal/activity/ai_client.go`
- Modify: `Backend/pkg/config/config.go`
- Modify: `Backend/cmd/api/bootstrap/app.go`
- Modify: `Backend/cmd/api/bootstrap/routes.go`
- Modify: `Backend/internal/aiusage/service_test.go`

**Interfaces:**
- Consumes: `aiUsageService.ResolveAPIKey(ctx context.Context) string` from Task 2.
- Produces: `SetAPIKeyResolver(fn func(context.Context) string)` on `aiusage.Client`, `assistant.HTTPClient`, `match.Client`, and `activity.HTTPAIClient`; routes `GET /api/v1/admin/ai-usage/settings` and `PUT /api/v1/admin/ai-usage/settings`.

- [ ] **Step 1: Write failing test in `Backend/internal/aiusage/service_test.go`**

Add `TestClient_SendsAPIKeyHeaderWhenResolverSet` using `httptest.NewServer` verifying `r.Header.Get("X-Avalai-Api-Key") == "sk-panel-test"` when `client.SetAPIKeyResolver(...)` is configured.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd Backend && go test ./internal/aiusage/... -run TestClient_SendsAPIKeyHeaderWhenResolverSet -v`
Expected: FAIL (`client.SetAPIKeyResolver` undefined).

- [ ] **Step 3: Add `SetAPIKeyResolver` to all 4 AI clients, add `AvalaiAPIKey` to `cfg.AI`, and wire in `app.go` & `routes.go`**

- In each of the 4 clients (`aiusage.Client`, `assistant.HTTPClient`, `match.Client`, `activity.HTTPAIClient`), add `apiKeyFn func(context.Context) string` + `SetAPIKeyResolver(fn func(context.Context) string)` and set `req.Header.Set("X-Avalai-Api-Key", key)` when `c.apiKeyFn != nil` and `key := strings.TrimSpace(c.apiKeyFn(req.Context())); key != ""`.
- In `Backend/pkg/config/config.go`: add `AvalaiAPIKey string` to `AI` struct and load `strings.TrimSpace(os.Getenv("AVALAI_API_KEY"))`.
- In `Backend/cmd/api/bootstrap/app.go`: create `aiSettingsRepo := aiusage.NewMongoSettingsRepository(mongoDB)` (when `mongoDB != nil`), pass to `aiusage.NewService(aiUsageClient, aiSettingsRepo, cfg.AI.AvalaiAPIKey)`, and call `SetAPIKeyResolver(aiUsageService.ResolveAPIKey)` on `aiUsageClient`, `asstAI`, `matchAIClient`, and `activityAIClient`.
- In `Backend/cmd/api/bootstrap/routes.go`: under `adminAIUsage := protected.Group("/admin/ai-usage")`, register `GET("/settings", a.AIUsageHandler.GetSettings)` and `PUT("/settings", a.AIUsageHandler.UpdateSettings)`.

- [ ] **Step 4: Run Backend tests**

Run: `cd Backend && go test ./internal/aiusage/... ./internal/assistant/... ./internal/match/... ./internal/activity/... -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add Backend/
git commit -m "feat(backend): forward panel AI API key to sidecar and register settings routes"
```

---

### Task 4: Frontend — AI API Key Management Card in `/admin/ai-usage`

**Files:**
- Modify: `Frontend/src/services/ai-usage-service.ts`
- Create: `Frontend/src/components/admin/ai-api-key-card.tsx`
- Modify: `Frontend/src/app/(dashboard)/admin/ai-usage/page.tsx`

**Interfaces:**
- Consumes: `GET /api/v1/admin/ai-usage/settings` and `PUT /api/v1/admin/ai-usage/settings` from Task 3.
- Produces: `AISettings`, `UpdateAISettingsPayload`, `getAISettings()`, `updateAISettings(payload)` in `ai-usage-service.ts`, and `<AIApiKeyCard onUpdated={...} />` rendered in `/admin/ai-usage`.

- [ ] **Step 1: Add types and API functions in `Frontend/src/services/ai-usage-service.ts`**

Add `AISettings` (`apiKeyConfigured`, `apiKeyMasked?`, `apiKeyFromPanel`), `UpdateAISettingsPayload` (`apiKey?`, `clearApiKey?`), `getAISettings()`, and `updateAISettings(payload)`.

- [ ] **Step 2: Create `Frontend/src/components/admin/ai-api-key-card.tsx`**

Implement a clean RTL card using existing `@/components/ui/*` (`Card`, `Input`, `Button`, `Badge`, `Label`) and `lucide-react` (`KeyRound`, `Eye`, `EyeOff`, `Trash2`, `Save`):
- Loads `getAISettings()` on mount.
- Shows status badge: `تنظیم‌شده از پنل` (when `apiKeyFromPanel`), `تنظیم‌شده از env` (when `apiKeyConfigured && !apiKeyFromPanel`), or `تنظیم‌نشده` (destructive/amber).
- Displays `apiKeyMasked` (`••••abcd`, `dir="ltr"`) when configured.
- Password input (`dir="ltr"`, placeholder `sk-...`) with eye toggle, Save button (`ذخیره کلید`), and Clear panel key button (`حذف کلید پنل`) visible when `apiKeyFromPanel` is true.
- Shows toast feedback and calls `onUpdated?.()` after save/clear.

- [ ] **Step 3: Mount `<AIApiKeyCard onUpdated={() => fetchData(true)} />` in `Frontend/src/app/(dashboard)/admin/ai-usage/page.tsx`**

Place it cleanly near the top of the page (below `PageHeader` / alert banner) so `SUPER_ADMIN` can immediately see and configure the API key even when credit/summary calls fail due to missing key.

- [ ] **Step 4: Run Frontend typecheck & lint**

Run: `cd Frontend && npx tsc --noEmit`
Expected: PASS (0 errors).

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/services/ai-usage-service.ts Frontend/src/components/admin/ai-api-key-card.tsx Frontend/src/app/\(dashboard\)/admin/ai-usage/page.tsx
git commit -m "feat(frontend): add AI API key management card to /admin/ai-usage"
```
