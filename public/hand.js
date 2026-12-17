// palli — Yozish mashqi: harfdan TOPIK 6급 gacha, qo'lda yozib (ustidan chizish + xotiradan)
// Tekshiruv brauzerda: chizilgan shakl shrift harfi bilan solishtiriladi (taxminiy).
import { STROKES, JAMO, SYL, TOPICS, STAGES } from "/hand-data.js?v=202612171955";

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'.split('')];
const R_CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const R_JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const R_JONG = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
// Qo'sh harflar: chizish uchun qismlarga bo'linadi
const SPLIT = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const VCOMB = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
const VERT = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅣ';
// Klaviatura: qo'sh unli va 받침 birikmalari
const DV = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' };
const DJ = { ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
export const KB = [
  ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
  ['⇧', 'ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ', '⌫'],
];
export const KB_SHIFT = { ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' };

const isSyl = (ch) => ch >= '가' && ch <= '힣';
function decompose(ch) {
  const c = ch.charCodeAt(0) - 0xac00;
  return [CHO[Math.floor(c / 588)], JUNG[Math.floor((c % 588) / 28)], JONG[c % 28]];
}
export function romanize(word) {
  return String(word)
    .split(' ')
    .map((w) =>
      [...w]
        .map((ch) => {
          if (!isSyl(ch)) return '';
          const c = ch.charCodeAt(0) - 0xac00;
          return R_CHO[Math.floor(c / 588)] + R_JUNG[Math.floor((c % 588) / 28)] + R_JONG[c % 28];
        })
        .filter(Boolean)
        .join('-')
    )
    .join(' ');
}
export function compose(js) {
  let out = '';
  let cho = null;
  let jung = null;
  let jong = null;
  const flush = () => {
    if (cho != null && jung != null) out += String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong || ''));
    else out += (cho || '') + (jung || '');
    cho = jung = jong = null;
  };
  for (const j of js) {
    if (!JUNG.includes(j)) {
      if (cho != null && jung != null && jong == null && JONG.includes(j)) jong = j;
      else if (cho != null && jung != null && jong != null && DJ[jong + j]) jong = DJ[jong + j];
      else {
        flush();
        cho = j;
      }
    } else if (cho != null && jung == null) jung = j;
    else if (jung != null && jong == null && DV[jung + j]) jung = DV[jung + j];
    else if (jong != null) {
      let carry = jong;
      const two = Object.entries(DJ).find(([, v]) => v === jong);
      if (two) {
        jong = two[0][0];
        carry = two[0][1];
      } else jong = null;
      flush();
      cho = carry;
      jung = j;
    } else {
      flush();
      jung = j;
    }
  }
  flush();
  return out;
}

// Bo'g'inning chiziqlari: harflar joylashuvi bo'yicha kichraytiriladi (taxminiy yozish tartibi)
const place = (strokes, [x0, y0, x1, y1]) => strokes.map((s) => s.map((v, i) => (i % 2 ? y0 + (v / 100) * (y1 - y0) : x0 + (v / 100) * (x1 - x0))));
function jamoStrokes(j, box) {
  if (STROKES[j]) return place(STROKES[j], box);
  const parts = SPLIT[j];
  if (!parts) return [];
  const [x0, y0, x1, y1] = box;
  const mid = (x0 + x1) / 2;
  return [...place(STROKES[parts[0]], [x0, y0, mid + 2, y1]), ...place(STROKES[parts[1]], [mid - 2, y0, x1, y1])];
}
function vowelStrokes(v, box) {
  if (!VCOMB[v]) return jamoStrokes(v, box);
  const [x0, y0, x1, y1] = box;
  const w = x1 - x0;
  const hgt = y1 - y0;
  return [...jamoStrokes(VCOMB[v][0], [x0, y0 + hgt * 0.3, x0 + w * 0.72, y1]), ...jamoStrokes(VCOMB[v][1], [x0 + w * 0.55, y0, x1, y1])];
}
export function strokesFor(ch) {
  if (STROKES[ch] || SPLIT[ch]) return jamoStrokes(ch, [6, 6, 94, 94]);
  if (!isSyl(ch)) return [];
  const [c, v, f] = decompose(ch);
  const kind = VERT.includes(v) ? 'V' : VCOMB[v] ? 'C' : 'H';
  const B = f
    ? { V: [[4, 6, 56, 56], [44, 0, 96, 62]], H: [[22, 0, 78, 36], [6, 26, 94, 62]], C: [[4, 2, 54, 34], [0, 0, 100, 64]] }[kind]
    : { V: [[4, 14, 56, 86], [44, 4, 96, 96]], H: [[18, 2, 82, 52], [4, 36, 96, 96]], C: [[4, 4, 56, 50], [0, 0, 100, 100]] }[kind];
  const out = [...jamoStrokes(c, B[0]), ...vowelStrokes(v, B[1])];
  if (f) out.push(...jamoStrokes(f, [18, 62, 82, 98]));
  return out;
}

