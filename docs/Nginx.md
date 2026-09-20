این فولدر **reverse proxy** پروژه AMLAK است: ترافیک HTTP/HTTPS را می‌گیرد و به Frontend و API داخل Docker می‌فرستد.

ساختار کلی:

```
deploy/nginx/
├── nginx.conf                 # تنظیمات سراسری Nginx
├── conf.d/amlak.conf          # تعریف دامنه‌ها و مسیرها
├── snippets/                  # قطعات مشترک قابل include
│   ├── ssl-params.conf
│   ├── security-headers.conf
│   └── proxy-params.conf
├── certs/                     # گواهی‌های TLS
└── generate-self-signed.sh    # ساخت گواهی موقت
```

در `docker-compose` این‌ها به داخل کانتینر mount می‌شوند:
- `nginx.conf` → `/etc/nginx/nginx.conf`
- `conf.d/` → `/etc/nginx/conf.d/`
- `snippets/` → `/etc/nginx/amlak/snippets/`
- `certs/` → `/etc/nginx/certs/`

---

## 1. `nginx.conf` — تنظیمات اصلی

```1:3:deploy/nginx/nginx.conf
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;
```

| خط | معنی |
|---|---|
| `worker_processes auto` | تعداد worker برابر تعداد CPU؛ برای استفاده بهتر از هسته‌ها |
| `error_log ... warn` | لاگ خطا در سطح warning و بالاتر |
| `pid ...` | فایل PID پروسس اصلی Nginx |

```5:7:deploy/nginx/nginx.conf
events {
    worker_connections 1024;
}
```

هر worker حداکثر ۱۰۲۴ اتصال همزمان می‌پذیرد.

```9:11:deploy/nginx/nginx.conf
http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;
```

شروع بلوک HTTP؛ MIME types را لود می‌کند؛ اگر نوع فایل شناخته نشود، باینری در نظر گرفته می‌شود.

```13:18:deploy/nginx/nginx.conf
    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    ...
                    'rt=$request_time';

    access_log /var/log/nginx/access.log main;
```

فرمت لاگ دسترسی: IP، درخواست، وضعیت، حجم، referer، user-agent، و **زمان پاسخ** (`rt=`).

```20:25:deploy/nginx/nginx.conf
    sendfile        on;
    tcp_nopush      on;
    tcp_nodelay     on;
    keepalive_timeout 65;
    server_tokens   off;
```

| خط | معنی |
|---|---|
| `sendfile` | انتقال فایل بهینه در کرنل |
| `tcp_nopush` | بسته‌های کامل‌تر قبل از ارسال |
| `tcp_nodelay` | تأخیر کمتر برای داده‌های کوچک |
| `keepalive_timeout 65` | اتصال keep-alive تا ۶۵ ثانیه |
| `server_tokens off` | نسخه Nginx در هدرها نشان داده نشود (امنیت) |

```27:28:deploy/nginx/nginx.conf
    # Docker embedded DNS — re-resolve upstreams when containers recreate.
    resolver 127.0.0.11 valid=10s ipv6=off;
```

DNS داخلی Docker. هر ۱۰ ثانیه دوباره resolve می‌کند تا اگر کانتینر `frontend`/`api` ری‌استارت شد، IP جدید گرفته شود. به‌خاطر همین در `amlak.conf` از متغیر (`$frontend_upstream`) برای `proxy_pass` استفاده شده.

```29:30:deploy/nginx/nginx.conf
    # Uploads (property images / deal docs) — keep aligned with UPLOAD_MAX_MB (+ overhead).
    client_max_body_size 12m;
```

حداکثر حجم body درخواست (آپلود تصویر/سند) ۱۲ مگابایت.

```32:33:deploy/nginx/nginx.conf
    include /etc/nginx/conf.d/*.conf;
}
```

همه فایل‌های `conf.d` (یعنی `amlak.conf`) را لود می‌کند.

---

## 2. `conf.d/amlak.conf` — منطق دامنه‌ها

### کامنت ابتدایی
چهار دامنه:
- `amlakepaliz.ir` → سایت عمومی → `frontend:3000`
- `crm.amlakepaliz.ir` → CRM (همان اپ Next) → `frontend:3000`
- `api.amlakepaliz.ir` → بک‌اند → `api:8080`
- `ci.amlakepaliz.ir` → Drone CI → `drone:80`

