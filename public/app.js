// palli — Mock TOPIK va TOPIK I / TOPIK II so'z testi (Telegram Mini App + oddiy brauzer)
import { installMock } from "/mock.js?v=202612171955";
import { installWrite } from "/write.js?v=202612171955";
import { installServices } from "/services.js?v=202612171955";
import { installHand, KB, KB_SHIFT, compose } from "/hand.js?v=202612171955";
import { installGame } from "/game.js?v=202612171955";
import { installType } from "/type.js?v=202612171955";
import { installCards } from "/cards.js?v=202612171955";
import { installListen } from "/listen.js?v=202612171955";
const tg = window.Telegram?.WebApp;
const IN_TG = !!(tg && tg.initData);
const $app = document.getElementById('app');
const TOKEN_KEY = 'palli.token';
const AUTOPLAY_KEY = 'palli.autoplay';
const THEME_KEY = 'palli.theme';

/* Rang mavzusi: 'rose' (iliq, standart) yoki 'night' (tungi ko'k) */
function getTheme() {
  try { return localStorage.getItem(THEME_KEY) === 'night' ? 'night' : 'rose'; } catch { return 'rose'; }
}
function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
function paintChrome() {
  const bg = cssVar('--bg') || '#1b1315';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  if (!IN_TG) return;
  try { tg.setHeaderColor(bg); } catch {}
  try { tg.setBackgroundColor(bg); } catch {}
  try { tg.setBottomBarColor?.(bg); } catch {}
}
function applyTheme(t) {
  if (t === 'night') document.documentElement.dataset.theme = 'night';
  else delete document.documentElement.dataset.theme;
  try { localStorage.setItem(THEME_KEY, t); } catch {}
  paintChrome();
}

const state = {
  config: null,
  token: null,
  user: null,
  me: null,
  screen: null,
  test: null,
  result: null,
  board: { level: 1, period: 'week' },
  autoplay: localStorage.getItem(AUTOPLAY_KEY) === '1',
  cardUrls: {},
};

/* ================= DOM yordamchilari ================= */

function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props == null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) {
    if (props != null) kids.unshift(props);
    props = {};
  }
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = `${el.className} ${v}`.trim();
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'ref') v(el);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// Faqat ilovaning o'z (statik) SVG'lari uchun
function icon(name, cls = '') {
  const s = h(`span.ic${cls ? '.' + cls : ''}`, { 'aria-hidden': 'true' });
  s.innerHTML = ICONS[name] || '';
  return s;
}

