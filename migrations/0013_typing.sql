-- «Tez yozish»: har kuni hamma uchun bir xil 25 ta so‘z; reytingga foydalanuvchi o‘zi qo‘shadi
CREATE TABLE IF NOT EXISTS type_runs (
  id          TEXT    PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  day         INTEGER NOT NULL,              -- Toshkent kuni boshi (ms)
  started_at  INTEGER NOT NULL,
  finished_at INTEGER,                       -- reytingga qo‘shilgan vaqt
  wpm         REAL    NOT NULL DEFAULT 0,    -- daqiqasiga to‘g‘ri so‘z
  acc         INTEGER NOT NULL DEFAULT 0,    -- aniqlik, %
  cpm         INTEGER NOT NULL DEFAULT 0,    -- daqiqasiga to‘g‘ri harf (자모, 타/분)
  ms          INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_type_runs_fin ON type_runs(finished_at);
CREATE INDEX IF NOT EXISTS idx_type_runs_user ON type_runs(user_id, finished_at);
