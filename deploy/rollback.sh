#!/usr/bin/env bash
# Manual rollback to the previous successful deploy tags.
#
# Usage:
#   ./deploy/rollback.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

STATE_DIR="${ROOT}/deploy/state"
PREV_FILE="${STATE_DIR}/previous"
WAIT_TIMEOUT="${WAIT_TIMEOUT:-180}"

if [[ ! -f "$PREV_FILE" ]]; then
  echo "No previous deploy recorded at ${PREV_FILE}" >&2
  exit 1
fi

read_state_var() {
  local file="$1" key="$2"
  grep -E "^${key}=" "$file" | head -n1 | cut -d= -f2-
}

FRONTEND_IMAGE="$(read_state_var "$PREV_FILE" FRONTEND_IMAGE)"
API_IMAGE="$(read_state_var "$PREV_FILE" API_IMAGE)"

if [[ -z "${FRONTEND_IMAGE}" || -z "${API_IMAGE}" ]]; then
  echo "previous state is incomplete" >&2
  exit 1
fi

export FRONTEND_IMAGE API_IMAGE

echo "==> Rolling back to:"
echo "    FRONTEND_IMAGE=${FRONTEND_IMAGE}"
echo "    API_IMAGE=${API_IMAGE}"

docker compose up -d --no-build --wait --wait-timeout "${WAIT_TIMEOUT}"

docker compose exec -T api wget -qO- "http://127.0.0.1:8080/health" >/dev/null
docker compose exec -T frontend wget -qO- "http://127.0.0.1:3000/" >/dev/null

# Swap current ↔ previous so a later rollback can undo this rollback.
if [[ -f "${STATE_DIR}/current" ]]; then
  tmp="$(mktemp)"
  cp "${STATE_DIR}/current" "$tmp"
  cp "$PREV_FILE" "${STATE_DIR}/current"
  mv "$tmp" "$PREV_FILE"
else
  cp "$PREV_FILE" "${STATE_DIR}/current"
fi

{
  echo "FRONTEND_IMAGE=${FRONTEND_IMAGE}"
  echo "API_IMAGE=${API_IMAGE}"
} >"${ROOT}/.env.images"

echo "==> Rollback successful"