const ICONS = {
  games:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 7h9a5 5 0 0 1 4.9 6l-.8 3.6a2.6 2.6 0 0 1-4.5 1.2L13.9 15.5h-3.8l-2.2 2.3a2.6 2.6 0 0 1-4.5-1.2L2.6 13a5 5 0 0 1 4.9-6z"/><path d="M7.5 10v3M6 11.5h3M15.5 11h.01M17.5 13h.01"/></svg>',
  flag:
    '<svg viewBox="0 0 36 24"><rect width="36" height="24" rx="3" fill="#fff"/><g transform="translate(18 12) rotate(33.7)"><path d="M-6 0A6 6 0 0 1 6 0A3 3 0 0 1 0 0A3 3 0 0 0-6 0Z" fill="#cd2e3a"/><path d="M-6 0A6 6 0 0 0 6 0A3 3 0 0 1 0 0A3 3 0 0 0-6 0Z" fill="#0047a0"/></g><g stroke="#111" stroke-width="1.3"><path d="M4.6 6.4 8.4 2.6M5.9 7.7l3.8-3.8M7.2 9l3.8-3.8"/><path d="M24.8 2.6l3.8 3.8M26.1 1.3l1.6 1.6m.6.6 1.6 1.6M23.5 3.9l1.6 1.6m.6.6 1.6 1.6" transform="translate(0 2)"/><path d="M4.6 17.6l1.6 1.6m.6.6 1.6 1.6M5.9 16.3l3.8 3.8M7.2 15l1.6 1.6m.6.6 1.6 1.6"/><path d="M24.8 21.4l1.6-1.6m.6-.6 1.6-1.6M26.1 22.7l3.8-3.8M27.4 24l1.6-1.6m.6-.6 1.6-1.6" transform="translate(-1 -3)"/></g></svg>',
  speaker:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  arrow:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8L12 2.8z"/></svg>',
  starLine:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8L12 2.8z"/></svg>',
  crown:
    '<svg viewBox="0 0 48 36" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M6 30 9 11l9 9 6-15 6 15 9-9 3 19z"/><circle cx="9" cy="8" r="2.6"/><circle cx="24" cy="3.6" r="2.6"/><circle cx="39" cy="8" r="2.6"/></svg>',
  trophy:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M16 5h3a3 3 0 0 1-3 4M8 5H5a3 3 0 0 0 3 4"/><path d="M12 13v4M8 20h8M9.5 17h5"/></svg>',
  home:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
  share:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  retry:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 3.5v5h5"/></svg>',
  download:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>',
  telegram:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 3.6 2.9 10.7c-1.3.5-1.2 1.3-.2 1.6l4.7 1.5 1.8 5.5c.2.7.6.8 1.1.4l2.6-2.1 4.9 3.6c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.2-1.5zM9.6 14.3l-.4 3.6-1.3-4.3 9.6-6.1-7.9 6.8z"/></svg>',
  instagram:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 14.4 4l3.1-.2.8 3 2.6 1.8-1.1 2.9 1.1 2.9-2.6 1.8-.8 3-3.1-.2L12 22l-2.4-2-3.1.2-.8-3L3.1 15.4 4.2 12.5 3.1 9.6l2.6-1.8.8-3 3.1.2z"/><path d="m8.5 12.4 2.3 2.3 4.7-4.9" fill="none" style="stroke:var(--bg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  clock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};

let toastTimer;
function toast(msg, ms = 2600) {
  if (!msg) return; // to‘lov oynasi ochilgan xatolarda matn bo‘sh bo‘ladi
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function haptic(kind) {
  if (!IN_TG || !tg.HapticFeedback) return;
  try {
    if (kind === 'tap') tg.HapticFeedback.selectionChanged();
    else tg.HapticFeedback.notificationOccurred(kind);
  } catch {}
}

const firstName = (n) => String(n || '').split(' ')[0];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function splitKo(ko) {
  const m = String(ko).match(/^(.*?)\s*\((.*?)\)\s*$/);
  return m ? { main: m[1], hint: m[2] } : { main: ko, hint: '' };
}

const AV_COLORS = ['#eaa5ab', '#f3c56f', '#9fb8f2', '#b9d9a7', '#d9b2e8', '#f2b48c'];
function avatar(u, size = 40) {
  const name = u?.name || '?';
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  const el = h('span.avatar', {
    style: { width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.42)}px`, background: AV_COLORS[hash % AV_COLORS.length] },
  });
  const initials = [...name.trim()][0] || '?';
  el.append(initials);
  if (u?.photo) {
    // Bosh harf ostida turadi: rasm yuklansa ustini yopadi, yuklanmasa olib tashlanadi
    const img = h('img', { src: u.photo, alt: '', referrerpolicy: 'no-referrer', loading: 'lazy' });
    img.addEventListener('error', () => img.remove());
    el.append(img);
  }
  return el;
}

function handleLine(u) {
  if (!u.handle) return h('small', u.verified ? 'Telegram' : '');
  return h(
    'small',
    icon(u.platform === 'ig' ? 'instagram' : 'telegram'),
    `@${u.handle}`,
    u.verified ? h('span.verified', { title: 'Telegram tasdiqlagan' }, icon('check')) : null
  );
}

/* ================= API ================= */

async function api(path, { method = 'GET', body, raw, contentType, headers } = {}) {
  const opts = { method, headers: { ...(headers || {}) } };
  if (state.token) opts.headers.authorization = `Bearer ${state.token}`;
  if (body !== undefined) {
    if (raw) {
      opts.body = body;
      if (contentType) opts.headers['content-type'] = contentType;
    } else {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  let r;
  try {
    r = await fetch(`/api${path}`, opts);
  } catch {
    const e = new Error('Internet bilan aloqa yo‘q. Qayta urinib ko‘ring.');
    e.network = true;
    throw e;
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    // Bepul urinishlar tugadi: to‘lov oynasi shu yerda ochiladi, chaqiruvchi xato matnini ko‘rsatmaydi
    if (r.status === 402 && data.code === 'limit') {
      openPaywall(data);
      const e = new Error('');
      e.status = 402;
      e.paywall = true;
      e.limit = data;
      throw e;
    }
    const e = new Error(data.error || `Xatolik (${r.status})`);
    e.status = r.status;
    throw e;
  }
  if (data._free && typeof data._free.left === 'number') {
    const n = data._free.left;
    setTimeout(() => toast(n ? `Bu oy shu bo‘limda yana ${n} ta bepul urinish qoldi` : 'Bu oydagi oxirgi bepul urinish. Keyingisi — Palli Pro yoki istalgan summa bilan', 3600), 400);
  }
  return data;
}

/* Bepul urinishlar tugaganda: Palli Pro yoki istalgan summa. Jamoaning «4 juft ko‘zi» — hazil uchun. */
function paywallEyes() {
  const s = h('div.pw-eyes', { 'aria-hidden': 'true' });
  s.innerHTML = [0, 1, 2, 3]
    .map((i) => `<svg viewBox="0 0 64 64" style="--d:${i * 0.35}s"><circle cx="32" cy="32" r="30" class="pw-face f${i}"/><g class="pw-eye"><ellipse cx="22" cy="30" rx="7" ry="9" fill="#fff"/><ellipse cx="42" cy="30" rx="7" ry="9" fill="#fff"/><circle class="pw-pupil" cx="23" cy="33" r="4.5"/><circle class="pw-pupil" cx="43" cy="33" r="4.5"/></g><path d="M24 46q8 5 16 0" stroke="#2a1d1f" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`)
    .join('');
  return s;
}
window.palliPaywall = (d) => openPaywall(d || {});
function openPaywall(d) {
  haptic('warning');
  const price = state.config?.price || 15000;
  const som = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  openSheet(
    h(
      'div.pw',
      paywallEyes(),
      h('h2', 'Bepul urinishlar tugadi'),
      h('p', `«${d.title || 'Bu bo‘lim'}»da bu oy ${d.free || 2} ta bepul urinishdan foydalandingiz. Davom ettirish uchun tarifni oling yoki istalgan summani to‘lang.`),
      h('p.pw-joke', 'palli.uz jamoasida 4 kishi ishlaydi — hozir 4 juft qora ko‘z sizga umid bilan tikilib turibdi. Har qanday summa ularni xursand qiladi 🙂'),
      h('button.btn.btn-primary.btn-block', { onclick: () => go('pay') }, h('b', 'Palli Pro'), ` · ${som(price)} so‘m / 30 kun`),
      h('button.btn.btn-ghost.btn-block', { onclick: () => go('pay', { kind: 'donate' }) }, 'Istalgan summa · izoh bilan'),
      h('small.pw-note', 'Keyingi oyning boshida har bo‘limda yana 2 ta bepul urinish ochiladi.')
    )
  );
}

function setToken(t) {
  state.token = t;
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

async function loadMe() {
  state.me = await api('/me');
  state.user = state.me.user;
  return state.me;
}

/* ================= Ovoz ================= */

const Sound = {
  files: false,
  voice: null,
  // Ovoz fayllari bor-yo‘qligini server /config da aytadi (brauzerda 404 so‘rov bo‘lmasin)
  init() {
    if ('speechSynthesis' in window) {
      const pick = () => {
        const vs = speechSynthesis.getVoices();
        this.voice = vs.find((v) => /^ko([-_]|$)/i.test(v.lang)) || null;
      };
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  },
  available() {
    return this.files || !!this.voice;
  },
  play(id, ko) {
    if (this.files) {
      const a = new Audio(`/audio/${id}.mp3`);
      a.play().catch(() => this.speak(ko));
      return;
    }
    this.speak(ko);
  },
  speak(ko) {
    if (!this.voice) return toast(noSoundText(), 3200);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(splitKo(ko).main);
    u.lang = 'ko-KR';
    u.voice = this.voice;
    u.rate = 0.85;
    speechSynthesis.speak(u);
  },
};

// Daraja nomlari: 1 — TOPIK I (1급, 2급 va 3–4급 kitobidagi 초급), 2 — TOPIK II (3–4급 kitobidagi 중급/고급)
const lvlName = (l) => (l === 2 ? 'TOPIK II' : 'TOPIK I');
const lvlFull = lvlName;

const IS_ANDROID = (IN_TG && tg.platform === 'android') || /Android/i.test(navigator.userAgent);
function noSoundText() {
  return IS_ANDROID
    ? 'Android qurilmalar uchun ovoz hali qo‘shilmagan — tez orada qo‘shiladi 🔊'
    : 'Bu qurilmada ovoz hozircha mavjud emas — tez orada qo‘shiladi 🔊';
}

function speakBtn(id, ko, cls = '') {
  // Ovoz bo‘lmasa ham tugma ko‘rinadi: bosilganda ogohlantirish chiqadi
  return h(`button.icon-btn${cls ? '.' + cls : ''}`, { 'aria-label': 'Eshitish', onclick: (e) => { e.stopPropagation(); Sound.play(id, ko); } }, icon('speaker'));
}

/* ================= Faollik statistikasi ================= */
// Har bir ekranda qancha vaqt o‘tkazilgani: ilova ko‘rinib turgan va foydalanuvchi oxirgi 3 daqiqada
// biror narsaga tegingan vaqtgina hisoblanadi. Ma’lumot daqiqada bir marta va ilova yopilayotganda yuboriladi.
const Track = (() => {
  const IDLE_MS = 3 * 60 * 1000;
  const SKIP = new Set(['loading', 'error', 'welcome']);
  let cur = null;
  let lastTick = Date.now();
  let lastInput = Date.now();
  let buf = {};
  const slot = (s) => (buf[s] ||= { v: 0, ms: 0 });
  function tick() {
    const t = Date.now();
    const dt = t - lastTick;
    lastTick = t;
    if (!cur || document.visibilityState !== 'visible' || t - lastInput > IDLE_MS) return;
    slot(cur).ms += Math.min(dt, 15000);
  }
  function flush() {
    tick();
    const items = Object.entries(buf).filter(([, x]) => x.v || x.ms >= 1000).map(([s, x]) => ({ s, v: x.v, ms: Math.round(x.ms) }));
    buf = {};
    if (!items.length || !state.token) return;
    fetch('/api/track', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', authorization: `Bearer ${state.token}` }, body: JSON.stringify({ items }) }).catch(() => {});
  }
  function enter(screen) {
    tick();
    cur = SKIP.has(screen) ? null : screen;
    if (cur) slot(cur).v += 1;
  }
  const poke = () => (lastInput = Date.now());
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll']) addEventListener(ev, poke, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else (lastTick = Date.now()), poke();
  });
  addEventListener('pagehide', flush);
  setInterval(tick, 5000);
  setInterval(flush, 60000);
  return { enter };
})();

/* ================= Navigatsiya ================= */

const BACK_SCREENS = new Set(['quiz', 'result', 'leaderboard', 'games']);
let Mock = null; // installMock() natijasi (pastda)
let Write = null; // installWrite() natijasi
let Hand = null; // installHand() natijasi (qo‘lda yozish mashqi)
let Game = null; // installGame() natijasi
let Typing = null; // installType() natijasi (Tez yozish)
let Cards = null; // installCards() natijasi (so‘z kartochkalari)
let Listen = null; // installListen() natijasi (Tingla–Yoz–Gapir)

function go(screen, opts = {}) {
  Mock?.leave(screen);
  Hand?.leave(screen);
  Game?.leave(screen);
  Typing?.leave(screen);
  Cards?.leave(screen);
  Listen?.leave(screen);
  state.screen = screen;
  Track.enter(screen);
  stopTimer();
  closeSheet();
  const view = Screens[screen](opts);
  // position:fixed elementlar animatsiyali blok ichida qolmasin
  const fixed = view.querySelectorAll(':scope > .nav, :scope > .me-bar');
  $app.replaceChildren(view, ...fixed);
  window.scrollTo(0, 0);
  if (IN_TG) {
    if (BACK_SCREENS.has(screen) || Mock?.SCREENS.has(screen) || Write?.SCREENS.has(screen) || Hand?.SCREENS.has(screen) || Game?.SCREENS.has(screen) || Cards?.SCREENS.has(screen) || Listen?.SCREENS.has(screen) || Typing?.SCREENS.has(screen)) tg.BackButton.show();
    else tg.BackButton.hide();
  }
}

function onBack() {
  if (state.screen === 'quiz') return confirmExit();
  if (Mock?.SCREENS.has(state.screen)) return Mock.back();
  if (Write?.SCREENS.has(state.screen)) return Write.back();
  if (Hand?.SCREENS.has(state.screen)) return Hand.back();
  if (Game?.SCREENS.has(state.screen)) return Game.back();
  if (Typing?.SCREENS.has(state.screen)) return Typing.back();
  if (Cards?.SCREENS.has(state.screen)) return Cards.back();
  if (Listen?.SCREENS.has(state.screen)) return Listen.back();
  if (state.screen === 'leaderboard') return go('mock');
  go('home');
}

function confirm2(msg) {
  return new Promise((resolve) => {
    if (IN_TG && tg.isVersionAtLeast?.('6.2')) tg.showConfirm(msg, (ok) => resolve(!!ok));
    else resolve(window.confirm(msg));
  });
}

async function confirmExit() {
  const ok = await confirm2('Testni to‘xtatasizmi? Bu urinish natijasi saqlanmaydi.');
  if (!ok) return;
  if (IN_TG) tg.disableClosingConfirmation?.();
  state.test = null;
  go('home');
}

function bottomNav(active) {
  return h(
    'nav.nav',
    h('button', { class: active === 'mock' ? 'on' : '', onclick: () => active !== 'mock' && go('mock') }, icon('exam'), 'Mock'),
    h('button', { class: active === 'write' ? 'on' : '', onclick: () => { const wt = localStorage.getItem('palli.writeTab'); const t = wt === 'write' ? wt : wt === 'listen' || wt === 'video' ? 'listen' : 'hand'; if (state.screen !== t) go(t); } }, icon('pen'), 'Yozish'),
    h('button', { class: active === 'games' ? 'on' : '', onclick: () => state.screen !== 'games' && go('games') }, icon('games'), 'O‘yinlar'),
    h('button', { class: active === 'home' ? 'on' : '', onclick: () => active !== 'home' && go('home') }, icon('book'), 'So‘z'),
    h('button', { class: active === 'board' ? 'on' : '', onclick: () => active !== 'board' && go('leaderboard') }, icon('trophy'), 'Reyting')
  );
}

/* ================= Ekranlar ================= */

const Screens = {};

Screens.loading = () => h('div.center-screen', h('img.loading-logo', { src: '/img/logo.png', alt: 'palli' }));

Screens.error = ({ error }) =>
  h(
    'div.center-screen',
    h(
      'div.error-box',
      h('img', { src: '/img/logo.png', alt: 'palli', style: { width: '120px', margin: '0 auto' } }),
      h('h2', 'Nimadir noto‘g‘ri ketdi'),
      h('p.muted', error?.message || 'Noma’lum xatolik'),
      h('button.btn.btn-primary', { onclick: () => boot() }, icon('retry'), 'Qayta urinish')
    )
  );

/* ---------- Kirish ---------- */
Screens.welcome = () => {
  const tgUser = IN_TG ? tg.initDataUnsafe?.user : null;
  let platform = 'tg';
  let errEl, nameInput, handleInput, submitBtn;
  const defaultName = state.user?.name || [tgUser?.first_name, tgUser?.last_name].filter(Boolean).join(' ');

  const seg = h('div.seg', { role: 'tablist' });
  const segBtn = (p, label, ic) =>
    h('button', { type: 'button', class: p === platform ? 'on' : '', onclick: () => { platform = p; [...seg.children].forEach((b, i) => b.classList.toggle('on', (i === 0 ? 'tg' : 'ig') === p)); handleInput.placeholder = p === 'ig' ? 'instagram_username' : 'telegram_username'; } }, icon(ic), label);
  if (!IN_TG) seg.append(segBtn('tg', 'Telegram', 'telegram'), segBtn('ig', 'Instagram', 'instagram'));

  async function submit(e) {
    e.preventDefault();
    errEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.replaceChildren(h('span.spin'));
    try {
      if (IN_TG) {
        const r = await api('/me', { method: 'PATCH', body: { name: nameInput.value } });
        state.user = r.user;
      } else {
        const r = await api('/auth/guest', { method: 'POST', body: { name: nameInput.value, platform, handle: handleInput.value } });
        setToken(r.token);
        state.user = r.user;
      }
      await loadMe();
      haptic('success');
      go('mock');
    } catch (err) {
      errEl.textContent = err.message;
      haptic('error');
      submitBtn.disabled = false;
      submitBtn.replaceChildren('Boshlash', icon('arrow'));
    }
  }

  const guestForm = h(
      'form.form',
      { onsubmit: submit, novalidate: true, hidden: !IN_TG && state.config?.tgLogin ? true : null },
      h('div.field', h('label', { for: 'nm' }, 'Ismingiz'), h('input.input', { id: 'nm', ref: (el) => (nameInput = el), value: defaultName || '', placeholder: 'Masalan: Aziza', maxlength: 40, autocomplete: 'given-name', required: true })),
      IN_TG
        ? h(
            'div.tg-id',
            icon('telegram', 'ic-lg'),
            tgUser?.username
              ? h('div', h('b', `@${tgUser.username}`), ' ', h('span.verified', icon('check')), h('div.faint', { style: { fontSize: '13px' } }, 'Telegram orqali tasdiqlandi'))
              : h('div', h('b', 'Telegram username yo‘q'), h('div.faint', { style: { fontSize: '13px' } }, 'Reytingda faqat ismingiz ko‘rinadi'))
          )
        : [
            h('div.field', h('label', 'Qayerda topamiz?'), seg),
            h('div.field', h('div.input-wrap', h('span.at', '@'), h('input.input', { ref: (el) => (handleInput = el), placeholder: 'telegram_username', maxlength: 40, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }))),
          ],
      h('div.form-error', { ref: (el) => (errEl = el), role: 'alert' }),
      h('button.btn.btn-primary.btn-block', { type: 'submit', ref: (el) => (submitBtn = el) }, 'Boshlash', icon('arrow')),
      h('p.note', 'Ismingiz va natijalaringiz reytingda boshqalarga ko‘rinadi.')
    );

  return h(
    'div.screen',
    h(
      'div.hero',
      h('picture', h('source', { srcset: '/img/brand.webp', type: 'image/webp' }), h('img', { src: '/img/brand.jpg', alt: 'palli', width: 1000, height: 1000 })),
      h('span.hero-badge', icon('flag', 'flag'), 'TOPIK · 2703 ta so‘z')
    ),
    h('div', h('h1.welcome-title', 'Koreys tili so‘z testi'), h('p.welcome-sub', 'Bilimingizni sinab ko‘ring, xatolaringizni takrorlang va haftalik reytingda yuqoriga chiqing!')),
    IN_TG || !state.config?.tgLogin ? null : tgLoginBox(guestForm),
    guestForm
  );
};

// Saytda: Telegram bot orqali kirish (asosiy usul)
function tgLoginBox(guestForm) {
  let link = null;
  let timer = null;
  let started = false;
  const btn = h('a.btn.btn-tg.btn-block', { href: '#', target: '_blank', rel: 'noopener', 'aria-disabled': 'true' }, icon('telegram'), 'Telegram orqali kirish');
  const status = h('div.tg-login-status', { role: 'status', 'aria-live': 'polite' });
  const box = h(
    'div.tg-login',
    btn,
    status,
    h('p.note', 'Telegram ochiladi: “Start”, so‘ng “Ha, kirishni tasdiqlayman” tugmasini bosing. Shundan keyin shu sahifa o‘zi ochiladi.'),
    h('div.or', h('span', 'yoki')),
    h('button.btn.btn-ghost.btn-block', { type: 'button', onclick: (e) => { guestForm.hidden = !guestForm.hidden; e.currentTarget.classList.toggle('on', !guestForm.hidden); } }, 'Telegram’siz kirish')
  );
  const stop = () => { clearInterval(timer); timer = null; document.removeEventListener('visibilitychange', onVis); };
  const onVis = () => document.visibilityState === 'visible' && check();
  async function prepare() {
    btn.setAttribute('aria-disabled', 'true');
    try {
      link = await api('/auth/tg-link', { method: 'POST', body: {} });
      link.at = Date.now();
      btn.href = link.url;
      btn.removeAttribute('aria-disabled');
    } catch (e) {
      status.textContent = e.message;
    }
  }
  async function check() {
    if (!link || !box.isConnected) return stop();
    try {
      const r = await api('/auth/tg-link/check', { method: 'POST', body: { code: link.code } });
      if (r.pending) return;
      stop();
      setToken(r.token);
      state.user = r.user;
      status.replaceChildren(h('span.spin'), ' Kirilmoqda…');
      await loadMe();
      haptic('success');
      go('mock');
    } catch (e) {
      stop();
      started = false;
      status.textContent = e.message;
      btn.classList.remove('waiting');
      prepare();
    }
  }
  btn.addEventListener('click', (e) => {
    if (!link || btn.getAttribute('aria-disabled')) return e.preventDefault();
    if (Date.now() - link.at > link.ttlMs - 30000) {
      e.preventDefault();
      status.textContent = 'Havola yangilandi, tugmani qayta bosing.';
      return prepare();
    }
    if (started) return;
    started = true;
    btn.classList.add('waiting');
    status.replaceChildren(h('span.spin'), ' Telegram’da tasdiqlashingizni kutyapmiz…');
    timer = setInterval(check, 2000);
    document.addEventListener('visibilitychange', onVis);
  });
  prepare();
  return box;
}

/* ---------- Bosh sahifa ---------- */
Screens.home = () => {
  const me = state.me;
  const user = state.user || {};
  const levelInfo = Object.fromEntries((state.config?.levels || []).map((l) => [l.level, l.words]));
  const topList = h('div.list', h('div.skeleton'), h('div.skeleton'), h('div.skeleton'));
  const totalWords = Object.values(levelInfo).reduce((a, b) => a + (b || 0), 0);
  const nQ = state.config?.questions ?? 20;
  const LEVEL_TEXT = {
    1: { meta: 'Boshlang‘ich', desc: '1급 va 2급 so‘zlari hamda boshlang‘ich (초급) so‘zlar' },
    2: { meta: 'O‘rta va yuqori', desc: '3–4급 so‘zlari: o‘rta (중급) va yuqori (고급) daraja' },
  };

  const levelCard = (lvl) => {
    const s = me?.levels?.[lvl] || {};
    return h(
      'button.level-card',
      { class: `l${lvl}`, onclick: (e) => startQuiz(lvl, e.currentTarget) },
      h('div.level-row', h('span.level-name', lvlName(lvl)), h('div.level-meta', { style: { textAlign: 'right' } }, LEVEL_TEXT[lvl].meta, h('small', `${levelInfo[lvl] ?? '—'} ta so‘z`))),
      h('p.level-desc', LEVEL_TEXT[lvl].desc, h('br'), h('span', `Har testda tasodifiy ${nQ} tasi beriladi`)),
      h(
        'div.level-stats',
        h('span.chip.gold', icon('star'), 'Eng yaxshi: ', h('b', s.best ?? '—')),
        h('span.chip', icon('trophy'), 'Bu hafta: ', h('b', s.week ? `#${s.week.rank}` : '—')),
        s.tests ? h('span.chip', h('b', s.tests), ' ta test') : null
      ),
      h('span.go', 'Testni boshlash', icon('arrow'))
    );
  };

  api(`/leaderboard?level=1&period=week`)
    .then((d) => {
      topList.replaceChildren(...(d.items.length ? d.items.slice(0, 3).map(boardRow) : [h('div.empty', 'Bu hafta hali hech kim yo‘q — birinchi bo‘ling! ✨')]));
    })
    .catch(() => topList.replaceChildren(h('div.empty', 'Reytingni yuklab bo‘lmadi')));

  return h(
    'div.screen.with-nav',
    h('div.topbar', h('img.brand-logo', { src: '/img/logo.png', alt: 'palli' }), h('button.me-btn', { 'aria-label': 'Profil', onclick: openProfile }, avatar(user, 40))),
    h('div.hello', h('h1', firstName(user.name) ? `Xush kelibsiz, ${firstName(user.name)}! 👋` : 'Xush kelibsiz! 👋'), h('p', 'Bugun qaysi darajani sinab ko‘ramiz?')),
    Cards.block(),
    h('div.section-head', h('h2', 'So‘z testi'), h('span.section-note', `har testda ${nQ} ta tasodifiy so‘z`)),
    h('div.levels', levelCard(1), levelCard(2)),
    h(
      'div.rules',
      h('div.rule', h('b', state.config?.questions ?? 20), h('span', 'tasodifiy savol')),
      h('div.rule', h('b', Math.round((state.config?.timeLimitMs ?? 15000) / 1000)), h('span', 'soniya har biriga')),
      h('div.rule', h('b', '+5'), h('span', 'tez javob uchun bonus'))
    ),
    h('div.section-head', h('h2', icon('crown'), 'Bu hafta TOP-3 · TOPIK I'), h('button.link', { onclick: () => go('leaderboard') }, 'Barchasi →')),
    topList,
    bottomNav('home')
  );
};

