# -----------------------------------------------------------------------------
# Builder
# -----------------------------------------------------------------------------
# Omit `# syntax=docker/dockerfile:1` — that image is pulled from Docker Hub
# and ignores daemon registry-mirrors (403 on this host).
FROM golang:1.26-alpine AS builder

ENV GOPROXY=https://mirror.abrha.net/repository/go/,direct
ENV GOSUMDB=off

WORKDIR /src

RUN sed -i 's|https://dl-cdn.alpinelinux.org|https://mirror.arvancloud.ir/alpine|g' /etc/apk/repositories \
    && apk add --no-cache git ca-certificates tzdata

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -trimpath -ldflags="-s -w" -o /out/amlak-api ./cmd/api

# -----------------------------------------------------------------------------
# Runtime
# -----------------------------------------------------------------------------
FROM alpine:3.21 AS runtime

WORKDIR /app

RUN sed -i 's|https://dl-cdn.alpinelinux.org|https://mirror.arvancloud.ir/alpine|g' /etc/apk/repositories \
    && apk add --no-cache ca-certificates tzdata wget \
    && addgroup -S amlak \
    && adduser -S amlak -G amlak \
    && chown -R amlak:amlak /app

COPY --from=builder /out/amlak-api /app/amlak-api

USER amlak

ENV APP_HOST=0.0.0.0 \
    APP_PORT=8080 \
    UPLOAD_PUBLIC_PATH=/uploads

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${APP_PORT}/health" >/dev/null || exit 1

ENTRYPOINT ["/app/amlak-api"]
