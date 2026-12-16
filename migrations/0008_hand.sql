-- Yozish mashqi (qo'lda yozish): har bir bosqichdagi joy va kunlik natijalar
CREATE TABLE IF NOT EXISTS hand_progress (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id),
  data        TEXT    NOT NULL DEFAULT '{}',   -- JSON: {"jamo":8,"syl":12,"l1":40,"cur":"syl"}
  updated_at  INTEGER NOT NULL
);

-- Kuniga bitta yozuv: birinchi tugatilgan mashq reytingga +10 ball beradi
CREATE TABLE IF NOT EXISTS hand_days (
  user_id     INTEGER NOT NULL REFERENCES users(id),
  day         INTEGER NOT NULL,                -- Toshkent kuni boshi (ms)
  points      INTEGER NOT NULL,
  words       TEXT    NOT NULL DEFAULT '[]',   -- JSON: [[ko, uz], ...]
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS idx_hand_days_day ON hand_days(day);
