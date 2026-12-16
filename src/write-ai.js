// palli — Yozish mashg'uloti: AI ustoz tahlili (Premium, Cloudflare Workers AI)
import { HttpError } from './http.js';

export const AI_DAILY = 10; // premium foydalanuvchiga kuniga AI tahlil soni
export const AI_GLOBAL_DAILY = 400; // butun xizmat uchun kunlik himoya chegarasi (xarajat nazorati)
const MODEL = '@cf/openai/gpt-oss-120b';
const FALLBACK = '@cf/openai/gpt-oss-20b';

export const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);

export function cleanInput(b) {
  const text = clip(b?.text, 2000).trim();
  if (text.replace(/\s/g, '').length < 10) throw new HttpError(400, 'Matn juda qisqa — kamida bir nechta jumla yozing.');
  if (!/[가-힣]/.test(text)) throw new HttpError(400, 'Matn koreys tilida bo‘lishi kerak.');
  return {
    task: clip(b?.task, 40),
    title: clip(b?.title, 120),
    prompt: clip(b?.prompt, 900),
    style: b?.style === 'plain' ? 'plain' : 'polite',
    min: Math.max(0, Math.min(1000, Number(b?.min) || 0)),
    max: Math.max(0, Math.min(1000, Number(b?.max) || 0)),
    level: ['easy', 'mid', 'topik'].includes(b?.level) ? b.level : 'easy',
    text,
  };
}

const LVL_UZ = { easy: 'boshlang‘ich (TOPIK 1급)', mid: 'boshlang‘ich-o‘rta (TOPIK 2급)', topik: 'TOPIK II (3–6급) yozma imtihon' };

function systemPrompt(x) {
  return [
    'Siz tajribali koreys tili o‘qituvchisisiz. O‘quvchilaringiz — o‘zbeklar.',
    `O‘quvchi darajasi: ${LVL_UZ[x.level]}.`,
    x.style === 'plain'
      ? 'Talab qilinadigan uslub: faqat -다 (yozma uslub, 했다/이다/한다). 합니다/해요 ishlatilsa — bu xato.'
      : 'Talab qilinadigan uslub: 해요 yoki 합니다 (ikkalasi ham to‘g‘ri hurmat uslubi — 합니다 ni 해요 ga almashtirishni xato deb ko‘rsatmang). -다 bilan tugagan jumla va hurmat uslubida 나는/내가 ishlatish — uslub xatosi (저는/제가 bo‘lishi kerak).',
    'Vazifa: o‘quvchi matnini tekshiring va FAQAT bitta JSON obyekt qaytaring, boshqa hech narsa yozmang.',
    'JSON tuzilishi:',
    '{"score": 0-100 butun son (mazmun, grammatika, so‘z boyligi, uslub, hajmga qarab),',
    ' "summary": "1–2 jumla umumiy baho (o‘zbekcha)",',
    ' "errors": [{"wrong": "matndagi xato bo‘lak (aynan matndan)", "right": "to‘g‘ri varianti", "why": "qisqa o‘zbekcha izoh"}],',
    ' "words": [{"wrong": "noto‘g‘ri yoki g‘ayritabiiy ishlatilgan so‘z", "right": "mos so‘z", "why": "nega"}],',
    ' "corrected": "o‘quvchi matnining to‘liq tuzatilgan varianti (mazmunini saqlang, darajasiga mos)",',
    ' "tips": ["keyingi safar uchun 2–3 ta aniq maslahat"],',
    ' "exercises": [{"q": "o‘quvchining aynan shu xatolariga asoslangan yangi mashq (o‘zbekcha ko‘rsatma + koreyscha misol)", "a": "to‘g‘ri javob"}]}',
    'Qoidalar:',
    '- Barcha izohlar o‘zbek tilida (lotin yozuvida) va faqat hurmat shaklida: “siz”, “yozing”, “e’tibor bering”. Hech qachon “sen” shaklini ishlatmang.',
    '- errors: imlo, bo‘sh joy (띄어쓰기), qo‘shimchalar (조사), fe’l shakli, zamon, uslub xatolari. Har birini alohida yozing, ko‘pi bilan 12 ta.',
    '- words: so‘z tanlovi xatolari, ko‘pi bilan 6 ta. Bo‘lmasa — bo‘sh massiv.',
    '- To‘g‘ri yozilgan joyni xato deb ko‘rsatmang. Ikkilansangiz — ko‘rsatmang.',
    '- exercises: 3–4 ta, qisqa va aniq; har biri bitta aniq javobga ega bo‘lsin (masalan: “Bo‘sh joyga to‘g‘ri qo‘shimchani yozing: 친구(  ) 만나요” → “를”).',
    '- errors.wrong — iloji boricha qisqa bo‘lak (butun jumla emas, faqat xato so‘z yoki ibora).',
    '- Koreyscha tinish belgilari qoidalariga rioya qiling (요 bilan tugagan jumladan keyin nuqta qo‘yiladi).',
  ].join('\n');
}

