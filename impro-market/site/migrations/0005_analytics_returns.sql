CREATE TABLE product_views(product_id INTEGER NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(product_id,day));
ALTER TABLE returns ADD COLUMN seller_note TEXT;
