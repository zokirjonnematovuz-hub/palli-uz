-- «So‘z ovchisi» o‘yini: har bir o‘yin bitta qator, reyting — ballar yig‘indisi
CREATE TABLE IF NOT EXISTS game_runs (
  id          TEXT    PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  mode        TEXT    NOT NULL,                -- 'ko' (koreyscha tushadi) yoki 'uz' (o‘zbekcha tushadi)
  started_at  INTEGER NOT NULL,
  finished_at INTEGER,
  score       INTEGER NOT NULL DEFAULT 0,
  words       INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_game_runs_fin ON game_runs(finished_at);
CREATE INDEX IF NOT EXISTS idx_game_runs_user ON game_runs(user_id, finished_at);
