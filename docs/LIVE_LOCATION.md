# Live Location — موقعیت زنده کارکنان

**Status:** implemented on `feature/staff-live-location`  
**Audience:** developers / ops

## Summary

Staff can enable personal live location (Navbar + Settings). Presence is pushed over an authenticated WebSocket about every **30s** (configurable). Hot state lives in **Redis** with TTL; sampled history lives in **MongoDB** with retention of **exactly 3 Jalali (Persian) months**. Only **مدیر ارشد** (`SUPER_ADMIN`) can open the Live Location dashboard and query other staff.

This install is **single-tenant** (one Mongo DB = one agency). “Org isolation” means managers only see users in that database — there is no cross-tenant `organization_id`.

---

## Roles & permissions

| Role | Key | Own toggle | Dashboard / others’ locations |
|------|-----|------------|-------------------------------|
| مدیر ارشد | `SUPER_ADMIN` | Yes | Yes |
| مدیر | `MANAGER` | Yes | No |
| مشاور | `CONSULTANT` | Yes | No |
| دستیار | `ASSISTANT` | Yes | No |

Authorization is enforced in the service layer (`CanManageLiveLocation`). Non–super-admins receive HTTP 403 on `/staff`, history, export, and retention-alert APIs.

---

## HTTP APIs (`/api/v1/live-location`)

All REST routes except WS require `Authorization: Bearer <access>`.

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| GET | `/me` | any auth | Status + thresholds + `wsPath` |
| PUT | `/me/enabled` | any auth | Server-side enable/disable (source of truth) |
| POST | `/me/update` | any auth | REST fallback location frame |
| GET | `/staff?q=&status=` | SUPER_ADMIN | Staff list + counts |
| GET | `/staff/:userId/history` | SUPER_ADMIN | History points (`preset`, `from`, `to`) |
| GET | `/staff/:userId/export?format=csv\|excel` | SUPER_ADMIN | Ephemeral download (no permanent storage) |
| GET | `/retention-alerts` | SUPER_ADMIN | Deduped 30/14/7/1-day alerts |

Location frame: `{ "lat", "lng", "accuracy", "timestamp" }` — `timestamp` is Unix **milliseconds**. Validation: lat ∈ [-90,90], lng ∈ [-180,180], accuracy ≥ 0, timestamp not in the far future/past.

---

## WebSocket

- **URL:** `{API}/api/v1/live-location/ws?token=<accessToken>`
- **Auth:** JWT (+ session) from query `token` (or Bearer). Identity is taken from claims — clients **cannot** spoof `user_id`.
- **Why not JWT middleware?** Browsers cannot set `Authorization` on the WebSocket handshake; token query is validated inside the handler.
- **Client → server:** `{ "type": "location", "data": { lat, lng, accuracy, timestamp } }` (flat payload also accepted).
- **Server → client:** `hello`, `ping`, and (for managers) `presence` broadcasts.
- **Duplicates:** Hub replaces any previous socket for the same user.
- **Reconnect:** Frontend uses exponential backoff; closes on logout / disable.
- **Nginx:** `deploy/nginx/conf.d/amlak.conf` upgrades `/api/v1/live-location/ws` with long read timeouts.

---

## Redis

| Key | Value | TTL |
|-----|-------|-----|
| `employee:location:{userId}` | JSON presence (`lat`,`lng`,`accuracy`,`lastSeen`,`status`,`updatedAt`,`enabled`) | `LOCATION_REDIS_TTL` (default `5m`) |
| `employee:location:pref:{userId}` | `"true"` / `"false"` preference cache | no TTL (durable preference also in Mongo) |

If Redis is down, an in-memory store is used (dev/degraded). Production should keep Redis healthy.

---

## MongoDB

### Collections

1. **`employee_location_settings`** — `{ _id: userId, enabled, updatedAt }` (source of truth for enable/disable).
2. **`employee_location_history`** — sampled points `{ userId, lat, lng, accuracy, timestamp, createdAt }`.
3. **`employee_location_alerts`** — retention alert dedupe `{ userId, daysBefore, expireAt, sentAt }`.

### Indexes

