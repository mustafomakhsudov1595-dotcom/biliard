#!/usr/bin/env bash
# Kerak env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, BOT_TOKEN, ADMIN_IDS (vergul bilan)
set -euo pipefail
: "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}" "${BOT_TOKEN:?}" "${ADMIN_IDS:?}"
cd "$(dirname "$0")"
if grep -q BU_YERGA_KV_ID wrangler.toml; then
  ID=$(npx wrangler kv namespace create DB 2>&1 | grep -oE '[0-9a-f]{32}' | head -1)
  [ -n "$ID" ] || { echo "KV id topilmadi"; exit 1; }
  sed -i "s/BU_YERGA_KV_ID/$ID/" wrangler.toml
fi
sed -i "s/^ADMIN_IDS = .*/ADMIN_IDS = \"$ADMIN_IDS\"/" wrangler.toml
SECRET="${WEBHOOK_SECRET:-$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 32)}"
OUT=$(npx wrangler deploy 2>&1); echo "$OUT" | tail -5
URL=$(echo "$OUT" | grep -oE 'https://[a-z0-9.-]+\.workers\.dev' | head -1)
printf %s "$BOT_TOKEN" | npx wrangler secret put BOT_TOKEN >/dev/null
printf %s "$SECRET" | npx wrangler secret put WEBHOOK_SECRET >/dev/null
sleep 3
curl -s "$URL/setup/$SECRET"; echo
curl -s "https://api.telegram.org/bot$BOT_TOKEN/getWebhookInfo" | sed -E 's#bot[0-9]+:[A-Za-z0-9_-]+#bot***#g'; echo
