# Drone CI در پروژه AMLAK

این سند خلاصهٔ کارهایی است که برای اضافه‌کردن **Drone CI** به استک Dockerized پروژه AMLAK انجام شده، و راهنمای راه‌اندازی/استفادهٔ بعدی.

---

## هدف

- اجرای CI/CD روی همین سرور production (داخل همان `docker-compose.yml`)
- دسترسی عمومی فقط از طریق Nginx روی دامنه `ci.amlakepaliz.ir`
- اتصال به GitHub به‌عنوان Git provider (OAuth)
- با هر push به شاخه `main`: build فرانت‌اند و بک‌اند، سپس دیپلوی روی سرور با SSH

---

## معماری (خلاصه)

```
GitHub push (main)
       │
       ▼
 https://ci.amlakepaliz.ir  →  nginx:443  →  drone:80
                                              │
                                         drone-runner
                                              │
                                    Docker socket هاست
                                              │
                         stepها: node / golang / appleboy-ssh
                                              │
                                    SSH → سرور production
         git pull && ./deploy/deploy.sh $DRONE_COMMIT_SHA
           → docker compose build (تگ = git SHA)
           → up --wait + smoke (/health و frontend)
           → در صورت شکست: rollback به تگ قبلی
```

| سرویس | Image | کانتینر | نقش |
|--------|--------|----------|-----|
| `drone` | `drone/drone:2` | `amlak-drone` | سرور Drone (UI + API + هماهنگی pipeline) |
| `drone-runner` | `drone/drone-runner-docker:1` | `amlak-drone-runner` | اجرای stepها داخل کانتینرهای موقت |

الگوی شبکه مثل بقیه سرویس‌هاست:

- عضویت در `amlak-net`
- فقط `expose` (بدون `ports` عمومی) — ورودی عمومی فقط Nginx روی ۸۰/۴۴۳
- `restart: unless-stopped`
- `logging: *default-logging`
- volume نام‌دار `drone_data` برای `/data` سرور Drone

---

## فایل‌های تغییر‌یافته / ایجادشده

| فایل | نوع تغییر | توضیح |
|------|-----------|--------|
| `docker-compose.yml` | ویرایش | افزودن `drone`، `drone-runner`، volumeی `drone_data` |
| `.env.production.example` | ویرایش | سه متغیر Drone با کامنت (بدون مقدار واقعی) |
| `deploy/nginx/conf.d/amlak.conf` | ویرایش | دامنه `ci` در HTTP redirect + server block HTTPS → `drone:80` (+ WebSocket) |
| `deploy/nginx/generate-self-signed.sh` | ویرایش | اضافه شدن `ci.amlakepaliz.ir` به `subjectAltName` |
| `.drone.yml` | **جدید** | تعریف pipeline `amlak-ci` |
| `docs/DEPLOYMENT.md` | ویرایش | جدول دامنه + بخش Drone CI setup (انگلیسی) |
| `docs/Nginx.md` | ویرایش | چهار دامنه + جریان درخواست |
| `docs/DRONE.md` | **جدید** | همین سند |

سرویس‌های قبلی (`nginx`, `frontend`, `api`, `mongo`, `redis`, `minio`) از نظر ساختاری دست نخورده‌اند؛ فقط Nginx برای دامنه جدید و اسکریپت گواهی به‌روز شده‌اند.

---

## جزئیات تغییرات

### ۱. Docker Compose

**`drone`**

- متغیرهای اجباری از `.env` با الگوی `${VAR:?...}`:
  - `DRONE_GITHUB_CLIENT_ID`
  - `DRONE_GITHUB_CLIENT_SECRET`
  - `DRONE_RPC_SECRET`
- ثابت‌ها:
  - `DRONE_SERVER_HOST=ci.amlakepaliz.ir`
  - `DRONE_SERVER_PROTO=https`
- داده پایدار: volume `drone_data` → `/data`

**`drone-runner`**

- `DRONE_RPC_HOST=drone` ، `DRONE_RPC_PROTO=http`
- همان `DRONE_RPC_SECRET`
- `DRONE_RUNNER_CAPACITY=2`
- mount: `/var/run/docker.sock` (تنها سرویس با دسترسی به Docker هاست)
- `depends_on: [drone]`

### ۲. Nginx

- روی پورت ۸۰: `ci.amlakepaliz.ir` به لیست `server_name` ریدایرکت HTTPS اضافه شد (به‌جز `/.well-known/acme-challenge/`).
- روی پورت ۴۴۳: server block جدید با همان snippetsهای SSL و security headers.
- پروکسی به `drone:80` با هدرهای `Upgrade` و `Connection` برای WebSocket (لاگ زنده UI).

### ۳. Pipeline (`.drone.yml`)

| Step | Image | کار |
|------|--------|-----|
| `build-frontend` | `node:20-alpine` | در `Frontend/`: registry لیارا + `npm ci && npm run build` (fail-fast قبل از Docker) |
| `build-and-vet-backend` | `golang:1.26-alpine` | در `Backend/`: `GOPROXY` میرور Abrha + `go build ./... && go vet ./...` |
| `deploy` | `appleboy/drone-ssh` | SSH: `git pull` سپس `./deploy/deploy.sh $DRONE_COMMIT_SHA` |