/* ---------- Test ---------- */
async function startQuiz(level, btn) {
  if (state.starting) return;
  state.starting = true;
  const go2 = btn?.querySelector?.('.go');
  const old = go2 ? [...go2.childNodes] : null;
  if (go2) go2.replaceChildren(h('span.spin'), 'Tayyorlanmoqda…');
  try {
    const data = await api('/test/start', { method: 'POST', body: { level } });
    state.test = { ...data, i: 0, score: 0, correct: 0, busy: false, deadline: 0, raf: 0 };
    if (IN_TG) tg.enableClosingConfirmation?.();
    haptic('tap');
    go('quiz');
  } catch (e) {
    if (e.status === 401) return relogin();
    toast(e.message);
    if (go2 && old) go2.replaceChildren(...old);
  } finally {
    state.starting = false;
  }
}

const QZ = {};

Screens.quiz = () => {
  const t = state.test;
  if (!t) return Screens.home();
  const total = t.questions.length;
  const optsEl = h('div.options');
  const keys = ['1', '2', '3', '4'];

  const autoToggle = h(
    'button.toggle',
    { class: state.autoplay ? 'on' : '', onclick: () => { state.autoplay = !state.autoplay; localStorage.setItem(AUTOPLAY_KEY, state.autoplay ? '1' : '0'); autoToggle.classList.toggle('on', state.autoplay); if (state.autoplay) { const q = t.questions[t.i]; Sound.play(q.id, q.ko); } } },
    h('span.sw'),
    'Avto-ovoz'
  );

  const root = h(
    'div.screen.quiz',
    h(
      'div.quiz-top',
      h('button.icon-btn', { 'aria-label': 'Chiqish', onclick: confirmExit }, icon('close')),
      h('div.progress', h('div.progress-txt', h('span', { ref: (el) => (QZ.count = el) }), h('span', lvlName(t.level))), h('div.progress-bar', h('i', { ref: (el) => (QZ.bar = el) }))),
      h('div.score-pill', { ref: (el) => (QZ.scoreWrap = el) }, icon('star'), h('span', { ref: (el) => (QZ.score = el) }, '0'))
    ),
    h(
      'div.word-card',
      h('span.chip.lvl', 'Tarjimasini toping'),
      h('div', { ref: (el) => (QZ.speakSlot = el), class: 'speak' }),
      h('div', h('div.word', { ref: (el) => (QZ.word = el), lang: 'ko' }), h('div.word-hint', { ref: (el) => (QZ.hint = el), lang: 'ko' })),
      h('div.timer-num', { ref: (el) => (QZ.timerNum = el) }),
      h('div.timer', { ref: (el) => (QZ.timer = el) }, h('i', { ref: (el) => (QZ.timerBar = el) }))
    ),
    optsEl,
    h('div.quiz-foot', Sound.available() ? autoToggle : h('span'), h('span.faint', { style: { fontSize: '13px', fontWeight: 700 } }, 'Tez javob = bonus ball'))
  );
  QZ.opts = optsEl;
  QZ.keys = keys;
  QZ.total = total;
  showQuestion();
  return root;
};

