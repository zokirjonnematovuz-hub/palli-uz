// palli — TOPIK II mock: yozish (쓰기) bo'limini AI bilan baholash (Cloudflare Workers AI)
import { HttpError } from './http.js';
import { extractJson, clip } from './write-ai.js';

const MODEL = '@cf/openai/gpt-oss-120b';
const FALLBACK = '@cf/openai/gpt-oss-20b';

// TOPIK II rasmiy mezonlariga yaqin taqsimot (내용 및 과제 수행 / 글의 전개 구조 / 언어 사용)
function rubric(it) {
  if (it.pts <= 20)
    return {
      kind: 'short',
      parts: [{ name: 'Mazmun va mos ifoda', max: it.pts }],
      rule: `Bu qisqa javobli topshiriq (TOPIK 51–52-savollar turi): ㉠ va ㉡ har biri ${it.pts / 2} ball. Har bir bo‘sh joy uchun: mazmunan to‘g‘ri, kontekstga mos va to‘g‘ri uslubda (bu yerda 합니다 uslubi) yozilgan bo‘lsa — to‘liq ball; mazmuni to‘g‘ri, lekin grammatika yoki uslubda xato bo‘lsa — qisman; mazmuni noto‘g‘ri yoki yozilmagan bo‘lsa — 0.`,
    };
  const big = it.pts >= 50;
  const c = big ? [12, 12, 26] : [7, 7, 16];
  return {
    kind: big ? 'essay' : 'graph',
    parts: [
      { name: 'Mazmun va topshiriqni bajarish', max: c[0] },
      { name: 'Matn tuzilishi', max: c[1] },
      { name: 'Til ishlatilishi', max: c[2] },
    ],
    rule: [
      big ? 'Bu insho topshirig‘i (TOPIK 54-savol turi).' : 'Bu jadval/grafikni tasvirlash topshirig‘i (TOPIK 53-savol turi).',
      big
        ? '- Mazmun: barcha so‘ralgan savollarga javob berilganmi, fikr asoslanganmi.'
        : '- Mazmun: jadvaldagi barcha asosiy ma’lumotlar to‘g‘ri va to‘liq berilganmi, o‘zidan noto‘g‘ri ma’lumot qo‘shilmaganmi.',
      '- Tuzilish: kirish–asosiy qism–xulosa, bog‘lovchilar, xatboshilar mantiqiy.',
      '- Til: grammatika va so‘z boyligi darajasi, imlo, 띄어쓰기. Uslub faqat -다 (yozma uslub) bo‘lishi shart: 합니다/해요 ishlatilsa — til ballidan sezilarli ayiriladi.',
      `- Hajm: ${it.min}–${it.max} belgi talab qilinadi. Juda qisqa matn (talabning yarmidan kam) — umumiy ball keskin past bo‘ladi.`,
    ].join('\n'),
  };
}

function systemPrompt(it, rb) {
  return [
    'Siz TOPIK II yozma imtihonining (쓰기) tajribali tekshiruvchisisiz. Imtihon topshiruvchilar — o‘zbeklar.',
    'Haqiqiy TOPIK tekshiruvchisi kabi qat’iy va xolis baholang: yaxshi ishga yuqori, zaif ishga past ball bering.',
    rb.rule,
    'FAQAT bitta JSON obyekt qaytaring, boshqa hech narsa yozmang. Tuzilishi:',
    `{"parts": [${rb.parts.map((p) => `{"name": "${p.name}", "score": 0–${p.max} butun son}`).join(', ')}],`,
    ' "summary": "1–2 jumla umumiy baho (o‘zbekcha)",',
    ' "errors": [{"wrong": "matndan aynan olingan qisqa xato bo‘lak", "right": "to‘g‘ri varianti", "why": "qisqa o‘zbekcha izoh"}],',
    ' "tips": ["ballni oshirish uchun 1–3 ta aniq maslahat"]}',
    'Qoidalar:',
    '- MUHIM: "summary", "why" va "tips" maydonlari FAQAT o‘zbek tilida (lotin yozuvida) yoziladi. Koreyscha faqat misol so‘z yoki ibora sifatida qo‘shtirnoq ichida bo‘lishi mumkin. Koreyscha izoh yoki maslahat yozmang.',
    '- Faqat hurmat shaklida yozing: “siz”, “yozing”, “e’tibor bering”. Hech qachon “sen” shaklini ishlatmang.',
    '- errors: ko‘pi bilan 6 ta, eng muhimlari. To‘g‘ri yozilgan joyni xato deb ko‘rsatmang.',
    '- Namuna javob faqat yo‘l-yo‘riq uchun: boshqacha, lekin to‘g‘ri javob ham to‘liq ball olishi mumkin.',
  ].join('\n');
}

