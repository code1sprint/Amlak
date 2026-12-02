# Deprecated: use Backend/Dockerfile (repo root compose points there).
# Kept so older docs / scripts that reference cmd/api/Dockerfile still build.

FROM golang:1.26-alpine AS builder

WORKDIR /app

RUN sed -i 's|https://dl-cdn.alpinelinux.org|https://mirror.arvancloud.ir/alpine|g' /etc/apk/repositories \
    && apk add --no-cache git ca-certificates tzdata

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /amlak-api ./cmd/api

FROM alpine:3.21

WORKDIR /app

RUN sed -i 's|https://dl-cdn.alpinelinux.org|https://mirror.arvancloud.ir/alpine|g' /etc/apk/repositories \
    && apk add --no-cache ca-certificates tzdata wget \
    && addgroup -S amlak \
    && adduser -S amlak -G amlak \
    && mkdir -p /app/uploads \
    && chown -R amlak:amlak /app

COPY --from=builder /amlak-api /app/amlak-api

USER amlak

ENV APP_HOST=0.0.0.0 \
    APP_PORT=8080 \
    UPLOAD_DIR=/app/uploads

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${APP_PORT}/health" >/dev/null || exit 1

ENTRYPOINT ["/app/amlak-api"]
