-- Mini App kunlik grafiklari uchun
CREATE INDEX IF NOT EXISTS idx_users_created   ON users(created_at);
CREATE INDEX IF NOT EXISTS idx_answers_created ON user_answers(created_at);
