-- Admin panel: ommaviy xabarlar, promokodlar, eslatmalar, jurnal, sozlamalar

-- Bot xabar yubora olmaydigan foydalanuvchi (botni bloklagan yoki botni ochmagan)
ALTER TABLE users ADD COLUMN bot_blocked INTEGER NOT NULL DEFAULT 0;

ALTER TABLE payments ADD COLUMN promo TEXT;
ALTER TABLE payments ADD COLUMN base_amount INTEGER;

CREATE TABLE IF NOT EXISTS broadcasts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  text        TEXT    NOT NULL,
  btn_kind    TEXT    NOT NULL DEFAULT 'none', -- none | app | url
  btn_text    TEXT,
  btn_url     TEXT,
  audience    TEXT    NOT NULL,
  total       INTEGER NOT NULL DEFAULT 0,
  sent        INTEGER NOT NULL DEFAULT 0,
  failed      INTEGER NOT NULL DEFAULT 0,
  cursor      INTEGER NOT NULL DEFAULT 0,      -- oxirgi ishlangan users.id
  status      TEXT    NOT NULL DEFAULT 'sending', -- sending | done | cancelled
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  finished_at INTEGER
);

CREATE TABLE IF NOT EXISTS promo_codes (
  code        TEXT    PRIMARY KEY COLLATE NOCASE,
  percent     INTEGER NOT NULL,
  plan        TEXT    NOT NULL DEFAULT 'any',  -- any | std | pro
  max_uses    INTEGER NOT NULL DEFAULT 0,      -- 0 = cheklovsiz
  used        INTEGER NOT NULL DEFAULT 0,
  expires_at  INTEGER NOT NULL DEFAULT 0,      -- 0 = muddatsiz
  active      INTEGER NOT NULL DEFAULT 1,
  note        TEXT,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reminders_sent (
  user_id     INTEGER NOT NULL,
  kind        TEXT    NOT NULL,                -- exp3 | exp0
  until       INTEGER NOT NULL,                -- qaysi obuna muddati uchun
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, until)
);

CREATE TABLE IF NOT EXISTS admin_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  action      TEXT    NOT NULL,
  user_id     INTEGER,
  detail      TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_log_user ON admin_log(user_id, id);

CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL
);
