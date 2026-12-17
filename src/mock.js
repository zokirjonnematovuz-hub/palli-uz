// palli Mock TOPIK — savollar to'plami, baholash, narx
import T1_01 from '../data/mocks/t1-01.json';
import T2_01 from '../data/mocks/t2-01.json';

export const FREE_PER_MONTH = 2; // bepul foydalanuvchiga har bo‘limda oyiga urinishlar soni (mock ham)
export const PRACTICE_PLAYS = 2; // tayyorgarlik uchun: har bir audio kamida 2 marta (haqiqiy imtihonda 1 marta)
export const PRICES = { one: 15000 }; // yagona tarif «Palli Pro», so'm / 30 kun
export const SECTION_GRACE_MS = 8000; // bo'lim vaqti tugaganidan keyin tarmoq uchun zaxira
export const HEARTBEAT_LIMIT_MS = 90000; // shu muddat signal kelmasa — imtihon bekor
export const PREMIUM_DAYS = 30;

const PREFIX = { listen: 'L', read: 'R', write: 'W' };

// To'plamni bir marta yassilab olamiz: har bir savolga ID, raqam, guruh ma'lumoti
function prepare(raw) {
  const sections = raw.sections.map((sec) => {
    const items = [];
    sec.groups.forEach((g, gi) => {
      const groupClip = g.script ? `${PREFIX[sec.key]}g${gi + 1}` : null;
      g.items.forEach((it) => {
        const n = items.length + 1;
        items.push({
          id: `${PREFIX[sec.key]}${n}`,
          n,
          gi,
          g: g.g,
          t: g.t,
          plays: Math.max(PRACTICE_PLAYS, g.plays || 1),
          clip: it.script ? `${PREFIX[sec.key]}${n}` : groupClip,
          script: it.script || g.script || null,
          passage: it.passage || g.passage || null,
          q: it.q || null,
          o: it.o || null,
          a: it.a ?? null,
          write: !!it.write,
          order: Array.isArray(it.o) && it.o.length === 4 && it.o.every((x) => /^(\([가-라]\)-?){4}$/.test(x)),
          min: it.min ?? 0,
          max: it.max ?? 0,
          pts: it.pts ?? 0,
          model: it.model || null,
        });
      });
    });
    return { key: sec.key, ko: sec.ko, uz: sec.uz, minutes: sec.minutes, premium: !!sec.premium, items };
  });
  return { id: raw.id, level: raw.level, title: raw.title, sections };
}

export const SETS = [T1_01, T2_01].map(prepare);
export const SET_BY_ID = Object.fromEntries(SETS.map((s) => [s.id, s]));

// Shu urinishda qatnashadigan bo'limlar (bepul foydalanuvchiga yozish bo'limi berilmaydi)
export const sectionsFor = (set, premium) => set.sections.filter((s) => premium || !s.premium);

export const sectionMs = (sec) => sec.minutes * 60000;

// Imtihonchiga ko'rinadigan ko'rinish — to'g'ri javoblarsiz
export function publicSet(set, premium) {
  return {
    id: set.id,
    level: set.level,
    title: set.title,
    sections: sectionsFor(set, premium).map((sec) => ({
      key: sec.key,
      ko: sec.ko,
      uz: sec.uz,
      minutes: sec.minutes,
      items: sec.items.map((it) => {
        const o = { id: it.id, n: it.n, gi: it.gi, g: it.g, t: it.t };
        if (sec.key === 'listen') {
          o.clip = it.clip;
          o.plays = it.plays;
          o.s = it.script; // ovoz fayli bo'lmasa, qurilma o'zi o'qishi uchun
        }
        if (it.passage) o.passage = it.passage;
        if (it.q) o.q = it.q;
        if (it.write) Object.assign(o, { write: true, min: it.min, max: it.max, pts: it.pts });
        else o.o = it.o;
        if (it.order) o.order = true;
        return o;
      }),
    })),
  };
}

// Toshkent vaqti bo'yicha joriy oy boshi
export function monthStart(ts = Date.now()) {
  const OFFSET = 5 * 3600 * 1000;
  const d = new Date(ts + OFFSET);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - OFFSET;
}

export const isPremium = (u, t = Date.now()) => (u.premium_until || 0) > t;

