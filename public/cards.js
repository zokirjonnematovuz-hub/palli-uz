// palli — «So‘z kartochkalari»: barcha so‘zlar osondan qiyinga.
// Kartani bossangiz aylanadi (tarjimasi). Chapga surish — «Bilmayman», o‘ngga — «Bilaman».
// Rejimlar: new — hali ko‘rilmaganlar, bad — bilmaydiganlarni takrorlash, good — biladiganlarni tekshirish.

const CI = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>',
  snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 010 6"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0114-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 01-14 5.3L4 15"/><path d="M4 20v-5h5"/></svg>',
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="7" y="3" width="13" height="16" rx="2.5"/><path d="M4 7v11a3 3 0 003 3h9"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const KIND = { v: 'Fe’l', a: 'Sifat', n: 'Ot' };
const SWIPE_PX = 96; // shundan uzoq surilsa — qoziqqa tushadi

export function installCards(c) {
  const { h, api, go, Screens, state, toast, haptic, Sound, relogin } = c;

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

  const ci = (name, cls = '') => {
    const s = h(`span.cd-ic${cls ? '.' + cls : ''}`, { 'aria-hidden': 'true' });
    s.innerHTML = CI[name];
    return s;
  };
  // null/false bolalarni tashlab, elementni yangilaydi
  const put = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
  const fail = (e) => {
    if (e?.status === 401) return relogin();
    toast(e?.message || 'Xatolik yuz berdi');
  };

  // Oxirgi ma’lum sonlar (kirish blokida darhol ko‘rsatish uchun)
  let COUNTS = null;
  let D = null; // joriy mashg‘ulot
  let from = 'home'; // qayerdan kelgan: «So‘z» yoki «O‘yinlar»

  /* ---------------- «So‘z» bo‘limidagi kirish bloki ---------------- */
  function block() {
    const num = (cls, label) => {
      const b = h('b', '—');
      return [b, h(`button.cd-stat.${cls}`, { type: 'button' }, b, h('span', label))];
    };
    const [gB, gEl] = num('good', 'bilaman');
    const [bB, bEl] = num('bad', 'bilmayman');
    const [nB, nEl] = num('new', 'ko‘rilmagan');
    const mark = () => (from = state.screen === 'games' ? 'games' : 'home');
    gEl.onclick = () => { mark(); go('cardsList', { tab: 'good' }); };
    bEl.onclick = () => { mark(); go('cardsList', { tab: 'bad' }); };
    nEl.onclick = () => start('new');
    const barG = h('i.g');
    const barB = h('i.b');
    const mainBtn = h('button.btn.btn-rose.btn-block.cd-main', { onclick: () => start('new') }, h('span.spin'));
    const badBtn = h('button.btn.cd-sub.bad', { onclick: () => start('bad'), disabled: true }, 'Bilmaganlarni takrorlash');
    const goodBtn = h('button.btn.cd-sub.good', { onclick: () => start('good'), disabled: true }, 'Bilganlarni tekshirish');

    const paint = (r) => {
      const { total, good, bad } = r.counts;
      COUNTS = r.counts;
      gB.textContent = good;
      bB.textContent = bad;
      nB.textContent = total - good - bad;
      barG.style.width = `${(good / total) * 100}%`;
      barB.style.width = `${(bad / total) * 100}%`;
      const seen = good + bad;
      put(mainBtn, 
        r.next ? (seen ? `Davom etish · ${r.next}-so‘zdan` : 'Kartochkalarni boshlash') : 'Hammasi ko‘rildi — ro‘yxat',
        ci('arrow')
      );
      mainBtn.onclick = r.next ? () => start('new') : () => go('cardsList', { tab: bad ? 'bad' : 'good' });
      badBtn.textContent = `Bilmaganlarni takrorlash · ${bad}`;
      goodBtn.textContent = `Bilganlarni tekshirish · ${good}`;
      badBtn.disabled = !bad;
      goodBtn.disabled = !good;
    };
    api('/cards?mode=new&limit=0').then(paint).catch((e) => {
      if (e?.status === 401) return relogin();
      put(mainBtn, 'Kartochkalarni ochish', ci('arrow'));
    });

    return h(
      'section.cd-block',
      h('div.cd-block-head', ci('cards', 'gold'), h('div', h('b', 'So‘z kartochkalari'), h('span', `Barcha ${state.config?.levels?.reduce((s, l) => s + l.words, 0) || ''} ta so‘z · osondan qiyinga`))),
      h('div.cd-bar', { 'aria-hidden': 'true' }, barG, barB),
      h('div.cd-stats', gEl, bEl, nEl),
      mainBtn,
      h('div.cd-subs', badBtn, goodBtn)
    );
  }

  /* ---------------- mashg‘ulot ---------------- */
  let starting = false;
  async function start(mode) {
    if (D?.loading || starting) return;
    starting = true;
    const ok = await freeGate('cards');
    starting = false;
    if (!ok) return;
    from = state.screen === 'games' || state.screen === 'cardsList' && from === 'games' ? 'games' : state.screen === 'home' ? 'home' : from;
    D = { mode, items: [], i: 0, hist: [], loading: true, counts: COUNTS, flipped: false, done: 0, learned: 0, ended: false };
    go('cards');
    try {
      const r = await api(`/cards?mode=${mode}&limit=${mode === 'new' ? 60 : 3000}`);
      D.items = r.items;
      D.counts = COUNTS = r.counts;
      D.size = mode === 'new' ? r.counts.total : r.items.length;
      D.loading = false;
      if (state.screen === 'cards') render();
    } catch (e) {
      D.loading = false;
      fail(e);
      go(from);
    }
  }

  // «Yangi» rejimda navbat tugashiga yaqin yana so‘zlar olinadi
  async function topUp() {
    if (D.mode !== 'new' || D.fetching || D.exhausted || D.items.length - D.i > 15) return;
    D.fetching = true;
    const known = new Set(D.items.map((w) => w.id));
    const skip = D.items.slice(Math.max(0, D.i - 40)).map((w) => w.id).join(',');
    try {
      const r = await api(`/cards?mode=new&limit=60&skip=${skip}`);
      const add = r.items.filter((w) => !known.has(w.id));
      if (!add.length) D.exhausted = true;
      D.items.push(...add);
      if (state.screen === 'cards' && R && !R.card) render();
    } catch {
      /* keyingi safar yana urinadi */
    } finally {
      D.fetching = false;
    }
  }

  const cur = () => D?.items[D.i];
  const prevKnown = (w) => (D.mode === 'new' ? null : D.mode === 'good');

  function setCounts(from, to) {
    const k = (v) => (v === true ? 'good' : v === false ? 'bad' : null);
    if (k(from)) D.counts[k(from)]--;
    if (k(to)) D.counts[k(to)]++;
  }

  function mark(known) {
    const w = cur();
    if (!w || D.anim) return;
    const before = prevKnown(w);
    D.hist.push({ w, before, after: known });
    if (D.hist.length > 50) D.hist.shift();
    setCounts(before, known);
    D.done++;
    if (D.mode === 'bad' && known) D.learned++;
    if (D.mode === 'good' && !known) D.learned++;
    if (before !== known) api('/cards/mark', { method: 'POST', body: { id: w.id, known } }).catch(fail);
    haptic(known ? 'success' : 'tap');
    D.i++;
    D.flipped = false;
    topUp();
  }

  function undo() {
    if (D.anim) return;
    const last = D.hist.pop();
    if (!last) return;
    setCounts(last.after, last.before);
    D.done = Math.max(0, D.done - 1);
    if ((D.mode === 'bad' && last.after) || (D.mode === 'good' && !last.after)) D.learned--;
    if (last.before !== last.after) api('/cards/mark', { method: 'POST', body: { id: last.w.id, known: last.before } }).catch(fail);
    D.i = Math.max(0, D.i - 1);
    D.items[D.i] = last.w;
    D.flipped = false;
    haptic('tap');
    render(last.after ? 1 : -1);
  }

  /* ---------------- ekran ---------------- */
  let R = null; // joriy ekran elementlari

  function pileChip(kind) {
    const n = h('b', '');
    const el = h(
      `div.cd-pile.${kind}`,
      kind === 'bad' ? [h('span.dot', ci('x')), 'Bilmayman · ', n] : ['Bilaman · ', n, h('span.dot', ci('ok'))]
    );
    return [el, n];
  }

  Screens.cards = () => {
    const [badChip, badN] = pileChip('bad');
    const [goodChip, goodN] = pileChip('good');
    const pos = h('span');
    const lvl = h('span.cd-lvl');
    const fill = h('i');
    const stage = h('div.cd-stage');
    const hint = h('div.cd-hint');
    const undoBtn = h('button.cd-act.undo', { 'aria-label': 'Oldingi kartani qaytarish', onclick: undo }, ci('undo'));
    const actions = h(
      'div.cd-actions',
      h('button.cd-act.bad', { 'aria-label': 'Bilmayman', onclick: () => fling(-1) }, ci('x')),
      undoBtn,
      h('button.cd-act.good', { 'aria-label': 'Bilaman', onclick: () => fling(1) }, ci('ok'))
    );
    R = { badN, goodN, pos, lvl, fill, stage, hint, undoBtn, actions };
    const view = h(
      'div.screen.cd-screen',
      h(
        'div.cd-top',
        h('button.cd-close', { 'aria-label': 'Chiqish', onclick: () => go(from) }, ci('x')),
        h('div.cd-prog', h('div.cd-prog-row', pos, lvl), h('div.cd-prog-bar', fill))
      ),
      h('div.cd-piles', badChip, goodChip),
      stage,
      actions,
      hint
    );
    bindKeys();
    if (D && !D.loading) queueMicrotask(() => render());
    else stage.append(h('div.cd-wait', h('span.spin')));
    return view;
  };

  function header() {
    const c2 = D.counts || { total: 0, good: 0, bad: 0 };
    R.badN.textContent = c2.bad;
    R.goodN.textContent = c2.good;
    const w = cur();
    let a;
    let b;
    if (D.mode === 'new') {
      a = Math.min(c2.good + c2.bad + 1, c2.total);
      b = c2.total;
    } else {
      a = Math.min(D.i + 1, D.size);
      b = D.size;
    }
    R.pos.textContent = D.mode === 'new' ? `${a} / ${b}` : `${D.mode === 'bad' ? 'Takrorlash' : 'Tekshirish'} · ${a} / ${b}`;
    R.lvl.textContent = w?.diff || '';
    R.fill.style.width = `${b ? Math.max(1.5, ((a - (w ? 1 : 0)) / b) * 100) : 0}%`;
    R.undoBtn.disabled = !D.hist.length;
  }

  function cardEl(w) {
    const snd = () => h('button.cd-snd', { type: 'button', 'aria-label': 'Eshitish', onclick: (e) => { e.stopPropagation(); Sound.play(w.id, w.ko); } }, ci('snd'));
    const kind = KIND[w.kind] || 'So‘z';
    const front = h(
      'div.cd-face.front',
      h('div.cd-face-top', h('span', kind, ' · ', h('span.ko', w.diff)), snd()),
      h('div.cd-ko', { lang: 'ko', class: w.ko.length > 5 ? 'long' : '' }, w.ko),
      h('div.cd-tip', ci('flip'), 'Tarjimasini ko‘rish uchun bosing')
    );
    const back = h(
      'div.cd-face.back',
      h('div.cd-face-top', h('span', kind, ' · tarjima'), snd()),
      h('div.cd-mid', h('div.cd-ko-sm', { lang: 'ko' }, w.ko), h('i.cd-line'), h('div.cd-uz', { class: w.uz.length > 22 ? 'long' : '' }, w.uz)),
      h('div.cd-tip', ci('flip'), 'Yana bosing — koreyschasi')
    );
    const stampOk = h('div.cd-stamp.ok', 'BILAMAN');
    const stampNo = h('div.cd-stamp.no', 'BILMAYMAN');
    const flipper = h('div.cd-flip', front, back);
    const card = h(
      'div.cd-card',
      { role: 'button', tabindex: '0', 'aria-label': `${w.ko}. Tarjimasini ko‘rish uchun bosing` },
      flipper,
      stampOk,
      stampNo
    );
    card._w = w;
    card._st = { ok: stampOk, no: stampNo };
    bindDrag(card);
    return card;
  }

  function render(from = 0) {
    if (!R || state.screen !== 'cards') return;
    header();
    const w = cur();
    if (!w) {
      if (D.mode === 'new' && !D.exhausted && D.fetching) {
        put(R.stage, h('div.cd-wait', h('span.spin')));
        return;
      }
      return finish();
    }
    D.ended = false;
    R.actions.hidden = false;
    R.hint.textContent = matchMedia('(pointer: fine)').matches
      ? 'Bo‘sh joy — aylantirish · ← bilmayman · → bilaman · Z — qaytarish'
      : 'Chapga suring — bilmayman · O‘ngga suring — bilaman';
    const card = cardEl(w);
    if (from) {
      card.style.transition = 'none';
      card.style.transform = `translateX(${from * 120}%) rotate(${from * 18}deg)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { card.style.transition = ''; card.style.transform = ''; }));
    }
    const next = D.items[D.i + 1];
    put(R.stage, h('div.cd-under.u2'), next ? h('div.cd-under.u1') : null, card);
    R.card = card;
  }

  function finish() {
    D.ended = true;
    R.actions.hidden = true;
    R.hint.textContent = '';
    R.card = null;
    const c2 = D.counts;
    let title;
    let text;
    if (D.mode === 'new') {
      title = 'Barcha so‘zlar ko‘rildi! 🎉';
      text = `Bilaman — ${c2.good} ta, bilmayman — ${c2.bad} ta. Endi bilmaganlaringizni takrorlang.`;
    } else if (D.mode === 'bad') {
      title = 'Takrorlash tugadi';
      text = D.learned ? `${D.learned} ta so‘z «Bilaman» qoziqiga o‘tdi. Qolganlari: ${c2.bad} ta.` : 'Bu safar yangi so‘z o‘tmadi — yana bir marta takrorlab ko‘ring.';
    } else {
      title = 'Tekshirish tugadi';
      text = D.learned ? `${D.learned} ta so‘z «Bilmayman» qoziqiga qaytdi — ularni takrorlang.` : 'Barcha so‘zlarni hali ham bilasiz. Barakalla!';
    }
    put(R.stage, 
      h(
        'div.cd-end',
        h('h2', title),
        h('p', text),
        c2.bad ? h('button.btn.btn-rose.btn-block', { onclick: () => start('bad') }, `Bilmaganlarni takrorlash · ${c2.bad}`) : null,
        D.mode !== 'new' && c2.total > c2.good + c2.bad ? h(`button.btn.btn-block.${c2.bad ? 'btn-ghost' : 'btn-rose'}`, { onclick: () => start('new') }, 'Yangi so‘zlarni davom ettirish') : null,
        h('button.btn.btn-ghost.btn-block', { onclick: () => go('cardsList', { tab: c2.bad ? 'bad' : 'good' }) }, 'Mening so‘zlarim'),
        D.hist.length ? h('button.btn.btn-text', { onclick: undo }, 'Oxirgi kartani qaytarish') : null
      )
    );
  }

  function flip() {
    const card = R?.card;
    if (!card || D.anim) return;
    D.flipped = !D.flipped;
    card.classList.toggle('flipped', D.flipped);
    card.setAttribute('aria-label', D.flipped ? `${card._w.uz}. Koreyschasini ko‘rish uchun bosing` : `${card._w.ko}. Tarjimasini ko‘rish uchun bosing`);
  }

  // dir: -1 — bilmayman (chapga), 1 — bilaman (o‘ngga)
  function fling(dir) {
    const card = R?.card;
    if (!card || D.anim) return;
    D.anim = true;
    card.classList.add('out');
    card._st[dir > 0 ? 'ok' : 'no'].style.opacity = 1;
    card.style.transform = `translateX(${dir * (innerWidth * 0.7 + 260)}px) rotate(${dir * 24}deg)`;
    setTimeout(() => {
      D.anim = false;
      mark(dir > 0);
      render();
    }, 260);
  }

  function bindDrag(card) {
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let dx = 0;
    let drag = false;
    let down = false;
    card.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || e.target.closest('button') || D.anim) return;
      down = true;
      drag = false;
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = performance.now();
      dx = 0;
      card.setPointerCapture?.(e.pointerId);
    });
    card.addEventListener('pointermove', (e) => {
      if (!down) return;
      dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        drag = true;
        card.classList.add('drag');
      }
      if (!drag) return;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 16}deg)`;
      const p = Math.min(1, Math.abs(dx) / SWIPE_PX);
      card._st.ok.style.opacity = dx > 0 ? p : 0;
      card._st.no.style.opacity = dx < 0 ? p : 0;
    });
    const end = () => {
      if (!down) return;
      down = false;
      card.classList.remove('drag');
      if (!drag) return flip();
      const v = Math.abs(dx) / Math.max(1, performance.now() - t0);
      if (Math.abs(dx) > SWIPE_PX || (v > 0.6 && Math.abs(dx) > 40)) return fling(dx > 0 ? 1 : -1);
      card.style.transform = '';
      card._st.ok.style.opacity = 0;
      card._st.no.style.opacity = 0;
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', () => {
      dx = 0;
      drag = true;
      end();
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        flip();
      }
    });
  }

  function onKey(e) {
    if (state.screen !== 'cards' || e.altKey || e.ctrlKey || e.metaKey || D?.loading) return;
    if (e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowLeft') fling(-1);
    else if (e.key === 'ArrowRight') fling(1);
    else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') flip();
    else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') undo();
    else return;
    e.preventDefault();
  }
  let keysOn = false;
  function bindKeys() {
    if (keysOn) return;
    keysOn = true;
    document.addEventListener('keydown', onKey);
  }

  /* ---------------- «Mening so‘zlarim» ---------------- */
  Screens.cardsList = ({ tab = 'bad' } = {}) => {
    const list = h('div.cd-list', h('div.cd-wait', h('span.spin')));
    const cta = h('div.cd-list-cta');
    const tabs = h('div.cd-tabs', { role: 'tablist' });
    let items = [];
    let shown = 150;

    const paintTabs = () => {
      const c2 = COUNTS || { good: 0, bad: 0 };
      put(tabs, 
        h('button', { role: 'tab', 'aria-selected': String(tab === 'bad'), class: tab === 'bad' ? 'on bad' : '', onclick: () => switchTab('bad') }, `Bilmayman · ${c2.bad}`),
        h('button', { role: 'tab', 'aria-selected': String(tab === 'good'), class: tab === 'good' ? 'on good' : '', onclick: () => switchTab('good') }, `Bilaman · ${c2.good}`)
      );
    };
    const move = (w, row) => {
      const known = tab === 'bad';
      api('/cards/mark', { method: 'POST', body: { id: w.id, known } }).catch(fail);
      if (COUNTS) {
        COUNTS[known ? 'good' : 'bad']++;
        COUNTS[known ? 'bad' : 'good']--;
      }
      items = items.filter((x) => x !== w);
      row.classList.add('gone');
      haptic('tap');
      setTimeout(paint, 180);
    };
    const paint = () => {
      paintTabs();
      if (!items.length) {
        put(list, h('div.empty', tab === 'bad' ? 'Bilmaydigan so‘zlar yo‘q. Kartochkalarda chapga surgan so‘zlaringiz shu yerga tushadi.' : 'Hali biladigan so‘z belgilanmagan. Kartochkalarda o‘ngga surgan so‘zlaringiz shu yerga tushadi.'));
        put(cta, h('button.btn.btn-rose.btn-block', { onclick: () => start('new') }, 'Kartochkalarni ochish'));
        return;
      }
      put(list, 
        ...items.slice(0, shown).map((w) => {
          const row = h(
            'div.cd-row',
            h('button.cd-row-snd', { 'aria-label': `${w.ko} — eshitish`, onclick: () => Sound.play(w.id, w.ko) }, h('b', { lang: 'ko' }, w.ko)),
            h('span', w.uz)
          );
          row.append(
            h(
              `button.cd-move.${tab === 'bad' ? 'good' : 'bad'}`,
              { 'aria-label': tab === 'bad' ? `${w.ko} — «Bilaman» ga o‘tkazish` : `${w.ko} — «Bilmayman» ga o‘tkazish`, onclick: () => move(w, row) },
              ci(tab === 'bad' ? 'ok' : 'x')
            )
          );
          return row;
        }),
        items.length > shown ? h('button.btn.btn-ghost.btn-block', { onclick: () => { shown += 300; paint(); } }, `Yana ko‘rsatish (${items.length - shown} ta)`) : null
      );
      put(cta, 
        h('button.btn.btn-rose.btn-block', { onclick: () => start(tab) }, `Shu ${items.length} ta so‘zni ${tab === 'bad' ? 'takrorlash' : 'tekshirish'}`, ci('arrow')),
        h('p', tab === 'bad' ? 'Takrorlashda bilsangiz, so‘z «Bilaman» ga o‘tadi' : 'Tekshirishda bilmasangiz, so‘z «Bilmayman» ga qaytadi')
      );
    };
    const load = () => {
      put(list, h('div.cd-wait', h('span.spin')));
      put(cta, );
      api(`/cards?mode=${tab}&limit=3000`)
        .then((r) => {
          COUNTS = r.counts;
          items = r.items;
          shown = 150;
          paint();
        })
        .catch((e) => {
          fail(e);
          put(list, h('div.empty', 'Ro‘yxatni yuklab bo‘lmadi'));
        });
    };
    const switchTab = (t) => {
      if (t === tab) return;
      tab = t;
      paintTabs();
      load();
    };
    paintTabs();
    load();
    return h(
      'div.screen.cd-list-screen',
      h('div.cd-list-top', h('button.cd-close', { 'aria-label': 'Orqaga', onclick: () => go(from) }, ci('back')), h('h1', 'Mening so‘zlarim')),
      tabs,
      list,
      cta
    );
  };

  const SCREENS = new Set(['cards', 'cardsList']);
  function back() {
    go(from);
  }
  function leave(next) {
    if (next !== 'cards' && keysOn) {
      document.removeEventListener('keydown', onKey);
      keysOn = false;
    }
    if (next !== 'cards') R = null;
  }
  return { SCREENS, back, leave, block };
}
