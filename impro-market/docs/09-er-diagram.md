# ER Diagram (core relations; full definitions in apps/api/prisma/schema.prisma)
```mermaid
erDiagram
 User ||--o| TelegramIdentity : has
 User ||--o{ UserRole : has
 Role ||--o{ RolePermission : grants
 Permission ||--o{ RolePermission : in
 User ||--o{ Address : owns
 User ||--o{ Order : places
 Seller ||--|| Store : runs
 Seller ||--o{ SellerDocument : verified_by
 Seller ||--o{ SellerMember : staff
 Store ||--o{ Product : lists
 Category ||--o{ Product : classifies
 Category ||--o{ CategoryAttribute : defines
 Product ||--o{ ProductVariant : has
 Product ||--o{ ProductImage : has
 ProductVariant ||--o{ Inventory : stocked_in
 Warehouse ||--o{ Inventory : holds
 User ||--o{ Cart : has
 Cart ||--o{ CartItem : contains
 Order ||--o{ OrderGroup : splits_per_seller
 OrderGroup ||--o{ OrderItem : contains
 OrderGroup ||--o{ Shipment : ships
 Shipment ||--o{ ShipmentEvent : history
 Order ||--o{ Payment : paid_by
 Payment ||--o{ Refund : refunded_by
 Seller ||--o{ SellerTransaction : ledger
 Seller ||--o{ Payout : paid
 Payout ||--o{ SellerTransaction : settles
 OrderItem ||--o| Review : verified_purchase
 OrderGroup ||--o{ Dispute : may_have
 OrderGroup ||--o{ ReturnRequest : may_have
```
