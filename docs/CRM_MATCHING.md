# Smart Lead ↔ Property Matching

Hybrid matching for AMLAK CRM. Suggestions are **drafts only** — never auto-written. Consultants confirm via existing `PUT /api/v1/leads/:id` with `matchedPropertyIds`.

Related: [CRM_LLM_AI.md](./CRM_LLM_AI.md) (AI opportunities; M1+ OpenRouter explain).

## Locked principles

| Rule | Detail |
|------|--------|
| Source of truth | `Lead.matchedPropertyIds` — no new schema for M0/M1 |
| No auto-write | `POST .../match` returns candidates; save only after UI confirm |
| Hybrid | Hard filter + score in Go; LLM explain/reorder (M1); area soft (M2); embed bonus (M3) |
| RBAC | Suggest: `LEADS:VIEW` + can view that lead + `PROPERTIES:VIEW`. Confirm: `LEADS:UPDATE` + `CanManageLead` |
| Staff only | Never notify customers about matches |

## API contract (M0)

### `POST /api/v1/leads/:id/match`

Suggest properties for a lead. **Does not write** the database.

**Auth:** Bearer JWT · middleware `LEADS:VIEW` · service checks lead ownership view + `PROPERTIES:VIEW`.

**Body (optional):**

```json
{
  "limit": 20,
  "priceTolerancePct": 15,
  "includeReserved": false,
  "includeAi": true
}
```

| Field | Default | Notes |
|-------|---------|--------|
| `limit` | 20 | Max candidates returned after scoring (1–50) |
| `priceTolerancePct` | 15 | Soft band around budget/rent/mortgage for hard filter |
| `includeReserved` | false | When false, only `status=AVAILABLE` |
| `includeAi` | env `MATCH_AI_ENABLED` when omitted | When true and `AI_SERVICE_URL` is set, call AI sidecar after rules score |

**Response:**

```json
{
  "leadId": "...",
  "criteria": {
    "intent": "BUY",
    "dealTypes": ["SALE", "PRE_SALE"],
    "propertyTypes": ["APARTMENT"],
    "preferredAreas": ["سعادت‌آباد"],
    "budgetMin": 10000000000,
    "budgetMax": 15000000000,
    "mortgageMax": null,
    "rentMax": null,
    "areaMin": 90,
    "areaMax": 140,
    "roomsMin": 2,
    "priceTolerancePct": 15,
    "statuses": ["AVAILABLE"]
  },
  "candidates": [
    {
      "propertyId": "...",
      "code": "P-0012",
      "title": "...",
      "dealType": "SALE",
      "status": "AVAILABLE",
      "price": 12000000000,
      "mortgage": 0,
      "rent": 0,
      "district": "سعادت‌آباد",
      "city": "تهران",
      "area": 120,
      "rooms": 3,
      "hasImages": true,
      "score": 78,
      "reasons": ["محله مطابق", "بودجه داخل بازه", "نوع آپارتمان"]
    }
  ],
  "meta": {
    "scanned": 40,
    "returned": 12,
    "engine": "rules_v1"
  }
}
```

With successful M1 explain: `engine` becomes `rules_v1+llm`, candidates may be reordered, `reasons`/`cautions` may be LLM-written, and `meta.aiLatencyMs` is set. On sidecar error/timeout the response stays `engine: rules_v1` (HTTP 200).

Confirm path (unchanged): `PUT /api/v1/leads/:id` with `{ "matchedPropertyIds": ["...", "..."] }`.

### Meta fields (phase roadmap)

| Field | Phase |
|-------|--------|
| `scanned`, `returned`, `engine` | M0 (`rules_v1`) / M1 (`rules_v1+llm`) |
| `aiLatencyMs` | M1 when sidecar call succeeds |
| `embedBonusApplied` | M3 when cosine soft-bonus applied to ≥1 hard-filtered candidate |
| `rejectCounts` | Empty result: first-failure tallies |
| `budgetScaleIssue` | BUY budget below `MinBuyBudgetToman` (legacy typo warning) |
| `nearMisses` | Empty result when type/rooms/size dominate (≤3 samples) |