گواهی باید در `/etc/nginx/certs/fullchain.pem` و `privkey.pem` باشد.

### WebSocket map (۱۲–۱۵)

```12:15:deploy/nginx/conf.d/amlak.conf
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}
```

اگر هدر `Upgrade` باشد → `Connection: upgrade` (برای WebSocket/HMR)؛ وگرنه `close`.

---

### Server ۱: HTTP روی پورت ۸۰ (۲۰–۳۲)

```20:32:deploy/nginx/conf.d/amlak.conf
server {
    listen 80;
    listen [::]:80;
    server_name amlakepaliz.ir www.amlakepaliz.ir crm.amlakepaliz.ir api.amlakepaliz.ir ci.amlakepaliz.ir;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}
```

| بخش | کار |
|---|---|
| `listen 80` / `[::]:80` | IPv4 و IPv6 روی HTTP |
| `server_name` | هر پنج hostname (چهار دامنه + `www`) |
| `/.well-known/acme-challenge/` | مسیر تأیید Let's Encrypt (Certbot) |
| بقیه مسیرها | ریدایرکت دائمی ۳۰۱ به HTTPS |

---

### Server ۲: سایت عمومی HTTPS (۳۷–۵۹)

```37:59:deploy/nginx/conf.d/amlak.conf
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name amlakepaliz.ir www.amlakepaliz.ir;
    ...
    if ($host = www.amlakepaliz.ir) {
        return 301 https://amlakepaliz.ir$request_uri;
    }

    location / {
        set $frontend_upstream frontend:3000;
        proxy_pass http://$frontend_upstream;
        include .../proxy-params.conf;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }
}
```

| خط | معنی |
|---|---|
| `listen 443 ssl` | HTTPS |
| `http2 on` | HTTP/2 |
| includeهای SSL و security | گواهی + هدرهای امنیتی |
| `if www` | `www` به apex بدون www ریدایرکت می‌شود |
| `set $frontend_upstream` | نام سرویس Docker (با resolver دوباره resolve می‌شود) |
| `proxy_pass` | پروکسی به Next.js روی ۳۰۰۰ |
| `Upgrade` / `Connection` | پشتیبانی احتمالی WebSocket |

---

### Server ۳: CRM (۶۴–۸۵)

مثل سایت عمومی، ولی فقط `crm.amlakepaliz.ir`.

```74:76:deploy/nginx/conf.d/amlak.conf
    location = / {
        return 302 /login;
    }
```

فقط ریشهٔ دقیق `/` → ریدایرکت موقت به `/login`. بقیه مسیرها (`/dashboard`، assetها و …) عادی پروکسی می‌شوند.

---

### Server ۴: API (۹۰–۱۰۴)

```99:103:deploy/nginx/conf.d/amlak.conf
    location / {
        set $api_upstream api:8080;
        proxy_pass http://$api_upstream;
        include .../proxy-params.conf;
    }
```

همه ترافیک `api.amlakepaliz.ir` به بک‌اند روی پورت ۸۰۸۰ می‌رود. هدر Upgrade اینجا نیست چون API معمولاً WebSocket از این مسیر ندارد.

---

### Server ۵: Drone CI (`ci.amlakepaliz.ir`)

مثل سایت عمومی از نظر SSL و security headers؛ upstream برابر `drone:80`. هدرهای `Upgrade` / `Connection` برای WebSocket لاگ زندهٔ UI در Drone الزامی‌اند.

---

## 3. `snippets/ssl-params.conf`

```1:9:deploy/nginx/snippets/ssl-params.conf
ssl_certificate     /etc/nginx/certs/fullchain.pem;
ssl_certificate_key /etc/nginx/certs/privkey.pem;

ssl_session_timeout 1d;
ssl_session_cache shared:SSL:10m;
ssl_session_tickets off;

ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;
```

| خط | معنی |
|---|---|
| `ssl_certificate` | زنجیره گواهی (کلاینت + intermediate) |
| `ssl_certificate_key` | کلید خصوصی |
| `ssl_session_timeout 1d` | نشست TLS تا ۱ روز کش می‌شود |
| `ssl_session_cache shared:SSL:10m` | کش مشترک ۱۰ مگابایتی بین workerها |
| `ssl_session_tickets off` | تیکت نشست خاموش (امن‌تر در محیط چند سرور) |
| `TLSv1.2` / `1.3` | فقط پروتکل‌های مدرن؛ SSL قدیمی و TLS 1.0/1.1 ممنوع |
| `prefer_server_ciphers off` | در TLS 1.3 اولویت cipher با کلاینت است |

