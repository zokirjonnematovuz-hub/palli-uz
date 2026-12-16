// «Tingla–Yoz–Gapir»: audio darslar, ElevenLabs ovozi va talaffuzni baholash
import { HttpError } from './http.js';

export const LESSON_LEVELS = ['초급', '중급', '고급'];
export const SPEAKER_KEYS = ['A', 'B', 'C'];
export const SPEAK_DAILY = 80; // IBT Pro foydalanuvchiga kuniga talaffuz tekshiruvi
export const SPEAK_GLOBAL_DAILY = 4000; // butun xizmat uchun kunlik himoya chegarasi
export const SPEAK_MAX_BYTES = 1_500_000; // ~30 soniyalik yozuv
export const AUDIO_MAX_BYTES = 900_000; // bitta jumla ovozi (yuklangan fayl)
export const TTS_MODEL = 'eleven_multilingual_v2';
const MAX_LINES = 120;

// ElevenLabs akkauntidagi koreyscha ovozlar (admin boshqa voice_id ham yozishi mumkin)
export const VOICE_PRESETS = [
  { id: 'FlTCaRuQTEteyZKQYHfy', label: 'Mirae — yosh ayol, aniq' },
  { id: '5TDyOtad19MynWoLlAAX', label: 'Lim Cho — ayol, suhbat ohangi' },
  { id: 'bWwm3zjITklowyXjlb3C', label: 'Taejun — erkak, xotirjam' },
];

const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const voiceOk = (v) => /^[A-Za-z0-9]{8,40}$/.test(String(v || ''));

export const parseJson = (txt, fb) => {
  try {
    const a = JSON.parse(txt || '');
    return a && typeof a === 'object' ? a : fb;
  } catch {
    return fb;
  }
};
export const parseLines = (txt) => {
  const a = parseJson(txt, []);
  return Array.isArray(a) ? a : [];
};

// Ovoz imzosi: matn, ovoz yoki tezlik o‘zgarsa — eski audio yaroqsiz bo‘ladi
export const voiceSig = (speakers, sp, speed) => `${speakers?.[sp]?.voice || ''}@${speed}`;

export function cleanSpeakers(raw) {
  const out = {};
  for (const k of SPEAKER_KEYS) {
    const s = raw?.[k];
    if (!s) continue;
    const name = clip(s.name, 20);
    const voice = String(s.voice || '').trim();
    if (!name && !voice) continue;
    if (voice && !voiceOk(voice)) throw new HttpError(400, `${k} so‘zlovchining ovoz ID si noto‘g‘ri`);
    out[k] = { name: name || k, voice };
  }
  if (!out.A) throw new HttpError(400, 'Kamida bitta so‘zlovchi (A) kerak');
  return out;
}

// Admin yuborgan darsni tekshiradi. Matni yoki ovozi o‘zgargan jumlaning eski audiosi olib tashlanadi.
export function cleanLesson(b) {
  const title = clip(b.title, 120);
  if (!title) throw new HttpError(400, 'Dars nomini yozing');
  const speakers = cleanSpeakers(b.speakers);
  const speed = Math.max(0.7, Math.min(1.2, Math.round((Number(b.speed) || 1) * 100) / 100));
  if (!Array.isArray(b.lines)) throw new HttpError(400, 'Jumlalar ro‘yxati noto‘g‘ri');
  if (b.lines.length > MAX_LINES) throw new HttpError(400, `Bitta darsda ko‘pi bilan ${MAX_LINES} ta jumla bo‘lishi mumkin`);
  const lines = [];
  for (const l of b.lines) {
    const ko = clip(l?.ko, 200);
    const uz = clip(l?.uz, 240);
    if (!ko && !uz) continue;
    const sp = speakers[l?.sp] ? l.sp : 'A';
    const out = { sp, ko, uz };
    const a = /^[tu][a-f0-9]{30}$/.test(String(l?.a || '')) ? l.a : '';
    if (a && l.ak === ko && (l.av === 'up' || l.av === voiceSig(speakers, sp, speed))) Object.assign(out, { a, ak: ko, av: l.av });
    lines.push(out);
  }
  return {
    title,
    title_ko: clip(b.title_ko, 60),
    level: LESSON_LEVELS.includes(b.level) ? b.level : LESSON_LEVELS[0],
    speakers,
    speed,
    lines,
    sort: Math.max(-9999, Math.min(9999, Math.round(Number(b.sort) || 0))),
  };
}