## AI sidecar (M1)

- Service: `AI/` FastAPI — `POST /v1/match/explain`
- Env on AI only: `OPENROUTER_API_KEY` (never on CRM Go)
- Models: `qwen/qwen3.8-27b:free` → `google/gemma-4-31b-it:free` → `nvidia/nemotron-3-super-120b-a12b:free`
- CRM Go env: `AI_SERVICE_URL`, `MATCH_AI_ENABLED`, `MATCH_AI_TIMEOUT` (default `5s`)
- Hard rule: LLM may only reorder/annotate the hard-filtered ID set; new IDs are dropped; missing IDs are appended from M0 order

### Run AI service

```bash
cd AI && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && cp .env.example .env
# set OPENROUTER_API_KEY in .env
uvicorn app.main:app --host 0.0.0.0 --port 8090
```

See `AI/README.md`.

## Hard filter (M0)

| Lead | Property | Rule |
|------|----------|------|
| `intent=BUY` | `dealType ∈ {SALE, PRE_SALE}` | Hard |
| `intent=RENT` | `dealType=RENT` | Hard |
| `propertyTypes[]` | `propertyType` | If non-empty: must be in list (`VILLA` also matches legacy `HOUSE`) |
| `budgetMin` / `budgetMax` | `price` | BUY; band ±`priceTolerancePct` on min/max; **`price <= 0` always rejected** |
| `mortgageMax` / `rentMax` | `mortgage` / `rent` | RENT; ceiling +tolerance |
| `preferredAreas[]` | `district` then `city` | Normalized trim; OR across areas; **M2 expands via synonym groups** before filter |
| `areaMin` / `areaMax` | `area` | If set |
| `roomsMin` | `rooms` | `rooms >= roomsMin` |
| — | `status` | Default `AVAILABLE`; optional +`RESERVED` |

Lead with no area/budget/preferredAreas: still filters by intent↔dealType + status (+ propertyTypes if any); scores tend to be lower.

### BUY budget scale (write validation)

Iranian listing prices are stored in **تومان**. On lead create/update, BUY `budgetMin` / `budgetMax` below **10_000_000** (۱۰ میلیون تومان) are rejected as typo-scale (e.g. `budgetMax=15` meant ۱۵ میلیارد). Constant: `lead.MinBuyBudgetToman`. Match responses may still set `meta.budgetScaleIssue` for legacy rows that predate this check.

### Empty-state diagnostics

When `candidates` is empty, `meta.rejectCounts` tallies first-failure reasons over a diagnostic scan. If `type` / `rooms` / `size` dominate, `meta.nearMisses` (≤3) may list same-area properties that would pass after relaxing that criterion — UI hint only; hard filter stays strict.

## Area synonyms (M2)

- Dictionary: `Backend/internal/match/area_synonyms.json` (embedded at build time).
- Before Mongo hard filter + in-memory `PassesHardFilter`, `preferredAreas` are expanded to the full mutual synonym group.
- Response `criteria.preferredAreas` = lead originals; `criteria.expandedAreas` = filter input.
- Score reasons: `محله مطابق` (exact) vs `محله هم‌معنی` (synonym-only).
- **Does not** relax budget, intent, property type, rooms, or status.

### Notes → areas extract (follow-up, not shipped)

LLM extraction of areas from `Lead.notes` is **out of M2 runtime**: would require human-in-the-loop confirmation in UI before those labels enter the filter. Ship dictionary path only for now; do not auto-inject notes-derived areas.

## Score (M0, 0–100)

| Signal | Points |
|--------|--------|
| Exact area match (preferredAreas vs district/city) | 30 |
| Budget/rent/mortgage inside exact lead band | 25 |
| Budget/rent/mortgage outside exact band but within tolerance | 10 |
| Property type in lead.propertyTypes (or lead types empty) | 20 |
| Area + rooms fit (when criteria set) | 15 |
| Has at least one image | 5 |
| Freshness from `updatedAt` (recent → full 5) | 5 |

Sort by score descending; return top `limit`. Reasons are fixed Persian strings from rules (no LLM in M0).

