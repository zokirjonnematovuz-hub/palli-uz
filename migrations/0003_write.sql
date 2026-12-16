-- Yozish mashg'uloti: AI tahlil urinishlari (kunlik limit va statistika uchun)
CREATE TABLE IF NOT EXISTS write_ai (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  task TEXT NOT NULL,
  chars INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_write_ai_user ON write_ai (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_write_ai_time ON write_ai (created_at);
