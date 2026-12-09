CREATE TABLE product_questions(id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL, user_id INTEGER NOT NULL, question TEXT NOT NULL, answer TEXT, answered_by INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP, answered_at TEXT);
CREATE INDEX idx_pq_product ON product_questions(product_id);
CREATE TABLE price_drops(id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL, old_price INTEGER NOT NULL, new_price INTEGER NOT NULL, done INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TRIGGER trg_price_drop AFTER UPDATE OF price ON products WHEN NEW.price < OLD.price AND NEW.status='active'
BEGIN INSERT INTO price_drops(product_id,old_price,new_price) VALUES(NEW.id,OLD.price,NEW.price); END;
