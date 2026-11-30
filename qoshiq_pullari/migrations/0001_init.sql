-- Qo'shiq Pullari boti (Cloudflare D1 / SQLite)
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,           -- Telegram ID
  name          TEXT,
  balance       INTEGER NOT NULL DEFAULT 0,
  wallet        TEXT,
  ref_count     INTEGER NOT NULL DEFAULT 0,
  is_active     INTEGER NOT NULL DEFAULT 0,
  is_withdrawal INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT,
  updated_at    TEXT
);
CREATE INDEX idx_users_active ON users(is_active, id);

-- bosqich (step), vaqtinchalik ma'lumot, kutilayotgan taklif va obuna keshi
CREATE TABLE user_state (
  user_id      INTEGER PRIMARY KEY,
  step         TEXT,
  data         TEXT NOT NULL DEFAULT '{}',
  pending_ref  INTEGER,
  sub_ok_until INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE questions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  category       TEXT NOT NULL DEFAULT 'music',
  question       TEXT NOT NULL,
  audio_file_id  TEXT NOT NULL DEFAULT '',
  option_a       TEXT NOT NULL,
  option_b       TEXT NOT NULL,
  option_c       TEXT NOT NULL,
  option_d       TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('a','b','c','d')),
  created_at     TEXT
);

CREATE TABLE user_answers (
  user_id     INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  is_correct  INTEGER NOT NULL,
  created_at  TEXT,
  PRIMARY KEY (user_id, question_id)
) WITHOUT ROWID;

-- foydalanuvchining joriy (oxirgi) savoli: faqat shu poll uchun pul beriladi, bir marta
CREATE TABLE current_poll (
  user_id        INTEGER PRIMARY KEY,
  poll_id        TEXT NOT NULL,
  question_id    INTEGER NOT NULL,
  correct_option INTEGER NOT NULL,
  answered       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE mandatory_subscriptions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  type       TEXT NOT NULL,                    -- public | private | link
  channel_id TEXT,
  link       TEXT NOT NULL
);

CREATE TABLE join_requests (
  channel_id TEXT NOT NULL,
  user_id    INTEGER NOT NULL,
  PRIMARY KEY (channel_id, user_id)
) WITHOUT ROWID;

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE meta     (key TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0);

CREATE TABLE broadcasts (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id            INTEGER NOT NULL,
  from_chat_id        INTEGER NOT NULL,
  message_id          INTEGER NOT NULL,
  total               INTEGER NOT NULL DEFAULT 0,
  sent                INTEGER NOT NULL DEFAULT 0,
  failed              INTEGER NOT NULL DEFAULT 0,
  blocked             INTEGER NOT NULL DEFAULT 0,
  cursor              INTEGER NOT NULL DEFAULT 0,
  stop_at             INTEGER,
  status              TEXT NOT NULL DEFAULT 'pending',
  progress_message_id INTEGER,
  started_at          INTEGER,                 -- unix soniya
  finished_at         INTEGER,
  created_at          TEXT,
  lock_until          INTEGER NOT NULL DEFAULT 0
);
