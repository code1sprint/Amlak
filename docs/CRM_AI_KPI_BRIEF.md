# Manager morning KPI brief (بریف صبح مدیر)

Last updated: 2026-10-11  
**Status:** P0–P5 shipped in tree (enable with `KPI_BRIEF_ENABLED=true`).

Persian morning brief for **MANAGER / SUPER_ADMIN** only, narrating precomputed `GET /reports/kpi` JSON. Delivery via staff notification inbox (+ Web Push if prefs allow), same stack as `manager.digest`.

## Locked product decisions

| Decision | Choice |
|----------|--------|
| Audience | Active `MANAGER` + `SUPER_ADMIN` only (`ListManagerIDs`) |
| Customers / SMS | Never; SMS stays appointment channel |
| KPI math | Deterministic Go only; LLM writes prose on numbers |
| Fallback | **Template brief from numbers** if AI sidecar/OpenRouter fails (managers still get something) |
| Deep link | `/reports` (KPI surface; digest keeps `/dashboard`) |
| Dedupe | `kpi.brief:{userId}:{yyyy-mm-dd}` (Asia/Tehran calendar day) |
| Event type | `manager.kpi_brief` — new catalog row; **no Notification schema redesign** |
| Quiet hours | Normal delivery window (Sat–Thu 09:00–18:00 Tehran); no bypass (unlike SLA/soon) |
| Schedule | Configurable Asia/Tehran wall clock via `KPI_BRIEF_AFTER_HOUR` / `KPI_BRIEF_AFTER_MINUTE` (default 09:00); Friday off. Independent of `morningDigestDue` |
| Actor | System job; empty `ActorUserID` (no self-notify issue) |
| Scope | Org-wide current Jalali month (`kpi.Get` with manager role, no `consultantId`) |

## Inventory (research)

| Hook | Location | Reuse |
|------|----------|--------|
| KPI JSON | `Backend/internal/kpi` — `Response` / `GET /reports/kpi` | Fetch once per tick for all managers |
| Morning digest | `ProcessMorningDigest` + `StartMorningDigestWorker` | Same schedule helper; separate emit type |
| Managers list | `notification.ManagerSource` / `managerAdapter` | Recipients |
| Emit + prefs + push | `notification.Service.Emit` | Channels via prefs; mute = `off` |
| AI sidecar | `AI/` OpenRouter + `match.Client` HTTP | `POST /v1/kpi/brief`; Go calls with template fallback |
| FE prefs labels | `NOTIFICATION_TYPE_LABELS` | Persian label → Settings toggle |

Out of scope: recomputing medians in LLM, per-consultant briefs, SMTP, FCM, redesign of inbox schema.

## Architecture

```
KPI_BRIEF_AFTER_HOUR:MINUTE+ Tehran (Sat–Thu; Friday off)
  → StartKPIBriefWorker (poll KPI_BRIEF_POLL, default 5m)
  → ProcessKPIBrief
       → ListManagerIDs
       → kpi.Get(org, current Jalali month)  [manager ctx]
       → AI POST /v1/kpi/brief  OR  templateBrief(kpi)
       → Emit manager.kpi_brief per manager
            dedupeKey = kpi.brief:{userId}:{yyyy-mm-dd}
            href = /reports
       → inbox + optional Web Push (prefs + quiet hours)
```

### Schedule env

| Env | Default | Meaning |
|-----|---------|---------|
| `KPI_BRIEF_ENABLED` | `false` | Wire source + worker |
| `KPI_BRIEF_AFTER_HOUR` | `9` | Tehran hour (0–23) |
| `KPI_BRIEF_AFTER_MINUTE` | `0` | Tehran minute (0–59) |
| `KPI_BRIEF_POLL` | `5m` | Worker tick |
| `KPI_BRIEF_TIMEOUT` | `15s` | AI call timeout |

Example test window: `KPI_BRIEF_AFTER_HOUR=17`, `KPI_BRIEF_AFTER_MINUTE=45`, `KPI_BRIEF_POLL=1m`. If already emitted today, delete inbox rows with `dedupeKey` matching `kpi.brief:*:YYYY-MM-DD` (Tehran date) then restart API.

AI sidecar never sees secrets beyond the KPI payload. CRM Go never holds `OPENROUTER_API_KEY`.

### Payload contracts

**AI request** `POST /v1/kpi/brief`:

```json
{
  "kpi": { /* subset of reports/kpi Response */ },
  "locale": "fa"
}
```

**AI response**:

```json
{
  "title": "بریف صبح هوش مصنوعی — …",
  "body": "۲–۴ جمله فارسی… (با ذکر «هوش مصنوعی» اگر در title نبود)",
  "model": "…",
  "engine": "llm_v1"
}
```

Title ≤ ~80 chars, body ≤ ~280 chars (inbox-friendly; truncate defensively in Go).

