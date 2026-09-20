#!/usr/bin/env bash
# Bootstrap TLS for first-time / local smoke tests.
# Production MUST replace these with Let's Encrypt (see docs/DEPLOYMENT.md).
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)/certs"
mkdir -p "$DIR"

openssl req -x509 -nodes -newkey rsa:2048 -days 30 \
  -keyout "$DIR/privkey.pem" \
  -out "$DIR/fullchain.pem" \
  -subj "/CN=amlakepaliz.ir" \
  -addext "subjectAltName=DNS:amlakepaliz.ir,DNS:www.amlakepaliz.ir,DNS:crm.amlakepaliz.ir,DNS:api.amlakepaliz.ir,DNS:ci.amlakepaliz.ir"

echo "Wrote $DIR/fullchain.pem and $DIR/privkey.pem"
echo "Replace with Let's Encrypt before real production traffic."