### دیپلوی نسخه‌دار (image tags)

به‌جای `docker compose up --build` مستقیم، اسکریپت `deploy/deploy.sh`:

1. ایمیج‌های `amlak-frontend:<sha>` و `amlak-api:<sha>` را می‌سازد
2. با `--no-build --wait` استک را روی همان تگ‌ها بالا می‌آورد
3. smoke check می‌زند (`api /health` و صفحهٔ frontend)
4. اگر fail شود، به تگ‌های ذخیره‌شده در `deploy/state/previous` برمی‌گردد
5. در موفقیت، وضعیت را در `deploy/state/current` (و `.env.images`) می‌نویسد

Rollback دستی روی سرور:

```bash
cd /opt/amlak
./deploy/rollback.sh
```

> روی این VPS بیلد و اجرا روی همان Docker host هستند (بدون registry خارجی). برای registry بعدی کافی است `FRONTEND_IMAGE_PREFIX` / `API_IMAGE_PREFIX` را به مسیر registry تنظیم کنید.

- Trigger: فقط `push` به `main`
- Secretهای دیپلوی فقط از پنل Drone (`from_secret`) — هیچ secretی داخل YAML نیست

---

## راه‌اندازی عملیاتی (چک‌لیست)

### الف) متغیرهای `.env` (روی سرور)

```bash
DRONE_GITHUB_CLIENT_ID=...
DRONE_GITHUB_CLIENT_SECRET=...
DRONE_RPC_SECRET=...   # مثلاً: openssl rand -hex 16
```

منبع Client ID/Secret: **GitHub → Settings → Developer settings → OAuth Apps**

- Homepage: `https://ci.amlakepaliz.ir`
- Authorization callback: `https://ci.amlakepaliz.ir/login`

> فایل `.env` را هرگز commit نکنید.

### ب) DNS و TLS

1. رکورد A/AAAA برای `ci.amlakepaliz.ir` → IP همان VPS
2. گواهی TLS باید این hostname را در SAN داشته باشد:
   - موقت: `./deploy/nginx/generate-self-signed.sh`
   - پروداکشن: صدور/تمدید Let's Encrypt با `-d ci.amlakepaliz.ir` و کپی به `deploy/nginx/certs/`

### ج) بالا آوردن سرویس‌ها

```bash
cd /opt/amlak   # یا مسیر واقعی پروژه روی سرور
docker compose up -d drone drone-runner
docker compose exec nginx nginx -s reload
# یا کل استک:
# docker compose up --build -d
```

بررسی:

```bash
docker compose ps
docker compose logs -f drone drone-runner
```

### د) پنل Drone

1. باز کردن `https://ci.amlakepaliz.ir`
2. لاگین با GitHub
3. Activate کردن ریپوی AMLAK
4. در **Settings → Secrets** تنظیم:

| نام Secret | کاربرد |
|------------|--------|
| `deploy_host` | آدرس/IP سرور SSH |
| `deploy_user` | کاربر SSH |
| `deploy_ssh_key` | کلید خصوصی SSH برای دیپلوی |

### هـ) تست

یک push به `main` بزنید و در UI وضعیت سه step را ببینید.

---

## هشدار امنیتی

`drone-runner` به **Docker socket هاست** دسترسی دارد. هر کسی که بتواند pipeline قابل‌اجرا روی این runner بنویسد، عملاً کنترل Docker روی همان ماشین را دارد.

پیشنهادها:

- فقط ریپوهای مورد اعتماد را Activate کنید
- دسترسی push به `main` را محدود کنید
- کلید SSH دیپلوی را با کمترین دسترسی لازم بسازید
- `DRONE_RPC_SECRET` را قوی و محرمانه نگه دارید

---

## ارتباط با سایر مستندات

- جزئیات Nginx و دامنه‌ها: [Nginx.md](./Nginx.md)
- دیپلوی کلی VPS و TLS: [DEPLOYMENT.md](./DEPLOYMENT.md) (بخش *Drone CI setup*)

---

## وضعیت انجام‌شده در زمان پیاده‌سازی

- [x] افزودن سرویس‌های Drone به Compose
- [x] پروکسی Nginx برای `ci.amlakepaliz.ir`
- [x] به‌روزرسانی اسکریپت self-signed و مستندات Nginx/DEPLOYMENT
- [x] ایجاد `.drone.yml`
- [x] اعتبارسنجی: `docker compose config`، `nginx -t`، ساختار YAML پایپ‌لاین
- [ ] پر کردن `.env` روی سرور (دستی — خارج از کد)
- [ ] DNS + TLS برای `ci`
- [ ] لاگین OAuth و Activate ریپو
- [ ] Secretهای دیپلوی در پنل Drone
- [ ] اولین اجرای موفق روی `main`
