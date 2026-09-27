# AMLAK — Production Deployment (VPS + Nginx + Docker Compose)

Single-VPS production layout with **one** Docker Compose project (`name: amlak`).

Public entry: **Nginx only** on ports **80** and **443**.

| Host | Upstream |
|------|----------|
| `https://amlakepaliz.ir` | `frontend:3000` (public website; `/login` + CRM paths → `crm`) |
| `https://crm.amlakepaliz.ir` | `frontend:3000` (same Next.js app / CRM; `/` → `/login`) |
| `https://api.amlakepaliz.ir` | `api:8080` |
| `https://ci.amlakepaliz.ir` | `drone:80` (Drone CI) |

Do **not** publish host ports for frontend, API, MongoDB, Redis, MinIO, Drone, or the Drone runner.

---

## 1. VPS preparation

- Ubuntu 22.04/24.04 (or similar) with a public IPv4
- Open firewall: **80/tcp**, **443/tcp**, and **22/tcp** (SSH only from trusted IPs if possible)
- Create a non-root deploy user with Docker group access
- Set timezone (`timedatectl`) if needed

**MANUAL CHECK REQUIRED:** CPU/RAM/disk sizing for this workload.

---

## 2. Docker installation

```bash
# Official Docker Engine + Compose plugin (example for Ubuntu)
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
# re-login, then:
docker version
docker compose version
```

### Docker Hub mirror (required on Iranian IPs)

Docker Hub (`registry-1.docker.io`) returns **403** from this VPS (export-control block). `registry-mirrors` in the **host** daemon applies to `docker pull` / `FROM` images (`golang`, `node`, `alpine`, `nginx`, …). It does **not** reliably apply to `# syntax=docker/dockerfile:1`, which is why the app Dockerfiles omit that line.

```bash
# Merge into /etc/docker/daemon.json if the file already has other keys.
sudo tee /etc/docker/daemon.json >/dev/null <<'EOF'
{
  "registry-mirrors": [
    "https://docker.arvancloud.ir",
    "https://mirror.gcr.io"
  ]
}
EOF

sudo systemctl restart docker
docker info | grep -A5 'Registry Mirrors'
docker pull alpine:3.21
```

Restarting `docker` briefly interrupts Compose unless `live-restore` is enabled. After this, `./deploy/deploy.sh` and `docker compose build` use the mirror without login to Hub.

**Do not** add `insecure-registries` for these HTTPS mirrors.

---

## 3. Repository deployment

```bash
git clone <YOUR_REPO_URL> /opt/amlak
cd /opt/amlak
```

Or rsync/scp a release tarball. Keep `.env` only on the server.

---

## 4. Environment configuration

```bash
cp .env.production.example .env
chmod 600 .env
```

Fill **all** required secrets:

| Variable | Notes |
|----------|--------|
| `JWT_SECRET` | `openssl rand -hex 32` — no default in production |
| `MONGO_USERNAME` / `MONGO_PASSWORD` | Avoid `@ : / # ?` (URI encoding) |
| `REDIS_PASSWORD` | Used by Redis `--requirepass` and the API |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | Password length ≥ 8 |
| `NEXT_PUBLIC_API_URL` | Must be `https://api.amlakepaliz.ir` **before** frontend build |
| `NEXT_PUBLIC_CRM_URL` | Must be `https://crm.amlakepaliz.ir` **before** frontend build (auth redirects + host proxy) |
| `CORS_ORIGINS` | `https://amlakepaliz.ir,https://crm.amlakepaliz.ir` |

If `Backend/.env` or a root `.env` with weak secrets ever existed in Git history, **rotate** those credentials.

**Mongo note:** `MONGO_INITDB_*` applies only on **first** empty `mongo_data` volume. Existing unauthenticated volumes need a manual auth migration (below).

### Mongo auth migration (existing volume without users)

Compose always starts `mongod --auth`. If the volume was created without a root user:

1. Temporarily comment out `command: ["mongod", "--bind_ip_all", "--auth"]` and `docker compose up -d mongo`.
2. Create the root user:

```bash
set -a && source .env && set +a
docker compose exec mongo mongosh --eval "
  db.getSiblingDB('admin').createUser({
    user: '${MONGO_USERNAME}',
    pwd: '${MONGO_PASSWORD}',
    roles: [ { role: 'root', db: 'admin' } ]
  })
"
```

