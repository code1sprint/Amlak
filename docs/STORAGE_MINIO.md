# Backup & persistence (Mongo + MinIO)

## What survives `docker compose down`

Named volumes are kept unless you pass `-v`:

- `amlak_mongo_data` — database (includes image **paths/URLs**)
- `amlak_minio_data` — object files (WebP / PDF)
- `amlak_redis_data` — Redis AOF

**Never run `docker compose down -v` on VPS** unless you intend to wipe data.

## Object key layout

Mongo stores only public paths (e.g. `/uploads/properties/{publicId}/….webp`).
MinIO bucket keys mirror those paths (without the `/uploads` prefix):

| Domain | Key pattern | Mongo lookup |
|--------|-------------|--------------|
| Property images | `properties/{publicId}/{file}.webp` | `properties.publicId` |
| User avatar | `users/{userPublicId}/avatar.webp` | `users.publicId` |
| Agency logos | `agency/logo-{light\|dark}.webp` | agency profile URLs |
| Landing media | `landing/{kind}/{mediaId}.webp` | landing CMS fields / agent `id` |
| Deal documents | `deals/{dealCode}/{file}` | `deals.code` (fallback: deal id) |

Property image upload accepts optional `propertyId`. If omitted, the API allocates a new
`publicId`, stores files under that prefix, and returns `{ urls, propertyId }`. Create property
with the same `id` so Mongo and MinIO stay aligned.

## Backup (recommended)

```bash
# Mongo dump
docker exec amlak-mongo mongodump --archive=/tmp/amlak-mongo.archive --db=amlak
docker cp amlak-mongo:/tmp/amlak-mongo.archive ./backup-mongo.archive

# MinIO data volume (files)
docker run --rm -v amlak_minio_data:/data -v "$PWD":/backup alpine \
  tar czf /backup/backup-minio.tgz -C /data .
```

Restore is the reverse: restore Mongo archive, extract MinIO tarball into `minio_data`.

## Architecture

- Mongo stores only paths like `/uploads/properties/{publicId}/….webp`
- MinIO bucket `amlak` stores the bytes (private)
- API serves `/uploads/*` by streaming from MinIO (no public bucket needed)

## Local reset (dev only — wipes MinIO files)

```bash
docker compose down
docker volume rm amlak_minio_data
docker compose up --build -d
```

To also wipe Mongo (full clean slate):

```bash
docker compose down
docker volume rm amlak_minio_data amlak_mongo_data
docker compose up --build -d
```
