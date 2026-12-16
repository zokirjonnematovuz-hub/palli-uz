-- «So‘z kartochkalari»: foydalanuvchi har bir so‘zni «bilaman» (known=1) yoki «bilmayman» (known=0) qoziqiga ajratadi.
-- Qatori yo‘q so‘z — hali ko‘rilmagan.
CREATE TABLE IF NOT EXISTS card_marks (
  user_id    INTEGER NOT NULL REFERENCES users(id),
  word_id    INTEGER NOT NULL,
  known      INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, word_id)
);
