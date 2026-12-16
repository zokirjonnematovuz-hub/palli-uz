-- Tez yozish: «Mening so‘zlarim» rejimi — har bir urinishning so‘zlari saqlanadi (natijani server shu so‘zlar bo‘yicha tekshiradi)
ALTER TABLE type_runs ADD COLUMN mode TEXT NOT NULL DEFAULT 'day';
ALTER TABLE type_runs ADD COLUMN words TEXT;
