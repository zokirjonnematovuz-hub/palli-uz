// palli — Yozish mashqi: harflar, bo'g'inlar, rasmli mavzular va bosqichlar ro'yxati
// Chiziq koordinatalari 0–100 kvadratda: [x1, y1, x2, y2, ...] — har bir massiv bitta chiziq (yozish tartibida)

const ring = (cx, cy, r, n = 28) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 - (i / n) * Math.PI * 2; // tepadan, soat miliga teskari
    p.push(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)));
  }
  return p;
};

export const STROKES = {
  ㄱ: [[20, 24, 76, 24, 76, 82]],
  ㄴ: [[26, 18, 26, 76, 82, 76]],
  ㄷ: [[24, 24, 76, 24], [24, 24, 24, 76, 80, 76]],
  ㄹ: [[22, 20, 76, 20, 76, 48], [24, 48, 76, 48], [24, 48, 24, 80, 80, 80]],
  ㅁ: [[24, 22, 24, 78], [24, 22, 76, 22, 76, 78], [24, 78, 76, 78]],
  ㅂ: [[28, 16, 28, 80], [72, 16, 72, 80], [28, 46, 72, 46], [28, 80, 72, 80]],
  ㅅ: [[50, 16, 46, 46, 18, 82], [48, 44, 82, 82]],
  ㅇ: [ring(50, 50, 30)],
  ㅈ: [[22, 22, 76, 22], [60, 22, 44, 52, 18, 82], [48, 50, 82, 82]],
  ㅊ: [[44, 8, 56, 16], [22, 28, 78, 28], [60, 28, 44, 54, 18, 84], [48, 52, 82, 84]],
  ㅋ: [[20, 24, 76, 24, 76, 82], [22, 52, 76, 52]],
  ㅌ: [[24, 22, 76, 22], [24, 50, 72, 50], [24, 22, 24, 78, 80, 78]],
  ㅍ: [[18, 22, 82, 22], [38, 22, 38, 78], [62, 22, 62, 78], [14, 78, 86, 78]],
  ㅎ: [[44, 8, 56, 14], [20, 26, 80, 26], ring(50, 60, 20)],
  ㅏ: [[40, 8, 40, 92], [40, 50, 70, 50]],
  ㅑ: [[40, 8, 40, 92], [40, 38, 70, 38], [40, 62, 70, 62]],
  ㅓ: [[30, 50, 60, 50], [60, 8, 60, 92]],
  ㅕ: [[30, 38, 60, 38], [30, 62, 60, 62], [60, 8, 60, 92]],
  ㅗ: [[50, 34, 50, 62], [12, 62, 88, 62]],
  ㅛ: [[38, 34, 38, 62], [62, 34, 62, 62], [12, 62, 88, 62]],
  ㅜ: [[12, 40, 88, 40], [50, 40, 50, 76]],
  ㅠ: [[12, 40, 88, 40], [38, 40, 38, 76], [62, 40, 62, 76]],
  ㅡ: [[10, 50, 90, 50]],
  ㅣ: [[50, 8, 50, 92]],
  ㅐ: [[30, 8, 30, 92], [30, 50, 52, 50], [70, 8, 70, 92]],
  ㅒ: [[30, 8, 30, 92], [30, 38, 52, 38], [30, 62, 52, 62], [70, 8, 70, 92]],
  ㅔ: [[22, 50, 44, 50], [44, 8, 44, 92], [72, 8, 72, 92]],
  ㅖ: [[20, 38, 44, 38], [20, 62, 44, 62], [44, 8, 44, 92], [72, 8, 72, 92]],
};

// Harflar bosqichi: 14 undosh + 10 unli
export const JAMO = [
  ['ㄱ', 'g / k', 'undosh'], ['ㄴ', 'n', 'undosh'], ['ㄷ', 'd / t', 'undosh'], ['ㄹ', 'r / l', 'undosh'],
  ['ㅁ', 'm', 'undosh'], ['ㅂ', 'b / p', 'undosh'], ['ㅅ', 's', 'undosh'], ['ㅇ', '— / ng', 'undosh (bo‘g‘in boshida o‘qilmaydi)'],
  ['ㅈ', 'j', 'undosh'], ['ㅊ', 'ch', 'undosh'], ['ㅋ', 'k', 'undosh'], ['ㅌ', 't', 'undosh'],
  ['ㅍ', 'p', 'undosh'], ['ㅎ', 'h', 'undosh'],
  ['ㅏ', 'a', 'unli'], ['ㅑ', 'ya', 'unli'], ['ㅓ', 'eo (o‘)', 'unli'], ['ㅕ', 'yeo (yo‘)', 'unli'],
  ['ㅗ', 'o', 'unli'], ['ㅛ', 'yo', 'unli'], ['ㅜ', 'u', 'unli'], ['ㅠ', 'yu', 'unli'],
  ['ㅡ', 'eu (ы)', 'unli'], ['ㅣ', 'i', 'unli'],
].map(([ko, rom, uz]) => ({ ko, rom, uz }));