---

## 4. `snippets/security-headers.conf`

```1:5:deploy/nginx/snippets/security-headers.conf
# Conservative headers — CSP omitted until Frontend policy is audited.
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
```

| هدر | اثر |
|---|---|
| `nosniff` | مرورگر MIME را حدس نزند |
| `SAMEORIGIN` | فقط همان origin می‌تواند صفحه را در iframe بگذارد |
| `Referrer-Policy` | referer فقط به origin هم‌سطح/امن‌تر ارسال شود |
| `Permissions-Policy` | دوربین/میکروفون/موقعیت جغرافیایی غیرفعال |
| CSP | عمداً نیست تا سیاست Frontend بررسی شود |

`always` یعنی حتی روی پاسخ‌های خطا هم هدر اضافه شود.

---

## 5. `snippets/proxy-params.conf`

```1:10:deploy/nginx/snippets/proxy-params.conf
proxy_http_version 1.1;
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-Host  $host;
proxy_set_header Connection        "";
proxy_connect_timeout 5s;
proxy_send_timeout    60s;
proxy_read_timeout    60s;
```

| خط | معنی |
|---|---|
| `proxy_http_version 1.1` | برای keep-alive و WebSocket لازم است |
| `Host` | دامنه اصلی که کاربر زده |
| `X-Real-IP` | IP واقعی کلاینت |
| `X-Forwarded-For` | زنجیره پروکسی‌ها |
| `X-Forwarded-Proto` | `http` یا `https` (برای ساخت URL درست در اپ) |
| `X-Forwarded-Host` | hostname اصلی |
| `Connection ""` | keep-alive به upstream (خالی = پیش‌فرض خوب برای HTTP/1.1) |
| timeoutها | اتصال ۵ث؛ ارسال/خواندن ۶۰ث |

---

## 6. `generate-self-signed.sh`

```1:17:deploy/nginx/generate-self-signed.sh
#!/usr/bin/env bash
# Bootstrap TLS for first-time / local smoke tests.
# Production MUST replace these with Let's Encrypt (see docs/DEPLOYMENT.md).
set -euo pipefail
...
openssl req -x509 -nodes -newkey rsa:2048 -days 30 \
  -keyout "$DIR/privkey.pem" \
  -out "$DIR/fullchain.pem" \
  -subj "/CN=amlakepaliz.ir" \
  -addext "subjectAltName=DNS:amlakepaliz.ir,DNS:www...,DNS:crm...,DNS:api...,DNS:ci..."
```

| بخش | معنی |
|---|---|
| `set -euo pipefail` | خطا → خروج؛ متغیر تعریف‌نشده → خطا |
| `DIR=.../certs` | خروجی کنار اسکریپت |
| `-x509` | گواهی خودامضا (نه CSR) |
| `-nodes` | کلید بدون passphrase |
| `rsa:2048` | کلید ۲۰۴۸ بیتی |
| `-days 30` | اعتبار ۳۰ روز |
| SAN | همه دامنه‌ها (از جمله `ci.amlakepaliz.ir`) روی یک گواهی |

فقط برای راه‌اندازی اولیه / تست؛ در پروداکشن باید با Let's Encrypt عوض شود.

---

## 7. `certs/`

| فایل | نقش |
|---|---|
| `README.md` | راهنما: باید `fullchain.pem` و `privkey.pem` باشد؛ کلید واقعی commit نشود |
| `.gitignore` (`certs/*` + `!.gitkeep`) | همه محتویات ignore؛ فقط `.gitkeep` در git بماند |
| `.gitkeep` | پوشه خالی را در git نگه می‌دارد |

---

## جریان درخواست (خلاصه)

```
کاربر → :80 یا :443 (nginx)
         ├─ HTTP → ACME یا ریدایرکت HTTPS
         ├─ amlakepaliz.ir      → frontend:3000
         ├─ crm.amlakepaliz.ir  → / → /login ، بقیه → frontend:3000
         ├─ api.amlakepaliz.ir   → api:8080
         └─ ci.amlakepaliz.ir    → drone:80
```

اگر بخواهی، می‌توانم همان را با دیاگرام نسبت به `docker-compose` (پورت‌ها و volumeها) هم وصل کنم.