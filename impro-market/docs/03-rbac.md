# Role & Permission Matrix

Permissions are `resource:action` strings stored in DB (Roles ↔ Permissions). Enforced by a NestJS guard; UI hides, server decides.
✔ = granted, ◐ = read-only/masked (PII masked), ✘ = denied.

| Resource | Super Admin | Finance | Operations | Moderator | Support | Marketing Analyst | Logistics Mgr |
|---|---|---|---|---|---|---|---|
| users:read (PII) | ✔ | ✘ | ◐ | ◐ | ✔ | ✘ | ◐ |
| users:suspend | ✔ | ✘ | ✔ | ✘ | ✘ | ✘ | ✘ |
| sellers:approve | ✔ | ✘ | ✔ | ✘ | ✘ | ✘ | ✘ |
| seller documents:read | ✔ | ✘ | ✔ | ✘ | ✘ | ✘ | ✘ |
| products:moderate | ✔ | ✘ | ✔ | ✔ | ✘ | ✘ | ✘ |
| categories:write | ✔ | ✘ | ✔ | ✘ | ✘ | ✘ | ✘ |
| orders:read | ✔ | ◐ | ✔ | ✘ | ✔ | ◐(aggregate) | ✔ |
| payments:read | ✔ | ✔ | ✘ | ✘ | ◐ | ✘ | ✘ |
| refunds:approve | ✔ | ✔ | ✘ | ✘ | request only | ✘ | ✘ |
| finance / payouts:approve | ✔ | ✔ | ✘ | ✘ | ✘ | ✘ | ✘ |
| commissions:write | ✔ | ✔ | ✘ | ✘ | ✘ | ✘ | ✘ |
| shipments/warehouses:write | ✔ | ✘ | ✔ | ✘ | ✘ | ✘ | ✔ |
| promotions/advertising:write | ✔ | ✘ | ✘ | ✘ | ✘ | ✔ | ✘ |
| reviews:moderate | ✔ | ✘ | ✘ | ✔ | ✔ | ✘ | ✘ |
| disputes:resolve | ✔ | ✔(financial part) | ✔ | ✘ | ✔(first line) | ✘ | ✘ |
| support:handle | ✔ | ✘ | ✔ | ✘ | ✔ | ✘ | ✘ |
| cms:write | ✔ | ✘ | ✘ | ✘ | ✘ | ✔ | ✘ |
| analytics:read | ✔ | ✔(financial) | ✔ | ✘ | ✘ | ✔(non-PII) | ✔(logistics) |
| staff/roles:write | ✔ | ✘ | ✘ | ✘ | ✘ | ✘ | ✘ |
| audit-logs:read | ✔ | ✔(finance scope) | ✘ | ✘ | ✘ | ✘ | ✘ |
| settings:write | ✔ | ✘ | ✘ | ✘ | ✘ | ✘ | ✘ |

Seller-side roles (scoped to one store): Owner, Manager, Catalog, Fulfillment, Finance-viewer, Support.
Rules: dual control for payouts over a configurable limit (maker ≠ checker); every ✔ on a mutating action writes an `AuditLog`; staff 2FA mandatory.