// Bo'g'in yasash: 40 ta, osondan qiyinga
export const SYL = '가나다라마바사아자차카타파하거고구그기너노누니머모무미야여요유개게각간갈감강밥산문물집'.split('');

// Rasmli birinchi so'zlar: 8 mavzu × 4 so'z
const T = '#1e1517';
export const TOPICS = [
  { title: 'Salomlashish', tint: '#fdf0e3', words: [
    ['안녕하세요', 'salom', 'M36 84V46a5 5 0 0 1 10 0V30a5 5 0 0 1 10 0v4a5 5 0 0 1 10 0v10a5 5 0 0 1 9 3L60 84Z M24 30q-6 6 0 12 M18 24q-12 12 0 24'],
    ['감사합니다', 'rahmat', 'M50 80 24 54a15 15 0 0 1 26-22 15 15 0 0 1 26 22Z'],
    ['죄송합니다', 'kechirasiz', 'M50 18a32 32 0 1 0 .1 0Z M38 42v2 M62 42v2 M36 66q14-12 28 0'],
    ['괜찮아요', 'hechqisi yo‘q', 'M50 18a32 32 0 1 0 .1 0Z M34 52l11 11 21-24'],
  ] },
  { title: 'Tana — bosh qismi', tint: '#e9effc', words: [
    ['눈', 'ko‘z', 'M12 52Q50 18 88 52Q50 84 12 52Z M50 38a14 14 0 1 0 .1 0Z M26 28Q50 12 74 28'],
    ['코', 'burun', 'M50 18Q46 50 34 64Q42 76 50 70Q58 76 66 64Q54 50 50 18Z M42 66h.1 M58 66h.1'],
    ['입', 'og‘iz', 'M20 50Q36 34 50 44Q64 34 80 50Q64 72 50 72Q36 72 20 50Z M20 50H80'],
    ['귀', 'quloq', 'M60 18Q28 16 30 50Q32 62 42 68Q46 84 60 80Q74 74 72 50Q74 22 60 18Z M56 38Q44 42 50 56'],
  ] },
  { title: 'Tana — qo‘l va oyoq', tint: '#e9effc', words: [
    ['머리', 'bosh', 'M50 22a26 28 0 1 0 .1 0Z M26 42Q36 18 74 40 M42 54h.1 M58 54h.1 M44 68q6 4 12 0'],
    ['어깨', 'yelka', 'M14 86Q16 60 38 56H62Q84 60 86 86 M50 18a14 14 0 1 0 .1 0Z M44 46v10 M56 46v10'],
    ['손', 'qo‘l', 'M36 84V46a5 5 0 0 1 10 0V28a5 5 0 0 1 10 0v4a5 5 0 0 1 10 0v12a5 5 0 0 1 9 3L60 84Z M26 50l10 10'],
    ['발', 'oyoq', 'M38 16V62Q38 84 60 84H76Q84 84 82 74Q80 66 62 62V16'],
  ] },
  { title: 'Hayvonlar', tint: '#fdeedd', words: [
    ['강아지', 'kuchukcha', 'M30 40Q22 30 18 50Q20 62 30 58 M70 40Q78 30 82 50Q80 62 70 58 M30 40Q50 26 70 40V66Q50 82 30 66Z M42 52h.1 M58 52h.1 M46 64q4 4 8 0'],
    ['고양이', 'mushuk', 'M26 74V38L34 20 44 34H56L66 20 74 38V74Q50 86 26 74Z M42 52h.1 M58 52h.1 M46 64q4 4 8 0 M14 58h14 M72 58h14'],
    ['토끼', 'quyon', 'M40 44Q30 10 40 10Q48 12 46 42 M60 44Q70 10 60 10Q52 12 54 42 M50 40a24 22 0 1 0 .1 0Z M42 58h.1 M58 58h.1 M46 70q4 3 8 0'],
    ['호랑이', 'yo‘lbars', 'M24 72V40L30 26 42 34H58L70 26 76 40V72Q50 88 24 72Z M42 52h.1 M58 52h.1 M46 64q4 4 8 0 M50 34v8 M28 50h8 M64 50h8'],
  ] },
  { title: 'Ovqat', tint: '#fde9e4', words: [
    ['김치찌개', 'kimchi sho‘rvasi', 'M20 50H80V68Q80 82 66 82H34Q20 82 20 68Z M12 50H88 M40 40q4-8 0-14 M58 40q4-8 0-14'],
    ['삼계탕', 'tovuqli sho‘rva', 'M14 48H86Q84 80 50 82Q16 80 14 48Z M38 48q2-18 16-20q14 2 8 20 M30 30q-6-6-2-12'],
    ['불고기', 'bulgogi (qovurma)', 'M12 60a38 14 0 1 0 76 0a38 14 0 1 0-76 0Z M30 56q8-6 16 0t16 0 M34 64q8-6 16 0t14 0'],
    ['비빔밥', 'bibimbap', 'M14 46H86Q84 80 50 82Q16 80 14 46Z M50 34a10 8 0 1 0 .1 0Z M24 46q6-8 12 0 M64 46q6-8 12 0'],
  ] },
  { title: 'Raqamlar', tint: '#eaf6ee', words: [
    ['일', 'bir (1)', 'M44 30 54 22V80 M42 80H66'],
    ['이', 'ikki (2)', 'M34 34Q40 20 54 22Q68 26 62 42L34 80H68'],
    ['삼', 'uch (3)', 'M34 28Q48 16 62 26Q68 40 50 48Q70 52 64 70Q50 86 32 74 M48 48h4'],
    ['사', 'to‘rt (4)', 'M58 80V20L30 62H70'],
  ] },
  { title: 'Texnologiya', tint: '#eef0f3', words: [
    ['컴퓨터', 'kompyuter', 'M16 22H84V64H16Z M42 64 38 80H62L58 64 M32 80H68'],
    ['노트북', 'noutbuk', 'M24 26H76V62H24Z M10 62H90L84 74H16Z'],
    ['스마트폰', 'smartfon', 'M34 12H66Q72 12 72 18V82Q72 88 66 88H34Q28 88 28 82V18Q28 12 34 12Z M46 78H54 M44 20H56'],
    ['전화', 'telefon', 'M28 20Q16 24 20 40Q30 68 60 80Q76 84 80 72L68 60 58 66Q44 58 36 44L42 34Z'],
  ] },
  { title: 'Uy', tint: '#f3eefc', words: [
    ['침대', 'karavot', 'M12 34V80 M88 56V80 M12 62H88 M12 56H88V62 M18 46H38Q44 46 44 52V56H18Z'],
    ['베개', 'yostiq', 'M16 36Q50 26 84 36Q90 50 84 64Q50 74 16 64Q10 50 16 36Z'],
    ['의자', 'stul', 'M32 14V82 M32 52H68V82 M32 52 32 14Q50 10 50 14 M32 30H50'],
    ['책상', 'yozuv stoli', 'M10 40H90 M16 40V84 M84 40V84 M56 40V70H84 M60 56H80 M28 40V24H44V40'],
  ] },
].map((t) => ({ ...t, words: t.words.map(([ko, uz, art]) => ({ ko, uz, art, tint: t.tint, stroke: T })) }));