## Phase checklist

| Phase | Deliverable | Status |
|-------|-------------|--------|
| **M0** | Docs + `internal/match` + `POST .../match` + UI suggest/confirm + unit tests | ✅ Done |
| **M1** | AI sidecar explain/reorder; Go optional call; fallback to M0 | ✅ Done |
| **M2** | Area synonym expand (dictionary); notes→areas HITL deferred | ✅ Done |
| **M3** | Nemotron embed bonus after hard filter | ✅ Done |

Each phase is Done only when its **implementation + Test matrix rows** for that phase are green.

## Test matrix

| ID | Scenario | Expectation | Phase | Status |
|----|----------|-------------|-------|--------|
| T-M0-01 | BUY lead ↔ SALE/PRE_SALE property | Candidate included | M0 | Unit |
| T-M0-02 | BUY lead must not return RENT | Hard exclude | M0 | Unit |
| T-M0-03 | Price inside exact budget | Score budget = 25 | M0 | Unit |
| T-M0-04 | Price outside exact band, within ±15% | Passes filter; budget score = 10 | M0 | Unit |
| T-M0-05 | Price beyond ±15% | Hard exclude | M0 | Unit |
| T-M0-06 | Multiple preferredAreas; one matches district/city | Included; area reason | M0 | Unit |
| T-M0-07 | roomsMin / areaMin fail | Hard exclude | M0 | Unit |
| T-M0-08 | status=SOLD with default statuses | Hard exclude | M0 | Unit |
| T-M0-09 | Lead with no area/budget | AVAILABLE same dealTypes still candidates; lower score | M0 | Unit |
| T-M0-10 | Intent → dealTypes mapping | BUY→SALE+PRE_SALE; RENT→RENT | M0 | Unit |
| T-M0-11 | UI: پیشنهاد فایل → select → save | `matchedPropertyIds` updated; no auto-write | M0 | Manual |
| T-M0-12 | Non-owner consultant | 403 / no match UI | M0 | Manual |
| T-M0-13 | Latency on small seed inventory | p50 ≲ 1s without AI | M0 | Manual |
| **Acceptance M0** | Hard cases 100% on fixture; budget/area ≥90% vs golden labels; happy-path RBAC OK | — | M0 | Checklist |
| T-M1-01 | `includeAi` true vs false | Same propertyId set after hard filter | M1 | Unit (`TestSuggest_ABIncludeAiSameIDSet`) |
| T-M1-02 | Manual reasons quality (Top5, 0–2 scale) | Mean ≥ 1.5 | M1 | Manual checklist |
| T-M1-03 | Sidecar down / bad key / timeout | HTTP 200, `engine=rules_v1` | M1 | Unit (`TestSuggest_AIFailureFallsBackToRules`, HTTP timeout) |
| **Acceptance M1** | Zero hard-filter violations; fallback always; usable reasons | — | M1 | Checklist |

### M1 acceptance criteria (summary)

- Hard-filter ID set unchanged when `includeAi` toggles (unit)  
- Sidecar failure/timeout → `engine=rules_v1`, candidates still returned  
- Manual: sample Top5 reasons mean ≥ 1.5 / 2 (no invented districts)
| T-M2-01 | Synonym areas expand recall | Linked districts appear | M2 | Unit (`TestM2_SynonymRecall_*`, recall rate) |
| T-M2-02 | Synonym must not leak budget/intent | Hard exclude still holds | M2 | Unit (`TestM2_SynonymMustNotLeak*`) |
| T-M2-03 | M0 regression suite | Still green | M2 | Unit (`go test ./internal/match/`) |
| **Acceptance M2** | Synonym recall ≥80%; hard leak = 0; M0 green | — | M2 | Checklist |

### M2 acceptance criteria (summary)