Copy rule: title/body must read as a short manager morning brief (not a raw metric dump). Template fallback and the AI prompt both require the phrase **هوش مصنوعی** in title or body so the channel is visibly AI-assisted.

## Phases

### P0 — Plan + inventory

- [x] This document
- Acceptance: architecture, phases, tests, enablement, fallback choice documented

### P1 — AI endpoint

- [x] `AI/app/brief.py` + schemas + `POST /v1/kpi/brief`
- [x] Same OpenRouter model chain as match explain
- [x] Unit tests: fixture KPI → parse/normalize; no live OpenRouter in CI
- Acceptance: `pytest` green; endpoint returns title/body JSON shape
- **Test:** `cd AI && .venv/bin/python -m pytest tests/test_brief.py tests/test_merge.py -q` → **10 passed**

### P2 — Go: fetch KPI + brief + emit

- [x] Event `ManagerKPIBrief` + type `manager.kpi_brief` in `AllTypes`
- [x] Template fallback builder (Persian, from key fields)
- [x] `match.Client.KPIBrief` → sidecar
- [x] `KPIBriefSource` + `SetKPIBrief*` / `ProcessKPIBrief` on notification service
- [x] Bootstrap adapter: org KPI via `requestctx` manager role
- Acceptance: unit tests for event dedupeKey, template non-empty, AI client decode + fallback path
- **Test:** `cd Backend && go test ./internal/notification/ ./internal/match/ -count=1` → **ok**

### P3 — Worker + bootstrap

- [x] `StartKPIBriefWorker` (same interval pattern as digest)
- [x] Gate: `KPI_BRIEF_ENABLED` (default false)
- [x] Wire cancel in App shutdown
- [x] Env examples (`Backend/.env.example`)
- Acceptance: worker no-ops when source unset / before 09:00 / Friday; emits when due
- **Test:** `go test ./internal/notification/ -run KPIBrief -count=1` + `go build ./cmd/api/` → **ok**

### P4 — Prefs surface (minimal)

- [x] FE: `manager.kpi_brief` in type union + `NOTIFICATION_TYPE_LABELS`
- Acceptance: Settings → اعلان‌ها shows mute/channel for the new type (existing form iterates labels)

### P5 — Docs + smoke checklist

- [x] Update `NOTIFICATIONS_PHASED_PLAN.md` event catalog + What shipped
- [x] Pointer in `CRM_LLM_AI.md` + `CRM_MATCHING.md` AI sidecar row
- [x] Manual checklist below
- **Test:** checklist + `pytest` + focused `go test`

## Acceptance criteria (end-to-end)

1. After 09:00 Tehran on a non-Friday, with `KPI_BRIEF_ENABLED=true`, each active manager gets **at most one** inbox row per Tehran day (`dedupeKey`).
2. Body is Persian narrative; numbers match KPI (LLM does not invent metrics).
3. If AI is down, template brief is still emitted.
4. Consultants / customers never receive this type.
5. Muting `manager.kpi_brief` in prefs stops in-app/push for that user.
6. Quiet hours apply (no bypass).

## Manual checklist (P5)

1. Start AI: `cd AI && uvicorn app.main:app --host 0.0.0.0 --port 8090` with `OPENROUTER_API_KEY`.
2. Backend `.env`: `AI_SERVICE_URL=http://127.0.0.1:8090`, `KPI_BRIEF_ENABLED=true`, `KPI_BRIEF_TIMEOUT=15s`.
3. Restart API; wait until ≥09:00 Tehran (or use unit tests with injected clock).
4. Login as MANAGER → `/notifications` → row «بریف صبح هوش مصنوعی» (or similar) shows Persian body containing «هوش مصنوعی» → «مشاهده گزارش‌ها» → `/reports` banner repeats the brief.
5. Confirm second poll same day does not duplicate (dedupe).
6. Stop AI → still receive template brief next day (or clear dedupe / new day).
7. Prefs → set type to off → no new row.
8. Consultant login → no brief.

## Local enablement

```bash
# AI sidecar
cd AI && source .venv/bin/activate
# OPENROUTER_API_KEY in AI/.env
uvicorn app.main:app --host 0.0.0.0 --port 8090

# CRM Go (Backend/.env)
AI_SERVICE_URL=http://127.0.0.1:8090
KPI_BRIEF_ENABLED=true
KPI_BRIEF_TIMEOUT=15s
```

Worker starts with other notification workers in bootstrap; no Redis. Without `AI_SERVICE_URL`, template-only briefs still work when enabled.

## Gaps / follow-ups

- No per-manager personal KPI brief (org only).
- Long LLM latency: Go timeout → template; not retried until next day (dedupe).
- Existing prefs rows created before this type get `manager.kpi_brief` defaulted on next `normalizePrefs` read.

## UI note (brief body)

Narrative lives in notification `body` (not Meta). Inbox shows full body; bell peeks 2 lines and opens `/notifications` for this type. `/reports` shows the latest `manager.kpi_brief` body as a banner so deep-link / push click is not a dead end.