// Yagona pullik tarif — «Palli Pro» (ichki nomi 'pro'). Eski Standart obunachilari ham hamma imkoniyatni oladi.
export const planOf = (u, t = Date.now()) => (isPremium(u, t) ? 'pro' : 'free');
export const normPlan = () => 'pro';
export const PLAN_TITLE = 'Palli Pro';

export const priceFor = (_u, _plan, P = PRICES) => P.one;

function gradeFor(level, total) {
  const cuts = level === 1 ? [[140, 2], [80, 1]] : [[230, 6], [190, 5], [150, 4], [120, 3]];
  for (const [min, g] of cuts) if (total >= min) return g;
  return 0;
}

// Yakuniy natija (DB'ga saqlanadi)
export function scoreAttempt(set, attempt) {
  const premium = !!attempt.premium;
  const answers = JSON.parse(attempt.answers || '{}');
  const times = JSON.parse(attempt.result || '{}').times || {};
  const secs = [];
  const types = new Map();
  for (const sec of sectionsFor(set, premium)) {
    if (sec.key === 'write') {
      secs.push({
        key: sec.key,
        uz: sec.uz,
        written: sec.items.map((it) => String(answers[it.id] || '').replace(/\n/g, '').length),
        graded: false,
        ms: times[sec.key] ?? null,
      });
      continue;
    }
    let correct = 0;
    for (const it of sec.items) {
      const ok = answers[it.id] === it.a;
      if (ok) correct++;
      const k = `${sec.key}|${it.t}`;
      const tt = types.get(k) || { sec: sec.key, t: it.t, correct: 0, total: 0 };
      tt.total++;
      if (ok) tt.correct++;
      types.set(k, tt);
    }
    const total = sec.items.length;
    secs.push({
      key: sec.key,
      uz: sec.uz,
      correct,
      total,
      score: Math.round((correct * 100) / total),
      max: 100,
      ms: times[sec.key] ?? null,
    });
  }
  const lr = secs.filter((s) => s.key !== 'write').reduce((n, s) => n + s.score, 0);
  const level = set.level;
  // TOPIK II: yozish avtomatik baholanmaydi — tinglash+o'qish 300 ballik shkalaga keltiriladi (taxminiy)
  const total = level === 1 ? lr : Math.round(lr * 1.5);
  return {
    level,
    setId: set.id,
    title: set.title,
    sections: secs,
    total,
    max: level === 1 ? 200 : 300,
    estimated: level === 2,
    grade: gradeFor(level, total),
    types: [...types.values()],
    answered: Object.keys(answers).length,
  };
}

// Yozish bo'limi AI bahosini natijaga qo'shadi: umumiy ball endi taxminiy emas (L + R + W, 300 ballik)
export function applyWriteGrade(result, items) {
  const w = result.sections.find((s) => s.key === 'write');
  if (!w) return result;
  w.graded = true;
  w.ai = true;
  w.score = Math.min(100, items.reduce((n, x) => n + x.score, 0));
  w.max = 100;
  w.items = items;
  const lr = result.sections.filter((s) => s.key !== 'write').reduce((n, s) => n + s.score, 0);
  result.total = lr + w.score;
  result.estimated = false;
  result.aiWrite = true;
  result.grade = gradeFor(result.level, result.total);
  return result;
}

// Yozish bo'limini AI bilan baholash kerakmi (TOPIK II, yozish bo'limi bor, hali baholanmagan)
export const needsWriteGrade = (result) => !!result?.sections?.some((s) => s.key === 'write' && !s.graded);

// Batafsil tahlil (faqat Premium): har bir savol, sizning javobingiz, to'g'ri javob, matn
export function reviewOf(set, attempt) {
  const answers = JSON.parse(attempt.answers || '{}');
  return sectionsFor(set, !!attempt.premium).map((sec) => ({
    key: sec.key,
    uz: sec.uz,
    items: sec.items.map((it) => ({
      id: it.id,
      n: it.n,
      t: it.t,
      g: it.g,
      q: it.q,
      o: it.o,
      a: it.a,
      mine: answers[it.id] ?? null,
      script: it.script,
      passage: it.passage,
      write: it.write || undefined,
      model: it.model || undefined,
      pts: it.write ? it.pts : undefined,
    })),
  }));
}
