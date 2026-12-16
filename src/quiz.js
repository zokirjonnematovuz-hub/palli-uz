import WORDS from '../data/words.json';

export { WORDS };
export const LEVELS = [1, 2];
export const BY_LEVEL = Object.fromEntries(LEVELS.map((l) => [l, WORDS.filter((w) => w.level === l)]));

export const QUESTIONS = 20;
export const TIME_LIMIT_MS = 15000; // har bir savolga
export const GRACE_MS = 2500; // tarmoq kechikishi uchun
export const FEEDBACK_MS = 1500; // javobdan keyin keyingi savolgacha
export const FULL_BONUS_MS = 3000; // shu vaqtgacha javob = to'liq bonus
export const BASE_POINTS = 10;
export const MAX_BONUS = 5;
export const MAX_SCORE = QUESTIONS * (BASE_POINTS + MAX_BONUS);

function randInt(n) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// "qor, koʻz" -> ["qor", "koʻz"]; ma'nosi ustma-ust tushadigan variantlarni chetlash uchun
const meanings = (uz) =>
  uz
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .split(/[,/;]/)
    .map((s) => s.trim())
    .filter(Boolean);

function pickOptions(word, pool) {
  const opts = [word.id];
  const usedTexts = new Set([word.uz.toLowerCase()]);
  const usedMeanings = new Set(meanings(word.uz));
  const take = (cands) => {
    for (const c of cands) {
      if (opts.length >= 4) return;
      if (c.id === word.id) continue;
      const m = meanings(c.uz);
      if (usedTexts.has(c.uz.toLowerCase()) || m.some((x) => usedMeanings.has(x))) continue;
      opts.push(c.id);
      usedTexts.add(c.uz.toLowerCase());
      m.forEach((x) => usedMeanings.add(x));
    }
  };
  // Avval shu turdagi so'zlardan (fe'lga fe'l, sifatga sifat, otga ot) — taxmin qilib bo'lmasin.
  // Butun ro'yxatni aralashtirish o'rniga tasodifiy namunalar olinadi (CPU tejaladi).
  take(sample(pool.byKind[word.kind] || [], 40));
  if (opts.length < 4) take(sample(pool, 80));
  if (opts.length < 4) take(shuffle(pool.slice()));
  return shuffle(opts);
}

function sample(arr, k) {
  const out = [];
  for (let i = 0; i < k && arr.length; i++) out.push(arr[randInt(arr.length)]);
  return out;
}

for (const l of LEVELS) {
  const pool = BY_LEVEL[l];
  pool.byKind = {};
  for (const w of pool) (pool.byKind[w.kind] ||= []).push(w);
}

export function buildTest(level) {
  const pool = BY_LEVEL[level];
  const picked = new Set();
  while (picked.size < QUESTIONS) picked.add(pool[randInt(pool.length)]);
  return [...picked].map((w) => {
    const o = pickOptions(w, pool);
    return { w: w.id, o, a: o.indexOf(w.id) };
  });
}

export function publicQuestion(q) {
  const w = WORDS[q.w];
  return { id: w.id, ko: w.ko, options: q.o.map((id) => WORDS[id].uz) };
}

export function pointsFor(ok, ms) {
  if (!ok) return 0;
  const t = Math.min(1, Math.max(0, (TIME_LIMIT_MS - ms) / (TIME_LIMIT_MS - FULL_BONUS_MS)));
  return BASE_POINTS + Math.round(MAX_BONUS * t);
}