- `userId`
- `timestamp`
- compound `userId` + `timestamp` (desc)
- unique `(userId, daysBefore, expireAt)` on alerts

### Sampling

Not every 30s update is inserted. A point is stored when:
- there is no prior history, **or**
- elapsed time ≥ `LOCATION_SAMPLE_MIN_INTERVAL` (default `2m`), **or**
- distance ≥ `LOCATION_SAMPLE_MIN_DISTANCE_M` (default `50` m).

### Retention

Exactly **3 Persian months** via `pkg/jalali` (months 1–6: 31d, 7–11: 30d, Esfand: 29/30 leap). Day is clamped when the target month is shorter. Leap year **1408** is covered by unit tests. Cleanup job runs shortly after boot, then daily (same pattern as trash purge). Export does **not** extend retention.

History UI/API rejects ranges older than the cutoff with a clear Persian error.

---

## States

Configurable via env:

| Status | Meaning |
|--------|---------|
| `LIVE` / `ONLINE` | Update within `LOCATION_STALE_AFTER` |
| `STALE` | Between stale and offline thresholds |
| `OFFLINE` | No recent update / no presence |
| `DISABLED` | User turned location off (server preference) |
| `PERMISSION_DENIED` / `CONNECTING` | Client-side UX states |

Offline detection on the client combines `navigator.onLine`, WebSocket state, and last successful contact — not `onLine` alone.

---

## Environment variables

| Variable | Default | Notes |
|----------|---------|-------|
| `LOCATION_UPDATE_INTERVAL` | `30` | Seconds between client pushes |
| `LOCATION_STALE_AFTER` | `90s` | |
| `LOCATION_OFFLINE_AFTER` | `3m` | |
| `LOCATION_REDIS_TTL` | `5m` | Must be > offline threshold |
| `LOCATION_SAMPLE_MIN_INTERVAL` | `2m` | History sampling |
| `LOCATION_SAMPLE_MIN_DISTANCE_M` | `50` | History sampling |
| `LOCATION_HISTORY_MAX_POINTS` | `500` | Polyline downsample cap |

Also requires existing `REDIS_*`, `MONGO_*`, `JWT_*`, HTTPS/WSS in production.

---

## Frontend

- Navbar toggle + Settings tab «موقعیت مکانی» share `useLiveLocationStore` (server is source of truth via `/me`).
- Tracker mounted in `AppShell` (`useLiveLocationTracker`).
- Dashboard: `/live-location` (SUPER_ADMIN), MapLibre map reused from `src/components/map`.
- Mobile/tablet: guidance when permission/internet is off (OS settings cannot be opened reliably by the browser). Desktop omits mobile OS CTAs.

---

## Browser limitations

- Geolocation requires a **secure context** (HTTPS or localhost).
- Users must grant permission; denial cannot be overridden by the app.
- Background tracking is unreliable when the tab is suspended (especially mobile browsers).
- iOS Safari may pause timers / WS when backgrounded.
- Nginx `Permissions-Policy` must allow `geolocation=(self)` (updated in `deploy/nginx/snippets/security-headers.conf`).

---

## Deployment notes

1. Set location env vars (defaults are fine for most installs).
2. Ensure Redis is up (presence + pref cache).
3. Reload nginx so WS upgrade + geolocation policy apply.
4. Rebuild API + frontend images.
5. Smoke: login as consultant → enable location → confirm Redis key; login as SUPER_ADMIN → `/live-location` shows marker.

---

## How to test

### Backend

```bash
cd Backend
go test ./pkg/jalali/ ./internal/livelocation/ -count=1
```

Covers: Jalali retention (incl. 1408), validation, roles/authz, sampling, downsample, enable/disable.

### Frontend

```bash
cd Frontend
npm run test:live-location
npx tsc --noEmit
```

### Manual

1. Enable in Navbar or Settings → allow geolocation.
2. Confirm pulse when LIVE; status chips show permission / internet / WS.
3. As SUPER_ADMIN open «موقعیت زنده»: search/filter, marker popup, history polyline, CSV/Excel export.
4. As non–super-admin: dashboard route redirects; `/staff` returns 403.
