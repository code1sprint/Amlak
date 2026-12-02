# -----------------------------------------------------------------------------
# Dependencies
# -----------------------------------------------------------------------------
# Omit `# syntax=docker/dockerfile:1` — that image is pulled from Docker Hub
# and ignores daemon registry-mirrors (403 on this host).
FROM node:22-alpine3.21 AS deps
WORKDIR /app

RUN sed -i 's|https://dl-cdn.alpinelinux.org|https://mirror.arvancloud.ir/alpine|g' /etc/apk/repositories \
    && apk add --no-cache libc6-compat

RUN npm config set registry https://package-mirror.liara.ir/repository/npm/

COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
# Builder
# -----------------------------------------------------------------------------
FROM node:22-alpine3.21 AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

ARG NEXT_PUBLIC_API_URL=http://localhost:8080
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

ARG NEXT_PUBLIC_CRM_URL=
ENV NEXT_PUBLIC_CRM_URL=$NEXT_PUBLIC_CRM_URL

ARG NEXT_PUBLIC_CRM_URL=
ENV NEXT_PUBLIC_CRM_URL=$NEXT_PUBLIC_CRM_URL

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# -----------------------------------------------------------------------------
# Runtime
# -----------------------------------------------------------------------------
FROM node:22-alpine3.21 AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN sed -i 's|https://dl-cdn.alpinelinux.org|https://mirror.arvancloud.ir/alpine|g' /etc/apk/repositories \
    && apk add --no-cache wget \
    && addgroup -S amlak \
    && adduser -S amlak -G amlak

COPY --from=builder /app/public ./public
COPY --from=builder --chown=amlak:amlak /app/.next/standalone ./
COPY --from=builder --chown=amlak:amlak /app/.next/static ./.next/static

USER amlak

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}" >/dev/null || exit 1

CMD ["node", "server.js"]