function userPrompt(x) {
  const n = x.text.replace(/\n/g, '').length;
  return [
    `Topshiriq: ${x.title}`,
    x.prompt ? `Shart: ${x.prompt}` : '',
    x.min ? `Talab qilingan hajm: ${x.min}–${x.max} belgi. O‘quvchi matni: ${n} belgi.` : '',
    '',
    'O‘quvchi matni:',
    '"""',
    x.text,
    '"""',
  ]
    .filter((s) => s !== '')
    .join('\n');
}

export function extractJson(s) {
  if (!s) return null;
  if (typeof s === 'object') return s;
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch {
    return null;
  }
}

const arr = (v, n, map) => (Array.isArray(v) ? v.slice(0, n).map(map).filter(Boolean) : []);
const pair = (e) => {
  const wrong = clip(e?.wrong, 200).trim();
  const right = clip(e?.right, 200).trim();
  if (!wrong || !right || wrong === right) return null;
  return { wrong, right, why: clip(e?.why, 400).trim() };
};

export function sanitize(o) {
  const score = Number.isFinite(+o?.score) ? Math.max(0, Math.min(100, Math.round(+o.score))) : null;
  return {
    score,
    summary: clip(o?.summary, 500).trim(),
    errors: arr(o?.errors, 12, pair),
    words: arr(o?.words, 6, pair),
    corrected: clip(o?.corrected, 2500).trim(),
    tips: arr(o?.tips, 4, (t) => clip(typeof t === 'string' ? t : t?.text, 300).trim() || null),
    exercises: arr(o?.exercises, 4, (e) => {
      const q = clip(e?.q, 400).trim();
      return q ? { q, a: clip(e?.a, 300).trim() } : null;
    }),
  };
}

async function runModel(env, model, x) {
  const out = await env.AI.run(model, {
    messages: [
      { role: 'system', content: systemPrompt(x) },
      { role: 'user', content: userPrompt(x) },
    ],
    max_tokens: 3000,
    reasoning_effort: 'low',
    response_format: { type: 'json_object' },
  });
  const content = out?.choices?.[0]?.message?.content ?? out?.response ?? out?.output_text ?? null;
  return extractJson(content);
}

export async function analyzeWithAI(env, x) {
  if (!env.AI) throw new HttpError(503, 'AI xizmati hozircha ulanmagan. Birozdan keyin qayta urinib ko‘ring.');
  let parsed = null;
  try {
    parsed = await runModel(env, MODEL, x);
  } catch (e) {
    console.error('AI asosiy model xatosi', e?.message);
  }
  if (!parsed) {
    try {
      parsed = await runModel(env, FALLBACK, x);
    } catch (e) {
      console.error('AI zaxira model xatosi', e?.message);
    }
  }
  if (!parsed) throw new HttpError(502, 'AI javob bermadi. Birozdan keyin qayta urinib ko‘ring — bu urinish hisobga olinmadi.');
  const r = sanitize(parsed);
  if (!r.errors.length && !r.corrected && !r.summary) throw new HttpError(502, 'AI tushunarsiz javob qaytardi. Qayta urinib ko‘ring — bu urinish hisobga olinmadi.');
  return r;
}
