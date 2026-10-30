# AMLAK Match AI sidecar

Lightweight FastAPI service for **M1** Lead↔Property match explain/reorder and embedding via AvalAI.
CRM Go never holds `AVALAI_API_KEY` — only this process does.

## Setup

```bash
cd AI
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# edit .env → set AVALAI_API_KEY
```

## Run

```bash
cd AI
source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8090
```

Health: `GET http://localhost:8090/health`  
Explain: `POST http://localhost:8090/v1/match/explain`  
Embed: `POST http://localhost:8090/v1/embed` — body `{ "texts": ["..."] }` → `{ "vectors": [[...]], "model": "..." }`  
KPI brief: `POST http://localhost:8090/v1/kpi/brief` — body `{ "kpi": {…GET /reports/kpi…}, "locale": "fa" }` → `{ "title", "body", "model", "engine" }`  
Assistant turn: `POST http://localhost:8090/v1/assistant/turn` — body `{ "messages", "tools", "system?" }` → `{ "content", "toolCalls", "model" }` (see `docs/CRM_ASSISTANT.md`)

## Models (AvalAI)

- Embedding: `text-embedding-3-small` (default)
- Chat/Generation: `gpt-4o-mini` (default)

## Wire to CRM Go

In `Backend/.env`:

```env
AI_SERVICE_URL=http://127.0.0.1:8090
MATCH_AI_ENABLED=true
MATCH_AI_TIMEOUT=5s
```

Then call `POST /api/v1/leads/:id/match` with `{ "includeAi": true }`.
On sidecar error/timeout the API returns pure M0 (`engine: rules_v1`).

## Tests

```bash
cd AI
source .venv/bin/activate
python -m pytest tests/ -q
```
