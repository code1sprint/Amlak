#!/usr/bin/env bash
# Production deploy: build immutable image tags, switch, smoke-test, auto-rollback.
#
# Usage (on the server, from repo root — usually invoked by Drone):
#   ./deploy/deploy.sh <tag>
#
# Example:
#   ./deploy/deploy.sh b717a42c1e2f...
#
# Optional env:
#   FRONTEND_IMAGE_PREFIX  default amlak-frontend  (e.g. ghcr.io/org/amlak-frontend)
#   API_IMAGE_PREFIX       default amlak-api
#   WAIT_TIMEOUT           default 180 (seconds for compose --wait)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

STATE_DIR="${ROOT}/deploy/state"
mkdir -p "$STATE_DIR"

TAG="${1:-}"
if [[ -z "$TAG" ]]; then
  echo "usage: $0 <image-tag>" >&2
  exit 1
fi

# Docker tag charset: letters, digits, underscore, period, hyphen
if [[ ! "$TAG" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]]; then
  echo "invalid image tag: ${TAG}" >&2
  exit 1
fi

WAIT_TIMEOUT="${WAIT_TIMEOUT:-180}"
FRONTEND_IMAGE="${FRONTEND_IMAGE_PREFIX:-amlak-frontend}:${TAG}"
API_IMAGE="${API_IMAGE_PREFIX:-amlak-api}:${TAG}"

read_state_var() {
  local file="$1" key="$2"
  [[ -f "$file" ]] || return 0
  grep -E "^${key}=" "$file" | head -n1 | cut -d= -f2- || true
}

PREV_FRONTEND="$(read_state_var "${STATE_DIR}/current" FRONTEND_IMAGE)"
PREV_API="$(read_state_var "${STATE_DIR}/current" API_IMAGE)"

export FRONTEND_IMAGE API_IMAGE

compose() {
  docker compose "$@"
}

smoke() {
  compose exec -T api wget -qO- "http://127.0.0.1:8080/health" >/dev/null
  compose exec -T frontend wget -qO- "http://127.0.0.1:3000/" >/dev/null
}

rollback_to_previous() {
  if [[ -z "${PREV_FRONTEND}" || -z "${PREV_API}" ]]; then
    echo "No previous image pair recorded; cannot auto-rollback." >&2
    return 1
  fi
  echo "==> Rolling back to ${PREV_FRONTEND} / ${PREV_API}"
  export FRONTEND_IMAGE="${PREV_FRONTEND}"
  export API_IMAGE="${PREV_API}"
  compose up -d --no-build --wait --wait-timeout "${WAIT_TIMEOUT}"
  smoke
  echo "==> Rollback smoke checks passed"
}

echo "==> Deploy tag ${TAG}"
echo "    FRONTEND_IMAGE=${FRONTEND_IMAGE}"
echo "    API_IMAGE=${API_IMAGE}"

echo "==> Building images"
compose build frontend api

echo "==> Starting stack on new tags"
compose up -d --no-build --wait --wait-timeout "${WAIT_TIMEOUT}"

echo "==> Smoke checks"
if ! smoke; then
  echo "Smoke checks failed after deploy." >&2
  rollback_to_previous || true
  exit 1
fi

if [[ -f "${STATE_DIR}/current" ]]; then
  cp "${STATE_DIR}/current" "${STATE_DIR}/previous"
fi

{
  echo "FRONTEND_IMAGE=${FRONTEND_IMAGE}"
  echo "API_IMAGE=${API_IMAGE}"
  echo "TAG=${TAG}"
  echo "DEPLOYED_AT=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
} >"${STATE_DIR}/current"

{
  echo "FRONTEND_IMAGE=${FRONTEND_IMAGE}"
  echo "API_IMAGE=${API_IMAGE}"
} >"${ROOT}/.env.images"

echo "==> Deployed ${TAG} successfully"
