# Technical Architecture
Modular monolith: `apps/api` (NestJS) with modules auth, users, rbac, catalog, search, cart, checkout, orders, payments, ledger, payouts, logistics, reviews, marketing, support, notifications, telegram, ai, audit. Modules talk via exported services/interfaces only.
`apps/web` (Next.js: customer Mini App/site + /seller + /admin route groups, separate layouts and guards).
Data: PostgreSQL+Prisma, Redis (cache, rate limit, BullMQ), Meilisearch, S3 storage. REST+OpenAPI `/api/v1`.
Adapters (interfaces): PaymentProvider, CourierProvider, SmsProvider, FiscalProvider, AiProvider.
Order creation: single transaction (lock inventory rows, re-price, reserve, create groups) keyed by Idempotency-Key. Payment webhooks: verify signature → insert PaymentEvent (unique) → capture in tx → ledger entries (PENDING bucket) → move to AVAILABLE after return window.
AI: retrieval over real catalog → LLM only formats/ranks returned records; output validated so every item id exists; fallback = plain search results.
Security: argon2id, session cookies httpOnly, CSRF on web forms, zod/class-validator, rate limits, upload scanning (ClamAV), encrypted PII fields, audit on all mutations.
