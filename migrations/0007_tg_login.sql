-- Saytga Telegram bot orqali kirish: bir martalik kodlar
CREATE TABLE IF NOT EXISTS login_codes (
  code        TEXT    PRIMARY KEY,
  user_id     INTEGER,                 -- bot orqali tasdiqlagan foydalanuvchi
  created_at  INTEGER NOT NULL,
  done_at     INTEGER
);
CREATE INDEX IF NOT EXISTS idx_login_codes_time ON login_codes(created_at);