function showQuestion() {
  const t = state.test;
  const q = t.questions[t.i];
  const { main, hint } = splitKo(q.ko);
  QZ.count.textContent = `${t.i + 1} / ${QZ.total}`;
  QZ.bar.style.width = `${(t.i / QZ.total) * 100}%`;
  QZ.word.textContent = main;
  QZ.hint.textContent = hint ? `(${hint})` : '';
  QZ.speakSlot.replaceChildren(speakBtn(q.id, q.ko) || '');
  QZ.opts.classList.remove('locked');
  QZ.opts.replaceChildren(
    ...q.options.map((txt, idx) => h('button.opt', { onclick: () => choose(idx) }, h('span.key', QZ.keys[idx]), h('span', txt)))
  );
  t.busy = false;
  t.deadline = performance.now() + t.timeLimitMs;
  startTimer();
  if (state.autoplay) Sound.play(q.id, q.ko);
}

function startTimer() {
  const t = state.test;
  cancelAnimationFrame(t.raf);
  const tick = () => {
    if (state.screen !== 'quiz' || state.test !== t) return;
    const left = Math.max(0, t.deadline - performance.now());
    const frac = left / t.timeLimitMs;
    QZ.timerBar.style.transform = `scaleX(${frac})`;
    const warn = left < 5000;
    QZ.timer.classList.toggle('warn', warn);
    QZ.timerNum.classList.toggle('warn', warn);
    QZ.timerNum.textContent = Math.ceil(left / 1000);
    if (left <= 0) return choose(-1);
    t.raf = requestAnimationFrame(tick);
  };
  t.raf = requestAnimationFrame(tick);
}

