-- Ikki tarif: Standart (std) va IBT Pro (pro); IBT rejimi
ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'pro';      -- faol obuna tarifi (premium_until bilan birga)
ALTER TABLE payments ADD COLUMN plan TEXT NOT NULL DEFAULT 'pro';   -- qaysi tarif uchun to'lov
ALTER TABLE mock_attempts ADD COLUMN mode TEXT NOT NULL DEFAULT 'std'; -- std = oddiy mock, ibt = IBT rejimi
ALTER TABLE mock_attempts ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'; -- boshlanganda foydalanuvchi tarifi
CREATE INDEX IF NOT EXISTS idx_mock_mode ON mock_attempts(user_id, mode);