3. Restore the `--auth` command and `docker compose up -d mongo`.

Alternatively, on a **non-production** empty start: `docker compose down` then remove only `amlak_mongo_data` (data loss) and bring the stack up again so `MONGO_INITDB_*` runs.

---

## 5. DNS configuration

Create A/AAAA records pointing to the VPS:

```text
amlakepaliz.ir
www.amlakepaliz.ir
crm.amlakepaliz.ir
api.amlakepaliz.ir
```

Wait for propagation before issuing Let's Encrypt certificates.

**MANUAL CHECK REQUIRED** on the real DNS provider.

---

## 6. Nginx configuration

Configs live under `deploy/nginx/`:

```text
deploy/nginx/
├── nginx.conf
├── conf.d/amlak.conf
├── snippets/
│   ├── proxy-params.conf
│   ├── security-headers.conf
│   └── ssl-params.conf
├── certs/          # fullchain.pem + privkey.pem (not in Git)
└── generate-self-signed.sh
```

Compose mounts these into the `nginx` service. No Caddy.

---

## 7. TLS / Let's Encrypt

### Bootstrap (smoke test only)

```bash
./deploy/nginx/generate-self-signed.sh
```

Browsers will warn; replace before real traffic.

### Production (certbot webroot)

1. Ensure DNS points to the VPS and port 80 is reachable.
2. Start the stack so Nginx serves `/.well-known/acme-challenge/` from volume `certbot_www`.
3. On the host:

```bash
# Install certbot (host)
sudo apt-get update && sudo apt-get install -y certbot

# Issue a SAN certificate for all hostnames
sudo certbot certonly --webroot \
  -w /var/lib/docker/volumes/amlak_certbot_www/_data \
  -d amlakepaliz.ir -d www.amlakepaliz.ir \
  -d crm.amlakepaliz.ir -d api.amlakepaliz.ir \
  --email YOU@EXAMPLE.com --agree-tos --no-eff-email
```

4. Copy or symlink live certs into Compose mount:

```bash
sudo cp /etc/letsencrypt/live/amlakepaliz.ir/fullchain.pem deploy/nginx/certs/fullchain.pem
sudo cp /etc/letsencrypt/live/amlakepaliz.ir/privkey.pem deploy/nginx/certs/privkey.pem
sudo chmod 644 deploy/nginx/certs/fullchain.pem
sudo chmod 600 deploy/nginx/certs/privkey.pem
docker compose exec nginx nginx -s reload
```

### Renewal

```bash
sudo certbot renew --deploy-hook 'cd /opt/amlak && \
  cp /etc/letsencrypt/live/amlakepaliz.ir/fullchain.pem deploy/nginx/certs/fullchain.pem && \
  cp /etc/letsencrypt/live/amlakepaliz.ir/privkey.pem deploy/nginx/certs/privkey.pem && \
  docker compose exec nginx nginx -s reload'
```

Install a systemd timer or rely on certbot's default cron/`certbot.timer`.

**MANUAL CHECK REQUIRED:** end-to-end LE issuance on the real VPS.

---

## 8. Docker build

```bash
cd /opt/amlak
docker compose config          # validate
docker compose build
```

`NEXT_PUBLIC_API_URL` is a **build-arg**. Changing it later requires:

```bash
docker compose build --no-cache frontend
docker compose up -d frontend nginx
```

---

## 9. Docker Compose up

```bash
docker compose up -d
docker compose ps
```

One project only: `amlak`. Services: `nginx`, `frontend`, `api`, `mongo`, `redis`, `minio`.

---

## 10. Health checks

```bash
docker compose ps
docker compose exec api wget -qO- http://127.0.0.1:8080/health
docker compose exec frontend wget -qO- http://127.0.0.1:3000/ >/dev/null && echo frontend_ok
docker compose exec nginx wget -q --spider http://127.0.0.1/ && echo nginx_http_ok
```

---

## 11–13. Frontend / CRM / API verification

From a machine with DNS resolving to the VPS:

```bash
curl -I https://amlakepaliz.ir
curl -I https://amlakepaliz.ir/login       # expect 301 → crm…/login
curl -I https://crm.amlakepaliz.ir          # expect 302 → /login
curl -I https://crm.amlakepaliz.ir/login    # expect 200
curl -sS https://api.amlakepaliz.ir/health
curl -sS https://api.amlakepaliz.ir/api/v1/landing | head
```

