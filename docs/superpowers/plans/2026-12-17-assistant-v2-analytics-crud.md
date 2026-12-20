# Assistant V2 (Analytics, Semantic Search & Safe CRUD) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the CRM Staff Assistant so it can answer meaningful analytical/semantic questions accurately using real CRM data and perform CRUD operations safely via Human-in-the-Loop confirmation cards.

**Architecture:** Keep the existing 3-tier architecture (Next.js 16 + Go Echo + MongoDB + FastAPI/AvalAI) with Go owning RBAC, tool execution, and state. Add high-level aggregation/semantic tools in `CRMCatalog` (reusing `match.Service` and precomputed MongoDB property embeddings) in Phase 1, add `ActionProposal` CRUD tools + confirm/cancel endpoints + UI Action Cards in Phase 2, and add SSE streaming in Phase 3.

**Tech Stack:** Go 1.26 (Echo v4, MongoDB driver), Python 3.12 (FastAPI, AsyncOpenAI on AvalAI `deepseek-chat` / `qwen3.6-plus`), Next.js 16.2 (React 19, TypeScript, Tailwind CSS v4, Base UI, shadcn/ui).

## Global Constraints
- All tool executions MUST enforce caller's JWT RBAC/ownership via existing CRM services (`lead.Service`, `property.Service`, `deal.Service`, `activity.Service`, `customer.Service`, `match.Service`, `kpi.Service`).
- No Qdrant or LangGraph/PydanticAI — reuse existing MongoDB `Embedding` vectors + `match.CosineSimilarity` and `AsyncOpenAI` stateless sidecar.
- Every write/CRUD tool MUST create a `PENDING` `ActionProposal` card and only execute on explicit `POST /api/v1/assistant/actions/:id/confirm`.
- Keep existing `go test ./internal/assistant/...` and `AI/.venv/bin/pytest tests/test_assistant.py` passing at every phase.

---

## Phase 1: Meaningful Analytics, Temporal Context & Semantic Search
- [ ] **1.1 Dynamic Jalali/Gregorian Date Context & Prompt Update:** Update `Backend/internal/assistant/service.go` (`buildSystemPrompt`) to inject current Jalali date (`pkg/jalali`) and weekday, add `INDUSTRIAL` property type and guidance for analytical/CRUD tools. Mirror defaults in `AI/app/assistant.py`.
- [ ] **1.2 High-Level Analytical Tools (`CRMCatalog`):**
  - `get_crm_summary`: Aggregate visible counts/breakdowns across leads (by stage), properties (by dealType/status), deals (`Stats`), and pending/overdue activities.
  - `list_overdue_followups`: Return overdue pending activities + soon-due activities + new leads without first contact (RBAC-filtered).
  - `match_lead_properties`: Call `match.Service.Suggest` for a `leadId` and return top matched properties with scores & citations.
  - `semantic_search_properties`: Embed natural-language query via `Embedder` (`text-embedding-3-small`), pre-filter properties via `List`, and rank by `match.CosineSimilarity` on stored `Embedding` vectors.
- [ ] **1.3 Tests & Verification:** Add Go unit tests in `Backend/internal/assistant/service_test.go` for all 4 new tools and dynamic date prompt; run `go test ./internal/assistant/...`.

## Phase 2: Safe Human-in-the-Loop CRUD
- [ ] **2.1 ActionProposal Model & Persistence (`entity.go`, `dto.go`, `repository.go`, `mem_repo.go`):**
  - Add `ActionProposal` struct (`id`, `threadId`, `messageId`, `userId`, `toolName`, `title`, `summary`, `fields`, `payload`, `status`, `error`, `citation`, `createdAt`, `updatedAt`).
  - Store proposals in `assistant_actions` Mongo collection (and in `mem_repo.go` for tests), linked to `AssistantMessage.Actions` in responses.
- [ ] **2.2 CRUD Proposal Tools (`tools.go`, `catalog.go`, `service.go`):**
  - `propose_create_customer`, `propose_update_customer`, `propose_delete_customer`
  - `propose_create_lead`, `propose_update_lead`
  - `propose_create_activity`, `propose_update_activity`, `propose_delete_activity`
  - `propose_create_property`, `propose_update_property`, `propose_delete_property`
  - `propose_transition_deal`
  - Execute confirmed proposals via `ConfirmAction(ctx, actionID)` using caller's JWT context & CRM services; reject re-confirming non-`PENDING` actions.
- [ ] **2.3 HTTP Endpoints (`handler.go`, `routes.go`):**
  - `POST /api/v1/assistant/actions/:id/confirm`
  - `POST /api/v1/assistant/actions/:id/cancel`
- [ ] **2.4 Frontend Action Cards (`assistant-service.ts`, `assistant-panel.tsx`):**
  - Add `confirmAction` / `cancelAction` in `assistant-service.ts`.
  - Render `ActionProposalCard` in `assistant-panel.tsx` with summary, field preview, Confirm/Cancel buttons, and result citation link.
- [ ] **2.5 Tests & Verification:** Add Go tests for CRUD proposal creation, confirm execution, cancel, idempotency, and cross-user isolation. Verify frontend TypeScript (`npx tsc --noEmit`).

## Phase 3: SSE Streaming & UX Polish
- [ ] **3.1 AI Sidecar & Go SSE Streaming:** Stream tool execution progress and assistant tokens via SSE (`POST /api/v1/assistant/threads/:id/messages/stream`).
- [ ] **3.2 Frontend Streaming Consumer:** Consume SSE stream in `assistant-service.ts` and `assistant-panel.tsx` with live status updates.
