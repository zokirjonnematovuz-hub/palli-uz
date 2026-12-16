// «Tez yozish»: kunlik 25 so‘z va natijani hisoblash (brauzer va server bir xil formulada)
import { BY_LEVEL } from './quiz.js';

export const TYPE_WORDS = 25;

// Hangul bo‘g‘inini harflarga (자모) ajratadi: 한 → ㅎㅏㄴ
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export function jamo(s) {
  let out = '';
  for (const ch of String(s || '').normalize('NFC')) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c >= 0 && c < 11172) out += CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28];
    else if (/[ㄱ-ㅣ]/.test(ch)) out += ch;
  }
  return out;
}

function lcs(a, b) {
  if (!a.length || !b.length) return 0;
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[b.length];
}

// typed — foydalanuvchi yozgan so‘zlar, words — kerakli so‘zlar, ms — sarflangan vaqt
// errs — xato bosilgan harflar soni (Tez yozish xato harfni qabul qilmaydi); berilmasa aniqlik so‘zlarni solishtirib hisoblanadi
export function typeStats(words, typed, ms, errs) {
  let ok = 0;
  let okJamo = 0;
  let match = 0;
  let total = 0;
  words.forEach((w, i) => {
    const t = String(typed[i] || '').trim();
    const a = jamo(w);
    const b = jamo(t);
    if (t === w) {
      ok++;
      okJamo += a.length;
    }
    match += lcs([...a], [...b]);
    total += Math.max(a.length, b.length);
  });
  const min = Math.max(ms, 1) / 60000;
  return {
    ok,
    wpm: Math.round((ok / min) * 10) / 10,
    cpm: Math.round(okJamo / min),
    acc: errs == null ? (total ? Math.round((100 * match) / total) : 0) : okJamo ? Math.round((100 * okJamo) / (okJamo + errs)) : 0,
  };
}

// Kun bo‘yicha bir xil tasodif: hamma foydalanuvchiga o‘sha kuni bir xil so‘zlar
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function dailyWords(day) {
  const pool = [...BY_LEVEL[1], ...BY_LEVEL[2]].filter((w) => /^[가-힣]{1,4}$/.test(w.ko));
  const rnd = seeded(Math.floor(day / 86400000) * 2654435761);
  const seen = new Set();
  const out = [];
  while (out.length < TYPE_WORDS && seen.size < pool.length) {
    const w = pool[Math.floor(rnd() * pool.length)];
    if (seen.has(w.ko)) continue;
    seen.add(w.ko);
    out.push({ ko: w.ko, uz: w.uz });
  }
  return out;
}
