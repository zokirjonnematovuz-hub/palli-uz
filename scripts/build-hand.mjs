// Yozish mashqi uchun so'z ro'yxatlari: data/words.json (1–4급, kitob = daraja) + data/words56.json (5–6급)
// Natija: public/hand/l1.json … l6.json — [[ko, uz], ...]
import fs from 'fs';

const W14 = JSON.parse(fs.readFileSync('data/words.json', 'utf8'));
const W56 = JSON.parse(fs.readFileSync('data/words56.json', 'utf8'));
const lists = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
const seen = {};
const add = (lvl, ko, uz) => {
  ko = String(ko).replace(/\(.*?\)/g, '').replace(/[^가-힣 ]/g, '').replace(/\s+/g, ' ').trim();
  uz = String(uz).trim();
  if (!ko || !uz) return;
  const key = lvl + ko;
  if (seen[key]) {
    if (!seen[key][1].split('; ').includes(uz)) seen[key][1] += '; ' + uz;
    return;
  }
  seen[key] = [ko, uz];
  lists[lvl].push(seen[key]);
};
for (const w of W14) add(w.book, w.ko, w.uz);
for (const w of W56) add(w.level, w.ko, w.uz);
fs.mkdirSync('public/hand', { recursive: true });
for (const [l, arr] of Object.entries(lists)) fs.writeFileSync(`public/hand/l${l}.json`, JSON.stringify(arr));
console.log(Object.fromEntries(Object.entries(lists).map(([l, a]) => [l, a.length])));
