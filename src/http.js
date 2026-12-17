export class HttpError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data; // javobga qo‘shiladigan qo‘shimcha maydonlar (masalan, to‘lov oynasi uchun)
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "So'rov noto'g'ri formatda");
  }
}

export const now = () => Date.now();

// Toshkent vaqti (UTC+5) bo'yicha joriy haftaning dushanbasi 00:00
export function weekStart(ts = Date.now()) {
  const OFFSET = 5 * 3600 * 1000;
  const d = new Date(ts + OFFSET);
  const day = (d.getUTCDay() + 6) % 7; // 0 = dushanba
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime() - day * 86400000 - OFFSET;
}

export function dayStart(ts = Date.now()) {
  const OFFSET = 5 * 3600 * 1000;
  const d = new Date(ts + OFFSET);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime() - OFFSET;
}

export function randomId(bytes = 12) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return b64url(a);
}

export function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
