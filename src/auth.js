import { HttpError, b64url } from './http.js';

const enc = new TextEncoder();
const TOKEN_DAYS = 180;

async function hmac(keyBytes, msg) {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

// Uzunligi har xil bo'lsa ham vaqt bo'yicha teng solishtirish
export async function safeEqual(a, b) {
  const k = crypto.getRandomValues(new Uint8Array(32));
  const [x, y] = await Promise.all([hmac(k, String(a)), hmac(k, String(b))]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function secret(env) {
  if (!env.TOKEN_SECRET || env.TOKEN_SECRET.length < 16) throw new HttpError(500, 'TOKEN_SECRET sozlanmagan');
  return enc.encode(env.TOKEN_SECRET);
}

export async function makeToken(env, userId) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400;
  const payload = `${userId}.${exp}`;
  const sig = b64url(await hmac(secret(env), payload));
  return `${payload}.${sig}`;
}

export async function readToken(env, request) {
  const h = request.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  const expected = b64url(await hmac(secret(env), `${uid}.${exp}`));
  if (!(await safeEqual(sig, expected))) return null;
  if (+exp < Date.now() / 1000) return null;
  const id = Number(uid);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Telegram Mini App initData'sini tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export async function verifyInitData(initData, botToken, maxAgeSec = 86400) {
  if (!botToken) throw new HttpError(500, 'BOT_TOKEN sozlanmagan');
  if (!initData || typeof initData !== 'string') return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dataCheck = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secretKey = await hmac(enc.encode('WebAppData'), botToken);
  const calc = hex(await hmac(secretKey, dataCheck));
  if (!(await safeEqual(calc, hash))) return null;
  const authDate = Number(params.get('auth_date'));
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try {
    const user = JSON.parse(params.get('user') || 'null');
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

// TOKEN_SECRET'dan maqsadli kalit (masalan, Telegram webhook secret_token)
export async function deriveSecret(env, label) {
  return hex(await hmac(secret(env), `palli:${label}`)).slice(0, 48);
}
