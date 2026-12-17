// palli — «Tingla–Yoz–Gapir»: o‘zimiz ElevenLabs’da yaratgan audio darslar.
// Tingla — jumlani eshitasiz; Yoz — eshitganingizni koreyscha yozasiz; Gapir — o‘zingiz aytasiz.
// Har bir jumlaning ovozi alohida fayl (/api/audio/<xesh>), shuning uchun so‘z kesilmaydi va aralashmaydi.
// O‘z ovozini yozib tinglash — hammaga bepul; AI talaffuz bahosi — faqat Palli Pro.

const VI = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>',
  talk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  ear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 010 6"/></svg>',
};
const LEVELS = ['초급', '중급', '고급'];
const STEPS = [
  ['eshit', 'Tingla', 'ear'],
  ['yoz', 'Yoz', 'pen'],
  ['gapir', 'Gapir', 'talk'],
];

// Faqat hangul va raqamlar: bo‘sh joy va tinish belgilari baholashga ta’sir qilmaydi
const normKo = (s) => String(s || '').normalize('NFC').replace(/[^가-힣0-9]/g, '');

// Ikki qatorning eng uzun umumiy qismi: qaysi harflar mos kelganini belgilaydi
function lcsMarks(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const ma = new Array(m).fill(false);
  const mb = new Array(n).fill(false);
  let i = m;
  let j = n;
  while (i && j) {
    if (a[i - 1] === b[j - 1]) {
      ma[i - 1] = mb[j - 1] = true;
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return { len: dp[m][n], ma, mb };
}

// Yozilgan javobni tekshirish: foiz va har bir harfning to‘g‘ri/xatoligi
function checkWriting(target, input) {
  const T = [...target];
  const U = [...input];
  const ti = T.map((c, k) => (normKo(c) ? k : -1)).filter((k) => k >= 0);
  const ui = U.map((c, k) => (normKo(c) ? k : -1)).filter((k) => k >= 0);
  const r = lcsMarks(ti.map((k) => T[k]), ui.map((k) => U[k]));
  const tOk = new Array(T.length).fill(true);
  const uOk = new Array(U.length).fill(true);
  ti.forEach((k, x) => (tOk[k] = r.ma[x]));
  ui.forEach((k, x) => (uOk[k] = r.mb[x]));
  const pct = ti.length ? Math.round((100 * r.len) / Math.max(ti.length, ui.length)) : 0;
  return { pct, T, U, tOk, uOk };
}

const blobToB64 = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(new Error('Yozuvni o‘qib bo‘lmadi'));
    r.readAsDataURL(blob);
  });

