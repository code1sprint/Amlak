# -----------------------------------------------------------------------------
# Builder
# -----------------------------------------------------------------------------
# Omit `# syntax=docker/dockerfile:1` — that image is pulled from Docker Hub
# and ignores daemon registry-mirrors (403 on this host).
FROM python:3.12-slim AS builder

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

ARG PIP_INDEX_URL=https://package-mirror.liara.ir/repository/pypi/simple
ENV PIP_INDEX_URL=${PIP_INDEX_URL}

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .

RUN if [ -n "$PIP_INDEX_URL" ]; then \
      TRUSTED_HOST=$(echo "$PIP_INDEX_URL" | sed -E 's|^https?://([^/:]+).*|\1|'); \
      pip install --no-cache-dir --retries 5 --timeout 60 --index-url "$PIP_INDEX_URL" --trusted-host "$TRUSTED_HOST" -r requirements.txt; \
    else \
      pip install --no-cache-dir --retries 5 --timeout 60 -r requirements.txt; \
    fi

# -----------------------------------------------------------------------------
# Runtime
# -----------------------------------------------------------------------------
FROM python:3.12-slim AS runtime

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    AI_HOST=0.0.0.0 \
    AI_PORT=8090

RUN groupadd -r -g 1001 amlak && useradd -r -u 1001 -g amlak amlak

COPY --from=builder /opt/venv /opt/venv
COPY --chown=amlak:amlak app/ /app/app/

USER amlak

EXPOSE 8090

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:${AI_PORT:-8090}/health')" || exit 1

ENTRYPOINT ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8090", "--workers", "2", "--access-log"]