function stopTimer() {
  if (state.test?.raf) cancelAnimationFrame(state.test.raf);
}

async function choose(idx) {
  const t = state.test;
  if (!t || t.busy) return;
  t.busy = true;
  stopTimer();
  const btns = [...QZ.opts.children];
  QZ.opts.classList.add('locked');
  if (idx >= 0) btns[idx].classList.add('pending');
  try {
    const r = await api('/test/answer', { method: 'POST', body: { testId: t.testId, i: t.i, choice: idx } });
    btns.forEach((b) => b.classList.remove('pending'));
    btns[r.correctIndex]?.classList.add('ok');
    if (idx >= 0 && !r.ok) btns[idx].classList.add('bad');
    if (idx < 0) toast('Vaqt tugadi ⏰', 1400);
    haptic(r.ok ? 'success' : 'error');
    t.score = r.score;
    t.correct = r.correct;
    QZ.score.textContent = r.score;
    if (r.points) QZ.scoreWrap.append(h('span.float-pts', { onanimationend: (e) => e.target.remove() }, `+${r.points}`));
    if (r.done) {
      QZ.bar.style.width = '100%';
      state.result = r.result;
      setTimeout(() => {
        if (IN_TG) tg.disableClosingConfirmation?.();
        state.test = null;
        go('result');
        loadMe().catch(() => {});
      }, 900);
      return;
    }
    setTimeout(() => {
      if (state.test !== t) return;
      t.i += 1;
      showQuestion();
    }, t.feedbackMs);
  } catch (e) {
    btns.forEach((b) => b.classList.remove('pending'));
    QZ.opts.classList.remove('locked');
    if (e.network) {
      toast(e.message);
      t.busy = false;
      startTimer(); // muddat o'zgarmaydi
      return;
    }
    if (e.status === 401) return relogin();
    toast(e.message);
    if (IN_TG) tg.disableClosingConfirmation?.();
    state.test = null;
    go('home');
  }
}

document.addEventListener('keydown', (e) => {
  if (state.screen !== 'quiz' || !state.test) return;
  const n = ['1', '2', '3', '4'].indexOf(e.key);
  if (n >= 0) choose(n);
  else if (e.key === ' ' && Sound.available()) {
    e.preventDefault();
    const q = state.test.questions[state.test.i];
    Sound.play(q.id, q.ko);
  }
});

/* ---------- Natija ---------- */
function verdict(p) {
  if (p >= 90) return ['Zo‘r natija! 대박! 🔥', 'Siz bu darajani juda yaxshi bilasiz.'];
  if (p >= 70) return ['Juda yaxshi! 잘했어요! ✨', 'Yana ozgina mashq — va mukammal bo‘ladi.'];
  if (p >= 50) return ['Yomon emas, davom eting! 화이팅!', 'Xato qilgan so‘zlaringizni takrorlab chiqing.'];
  return ['Mashq qilish kerak 💪 화이팅!', 'Quyidagi so‘zlarni takrorlab, qayta urinib ko‘ring.'];
}

Screens.result = () => {
  const r = state.result;
  if (!r) return Screens.home();
  const p = pct(r.correct, r.total);
  const [title, sub] = verdict(p);
  const R = 70;
  const C = 2 * Math.PI * R;
  const ring = h('div.ring');
  ring.innerHTML = `<svg viewBox="0 0 168 168"><circle cx="84" cy="84" r="${R}" fill="none" style="stroke:var(--line)" stroke-width="14"/><circle cx="84" cy="84" r="${R}" fill="none" stroke="url(#g)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1s ease .2s"/><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" style="stop-color:var(--gold)"/><stop offset="1" style="stop-color:var(--rose)"/></linearGradient></defs></svg>`;
  ring.append(h('div.val', h('b', r.score), h('small', 'ball')));
  requestAnimationFrame(() => requestAnimationFrame(() => { ring.querySelectorAll('circle')[1].style.strokeDashoffset = String(C * (1 - r.correct / r.total)); }));

  const record =
    r.isBest && r.prevBest != null
      ? h('div.record', icon('trophy'), `Yangi rekord! (oldingi: ${r.prevBest})`)
      : r.prevBest == null
        ? h('div.record', icon('star'), 'Birinchi natijangiz!')
        : h('div.faint', { style: { fontWeight: 700, fontSize: '14px' } }, `Eng yaxshi natijangiz: ${r.prevBest}`);

  return h(
    'div.screen',
    h(
      'div.result-hero',
      ring,
      h('h2.result-title', title),
      h('p.result-sub', sub),
      h(
        'div.badges',
        h('span.chip', h('b', `${r.correct}/${r.total}`), ' to‘g‘ri'),
        h('span.chip', h('b', `${p}%`)),
        h('span.chip', lvlName(r.level)),
        r.week ? h('span.chip.gold', icon('trophy'), 'Haftalik: ', h('b', `#${r.week.rank}`)) : null
      ),
      record
    ),
    h(
      'div.actions',
      h('button.btn.btn-rose.btn-block', { onclick: openShare }, icon('share'), 'Natijani ulashish'),
      h(
        'div.actions-2',
        h('button.btn.btn-ghost', { onclick: (e) => startQuiz(r.level, e.currentTarget) }, icon('retry'), 'Qayta'),
        h('button.btn.btn-ghost', { onclick: () => { state.board.level = r.level; go('leaderboard'); } }, icon('trophy'), 'Reyting')
      )
    ),
    r.wrong.length
      ? [
          h('div.section-head', h('h2', `Takrorlash kerak (${r.wrong.length})`)),
          h(
            'div.list',
            r.wrong.map((w) =>
              h(
                'div.wrong-row',
                h('span.w', { lang: 'ko' }, w.ko),
                h('div.m', h('b', w.uz), w.chosen ? h('s', w.chosen) : h('span.faint', { style: { fontSize: '13px', fontWeight: 700 } }, 'vaqt tugadi')),
                speakBtn(w.id, w.ko)
              )
            )
          ),
        ]
      : h('div.empty', 'Birorta ham xato yo‘q — barakalla! 🎉'),
    h('button.btn.btn-text', { onclick: () => go('home') }, 'Bosh sahifaga')
  );
};

