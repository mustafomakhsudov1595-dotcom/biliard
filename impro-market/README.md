# IMPRO MARKET
Premium multi-vendor marketplace for Uzbekistan, delivered as a **Telegram Mini App** (plus web, Seller Center, Admin).
Status: **Phase 1 in progress** — docs, schema, migrations and design tokens exist; no application code or running features yet.

## Layout
`docs/` planning (PRD, sitemap, RBAC, flows, architecture, design system, roadmap, ER) · `apps/api` Prisma schema + migrations · `packages/design-tokens` tokens + logo · `.env.example` env docs.

## Setup
```
cp .env.example .env   # fill values; never commit .env
cd apps/api && npm i && DATABASE_URL=... npx prisma validate
DATABASE_URL=... npx prisma migrate deploy   # needs PostgreSQL
```
Telegram token: set `TELEGRAM_BOT_TOKEN` in `.env` only. Rotate any token that was shared in chat.
