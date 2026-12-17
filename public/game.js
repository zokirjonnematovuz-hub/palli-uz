// palli — «So‘z ovchisi»: tepadan so‘zlar tushadi, pastga yetguncha tarjimasini yozasiz.
// Rejimlar: 'ko' — koreyscha tushadi, o‘zbekchasini yozasiz; 'uz' — o‘zbekcha tushadi, koreyschasini yozasiz.
// Qoidalar: 3 ta jon; 2 ta xato javob = 1 jon; pastga tushib ketgan so‘z = 1 jon. Vaqt cheklovi yo‘q.
// So‘zlar eng osonidan boshlanadi: 1급 (qisqalari oldin), keyin 2급 … 6급.

import { TOPICS } from "/hand-data.js?v=202612171936";
import { makeSounds } from "/sfx.js?v=202612171936";
import { jamo } from "/type.js?v=202612171936";

// 0 — «Birinchi so‘zlar» (eng oddiy, rasmli mavzulardagi 32 so‘z), keyin TOPIK 1급 … 6급
const LEVEL_FILES = ['start', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6'];
const MODE_KEY = 'palli.gameMode';
const SRC_KEY = 'palli.gameSrc';
const MUTE_KEY = 'palli.gameMute';

const GI = {
  heart: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.9 4.5 6.6 4.5c2.1 0 3.6 1.1 4.4 2.5.8-1.4 2.3-2.5 4.4-2.5 3.7 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  gmBack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>',
};

/* ---------- javoblarni solishtirish ---------- */
// O‘zbekcha: apostrof turlari (‘ ’ ' ` ʻ ʼ) bitta, katta-kichik harf, ortiqcha bo‘sh joy va tinish belgilari farq qilmaydi
export function normUz(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[‘’'`ʻʼ´]/g, "'")
    .replace(/[.,!?;:()"«»\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
export const normKo = (s) => String(s || '').normalize('NFC').replace(/[^가-힣ㄱ-ㅣ]/g, '');

// "oila, faraz; uy (bino)" → ["oila", "faraz", "uy"]
export function meaningsOf(uz) {
  const out = [];
  for (const part of String(uz || '').replace(/\([^)]*\)/g, ' ').split(/[;,/]/)) {
    const n = normUz(part);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}
const firstMeaning = (uz) => String(uz || '').replace(/\([^)]*\)/g, ' ').split(/[;,/]/).map((x) => x.trim()).find(Boolean) || uz;

/* ---------- ovozlar (fayl kerak emas, brauzerning o‘zida yasaladi) ---------- */
function makeSfx() {
  let ctx = null;
  const ac = () => {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const env = (g, t, a, peak, d) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  return {
    unlock: ac,
    pop() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(620, t);
      o.frequency.exponentialRampToValueAtTime(1180, t + 0.09);
      env(g, t, 0.01, 0.22, 0.16);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.2);
    },
    // O‘rdakning «g‘ak» degan ovozi: arra to‘lqin + tor filtr, ohang pastga tushadi
    quack(times = 1) {
      const c = ac();
      if (!c) return;
      for (let k = 0; k < times; k++) {
        const t = c.currentTime + k * 0.2;
        const o = c.createOscillator();
        const o2 = c.createOscillator();
        const f = c.createBiquadFilter();
        const f2 = c.createBiquadFilter();
        const g = c.createGain();
        o.type = 'sawtooth';
        o2.type = 'square';
        o.frequency.setValueAtTime(310, t);
        o.frequency.exponentialRampToValueAtTime(190, t + 0.16);
        o2.frequency.setValueAtTime(314, t);
        o2.frequency.exponentialRampToValueAtTime(186, t + 0.16);
        f.type = 'bandpass';
        f.frequency.setValueAtTime(1350, t);
        f.frequency.exponentialRampToValueAtTime(800, t + 0.16);
        f.Q.value = 5;
        f2.type = 'lowpass';
        f2.frequency.value = 2600;
        env(g, t, 0.012, 0.32, 0.17);
        o.connect(f);
        o2.connect(f);
        f.connect(f2).connect(g).connect(c.destination);
        o.start(t);
        o2.start(t);
        o.stop(t + 0.22);
        o2.stop(t + 0.22);
      }
    },
    drop() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(330, t);
      o.frequency.exponentialRampToValueAtTime(110, t + 0.35);
      env(g, t, 0.02, 0.25, 0.35);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.42);
    },
    tick() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      env(g, t, 0.005, 0.12, 0.08);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.1);
    },
  };
}