/* ---------- O‘yinlar: barcha o‘yinlar bitta joyda ---------- */
const GAME_LIST = [
  { key: 'game', title: 'So‘z ovchisi', ko: '단어 사냥', text: 'Tepadan so‘z tushadi — yerga yetmasidan tarjimasini yozing. Avval «Bilmayman» so‘zlaringiz tushadi.', tags: ['Tarjima', 'Haftalik reyting'], cls: 'g-hunt', ic: 'target', art: 'hunt' },
  { key: 'type', title: 'Tez yozish', ko: '타자 연습', text: '«Bilmayman» so‘zlaringizdan 25 tasini koreyscha imkon qadar tez yozing. Natija — WPM va aniqlik.', tags: ['Klaviatura', 'Kunlik reyting'], cls: 'g-type', ic: 'keys', art: 'type' },
];
const GAME_IC = {
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>',
  keys: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
};
// Kartochka rasmlari (o‘zimiz chizgan SVG)
const GAME_ART = {
  cards: `<svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="ghCd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a1f2b"/><stop offset="1" stop-color="#5a2a3c"/></linearGradient></defs>
  <rect width="360" height="150" fill="url(#ghCd)"/>
  <g fill="#fff" opacity=".07"><circle cx="40" cy="30" r="40"/><circle cx="330" cy="130" r="50"/></g>
  <g transform="translate(60 78) rotate(-14)"><rect x="-38" y="-48" width="76" height="96" rx="12" fill="#ef5a5a"/><path d="M-12-12l24 24M12-12l-24 24" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>
  <g transform="translate(300 78) rotate(14)"><rect x="-38" y="-48" width="76" height="96" rx="12" fill="#3fb27f"/><path d="M-15 1l10 10 20-22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g class="gh-flip"><g transform="translate(180 76) rotate(-3)"><rect x="-62" y="-60" width="124" height="120" rx="16" fill="#000" opacity=".25" transform="translate(4 6)"/><rect x="-62" y="-60" width="124" height="120" rx="16" fill="#fff"/>
    <text x="0" y="2" text-anchor="middle" font-size="34" font-weight="800" fill="#3a1f2b" font-family="sans-serif">사랑</text>
    <text x="0" y="34" text-anchor="middle" font-size="15" font-weight="700" fill="#b07a8a" font-family="sans-serif">sevgi</text></g></g>
  <g fill="#f3c56f"><path d="M118 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M246 112l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
</svg>`,
  hunt: `<svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="ghSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2f6b"/><stop offset="1" stop-color="#2f62d6"/></linearGradient>
  <linearGradient id="ghTrail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient></defs>
  <rect width="360" height="150" fill="url(#ghSky)"/>
  <g fill="#fff" opacity=".55"><circle cx="30" cy="22" r="1.4"/><circle cx="96" cy="12" r="1"/><circle cx="170" cy="30" r="1.2"/><circle cx="250" cy="14" r="1.4"/><circle cx="330" cy="34" r="1"/><circle cx="300" cy="70" r="1.2"/><circle cx="60" cy="78" r="1"/></g>
  <path d="M0 132 Q90 118 180 128 T360 124 V150 H0Z" fill="#14244f"/>
  <path d="M0 140 Q120 130 240 138 T360 136 V150 H0Z" fill="#0f1c3e"/>
  <g class="gh-fall"><rect x="58" y="2" width="6" height="40" rx="3" fill="url(#ghTrail)"/><rect x="32" y="40" width="60" height="30" rx="9" fill="#fff"/><text x="62" y="61" text-anchor="middle" font-size="16" font-weight="800" fill="#1b2f6b" font-family="sans-serif">사과</text></g>
  <g class="gh-fall d2"><rect x="181" y="0" width="6" height="22" rx="3" fill="url(#ghTrail)"/><rect x="152" y="20" width="64" height="30" rx="9" fill="#fff"/><text x="184" y="41" text-anchor="middle" font-size="16" font-weight="800" fill="#1b2f6b" font-family="sans-serif">친구</text></g>
  <g class="gh-fall d3"><rect x="287" y="24" width="6" height="44" rx="3" fill="url(#ghTrail)"/><rect x="258" y="66" width="64" height="30" rx="9" fill="#f3c56f"/><text x="290" y="87" text-anchor="middle" font-size="16" font-weight="800" fill="#1b2f6b" font-family="sans-serif">학교</text></g>
  <g stroke="#ff8f8f" stroke-width="2.4" fill="none" stroke-linecap="round"><circle cx="290" cy="81" r="24"/><path d="M290 51v10M290 101v10M260 81h10M310 81h10"/></g>
  <g fill="#ff6b7d" transform="translate(268 -92)"><path d="M22 118c-5-3-8-6-8-9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3-3 6-8 9z"/><path d="M42 118c-5-3-8-6-8-9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3-3 6-8 9z"/><path d="M62 118c-5-3-8-6-8-9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3-3 6-8 9z"/></g>
</svg>`,
  type: `<svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="360" height="150" fill="#0d0d0f"/>
  <g font-family="sans-serif" font-weight="800">
    <text x="22" y="40" font-size="30" fill="#f59e2a">안녕</text><text x="96" y="40" font-size="30" fill="#f59e2a">하세요</text>
    <text x="210" y="40" font-size="30" fill="#e9e6df">감사</text><rect x="210" y="46" width="58" height="3" rx="1.5" fill="#f3c56f"/>
    <text x="282" y="40" font-size="30" fill="#4a4a52">친구</text>
  </g>
  <g transform="translate(14 62)">
    <g fill="#1d1d21" stroke="#2c2c33">
      <rect x="0" y="0" width="30" height="24" rx="5"/><rect x="34" y="0" width="30" height="24" rx="5"/><rect x="68" y="0" width="30" height="24" rx="5"/><rect x="102" y="0" width="30" height="24" rx="5"/><rect x="136" y="0" width="30" height="24" rx="5"/><rect x="170" y="0" width="30" height="24" rx="5"/><rect x="204" y="0" width="30" height="24" rx="5"/><rect x="238" y="0" width="30" height="24" rx="5"/><rect x="272" y="0" width="30" height="24" rx="5"/><rect x="306" y="0" width="26" height="24" rx="5"/>
      <rect x="10" y="28" width="30" height="24" rx="5"/><rect x="44" y="28" width="30" height="24" rx="5"/><rect x="78" y="28" width="30" height="24" rx="5"/><rect x="112" y="28" width="30" height="24" rx="5"/><rect x="180" y="28" width="30" height="24" rx="5"/><rect x="214" y="28" width="30" height="24" rx="5"/><rect x="248" y="28" width="30" height="24" rx="5"/><rect x="282" y="28" width="50" height="24" rx="5"/>
      <rect x="90" y="56" width="150" height="22" rx="5"/>
    </g>
    <rect class="gh-key" x="146" y="28" width="30" height="24" rx="5" fill="#f3c56f"/>
    <g font-family="sans-serif" font-size="13" font-weight="800" fill="#8a8a94" text-anchor="middle">
      <text x="15" y="17">ㅂ</text><text x="49" y="17">ㅈ</text><text x="83" y="17">ㄷ</text><text x="117" y="17">ㄱ</text><text x="151" y="17">ㅅ</text><text x="185" y="17">ㅛ</text><text x="219" y="17">ㅕ</text><text x="253" y="17">ㅑ</text><text x="287" y="17">ㅐ</text>
      <text x="25" y="45">ㅁ</text><text x="59" y="45">ㄴ</text><text x="93" y="45">ㅇ</text><text x="127" y="45">ㄹ</text><text x="161" y="45" fill="#111">ㅎ</text><text x="195" y="45">ㅗ</text><text x="229" y="45">ㅓ</text><text x="263" y="45">ㅏ</text>
    </g>
  </g>
</svg>`,
};
Screens.games = () => {
  const art = (k) => {
    const s = h('span.gh-art');
    s.innerHTML = GAME_ART[k];
    return s;
  };
  const gi = (k) => {
    const s = h('span.gh-ic', { 'aria-hidden': 'true' });
    s.innerHTML = GAME_IC[k];
    return s;
  };
  return h(
    'div.screen.with-nav.gh-home',
    h('div', h('h1.page-title', 'O‘yinlar'), h('p.muted', { style: { margin: '4px 0 0' } }, 'Avval so‘zlarni kartochkada «Bilaman / Bilmayman» ga ajrating — o‘yinlar «Bilmayman» so‘zlaringiz bilan o‘ynaladi.')),
    h('section.gh-feature', art('cards'), Cards.block()),
    h(
      'div.gh-list',
      GAME_LIST.map((g) =>
        h(
          'button.gh-card',
          { type: 'button', class: g.cls, onclick: () => { haptic('tap'); go(g.key); } },
          art(g.art),
          h('span.gh-top', gi(g.ic), h('span.gh-ko', { lang: 'ko' }, g.ko)),
          h('b', g.title),
          h('span.gh-txt', g.text),
          h('span.gh-tags', g.tags.map((t) => h('span', t))),
          h('span.gh-go', 'O‘ynash', icon('arrow'))
        )
      )
    ),
    bottomNav('games')
  );
};

