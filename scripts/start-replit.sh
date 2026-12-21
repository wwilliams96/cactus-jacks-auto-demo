#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${PLAID_CLIENT_ID:-}" || -z "${PLAID_SECRET:-}" ]]; then
  echo "Missing PLAID_CLIENT_ID or PLAID_SECRET."
  echo "In Replit: Tools → Secrets → add those two, plus PLAID_ENV=sandbox."
  exit 1
fi

export PLAID_ENV="${PLAID_ENV:-sandbox}"
export APP_PORT="${APP_PORT:-3061}"
export PORT="${PORT:-3060}"

if [[ -z "${WEBHOOK_URL:-}" && -n "${REPLIT_DEV_DOMAIN:-}" ]]; then
  export WEBHOOK_URL="https://${REPLIT_DEV_DOMAIN}/server/receive_webhook"
fi

if [[ ! -d .next ]]; then
  echo "Building Next.js…"
  npm run build
fi

npx concurrently --kill-others-on-fail --names "UI,API" --prefix-colors "blue,magenta" \
  "npx next start -H 0.0.0.0 -p ${PORT}" \
  "npx tsx server/index.ts"
