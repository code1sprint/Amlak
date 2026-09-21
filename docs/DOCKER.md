# Docker — راهنمای اجرا و استقرار AMLAK

این سند نحوهٔ بالا آوردن فرانت‌اند (Next.js)، بک‌اند (Go API)، MongoDB و Redis با Docker Compose را توضیح می‌دهد.

---

## معماری

```
                    ┌─────────────────┐
  مرورگر / گوشی ──► │ frontend :3000  │
                    └────────┬────────┘
                             │ NEXT_PUBLIC_API_URL
                             ▼
                    ┌─────────────────┐
                    │   api :8080     │
                    └────┬───────┬────┘
                         │       │
              ┌──────────┘       └──────────┐
              ▼                             ▼
     ┌────────────────┐           ┌────────────────┐
     │  mongo :27017  │           │  redis :6379   │
     └────────────────┘           └────────────────┘
```

| سرویس | کانتینر | پورت پیش‌فرض | نقش |
|--------|----------|---------------|------|
| `frontend` | `amlak-frontend` | `3000` | Next.js (production / standalone) |
| `api` | `amlak-api` | `8080` | Go Echo API |
| `mongo` | `amlak-mongo` | `27017` | دیتابیس |
| `redis` | `amlak-redis` | `6379` | سشن / کش |

شبکهٔ داخلی Compose: `amlak-net`  
داخل شبکه، API به Mongo و Redis با نام سرویس وصل می‌شود (`mongo:27017`, `redis:6379`).

---

## پیش‌نیاز

- Docker و Docker Compose v2
- از **ریشهٔ ریپو** (`AMLAK/`) کار کنید

---

## فایل‌های مهم

```
AMLAK/
├── docker-compose.yml      # استک کامل (فرانت + API + DB)
├── .env.example            # نمونهٔ متغیرهای محیطی
├── .env                    # تنظیمات واقعی (gitignore)
├── Backend/
│   ├── Dockerfile          # بیلد multi-stage API
│   ├── .dockerignore
│   ├── docker-compose.yml  # فقط Mongo + Redis (توسعهٔ لوکال)
│   └── Makefile
└── Frontend/
    ├── Dockerfile          # بیلد multi-stage Next.js
    ├── .dockerignore
    └── next.config.ts      # output: "standalone"
```

---

## راه‌اندازی سریع (استک کامل)

```bash
cd /path/to/AMLAK

cp .env.production.example .env
# JWT_SECRET و در صورت نیاز NEXT_PUBLIC_API_URL را ویرایش کنید

docker compose up --build -d
```

### دیپلوی production با تگ ثابت (پیشنهادی)

به‌جای `up --build` مستقیم روی سرور، از اسکریپت دیپلوی استفاده کنید تا هر نسخه تگ SHA داشته باشد و در صورت خرابی runtime به نسخهٔ قبلی برگردد:

```bash
./deploy/deploy.sh <git-sha>   # معمولاً توسط Drone
./deploy/rollback.sh           # برگشت دستی به تگ قبلی
```

متغیرهای ایمیج (اختیاری): `FRONTEND_IMAGE` / `API_IMAGE` — پیش‌فرض `amlak-frontend:latest` و `amlak-api:latest`.

وضعیت:

```bash
docker compose ps
curl http://localhost:8080/health
```

آدرس‌ها (روی همین ماشین):

- فرانت: http://localhost:3000  
- API: http://localhost:8080  
- Health: http://localhost:8080/health  

---

## توقف و شروع مجدد

```bash
# توقف کانتینرها (volumeها و دیتا باقی می‌مانند)
docker compose down

# شروع بدون بیلد مجدد
docker compose up -d

# شروع با بیلد (بعد از تغییر کد / Dockerfile / env بیلد فرانت)
docker compose up --build -d
```

پاک کردن دیتابیس و آپلودها همراه با کانتینرها:

```bash
docker compose down -v
```

> **هشدار:** `-v` ولوم‌های `mongo_data`، `redis_data` و `api_uploads` را حذف می‌کند.

---

## متغیرهای محیطی

فایل ریشه: `.env` (از روی `.env.example`).

| متغیر | توضیح |
|--------|--------|
| `FRONTEND_PORT` | پورت host برای فرانت (پیش‌فرض `3000`) |
| `APP_PORT` | پورت host برای API (پیش‌فرض `8080`) |
| `MONGO_PORT` / `REDIS_PORT` | پورت‌های host برای DB |
| `NEXT_PUBLIC_API_URL` | آدرس API از دید **مرورگر** (در بیلد فرانت bake می‌شود) |
| `NEXT_PUBLIC_CRM_URL` | آدرس CRM (مثلاً `https://crm.amlakepaliz.ir`)؛ در لوکال خالی بگذارید |
| `MONGO_DATABASE` | نام دیتابیس (پیش‌فرض `amlak`) |
| `JWT_SECRET` | کلید JWT — در محیط واقعی عوض شود |
| `LOG_LEVEL` / `LOG_FORMAT` | لاگ API |

