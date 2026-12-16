-- «Ko‘r–Yoz–Gapir»: admin qo‘shgan YouTube videolari va jumlalari
CREATE TABLE IF NOT EXISTS videos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  yt         TEXT    NOT NULL,                 -- YouTube video ID (11 belgi)
  title      TEXT    NOT NULL,
  level      TEXT    NOT NULL DEFAULT '초급',  -- 초급 | 중급 | 고급
  lines      TEXT    NOT NULL DEFAULT '[]',    -- JSON: [{s, e, ko, uz}] (soniyalarda)
  status     TEXT    NOT NULL DEFAULT 'draft', -- draft | live
  sort       INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
-- Foydalanuvchi qaysi jumlagacha yetgani
CREATE TABLE IF NOT EXISTS video_progress (
  user_id     INTEGER NOT NULL REFERENCES users(id),
  video_id    INTEGER NOT NULL,
  pos         INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER,
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (user_id, video_id)
);
-- Talaffuz tekshiruvlari (IBT Pro): kunlik limit va xarajat nazorati uchun
CREATE TABLE IF NOT EXISTS speak_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  video_id   INTEGER NOT NULL,
  score      INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_speak_log_user ON speak_log(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_speak_log_time ON speak_log(created_at);
