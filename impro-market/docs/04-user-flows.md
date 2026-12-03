# User Flows

## Checkout (server-authoritative)
```mermaid
flowchart TD
 A[Cart] --> B[POST /checkout/quote]
 B -->|re-price, stock, coupon, delivery| C{Valid?}
 C -- no --> A2[Show per-line errors] --> A
 C -- yes --> D[Choose address, delivery, payment]
 D --> E[POST /orders  Idempotency-Key]
 E --> F[Tx: reserve stock + create Order PENDING_PAYMENT per seller group]
 F --> G[Payment INITIATED -> provider redirect]
 G --> H[Provider webhook]
 H --> I{Signature + amount + idempotency OK?}
 I -- no --> J[Reject + alert]
 I -- yes --> K[Payment CAPTURED -> Orders CONFIRMED -> ledger entries]
 G -. timeout .-> L[Release reservation, Order EXPIRED]
```

## Seller onboarding
Register (phone OTP) → business details → upload documents (scanned) → staff review → APPROVED (verified badge issued) / REJECTED(reason) → create products → moderation → live.

## Order fulfillment (FBS)
CONFIRMED → seller PACKING → READY_FOR_PICKUP → SHIPPED (courier handover) → DELIVERED (proof) / FAILED_DELIVERY → retry or RETURNING. Each transition appends `OrderStatusHistory`.

## Refund / dispute
Return request → seller decision (or auto-escalate after SLA) → received & inspected → refund approved (Finance) → provider refund → ledger reversal. Dispute opens when parties disagree; Support → Operations → Finance.

## Settlement
Delivered + return window passed → funds `AVAILABLE` → payout batch → Finance approves (dual control) → bank transfer → `PAID` → reconciliation against statement.
