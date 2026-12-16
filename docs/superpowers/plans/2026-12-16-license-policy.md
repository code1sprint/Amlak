# KaraPardaz License & Sales Policy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enforce KaraPardaz's 3-tier sales policy (`core` / `professional` / `enterprise`), 17 feature flags, subscription lifecycle (`trialing`, `active`, `past_due`, `read_only`, `canceled`, `suspended`), user/SMS/chatbot quotas (80% warning, 100% hard stop + Enterprise custom SMS bypass), Ed25519 license pull, and HMAC-SHA256 heartbeat across AMLAK Backend (Go) and Frontend (Next.js).

**Architecture:** A self-contained `Backend/internal/license` package verifies Ed25519 license JWTs, persists the latest valid token in MongoDB for 7-day offline resilience, tracks period usage (SMS 70-char Persian segments + chatbot messages), and runs background pull & heartbeat workers. Echo middlewares and service-level guards enforce features, read-only state, and quotas, while Next.js exposes a Zustand license store, top status banners, navigation/UI locks, and a Super-Admin subscription tab in Settings.

**Tech Stack:** Go 1.26, Echo v4, `github.com/golang-jwt/jwt/v5` (EdDSA/Ed25519), MongoDB driver, Next.js 16 (App Router), React 19, Zustand, Tailwind CSS v4.