/* ================= Chizilganini tekshirish ================= */
const N = 64;
function maskOf(draw) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const x = cv.getContext('2d', { willReadFrequently: true });
  draw(x);
  const d = x.getImageData(0, 0, N, N).data;
  const m = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 90 ? 1 : 0;
  return m;
}
function bbox(m) {
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (m[y * N + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}
function dilate(m, r) {
  const o = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (!m[y * N + x]) continue;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const X = x + dx, Y = y + dy;
          if (X >= 0 && Y >= 0 && X < N && Y < N && dx * dx + dy * dy <= r * r) o[Y * N + X] = 1;
        }
    }
  return o;
}
const glyphCache = {};
function glyphMask(ch) {
  if (!glyphCache[ch])
    glyphCache[ch] = maskOf((x) => {
      x.fillStyle = '#000';
      x.font = `500 ${N * 0.8}px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(ch, N / 2, N / 2);
    });
  return glyphCache[ch];
}
// Chegaralar shrift skeleti bo‘yicha sinovdan tanlangan (64 px to‘rda)
// trace — ustidan chizish (aniqroq), mem — xotiradan (yumshoqroq)
export const LIM = { trace: { sum: 2.0, p90: 4 }, mem: { sum: 2.8, p90: 5 } };
// strokes: [[x,y,x,y...]] katak o'lchamida (0..size)
export function judge(ch, strokes, size, kind = 'mem') {
  if (!strokes.length) return { ok: false, empty: true };
  const G = glyphMask(ch);
  const gb = bbox(G);
  const raw = maskOf((x) => drawInk(x, strokes, N / size, N * 0.07, '#000'));
  const ib = bbox(raw);
  if (!gb || !ib) return { ok: false, empty: true };
  // Yozuvni harf chegarasiga moslab joylash (kichik/katta yoki chetroq yozilgan bo'lsa ham)
  const gw = gb[2] - gb[0] + 1, gh = gb[3] - gb[1] + 1, iw = ib[2] - ib[0] + 1, ih = ib[3] - ib[1] + 1;
  // O'lchamni moslash cheklangan: shaklni haddan tashqari cho'zib/siqib bo'lmaydi
  const big = Math.max(gw, gh) / Math.max(iw, ih);
  let s0 = Math.min(2.2, Math.max(0.5, big));
  let sx = iw > N * 0.2 ? gw / iw : s0;
  let sy = ih > N * 0.2 ? gh / ih : s0;
  const gm = Math.sqrt(sx * sy);
  sx = Math.min(gm * 1.35, Math.max(gm / 1.35, sx));
  sy = Math.min(gm * 1.35, Math.max(gm / 1.35, sy));
  const s = N / size;
  const U = maskOf((x) => {
    x.translate(gb[0] + gw / 2, gb[1] + gh / 2);
    x.scale(sx, sy);
    x.translate(-(ib[0] + iw / 2), -(ib[1] + ih / 2));
    drawInk(x, strokes, s, (N * 0.07) / Math.max(0.5, Math.min(2, gm)), '#000');
  });
  // Ikki tomonlama masofa: yozuv harfdan va harf yozuvdan qanchalik uzoq
  const dG = distMap(G);
  const dU = distMap(U);
  const ug = [], gu = [];
  for (let i = 0; i < N * N; i++) {
    if (U[i]) ug.push(dG[i]);
    if (G[i]) gu.push(dU[i]);
  }
  const stat = (a) => {
    if (!a.length) return [99, 99];
    a.sort((p, q) => p - q);
    return [a.reduce((p, q) => p + q, 0) / a.length, a[Math.floor(a.length * 0.9)]];
  };
  const [ugMean, ug90] = stat(ug);
  const [guMean, gu90] = stat(gu);
  const L = LIM[kind] || LIM.mem;
  const ok = ugMean + guMean <= L.sum && ug90 <= L.p90 && gu90 <= L.p90;
  return { ok, ugMean, guMean, ug90, gu90 };
}
// Har bir nuqtadan eng yaqin bo'yalgan nuqtagacha masofa (3-4 chamfer, piksel birligida)
function distMap(m) {
  const INF = 1e4;
  const d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = m[i] ? 0 : INF;
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? INF : d[y * N + x]);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
    }
  for (let y = N - 1; y >= 0; y--)
    for (let x = N - 1; x >= 0; x--) {
      const i = y * N + x;
      d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
    }
  for (let i = 0; i < N * N; i++) d[i] /= 3;
  return d;
}
function drawInk(x, strokes, scale, width, color) {
  x.strokeStyle = color;
  x.fillStyle = color;
  x.lineWidth = width;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  for (const s of strokes) {
    if (s.length === 2) {
      x.beginPath();
      x.arc(s[0] * scale, s[1] * scale, width / 2, 0, Math.PI * 2);
      x.fill();
      continue;
    }
    x.beginPath();
    x.moveTo(s[0] * scale, s[1] * scale);
    for (let i = 2; i < s.length; i += 2) x.lineTo(s[i] * scale, s[i + 1] * scale);
    x.stroke();
  }
}

/* ================= O'rnatish ================= */
export function installHand(c) {
  const { h, icon, ICONS, api, go, Screens, state, toast, haptic, bottomNav, Sound, IN_TG, tg, paintChrome, noSoundText, relogin } = c;

  // Bepul urinish: oyiga 2 ta; tugagan bo‘lsa to‘lov oynasi chiqadi (api() o‘zi ochadi)
  const freeGate = async (section) => {
    try {
      await api('/free/use', { method: 'POST', body: { section } });
      return true;
    } catch (e) {
      if (e.status === 401) relogin?.();
      else if (e.status !== 402) toast(e.message);
      return false;
    }
  };
  const SCREENS = new Set(['handDo', 'handDone']);
  const LISTS = {};
  let S = null; // serverdagi holat: progress, todayDone, streak
  let ses = null; // joriy mashq
  let music = { ok: null, on: localStorage.getItem('palli_hd_music') !== '0', el: null };

  Object.assign(ICONS, {
    hdUndo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    hdClear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    hdPlay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4l12 8-12 8z"/></svg>',
    hdKeys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h1M10.5 10h1M14.5 10h1M8 14h8"/></svg>',
    hdPen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/></svg>',
    hdVideo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/></svg>',
    hdMusic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    hdMusicOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M3 3l18 18"/></svg>',
    hdLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    hdRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    hdOk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
  });

  /* ---------- ovoz ---------- */
  let actx = null;
  function chime() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      [880, 1320].forEach((f, i) => {
        const o = actx.createOscillator();
        const g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.35);
        o.connect(g).connect(actx.destination);
        o.start(t + i * 0.09);
        o.stop(t + i * 0.09 + 0.4);
      });
    } catch {}
  }
  function duck(on) {
    if (music.el) music.el.volume = on ? 0.03 : 0.1;
  }
  function speak(parts, { quiet, rate = 0.8 } = {}) {
    if (!('speechSynthesis' in window) || !Sound.voice) {
      if (!quiet) toast(noSoundText(), 3200);
      return;
    }
    speechSynthesis.cancel();
    const list = Array.isArray(parts) ? parts : [parts];
    list.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = 'ko-KR';
      u.voice = Sound.voice;
      u.rate = rate;
      if (i === 0) u.onstart = () => duck(true);
      if (i === list.length - 1) u.onend = u.onerror = () => duck(false);
      speechSynthesis.speak(u);
    });
  }
  // Yolg‘iz harfni ovoz dvigateli ko‘pincha o‘qimaydi — uning nomi bilan aytamiz (ㅍ → 피읖)
  const JAMO_NAME = { ㄱ: '기역', ㄲ: '쌍기역', ㄴ: '니은', ㄷ: '디귿', ㄸ: '쌍디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅃ: '쌍비읍', ㅅ: '시옷', ㅆ: '쌍시옷', ㅇ: '이응', ㅈ: '지읒', ㅉ: '쌍지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
    ㅏ: '아', ㅐ: '애', ㅑ: '야', ㅒ: '얘', ㅓ: '어', ㅔ: '에', ㅕ: '여', ㅖ: '예', ㅗ: '오', ㅘ: '와', ㅙ: '왜', ㅚ: '외', ㅛ: '요', ㅜ: '우', ㅝ: '워', ㅞ: '웨', ㅟ: '위', ㅠ: '유', ㅡ: '으', ㅢ: '의', ㅣ: '이' };
  const CHO_ORDER = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const sayable = (ko) => JAMO_NAME[ko] || ko;
  const sayWord = (ko) => {
    const syl = [...ko.replace(/\s/g, '')];
    speak(syl.length > 1 ? [ko, syl.join(', ')] : [sayable(ko)]);
  };
  // «O‘qib berish»: sekin. Harf — nomi va ㅏ bilan qanday o‘qilishi (ㅍ → 피읖… 파); so‘z — bo‘g‘inma-bo‘g‘in, keyin butun so‘z
  const readSlow = (ko) => {
    const t = ko.replace(/\s/g, '');
    const ci = CHO_ORDER.indexOf(t);
    if (t.length === 1 && JAMO_NAME[t]) return speak(ci >= 0 ? [JAMO_NAME[t], String.fromCharCode(0xac00 + ci * 588)] : [JAMO_NAME[t]], { rate: 0.6 });
    const syl = [...t];
    speak(syl.length > 1 ? [...syl, ko] : [ko], { rate: 0.6 });
  };
  async function musicCheck() {
    if (music.ok !== null) return music.ok;
    try {
      const r = await fetch('/audio/hand-bg.mp3', { method: 'HEAD' });
      music.ok = r.ok && (r.headers.get('content-type') || '').includes('audio');
    } catch {
      music.ok = false;
    }
    return music.ok;
  }
  function musicPlay() {
    if (!music.ok || !music.on) return;
    if (!music.el) {
      music.el = new Audio('/audio/hand-bg.mp3');
      music.el.loop = true;
      music.el.volume = 0.1;
    }
    music.el.play().catch(() => {});
  }
  const musicStop = () => music.el?.pause();

  /* ---------- ma'lumotlar ---------- */
  async function loadState() {
    S = await api('/hand/state');
    return S;
  }
  async function itemsOf(key) {
    if (key === 'jamo') return JAMO;
    if (key === 'syl') return SYL.map((s) => {
      const [c, v, f] = decompose(s);
      return { ko: s, rom: romanize(s), uz: f ? `${c} + ${v} + ${f}` : `${c} + ${v}`, parts: [c, v, f], syl: true };
    });
    if (key === 'start') return TOPICS.flatMap((t) => t.words.map((w) => ({ ...w, topic: t.title })));
    if (!LISTS[key]) {
      const r = await fetch(`/hand/${key}.json`);
      if (!r.ok) throw new Error('So‘zlar yuklanmadi. Internetni tekshirib, qayta urinib ko‘ring.');
      LISTS[key] = (await r.json()).map(([ko, uz]) => ({ ko, uz }));
    }
    return LISTS[key];
  }
  const posOf = (key) => Math.max(0, Number(S?.progress?.[key]) || 0);
  function curStage() {
    const p = S?.progress || {};
    const st = STAGES.find((s) => s.key === p.cur);
    if (st && posOf(st.key) < st.n) return st;
    return STAGES.find((s) => posOf(s.key) < s.n) || STAGES[STAGES.length - 1];
  }
  function pickSet(stage, items) {
    let pos = posOf(stage.key);
    if (pos >= items.length) pos = 0; // tugagan bosqich — boshidan takrorlash
    if (stage.key === 'start') pos = Math.floor(pos / 4) * 4;
    return { pos, set: items.slice(pos, pos + 4) };
  }

  /* ---------- Yozish bo'limi yorliqlari: so'z yozish | 쓰기 (matn) ---------- */
  function writeTabs(active) {
    const btn = (key, label) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(active === key), class: active === key ? 'on' : '', onclick: () => { if (active !== key) { haptic?.('tap'); go(key); } } }, label);
    return h('div.seg.hd-seg', { role: 'tablist' }, btn('hand', h('span', { style: { fontWeight: 900 } }, 'So‘z yozish')), btn('write', h('span', { style: { fontWeight: 900 } }, h('span.ko', '쓰기'), ' · matn')), btn('listen', h('span', { style: { fontWeight: 900 } }, 'Tinglash')));
  }

  /* ---------- bosh sahifa: yo'l xaritasi ---------- */
  Screens.hand = () => {
    const wrap = h('div.screen.with-nav.hd-map');
    const today = h('div.hd-today', h('div.hd-skel'));
    const list = h('div.hd-path');
    const chip = h('div.hd-chip', '…');
    localStorage.setItem('palli.writeTab', 'hand');
    wrap.append(
      h('div.hd-head', h('div.hd-head-row', h('h1', 'Yozish'), chip), h('p.muted', 'Harfdan TOPIK 6급 gacha — har kuni 4 ta so‘z, qo‘lda yozib.')),
      writeTabs('hand'),
      today,
      h(
        'button.hd-game',
        { type: 'button', onclick: () => go('games') },
        h('span.hd-game-ic', icon('target')),
        h('span.hd-game-main', h('b', 'O‘yinlar'), h('span', 'So‘z ovchisi va Tez yozish — endi «O‘yinlar» bo‘limida')),
        icon('hdRight')
      ),
      h('div.hd-sec', h('h2', 'Mening yo‘lim'), h('span.muted', `${STAGES.length} bosqich`)),
      list,
      bottomNav('write')
    );
    (async () => {
      try {
        await loadState();
      } catch (e) {
        today.replaceChildren(h('div.hd-err', e.message, h('button.hd-btn', { onclick: () => go('hand') }, 'Qayta urinish')));
        return;
      }
      chip.textContent = S.todayDone ? 'Bugun bajarildi' : 'Bugun 0 / 4';
      chip.classList.toggle('done', S.todayDone);
      const cur = curStage();
      renderList(STAGES, cur);
      renderToday(cur);
    })();
    const renderList = (stages, cur) =>
      list.replaceChildren(
        ...stages.map((st) => {
          const pos = Math.min(posOf(st.key), st.n);
          const done = pos >= st.n;
          const isCur = st.key === cur.key;
          const sub = st.sub || `${st.n} ${st.unit} · kuniga 4 ta`;
          return h(
            `button.hd-step${done ? '.done' : ''}${isCur ? '.cur' : ''}`,
            { onclick: () => start(st) },
            h('span.hd-badge.ko', st.badge),
            h(
              'span.hd-step-main',
              h('span.hd-step-top', h('b', st.title), h('span.hd-step-state', done ? `${st.n} / ${st.n}` : pos ? `${pos} / ${st.n}` : isCur ? 'Hozir' : `${st.n} ${st.unit}`)),
              h('span.hd-step-sub', sub),
              h('span.hd-bar', h('span', { style: { width: `${Math.round((pos / st.n) * 100)}%` } }))
            )
          );
        })
      );
    let todayReq = 0;
    async function renderToday(cur) {
      const id = ++todayReq;
      try {
        const items = await itemsOf(cur.key);
        if (id !== todayReq) return;
        const { set } = pickSet(cur, items);
        const title = cur.key === 'start' ? set[0]?.topic || cur.title : cur.title;
        today.replaceChildren(
          h('div.hd-today-top', h('span.hd-label', S.todayDone ? 'YANA 4 TA SO‘Z' : 'BUGUNGI 4 SO‘Z'), h('span', '≈ 5 daqiqa')),
          h('div.hd-today-title', title),
          h(`div.hd-today-words${set.some((w) => w.ko.length > 2) ? '.two' : ''}`, ...set.map((w) => h('div', h('b.ko', w.ko), h('span', cur.key === 'syl' ? romanize(w.ko) : w.uz)))),
          h('button.hd-btn.big', { onclick: () => start(cur) }, S.todayDone ? 'Yana yozish' : `Yozishni boshlash · +${S.points} ball`)
        );
      } catch (e) {
        if (id === todayReq) today.replaceChildren(h('div.hd-err', e.message));
      }
    }
    return wrap;
  };

  async function start(stage) {
    haptic?.('tap');
    try {
      if (!(await freeGate('hand'))) return;
      if (!S) await loadState();
      const items = await itemsOf(stage.key);
      const { pos, set } = pickSet(stage, items);
      ses = { stage, pos, set, i: 0, t0: Date.now(), okCount: 0, mode: 'draw', video: false };
      go('handDo');
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------- yozish katagi ---------- */
  function makeCell(ch, kind, size, onFirst) {
    const cv = h('canvas.hd-ink');
    const anim = h('canvas.hd-anim');
    const fix = h('span.hd-fix.ko', { style: { fontSize: `${Math.max(16, Math.round(size * 0.3))}px` } }, ch);
    const el = h(`div.hd-cell.${kind}`, { style: { width: `${size}px`, height: `${size}px` } }, h('i.hd-gv'), h('i.hd-gh'), kind === 'trace' ? h('span.hd-ghost.ko', { style: { fontSize: `${Math.round(size * 0.74)}px` } }, ch) : null, cv, anim, fix);
    const cell = { ch, el, strokes: [], verdict: null, size, kind };
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    for (const c2 of [cv, anim]) {
      c2.width = c2.height = Math.round(size * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const lw = Math.max(4, size * 0.055);
    cell.redraw = () => {
      ctx.clearRect(0, 0, size, size);
      drawInk(ctx, cell.strokes, 1, lw, '#1e1517');
    };
    cell.setVerdict = (v) => {
      cell.verdict = v;
      el.classList.toggle('ok', v === true);
      el.classList.toggle('bad', v === false);
    };
    let cur = null;
    const pt = (e) => {
      const r = cv.getBoundingClientRect();
      return [Math.round(((e.clientX - r.left) / r.width) * size * 10) / 10, Math.round(((e.clientY - r.top) / r.height) * size * 10) / 10];
    };
    cv.addEventListener('pointerdown', (e) => {
      if (ses?.mode !== 'draw') return;
      e.preventDefault();
      cv.setPointerCapture?.(e.pointerId);
      if (cell.verdict === false) {
        cell.strokes = [];
        cell.setVerdict(null);
      }
      if (!cell.strokes.length) onFirst?.(cell);
      cur = pt(e);
      cell.strokes.push(cur);
      ses.history.push(cell);
      cell.redraw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur) return;
      const p = pt(e);
      const n = cur.length;
      if (Math.hypot(p[0] - cur[n - 2], p[1] - cur[n - 1]) < 1.5) return;
      cur.push(p[0], p[1]);
      cell.redraw();
    });
    const end = () => {
      cur = null;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cell.clear = () => {
      cell.strokes = [];
      cell.setVerdict(null);
      cell.redraw();
    };
    cell.play = (ms = 500) =>
      new Promise((res) => {
        const a = anim.getContext('2d');
        a.setTransform(dpr, 0, 0, dpr, 0, 0);
        // strokesFor() 0..100 kvadratda → katak o'lchamiga
        const sc = strokesFor(ch).map((s) => s.map((v) => 0.08 * size + (v / 100) * size * 0.84));
        let k = 0;
        const t0 = performance.now();
        const step = (t) => {
          k = (t - t0) / ms;
          a.clearRect(0, 0, size, size);
          const done = Math.floor(k);
          const part = k - done;
          const show = sc.slice(0, Math.min(done, sc.length));
          if (done < sc.length) {
            const s = sc[done];
            const segs = s.length / 2 - 1;
            const upto = part * segs;
            const pts = [s[0], s[1]];
            for (let i = 1; i <= Math.floor(upto); i++) pts.push(s[i * 2], s[i * 2 + 1]);
            const f = upto - Math.floor(upto);
            const j = Math.floor(upto);
            if (j < segs) pts.push(s[j * 2] + (s[j * 2 + 2] - s[j * 2]) * f, s[j * 2 + 1] + (s[j * 2 + 3] - s[j * 2 + 1]) * f);
            show.push(pts);
          }
          drawInk(a, show, 1, lw, '#2f62d6');
          if (done < sc.length) requestAnimationFrame(step);
          else setTimeout(() => {
            a.clearRect(0, 0, size, size);
            res();
          }, 900);
        };
        requestAnimationFrame(step);
      });
    return cell;
  }

  /* ---------- mashq ekrani ---------- */
  function cellSize(n, wide, video) {
    if (video) {
      const V = Math.min(window.innerWidth, 720) - 40;
      return Math.floor(n === 1 ? Math.min(260, (V - 14) / 2) : Math.max(44, Math.min(150, (V - (n - 1) * 8) / n)));
    }
    const W = Math.min(window.innerWidth, wide ? 1080 : 520) - (wide ? 520 : 36);
    if (n === 1) return Math.floor(Math.min(wide ? 200 : 180, (W - 14) / 2));
    return Math.floor(Math.max(40, Math.min(wide ? 110 : 96, (W - (n - 1) * 8) / n)));
  }

  Screens.handDo = () => {
    if (!ses) return Screens.hand();
    const it = ses.set[ses.i];
    const word = it.ko;
    const syl = [...word].filter((ch) => ch !== ' ');
    const wide = window.innerWidth >= 900;
    const size = cellSize(syl.length, wide, ses.video);
    ses.history = [];
    ses.checked = false;
    ses.typed = [];
    ses.shift = false;
    const spoken = new Set();
    const onFirst = (cell) => {
      if (spoken.has(cell)) return;
      spoken.add(cell);
      speak(sayable(cell.ch), { quiet: true });
    };
    const trace = syl.map((ch) => makeCell(ch, 'trace', size, onFirst));
    const mem = syl.map((ch) => makeCell(ch, 'mem', size, onFirst));
    const all = [...trace, ...mem];
    const rom = it.rom || romanize(word);
    const next = ses.set[ses.i + 1];

    const segs = h('div.hd-segs', ...ses.set.map((_, k) => h('i', { class: k < ses.i ? 'on' : k === ses.i ? 'now' : '' })));
    const musicBtn = h('button.hd-ib.hd-music', { hidden: true, 'aria-label': 'Fon musiqasi', onclick: () => {
      music.on = !music.on;
      localStorage.setItem('palli_hd_music', music.on ? '1' : '0');
      music.on ? musicPlay() : musicStop();
      musicBtn.replaceChildren(icon(music.on ? 'hdMusic' : 'hdMusicOff'));
    } }, icon(music.on ? 'hdMusic' : 'hdMusicOff'));
    musicCheck().then((ok) => {
      if (!ok) return;
      musicBtn.hidden = false;
      musicPlay();
    });

    const fb = h('div.hd-fb');
    const mainBtn = h('button.hd-btn.big.hd-main', 'Tekshirish');
    const keysBox = h('div.hd-type', { hidden: true });
    const typedOut = h('div.hd-typed.ko');
    const memRow = h('div.hd-row', h('span.hd-rl', 'Xotiradan'), h('div.hd-cells', ...mem.map((c2) => c2.el)));

    const toolBtn = (ic, label, fn, cls = '') => h(`button.hd-tool${cls}`, { onclick: fn, 'aria-label': label }, icon(ic), h('span', label));
    const keysToggle = toolBtn('hdKeys', 'Klaviatura', () => setMode(ses.mode === 'draw' ? 'type' : 'draw'));
    function setMode(m) {
      ses.mode = m;
      keysToggle.classList.toggle('on', m === 'type');
      keysToggle.replaceChildren(icon(m === 'type' ? 'hdPen' : 'hdKeys'), h('span', m === 'type' ? 'Qo‘lda' : 'Klaviatura'));
      keysBox.hidden = m !== 'type';
      memRow.hidden = m === 'type';
      renderKeys();
    }
    function renderKeys() {
      if (ses.mode !== 'type') return;
      typedOut.textContent = compose(ses.typed) || ' ';
      keysBox.replaceChildren(
        typedOut,
        ...KB.map((row) =>
          h('div.hd-kr', ...row.map((k) => {
            const lab = k === '⇧' || k === '⌫' ? k : ses.shift && KB_SHIFT[k] ? KB_SHIFT[k] : k;
            return h(`button.hd-key${k === '⇧' || k === '⌫' ? '.fn' : ''}${k === '⇧' && ses.shift ? '.on' : ''}`, { 'aria-label': k === '⌫' ? 'O‘chirish' : k === '⇧' ? 'Qo‘sh harflar' : lab, onclick: () => {
              if (k === '⇧') ses.shift = !ses.shift;
              else if (k === '⌫') ses.typed.pop();
              else {
                ses.typed.push(lab);
                ses.shift = false;
              }
              fb.textContent = '';
              renderKeys();
            } }, lab);
          }))
        ),
        h('div.hd-kr', h('button.hd-key.space', { onclick: () => { ses.typed.push(' '); renderKeys(); } }, 'bo‘sh joy'))
      );
    }

    function check() {
      if (ses.mode === 'type') {
        const typed = compose(ses.typed).replace(/\s/g, '');
        if (!typed) return toast('Avval so‘zni klaviaturada yozing');
        const traceOk = trace.every((c2) => !c2.strokes.length || judge(c2.ch, c2.strokes, c2.size, c2.kind).ok);
        trace.forEach((c2) => c2.strokes.length && c2.setVerdict(judge(c2.ch, c2.strokes, c2.size, c2.kind).ok));
        return finishCheck(typed === syl.join('') && traceOk, typed === syl.join('') ? '' : `To‘g‘risi: ${word}`);
      }
      if (!all.some((c2) => c2.strokes.length)) return toast('Avval kataklarga yozing');
      let good = true;
      for (const c2 of all) {
        const r = judge(c2.ch, c2.strokes, c2.size, c2.kind);
        c2.setVerdict(r.ok);
        if (!r.ok) good = false;
      }
      finishCheck(good, '');
    }
    function finishCheck(good, extra) {
      const first = !ses.checked;
      ses.checked = true;
      if (good) {
        chime();
        haptic?.('success');
        if (first) ses.okCount++;
        fb.className = 'hd-fb ok';
        fb.replaceChildren(icon('hdOk'), h('span', 'To‘g‘ri!'));
      } else {
        haptic?.('warning');
        fb.className = 'hd-fb bad';
        fb.replaceChildren(h('span', extra || 'Qizil katakda to‘g‘ri shakl burchakda ko‘rsatildi. Katakni bosib, qayta yozib ko‘ring.'));
      }
      mainBtn.textContent = ses.i + 1 < ses.set.length ? 'Keyingi so‘z' : 'Mashqni tugatish';
    }
    mainBtn.addEventListener('click', () => {
      if (!ses.checked) return check();
      if (ses.i + 1 < ses.set.length) {
        ses.i++;
        go('handDo');
      } else finish();
    });

    const card = h(
      'div.hd-card',
      it.art
        ? h('span.hd-art', { style: { background: it.tint } }, svgArt(it.art))
        : it.parts
        ? h('div.hd-formula.ko', h('b', it.parts[0]), h('i', '+'), h('b', it.parts[1]), it.parts[2] ? [h('i', '+'), h('b', it.parts[2])] : null)
        : null,
      h('div.hd-word', h('div.hd-ko.ko', { style: { fontSize: `${[52, 52, 52, 46, 40, 34][syl.length] || 28}px` } }, word), h('div.hd-rom', rom), h('div.hd-uz', it.uz))
    );
    const hint = it.parts
      ? h('p.hd-hint', VERT.includes(it.parts[1]) ? 'Undosh chapda, tik unli o‘ngda turadi.' : 'Yotiq unli undoshning ostiga yoziladi.', it.parts[2] ? ' Pastki undosh (받침) eng pastga yoziladi.' : '')
      : null;

    const view = h(
      `div.screen.hd-do${wide ? '.wide' : ''}`,
      h(
        'div.hd-top',
        h('button.hd-ib', { 'aria-label': 'Chiqish', onclick: () => back() }, icon('close')),
        h('div.hd-top-mid', h('div.hd-top-t', h('b', it.topic || ses.stage.title), h('span', `${ses.i + 1} / ${ses.set.length}`)), segs),
        musicBtn
      ),
      h(
        'div.hd-tools',
        toolBtn('speaker', 'Tinglash', () => sayWord(word), '.pri'),
        keysToggle,
        toolBtn('hdUndo', 'Orqaga', () => {
          const c2 = ses.history.pop();
          if (!c2) return;
          c2.strokes.pop();
          c2.setVerdict(null);
          c2.redraw();
        }),
        toolBtn('hdClear', 'Tozalash', () => {
          all.forEach((c2) => c2.clear());
          ses.typed = [];
          ses.history = [];
          fb.textContent = '';
          fb.className = 'hd-fb';
          renderKeys();
        }),
        toolBtn('hdPlay', 'O‘qib berish', () => readSlow(word))
      ),
      h(
        'div.hd-body',
        h('div.hd-left', card, hint),
        h(
          `div.hd-right${syl.length === 1 ? '.one' : ''}`,
          h('div.hd-row', h('span.hd-rl', 'Ustidan chizing'), h('div.hd-cells', ...trace.map((c2) => c2.el))),
          memRow,
          keysBox,
          fb
        )
      ),
      h('div.hd-bottom', mainBtn, next ? h('div.hd-next', 'Keyingi: ', h('b.ko', next.ko), ' ', next.uz) : null)
    );
    view.addEventListener('dblclick', (e) => {
      if (ses.video && !e.target.closest('canvas')) videoMode(false);
    });
    if (ses.video) requestAnimationFrame(() => videoMode(true, true));
    return view;
  };

  function svgArt(d) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', '#1e1517');
    p.setAttribute('stroke-width', '3.5');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    s.append(p);
    return s;
  }

  function videoMode(on, silent) {
    if (!ses) return;
    const changed = ses.video !== on;
    ses.video = on;
    document.body.classList.toggle('hd-video', on);
    if (silent) return;
    if (on) toast('Video rejimi. Chiqish uchun bo‘sh joyni ikki marta bosing.');
    if (changed) go('handDo'); // kataklar yangi o'lchamda chiziladi
  }

  async function finish() {
    const words = ses.set.map((w) => [w.ko, w.uz]);
    const pos = ses.pos + ses.set.length;
    const ms = Date.now() - ses.t0;
    let res = { points: 0, streak: S?.streak || 0 };
    try {
      res = await api('/hand/done', { method: 'POST', body: { stage: ses.stage.key, pos, words } });
      if (S) {
        S.progress = res.progress;
        S.streak = res.streak;
        if (res.points) S.todayDone = true;
      }
    } catch (e) {
      toast(e.message);
    }
    ses.result = { words, ms, ok: ses.okCount, n: ses.set.length, points: res.points, streak: res.streak };
    go('handDone');
  }

  Screens.handDone = () => {
    const r = ses?.result;
    if (!r) return Screens.hand();
    const mm = Math.floor(r.ms / 60000);
    const ss = String(Math.floor((r.ms % 60000) / 1000)).padStart(2, '0');
    const sendBtn = h('button.hd-btn.big', icon('telegram'), 'Natijamni botga yuborish');
    sendBtn.addEventListener('click', async () => {
      sendBtn.disabled = true;
      try {
        await api('/hand/share', { method: 'POST' });
        toast('Natija botga yuborildi');
        sendBtn.replaceChildren(icon('hdOk'), 'Yuborildi');
      } catch (e) {
        toast(e.message, 4000);
        sendBtn.disabled = false;
      }
    });
    return h(
      'div.screen.hd-done',
      h('div.hd-done-top', h('span.hd-done-ic', icon('hdOk')), h('h1', 'Bugungi mashq tugadi'), r.points ? h('div.hd-pts', `+${r.points} ball reytingga qo‘shildi`) : h('div.hd-pts.muted', 'Bugungi ball avvalroq olingan')),
      h(
        'div.hd-sum',
        h('b', 'Men bugun shuni yozdim'),
        h('div.hd-sum-words', ...r.words.map(([ko, uz]) => h('div', h('b.ko', ko), h('span', uz)))),
        h('div.hd-stats', h('div', h('b', `${r.ok} / ${r.n}`), h('span', 'birinchi urinishda')), h('div', h('b', `${mm}:${ss}`), h('span', 'daqiqa')), h('div', h('b', `${r.streak} kun`), h('span', 'ketma-ket')))
      ),
      h('div.hd-done-btns', sendBtn, h('button.hd-btn.ghost.big', { onclick: () => go('hand') }, 'Mening yo‘limga qaytish'))
    );
  };

  /* ---------- navigatsiya ---------- */
  function back() {
    if (ses?.video) return videoMode(false);
    go('hand');
  }
  function leave(next) {
    const paper = next === 'handDo' || next === 'handDone';
    document.body.classList.toggle('hd-paper', paper);
    if (!paper || next !== 'handDo') {
      document.body.classList.remove('hd-video');
      if (ses) ses.video = next === 'handDo' ? ses.video : false;
    }
    if (next !== 'handDo') {
      musicStop();
      try {
        speechSynthesis.cancel();
      } catch {}
    }
    if (IN_TG) {
      try {
        if (paper) {
          tg.setHeaderColor('#ffffff');
          tg.setBackgroundColor('#ffffff');
        } else paintChrome();
      } catch {}
    }
  }
  return { writeTabs, SCREENS, back, leave };
}
