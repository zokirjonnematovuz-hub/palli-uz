-- palli Mock TOPIK: urinishlar, obuna va to'lovlar

-- Premium obuna holati
ALTER TABLE users ADD COLUMN premium_until INTEGER NOT NULL DEFAULT 0; -- ms, 0 = yo'q
ALTER TABLE users ADD COLUMN paid_months INTEGER NOT NULL DEFAULT 0;  -- tasdiqlangan to'lovlar soni (narx shunga qarab)
ALTER TABLE users ADD COLUMN ig_follow INTEGER NOT NULL DEFAULT 0;    -- Instagram obunasi admin tomonidan tasdiqlangan

-- Mock imtihon urinishlari. Savollar to'plami kodda (data/mocks/*.json), bu yerda faqat holat.
CREATE TABLE IF NOT EXISTS mock_attempts (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  set_id TEXT NOT NULL,
  level INTEGER NOT NULL,               -- 1 = TOPIK I, 2 = TOPIK II
  premium INTEGER NOT NULL DEFAULT 0,   -- boshlanganda Premium bo'lganmi
  status TEXT NOT NULL DEFAULT 'active', -- active | finished | abandoned | expired
  section INTEGER NOT NULL DEFAULT 0,   -- joriy bo'lim tartib raqami
  section_started_at INTEGER NOT NULL,
  answers TEXT NOT NULL DEFAULT '{}',   -- {"qid": choice | "matn"}
  last_seen INTEGER NOT NULL,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  end_reason TEXT,
  result TEXT                           -- yakuniy natija JSON
);
CREATE INDEX IF NOT EXISTS idx_mock_user ON mock_attempts(user_id, started_at);
CREATE INDEX IF NOT EXISTS idx_mock_status ON mock_attempts(status, last_seen);

-- To'lovlar (chek rasmi bilan, admin qo'lda tasdiqlaydi)
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,              -- so'm, so'rov paytidagi narx
  ig_handle TEXT,                       -- chegirma uchun Instagram username
  mime TEXT,
  receipt BLOB,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  note TEXT,
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_pay_status ON payments(status, created_at);
CREATE INDEX IF NOT EXISTS idx_pay_user ON payments(user_id, created_at);
