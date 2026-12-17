import { makeSounds } from "/sfx.js?v=202612131531";

// palli — «Tez yozish»: bugungi 25 ta koreyscha so‘zni imkon qadar tez va to‘g‘ri yozing.
// Har bir so‘z bo‘sh joy (yoki Enter) bilan tasdiqlanadi. Tezlik — daqiqasiga to‘g‘ri so‘z (WPM),
// qo‘shimcha — daqiqasiga to‘g‘ri harf (타/분). Natijani server qayta hisoblaydi.

const TI = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  kb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7"/></svg>',
};
const N = 25;
const MUTE_KEY = 'palli.typeMute';
const KB_KEY = 'palli.typeKb';
const TMODE_KEY = 'palli.typeMode';

/* ---------- harflarga ajratish va hisob (serverdagi src/typing.js bilan bir xil) ---------- */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export function jamo(s) {
  let out = '';
  for (const ch of String(s || '').normalize('NFC')) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c >= 0 && c < 11172) out += CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28];
    else if (/[ㄱ-ㅣ]/.test(ch)) out += ch;
  }
  return out;
}
function lcs(a, b) {
  if (!a.length || !b.length) return 0;
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[b.length];
}
function typeStats(words, typed, ms, errs) {
  let ok = 0;
  let okJamo = 0;
  let match = 0;
  let total = 0;
  words.forEach((w, i) => {
    const t = String(typed[i] || '').trim();
    const a = jamo(w);
    const b = jamo(t);
    if (t === w) {
      ok++;
      okJamo += a.length;
    }
    match += lcs([...a], [...b]);
    total += Math.max(a.length, b.length);
  });
  const min = Math.max(ms, 1) / 60000;
  const acc = errs == null ? (total ? Math.round((100 * match) / total) : 0) : okJamo ? Math.round((100 * okJamo) / (okJamo + errs)) : 0;
  return { ok, wpm: Math.round((ok / min) * 10) / 10, cpm: Math.round(okJamo / min), acc };
}
// Yozilayotgan bo‘g‘in hali tugamagan bo‘lishi mumkin: 하 → 한. Shuning uchun harflar bo‘yicha boshlanishini tekshiramiz.
const onTrack = (target, typed) => jamo(target).startsWith(jamo(typed));

