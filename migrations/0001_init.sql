-- palli.uz — boshlang'ich baza tuzilmasi

CREATE TABLE users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id       INTEGER UNIQUE,              -- Telegram orqali tasdiqlangan foydalanuvchi ID'si
  name        TEXT    NOT NULL,
  handle      TEXT,                        -- @siz username
  platform    TEXT    NOT NULL DEFAULT 'tg', -- 'tg' | 'ig'
  photo       TEXT,                        -- Telegram profil rasmi (bo'lsa)
  verified    INTEGER NOT NULL DEFAULT 0,  -- 1 = Telegram tasdiqlagan
  onboarded   INTEGER NOT NULL DEFAULT 0,  -- ismini tasdiqlaganmi
  blocked     INTEGER NOT NULL DEFAULT 0,  -- 1 = reytingdan yashirilgan
  created_at  INTEGER NOT NULL,
  last_seen   INTEGER NOT NULL
);
CREATE INDEX users_handle ON users(platform, handle COLLATE NOCASE);

CREATE TABLE tests (
  id           TEXT    PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  level        INTEGER NOT NULL,           -- 1 yoki 2
  questions    TEXT    NOT NULL,           -- JSON: [{w, o:[4 id], a}]
  answers      TEXT    NOT NULL DEFAULT '[]', -- JSON: [{c, ms, p}]
  n_answered   INTEGER NOT NULL DEFAULT 0,
  q_started_at INTEGER NOT NULL,           -- joriy savol ochilgan vaqt (server)
  started_at   INTEGER NOT NULL,
  finished_at  INTEGER,
  score        INTEGER NOT NULL DEFAULT 0,
  correct      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX tests_board ON tests(level, finished_at);
CREATE INDEX tests_user  ON tests(user_id, finished_at);

-- Ulashish uchun natija kartochkalari (3 kundan keyin o'chiriladi)
CREATE TABLE cards (
  test_id     TEXT    PRIMARY KEY,
  mime        TEXT    NOT NULL,
  data        BLOB    NOT NULL,
  created_at  INTEGER NOT NULL
);
