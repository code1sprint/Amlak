# AMLAK — Backup & Restore (MongoDB + MinIO)

MongoDB stores metadata and **path references** (`/uploads/...`).  
MinIO stores the **file bytes**. Backing up only one side leaves the system inconsistent.

Redis holds sessions/cache and is **not** required for disaster recovery of business data (users re-login).

---

## What to back up

| Asset | Docker volume / location | Required |
|-------|--------------------------|----------|
| MongoDB | `amlak_mongo_data` | Yes |
| MinIO | `amlak_minio_data` | Yes |
| `.env` secrets | host path (outside Git) | Yes (secure store) |
| TLS material | `deploy/nginx/certs` or Let's Encrypt | Recommended |
| Redis | `amlak_redis_data` | Optional |

**Same-VPS-only backups are not enough.** Copy archives off-box (S3, another VPS, encrypted object storage).

---

## MongoDB backup

With authentication enabled:

```bash
cd /opt/amlak
set -a && source .env && set +a
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR=/var/backups/amlak
mkdir -p "$OUT_DIR"

docker compose exec -T mongo mongodump \
  -u "$MONGO_USERNAME" -p "$MONGO_PASSWORD" --authenticationDatabase admin \
  --db "$MONGO_DATABASE" --archive --gzip > "$OUT_DIR/mongo-$STAMP.gz"
```

Verify non-empty file:

```bash
ls -lh "$OUT_DIR/mongo-$STAMP.gz"
```

---

## MinIO backup

### Option A — volume tarball (simple)

```bash
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR=/var/backups/amlak
mkdir -p "$OUT_DIR"

docker run --rm \
  -v amlak_minio_data:/data:ro \
  -v "$OUT_DIR":/backup \
  alpine tar czf "/backup/minio-$STAMP.tgz" -C /data .
```

### Option B — `mc mirror` (selective / incremental)

Run MinIO Client on the Docker network and mirror bucket `amlak` to remote storage. Prefer this for large datasets.

---

## Offsite / remote copy

```bash
# Example: rsync to backup host
rsync -avz --progress /var/backups/amlak/ backup-user@backup-host:/backups/amlak/

# Or rclone to object storage
# rclone copy /var/backups/amlak remote:amlak-backups/
```

Encrypt at rest (age, gpg, or provider SSE) when storing offsite.

---

## Retention

Suggested starting policy (tune to disk and compliance):

| Cadence | Keep |
|---------|------|
| Daily | 7 days |
| Weekly | 4 weeks |
| Monthly | 6–12 months |

Automate with cron + deletion of old `mongo-*.gz` / `minio-*.tgz` files. **Test restores quarterly.**

---

## Restore order (critical)

1. Stop API writers: `docker compose stop api frontend nginx` (keep mongo/minio/redis if restoring in place).
2. **Restore MinIO files first** (or in parallel with Mongo if volumes are empty).
3. **Restore MongoDB second** so path references match objects.
4. Start stack: `docker compose up -d`.
5. Smoke-test `/health`, landing GET, a known `/uploads/...` URL, CRM login.

If Mongo is restored before MinIO on a partially empty bucket, the UI shows broken images until MinIO restore completes.

---

## Restore MongoDB

```bash
set -a && source .env && set +a
# Prefer restore into a running empty DB or after intentional wipe
gunzip -c /var/backups/amlak/mongo-YYYYMMDD.gz | \
  docker compose exec -T mongo mongorestore \
    -u "$MONGO_USERNAME" -p "$MONGO_PASSWORD" --authenticationDatabase admin \
    --archive --gzip --drop
```

**MANUAL CHECK REQUIRED:** confirm `--drop` impact before production use.

---

## Restore MinIO

```bash
docker compose stop minio api
docker run --rm \
  -v amlak_minio_data:/data \
  -v /var/backups/amlak:/backup \
  alpine sh -c 'rm -rf /data/* && tar xzf /backup/minio-YYYYMMDD.tgz -C /data'
docker compose up -d
```

---

## Restore testing

At least once before go-live:

1. Restore into a staging Compose project / separate volumes.
2. Verify document counts in Mongo and object counts in MinIO.
3. Open public landing media and one CRM property gallery.
4. Document time-to-restore.

---

## Related

- Object key layout: [STORAGE_MINIO.md](./STORAGE_MINIO.md)
- Deploy steps: [DEPLOYMENT.md](./DEPLOYMENT.md)
