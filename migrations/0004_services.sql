-- Xizmatlar: shaxsiy subdomen sayt (1-taklif) yoki kerakli funksiyalar (2-taklif) bo'yicha arizalar
CREATE TABLE IF NOT EXISTS service_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  offer INTEGER NOT NULL,            -- 1: ismingiz.palli.uz sayt, 2: kerakli funksiyalar
  subdomain TEXT,                    -- 1-taklif uchun istalgan nom
  features TEXT,                     -- 2-taklif uchun tanlangan funksiyalar (JSON massiv)
  details TEXT,                      -- qo'shimcha izoh
  contact TEXT NOT NULL,             -- Telegram username yoki telefon
  status TEXT NOT NULL DEFAULT 'new',-- new | contacted | done | rejected
  note TEXT,                         -- admin izohi (foydalanuvchiga ko'rinadi)
  created_at INTEGER NOT NULL,
  updated_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_service_user ON service_requests (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_service_status ON service_requests (status, created_at);
