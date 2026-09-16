# AMLAK — Production Hardening Report

Date: 2026-09-16  
Scope: Single-VPS production readiness (Nginx reverse proxy, Docker Compose, security hardening).

---

## Executive Summary

**Before:** One Compose project exposed frontend `:3000`, API `:8080`, MongoDB, Redis, and MinIO (API + console) on the host. MongoDB and Redis had no authentication. JWT and MinIO used weak/default credentials. CORS allowed `*`. No TLS terminator.

**After:** Nginx is the only public entry (`80`/`443`) with HTTP→HTTPS redirect, TLS termination, and Host-based routing to a single Next.js app (`amlakepaliz.ir` + `crm.amlakepaliz.ir`) and the Go API (`api.amlakepaliz.ir`). MongoDB runs with `--auth`, Redis with `--requirepass`, MinIO stays internal-only, JWT default secrets fail fast in production, and CORS requires an explicit allow-list.

**Final status:** `READY WITH MANUAL CHECKS` (DNS, Let's Encrypt, VPS sizing, offsite backup, and credential rotation for secrets that previously entered Git).

---

## Architecture

```text
                         Internet
                            │
                      ┌─────▼─────┐
                      │   NGINX   │
                      │ HTTPS/TLS │
                      └─────┬─────┘
                            │
             ┌──────────────┼───────────────┐
             │              │               │
             ▼              ▼               ▼
      amlakepaliz.ir  crm.amlakepaliz.ir  api.amlakepaliz.ir
             │              │               │
             └───────┬──────┘               │
                     ▼                       ▼
                  Next.js                 Go API
                  :3000                   :8080
                                             │
                              ┌──────────────┼──────────────┐
                              ▼              ▼              ▼
                           MongoDB         Redis          MinIO
                           (auth)       (requirepass)   (private)
```

**Frontend decision (audit):** One Next.js application already serves public routes (`/`, `/listings`) and CRM (`(dashboard)/*`, `/login`) via route groups + client `AuthGuard`. No hostname-based split in Next.js. **Do not** run two frontend containers.

**Caddy:** Not used.

---

## Audit Findings (PHASE 1)

| Topic | Finding |
|-------|---------|
| Public API | `GET /health`, `GET/HEAD /uploads/*`, `POST /api/v1/auth/login\|refresh\|logout`, `GET /api/v1/agency`, `GET /api/v1/landing` |
| Authenticated API | All other `/api/v1/*` under JWT middleware |
| CRM / RBAC | Module permissions via `RequirePermission`; landing **PUT** + media require `SETTINGS.UPDATE` |
| Anonymous writes | Landing/settings mutations return **401** without JWT (verified) |
| Storage | Production Compose forces `STORAGE_DRIVER=minio`; bucket private; API streams files |
| `/app/uploads` | Local driver path for non-Docker/dev; **not** used for persistence when MinIO is active |
| WebSocket/SSE | Not used by the API (no special Nginx upgrade required beyond harmless Next.js headers) |
| Client IP | `c.RealIP()` for session metadata → Echo now uses `X-Real-IP` from trusted Nginx hop |
| Secrets in Git | Root `.env` was historically committed then gitignored; `Backend/.env` was tracked → **removed from index**; **rotate** those values |

---

## Files Changed

### Added

- `deploy/nginx/nginx.conf`
- `deploy/nginx/conf.d/amlak.conf`
- `deploy/nginx/snippets/proxy-params.conf`
- `deploy/nginx/snippets/security-headers.conf`
- `deploy/nginx/snippets/ssl-params.conf`
- `deploy/nginx/generate-self-signed.sh`
- `deploy/nginx/certs/.gitignore`
- `deploy/nginx/certs/README.md`
- `.env.production.example`
- `docs/DEPLOYMENT.md`
- `docs/BACKUP.md`
- `docs/PRODUCTION_HARDENING_REPORT.md` (this file)

### Modified

- `docker-compose.yml`
- `.env.example`
- `.gitignore`
- `Backend/Dockerfile`
- `Backend/.env.example`
- `Backend/pkg/config/config.go`
- `Backend/pkg/middleware/middleware.go`
- `Backend/cmd/api/bootstrap/routes.go`
- `Frontend/Dockerfile` (npm registry mirror — pre-existing working-tree change retained)
- `Frontend/.env.example`
- `docs/DEPLOYMENT.md` / `docs/BACKUP.md` (as above)

### Deleted (from Git index only)

- `Backend/.env` — untracked; file may remain locally; **must not** be re-committed. **Rotate** secrets that were in history.

---

## Changes Made

| File | Change | Reason | Impact |
|------|--------|--------|--------|
| `docker-compose.yml` | Nginx service; remove host ports from app/DB; require secrets; Mongo `--auth`; Redis `--requirepass`; log rotation; healthchecks | Production network & secret posture | Only 80/443 public |
| `deploy/nginx/*` | TLS terminate, Host routing, security headers, ACME webroot, HTTP→HTTPS | Reverse proxy without Caddy | Correct domain split |
| `Backend/pkg/config/config.go` | Fail on default JWT / empty CORS / missing MinIO keys in production; `CORS_ORIGINS` | No insecure production boot | App refuses weak prod config |
| `Backend/pkg/middleware/middleware.go` | CORS allow-list parameter | Stop `*` on authenticated API in prod | Browsers need allow-listed origins |
| `Backend/cmd/api/bootstrap/routes.go` | `IPExtractor` = Real-IP header; pass CORS origins | Trust only Nginx-set client IP | Session IP metadata accurate |
| `Backend/Dockerfile` | Drop unused `/app/uploads` mkdir/env for MinIO-centric runtime | Smaller/cleaner image | Local driver still available for `go run` |
| `.env*.example` / `.gitignore` | Production template; ignore cert PEMs | Secrets stay out of Git | Safer ops |
| `docs/*` | Deploy, backup, this report | Operator runbooks | VPS checklist |

---

## Security Improvements

| Area | Before | After |
|------|--------|-------|
| Reverse Proxy | None (direct ports) | Nginx |
| TLS | None | Nginx TLS (self-signed bootstrap / LE documented) |
| Public Ports | 3000, 8080, 27017, 6379, 9000, 9001 | **80, 443 only** |
| MongoDB | No auth | `--auth` + root user from env; healthcheck authenticates |
| Redis | No password | `--requirepass` + API + healthcheck use password |
| MinIO | Host-published + weak defaults | Internal network only; credentials required from env |
| MinIO bucket | Private (API gate) | Unchanged private model |
| JWT | Fallback `change-me-in-production` | Production **FAIL** on default/empty |
| CORS | `*` | Required allow-list in production |
| Containers | non-root frontend/api | Retained non-root for app images |
| Logging | Unlimited json-file default | `max-size` / `max-file` rotation |
| Secrets in Git | `Backend/.env` tracked | Removed from index; templates only |

---

## Environment Variables

| Variable | Secret? | Notes |
|----------|---------|-------|
| `NEXT_PUBLIC_API_URL` | No | Build-time; production `https://api.amlakepaliz.ir` |
| `APP_ENV` | No | `production` enables strict validation |
| `JWT_SECRET` | **Yes** | Required; no default in production |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | No | Defaults `15m` / `168h` |
| `CORS_ORIGINS` | No | Comma-separated; no `*` in production |
| `MONGO_USERNAME` / `MONGO_PASSWORD` | **Yes** | URI-sensitive characters discouraged |
| `MONGO_DATABASE` | No | Default `amlak` |
| `REDIS_PASSWORD` | **Yes** | Applied to Redis server + API |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | **Yes** | Also mapped to API access/secret keys |
| `MINIO_BUCKET` | No | Default `amlak` |
| `LOG_LEVEL` / `LOG_FORMAT` | No | Production: `info` / `json` |

---

## Validation

| Check | Status | Notes |
|-------|--------|-------|
| Repository audit before modify | PASS | |
| `docker compose config` | PASS | Only published ports 80/443 |
| `docker compose build` | PASS | `api` + `frontend` built |
| Stack up (local) | PASS | All services healthy after Mongo user migration |
| Nginx → Frontend (`Host: amlakepaliz.ir`) | PASS | HTTPS 200 (self-signed) |
| Nginx → Frontend CRM host | PASS | `/login` 200 |
| Nginx → API `/health` | PASS | mongo/redis/minio reported ok |
| HTTP → HTTPS redirect | PASS | 301 |
| Security headers | PASS | nosniff / SAMEORIGIN / Referrer-Policy |
| Landing GET public | PASS | |
| Landing PUT anonymous | PASS | HTTP 401 |
| Redis requirepass | PASS | `NOAUTH` without password; `PONG` with |
| Mongo auth | PASS | ping with credentials |
| Host ports 3000/8080/27017/6379/9000/9001 | PASS | Not listening on host |
| JWT default in production | PASS | Process exits with error |
| Real DNS `amlakepaliz.ir` | MANUAL CHECK REQUIRED | |
| Let's Encrypt issuance | MANUAL CHECK REQUIRED | |
| Valid public TLS trust | MANUAL CHECK REQUIRED | Self-signed used locally |
| Offsite backup drill | MANUAL CHECK REQUIRED | |
| VPS resource limits | MANUAL CHECK REQUIRED | Specs unknown |
| MinIO least-privilege service account | NOT TESTED | API uses root keys over private network; changing needs MinIO admin design |
| Existing prod volume auth migration on VPS | MANUAL CHECK REQUIRED | Documented in DEPLOYMENT.md |

---

## Remaining Risks

1. **Historical Git secrets** (`Backend/.env`, past root `.env`) — rotate JWT/MinIO/any reused passwords.
2. **Mongo `MONGO_INITDB_*`** does not alter existing volumes — migration steps required once per volume.
3. **API uses MinIO root credentials** — acceptable on private Docker network; service accounts not implemented.
4. **CRM auth is client-side AuthGuard** — real enforcement is API JWT/RBAC (verified for landing writes).
5. **Self-signed TLS** until Let's Encrypt is completed on the VPS.
6. **No CSP** — intentionally omitted pending Frontend audit.
7. **Password characters** in Mongo URI can break `MONGO_URI` interpolation — avoid reserved URI chars.

---

## VPS Deployment Checklist

- [ ] DNS A/AAAA for apex, `www`, `crm`, `api`
- [ ] Firewall: 22 (restricted), 80, 443 only
- [ ] Copy `.env.production.example` → `.env`, fill strong secrets (`chmod 600`)
- [ ] Rotate any secret that ever lived in Git
- [ ] Install Docker Engine + Compose plugin
- [ ] Clone/deploy repo to `/opt/amlak` (or equivalent)
- [ ] Bootstrap or install LE certs into `deploy/nginx/certs/`
- [ ] `docker compose config && docker compose build && docker compose up -d`
- [ ] Verify health + HTTPS sites + API
- [ ] Configure certbot renew hook
- [ ] Schedule Mongo + MinIO backups to **offsite** storage ([BACKUP.md](./BACKUP.md))
- [ ] Test restore on staging
- [ ] Document rollback image/tag

---

## Backup / Restore

See [BACKUP.md](./BACKUP.md). Always back up **MongoDB and MinIO**; restore MinIO then Mongo (or ensure both complete before serving traffic).

---

## Rollback

1. `docker compose down` (**without** `-v`)
2. Check out previous known-good git revision
3. Restore previous `.env` from secure backup if needed
4. `docker compose up -d`
5. On data corruption: restore volumes per BACKUP.md

---

## Final Status

### READY WITH MANUAL CHECKS

Local Compose build, hardened networking, auth, CORS/JWT fail-closed behavior, and Nginx routing were validated. Remaining blockers for declaring full production readiness are **real DNS**, **Let's Encrypt**, **offsite backup verification**, **VPS sizing**, and **rotating historically committed secrets**.