export function installListen(c) {
  const { h, api, go, Screens, state, toast, haptic, bottomNav, writeTabs, relogin, kb } = c;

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

  const vi = (name, cls = '') => {
    const s = h(`span.vd-ic${cls ? '.' + cls : ''}`, { 'aria-hidden': 'true' });
    s.innerHTML = VI[name];
    return s;
  };
  const put = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
  const fail = (e) => {
    if (e?.status === 401) return relogin();
    toast(e?.message || 'Xatolik yuz berdi');
  };

  let LIST = null; // oxirgi yuklangan ro‘yxat
  let FILTER = 'all';
  let P = null; // joriy mashg‘ulot

  /* ---------------- darslar ro‘yxati ---------------- */
  Screens.listen = () => {
    localStorage.setItem('palli.writeTab', 'listen');
    const list = h('div.vd-list', h('div.vd-skel'), h('div.vd-skel'), h('div.vd-skel'));
    const chips = h('div.vd-chips', { role: 'tablist' });
    const note = h('div.vd-note');

    const paint = () => {
      const d = LIST;
      const prog = d.progress || {};
      const lv = LEVELS.filter((l) => d.items.some((v) => v.level === l));
      const opts = [['all', 'Hammasi'], ...lv.map((l) => [l, l]), ['todo', 'Tugatilmagan']];
      put(
        chips,
        opts.map(([k, t]) =>
          h('button', { type: 'button', role: 'tab', 'aria-selected': String(FILTER === k), class: `${FILTER === k ? 'on' : ''}${LEVELS.includes(k) ? ' ko' : ''}`, onclick: () => { FILTER = k; paint(); } }, t)
        )
      );
      const items = d.items.filter((v) => FILTER === 'all' || (FILTER === 'todo' ? !prog[v.id]?.finished : v.level === FILTER));
      put(
        list,
        items.length
          ? items.map((v) => {
              const p = prog[v.id] || { pos: 0, finished: false };
              const pct = p.finished ? 100 : v.count ? Math.round((p.pos / v.count) * 100) : 0;
              return h(
                'button.vd-item',
                { type: 'button', onclick: () => open(v.id) },
                h(
                  'span.vd-thumb.ls-cover',
                  { class: `lv-${LEVELS.indexOf(v.level) + 1}` },
                  h('b', { lang: 'ko' }, v.title_ko || v.level),
                  h('span.ls-cover-ic', vi(v.dialog ? 'talk' : 'ear')),
                  pct ? h('i', { class: p.finished ? 'done' : '', style: { width: `${pct}%` } }) : null
                ),
                h(
                  'span.vd-item-main',
                  h('b', v.title),
                  h('span', h('span.ko', v.level), ` · ${v.count} ta jumla · ${v.dialog ? 'dialog' : 'hikoya'}`),
                  h('em', { class: p.finished ? 'done' : p.pos ? 'go' : '' }, p.finished ? 'Tugatildi ✓' : p.pos ? `${p.pos} / ${v.count} jumla` : 'Yangi')
                )
              );
            })
          : h('div.empty', d.items.length ? 'Bu bo‘limda dars yo‘q.' : 'Darslar tez orada qo‘shiladi. Hozircha «So‘z yozish» bilan mashq qiling.')
      );
      put(
        note,
        vi('lock'),
        h('span', d.pro ? ['Sizda ', h('b', 'Palli Pro'), ' — cheklovsiz darslar, har bir jumlada AI talaffuzingizni baholaydi.'] : ['Har oy 2 ta dars bepul, AI talaffuz bahosi bilan. Cheklovsiz — ', h('b', 'Palli Pro'), ' tarifida.'])
      );
    };

    api('/lessons')
      .then((d) => {
        LIST = d;
        if (state.screen === 'listen') paint();
      })
      .catch((e) => {
        fail(e);
        put(list, h('div.empty', 'Darslarni yuklab bo‘lmadi'));
      });
    if (LIST) queueMicrotask(paint);

    return h(
      'div.screen.with-nav.vd-home',
      h('div.hd-head', h('div.hd-head-row', h('h1', 'Yozish'))),
      writeTabs('listen'),
      h('div.vd-intro', h('h2', 'Tingla — Yoz — Gapir'), h('p', 'Har bir dars jumlama-jumla: avval eshitasiz, keyin yozasiz, keyin o‘zingiz aytasiz.')),
      chips,
      list,
      note,
      bottomNav('write')
    );
  };

  /* ---------------- mashg‘ulot ---------------- */
  async function open(id, only = null) {
    if (P?.loading) return;
    P = { loading: true };
    if (only == null && !(await freeGate('listen'))) return (P = null);
    go('listenPlay');
    try {
      const d = await api(`/lesson?id=${id}`);
      const v = d.lesson;
      if (!v.lines.length) throw new Error('Bu darsda hali jumla yo‘q');
      const order = only || v.lines.map((_, k) => k);
      const start = only ? 0 : d.progress.finished || d.progress.pos >= v.lines.length ? 0 : d.progress.pos;
      P = { v, pro: true, order, k: start, step: 'eshit', rate: 1, played: false, res: {}, practice: !!only };
      if (state.screen === 'listenPlay') renderPlay();
    } catch (e) {
      P = null;
      fail(e);
      go('listen');
    }
  }

  const line = () => P.v.lines[P.order[P.k]];
  const lineIdx = () => P.order[P.k];
  const R = {}; // ekran elementlari
  const au = new Audio(); // joriy jumla ovozi
  au.preload = 'auto';
  const pre = new Audio(); // keyingi jumlani oldindan yuklash
  pre.preload = 'auto';
  let rec = null; // { mr, stream, chunks }
  let myUrl = null;
  const srcOf = (l) => (l?.a ? `/api/audio/${l.a}` : '');

  function stopPlayer() {
    au.pause();
    R.wave?.classList.remove('on');
    R.big?.classList.remove('on');
  }
  function releaseMic() {
    try {
      rec?.mr?.state === 'recording' && rec.mr.stop();
    } catch {
      /* e’tiborsiz */
    }
    rec?.stream?.getTracks().forEach((t) => t.stop());
    rec = null;
  }

  au.onplaying = () => {
    R.wave?.classList.add('on');
    R.big?.classList.add('on');
  };
  au.onpause = () => {
    R.wave?.classList.remove('on');
    R.big?.classList.remove('on');
  };
  au.onended = () => {
    if (P?.v && !P.played) {
      P.played = true;
      renderStep();
    }
  };
  au.onerror = () => {
    if (au.getAttribute('src')) toast('Ovozni yuklab bo‘lmadi. Internetni tekshirib, qayta bosing.');
  };

  // Joriy jumlani boshidan o‘ynatadi
  function playLine() {
    const l = line();
    const src = srcOf(l);
    if (!src) return toast('Bu jumlaning ovozi hali tayyor emas');
    if (au.getAttribute('src') !== src) au.src = src;
    au.currentTime = 0;
    au.playbackRate = P.rate;
    au.play().catch(() => toast('Ovozni yoqish uchun yana bir bor bosing'));
    const nx = P.v.lines[P.order[P.k + 1]];
    if (nx?.a && pre.getAttribute('src') !== srcOf(nx)) pre.src = srcOf(nx);
  }

  Screens.listenPlay = () => {
    const pos = h('div.vd-sub');
    const ttl = h('div.vd-ttl');
    const bar = h('i');
    R.who = h('div.ls-who');
    R.wave = h('div.vd-wave', { 'aria-hidden': 'true' }, [14, 26, 18, 32, 22, 28, 12, 24, 16, 30, 20].map((x) => h('i', { style: { height: `${x}px` } })));
    R.big = h('button.ls-big', { type: 'button', 'aria-label': 'Jumlani tinglash', onclick: () => playLine() }, vi('play'));
    R.hint = h('span.ls-hint');
    R.steps = h('div.vd-steps');
    R.body = h('div.vd-body');
    R.foot = h('div.vd-foot');
    R.pos = pos;
    R.ttl = ttl;
    R.bar = bar;
    const view = h(
      'div.screen.vd-play',
      h('div.vd-top', h('button.vd-close', { 'aria-label': 'Chiqish', onclick: () => go('listen') }, vi('x')), h('div.vd-top-txt', ttl, pos)),
      h('div.vd-prog', bar),
      h(
        'div.vd-grid',
        h('div.vd-left', h('div.ls-card', R.who, R.wave, R.big, R.hint)),
        h('div.vd-right', R.steps, R.body, R.foot)
      )
    );
    bindKeys();
    if (P && !P.loading) queueMicrotask(renderPlay);
    return view;
  };

  function renderPlay() {
    if (state.screen !== 'listenPlay' || !P?.v) return;
    R.ttl.textContent = P.v.title_ko ? `${P.v.title} · ${P.v.title_ko}` : P.v.title;
    P.step = 'eshit';
    P.played = false;
    renderStep();
    const l = line();
    if (l?.a) au.src = srcOf(l);
  }

  // So‘zlovchi kartochkasi: kim gapiryapti (matn ko‘rsatilmaydi — javob ochilib qolmasin)
  function paintCard() {
    const l = line();
    const names = P.v.speakers || {};
    const many = Object.keys(names).length > 1;
    const sp = l.sp || 'A';
    put(R.who, h(`span.ls-av.sp-${sp}`, (names[sp] || sp).slice(0, 1)), h('span', h('b', { lang: 'ko' }, names[sp] || sp), h('small', many ? 'gapiryapti' : 'hikoya qiladi')));
    R.hint.textContent = P.played ? `${P.k + 1}-jumla · qayta tinglash uchun bosing` : `${P.k + 1}-jumla · tinglash uchun bosing`;
  }

  function header() {
    const n = P.order.length;
    R.pos.textContent = `${P.practice ? 'Takrorlash · ' : ''}${P.k + 1}-jumla / ${n} · ${P.v.level}`;
    R.bar.style.width = `${(P.k / n) * 100}%`;
    put(
      R.steps,
      STEPS.map(([k, t, ic], x) => {
        const cur = STEPS.findIndex((s) => s[0] === P.step);
        const can = x !== cur && (x === 0 || P.played);
        return h(
          'button',
          { type: 'button', class: x === cur ? 'on' : x < cur ? 'done' : '', disabled: !can && x !== cur, 'aria-current': x === cur ? 'step' : null, onclick: () => { if (can) { P.step = k; renderStep(); } } },
          vi(x < cur ? 'ok' : ic),
          t
        );
      })
    );
  }

  function renderStep() {
    if (state.screen !== 'listenPlay') return;
    header();
    paintCard();
    if (P.step === 'eshit') return stepKor();
    if (P.step === 'yoz') return stepYoz();
    return stepGapir();
  }

  const rateBtn = () =>
    h('button.vd-ghost', { onclick: (e) => { P.rate = P.rate === 1 ? 0.75 : 1; e.currentTarget.lastChild.textContent = P.rate === 1 ? 'Sekinroq · 0.75×' : 'Oddiy tezlik · 1×'; playLine(); } }, vi('slow'), h('span', P.rate === 1 ? 'Sekinroq · 0.75×' : 'Oddiy tezlik · 1×'));
  const replayBtn = (t = 'Yana tinglash') => h('button.vd-ghost', { onclick: playLine }, vi('replay'), h('span', t));

  function stepKor() {
    put(
      R.body,
      h(
        'div.vd-center',
        P.played ? h('b', 'Yana tinglashingiz mumkin') : h('b', 'Diqqat bilan tinglang'),
        h('span', P.played ? 'Tayyor bo‘lsangiz — eshitganingizni yozing' : 'Matn ko‘rsatilmaydi: avval quloq bilan ushlab oling')
      )
    );
    put(
      R.foot,
      P.played ? h('div.vd-two', replayBtn(), rateBtn()) : null,
      P.played
        ? h('button.btn.btn-rose.btn-block.vd-main', { onclick: () => { P.step = 'yoz'; renderStep(); } }, 'Yozishga o‘tish', vi('arrow'))
        : h('button.btn.btn-rose.btn-block.vd-main', { onclick: playLine }, vi('play'), 'Jumlani tinglash')
    );
  }

  function stepYoz() {
    const l = line();
    const input = h('textarea.vd-input', { lang: 'ko', rows: 2, placeholder: '여기에 쓰세요…', 'aria-label': 'Eshitganingizni koreyscha yozing', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const out = h('div');
    const check = (skip) => {
      const val = skip ? '' : input.value.trim();
      if (!skip && !normKo(val)) {
        toast('Koreyscha yozing yoki «Javobni ko‘rsatish»ni bosing');
        return input.focus();
      }
      const r = checkWriting(l.ko, val);
      const key = lineIdx();
      P.res[key] = { ...(P.res[key] || {}), write: skip ? null : r.pct };
      haptic(skip ? 'tap' : r.pct >= 80 ? 'success' : 'error');
      input.disabled = true;
      kbBox.hidden = true;
      kbBtn.hidden = true;
      put(
        out,
        h(
          'div.vd-answer',
          h('div.vd-answer-top', h('b', 'To‘g‘ri javob'), skip ? null : h('b', { class: r.pct >= 80 ? 'good' : r.pct >= 50 ? 'mid' : 'bad' }, `${r.pct}% to‘g‘ri`)),
          h('div.vd-answer-ko', { lang: 'ko' }, r.T.map((ch, k) => (r.tOk[k] || skip ? ch : h('mark', ch)))),
          l.uz ? h('div.vd-answer-uz', l.uz) : null,
          !skip && r.pct < 100 ? h('div.vd-answer-you', 'Siz yozdingiz: ', h('span', { lang: 'ko' }, r.U.map((ch, k) => (r.uOk[k] ? ch : h('mark', ch))))) : null
        )
      );
      put(R.foot, h('div.vd-two', replayBtn(), rateBtn()), h('button.btn.btn-rose.btn-block.vd-main', { onclick: () => { P.step = 'gapir'; renderStep(); } }, 'Gapirishga o‘tish', vi('arrow')));
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        if (!input.disabled) check(e.shiftKey);
      }
    });
    // Ekrandagi koreyscha klaviatura (telefonda koreys klaviaturasi bo‘lmasa)
    const kbBox = h('div.vd-kb', { hidden: true });
    let jam = [];
    let base = '';
    let shift = false;
    const composeAll = () => jam.join('').split(' ').map((w) => (w ? kb.compose([...w]) : '')).join(' ');
    const paintKb = () => {
      input.value = base + composeAll();
      put(
        kbBox,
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
                  onclick: () => {
                    if (k === '⇧') shift = !shift;
                    else if (k === '⌫') {
                      if (jam.length) jam.pop();
                      else base = [...base].slice(0, -1).join('');
                    } else {
                      jam.push(lab);
                      shift = false;
                    }
                    haptic('tap');
                    paintKb();
                  },
                },
                lab
              );
            })
          )
        ),
        h('div.vd-kr', h('button.vd-key.space', { type: 'button', onclick: () => { jam.push(' '); paintKb(); } }, 'bo‘sh joy'), h('button.vd-key.fn.ok', { type: 'button', onclick: () => check(false) }, 'Tekshirish'))
      );
    };
    const setKb = (on) => {
      localStorage.setItem('palli.vdKb', on ? '1' : '0');
      kbBox.hidden = !on;
      input.readOnly = on;
      input.setAttribute('inputmode', on ? 'none' : 'text');
      kbBtn.lastChild.textContent = on ? 'Telefon klaviaturasi' : 'Koreys klaviaturasi';
      if (on) {
        base = input.value;
        jam = [];
        input.blur();
        paintKb();
      }
    };
    const kbBtn = h('button.vd-kbtn', { type: 'button', onclick: () => setKb(kbBox.hidden) }, vi('pen'), h('span', 'Koreys klaviaturasi'));
    put(R.body, h('div.vd-lrow', h('label.vd-label', 'Eshitganingizni koreyscha yozing'), kbBtn), input, kbBox, out);
    if (localStorage.getItem('palli.vdKb') === '1') setKb(true);
    put(
      R.foot,
      h('div.vd-two', replayBtn(), rateBtn()),
      h('button.btn.btn-rose.btn-block.vd-main', { onclick: () => check(false) }, 'Tekshirish', vi('arrow')),
      h('button.btn.btn-text.vd-skip', { onclick: () => check(true) }, 'Yozish qiyinmi? Javobni ko‘rsatish')
    );
    if (matchMedia('(pointer: fine)').matches && kbBox.hidden) setTimeout(() => input.focus(), 50);
  }

  function stepGapir() {
    const l = line();
    const result = h('div.vd-result');
    const micBtn = h('button.vd-mic', { 'aria-label': 'Yozib olishni boshlash' }, vi('mic'));
    const micTxt = h('span.vd-mic-txt', 'Bosing, gapiring, yana bosing');
    const mine = h('button.vd-ghost', { disabled: true, onclick: () => myUrl && new Audio(myUrl).play().catch(() => toast('Yozuvni o‘ynatib bo‘lmadi')) }, vi('ear'), h('span', 'Mening ovozim'));

    const send = async (blob) => {
      put(result, h('div.vd-score.wait', h('span.spin'), h('span', 'AI tinglayapti…')));
      try {
        const audio = await blobToB64(blob);
        const r = await api('/lesson/speak', { method: 'POST', body: { id: P.v.id, i: lineIdx(), audio } });
        const key = lineIdx();
        P.res[key] = { ...(P.res[key] || {}), speak: Math.max(P.res[key]?.speak ?? 0, r.score) };
        haptic(r.score >= 70 ? 'success' : 'tap');
        const tone = r.score >= 80 ? 'good' : r.score >= 55 ? 'mid' : 'bad';
        put(
          result,
          h(
            'div.vd-score',
            h('div.vd-score-row', h('span.vd-ring', { class: tone }, r.score), h('div', h('b', r.score >= 80 ? 'Juda yaxshi!' : r.score >= 55 ? 'Yomon emas — yana urinib ko‘ring' : 'Yana bir bor ayting'), h('span', 'Talaffuz bahosi · AI tekshirdi'))),
            h('div.vd-words', { lang: 'ko' }, r.words.map((w) => h('span', { class: w.ok ? 'ok' : 'miss' }, w.w))),
            h('div.vd-heard', h('span', 'AI eshitgani:'), r.heard ? h('b', { lang: 'ko' }, r.heard) : h('em', 'hech narsa eshitilmadi — mikrofonga yaqinroq, balandroq ayting')),
            r.words.some((w) => !w.ok) ? h('span.vd-hint', 'Sariq so‘zlarni AI aniq eshitmadi — ularni aniqroq ayting') : null
          )
        );
        R.foot.scrollIntoView({ behavior: 'smooth', block: 'end' });
      } catch (e) {
        put(result);
        fail(e);
      }
    };

    const startRec = async () => {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast('Bu qurilmada ovoz yozib bo‘lmaydi. Keyingi jumlaga o‘tishingiz mumkin.');
      try {
        stopPlayer();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        rec = { mr, stream, chunks: [], t0: Date.now() };
        mr.ondataavailable = (e) => e.data.size && rec?.chunks.push(e.data);
        mr.onstop = () => {
          const chunks = rec?.chunks || [];
          const short = Date.now() - (rec?.t0 || 0) < 600;
          stream.getTracks().forEach((t) => t.stop());
          rec = null;
          micBtn.classList.remove('on');
          micBtn.setAttribute('aria-label', 'Yozib olishni boshlash');
          micBtn.firstChild.innerHTML = VI.mic;
          micTxt.textContent = 'Qayta yozish uchun yana bosing';
          if (!chunks.length || short) return toast('Juda qisqa. Bosing, jumlani ayting, keyin yana bosing.');
          const blob = new Blob(chunks, { type: chunks[0].type || mr.mimeType || 'audio/webm' });
          if (myUrl) URL.revokeObjectURL(myUrl);
          myUrl = URL.createObjectURL(blob);
          mine.disabled = false;
          if (P.pro) send(blob);
        };
        mr.start();
        micBtn.classList.add('on');
        micBtn.setAttribute('aria-label', 'Yozib olishni to‘xtatish');
        micBtn.firstChild.innerHTML = VI.stop;
        micTxt.textContent = 'Gapiring… tugatgach yana bosing';
        haptic('tap');
        setTimeout(() => rec?.mr === mr && mr.state === 'recording' && mr.stop(), 25000);
      } catch {
        toast('Mikrofonga ruxsat bering: brauzer yoki Telegram sozlamalarida mikrofonni yoqing.');
      }
    };
    micBtn.onclick = () => (rec?.mr?.state === 'recording' ? rec.mr.stop() : startRec());

    put(
      R.body,
      h('div.vd-say', h('span', 'Endi jumlani ovoz chiqarib ayting'), h('div.vd-say-ko', { lang: 'ko' }, l.ko), l.uz ? h('div.vd-say-uz', l.uz) : null),
      result,
      h('div.vd-micbox', micBtn, micTxt, h('div.vd-two', mine, replayBtn('Asl jumla'))),
      P.pro
        ? null
        : h('div.vd-lock', vi('lock'), h('span', 'AI talaffuzni baholashi — Palli Pro’da'), h('button', { onclick: () => go('pay') }, 'Ochish'))
    );
    const last = P.k >= P.order.length - 1;
    put(R.foot, h('button.btn.btn-rose.btn-block.vd-main', { onclick: next }, last ? 'Natijani ko‘rish' : 'Keyingi jumla', vi('arrow')));
  }

  function next() {
    releaseMic();
    if (myUrl) URL.revokeObjectURL(myUrl);
    myUrl = null;
    const done = P.k + 1;
    if (!P.practice) api('/lesson/progress', { method: 'POST', body: { id: P.v.id, pos: P.order[P.k] + 1 } }).catch(() => {});
    if (done >= P.order.length) return finish();
    P.k = done;
    P.step = 'eshit';
    P.played = false;
    renderStep();
    playLine();
  }

  function finish() {
    stopPlayer();
    if (LIST) {
      LIST.progress = LIST.progress || {};
      if (!P.practice) LIST.progress[P.v.id] = { pos: P.v.lines.length, finished: true };
    }
    go('listenDone');
  }

  Screens.listenDone = () => {
    if (!P?.v) return Screens.listen();
    const vals = Object.entries(P.res);
    const w = vals.map(([, r]) => r.write).filter((x) => x != null);
    const s = vals.map(([, r]) => r.speak).filter((x) => x != null);
    const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    const hard = vals
      .map(([k, r]) => ({ k: Number(k), score: Math.min(r.write ?? 100, r.speak ?? 100) }))
      .filter((x) => x.score < 80)
      .sort((a, b) => a.score - b.score);
    const items = LIST?.items || [];
    const at = items.findIndex((v) => v.id === P.v.id);
    const nextV = items.slice(at + 1).find((v) => !LIST.progress?.[v.id]?.finished) || items.find((v) => v.id !== P.v.id && !LIST.progress?.[v.id]?.finished);
    const tile = (val, label, cls = '') => h('div', h('b', { class: cls }, val ?? '—'), h('span', label));
    return h(
      'div.screen.vd-done',
      h('div.vd-top', h('button.vd-close', { 'aria-label': 'Chiqish', onclick: () => go('listen') }, vi('x'))),
      h('div.vd-done-head', h('h1', P.practice ? 'Takrorlash tugadi!' : 'Dars tugadi!'), h('p', `${P.v.title} · ${P.order.length} ta jumla`)),
      h('div.vd-tiles', tile(P.order.length, 'jumla'), tile(avg(w) != null ? `${avg(w)}%` : null, 'yozish aniqligi', 'good'), tile(avg(s), P.pro ? 'talaffuz' : 'talaffuz · Pro', 'gold')),
      hard.length
        ? [
            h('h2.vd-h2', 'Qiyin bo‘lgan jumlalar'),
            h('div.vd-hard', hard.slice(0, 8).map((x) => h('div', h('div', h('b', { lang: 'ko' }, P.v.lines[x.k].ko), h('span', P.v.lines[x.k].uz || '')), h('em', `${x.score}%`)))),
          ]
        : h('p.vd-praise', 'Barcha jumlalarni yaxshi bajardingiz. Barakalla!'),
      h(
        'div.vd-done-btns',
        nextV ? h('button.btn.btn-rose.btn-block', { onclick: () => open(nextV.id) }, `Keyingi dars: ${nextV.title}`) : h('button.btn.btn-rose.btn-block', { onclick: () => go('listen') }, 'Darslar ro‘yxati'),
        hard.length ? h('button.btn.btn-ghost.btn-block', { onclick: () => open(P.v.id, hard.map((x) => x.k).sort((a, b) => a - b)) }, 'Qiyin jumlalarni qayta ishlash') : null
      )
    );
  };

  // Kompyuterda: R — yana tinglash (yozish maydonidan tashqarida)
  function onKey(e) {
    if (state.screen !== 'listenPlay' || !P?.v || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('textarea, input')) return;
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      playLine();
    }
  }
  let keysOn = false;
  function bindKeys() {
    if (keysOn) return;
    keysOn = true;
    document.addEventListener('keydown', onKey);
  }

  const SCREENS = new Set(['listen', 'listenPlay', 'listenDone']);
  function back() {
    if (state.screen === 'listen') return go('hand');
    go('listen');
  }
  function leave(next) {
    if (next === 'listenPlay') return;
    stopPlayer();
    releaseMic();
    if (keysOn) {
      document.removeEventListener('keydown', onKey);
      keysOn = false;
    }
  }
  return { SCREENS, back, leave };
}
