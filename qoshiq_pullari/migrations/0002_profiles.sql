-- Mini App uchun: Telegram profili va tez hisoblagichlar
ALTER TABLE users ADD COLUMN tg_username TEXT;
ALTER TABLE users ADD COLUMN tg_name TEXT;
ALTER TABLE users ADD COLUMN profile_checked_at INTEGER;   -- unix; NULL = hali so'ralmagan
ALTER TABLE users ADD COLUMN correct_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN wrong_count INTEGER NOT NULL DEFAULT 0;

UPDATE users SET
  correct_count = (SELECT COUNT(*) FROM user_answers a WHERE a.user_id = users.id AND a.is_correct = 1),
  wrong_count   = (SELECT COUNT(*) FROM user_answers a WHERE a.user_id = users.id AND a.is_correct = 0);

CREATE INDEX idx_users_correct ON users(correct_count);
CREATE INDEX idx_users_wrong   ON users(wrong_count);
CREATE INDEX idx_users_profile ON users(profile_checked_at, is_active);