- Synonym recall on labeled pairs ≥ **80%** (unit)  
- Budget/intent leak on synonym fixtures = **0**  
- Full `internal/match` suite (incl. M0/M1) green  
- Notes→areas LLM extract: documented follow-up only (HITL)
| T-M3-01 | Semantic pairs improve/keep Top10 vs M0 | Notes-aligned ranks better or equal | M3 | Unit (`TestApplyEmbedBonus_ImprovesSemanticRank`) |
| T-M3-02 | Cosine only on hard-filtered set | No out-of-filter IDs | M3 | Unit (`TestSuggest_EmbedBonusKeepsHardFilterIDSet`) |
| T-M3-03 | Online match uses precomputed vectors | No full re-embed per request | M3 | Design + unit (lead embed once; property vectors from Mongo) |
| **Acceptance M3** | ≥5 labeled pairs OK; zero filter bypass; p50 ≈ M0 + small cosine | — | M3 | Checklist |

### M3 acceptance criteria (summary)

- Cosine soft bonus only after hard filter; **zero** out-of-filter IDs  
- Online match: property vectors from Mongo; **one** lead embed call (no inventory re-embed)  
- `meta.embedBonusApplied` when bonus applied  
- Backfill: `POST /api/v1/properties/embeddings/backfill` (manager/super-admin)

## Embeddings (M3)

- Property text: `title · district · city · propertyType · area/rooms · publicNotes` — **never** `privateNotes`
- Model: `nvidia/nemotron-3-embed-1b:free` via AI `POST /v1/embed` (`encoding_format=float`)
- Stored on Property: `embedding`, `embeddingModel`, `embeddedAt`
- Refresh: async after create / update when embed text changes; batch backfill endpoint
- Match: after hard filter + rule score, cosine → up to **+15** soft points, then re-sort; then optional M1 explain

### Backfill embeddings

1. Start AI sidecar with `OPENROUTER_API_KEY` (+ optional `OPENROUTER_EMBED_MODEL`).
2. Set `AI_SERVICE_URL=http://127.0.0.1:8090` on CRM Go.
3. As manager/super-admin:

```bash
POST /api/v1/properties/embeddings/backfill
{ "limit": 50, "force": false }
```

`force: true` recomputes even when a vector already exists. Repeat until `attempted` is 0.

### M0 acceptance criteria (summary)

- Hard cases (intent / status / type) on fixture: **100%** correct  
- Budget/area fixture labels: ≥ **90%**  
- UI save without auto-write; RBAC happy path OK  

## Code placement

| Piece | Path |
|-------|------|
| Engine | `Backend/internal/match/` |
| Area synonyms | `Backend/internal/match/area_synonyms.json` |
| AI sidecar | `AI/` (`POST /v1/match/explain`, `POST /v1/embed`, `POST /v1/kpi/brief` — see [CRM_AI_KPI_BRIEF.md](./CRM_AI_KPI_BRIEF.md)) |
| Embed backfill | `POST /api/v1/properties/embeddings/backfill` |
| Route | `POST /api/v1/leads/:id/match` in `Backend/cmd/api/bootstrap/routes.go` |
| UI service | `Frontend/src/services/lead-service.ts` → `suggestLeadMatches` |
| UI primary | `Frontend/src/app/(dashboard)/leads/page.tsx` |
| UI secondary | Customer detail leads tab |
| Dialog | `Frontend/src/modules/leads/match-suggestions-dialog.tsx` |

## Fixes applied (seed / correctness)

One-off audit harness and raw dumps were removed after these landed in product code:

| Change | Where |
|--------|--------|
| Hard-reject BUY `price <= 0`; Mongo `MinPrice > 0` for BUY scan | `internal/match`, `ListForMatch` |
| Restore KPI zero-price SALE rows; seed `priceNegotiable=false` when price known | `seed_kpi_scenarios.py` |
| Ardabil leads APARTMENT-first (~90%+) vs apartment inventory | `seed_leads_ardabil.py` |
| BUY write-time budget scale (`MinBuyBudgetToman`); empty-state `nearMisses` | `internal/lead`, match meta + UI |

Re-seed / re-run the Ardabil + KPI seed scripts if a local DB still has drifted demo rows.

## Out of scope

Auto-assign consultant, auto stage change, SMS to customer, PARTICIPATION as separate intent, local LLM on 4GB VPS, separate ML metrics dashboard.
