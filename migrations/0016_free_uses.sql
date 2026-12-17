-- Bepul foydalanuvchiga har bo‘limda oyiga 2 ta urinish: (foydalanuvchi, bo‘lim, oy) bo‘yicha hisob
CREATE TABLE IF NOT EXISTS free_uses (
  user_id INTEGER NOT NULL,
  section TEXT    NOT NULL,   -- quiz, type, game, hand, cards, listen, write, writeai
  month   INTEGER NOT NULL,   -- Toshkent oyi boshi (ms)
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, section, month)
);