// Bosqichlar: n — elementlar soni (TOPIK ro'yxatlari public/hand/l*.json da)
export const STAGES = [
  { key: 'jamo', title: 'Harflar', badge: 'ㄱ', sub: '14 undosh + 10 unli · ㄱ ㄴ ㄷ … ㅏ ㅓ ㅗ', n: JAMO.length, unit: 'harf' },
  { key: 'syl', title: 'Bo‘g‘in yasash', badge: '가', sub: 'ㄱ + ㅏ = 가 · keyin 받침: 각, 간', n: SYL.length, unit: 'bo‘g‘in' },
  { key: 'start', title: 'Birinchi so‘zlar', badge: '눈', sub: 'Rasmli mavzular: tana, hayvonlar, ovqat', n: TOPICS.length * 4, unit: 'so‘z' },
  { key: 'l1', title: 'TOPIK 1급', badge: '1', n: 725, unit: 'so‘z' },
  { key: 'l2', title: 'TOPIK 2급', badge: '2', n: 705, unit: 'so‘z' },
  { key: 'l3', title: 'TOPIK 3급', badge: '3', n: 620, unit: 'so‘z' },
  { key: 'l4', title: 'TOPIK 4급', badge: '4', n: 646, unit: 'so‘z' },
  { key: 'l5', title: 'TOPIK 5급', badge: '5', n: 612, unit: 'so‘z' },
  { key: 'l6', title: 'TOPIK 6급', badge: '6', n: 617, unit: 'so‘z' },
];