/* ---------- Reyting ---------- */
function boardRow(it) {
  return h(
    'div.row',
    { class: it.isMe ? 'me' : '' },
    h('span.rank', it.rank),
    avatar(it, 38),
    h('div.who', h('b', it.name, it.isMe ? ' (siz)' : ''), handleLine(it)),
    h('span.pts', it.score, h('small', 'ball'))
  );
}

function podium(items) {
  const pod = (it, place) =>
    it
      ? h(
          'div.pod',
          { class: `p${place}` },
          place === 1 ? icon('crown', 'crown') : h('span', { style: { height: '20px' } }),
          avatar(it, place === 1 ? 64 : 52),
          h('span.nm', it.name),
          h('span.sc', it.score),
          h('div.base', place)
        )
      : h('div.pod');
  return h('div.podium', pod(items[1], 2), pod(items[0], 1), pod(items[2], 3));
}

Screens.leaderboard = () => {
  const b = state.board;
  const body = h('div.list', h('div.skeleton'), h('div.skeleton'), h('div.skeleton'), h('div.skeleton'));
  const meBar = h('div.me-bar.hidden');
  let reqId = 0;

  const levelSeg = h('div.seg');
  const periodChips = h('div.chips');
  const paint = () => {
    levelSeg.replaceChildren(
      ...[1, 2].map((l) => h('button', { class: b.level === l ? 'on' : '', onclick: () => { b.level = l; paint(); load(); } }, h('span.ko', { style: { fontWeight: 900 } }, lvlName(l))))
    );
    periodChips.replaceChildren(
      h('button', { class: b.period === 'week' ? 'on' : '', onclick: () => { b.period = 'week'; paint(); load(); } }, 'Bu hafta'),
      h('button', { class: b.period === 'all' ? 'on' : '', onclick: () => { b.period = 'all'; paint(); load(); } }, 'Umumiy')
    );
  };

  async function load() {
    const id = ++reqId;
    body.replaceChildren(h('div.skeleton'), h('div.skeleton'), h('div.skeleton'));
    meBar.classList.add('hidden');
    try {
      const d = await api(`/leaderboard?level=${b.level}&period=${b.period}`);
      if (id !== reqId) return;
      if (!d.items.length) {
        body.replaceChildren(h('div.empty', b.period === 'week' ? 'Bu hafta hali hech kim test topshirmadi — birinchi bo‘ling! ✨' : 'Hali natijalar yo‘q'));
        return;
      }
      body.replaceChildren(podium(d.items), ...d.items.slice(3).map(boardRow));
      const meVisible = d.items.some((i) => i.isMe);
      if (d.me && !meVisible) {
        meBar.replaceChildren(boardRow({ ...state.user, rank: d.me.rank, score: d.me.score, isMe: true }));
        meBar.classList.remove('hidden');
      }
    } catch (e) {
      if (id === reqId) body.replaceChildren(h('div.empty', e.message));
    }
  }

  paint();
  load();
  return h(
    'div.screen.with-nav',
    h('div', h('h1.page-title', icon('crown', 'ic-lg'), 'Reyting'), h('p.muted', { style: { margin: '4px 0 0' } }, 'Har bir ishtirokchining eng yaxshi natijasi. Haftalik reyting har dushanba yangilanadi.')),
    levelSeg,
    periodChips,
    body,
    meBar,
    bottomNav('board')
  );
};

/* ================= Sheet (profil, ulashish) ================= */

let sheetEl = null;
function openSheet(...content) {
  closeSheet();
  sheetEl = h('div.sheet-bg', { onclick: (e) => e.target === sheetEl && closeSheet() }, h('div.sheet', { role: 'dialog' }, h('div.grab'), ...content));
  document.body.append(sheetEl);
  return sheetEl;
}
function closeSheet() {
  sheetEl?.remove();
  sheetEl = null;
}

function themePicker() {
  const opts = [['rose', 'Iliq atirgul'], ['night', 'Tungi ko‘k']];
  let seg;
  const pick = (t) => {
    applyTheme(t);
    haptic?.('light');
    [...seg.children].forEach((b, i) => b.classList.toggle('on', opts[i][0] === t));
  };
  seg = h(
    'div.seg.theme-seg',
    { role: 'tablist' },
    opts.map(([t, label]) => h('button', { type: 'button', class: getTheme() === t ? 'on' : '', 'aria-pressed': String(getTheme() === t), onclick: () => pick(t) }, h(`i.theme-dot.${t}`), label))
  );
  return h('div.field', h('label', 'Ilova rangi'), seg);
}

function openProfile() {
  const u = state.user || {};
  const lv = state.me?.levels || {};
  let input, btn;
  async function save() {
    btn.disabled = true;
    try {
      const r = await api('/me', { method: 'PATCH', body: { name: input.value } });
      state.user = r.user;
      if (state.me) state.me.user = r.user;
      toast('Saqlandi ✓');
      closeSheet();
      go(state.screen);
    } catch (e) {
      toast(e.message);
      btn.disabled = false;
    }
  }
  openSheet(
    h('div', { style: { display: 'grid', justifyItems: 'center', gap: '8px' } }, avatar(u, 72), h('div.who', { style: { textAlign: 'center' } }, handleLine(u))),
    h('div.field', h('label', 'Ismingiz'), h('input.input', { ref: (el) => (input = el), value: u.name || '', maxlength: 40 })),
    h(
      'div.stat-grid',
      [1, 2].map((l) => h('div.stat', h('small', `${lvlName(l)} · eng yaxshi`), h('b', lv[l]?.best ?? '—'), h('small', `${lv[l]?.tests ?? 0} ta test`)))
    ),
    themePicker(),
    h('button.btn.btn-primary.btn-block', { ref: (el) => (btn = el), onclick: save }, 'Saqlash'),
    !IN_TG
      ? h('button.btn.btn-text', { onclick: async () => { if (await confirm2('Hisobdan chiqasizmi?')) { setToken(null); state.user = null; state.me = null; closeSheet(); go('welcome'); } } }, 'Chiqish')
      : null
  );
}

function appLink() {
  const c = state.config || {};
  if (c.botUsername && c.appShortName) return `https://t.me/${c.botUsername}/${c.appShortName}`;
  if (c.botUsername) return `https://t.me/${c.botUsername}`;
  return c.siteUrl || location.origin;
}

function shareText(r) {
  return `Men palli’da ${lvlFull(r.level)} so‘z testidan ${r.score} ball oldim (${r.correct}/${r.total}) 🇰🇷 Siz ham sinab ko‘ring 👇`;
}

async function uploadCard(blob, testId) {
  if (state.cardUrls[testId]) return state.cardUrls[testId];
  const d = await api(`/card/${encodeURIComponent(testId)}`, { method: 'POST', body: blob, raw: true, contentType: blob.type });
  state.cardUrls[testId] = d.url;
  return d.url;
}

