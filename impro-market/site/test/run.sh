#!/usr/bin/env bash
# Fresh local DB + seed + dev server + e2e. Usage: bash test/run.sh
set -e
cd "$(dirname "$0")/.."
pkill -f "wrangler dev" 2>/dev/null || true
rm -rf .wrangler/state
npx wrangler d1 migrations apply impro-market --local >/dev/null
npx wrangler d1 execute impro-market --local --file scripts/seed.dev.sql >/dev/null
(npx wrangler dev --local --port 8787 > /tmp/wd.log 2>&1 &)
for i in $(seq 1 40); do curl -sf localhost:8787/api/health >/dev/null && break; sleep 1; done
node test/e2e.mjs
