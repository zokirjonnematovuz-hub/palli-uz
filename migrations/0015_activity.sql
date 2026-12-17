-- Foydalanuvchilar qaysi bo‘limda qancha vaqt o‘tkazishi: kun × foydalanuvchi × ekran bo‘yicha yig‘indi
CREATE TABLE IF NOT EXISTS screen_time (
  user_id INTEGER NOT NULL,
  day     INTEGER NOT NULL,             -- Toshkent kuni boshi (ms)
  screen  TEXT    NOT NULL,             -- ekran nomi (mock, exam, type, hand, ...)
  visits  INTEGER NOT NULL DEFAULT 0,   -- necha marta ochilgan
  ms      INTEGER NOT NULL DEFAULT 0,   -- faol o‘tkazilgan vaqt (ilova ochiq va foydalanuvchi harakatda)
  PRIMARY KEY (user_id, day, screen)
);
CREATE INDEX IF NOT EXISTS idx_screen_time_day ON screen_time (day, screen);