export function installType(c) {
  const { h, api, go, Screens, state, toast, haptic, bottomNav, avatar, kb } = c;
  const ti = (name) => {
    const s = h('span.ty-ic', { 'aria-hidden': 'true' });
    s.innerHTML = TI[name];
    return s;
  };
  const put = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
  const snd = makeSounds();
  let muted = localStorage.getItem(MUTE_KEY) === '1';
  const sound = (name, ...a) => !muted && snd[name]?.(...a);

  let tmode = localStorage.getItem(TMODE_KEY) === 'day' ? 'day' : 'mine';
  let T = null; // joriy urinish
  let R = null; // oxirgi natija
  const UI = {};

  /* ---------------- mashq ekrani ---------------- */
  Screens.type = () => {
    UI.count = h('b.ty-count', `0/${N}`);
    UI.sub = h('span', modeLabel());
    UI.modeSeg = h('div.ty-seg', { role: 'tablist' });
    paintSeg();
    UI.words = h('div.ty-words', { lang: 'ko', 'aria-live': 'off' }, h('div.ty-load', h('span.spin')));
    UI.uz = h('div.ty-uz');
    UI.input = h('input.ty-input', { lang: 'ko', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'So‘zni koreyscha yozing', placeholder: 'Shu yerga yozing…' });
    UI.wpm = h('b', '0');
    UI.time = h('b', '0.0');
    UI.kb = h('div.vd-kb.ty-kb', { hidden: true });
    UI.kbBtn = h('button.ty-tool', { type: 'button', 'aria-pressed': 'false', onclick: () => setKb(UI.kb.hidden) }, ti('kb'), h('span', 'Ekran klaviaturasi'));
    UI.muteBtn = h('button.ty-tool', { type: 'button', 'aria-label': muted ? 'Klaviatura ovozini yoqish' : 'Klaviatura ovozini o‘chirish', onclick: (e) => { muted = !muted; localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); e.currentTarget.replaceChildren(ti(muted ? 'mute' : 'sound')); e.currentTarget.setAttribute('aria-label', muted ? 'Klaviatura ovozini yoqish' : 'Klaviatura ovozini o‘chirish'); } }, ti(muted ? 'mute' : 'sound'));
    bindInput();
    const view = h(
      'div.screen.ty-screen',
      h(
        'div.ty-top',
        h('button.ty-icbtn', { type: 'button', 'aria-label': 'Orqaga', onclick: () => go('games') }, ti('back')),
        h('div.ty-title', h('b', 'Tez yozish'), UI.sub),
        UI.count
      ),
      UI.modeSeg,
      UI.words,
      UI.uz,
      UI.input,
      UI.kb,
      h('div.ty-live', h('div', UI.wpm, h('span', 'WPM')), h('div', UI.time, h('span', 'soniya'))),
      h('div.ty-tools', h('button.ty-tool', { type: 'button', onclick: () => restart() }, ti('redo'), h('span', 'Qaytadan')), UI.kbBtn, UI.muteBtn),
      h('p.ty-help', 'Har so‘zdan keyin bo‘sh joy bosing. Xato harf yozilmaydi — to‘g‘risini toping. Vaqt birinchi harfdan boshlanadi.')
    );
    if (localStorage.getItem(KB_KEY) === '1') queueMicrotask(() => setKb(true));
    queueMicrotask(restart);
    return view;
  };

  function modeLabel(d) {
    if (tmode === 'day') return 'Bugungi 25 so‘z · hamma uchun bir xil';
    if (!d) return '«Bilmayman» so‘zlaringiz';
    return d.bad ? `«Bilmayman» so‘zlaringizdan ${Math.min(d.bad, N)} ta` : 'Kartochkalarda «Bilmayman» so‘z yo‘q';
  }
  function paintSeg() {
    put(
      UI.modeSeg,
      [['mine', 'Bilmagan so‘zlarim'], ['day', 'Bugungi 25 so‘z']].map(([m, t]) =>
        h('button', { type: 'button', role: 'tab', 'aria-selected': String(tmode === m), class: tmode === m ? 'on' : '', onclick: () => { if (tmode === m) return; tmode = m; localStorage.setItem(TMODE_KEY, m); paintSeg(); restart(); } }, t)
      )
    );
  }

  async function restart() {
    stopTick();
    T = { loading: true };
    put(UI.words, h('div.ty-load', h('span.spin')));
    try {
      const d = await api('/type/start', { method: 'POST', body: { mode: tmode } });
      T = { id: d.id, mode: d.mode, words: d.words, best: d.best, i: 0, typed: [], times: [], t0: 0, done: false, jam: [], good: '', errs: 0, werr: [], streak: 0 };
      UI.sub.textContent = modeLabel(d);
      if (d.mode === 'mine' && d.bad < N) toast(d.bad ? `«Bilmayman» so‘zlaringiz ${d.bad} ta — qolganini boshqa so‘zlar bilan to‘ldirdik` : 'So‘z kartochkalarida «Bilmayman» deb belgilangan so‘z hali yo‘q — boshqa so‘zlar berildi');
      if (state.screen !== 'type') return;
      UI.input.value = '';
      UI.input.disabled = false;
      paint();
      tickPaint();
      if (UI.kb.hidden && matchMedia('(pointer: fine)').matches) UI.input.focus();
    } catch (e) {
      T = null;
      put(UI.words, h('div.empty', e.paywall ? 'Bu oygi bepul urinishlar tugadi. Davom ettirish uchun Palli Pro yoki istalgan summa.' : e.message || 'So‘zlarni yuklab bo‘lmadi'));
    }
  }

  // So‘zlar qatori: tugaganlari rangli, joriysi ajralib turadi
  function paint() {
    if (!T?.words) return;
    const cur = UI.input.value.trim();
    put(
      UI.words,
      T.words.map((w, k) => {
        let cls = 'next';
        if (k < T.i) cls = T.werr[k] ? 'bad' : 'ok';
        else if (k === T.i) cls = T.werr[k] ? 'cur wrong' : 'cur';
        return h('span', { class: `ty-w ${cls}` }, w.ko);
      })
    );
    UI.words.querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
    UI.count.textContent = `${Math.min(T.i, N)}/${N}`;
    const w = T.words[T.i];
    UI.uz.textContent = w ? w.uz : '';

  }

  let tick = 0;
  const stopTick = () => {
    clearInterval(tick);
    tick = 0;
  };
  function tickPaint() {
    if (!T?.words) return;
    const ms = T.t0 ? (T.end || Date.now()) - T.t0 : 0;
    const ok = T.typed.filter((x, k) => x === T.words[k].ko).length;
    UI.wpm.textContent = ms > 1500 ? String(Math.round(ok / (ms / 60000))) : '0';
    UI.time.textContent = (ms / 1000).toFixed(1);
  }

  function startClock() {
    if (T.t0) return;
    T.t0 = Date.now();
    T.last = T.t0;
    snd.unlock();
    tick = setInterval(tickPaint, 200);
  }

  // Xato harf: yozilmaydi, «bzzt», maydon silkinadi
  function reject() {
    T.errs++;
    T.werr[T.i] = (T.werr[T.i] || 0) + 1;
    T.streak = 0;
    UI.input.value = T.good;
    sound('buzz');
    haptic?.('error');
    UI.input.classList.remove('shake');
    void UI.input.offsetWidth;
    UI.input.classList.add('shake', 'wrong');
    clearTimeout(T.wt);
    T.wt = setTimeout(() => UI.input.classList.remove('wrong'), 450);
    paint();
  }

  // So‘z faqat to‘liq to‘g‘ri bo‘lsa qabul qilinadi
  function commit(raw) {
    if (!T?.words || T.done) return;
    const val = String(raw || '').replace(/\s+/g, '');
    if (!val) {
      UI.input.value = '';
      return;
    }
    const w = T.words[T.i];
    if (val !== w.ko) return reject();
    const t = Date.now();
    T.typed[T.i] = val;
    T.times[T.i] = t - (T.last || t);
    T.last = t;
    T.streak = T.werr[T.i] ? 0 : T.streak + 1;
    sound('ding', Math.max(0, T.streak - 1));
    T.i++;
    T.jam = [];
    T.good = '';
    UI.input.value = '';
    if (T.i >= N) return finish();
    paint();
    tickPaint();
  }

  function onType() {
    const inp = UI.input;
    if (!T?.words || T.done) return;
    const v = inp.value;
    const core = v.replace(/\s+/g, '');
    if (core) startClock();
    if (!onTrack(T.words[T.i].ko, core)) return reject();
    if (/\s/.test(v)) return commit(core);
    if (core.length >= T.good.length || core !== T.good) sound('key');
    T.good = core;
    paint();
  }

  function bindInput() {
    const inp = UI.input;
    inp.addEventListener('input', onType);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        commit(inp.value);
      }
    });
    // Ba’zi telefonlarda bo‘sh joy koreyscha kompozitsiya tugagach keladi
    inp.addEventListener('compositionend', () => setTimeout(onType, 0));
  }

  /* ---------- ekran klaviaturasi (koreys klaviaturasi bo‘lmaganlar uchun) ---------- */
  let shift = false;
  function setKb(on) {
    localStorage.setItem(KB_KEY, on ? '1' : '0');
    UI.kb.hidden = !on;
    UI.input.readOnly = on;
    UI.input.setAttribute('inputmode', on ? 'none' : 'text');
    UI.kbBtn.setAttribute('aria-pressed', String(on));
    UI.kbBtn.classList.toggle('on', on);
    if (on) {
      UI.input.blur();
      paintKb();
    }
  }
  function paintKb() {
    put(
      UI.kb,
      kb.KB.map((row) =>
        h(
          'div.vd-kr',
          row.map((k) => {
            const fn = k === '⇧' || k === '⌫';
            const lab = fn ? k : shift && kb.KB_SHIFT[k] ? kb.KB_SHIFT[k] : k;
            return h(
              'button.vd-key',
              {
                type: 'button',
                class: `${fn ? 'fn' : ''}${k === '⇧' && shift ? ' on' : ''}`,
                'aria-label': k === '⌫' ? 'O‘chirish' : k === '⇧' ? 'Qo‘sh harflar' : lab,
                onpointerdown: (e) => {
                  e.preventDefault();
                  if (!T?.words || T.done) return;
                  if (k === '⇧') shift = !shift;
                  else if (k === '⌫') T.jam.pop();
                  else {
                    startClock();
                    const next = kb.compose([...T.jam, lab]);
                    shift = false;
                    if (!onTrack(T.words[T.i].ko, next)) {
                      UI.input.value = T.good;
                      paintKb();
                      return reject();
                    }
                    T.jam.push(lab);
                  }
                  sound('key');
                  UI.input.value = T.good = T.jam.length ? kb.compose([...T.jam]) : '';
                  paint();
                  paintKb();
                },
              },
              lab
            );
          })
        )
      ),
      h('div.vd-kr', h('button.vd-key.space', { type: 'button', onpointerdown: (e) => { e.preventDefault(); sound('key', 'space'); commit(UI.input.value); } }, 'bo‘sh joy'))
    );
  }

  function finish() {
    T.done = true;
    T.end = Date.now();
    stopTick();
    tickPaint();
    UI.input.disabled = true;
    const ms = T.end - T.t0;
    const words = T.words.map((w) => w.ko);
    // Grafik: har bir so‘zdagi tezlik (oxirgi 3 so‘z o‘rtachasi), WPM
    const per = T.times.map((x) => 60000 / Math.max(x, 150));
    const curve = per.map((_, k) => {
      const a = per.slice(Math.max(0, k - 2), k + 1);
      return Math.round(a.reduce((p, q) => p + q, 0) / a.length);
    });
    R = { id: T.id, mode: T.mode, words: T.words, typed: [...T.typed], ms, curve, best: T.best, errs: T.errs, werr: [...T.werr], sent: false, ...typeStats(words, T.typed, ms, T.errs) };
    haptic?.('success');
    sound('fanfare');
    go('typeDone');
  }

  /* ---------------- natija ---------------- */
  Screens.typeDone = () => {
    if (!R) return Screens.type();
    const board = h('div.list.ty-board');
    const rankLine = h('div.ty-rank');
    let period = 'day';
    const chips = h('div.chips');
    const paintChips = () => put(chips, [['day', 'Bugun'], ['week', 'Bu hafta']].map(([p, t]) => h('button', { class: period === p ? 'on' : '', onclick: () => { period = p; paintChips(); loadBoard(); } }, t)));
    let req = 0;
    async function loadBoard() {
      const id = ++req;
      put(board, h('div.skeleton'), h('div.skeleton'));
      try {
        const d = await api(`/type/board?period=${period}`);
        if (id !== req) return;
        put(board, d.items.length ? d.items.slice(0, 20).map(row) : h('div.empty', period === 'day' ? 'Bugun hali hech kim qo‘shmadi — birinchi bo‘ling!' : 'Bu hafta hali natija yo‘q'));
        if (d.me && !d.items.slice(0, 20).some((x) => x.isMe)) board.append(row({ ...state.user, ...d.me, isMe: true }));
      } catch (e) {
        if (id === req) put(board, h('div.empty', e.message));
      }
    }
    const sendBtn = h(
      'button.btn.btn-block.ty-send',
      {
        disabled: R.sent,
        onclick: async (e) => {
          const b = e.currentTarget;
          b.disabled = true;
          try {
            const r = await api('/type/submit', { method: 'POST', body: { id: R.id, typed: R.typed, ms: R.ms, errs: R.errs } });
            R.sent = true;
            b.textContent = 'Reytingga qo‘shildi ✓';
            haptic?.('success');
            if (r.me) put(rankLine, h('span', 'Bugungi o‘rningiz: '), h('b', `${r.me.rank}-o‘rin`), h('span', ` · eng yaxshi natijangiz ${Math.round(r.me.wpm)} WPM`));
            period = 'day';
            paintChips();
            loadBoard();
          } catch (err) {
            b.disabled = false;
            toast(err.message);
          }
        },
      },
      ti('trophy'),
      R.sent ? 'Reytingga qo‘shildi ✓' : 'Natijamni Palli reytingiga qo‘shish'
    );
    const wrong = R.words.map((w, k) => ({ w: w.ko, uz: w.uz, n: R.werr[k] || 0 })).filter((x) => x.n);
    paintChips();
    loadBoard();
    return h(
      'div.screen.ty-screen.ty-done',
      h('div.ty-top', h('button.ty-icbtn', { type: 'button', 'aria-label': 'Orqaga', onclick: () => go('games') }, ti('back')), h('div.ty-title', h('b', 'Natija'), h('span', R.mode === 'mine' ? 'Bilmagan so‘zlaringiz' : 'Bugungi 25 so‘z')), h('span')),
      h(
        'div.ty-big',
        h('div', h('span', 'wpm'), h('b', Math.round(R.wpm))),
        h('div', h('span', 'aniqlik'), h('b', `${R.acc}%`))
      ),
      h('div.ty-mini', h('div', h('span', 'vaqt'), h('b', `${(R.ms / 1000).toFixed(1)} s`)), h('div', h('span', 'xato harf'), h('b', R.errs)), h('div', h('span', '타/분'), h('b', R.cpm))),
      chart(R.curve, R.wpm),
      R.best && R.wpm > R.best ? h('p.ty-pb', `Bugungi shaxsiy rekord! Oldingisi: ${Math.round(R.best)} WPM`) : null,
      wrong.length ? h('div.ty-wrong', h('b', 'Xato qilingan so‘zlar'), h('div', wrong.map((x) => h('span', h('b', { lang: 'ko' }, x.w), h('s', `${x.n} ta xato`), h('em', x.uz))))) : null,
      sendBtn,
      rankLine,
      h('button.btn.btn-ghost.btn-block', { onclick: () => go('type') }, ti('redo'), 'Yana urinish'),
      h('div.ty-sec', h('h2', 'Tez yozish reytingi'), h('span', 'eng yaxshi WPM')),
      chips,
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
      h('div.who', h('b', it.name || 'Siz', it.isMe ? ' (siz)' : ''), it.acc != null ? h('small.muted', `aniqlik ${it.acc}%`) : null),
      h('span.pts', Math.round(it.wpm), h('small', 'WPM'))
    );
  }

  // Tezlik grafigi: har bir so‘zdagi tezlik va o‘rtacha chiziq
  function chart(curve, avg) {
    const W = 320;
    const H = 110;
    const P = 6;
    const max = Math.max(10, ...curve, avg) * 1.15;
    const x = (k) => P + (k * (W - 2 * P)) / Math.max(1, curve.length - 1);
    const y = (v) => H - P - (v / max) * (H - 2 * P);
    const pts = curve.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const ns = 'http://www.w3.org/2000/svg';
    const el = (tag, at) => {
      const e = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
      return e;
    };
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ty-chart', role: 'img', 'aria-label': `Tezlik grafigi: o‘rtacha ${Math.round(avg)} WPM` });
    svg.append(
      el('line', { x1: P, x2: W - P, y1: y(avg), y2: y(avg), class: 'avg' }),
      el('polygon', { points: `${x(0)},${H - P} ${pts} ${x(curve.length - 1)},${H - P}`, class: 'area' }),
      el('polyline', { points: pts, class: 'line' })
    );
    return h('div.ty-chart-box', h('div.ty-chart-head', h('span', 'Tezlik o‘zgarishi'), h('span', `o‘rtacha ${Math.round(avg)} WPM`)), svg, h('div.ty-chart-ax', h('span', '1-so‘z'), h('span', `${N}-so‘z`)));
  }

  // Mock bosh sahifasidagi blok: shu haftaning eng tez 3 tasi (ism bilan) va eng sekin 3 tasi (ismsiz)
  function podium() {
    const topEl = h('div.tp-col', h('div.skeleton'), h('div.skeleton'));
    const botEl = h('div.tp-col', h('div.skeleton'), h('div.skeleton'));
    const meEl = h('p.tp-me');
    const line = (it, named) =>
      h(
        'div.tp-row',
        { class: it.isMe ? 'me' : '' },
        h('span.tp-rk', it.rank),
        named ? avatar(it, 30) : h('span.tp-anon', ti('kb')),
        h('b.tp-name', named ? it.name : it.isMe ? 'Siz' : 'Ishtirokchi'),
        h('span.tp-wpm', Math.round(it.wpm), h('small', 'WPM'))
      );
    api('/type/podium?period=week')
      .then((d) => {
        put(topEl, d.top.length ? d.top.map((x) => line(x, true)) : h('p.tp-empty', 'Bu hafta hali hech kim yo‘q — birinchi bo‘ling!'));
        put(botEl, d.bottom.length ? d.bottom.map((x) => line(x, false)) : h('p.tp-empty', 'Kamida 4 kishi qatnashganda chiqadi'));
        put(meEl, d.me ? ['Sizning o‘rningiz: ', h('b', `${d.me.rank}-o‘rin`), ` / ${d.total} · ${Math.round(d.me.wpm)} WPM`] : 'Siz bu hafta hali yozmadingiz.');
      })
      .catch(() => put(topEl, h('p.tp-empty', 'Reytingni yuklab bo‘lmadi')));
    return h(
      'section.tp-box',
      h('div.tp-head', h('div', h('span.tp-kick', ti('kb'), 'Tez yozish · shu hafta'), h('h2', 'Kim eng tez yozadi?')), h('button.tp-go', { onclick: () => go('type') }, 'Boshlash')),
      h('div.tp-grid', h('div', h('h3.tp-h.up', 'Eng tez 3 talik'), topEl), h('div', h('h3.tp-h.down', 'Eng sekin 3 talik'), botEl)),
      meEl
    );
  }

  const SCREENS = new Set(['type', 'typeDone']);
  function back() {
    go('games');
  }
  function leave(next) {
    if (next === 'type' || next === 'typeDone') return;
    stopTick();
  }
  return { SCREENS, back, leave, podium };
}
