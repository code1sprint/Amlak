# Staff notifications — phased plan

Last updated: 2026-10-11  
**Current phase:** complete (A + B + C shipped). Further work is polish only (+ manager KPI brief).

This document is the source of truth for inbox, preferences, and Web Push.
Do not redesign the `Notification` / preferences / push-subscription schema — it is already sized for A+B+C.

## Locked decisions

- Staff only. Never notify customers. SMS (sms.ir) stays the customer appointment channel.
- Audience is ownership-scoped: `lead.assignedConsultantId`, `deal.primaryConsultantId` + `collaboratorIds`, `activity.consultantId`, `property.consultantId` + `followerIds`. Never fan-out to everyone with VIEW.
- Never notify the actor about their own action.
- Three layers: persistent inbox (source of truth) → nav bell while tab open → Web Push when tab closed.
- Dedup/batch with `dedupeKey` (digests, not N overdue pushes).
- Quiet hours default: Asia/Tehran Sat–Thu 09:00–18:00 delivery window; Friday off. Appointment-soon and SLA may bypass. User can override.
- Inbox/bell timestamps: Asia/Tehran wall clock, Jalali date + `HH:mm`, Persian digits. Relative labels are Persian (e.g. «۲ ساعت پیش»). Staff-facing title/body/type copy is Persian.
- Single-tenant: key off `userId` + ownership, not `tenantId`.
- Workers: in-process Mongo poll like `sms.StartReminderWorker`. Redis is unused except health.
- Out of scope: matching engine, inbound landing leads, tickets, SMTP, FCM, websockets, `security.Notifier` as CRM inbox.

## Architecture

```
domain write (lead/deal/activity/sms)
        → notification.Service.Emit
        → Mongo inbox (dedupe upsert)
        → maybe Web Push (prefs + quiet hours + VAPID)
```

Clocked events: `StartCueWorker` (overdue digest + soon), `StartSLAWorker`, `StartMorningDigestWorker`, `StartKPIBriefWorker` (gated by `KPI_BRIEF_ENABLED`).

## Event catalog

| Type | Phase | Audience |
|------|-------|----------|
| `lead.assigned` | A | new assignee |
| `deal.assigned` | A | new primary |
| `deal.collaborator_added` | A | new collaborator |
| `activity.assigned` | A | new consultant |
| `activity.overdue` | A | digest per user per Tehran day |
| `activity.soon` | A | consultant, one per activity |
| `lead.sla_warning` | C | assignee (~90m working time) |
| `lead.sla_breach` | C | manager digest |
| `lead.lost` | C | assignee |
| `deal.lost` | C | primary + collaborators |
| `deal.milestone` | C | primary + collaborators (`AGREED` / `UNDER_CONTRACT` / `CLOSED` / `CANCELLED`) |
| `property.status` | C | listing consultant + followers (`RESERVED` / `SOLD` / `RENTED`) |
| `sms.failed` | C | sender |
| `manager.digest` | C | managers, once after 09:00 Tehran |
| `manager.manual` | polish | recipients chosen by MANAGER / SUPER_ADMIN |
| `manager.kpi_brief` | KPI brief | managers / super-admin, once after 09:00 Tehran; `dedupeKey` `kpi.brief:{userId}:{yyyy-mm-dd}`; AI narrative or template fallback; href `/reports` (body also shown in inbox + reports banner) |

## Phase A — Inbox + bell

- [x] Package `Backend/internal/notification` + Mongo `notifications`
- [x] API: list, unread-count, mark-read, read-all
- [x] Emit on lead/deal/activity assignment
- [x] Cue worker: overdue digest + soon (60m)
- [x] Nav bell lists inbox, badge, mark read, deep link
- [x] Dedicated inbox page `/notifications` (unread/all + pagination); bell stays peek + «مشاهده همه»
- [x] `FollowUpCueBanner` stays (do not remove)

## Phase B — Web Push + preferences

- [x] Schema: `notification_preferences`, `notification_push_subscriptions`
- [x] Service: VAPID config, subscribe, prefs, quiet-hours gate
- [x] Routes: `/preferences`, `/vapid-public-key`, `/push-subscribe`
- [x] `sendWebPush` wired (`github.com/SherClockHolmes/webpush-go`)
- [x] Service worker `Frontend/public/sw.js` + subscribe UI
- [x] Settings tab «اعلان‌ها»

## Phase C — Exceptions + SLA

- [x] Event builders + `ProcessSLA` / `ProcessMorningDigest`
- [x] Wire SLA / manager / digest adapters + start workers
- [x] Emit `lead.lost` on stage change
- [x] Emit deal milestone / lost + property reserved/sold/rented
- [x] Emit `sms.failed` on dispatch failure
- [x] First-contact SLA pool is `NEW` + `CONTACTED` without `firstEffectiveContactAt`

## What shipped

- Inbox API + assignment/cue emit (already in tree).
- This pass: live nav bell, settings tab, VAPID routes + sender, SW subscribe, Phase C hooks and workers.
- Dedicated staff inbox page at `/notifications` (unread/all chips, pagination). Bell remains a recent-items peek and links «مشاهده همه» to the full inbox. Settings «اعلان‌ها» stays prefs + manager compose.
- Manager morning KPI brief (`manager.kpi_brief`): org KPI JSON → AI sidecar `POST /v1/kpi/brief` with Persian template fallback; worker after 09:00 Tehran when `KPI_BRIEF_ENABLED=true`. Plan: `docs/CRM_AI_KPI_BRIEF.md`.

## Cleanup (2026-09-24)

Dead helpers only — no schema or shipped event types removed. Lost-lead/deal manager digest builders were unused; `manager.digest` still covers yesterday’s exceptions. `lead.lost` / `deal.lost` remain emitted on the write path.

## Manual send (manager)

- `POST /api/v1/notifications/manual` — MANAGER / SUPER_ADMIN only.
- Audience: `recipientUserIds` and/or `role` (`CONSULTANT` | `ASSISTANT` | `MANAGER`), or explicit `allActive: true` (every active staff except the sender). No implicit everyone.
- Cap: 3 compose actions per sender per Tehran day (`GET /manual-quota`).
- Inbox type `manager.manual` — consultants can mute only this type.
- UI: Settings → اعلان‌ها → «ارسال اعلان به همکاران». Optional link picker loads page 1 immediately (فعال / همه chips, grouped by lead stage / deal status / property status). Lead href stays `/customers/${customerId}`.

## Local try

```
# optional push
npx web-push generate-vapid-keys
# set VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY in Backend/.env

# inbox without keys still works
```

UI: زنگ نوبار (peek + «مشاهده همه»)، صندوق اعلان `/notifications`، تنظیمات → اعلان‌ها. ارجاع یک لید به مشاور دیگر باید یک ردیف inbox بسازد. پیگیری معوق بعد از حداکثر ~۳۰ ثانیه به‌صورت digest ظاهر می‌شود.