async function openShare() {
  const r = state.result;
  const preview = h('div.card-preview', h('span.spin'));
  const actions = h('div.actions');
  openSheet(h('h3', 'Natijani ulashish'), preview, actions);
  let blob;
  try {
    blob = await drawCard(r);
  } catch (e) {
    preview.replaceChildren(h('span.muted', 'Rasm yaratilmadi'));
    console.error(e);
  }
  if (blob) preview.replaceChildren(h('img', { src: URL.createObjectURL(blob), alt: 'Natija kartochkasi' }));
  const text = shareText(r);
  const link = appLink();
  const withBusy = (fn) => async (e) => {
    const b = e.currentTarget;
    const old = [...b.childNodes];
    b.disabled = true;
    b.replaceChildren(h('span.spin'));
    try {
      await fn();
    } catch (err) {
      toast(err.message || 'Xatolik');
    } finally {
      b.disabled = false;
      b.replaceChildren(...old);
    }
  };

  if (IN_TG) {
    const mobile = ['android', 'ios'].includes(tg.platform);
    if (blob && mobile && tg.isVersionAtLeast?.('7.8') && tg.shareToStory) {
      actions.append(
        h('button.btn.btn-rose.btn-block', { onclick: withBusy(async () => { const url = await uploadCard(blob, r.testId); tg.shareToStory(url, { text: `${text} ${link}`.slice(0, 200) }); }) }, icon('share'), 'Telegram story’ga joylash')
      );
    }
    if (blob && tg.isVersionAtLeast?.('8.0') && tg.downloadFile) {
      actions.append(
        h('button.btn.btn-ghost.btn-block', { onclick: withBusy(async () => { const url = await uploadCard(blob, r.testId); tg.downloadFile({ url: `${url}?dl=1`, file_name: 'palli-natija.jpg' }); }) }, icon('download'), 'Rasmni saqlash')
      );
    }
    actions.append(
      h('button.btn.btn-ghost.btn-block', { onclick: () => tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`) }, icon('telegram'), 'Do‘stlarga yuborish'),
      h('p.note', 'Instagram story uchun: rasmni saqlang va Instagram’da joylang.')
    );
  } else {
    const file = blob ? new File([blob], 'palli-natija.jpg', { type: blob.type }) : null;
    if (file && navigator.canShare?.({ files: [file] })) {
      actions.append(
        h('button.btn.btn-rose.btn-block', { onclick: withBusy(async () => { try { await navigator.share({ files: [file], text: `${text} ${link}` }); } catch (e) { if (e.name !== 'AbortError') throw e; } }) }, icon('share'), 'Ulashish (Instagram, Telegram…)')
      );
    }
    if (blob) {
      actions.append(
        h('button.btn.btn-ghost.btn-block', { onclick: () => { const a = h('a', { href: URL.createObjectURL(blob), download: 'palli-natija.jpg' }); document.body.append(a); a.click(); a.remove(); } }, icon('download'), 'Rasmni yuklab olish')
      );
    }
    actions.append(
      h('button.btn.btn-ghost.btn-block', { onclick: () => window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`, '_blank', 'noopener') }, icon('telegram'), 'Telegram’da yuborish')
    );
  }
}

/* ---------- Natija kartochkasi (1080×1920, story formati) ---------- */
function loadImg(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

function pill(x, cx, y, text, { font, bg, fg, padX = 34, h: ph = 84 }) {
  x.font = font;
  const w = x.measureText(text).width + padX * 2;
  x.fillStyle = bg;
  x.beginPath();
  if (x.roundRect) x.roundRect(cx - w / 2, y - ph / 2, w, ph, ph / 2);
  else x.rect(cx - w / 2, y - ph / 2, w, ph);
  x.fill();
  x.fillStyle = fg;
  x.textBaseline = 'middle';
  x.fillText(text, cx, y + 2);
  x.textBaseline = 'alphabetic';
}

async function drawCard(r) {
  await Promise.all([
    document.fonts.load('900 200px Nunito'),
    document.fonts.load('800 50px Nunito'),
    document.fonts.load('900 60px "Noto Sans KR"', '급'),
  ]).catch(() => {});
  const img = await loadImg('/img/brand.jpg');
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#1b1315';
  x.fillRect(0, 0, W, H);
  x.drawImage(img, 0, 0, W, W);
  let g = x.createLinearGradient(0, 620, 0, 1085);
  g.addColorStop(0, 'rgba(27,19,21,0)');
  g.addColorStop(1, '#1b1315');
  x.fillStyle = g;
  x.fillRect(0, 600, W, 490);
  g = x.createRadialGradient(W, H, 0, W, H, 900);
  g.addColorStop(0, 'rgba(107,147,236,0.18)');
  g.addColorStop(1, 'rgba(107,147,236,0)');
  x.fillStyle = g;
  x.fillRect(0, 1080, W, H - 1080);

  x.textAlign = 'center';
  x.fillStyle = '#eaa5ab';
  x.font = '900 52px "Noto Sans KR", Nunito, sans-serif';
  x.fillText(lvlFull(r.level), W / 2, 1140);
  x.font = '800 40px Nunito, sans-serif';
  x.fillStyle = '#bba59e';
  x.fillText('koreys tili so‘z testi', W / 2, 1198);

  x.fillStyle = '#f8eee8';
  x.font = '900 270px Nunito, sans-serif';
  x.fillText(String(r.score), W / 2, 1470);
  x.font = '800 50px Nunito, sans-serif';
  x.fillStyle = '#bba59e';
  x.fillText(`ball · ${r.maxScore} dan`, W / 2, 1540);

  pill(x, W / 2, 1640, `${r.correct}/${r.total} to‘g‘ri · ${pct(r.correct, r.total)}%`, { font: '900 46px Nunito, sans-serif', bg: 'rgba(248,238,232,0.1)', fg: '#f8eee8' });
  if (r.week) pill(x, W / 2, 1745, `🏆 Haftalik reyting: #${r.week.rank}`, { font: '900 42px Nunito, sans-serif', bg: '#f3c56f', fg: '#2a1c1f', h: 78 });

  const u = state.user || {};
  x.font = '800 40px Nunito, sans-serif';
  x.fillStyle = '#bba59e';
  const who = `${u.name || ''}${u.handle ? ` · @${u.handle}` : ''}`;
  x.fillText(who.length > 44 ? `${who.slice(0, 43)}…` : who, W / 2, r.week ? 1840 : 1760);
  x.font = '900 36px Nunito, sans-serif';
  x.fillStyle = '#eaa5ab';
  x.fillText('Siz ham sinab ko‘ring → palli.uz', W / 2, 1890);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Rasm yaratilmadi'))), 'image/jpeg', 0.88));
}

/* ================= Ishga tushirish ================= */

function setupTelegram() {
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
  } catch {}
  if (!IN_TG) return;
  document.documentElement.classList.add('in-tg');
  paintChrome();
  try { if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); } catch {}
  tg.BackButton.onClick(onBack);
}

async function relogin() {
  setToken(null);
  state.user = null;
  state.me = null;
  if (IN_TG) return boot();
  toast('Iltimos, qaytadan kiring');
  go('welcome');
}

let booted = false;
async function boot() {
  if (!booted) {
    setupTelegram();
    booted = true;
  }
  go('loading');
  Sound.init();
  // Tezroq ochilish: bir-biriga bog‘liq bo‘lmagan so‘rovlar bir vaqtda yuboriladi
  const cfgP = api('/config').then((c) => {
    state.config = c;
    Sound.files = !!c.audio;
    return c;
  });
  cfgP.catch(() => {});
  try {
    if (IN_TG) {
      const [, r] = await Promise.all([cfgP, api('/auth/telegram', { method: 'POST', body: { initData: tg.initData } })]);
      setToken(r.token);
      state.user = r.user;
      if (!r.user.onboarded) return go('welcome');
      Mock.prefetch();
      await loadMe();
    } else {
      state.token = localStorage.getItem(TOKEN_KEY);
      if (!state.token) {
        await cfgP;
        return go('welcome');
      }
      Mock.prefetch();
      try {
        await Promise.all([cfgP, loadMe()]);
      } catch (e) {
        if (e.status === 401) {
          Mock.prefetch(false);
          setToken(null);
          await cfgP;
          return go('welcome');
        }
        throw e;
      }
    }
    go('mock');
  } catch (e) {
    go('error', { error: e });
  }
}

const Svc = installServices({ h, icon, ICONS, api, go, Screens, state, toast, haptic, relogin });
Mock = installMock({ h, icon, ICONS, api, go, Screens, state, toast, haptic, confirm2, openSheet, closeSheet, IN_TG, tg, relogin, Sound, avatar, openProfile, bottomNav, servicesTeaser: Svc.servicesTeaser, typePodium: () => Typing?.podium?.() });
Write = installWrite({ h, icon, ICONS, api, go, Screens, state, toast, haptic, relogin, avatar, openProfile, bottomNav, writeTabs: (a) => Hand?.writeTabs(a) });
Hand = installHand({ h, icon, ICONS, api, go, Screens, state, toast, haptic, bottomNav, Sound, IN_TG, tg, paintChrome, noSoundText, relogin });
Game = installGame({ h, icon, ICONS, api, go, Screens, state, toast, haptic, bottomNav, avatar, IN_TG });
Typing = installType({ h, api, go, Screens, state, toast, haptic, bottomNav, avatar, kb: { KB, KB_SHIFT, compose } });
Cards = installCards({ h, api, go, Screens, state, toast, haptic, Sound, relogin });
Listen = installListen({ h, api, go, Screens, state, toast, haptic, bottomNav, relogin, writeTabs: (a) => Hand?.writeTabs(a), kb: { KB, KB_SHIFT, compose } });

boot();