// Saytga chiqarishdan oldin: har bir jumlada koreyscha matn va ovoz bo‘lishi shart
export function liveProblems(lines) {
  if (!lines.length) return 'Saytga chiqarish uchun kamida bitta jumla kerak';
  const noKo = lines.map((l, i) => (l.ko ? 0 : i + 1)).filter(Boolean);
  if (noKo.length) return `${noKo.join(', ')}-jumlaning koreyschasi yozilmagan`;
  const noA = lines.map((l, i) => (l.a ? 0 : i + 1)).filter(Boolean);
  if (noA.length) {
    const list = noA.length > 6 ? `${noA.slice(0, 6).join(', ')} va yana ${noA.length - 6} ta` : noA.join(', ');
    return `${noA.length} ta jumlaning ovozi yo‘q (${list}). «Ovozlarni yaratish» tugmasini bosing yoki fayl yuklang.`;
  }
  return '';
}

export const publicLine = (l) => ({ sp: l.sp, ko: l.ko, uz: l.uz, a: l.a || '' });

export async function sha(bytesOrText) {
  const data = typeof bytesOrText === 'string' ? new TextEncoder().encode(bytesOrText) : bytesOrText;
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...d].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 30);
}

// ElevenLabs: bitta jumlani mp3 ga aylantiradi
export async function ttsLine(env, voice, speed, text) {
  const key = env.ELEVENLABS_API_KEY;
  if (!key) throw new HttpError(503, 'ELEVENLABS_API_KEY sozlanmagan. Uni Cloudflare secrets’ga qo‘shing (HOLAT.md da yo‘riqnoma bor).');
  if (!voiceOk(voice)) throw new HttpError(400, 'So‘zlovchining ovozi tanlanmagan');
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: TTS_MODEL, voice_settings: { stability: 0.6, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed } }),
  });
  if (!r.ok) {
    const t = (await r.text().catch(() => '')).slice(0, 300);
    console.error('ElevenLabs xatosi', r.status, t);
    if (r.status === 401) throw new HttpError(502, 'ElevenLabs kaliti noto‘g‘ri yoki muddati o‘tgan');
    if (r.status === 402 || /quota|credits/i.test(t)) throw new HttpError(502, 'ElevenLabs balansi (kreditlari) tugagan');
    if (r.status === 404 || /voice_not_found/i.test(t)) throw new HttpError(400, 'Bu ovoz ElevenLabs akkauntingizda topilmadi');
    if (r.status === 429) throw new HttpError(429, 'ElevenLabs band. Bir daqiqadan keyin qayta urinib ko‘ring.');
    throw new HttpError(502, `ElevenLabs ovoz yaratmadi (${r.status})`);
  }
  return new Uint8Array(await r.arrayBuffer());
}

/* ---------- talaffuzni solishtirish ---------- */
// Faqat hangul va raqamlar qoladi: bo‘sh joy va tinish belgilari baholashga ta’sir qilmaydi
export const normKo = (s) => String(s || '').normalize('NFC').replace(/[^가-힣0-9]/g, '');

function lcs(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m || !n) return 0;
  let prev = new Array(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1).fill(0);
    for (let j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[n];
}

// Baho: AI eshitgan matn asl jumlaga qanchalik o‘xshash (0–100). Har bir so‘z: eshitildimi yoki yo‘q.
export function scoreSpeech(target, heard) {
  const t = normKo(target);
  const hrd = normKo(heard);
  const common = lcs([...t], [...hrd]);
  const score = t.length ? Math.round((200 * common) / (t.length + hrd.length || 1)) : 0;
  const words = String(target)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const n = normKo(w);
      if (!n) return { w, ok: true };
      const hit = hrd.includes(n) || lcs([...n], [...hrd]) / n.length >= 0.75;
      return { w, ok: hit };
    });
  return { score: Math.max(0, Math.min(100, score)), words };
}

export function b64ToBytes(b64) {
  const bin = atob(b64);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}

// Workers AI Whisper: koreyscha nutqni matnga aylantiradi
export async function transcribeKo(env, b64) {
  if (!env.AI) throw new HttpError(503, 'AI xizmati hozircha ulanmagan. Birozdan keyin qayta urinib ko‘ring.');
  try {
    const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64, language: 'ko', task: 'transcribe' });
    if (typeof r?.text === 'string') return r.text;
  } catch (e) {
    console.error('Whisper turbo xatosi', e?.message);
  }
  try {
    const r = await env.AI.run('@cf/openai/whisper', { audio: [...b64ToBytes(b64)] });
    if (typeof r?.text === 'string') return r.text;
  } catch (e) {
    console.error('Whisper zaxira xatosi', e?.message);
  }
  throw new HttpError(502, 'Ovozni tanib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring — bu urinish hisobga olinmadi.');
}