export function installGame(c) {
  const { h, icon, ICONS, api, go, Screens, state, toast, haptic, bottomNav, avatar, IN_TG } = c;
  Object.assign(ICONS, GI);
  const base = makeSfx();
  const extra = makeSounds();
  // Umumiy qisqa ovozlar: buzz — xato, ding — to‘g‘ri (ketma-ketlikda balandlashadi), fanfare — kombo
  const sfx = { ...base, buzz: extra.buzz, ding: extra.ding, fanfare: extra.fanfare, unlock: () => { base.unlock(); extra.unlock(); } };
  let muted = localStorage.getItem(MUTE_KEY) === '1';
  const play = (name, ...a) => !muted && sfx[name]?.(...a);

  /* ---------- so‘zlar: osondan qiyinga ---------- */
  const LISTS = {};
  async function levelWords(i) {
    const key = LEVEL_FILES[i];
    if (!LISTS[key]) {
      let pairs;
      if (key === 'start') pairs = TOPICS.flatMap((t) => t.words.map((w) => [w.ko, w.uz]));
      else {
        const r = await fetch(`/hand/${key}.json`);
        if (!r.ok) throw new Error('So‘zlar yuklanmadi. Internetni tekshirib, qayta urinib ko‘ring.');
        pairs = await r.json();
      }
      const raw = pairs.map(([ko, uz]) => ({ ko, uz, ans: meaningsOf(uz), lvl: i })).filter((w) => w.ans.length && normKo(w.ko));
      // Bir darajada: qisqa so‘zlar oldin, bir xil uzunlikdagilar aralash
      raw.forEach((w) => (w.r = Math.random()));
      raw.sort((a, b) => a.ko.length - b.ko.length || a.r - b.r);
      LISTS[key] = raw;
    }
    return LISTS[key];
  }

  /* ---------- «So‘z kartochkalari»dagi so‘zlar: avval «Bilmayman», keyin «Bilaman» ---------- */
  let src = localStorage.getItem(SRC_KEY) === 'all' ? 'all' : 'mine';
  let MINE = null; // { bad: [...], good: [...] }
  const toWord = (w) => ({ ko: w.ko, uz: w.uz, ans: meaningsOf(w.uz), lvl: 0 });
  async function loadMine() {
    const [b, g] = await Promise.all([api('/cards?mode=bad&limit=3000'), api('/cards?mode=good&limit=3000')]);
    const ok = (w) => w.ans.length && normKo(w.ko);
    MINE = { bad: b.items.map(toWord).filter(ok), good: g.items.map(toWord).filter(ok) };
    return MINE;
  }
  const shuffle = (a) => a.map((w) => [Math.random(), w]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

  /* ---------- boshlash ekrani + reyting ---------- */
  let mode = localStorage.getItem(MODE_KEY) === 'uz' ? 'uz' : 'ko';
  let period = 'week';
  let last = null; // oxirgi o‘yin natijasi

  Screens.game = () => {
    const modeSeg = h('div.seg.gm-seg', { role: 'tablist' });
    const paintMode = () => {
      modeSeg.replaceChildren(
        ...[
          ['ko', h('span', h('span.ko', '한국어'), ' → o‘zbekcha')],
          ['uz', h('span', 'O‘zbekcha → ', h('span.ko', '한국어'))],
        ].map(([m, label]) =>
          h('button', { type: 'button', role: 'tab', 'aria-selected': String(mode === m), class: mode === m ? 'on' : '', onclick: () => { mode = m; localStorage.setItem(MODE_KEY, m); haptic?.('tap'); paintMode(); note.textContent = noteText(); } }, label)
        )
      );
    };
    const noteText = () => (mode === 'ko' ? 'Koreyscha so‘z tushadi — o‘zbekcha tarjimasini yozasiz.' : 'O‘zbekcha so‘z tushadi — koreyschasini yozasiz. Telefoningizda koreys klaviaturasi yoqilgan bo‘lsin.');
    const note = h('p.gm-note', noteText());
    paintMode();

    // So‘zlar manbasi
    const srcSeg = h('div.seg.gm-seg', { role: 'tablist' });
    const srcNote = h('p.gm-note');
    const paintSrc = () => {
      const n = MINE ? MINE.bad.length : null;
      srcSeg.replaceChildren(
        ...[['mine', `Bilmagan so‘zlarim${n != null ? ` · ${n}` : ''}`], ['all', 'Hamma so‘zlar']].map(([m, label]) =>
          h('button', { type: 'button', role: 'tab', 'aria-selected': String(src === m), class: src === m ? 'on' : '', onclick: () => { src = m; localStorage.setItem(SRC_KEY, m); haptic?.('tap'); paintSrc(); } }, label)
        )
      );
      srcNote.textContent =
        src === 'all'
          ? 'So‘zlar osondan qiyinga qarab boradi.'
          : !MINE
            ? 'So‘z kartochkalaridagi so‘zlaringiz yuklanmoqda…'
            : MINE.bad.length
              ? `Avval «Bilmayman» deb belgilagan ${MINE.bad.length} ta so‘zingiz tushadi, keyin «Bilaman»dagilar.`
              : 'So‘z kartochkalarida «Bilmayman» so‘z hali yo‘q. Kartochkalarni ko‘rib chiqing — hozircha umumiy so‘zlar tushadi.';
    };
    paintSrc();
    loadMine().then(paintSrc, () => { MINE = { bad: [], good: [] }; paintSrc(); });

    const chips = h('div.chips');
    const board = h('div.list.gm-board', h('div.skeleton'), h('div.skeleton'), h('div.skeleton'));
    const meLine = h('div.gm-me');
    let req = 0;
    const paintChips = () =>
      chips.replaceChildren(
        ...[['week', 'Bu hafta'], ['all', 'Umumiy']].map(([p, t]) => h('button', { class: period === p ? 'on' : '', onclick: () => { period = p; paintChips(); loadBoard(); } }, t))
      );
    async function loadBoard() {
      const id = ++req;
      board.replaceChildren(h('div.skeleton'), h('div.skeleton'));
      meLine.replaceChildren();
      try {
        const d = await api(`/game/board?period=${period}`);
        if (id !== req) return;
        if (!d.items.length) {
          board.replaceChildren(h('div.empty', period === 'week' ? 'Bu hafta hali hech kim o‘ynamadi — birinchi bo‘ling!' : 'Hali natijalar yo‘q'));
        } else {
          board.replaceChildren(...d.items.map(row));
        }
        if (d.me && !d.items.some((i) => i.isMe)) board.append(row({ ...state.user, ...d.me, isMe: true }));
        if (d.me) meLine.replaceChildren(h('span', 'Sizning o‘rningiz: ', h('b', `${d.me.rank}-o‘rin`)), h('span', h('b', d.me.words), ' ta so‘z'));
      } catch (e) {
        if (id === req) board.replaceChildren(h('div.empty', e.message));
      }
    }
    paintChips();
    loadBoard();

    const startBtn = h('button.btn.btn-primary.btn-block.gm-start', { onclick: () => begin() }, 'Boshlash');
    return h(
      'div.screen.with-nav.gm-home',
      h('div.gm-head', h('div.gm-head-row', h('button.gm-ic', { type: 'button', 'aria-label': 'Orqaga', onclick: () => go('games') }, icon('gmBack')), h('h1', 'So‘z ovchisi')), h('p.muted', 'Tushayotgan so‘zni yerga yetmasidan tarjima qiling. So‘zlar osondan qiyinga qarab boradi.')),
      h(
        'div.gm-rules',
        h('div', h('span.gm-hearts', icon('heart'), icon('heart'), icon('heart')), h('span', '3 ta jon')),
        h('div', h('b', '2 xato'), h('span', '= 1 jon')),
        h('div', h('b', 'Tushib ketsa'), h('span', '= 1 jon'))
      ),
      h('div.gm-lab', 'Qaysi so‘zlar?'),
      srcSeg,
      srcNote,
      h('div.gm-lab', 'Yo‘nalish'),
      modeSeg,
      note,
      startBtn,
      last ? h('p.gm-last', `Oxirgi o‘yin: ${last.score} ball · ${last.words} ta so‘z`) : null,
      h('div.gm-sec', h('h2', 'O‘yin reytingi'), h('span.muted', 'jami ball')),
      chips,
      meLine,
      board,
      bottomNav('games')
    );
  };

  function row(it) {
    return h(
      'div.row',
      { class: it.isMe ? 'me' : '' },
      h('span.rank', it.rank),
      avatar(it, 38),
      h('div.who', h('b', it.name || 'Siz', it.isMe ? ' (siz)' : ''), h('small.muted', `${it.words || 0} ta so‘z`)),
      h('span.pts', it.score, h('small', 'ball'))
    );
  }

  /* ---------- o‘yin ---------- */
  let G = null; // joriy o‘yin holati

  function begin() {
    sfx.unlock(); // ovozni foydalanuvchi bosgan paytda yoqish kerak (iPhone)
    haptic?.('tap');
    G = {
      mode,
      runId: null,
      runReq: api('/game/start', { method: 'POST', body: { mode } }).then(
        (d) => (G && (G.runId = d.id)),
        (e) => {
          // Bepul urinishlar tugagan: o‘yinni to‘xtatib, to‘lov oynasini qayta ochamiz (go() oynani yopadi)
          if (e.paywall) {
            quit();
            window.palliPaywall?.(e.limit);
          }
          return null;
        }
      ),
      score: 0,
      words: 0,
      lives: 3,
      wrong: 0,
      streak: 0,
      comboUntil: 0,
      lvl: 0,
      idx: 0,
      queue: [],
      cards: [],
      missed: [],
      t: 0,
      lastSpawn: -99,
      paused: false,
      over: false,
      raf: 0,
      consumed: '',
      mine: src === 'mine' && MINE ? [...shuffle(MINE.bad), ...shuffle(MINE.good)] : [],
    };
    go('gamePlay');
    // Klaviatura shu bosishda ochilishi uchun maydonni darhol fokuslash kerak
    G.el?.input.focus();
  }

  async function nextWord() {
    if (G.mine?.length) return G.mine.shift();
    if (G.lvl === 0 && G.idx === 0 && !G.queue.length) Object.values(LISTS).forEach((l) => { l.forEach((w) => (w.r = Math.random())); l.sort((a, b) => a.ko.length - b.ko.length || a.r - b.r); });
    while (G.idx >= G.queue.length) {
      if (G.lvl >= LEVEL_FILES.length) {
        G.lvl = 0; // hammasi tugasa — boshidan
      }
      G.queue = await levelWords(G.lvl);
      G.lvl++;
      G.idx = 0;
    }
    return G.queue[G.idx++];
  }

  // Qiyinlik: yechilgan so‘zlar soniga qarab tezlashadi
  const fallSecs = () => Math.max(4.2, 10 - G.words * 0.07);
  const spawnGap = () => Math.max(1.0, 3.4 - G.words * 0.035);
  const maxOnScreen = () => (G.words < 5 ? 1 : G.words < 15 ? 2 : G.words < 35 ? 3 : 4);

  Screens.gamePlay = () => {
    if (!G) return Screens.game();
    const scoreEl = h('b.gm-score', '0');
    const hearts = h('span.gm-hearts');
    const combo = h('span.gm-combo', { hidden: true }, 'KOMBO ×2');
    const comboBar = h('i');
    const muteBtn = h('button.gm-ic', { type: 'button', 'aria-label': 'Ovoz', onclick: () => { muted = !muted; localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); muteBtn.replaceChildren(icon(muted ? 'mute' : 'sound')); G?.el?.input.focus(); } }, icon(muted ? 'mute' : 'sound'));
    const field = h('div.gm-field');
    const flash = h('div.gm-flash');
    const input = h('input.gm-input', {
      type: 'text',
      autocomplete: 'off',
      autocorrect: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      enterkeyhint: 'done',
      lang: G.mode === 'uz' ? 'ko' : 'uz',
      placeholder: G.mode === 'uz' ? '한국어로 쓰세요' : 'Tarjimasini yozing',
      'aria-label': 'Javob',
    });
    const hint = h('div.gm-hint', G.mode === 'uz' ? 'Ekrandagi istalgan so‘zni yozing · oxirida bo‘sh joy yoki Enter' : 'Ekrandagi istalgan so‘zni yozing');
    const overlay = h('div.gm-over', { hidden: true });
    const wrap = h(
      'div.gm-play',
      h(
        'div.gm-top',
        h('button.gm-ic', { type: 'button', 'aria-label': 'Chiqish', onclick: () => quit() }, icon('close')),
        hearts,
        h('div.gm-mid', combo, h('span.gm-cbar', comboBar)),
        h('div.gm-pts', scoreEl, h('small', 'BALL')),
        muteBtn
      ),
      field,
      flash,
      h('div.gm-bottom', input, hint),
      overlay
    );
    G.el = { wrap, field, input, scoreEl, hearts, combo, comboBar, flash, overlay };
    paintHearts();

    input.addEventListener('input', (e) => check(false, e.isComposing));
    input.addEventListener('compositionend', () => setTimeout(() => check(false, false), 0));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        check(true, e.isComposing);
      }
    });
    // Maydon bosilganda ham klaviatura yopilmasin
    field.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.focus();
    });

    fitViewport();
    countdown();
    return wrap;
  };

  // Klaviatura ochilganda o‘yin maydoni ko‘rinadigan qismga sig‘sin
  function fitViewport() {
    const vv = window.visualViewport;
    const set = () => {
      if (!G?.el) return;
      const H = vv ? vv.height : window.innerHeight;
      G.el.wrap.style.height = `${Math.round(H)}px`;
      G.el.wrap.style.top = `${Math.round(vv ? vv.offsetTop : 0)}px`;
    };
    set();
    if (vv && !G.vvBound) {
      G.vvBound = true;
      vv.addEventListener('resize', set);
      vv.addEventListener('scroll', set);
      G.unbindVV = () => {
        vv.removeEventListener('resize', set);
        vv.removeEventListener('scroll', set);
      };
    }
  }

  function paintHearts() {
    const el = G.el.hearts;
    el.replaceChildren(...[0, 1, 2].map((i) => h('span', { class: i < G.lives ? 'on' : 'off' }, icon('heart'))));
    el.setAttribute('aria-label', `${G.lives} ta jon`);
    G.el.input.classList.toggle('warn', G.wrong % 2 === 1);
  }

  function countdown() {
    const ov = G.el.overlay;
    ov.hidden = false;
    let n = 3;
    const step = () => {
      if (!G || G.over) return;
      if (n === 0) {
        ov.hidden = true;
        start();
        return;
      }
      ov.replaceChildren(h('div.gm-count', n));
      play('tick');
      n--;
      G.cdTimer = setTimeout(step, 700);
    };
    step();
  }

  function start() {
    G.prev = performance.now();
    G.paused = false;
    G.raf = requestAnimationFrame(loop);
  }

  function loop(now) {
    if (!G || G.over || G.paused) return;
    const dt = Math.min(0.05, (now - G.prev) / 1000);
    G.prev = now;
    G.t += dt;
    const fieldH = G.el.field.clientHeight;
    const live = G.cards.filter((c) => !c.done);
    if (!G.spawning && live.length < maxOnScreen() && (G.t - G.lastSpawn >= spawnGap() || live.length === 0)) spawn();
    for (const c of G.cards) {
      if (c.done) continue;
      c.y += (dt / c.dur) * (fieldH - c.h);
      if (c.y >= fieldH - c.h) {
        c.y = fieldH - c.h;
        miss(c);
      }
      c.el.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
    }
    const left = G.comboUntil - G.t;
    G.el.combo.hidden = left <= 0;
    G.el.comboBar.parentElement.hidden = left <= 0;
    if (left > 0) G.el.comboBar.style.width = `${(left / 10) * 100}%`;
    G.raf = requestAnimationFrame(loop);
  }

  async function spawn() {
    G.spawning = true;
    try {
      const w = await nextWord();
      if (!G || G.over) return;
      const shown = G.mode === 'uz' ? firstMeaning(w.uz) : w.ko;
      const el = h(`div.gm-card${G.mode === 'ko' ? '.ko' : ''}`, shown);
      G.el.field.append(el);
      const W = G.el.field.clientWidth;
      const cw = Math.min(el.offsetWidth, W - 16);
      el.style.maxWidth = `${W - 16}px`;
      // Oldingi kartaning ustiga tushmasin
      let x = 8 + Math.random() * Math.max(0, W - cw - 16);
      const prev = G.cards.filter((c) => !c.done).pop();
      if (prev && Math.abs(prev.x - x) < cw * 0.8) x = prev.x > W / 2 ? 8 + Math.random() * Math.max(0, W / 2 - cw) : W / 2 + Math.random() * Math.max(0, W / 2 - cw - 8);
      x = Math.max(8, Math.min(W - cw - 8, x));
      const card = { w, el, x, y: -el.offsetHeight, h: el.offsetHeight, dur: fallSecs(), born: G.t, done: false };
      el.style.transform = `translate3d(${x}px, ${card.y}px, 0)`;
      G.cards.push(card);
      G.lastSpawn = G.t;
    } catch (e) {
      toast(e.message);
      quit();
    } finally {
      if (G) G.spawning = false;
    }
  }

  const answersOf = (w) => (G.mode === 'uz' ? [normKo(w.ko)] : w.ans);
  const norm = (s) => (G.mode === 'uz' ? normKo(s) : normUz(s));

  // Kiritilgan matn: koreys klaviaturasida oxirgi bo‘g‘in hali «yozilayotgan» bo‘lishi mumkin,
  // shuning uchun topilgan so‘z maydondan keyinroq — yozish tugagach — olib tashlanadi
  function current() {
    const v = G.el.input.value;
    if (G.consumed && v.startsWith(G.consumed)) return v.slice(G.consumed.length);
    G.consumed = '';
    return v;
  }

  // Yozilayotgan matn hech bir tushayotgan so‘zga mos kelmay qolsa — ogohlantirish (harf baribir yoziladi,
  // aks holda javobni harfma-harf taxmin qilib topish mumkin bo‘lib qoladi)
  function offTrack(val) {
    if (!val) return false;
    const live = G.cards.filter((c) => !c.done);
    if (!live.length) return false;
    if (G.mode === 'uz') {
      const j = jamo(val);
      return !live.some((c) => jamo(c.w.ko).startsWith(j));
    }
    return !live.some((c) => answersOf(c.w).some((a) => a.startsWith(val)));
  }

  function check(enter, composing) {
    if (!G || G.over || G.paused || !G.el.overlay.hidden) return;
    const raw = current();
    const val = norm(raw);
    const off = offTrack(val);
    if (off && !G.off) {
      play('buzz');
      haptic?.('warning');
    }
    G.off = off;
    G.el.input.classList.toggle('off', off);
    if (val) {
      const live = G.cards.filter((c) => !c.done);
      const hitCard = live.find((c) => answersOf(c.w).includes(val));
      if (hitCard) {
        hit(hitCard);
        G.off = false;
        G.el.input.classList.remove('off');
        if (composing) G.consumed = G.el.input.value;
        else {
          G.el.input.value = '';
          G.consumed = '';
        }
        return;
      }
    }
    if (!composing && G.consumed) {
      G.el.input.value = raw;
      G.consumed = '';
    }
    if (enter && val) wrongAnswer();
  }

  function hit(card) {
    card.done = true;
    const fast = G.t - card.born < 2;
    G.streak++;
    if (G.streak > 0 && G.streak % 5 === 0) {
      G.comboUntil = G.t + 10;
      floatText('KOMBO ×2!', card, 'combo');
      setTimeout(() => play('fanfare'), 120);
    }
    const mult = G.t < G.comboUntil ? 2 : 1;
    const pts = (10 + (fast ? 5 : 0)) * mult;
    G.score += pts;
    G.words++;
    G.el.scoreEl.textContent = G.score;
    G.el.scoreEl.classList.remove('bump');
    void G.el.scoreEl.offsetWidth;
    G.el.scoreEl.classList.add('bump');
    card.el.classList.add('ok');
    if (G.mode === 'ko') card.el.append(h('small', firstMeaning(card.w.uz)));
    else card.el.append(h('small.ko', card.w.ko));
    floatText(fast ? `TEZ! +${pts}` : `+${pts}`, card, fast ? 'fast' : '');
    play('ding', Math.min(G.streak - 1, 8));
    haptic?.('success');
    setTimeout(() => card.el.remove(), 520);
  }

  function wrongAnswer() {
    G.wrong++;
    G.streak = 0;
    G.comboUntil = 0;
    const inp = G.el.input;
    inp.classList.remove('shake');
    void inp.offsetWidth;
    inp.classList.add('shake');
    play('buzz', 2);
    haptic?.('error');
    if (G.wrong % 2 === 0) {
      loseLife();
      showFlash('2 ta xato — 1 jon ketdi');
    } else showFlash('Xato. Yana bir xato — 1 jon');
    paintHearts();
  }

  function miss(card) {
    card.done = true;
    card.el.classList.add('bad');
    card.el.append(h(`small${G.mode === 'uz' ? '.ko' : ''}`, G.mode === 'uz' ? card.w.ko : firstMeaning(card.w.uz)));
    G.missed.push(card.w);
    G.streak = 0;
    G.comboUntil = 0;
    play('drop');
    haptic?.('error');
    loseLife();
    setTimeout(() => card.el.remove(), 1400);
  }

  function loseLife() {
    G.lives = Math.max(0, G.lives - 1);
    paintHearts();
    G.el.hearts.classList.remove('hurt');
    void G.el.hearts.offsetWidth;
    G.el.hearts.classList.add('hurt');
    if (G.lives === 0) setTimeout(() => endGame(), 700);
  }

  function floatText(text, card, cls) {
    const f = h(`div.gm-float${cls ? '.' + cls : ''}`, text);
    f.style.left = `${card.x}px`;
    f.style.top = `${Math.max(0, card.y - 6)}px`;
    G.el.field.append(f);
    setTimeout(() => f.remove(), 900);
  }

  function showFlash(text) {
    const f = G.el.flash;
    f.textContent = text;
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  }

  function pause() {
    if (!G || G.over || G.paused || !G.el?.overlay.hidden) return;
    G.paused = true;
    cancelAnimationFrame(G.raf);
    const ov = G.el.overlay;
    ov.hidden = false;
    ov.replaceChildren(
      h(
        'div.gm-pause',
        h('b', 'To‘xtatildi'),
        h('button.btn.btn-primary', { onclick: () => { ov.hidden = true; G.el.input.focus(); start(); } }, 'Davom etish')
      )
    );
  }
  document.addEventListener('visibilitychange', () => document.hidden && state.screen === 'gamePlay' && pause());

  async function endGame() {
    if (!G || G.over) return;
    G.over = true;
    cancelAnimationFrame(G.raf);
    const g = G;
    g.el.input.blur();
    const res = { score: g.score, words: g.words, missed: g.missed.slice(-8), mode: g.mode, saved: null, me: null };
    last = res;
    await g.runReq;
    if (g.runId && g.words > 0) {
      try {
        const d = await api('/game/end', { method: 'POST', body: { id: g.runId, score: g.score, words: g.words } });
        res.saved = true;
        res.me = d.me;
      } catch (e) {
        res.saved = false;
        res.err = e.message;
      }
    }
    if (state.screen === 'gamePlay' && G === g) go('gameOver', res);
  }

  function quit() {
    if (G) {
      G.over = true;
      cancelAnimationFrame(G.raf);
      clearTimeout(G.cdTimer);
    }
    go('game');
  }

  /* ---------- natija ---------- */
  Screens.gameOver = (res) => {
    if (!res) return Screens.game();
    const L = (w) => (res.mode === 'uz' ? [firstMeaning(w.uz), w.ko] : [w.ko, firstMeaning(w.uz)]);
    return h(
      'div.screen.gm-end',
      h('div.gm-end-top', h('span.gm-end-ic', icon('target')), h('h1', 'O‘yin tugadi'), h('div.gm-big', res.score, h('small', 'ball')), h('p.muted', `${res.words} ta so‘zni topdingiz`)),
      res.saved && res.me ? h('div.gm-rank', h('span', 'Haftalik reytingda'), h('b', `${res.me.rank}-o‘rin`), h('span.muted', `jami ${res.me.score} ball`)) : null,
      res.saved === false ? h('p.gm-warn', `Natija saqlanmadi: ${res.err}`) : null,
      res.missed.length
        ? h('div.gm-missed', h('h2', 'Shu so‘zlarni takrorlang'), ...res.missed.map((w) => { const [a, b] = L(w); return h('div', h('b', { class: res.mode === 'ko' ? 'ko' : '' }, a), h('span', { class: res.mode === 'uz' ? 'ko' : '' }, b)); }))
        : null,
      h('div.gm-end-btns', h('button.btn.btn-primary.btn-block', { onclick: () => begin() }, 'Qayta o‘ynash'), h('button.btn.btn-ghost.btn-block', { onclick: () => go('game') }, 'Reyting'))
    );
  };

  const SCREENS = new Set(['game', 'gamePlay', 'gameOver']);
  function back() {
    if (state.screen === 'gamePlay') return quit();
    if (state.screen === 'gameOver') return go('game');
    go('games');
  }
  function leave(next) {
    const playing = next === 'gamePlay';
    document.body.classList.toggle('gm-on', playing);
    if (!playing && G) {
      G.over = G.over || state.screen === 'gamePlay';
      cancelAnimationFrame(G.raf);
      clearTimeout(G.cdTimer);
      G.unbindVV?.();
      G.vvBound = false;
    }
  }
  return { SCREENS, back, leave };
}