Compose برای سرویس `api` مقدارهای زیر را **override** می‌کند تا داخل شبکهٔ Docker درست کار کنند:

- `MONGO_URI=mongodb://mongo:27017`
- `REDIS_ADDR=redis:6379`
- `UPLOAD_DIR=/app/uploads`

---

## دسترسی از گوشی / شبکهٔ محلی (LAN)

اگر سایت با IP ماشین باز می‌شود (مثلاً `http://10.63.152.166:3000`) ولی دیتا لود نمی‌شود، معمولاً علت این است که فرانت هنوز API را روی `http://localhost:8080` صدا می‌زند — روی گوشی، `localhost` یعنی خود گوشی.

### راه حل

1. در `.env`:

```env
NEXT_PUBLIC_API_URL=http://10.63.152.166:8080
```

IP را با IP فعلی ماشین خودتان جایگزین کنید.

2. فرانت را **بدون کش** دوباره بیلد کنید (چون `NEXT_PUBLIC_*` فقط در زمان build اعمال می‌شود):

```bash
docker compose build --no-cache frontend
docker compose up -d frontend
```

3. روی گوشی صفحه را hard-refresh کنید.

API باید از همان شبکه در دسترس باشد:

```bash
curl http://10.63.152.166:8080/health
```

---

## Volumeها

| Volume | محتوا |
|--------|--------|
| `amlak_mongo_data` | داده‌های MongoDB |
| `amlak_redis_data` | داده‌های Redis (AOF) |
| `amlak_api_uploads` | فایل‌های آپلود (`/app/uploads`) |

دیتای قدیمی پروژه (قبل از استک ریشه) ممکن است روی ولوم `backend_mongo_data` بوده باشد. یک‌بار با `mongodump` / `mongorestore` به `amlak-mongo` منتقل شده است.

کپی دستی آپلودها به کانتینر (در صورت نیاز):

```bash
docker cp ./Backend/uploads/. amlak-api:/app/uploads/
```

---

## حالت توسعهٔ لوکال API (بدون فرانت در Docker)

اگر فقط Mongo + Redis + MinIO را برای `go run` می‌خواهید:

```bash
cd Backend
make docker-up      # یا: docker compose up -d
make run            # API روی ماشین host
```

MinIO روی `localhost:9000` (API) و `localhost:9001` (console).
در `Backend/.env` مقدار `STORAGE_DRIVER=minio` و کلیدهای `MINIO_*` را با پیش‌فرض‌های compose هماهنگ کنید.

استک کامل از Makefile بک‌اند:

```bash
cd Backend
make docker-stack
make docker-stack-down
```

`Backend/docker-compose.yml` فقط infra است؛ استک کامل همان `../docker-compose.yml` است.

---

## جزئیات Dockerfileها

### Backend (`Backend/Dockerfile`)

- Stage بیلد: `golang:1.25-alpine` → باینری استاتیک
- Stage اجرا: `alpine:3.21`، یوزر غیرroot (`amlak`)
- Healthcheck روی `GET /health`
- پوشهٔ `/app/uploads` برای فایل‌ها

### Frontend (`Frontend/Dockerfile`)

- Stageها: `deps` → `builder` → `runtime` روی `node:22-alpine`
- `NEXT_PUBLIC_API_URL` به‌صورت build-arg وارد بیلد می‌شود
- خروجی Next با `output: "standalone"`
- Healthcheck روی پورت `3000`

---

## دستورات رایج عیب‌یابی

```bash
# لاگ‌ها
docker compose logs -f api
docker compose logs -f frontend

# وضعیت سلامت
docker compose ps
curl -s http://localhost:8080/health

# شمارش کالکشن‌های Mongo
docker exec amlak-mongo mongosh --quiet --eval '
  const d = db.getSiblingDB("amlak");
  d.getCollectionNames().sort().forEach(c =>
    print(c, d.getCollection(c).countDocuments())
  );
'

# بعد از تغییر NEXT_PUBLIC_API_URL حتماً no-cache
docker compose build --no-cache frontend && docker compose up -d frontend
```

---

## چک‌لیست قبل از استفاده در شبکه

1. `.env` ساخته شده و `JWT_SECRET` عوض شده باشد  
2. `NEXT_PUBLIC_API_URL` برای دسترسی از دستگاه‌های دیگر برابر IP/دامنهٔ قابل‌دسترس باشد  
3. فرانت بعد از تغییر آن URL با `--no-cache` بیلد شده باشد  
4. فایروال پورت‌های `3000` و `8080` را برای LAN باز کرده باشد  
5. `docker compose ps` همه سرویس‌ها را `healthy` نشان دهد  

---

## خلاصهٔ دستورات روزمره

| کار | دستور |
|-----|--------|
| بالا آوردن | `docker compose up -d` |
| بیلد + بالا | `docker compose up --build -d` |
| پایین آوردن | `docker compose down` |
| لاگ API | `docker compose logs -f api` |
| ری‌بیلد فرانت (LAN URL) | `docker compose build --no-cache frontend && docker compose up -d frontend` |