CRM root is redirected by Nginx to `/login`. Dashboard routes (`/dashboard`, …) use client-side `AuthGuard`; login posts to the API.

**MANUAL CHECK REQUIRED** without real DNS/TLS.

---

## 14–16. Mongo / Redis / MinIO verification

```bash
# Mongo (auth)
docker compose exec mongo mongosh -u "$MONGO_USERNAME" -p "$MONGO_PASSWORD" \
  --authenticationDatabase admin --eval 'db.adminCommand({ ping: 1 })'

# Redis (auth)
docker compose exec redis sh -c 'redis-cli -a "$REDIS_PASSWORD" ping'

# MinIO (internal only — no public 9000/9001)
docker compose exec minio curl -f http://127.0.0.1:9000/minio/health/live
```

### MinIO console via SSH tunnel (not public)

```bash
ssh -L 9001:127.0.0.1:9001 user@VPS
# Then from another terminal on the VPS (MinIO has no host publish):
# Use docker port publish temporarily only on 127.0.0.1 if needed, e.g.:
#   docker compose exec minio ...
# Recommended: `docker run` mc client inside the network, or:
ssh -N -L 9000:amlak-minio:9000 -L 9001:amlak-minio:9001 user@VPS
```

Because MinIO has **no host ports**, tunnel to the container IP or add a temporary `ports: ["127.0.0.1:9001:9001"]` override for admin sessions only.

---

## 17. Backup verification

Follow [BACKUP.md](./BACKUP.md). Confirm offsite copies exist.

---

## 18. Rollback

1. Keep previous image tags / `docker compose` project history.
2. Restore `.env` from secure backup if needed.
3. `docker compose down` (without `-v`).
4. Check out previous git revision.
5. `docker compose up -d`.
6. If data corruption: restore Mongo + MinIO from backup (**order** in BACKUP.md).

Never `docker compose down -v` on production.

---

## Architecture notes (from repository audit)

- **One Next.js app** serves public (`/`, `/listings`) and CRM (`(dashboard)/*` + `/login`). Hostname split is Nginx + Next proxy: apex CRM paths → `crm.amlakepaliz.ir`; CRM exact `/` → `/login`. Do not run two frontend containers.
- Files: private MinIO bucket; API streams `/uploads/*`.
- Landing **GET** is public; **PUT**/media upload require JWT + `SETTINGS.UPDATE`.
- JWT default secret is **rejected** when `APP_ENV=production`.

---

## Drone CI setup

Pipeline file: `.drone.yml` (push to `main` → compile checks → tagged image deploy via `./deploy/deploy.sh`).

Production deploy flow:

1. CI builds/vets frontend and backend (fail fast).
2. SSH to the VPS: `git pull origin main && ./deploy/deploy.sh $DRONE_COMMIT_SHA`.
3. Script builds `amlak-frontend:<sha>` / `amlak-api:<sha>`, switches Compose to those tags, waits for health, smoke-tests, and auto-rollbacks on failure.
4. Manual rollback: `./deploy/rollback.sh` (uses `deploy/state/previous`).

### Secrets in `.env` (Compose → Drone server)

| Variable | Source |
|----------|--------|
| `DRONE_GITHUB_CLIENT_ID` | GitHub OAuth App → Client ID |
| `DRONE_GITHUB_CLIENT_SECRET` | GitHub OAuth App → Client secret |
| `DRONE_RPC_SECRET` | Shared server↔runner secret (`openssl rand -hex 16`) |

Create the OAuth App at GitHub → Settings → Developer settings → OAuth Apps:

- **Homepage URL:** `https://ci.amlakepaliz.ir`
- **Authorization callback URL:** `https://ci.amlakepaliz.ir/login`

Filling real Client ID/Secret is a **manual** step outside Compose/repo config.

### Secrets in Drone UI (not in `.env`)

Repo → **Settings → Secrets** (used by the `deploy` step via `from_secret`):

| Secret name | Purpose |
|-------------|---------|
| `deploy_host` | Production SSH host |
| `deploy_user` | SSH username |
| `deploy_ssh_key` | Private SSH key for deploy |

### Security warning — Docker socket

`drone-runner` mounts the **host** `/var/run/docker.sock`. Anyone who can push a pipeline that the runner accepts effectively has Docker control on that host. Restrict repo activation, trusted users, and who can edit `.drone.yml`.