**Spec:** [docs/superpowers/specs/2026-12-16-license-policy-design.md](file:///home/soheil/My/NextJs/AMLAK/docs/superpowers/specs/2026-12-16-license-policy-design.md)

## Global Constraints
- When `CONTROL_PLANE_URL` or `INSTANCE_ID` is empty, license enforcement operates in `disabled/dev` mode so local dev and existing unit tests pass without Control Plane credentials.
- Ed25519 JWT verification must enforce `iss == "karapardaz-control"`, `aud == "amlak-crm"`, `iid == cfg.InstanceID`, and `exp` (which includes KaraPardaz's 7-day offline buffer).
- Heartbeat requests must sign `${unixTimestamp}.${rawBody}` with `HMAC-SHA256(INSTANCE_KEY)` in `X-Signature` and `X-Timestamp` headers, plus `X-Instance-Id` and `Authorization: Bearer <INSTANCE_KEY>`.
- `read_only` and `canceled` states must block mutating HTTP requests (`POST`/`PUT`/`PATCH`/`DELETE` except `/auth/*` and `/license/*`) with `403 SUBSCRIPTION_READ_ONLY`, while keeping all `GET`/`HEAD` and CSV/ZIP exports accessible.
- `suspended` state must block all operational writes (`403 SUBSCRIPTION_SUSPENDED`) and report suspended status to the UI.
- SMS segments are counted in 70-character Persian segments across both `sms` and `marketing`; Enterprise agencies with a panel-configured custom `sms.ir` API key bypass KaraPardaz SMS quota deduction.
- Chatbot and SMS usage trigger a Super-Admin notification once per period at `>= 80%` and block with `403 QUOTA_EXCEEDED` at `>= 100%` (after adding `creditsRemaining`).

## Review Focus
- Unconfigured local dev (`CONTROL_PLANE_URL == ""`): must never lock out users or fail health/unit tests.
- Control Plane unreachable while offline buffer valid: must fall back to last persisted valid JWT in MongoDB until `exp`.
- `403 INSTANCE_SUSPENDED` from Control Plane during refresh: must immediately transition local cached state to `suspended` even if previous JWT hasn't expired.
- Multi-segment Persian SMS (>70 chars or >160 GSM): must calculate segments accurately (`<=70 -> 1`, `>70 -> ceil(len/67)` for Unicode/Persian) and check quota before sending a batch so partial/over-quota campaigns fail cleanly.
- `read_only` mode on auth endpoints: `/api/v1/auth/login`, `/api/v1/auth/refresh`, `/api/v1/auth/logout`, and `/api/v1/license/refresh` must remain callable so admins can log in, view/export data, or refresh an upgraded/renewed license.

---

### Task 1: License Config & Env Templates

**Files:**
- Modify: `Backend/pkg/config/config.go`
- Modify: `.env.production.example`
- Modify: `docker-compose.yml`
- Test: `Backend/pkg/config/config_test.go`

**Interfaces:**
- Produces: `config.LicenseConfig` struct on `config.Config.License` with fields `ControlPlaneURL`, `InstanceID`, `InstanceKey`, `PublicKeyPEM`, `RefreshInterval`, `HeartbeatInterval`, `CRMVersion`, `FailClosed`, and helper `(l LicenseConfig) IsConfigured() bool`.

- [ ] **Step 1: Write failing test in `Backend/pkg/config/config_test.go`**
  - Test `TestLicenseConfig_IsConfigured` verifying `IsConfigured()` is `false` when `ControlPlaneURL` or `InstanceID` is empty, and `true` when both are set; also verify `\n` escape normalization on `LICENSE_ED25519_PUBLIC_KEY`.
- [ ] **Step 2: Run test to verify it fails**
  - Run: `cd Backend && go test ./pkg/config/... -run TestLicenseConfig`
  - Expected: FAIL (`LicenseConfig` undefined).
- [ ] **Step 3: Implement `LicenseConfig` in `Backend/pkg/config/config.go`**
  - Add `LicenseConfig` to `Config`, load `CONTROL_PLANE_URL`, `INSTANCE_ID`, `INSTANCE_KEY`, `LICENSE_ED25519_PUBLIC_KEY` (replacing `\\n` with `\n`), `LICENSE_REFRESH_INTERVAL` (default `15m`), `HEARTBEAT_INTERVAL` (default `15m`), `CRM_VERSION` (default `1.0.0`), `LICENSE_FAIL_CLOSED` (default `false`).
  - Add corresponding commented/default vars to `.env.production.example` and `docker-compose.yml` (`api` service environment).
- [ ] **Step 4: Run test to verify it passes**
  - Run: `cd Backend && go test ./pkg/config/...`
  - Expected: PASS.
- [ ] **Step 5: Commit**
  - `git add Backend/pkg/config/config.go Backend/pkg/config/config_test.go .env.production.example docker-compose.yml && git commit -m "feat(config): add KaraPardaz license & control-plane config"`

---

### Task 2: Ed25519 Verifier, Canonical Features & Segment Calculator

**Files:**
- Create: `Backend/internal/license/types.go`
- Create: `Backend/internal/license/jwt.go`
- Create: `Backend/internal/license/segments.go`
- Test: `Backend/internal/license/jwt_test.go`

**Interfaces:**
- Produces:
  - Feature constants `FeatureTrash`, `FeatureDivarScraper`, `FeatureSmartMatching`, `FeatureLeadFollowup`, `FeatureDealsCommission`, `FeatureContracts`, `FeatureActivityLog`, `FeatureLiveLocation`, `FeatureVIPFiles`, `FeatureSMSAutomation`, `FeatureSMSMarketingBasic`, `FeaturePushNotifications`, `FeatureDivarPublish`, `FeatureAIChatbot`, `FeatureSMSMarketingAdvanced`, `FeatureLandingSite`, `FeatureTVDisplay`.
  - `type Claims struct { Plan string; Features []string; Limits map[string]int64; CreditsRemaining map[string]int64; Status string; TenantID string; InstanceID string; Subject string; PeriodStart int64; PeriodEnd int64; GraceEnd *int64; IssuedAt int64; ExpiresAt int64 }`
  - `VerifyToken(tokenStr, publicKeyPEM, expectedInstanceID string, now time.Time) (*Claims, error)`
  - `CountSMSSegments(text string) int`

- [ ] **Step 1: Write failing unit tests in `Backend/internal/license/jwt_test.go`**
  - Generate an ephemeral Ed25519 keypair in test using `crypto/ed25519` + `x509.MarshalPKIXPublicKey` + `jwt.NewWithClaims(jwt.SigningMethodEdDSA, ...)`:
    - `TestVerifyToken_Valid`: valid token parses all claims (`plan`, `features`, `limits`, `creditsRemaining`, `status`, `period_start`, `period_end`).
    - `TestVerifyToken_InvalidAudienceOrInstance`: wrong `aud` or `iid` returns error.
    - `TestVerifyToken_Expired`: `now` past `exp` returns error; `now` past `period_end` but before `exp` (7-day offline buffer) succeeds.
    - `TestCountSMSSegments`: empty `-> 0`, 70 Persian chars `-> 1`, 71 Persian chars `-> 2` (`ceil(71/67)`), 160 ASCII chars `-> 1`, 161 ASCII chars `-> 2`.
- [ ] **Step 2: Run tests to verify failure**
  - Run: `cd Backend && go test ./internal/license/...`
  - Expected: FAIL (package does not exist).
- [ ] **Step 3: Implement `types.go`, `jwt.go`, `segments.go`**
  - Implement canonical 17 feature constants, `Claims` struct, `VerifyToken` using `golang-jwt/jwt/v5` (`jwt.WithIssuer("karapardaz-control")`, `jwt.WithAudience("amlak-crm")`, `jwt.WithTimeFunc`), and `CountSMSSegments` (detecting non-ASCII/Persian runes for 70/67 split vs GSM 160/153).
- [ ] **Step 4: Run tests to verify pass**
  - Run: `cd Backend && go test -v ./internal/license/...`
  - Expected: PASS.
- [ ] **Step 5: Commit**
  - `git add Backend/internal/license/types.go Backend/internal/license/jwt.go Backend/internal/license/segments.go Backend/internal/license/jwt_test.go && git commit -m "feat(license): add Ed25519 JWT verifier, feature constants, and SMS segment counter"`

---

### Task 3: Control Plane HTTP Client (License Pull + HMAC Heartbeat)

**Files:**
- Create: `Backend/internal/license/client.go`
- Test: `Backend/internal/license/client_test.go`

**Interfaces:**
- Produces:
  - `type HeartbeatPayload struct { ... }` matching `docs/billing/api-contract.md`
  - `type ControlClient interface { FetchLicense(ctx context.Context) (string, error); SendHeartbeat(ctx context.Context, payload HeartbeatPayload) error }`
  - `var ErrInstanceSuspended = errors.New("instance suspended")`
  - `SignHeartbeat(instanceKey, timestamp string, rawBody []byte) string`

- [ ] **Step 1: Write failing tests in `Backend/internal/license/client_test.go`**
  - Using `httptest.NewServer`:
    - `TestFetchLicense_Success`: verifies `X-Instance-Id` & `Authorization: Bearer ...` headers and returns token.
    - `TestFetchLicense_Suspended403`: returns `ErrInstanceSuspended` on `403` with `INSTANCE_SUSPENDED`.
    - `TestSendHeartbeat_HMACSignature`: verifies `X-Timestamp`, `X-Signature` matches `hex(HMAC-SHA256(key, ts + "." + rawBody))`, and JSON body fields match contract.
- [ ] **Step 2: Run test to verify failure**
  - Run: `cd Backend && go test ./internal/license/... -run "TestFetchLicense|TestSendHeartbeat"`
  - Expected: FAIL.
- [ ] **Step 3: Implement `Backend/internal/license/client.go`**
  - Implement `httpClient` with 10s timeout, `FetchLicense`, `SendHeartbeat`, and `SignHeartbeat`.
- [ ] **Step 4: Run tests to verify pass**
  - Run: `cd Backend && go test ./internal/license/...`
  - Expected: PASS.
- [ ] **Step 5: Commit**
  - `git add Backend/internal/license/client.go Backend/internal/license/client_test.go && git commit -m "feat(license): add Control Plane HTTP client and HMAC heartbeat signer"`

---

### Task 4: License Service, Persistence, Quotas & Notifications

**Files:**
- Create: `Backend/internal/license/repository.go`
- Create: `Backend/internal/license/service.go`
- Modify: `Backend/internal/notification/events.go` (add `LicenseQuotaWarning` & `LicenseQuotaExceeded` events)
- Test: `Backend/internal/license/service_test.go`

**Interfaces:**
- Produces:
  - `type StatusSnapshot struct { ... }` (JSON DTO for `/api/v1/license/status`)
  - `type Service interface` with:
    - `StartWorkers(ctx context.Context) context.CancelFunc`
    - `RefreshNow(ctx context.Context) (*StatusSnapshot, error)`
    - `SendHeartbeatNow(ctx context.Context) error`
    - `GetStatus(ctx context.Context) (*StatusSnapshot, error)`
    - `HasFeature(flag string) bool`
    - `IsWritable() (bool, string)` (returns `(false, "SUBSCRIPTION_READ_ONLY" | "SUBSCRIPTION_SUSPENDED")` when blocked)
    - `CheckUserCapacity(ctx context.Context) error`
    - `ConsumeSMSQuota(ctx context.Context, segments int, hasCustomPanelKey bool) error`
    - `ConsumeChatbotQuota(ctx context.Context, messages int) error`
    - `SetStatsProvider(p StatsProvider)` and `SetNotifier(n notification.Emitter)` and `SetCustomSMSChecker(fn func(context.Context) bool)`

- [ ] **Step 1: Write failing tests in `Backend/internal/license/service_test.go`**
  - Using in-memory repository + mock `ControlClient` + mock `StatsProvider` + mock `notification.Emitter`:
    - `TestService_UnconfiguredAllowsAll`: when `IsConfigured() == false`, `HasFeature` is `true`, `IsWritable` is `true`, quotas do not block.
    - `TestService_SuspendedBlocksWrites`: `403 INSTANCE_SUSPENDED` flips state to `suspended` and `IsWritable()` returns `false, "SUBSCRIPTION_SUSPENDED"`.
    - `TestService_ReadOnlyBlocksWrites`: claims with `status: "read_only"` returns `false, "SUBSCRIPTION_READ_ONLY"`.
    - `TestService_SMSQuotaWarningAndHardStop`: limit 100 + credit 20 = 120; at 96 (80%) emits 1 warning notification (deduped on 97); at 121 returns `403 QUOTA_EXCEEDED` and emits exceeded notification.
    - `TestService_EnterpriseCustomSMSBypass`: when `plan == "enterprise"` and `hasCustomPanelKey == true`, `ConsumeSMSQuota` succeeds even past 100%.
    - `TestService_ChatbotQuota`: blocks at 100% of `chatbotMessages + creditsRemaining.chatbotMessages`.
- [ ] **Step 2: Run test to verify failure**
  - Run: `cd Backend && go test ./internal/license/... -run TestService_`
  - Expected: FAIL.
- [ ] **Step 3: Implement `repository.go`, `service.go`, and notification events**
  - Add `LicenseQuotaWarning` and `LicenseQuotaExceeded` constructors in `Backend/internal/notification/events.go` (using `DedupeKey` per period + metric + threshold).
  - Implement Mongo repository (`license_state` collection) + in-memory repository for unit tests.
  - Implement `license.Service` with thread-safe `sync.RWMutex` state, period usage tracking, 80%/100% alert emission to `SUPER_ADMIN` users, and worker loops.
- [ ] **Step 4: Run tests to verify pass**
  - Run: `cd Backend && go test -v ./internal/license/...`
  - Expected: PASS.
- [ ] **Step 5: Commit**
  - `git add Backend/internal/license/repository.go Backend/internal/license/service.go Backend/internal/license/service_test.go Backend/internal/notification/events.go && git commit -m "feat(license): implement license service, quota enforcement, and workers"`

---

### Task 5: Echo Middlewares, Handler, and Route/Service Integration

**Files:**
- Create: `Backend/internal/license/middleware.go`
- Create: `Backend/internal/license/handler.go`
- Modify: `Backend/cmd/api/bootstrap/app.go`
- Modify: `Backend/cmd/api/bootstrap/routes.go`
- Modify: `Backend/internal/user/service.go` (add optional `SetLicenseChecker` for `maxUsers` check in `Create` and `UpdateStatus`)
- Modify: `Backend/internal/deal/service.go` (add optional `SetContractFeatureChecker` to gate `req.Contract` when `contracts` feature disabled)
- Modify: `Backend/internal/property/service.go` (add optional `SetVIPFeatureChecker` to gate `FileOwnership == CONSULTANT` / `IsConfidential` when `vip_files` disabled)
- Modify: `Backend/internal/sms/service.go` (count segments & enforce `ConsumeSMSQuota` + custom panel key check)
- Modify: `Backend/internal/marketing/service.go` (count segments, enforce `ConsumeSMSQuota`, and check `sms_marketing_advanced` for `SendLikeToLike` & scheduled campaigns)
- Modify: `Backend/internal/assistant/service.go` (enforce `ConsumeChatbotQuota` in `SendMessage`)
- Modify: `Backend/internal/notification/webpush.go` (or `service.go` push subscribe) to respect `push_notifications` flag
- Test: `Backend/internal/license/middleware_test.go`

- [ ] **Step 1: Write failing middleware tests in `Backend/internal/license/middleware_test.go`**
  - Test `RequireWritableSubscription` blocks `POST /api/v1/properties` in `read_only` with `403`, allows `GET /api/v1/properties/export`, allows `POST /api/v1/auth/login` and `POST /api/v1/license/refresh`.
  - Test `RequireFeature("smart_matching")` returns `403 FEATURE_NOT_IN_PLAN` when disabled and `200` when enabled.
- [ ] **Step 2: Run test to verify failure**
  - Run: `cd Backend && go test ./internal/license/... -run TestMiddleware`
  - Expected: FAIL.
- [ ] **Step 3: Implement `middleware.go`, `handler.go`, and wire into `app.go`, `routes.go`, and domain services**
  - Wire `LicenseService` and `LicenseHandler` in `app.go` (including `StatsProvider` querying `users`, `properties`, `customers`, `sms`, `marketing`, `assistant` counts for the current period, and worker start/shutdown).
  - Register `GET /api/v1/license/status` and `POST /api/v1/license/refresh` in `routes.go`.
  - Apply `RequireWritableSubscription(a.LicenseService)` to `protected` group in `routes.go` (skipping `/auth/*` and `/license/*`).
  - Apply `RequireFeature(...)` to `/trash`, `/admin/deletion-log`, `/leads/:id/match`, `/leads`, `/activities`, `/deals`, `/reports/activity-logs*`, `/live-location*`, `/sms`, `/marketing`, `/assistant`, `/landing` mutations, `/notifications/push-subscribe`.
  - Wire optional quota/feature hooks in `user`, `deal`, `property`, `sms`, `marketing`, `assistant`.
- [ ] **Step 4: Run full Backend test suite**
  - Run: `cd Backend && go test ./...`
  - Expected: PASS across all packages.
- [ ] **Step 5: Commit**
  - `git add Backend/ && git commit -m "feat(backend): wire license middlewares, quotas, and feature gates"`

---

### Task 6: Frontend License Store, Service & Subscription Banner

**Files:**
- Create: `Frontend/src/types/license.ts`
- Create: `Frontend/src/services/license-service.ts`
- Create: `Frontend/src/store/license-store.ts`
- Create: `Frontend/src/components/layout/subscription-banner.tsx`
- Modify: `Frontend/src/types/index.ts` (re-export license types)
- Modify: `Frontend/src/components/layout/app-shell.tsx` (fetch license status & render `SubscriptionBanner`)
- Test: `Frontend/src/store/license-store.test.ts`

- [ ] **Step 1: Write unit test in `Frontend/src/store/license-store.test.ts`**
  - Test `hasFeature(status, flag)` (returns `true` when `configured === false` or flag in `features`, `false` otherwise) and `isReadOnlyOrSuspended(status)` and `getQuotaWarningLevel(used, limit, credits)` (`"none" | "warning" | "exceeded"`).
- [ ] **Step 2: Run unit test to verify failure**
  - Run: `cd Frontend && node --experimental-strip-types --test src/store/license-store.test.ts`
  - Expected: FAIL.
- [ ] **Step 3: Implement `types/license.ts`, `license-service.ts`, `license-store.ts`, `subscription-banner.tsx`, and wire into `app-shell.tsx`**
  - `SubscriptionBanner` displays Persian RTL alerts for `trialing` (days left), `past_due` (7-day grace warning), `read_only` (write disabled), `suspended` (contact support), and 80%/100% SMS/Chatbot usage (for Super Admin).
- [ ] **Step 4: Run unit test**
  - Run: `cd Frontend && node --experimental-strip-types --test src/store/license-store.test.ts`
  - Expected: PASS.
- [ ] **Step 5: Commit**
  - `git add Frontend/src/types/license.ts Frontend/src/types/index.ts Frontend/src/services/license-service.ts Frontend/src/store/license-store.ts Frontend/src/store/license-store.test.ts Frontend/src/components/layout/subscription-banner.tsx Frontend/src/components/layout/app-shell.tsx && git commit -m "feat(frontend): add license store, service, and subscription status banner"`

---

### Task 7: Frontend Feature Gating (Sidebar, Pages, Dialogs) & Settings Subscription Tab

**Files:**
- Create: `Frontend/src/components/auth/feature-gate.tsx`
- Create: `Frontend/src/modules/settings/subscription-settings-tab.tsx`
- Modify: `Frontend/src/constants/index.ts` (add optional `featureFlag?: AmlakFeatureFlag` on `NavItem`)
- Modify: `Frontend/src/components/layout/sidebar.tsx` (show plan badge/lock for gated nav items)
- Modify: `Frontend/src/app/(dashboard)/settings/page.tsx` (add «اشتراک و لایسنس» tab for `SUPER_ADMIN` & gate `landing` / `sms` / `location` tabs appropriately)
- Modify: `Frontend/src/app/(dashboard)/assistant/page.tsx`, `marketing/page.tsx`, `live-location/page.tsx`, `activity-log/page.tsx`, `trash/page.tsx`, `leads/page.tsx`, `follow-ups/page.tsx`, `deals/page.tsx`, `src/app/tv/page.tsx` (wrap or show upgrade state when feature disabled)
- Modify: `Frontend/src/modules/properties/divar-ad-dialog.tsx` (or call site) & `Frontend/src/modules/deals/deal-edit-dialog.tsx` & `Frontend/src/modules/properties/wizard/` (`vip_files` ownership toggle) & `Frontend/src/app/(dashboard)/users/page.tsx` (`maxUsers` capacity indicator)

- [ ] **Step 1: Add `featureFlag` to `NAV_ITEMS` in `Frontend/src/constants/index.ts` and update `sidebar.tsx`**
  - Map `/leads` (`lead_followup`), `/follow-ups` (`lead_followup`), `/deals` (`deals_commission`), `/assistant` (`ai_chatbot`), `/live-location` (`live_location`), `/marketing` (`sms_marketing_basic`), `/trash` (`trash`), `/activity-log` (`activity_log`).
  - Render a subtle «ارتقا» badge on locked items and show `FeatureGate` upgrade card when visited directly.
- [ ] **Step 2: Create `FeatureGate` component & `SubscriptionSettingsTab`**
  - `SubscriptionSettingsTab` renders current plan badge (`پایه` / `حرفه‌ای` / `سازمانی`), status badge, period dates, progress bars for `maxUsers`, `smsSegments`, `chatbotMessages`, `divarRegions`, Enterprise custom SMS indicator, 17-feature checklist, and «بروزرسانی لایسنس» button calling `POST /api/v1/license/refresh`.
- [ ] **Step 3: Apply UI gates on pages, `divar-ad-dialog` (`divar_publish`), `deal` contracts (`contracts`), `vip_files` (`FileOwnership` / `IsConfidential`), `/tv` (`tv_display`), and `/users` (`maxUsers`)**
- [ ] **Step 4: Run Frontend lint, unit tests, and production build**
  - Run: `cd Frontend && npm run test:unit && node --experimental-strip-types --test src/store/license-store.test.ts && npm run lint && npm run build`
  - Expected: PASS with 0 errors.
- [ ] **Step 5: Commit**
  - `git add Frontend/ && git commit -m "feat(frontend): gate UI features by plan and add subscription settings tab"`
