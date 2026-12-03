# IMPRO MARKET — Product Requirements Document (v0.1)

Brand promise: "Your Market. Your Choice. Your Future." · Market: Uzbekistan · Currency: UZS
Languages: Uzbek (Latin, primary), Russian, English.

## 1. Goals
1. Customers discover and buy easily. 2. Sellers run and grow a business. 3. Admins control the marketplace.
4. Payments and settlements are transparent. 5. Orders and shipments are trackable.
6. Trust is earned through real verification. 7. AI helps discovery using only real catalog data.
8. Architecture supports growth (modular monolith first).

## 2. Personas
| Persona | Needs |
|---|---|
| Customer (Tashkent / regions) | Fast Uzbek/Russian search, honest prices, trusted sellers, Click/Payme/Uzcard/Humo, tracking, easy returns |
| Seller | Onboarding + verification, product/inventory tools, order handling, profit visibility, payouts |
| Admin staff (7 roles) | Least-privilege tools for moderation, finance, ops, support, marketing, logistics |

## 3. Scope by surface
- **Customer web** — routes in `02-sitemap.md`. Search with autocomplete, typo tolerance, synonyms, uz/ru.
- **Seller Center** `/seller` — registration, KYB verification, products + approval workflow, inventory, orders, promotions, ads, finance, payouts, staff.
- **Admin** `/admin` — seller approval, moderation, payments, refunds, commissions, reconciliation, disputes, audit logs, RBAC.
- **IMPRO AI** — assistant grounded in catalog records; every recommendation links a real product; safe fallback when unavailable.

## 4. Non-negotiable rules
- Server validates stock, price, delivery and payment state before creating an order.
- Money is `Decimal`/integer tiyin only; never floats. Ledger entries are immutable (append-only, corrections via reversing entries).
- An initiated payment is never a completed payment; only a signature-verified provider callback (idempotent) completes it.
- "Verified" badge only after a recorded verification review by an authorized staff member.
- No fabricated tracking, prices, ratings, warranties, discounts, statistics. Demo data is dev-only and labelled.
- Pending payouts are never mixed with settled funds in any UI or report.
- Every sensitive action is permission-checked server-side and audit-logged.

## 5. Smart Profit Calculator (seller)
`Net profit = Gross revenue − COGS − Commission − Delivery − Advertising − Returns/other fees`.
Shown as **Actual** (settled orders) and **Estimated** (open orders) separately.

## 6. Success metrics (to be measured, not invented)
Search→add-to-cart rate, checkout completion, payment success rate, seller activation time, return rate, dispute resolution time, payout accuracy (reconciliation diff = 0).

## 7. Out of scope for v1
Native mobile apps, live courier GPS (no provider contract), BNPL until a partner is signed, OpenSearch (until Meilisearch limits are hit).

## 8. Legal (needs qualified Uzbek counsel before production)
E-commerce law, consumer rights, personal data law (data localization), seller KYB, tax/fiscalization, public offer, privacy policy, returns policy. Nothing here is legal advice.