function userPrompt(it, text) {
  return [
    `Topshiriq: ${it.g}`,
    it.passage ? `Material:\n${it.passage}` : '',
    it.q ? `Savol: ${it.q}` : '',
    it.model ? `Namuna javob (faqat yo‘l-yo‘riq):\n${it.model}` : '',
    it.min ? `Talab qilingan hajm: ${it.min}–${it.max} belgi. Imtihon topshiruvchi matni: ${text.replace(/\s/g, '').length} belgi (bo‘sh joysiz).` : '',
    '',
    'Imtihon topshiruvchi javobi:',
    '"""',
    text,
    '"""',
  ]
    .filter((s) => s !== '')
    .join('\n');
}

// O'zbekcha izoh: lotin harflari koreyschadan ko'p bo'lishi kerak (aks holda AI koreyscha yozgan — tashlab yuboramiz)
const uz = (t) => {
  const s = String(t || '');
  return (s.match(/[A-Za-z]/g) || []).length > (s.match(/[가-힣]/g) || []).length ? s : '';
};

const pair = (e) => {
  const wrong = clip(e?.wrong, 200).trim();
  const right = clip(e?.right, 200).trim();
  if (!wrong || !right || wrong === right) return null;
  return { wrong, right, why: uz(clip(e?.why, 300).trim()) };
};

function sanitize(o, rb, it, text) {
  const flat = text.replace(/\s/g, '');
  const got = Array.isArray(o?.parts) ? o.parts : [];
  const parts = rb.parts.map((p, i) => {
    const v = Number(got[i]?.score);
    return { name: p.name, max: p.max, score: Number.isFinite(v) ? Math.max(0, Math.min(p.max, Math.round(v))) : null };
  });
  if (parts.some((p) => p.score == null)) return null;
  return {
    score: Math.min(it.pts, parts.reduce((n, p) => n + p.score, 0)),
    parts,
    summary: uz(clip(o?.summary, 500).trim()),
    // faqat matnda haqiqatan bor bo'laklar (AI umumiy izohni "xato" qilib yozmasin)
    errors: Array.isArray(o?.errors) ? o.errors.slice(0, 8).map(pair).filter((e) => e && flat.includes(e.wrong.replace(/\s/g, ''))).slice(0, 6) : [],
    tips: Array.isArray(o?.tips) ? o.tips.slice(0, 3).map((t) => uz(clip(typeof t === 'string' ? t : t?.text, 300).trim())).filter(Boolean) : [],
  };
}

async function runModel(env, model, it, text, rb) {
  const out = await env.AI.run(model, {
    messages: [
      { role: 'system', content: systemPrompt(it, rb) },
      { role: 'user', content: userPrompt(it, text) },
    ],
    max_tokens: 2000,
    reasoning_effort: 'low',
    response_format: { type: 'json_object' },
  });
  return extractJson(out?.choices?.[0]?.message?.content ?? out?.response ?? out?.output_text ?? null);
}

async function gradeItem(env, it, raw) {
  const text = String(raw || '').trim();
  const rb = rubric(it);
  const base = { id: it.id, n: it.n, t: it.t, pts: it.pts, chars: text.replace(/\n/g, '').length };
  // Bo'sh yoki koreyscha bo'lmagan javob — AI'siz 0 ball
  if (text.replace(/\s/g, '').length < 2 || !/[가-힣]/.test(text)) {
    return { ...base, score: 0, parts: rb.parts.map((p) => ({ ...p, score: 0 })), summary: 'Javob yozilmagan, shuning uchun bu topshiriq 0 ball.', errors: [], tips: [] };
  }
  for (const model of [MODEL, FALLBACK]) {
    try {
      const r = sanitize(await runModel(env, model, it, text, rb), rb, it, text);
      if (r) return { ...base, ...r };
    } catch (e) {
      console.error('mock yozish AI xatosi', model, e?.message);
    }
  }
  return null;
}

// Barcha yozma topshiriqlarni parallel baholaydi; bittasi ham baholanmasa — xato
export async function gradeMockWriting(env, items, answers) {
  if (!env.AI) throw new HttpError(503, 'AI xizmati hozircha ulanmagan. Birozdan keyin qayta urinib ko‘ring.');
  const res = await Promise.all(items.map((it) => gradeItem(env, it, answers[it.id])));
  if (res.some((r) => !r)) throw new HttpError(502, 'AI yozishni baholay olmadi. Birozdan keyin qayta urinib ko‘ring.');
  return res;
}
