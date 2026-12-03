-- Telegram bot, notification outbox, AI usage log, alerts
CREATE TABLE tg_chats(
  chat_id TEXT PRIMARY KEY, user_id INTEGER, lang TEXT DEFAULT 'uz', first_name TEXT, username TEXT,
  promo INTEGER DEFAULT 1, notify INTEGER DEFAULT 1, blocked INTEGER DEFAULT 0, state TEXT, state_data TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP, last_seen TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX idx_tgc_user ON tg_chats(user_id);
CREATE TABLE tg_link_codes(code TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE tg_outbox(
  id INTEGER PRIMARY KEY, chat_id TEXT NOT NULL, payload TEXT NOT NULL, kind TEXT DEFAULT 'notify',
  status TEXT DEFAULT 'queued', tries INTEGER DEFAULT 0, error TEXT, broadcast_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP, sent_at TEXT);
CREATE INDEX idx_outbox_status ON tg_outbox(status,id);
CREATE TABLE broadcasts(id INTEGER PRIMARY KEY, text TEXT NOT NULL, link TEXT, created_by INTEGER, total INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE ai_logs(
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL, user_id INTEGER, chat_id TEXT, ok INTEGER, ms INTEGER, model TEXT,
  in_chars INTEGER, out_chars INTEGER, note TEXT, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX idx_ai_at ON ai_logs(at);
CREATE TABLE stock_alerts(user_id INTEGER NOT NULL, product_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,product_id));
ALTER TABLE orders ADD COLUMN review_asked INTEGER DEFAULT 0;
INSERT INTO settings(k,v) VALUES('ai_enabled','1'),('ai_daily_cap','3000'),('site_url','https://impro-market.uchrashuvlar-mini-app.workers.dev');
