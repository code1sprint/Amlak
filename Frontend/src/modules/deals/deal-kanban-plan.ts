/**
 * Deal Kanban — planning notes (Phases A–D)
 *
 * ## Phase A — Initial plan
 * - Board columns = DEAL_STATUS_PIPELINE (OPEN + CLOSED; RTL: first status on the right).
 * - CANCELLED as optional collapsed side column / toggle (not in main pipeline).
 * - Cards: code, title, displayAmount, consultant name, type badge.
 * - Move: drag between columns OR explicit move control → POST /deals/:id/transition.
 * - Soft blockers via transitionBlockers before move; Persian errors via localizeDealApiError.
 * - CANCELLED requires reason dialog; CLOSED requires confirm.
 * - Respect DEALS UPDATE; view-only otherwise. Cards link to /deals/[id].
 * - Toggle List / Kanban on /deals (same pattern as properties card/table toggle).
 *
 * ## Phase B — Dependencies found + revised plan
 * | Area | Status | Action |
 * |------|--------|--------|
 * | List API statuses[] + limit≤100 | Backend OK | Wire statuses join + board multi-page fetch |
 * | DealListItem card fields | Sufficient | Shared card component |
 * | DnD library | None in package.json | Native HTML5 DnD + click-to-move (no new dep) |
 * | Existing Kanban UI | None (leads is list) | Build new board |
 * | transition UX | Detail page only | Extract shared prepare/execute helpers + dialogs |
 * | transitionBlockers | Needs full Deal | Fetch deal by id before soft-check |
 * | Store | Single status, limit 20 | Board uses dedicated fetch helper (don’t break list) |
 * | Mobile board | overflow-x patterns exist | Horizontal scroll columns |
 *
 * Build first: board fetch helper, statuses serialization, move helpers + dialogs, board card.
 * Defer: infinite scroll beyond multi-page 100×N, @dnd-kit, optimistic multi-user sync.
 *
 * ## Phase D — Final Kanban plan (after deps)
 * Deps ready: getDealsForBoard, serializeStatuses, prepareDealMove/executeDealTransition,
 * DealBoardCard, DealCancelDialog / DealCloseConfirmDialog. No DnD package — native + Select.
 *
 * 1. deal-kanban-board.tsx: pipeline columns + optional CANCELLED; horizontal scroll;
 *    HTML5 drag between columns; per-card move Select for touch / precision.
 * 2. /deals: List | Kanban toggle (properties-style segmented control); board owns fetch.
 * 3. Move path: prepareDealMove → blocked toast | cancel dialog | close confirm | execute.
 * 4. On success: patch card status locally + refresh stats; keep list store untouched.
 */

export {};
