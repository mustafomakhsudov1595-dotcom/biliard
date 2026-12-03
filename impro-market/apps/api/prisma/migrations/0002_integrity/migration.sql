-- Integrity rules Prisma cannot express.
ALTER TABLE "Inventory" ADD CONSTRAINT inventory_bounds CHECK ("onHand" >= 0 AND "reserved" >= 0 AND "reserved" <= "onHand");
ALTER TABLE "Review" ADD CONSTRAINT review_rating CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "CartItem" ADD CONSTRAINT cartitem_qty CHECK ("quantity" > 0);
ALTER TABLE "OrderItem" ADD CONSTRAINT orderitem_qty CHECK ("quantity" > 0 AND "unitPrice" >= 0);
ALTER TABLE "ProductVariant" ADD CONSTRAINT variant_price CHECK ("price" >= 0);
ALTER TABLE "Payout" ADD CONSTRAINT payout_dual_control CHECK ("approvedById" IS NULL OR "approvedById" <> "requestedById");

-- Append-only tables: block UPDATE/DELETE (ledger, audit, payment events, status history).
CREATE OR REPLACE FUNCTION forbid_mutation() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION '% is append-only', TG_TABLE_NAME; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER seller_tx_immutable BEFORE UPDATE OR DELETE ON "SellerTransaction" FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER audit_immutable BEFORE UPDATE OR DELETE ON "AuditLog" FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER payment_event_immutable BEFORE UPDATE OR DELETE ON "PaymentEvent" FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER order_history_immutable BEFORE UPDATE OR DELETE ON "OrderStatusHistory" FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
