-- «Tingla–Yoz–Gapir»: ElevenLabs’da yaratilgan audio darslar (YouTube videolari o‘rniga)
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,                    -- o‘zbekcha nom: «Mening oilam»
  title_ko TEXT NOT NULL DEFAULT '',      -- koreyscha nom: «우리 가족»
  level TEXT NOT NULL DEFAULT '초급',
  speakers TEXT NOT NULL DEFAULT '{}',    -- {"A":{"name":"지은","voice":"…"},"B":{…}}
  speed REAL NOT NULL DEFAULT 1,
  lines TEXT NOT NULL DEFAULT '[]',       -- [{"sp":"A","ko":"…","uz":"…","a":"<audio xeshi>","ak":"…","av":"…"}]
  status TEXT NOT NULL DEFAULT 'draft',   -- draft | live
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lessons_status ON lessons (status, sort);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INTEGER NOT NULL,
  lesson_id INTEGER NOT NULL,
  pos INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, lesson_id)
);

-- Har bir jumlaning ovozi alohida fayl: vaqt belgilash kerak emas
CREATE TABLE IF NOT EXISTS lesson_audio (
  hash TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
