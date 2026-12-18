// palli — admin panel
const $app = document.getElementById('app');
const KEY = 'palli.admin';
let pass = sessionStorage.getItem(KEY) || '';
let tab = sessionStorage.getItem('palli.admin.tab') || 'home';
let data = { users: [], tests: [], payments: [], services: [] };
let summary = null;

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
    else if (k === 'ref') v(el);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const svg = (tag, attrs = {}) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

let tt;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(tt);
  tt = setTimeout(() => el.classList.remove('show'), 3000);
}

async function api(path, opts = {}) {
  const r = await fetch(`/api/admin${path}`, {
    method: opts.method || 'GET',
    headers: { 'x-admin-key': pass, ...(opts.body ? { 'content-type': 'application/json' } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(d.error || `Xatolik (${r.status})`);
    e.status = r.status;
    throw e;
  }
  return d;
}

const fmt = (ts) => (ts ? new Date(ts).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' }) : '—');
const dur = (a, b) => (a && b ? `${Math.round((b - a) / 1000)} s` : '—');
const fmtDay = (ts) => new Date(ts).toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent' });
const handle = (u) => (u.handle ? `${u.platform === 'ig' ? 'IG' : 'TG'} @${u.handle}` : '—');
const som = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
// Yagona tarif — Palli Pro; eski Standart va IBT Pro yozuvlari ham shu nom bilan ko‘rsatiladi
const PLAN = { std: 'Palli Pro', pro: 'Palli Pro', free: 'Bepul', donate: 'Istalgan summa' };
const planOf = (u) => (u.premium_until > Date.now() ? 'pro' : 'free');
const planTag = (u) => {
  const p = planOf(u);
  return p === 'free' ? h('span.tag', 'Bepul') : h('span.tag.ok', `${PLAN[p]} · ${fmtDay(u.premium_until)} gacha`);
};
const botTag = (u) => (!u.has_tg ? h('span.tag', 'Telegram yo‘q') : u.bot_blocked ? h('span.tag.bad', 'bot bloklangan') : h('span.tag.ok', 'xabar yetadi'));

function login(err = '') {
  let input;
  const submit = async (e) => {
    e.preventDefault();
    pass = input.value;
    try {
      await api('/summary');
      sessionStorage.setItem(KEY, pass);
      dashboard();
    } catch (er) {
      login(er.message);
    }
  };
  $app.replaceChildren(
    h(
      'div.screen',
      h(
        'form.login',
        { onsubmit: submit },
        h('img', { src: '/img/logo.png', alt: 'palli' }),
        h('h2', { style: 'margin:0' }, 'Admin panel'),
        h('input.input', { type: 'password', placeholder: 'Parol', ref: (el) => (input = el), autocomplete: 'current-password', required: true }),
        err ? h('div.form-error', err) : null,
        h('button.btn.btn-primary.btn-block', { type: 'submit' }, 'Kirish')
      )
    )
  );
  setTimeout(() => input.focus(), 50);
}

function stat(label, value, sub) {
  return h('div.stat', h('small', label), h('b', value ?? 0), sub ? h('small', sub) : null);
}

const tbl = (heads, rows) => h('div.tbl-wrap', h('table', h('thead', h('tr', heads.map((t) => h('th', t)))), h('tbody', rows)));
const empty = (t) => h('div.empty', t);
const loading = () => h('div.center-pad', h('span.spin'));

function sheet(title, ...kids) {
  const close = () => bg.remove();
  const bg = h(
    'div.sheet-bg.admin-sheet',
    { onclick: (e) => e.target === bg && close() },
    h('div.sheet', h('div.sheet-head', h('h3', title), h('button.small-btn', { onclick: close, 'aria-label': 'Yopish' }, 'Yopish')), ...kids)
  );
  document.body.append(bg);
  return { el: bg, close };
}

/* ================= asosiy ekran ================= */

// Bo'limlar guruhlab: [kalit, nomi, ikonka]
const NAV = [
  ['Asosiy', [['home', 'Statistika', 'chart'], ['activity', 'Faollik', 'clock'], ['payments', 'To‘lovlar', 'card'], ['users', 'Foydalanuvchilar', 'users']]],
  ['Marketing', [['broadcast', 'Xabar yuborish', 'send']]],
  ['Kontent', [['lessons', 'Audio darslar', 'video']]],
  ['Ma’lumotlar', [['tests', 'Testlar', 'list'], ['services', 'Arizalar', 'inbox'], ['log', 'Jurnal', 'clock']]],
  ['Tizim', [['settings', 'Sozlamalar', 'gear']]],
];
const TABS = NAV.flatMap(([, items]) => items);
const NAV_ICON = {
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  card: 'M3 6h18v12H3zM3 10h18M7 15h3',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M22 19v-1a4 4 0 0 0-3-3.8M16 3.2a3.5 3.5 0 0 1 0 6.6',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v7H2v-7z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M18 6 6 18M6 6l12 12',
  refresh: 'M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
};
const navIcon = (k) => {
  const s = svg('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'nav-ic' });
  s.append(svg('path', { d: NAV_ICON[k] }));
  return s;
};

async function dashboard() {
  $app.replaceChildren(h('div.center-screen', h('span.spin')));
  try {
    [summary, data.users, data.tests, data.payments, data.services] = await Promise.all([
      api('/summary'),
      api('/users').then((d) => d.items),
      api('/tests').then((d) => d.items),
      api('/payments?status=all').then((d) => d.items),
      api('/services').then((d) => d.items).catch(() => []),
    ]);
  } catch (e) {
    if (e.status === 401) {
      sessionStorage.removeItem(KEY);
      return login(e.message);
    }
    return $app.replaceChildren(h('div.center-screen', h('div.error-box', h('h2', 'Xatolik'), h('p.muted', e.message), h('button.btn.btn-primary', { onclick: dashboard }, 'Qayta urinish'))));
  }
  const side = h('nav.admin-side', { 'aria-label': 'Bo‘limlar' });
  const drop = h('div.admin-drop', { id: 'admin-drop', role: 'dialog', 'aria-label': 'Bo‘limlar' });
  const shade = h('div.admin-shade', { onclick: () => setMenu(false) });
  const burger = h('button.burger', { type: 'button', 'aria-label': 'Menyuni ochish', 'aria-expanded': 'false', 'aria-controls': 'admin-drop', onclick: () => setMenu(!document.body.classList.contains('menu-open')) }, navIcon('menu'));
  const title = h('b.admin-title');
  const body = h('div.admin-body');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menyuni yopish' : 'Menyuni ochish');
    burger.replaceChildren(navIcon(open ? 'close' : 'menu'));
  }
  // Diqqat: onkeydown false qaytarsa, brauzer bosilgan tugmani bekor qiladi — shuning uchun hech narsa qaytarmaymiz
  document.onkeydown = (e) => {
    if (e.key === 'Escape') setMenu(false);
  };
  const badge = (k) => {
    if (k === 'payments') return data.payments.filter((p) => p.status === 'pending').length;
    if (k === 'services') return data.services.filter((x) => x.status === 'new').length;
    return 0;
  };
  const navList = () =>
    NAV.map(([group, items]) =>
      h(
        'div.nav-group',
        h('small', group),
        items.map(([k, t, ic]) =>
          h(
            'button.nav-item',
            { type: 'button', class: tab === k ? 'on' : '', 'aria-current': tab === k ? 'page' : null, onclick: () => { tab = k; sessionStorage.setItem('palli.admin.tab', k); setMenu(false); paintNav(); paintBody(); window.scrollTo(0, 0); } },
            navIcon(ic),
            h('span', t),
            badge(k) ? h('span.badge', badge(k)) : null
          )
        )
      )
    );
  const paintNav = () => {
    side.replaceChildren(...navList());
    drop.replaceChildren(...navList(), h('div.nav-group.drop-actions', h('button.nav-item', { type: 'button', onclick: () => { setMenu(false); dashboard(); } }, navIcon('refresh'), h('span', 'Yangilash')), h('button.nav-item', { type: 'button', onclick: logout }, navIcon('logout'), h('span', 'Chiqish'))));
    title.textContent = (TABS.find(([k]) => k === tab) || TABS[0])[1];
    const pending = badge('payments') + badge('services');
    burger.classList.toggle('dot', pending > 0);
  };
  const logout = () => { setMenu(false); sessionStorage.removeItem(KEY); pass = ''; login(); };
  const paintBody = () => {
    const f = { home: viewHome, activity: viewActivity, users: viewUsers, payments: viewPayments, broadcast: viewBroadcast, lessons: viewLessons, tests: viewTests, services: viewServices, log: viewLog, settings: viewSettings }[tab] || viewHome;
    body.replaceChildren(f());
  };
  window.__repaint = () => { paintNav(); paintBody(); };
  setMenu(false);
  $app.replaceChildren(
    h(
      'div.admin-layout',
      h(
        'header.admin-top',
        burger,
        h('img.admin-logo', { src: '/img/logo.png', alt: 'palli' }),
        title,
        h('span.grow'),
        h('div.top-actions', h('button.btn.btn-ghost', { style: 'min-height:44px', onclick: dashboard }, navIcon('refresh'), 'Yangilash'), h('button.btn.btn-text', { onclick: logout }, 'Chiqish'))
      ),
      shade,
      drop,
      h('div.admin-main', side, body)
    )
  );
  paintNav();
  paintBody();
}

/* ================= statistika ================= */

function viewHome() {
  const s = summary;
  const lv = Object.fromEntries(s.levels.map((l) => [l.level, l]));
  const charts = h('div', loading());
  let days = 30;
  const load = () => {
    charts.replaceChildren(loading());
    api(`/stats?days=${days}`)
      .then((d) => charts.replaceChildren(statsView(d, (n) => { days = n; load(); })))
      .catch((e) => charts.replaceChildren(empty(e.message)));
  };
  load();
  return h(
    'div.stack',
    h(
      'div.cards',
      stat('Foydalanuvchilar', s.users.users, `${s.users.verified ?? 0} tasi Telegram orqali`),
      stat('Bu hafta faol', s.users.active_week),
      stat('Obunachilar (hozir)', s.payments?.premium ?? 0),
      stat('Tushum (jami)', `${som(s.payments?.revenue)} so‘m`),
      stat('Kutilayotgan to‘lovlar', s.payments?.pending ?? 0),
      stat('Mock imtihonlar', s.mocks?.total, `${s.mocks?.finished ?? 0} yakunlangan · ${s.mocks?.abandoned ?? 0} bekor`),
      stat('So‘z testlari', s.tests.total, `bugun: ${s.tests.today ?? 0} · hafta: ${s.tests.week ?? 0}`),
      stat('TOPIK I o‘rtacha', lv[1]?.avg ?? '—', lv[1] ? `${lv[1].pct}% to‘g‘ri · ${lv[1].n} test` : ''),
      stat('TOPIK II o‘rtacha', lv[2]?.avg ?? '—', lv[2] ? `${lv[2].pct}% to‘g‘ri · ${lv[2].n} test` : '')
    ),
    charts
  );
}

function statsView(d, setDays) {
  const f = d.funnel;
  const pct = (a, b) => (b ? `${Math.round((a * 100) / b)}%` : '—');
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const funnelRow = (label, n, base) =>
    h('div.funnel-row', h('span', label), h('div.funnel-bar', h('i', { style: `width:${base ? Math.max(2, (n * 100) / base) : 0}%` })), h('b', n), h('small', pct(n, base)));
  return h(
    'div.stack',
    h('div.row-between', h('h3.sec-title', `Oxirgi ${d.days} kun`), h('div.chips.small', [7, 30, 90].map((n) => h('button', { class: d.days === n ? 'on' : '', onclick: () => setDays(n) }, `${n} kun`)))),
    h(
      'div.chart-grid',
      barChart('Yangi foydalanuvchilar (kuniga)', d.newUsers, d.start, (v) => `${v} kishi`, `jami ${sum(d.newUsers)}`),
      barChart('Faol foydalanuvchilar (kuniga)', d.active, d.start, (v) => `${v} kishi`, `o‘rtacha ${Math.round(sum(d.active) / d.days)}`),
      barChart('Tushum (kuniga, so‘m)', d.revenue, d.start, (v) => `${som(v)} so‘m`, `jami ${som(sum(d.revenue))} so‘m`),
      barChart('Boshlangan mock imtihonlar (kuniga)', d.mocks, d.start, (v) => `${v} ta`, `jami ${sum(d.mocks)}`)
    ),
    h(
      'div.grid2',
      h(
        'div.panel',
        h('h3.sec-title', 'Foydalanuvchi yo‘li (hamma vaqt)'),
        funnelRow('Ro‘yxatdan o‘tgan', f.users, f.users),
        funnelRow('So‘z testi ishlagan', f.tested, f.users),
        funnelRow('Mock boshlagan', f.mocked, f.users),
        funnelRow('Kamida 1 marta to‘lagan', f.paid, f.users),
        funnelRow('Qayta to‘lagan', f.renewed, f.paid),
        h('p.small-note', `Hozir faol obuna (Palli Pro): ${f.active_paid}. Bot orqali xabar yetadigan: ${f.reachable} / ${f.tg} Telegram foydalanuvchi.`)
      ),
      h(
        'div.panel',
        h('h3.sec-title', 'Oylik tushum'),
        d.monthly.length
          ? tbl(['Oy', 'To‘lovlar', 'Tushum'], d.monthly.map((m) => h('tr', h('td', m.m), h('td.num', m.n), h('td.num', `${som(m.sum)} so‘m`))))
          : empty('Hozircha tasdiqlangan to‘lov yo‘q')
      )
    )
  );
}

// Bitta seriyali ustunli grafik: hover — kun va qiymat
function barChart(title, arr, start, fmtVal, total) {
  const W = 560, H = 150, padB = 20, padT = 8;
  const max = Math.max(1, ...arr);
  const n = arr.length;
  const slot = W / n;
  const bw = Math.max(2, slot - 2);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bars', role: 'img', 'aria-label': `${title}: ${total}` });
  const ih = H - padB - padT;
  [0.5, 1].forEach((g) => s.append(svg('line', { x1: 0, x2: W, y1: padT + ih * (1 - g), y2: padT + ih * (1 - g), class: 'grid' })));
  s.append(svg('line', { x1: 0, x2: W, y1: H - padB, y2: H - padB, class: 'axis' }));
  const tip = h('div.chart-tip');
  const dayTs = (i) => start + i * 86400000 + 12 * 3600000;
  arr.forEach((v, i) => {
    const bh = v ? Math.max(3, (v / max) * ih) : 0;
    if (bh) s.append(svg('rect', { x: i * slot + 1, y: H - padB - bh, width: bw, height: bh + 4, rx: Math.min(4, bw / 2), class: 'bar' }));
    const hit = svg('rect', { x: i * slot, y: 0, width: slot, height: H - padB, class: 'hit' });
    hit.addEventListener('pointerenter', () => {
      tip.textContent = `${fmtDay(dayTs(i))}: ${fmtVal(v)}`;
      tip.style.left = `${((i + 0.5) / n) * 100}%`;
      tip.classList.add('show');
      hit.classList.add('on');
    });
    hit.addEventListener('pointerleave', () => { tip.classList.remove('show'); hit.classList.remove('on'); });
    s.append(hit);
  });
  [0, Math.floor(n / 2), n - 1].forEach((i, k) => {
    const t = svg('text', { x: k === 0 ? 0 : k === 2 ? W : (i + 0.5) * slot, y: H - 4, class: 'lbl', 'text-anchor': k === 0 ? 'start' : k === 2 ? 'end' : 'middle' });
    t.textContent = new Date(dayTs(i)).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit' });
    s.append(t);
  });
  const mx = svg('text', { x: 2, y: padT + 10, class: 'lbl' });
  mx.textContent = `max ${fmtVal(max)}`;
  s.append(mx);
  s.insertBefore(svg('rect', { x: 0, y: H - padB + 0.5, width: W, height: 5, class: 'baseline-cover' }), s.querySelector('.hit'));
  return h('div.panel.chart', h('div.row-between', h('b', title), h('small.muted', total)), h('div.chart-box', s, tip));
}

/* ================= foydalanuvchilar ================= */

function viewUsers() {
  let search, filter = 'all', sort = localStorage.getItem('palli.admin.usersSort') || 'new';
  const slot = h('div');
  const SORTS = {
    new: ['Yangi ro‘yxatdan o‘tganlar', (a, b) => b.id - a.id],
    old: ['Eski ro‘yxatdan o‘tganlar', (a, b) => a.id - b.id],
    seen: ['Oxirgi kirganlar', (a, b) => (b.last_seen || 0) - (a.last_seen || 0)],
    tests: ['Ko‘p test ishlaganlar', (a, b) => b.tests - a.tests || b.id - a.id],
  };
  if (!SORTS[sort]) sort = 'new';
  const sortSel = h('select.input', { style: 'width:auto', onchange: (e) => { sort = e.target.value; localStorage.setItem('palli.admin.usersSort', sort); paint(); } },
    ...Object.entries(SORTS).map(([k, [t]]) => h('option', { value: k, selected: k === sort }, t)));
  const F = { all: 'Hammasi', paid: 'Obunachilar', free: 'Bepul', expiring: '3 kunda tugaydi', nobot: 'Bot bloklagan' };
  const chips = h('div.chips.small');
  const paintChips = () => chips.replaceChildren(...Object.entries(F).map(([k, t]) => h('button', { class: filter === k ? 'on' : '', onclick: () => { filter = k; paintChips(); paint(); } }, t)));
  const match = (u) => {
    const p = planOf(u);
    if (filter === 'paid' && p === 'free') return false;
    if (filter === 'free' && p !== 'free') return false;
    if (filter === 'expiring' && !(p !== 'free' && u.premium_until - Date.now() < 3 * 86400000)) return false;
    if (filter === 'nobot' && !u.bot_blocked) return false;
    const q = (search?.value || '').trim().toLowerCase();
    return !q || `${u.name} ${u.handle || ''} ${u.id}`.toLowerCase().includes(q);
  };
  function paint() {
    const rows = data.users.filter(match).sort(SORTS[sort][1]);
    slot.replaceChildren(
      h('small.muted', `${rows.length} ta foydalanuvchi. Batafsil ma’lumot uchun qatorni bosing.`),
      rows.length
        ? tbl(
            ['#', 'Ism', 'Username', 'Tarif', 'Bot', 'Testlar', 'TOPIK I', 'TOPIK II', 'Ro‘yxatdan o‘tgan', 'Oxirgi kirish'],
            rows.slice(0, 500).map((u) =>
              h(
                'tr.click',
                { onclick: () => openUser(u.id) },
                h('td', u.id),
                h('td', h('b', u.name), u.blocked ? h('span.tag.bad', { style: 'margin-left:6px' }, 'reytingdan yashirilgan') : null),
                h('td', handle(u)),
                h('td', planTag(u)),
                h('td', botTag(u)),
                h('td.num', u.tests),
                h('td.num', u.best1 ?? '—'),
                h('td.num', u.best2 ?? '—'),
                h('td', fmt(u.created_at)),
                h('td', fmt(u.last_seen))
              )
            )
          )
        : empty('Mos foydalanuvchi topilmadi')
    );
  }
  paintChips();
  paint();
  return h(
    'div.stack',
    h('div.toolbar', h('input.input', { placeholder: 'Qidirish: ism, @username yoki ID', ref: (el) => (search = el), oninput: paint }), chips, sortSel, h('span.grow'), h('button.btn.btn-ghost', { onclick: () => exportCsv('users', data.users.filter(match)) }, 'Excel (CSV)')),
    slot
  );
}

async function openUser(id) {
  const box = h('div.stack', loading());
  const sh = sheet('Foydalanuvchi', box);
  const reload = async () => {
    try {
      const d = await api(`/users/${id}`);
      box.replaceChildren(...userCard(d, reload, sh).filter(Boolean));
    } catch (e) {
      box.replaceChildren(empty(e.message));
    }
  };
  reload();
}

const ACTION = {
  pay_approve: 'To‘lov tasdiqlandi',
  pay_reject: 'To‘lov rad etildi',
  plan_grant: 'Tarif berildi',
  plan_revoke: 'Tarif o‘chirildi',
  user_block: 'Reytingdan yashirildi',
  user_unblock: 'Reytingga qaytarildi',
  message: 'Shaxsiy xabar',
  broadcast: 'Ommaviy xabar',
  broadcast_cancel: 'Ommaviy xabar to‘xtatildi',
  promo_create: 'Promokod yaratildi',
  video_save: 'Video qoralamasi saqlandi',
  video_live: 'Video saytga chiqarildi',
  video_delete: 'Video o‘chirildi',
  lesson_save: 'Audio dars qoralamasi saqlandi',
  lesson_live: 'Audio dars saytga chiqarildi',
  lesson_delete: 'Audio dars o‘chirildi',
  promo_on: 'Promokod yoqildi',
  promo_off: 'Promokod o‘chirildi',
  prices: 'Narxlar o‘zgardi',
  reminders: 'Eslatmalar',
  bot_webhook: 'Bot ulandi',
};

function userCard(d, reload, sh) {
  const u = d.user;
  const p = planOf(u);
  let msg, withApp, days;
  const send = async (btn) => {
    const text = msg.value.trim();
    if (text.length < 2) return toast('Xabar matnini yozing');
    btn.disabled = true;
    try {
      await api(`/users/${u.id}/message`, { method: 'POST', body: { text, app: withApp.checked } });
      msg.value = '';
      toast('Xabar yuborildi');
      reload();
    } catch (e) {
      toast(e.message);
    } finally {
      btn.disabled = false;
    }
  };
  const setPlan = async (n) => {
    const nDays = n === 0 ? 0 : Number(days.value);
    if (n !== 0 && !(nDays > 0)) return toast('Kunlar sonini kiriting');
    if (!confirm(n === 0 ? `${u.name}: tarif o‘chirilsinmi?` : `${u.name}: Palli Pro tarifiga ${nDays} kun qo‘shilsinmi?`)) return;
    try {
      await api(`/users/${u.id}/premium`, { method: 'POST', body: { days: nDays } });
      toast('Saqlandi');
      reload();
      refreshUsers();
    } catch (e) {
      toast(e.message);
    }
  };
  const toggleBlock = async () => {
    const next = !u.blocked;
    if (!confirm(next ? `${u.name} reytingdan yashirilsinmi?` : `${u.name} reytingga qaytarilsinmi?`)) return;
    try {
      await api(`/users/${u.id}`, { method: 'POST', body: { blocked: next } });
      toast('Saqlandi');
      reload();
      refreshUsers();
    } catch (e) {
      toast(e.message);
    }
  };
  const canMsg = u.has_tg;
  return [
    h(
      'div.user-head',
      h('div.avatar', (u.name || '?').slice(0, 1).toUpperCase()),
      h('div', h('h2', { style: 'margin:0' }, u.name), h('div.muted', `#${u.id} · ${handle(u)} · ${u.verified ? 'Telegram tasdiqlagan' : 'brauzer'}`), h('div.tags', planTag(u), botTag(u), u.blocked ? h('span.tag.bad', 'reytingdan yashirilgan') : null))
    ),
    h(
      'div.cards.mini',
      stat('Ro‘yxatdan o‘tgan', fmtDay(u.created_at)),
      stat('Oxirgi kirish', fmt(u.last_seen)),
      stat('To‘lovlar', u.paid_months, `${som(d.payments.filter((x) => x.status === 'approved').reduce((a, x) => a + x.amount, 0))} so‘m`),
      stat('Mocklar', d.mocks.length),
      stat('So‘z testlari', d.tests.length),
      stat('AI tahlil', d.ai?.n || 0)
    ),
    h(
      'div.grid2',
      h(
        'div.panel',
        h('h3.sec-title', 'Shaxsiy xabar'),
        canMsg
          ? [
              h('textarea.input', { rows: 4, maxlength: 3500, placeholder: 'Assalomu alaykum! ...', ref: (el) => (msg = el) }),
              h('label.check', h('input', { type: 'checkbox', ref: (el) => (withApp = el) }), ' “palli’ni ochish” tugmasini qo‘shish'),
              u.bot_blocked ? h('p.small-note.bad', 'Oxirgi urinishda xabar yetmagan (bot bloklangan bo‘lishi mumkin).') : null,
              h('button.btn.btn-primary', { onclick: (e) => send(e.currentTarget) }, 'Yuborish'),
            ]
          : h('p.small-note', 'Bu foydalanuvchi Telegram orqali kirmagan, bot unga yoza olmaydi.')
      ),
      h(
        'div.panel',
        h('h3.sec-title', 'Tarif'),
        h('p.small-note', p === 'free' ? 'Hozir bepul foydalanuvchi.' : `${PLAN[p]} — ${fmt(u.premium_until)} gacha.`),
        h(
          'div.inline',
          h('b', 'Palli Pro'),
          h('input.input', { type: 'number', min: 1, max: 366, value: '30', ref: (el) => (days = el), style: 'max-width:90px' }),
          h('span.muted', 'kun')
        ),
        h('div.inline', h('button.btn.btn-primary', { onclick: () => setPlan(1) }, 'Qo‘shish'), p !== 'free' ? h('button.btn.btn-ghost.danger', { onclick: () => setPlan(0) }, 'Tarifni o‘chirish') : null),
        h('hr'),
        h('button.btn.btn-ghost', { onclick: toggleBlock }, u.blocked ? 'Reytingga qaytarish' : 'Reytingdan yashirish')
      )
    ),
    h('h3.sec-title', 'Faollik (oxirgi 30 kun)'),
    d.activity?.length
      ? tbl(['Bo‘lim', 'Ochilgan', 'Vaqt', 'Oxirgi marta'], d.activity.map((x) => h('tr', h('td', x.title), h('td.num', x.visits), h('td.num', actDur(x.ms)), h('td', fmtDay(x.last)))))
      : empty('Ma’lumot yo‘q'),
    h('h3.sec-title', 'To‘lovlar'),
    d.payments.length
      ? tbl(['Vaqt', 'Turi', 'Summa', 'Holat', 'Izoh'], d.payments.map((x) => h('tr', h('td', fmt(x.created_at)), h('td', PLAN[x.plan] || x.plan), h('td.num', `${som(x.amount)} so‘m`), h('td', payTag(x.status)), h('td', x.note || ''))))
      : empty('To‘lov yo‘q'),
    h('h3.sec-title', 'Mock imtihonlar'),
    d.mocks.length
      ? tbl(['Boshlangan', 'To‘plam', 'Rejim', 'Holat', 'Ball', 'Daraja'], d.mocks.map((m) => h('tr', h('td', fmt(m.started_at)), h('td', `${m.set_id}`), h('td', m.mode === 'ibt' ? 'IBT' : 'oddiy'), h('td', m.status === 'finished' ? h('span.tag.ok', 'yakunlangan') : m.status === 'active' ? h('span.tag', 'davom etmoqda') : h('span.tag.bad', 'bekor')), h('td.num', m.total ?? '—'), h('td.num', m.grade ? `${m.grade}급` : '—'))))
      : empty('Mock yo‘q'),
    h('h3.sec-title', 'So‘z testlari'),
    d.tests.length ? tbl(['Vaqt', 'Daraja', 'Ball', 'To‘g‘ri'], d.tests.map((t) => h('tr', h('td', fmt(t.finished_at)), h('td', t.level === 2 ? 'TOPIK II' : 'TOPIK I'), h('td.num', t.score), h('td.num', t.correct)))) : empty('Test yo‘q'),
    h('h3.sec-title', 'Admin harakatlari'),
    d.log.length ? tbl(['Vaqt', 'Harakat', 'Tafsilot'], d.log.map((l) => h('tr', h('td', fmt(l.created_at)), h('td', ACTION[l.action] || l.action), h('td.wrap', l.detail || '')))) : empty('Hozircha yo‘q'),
  ];
}

async function refreshUsers() {
  try {
    data.users = (await api('/users')).items;
    if (tab === 'users') window.__repaint?.();
  } catch {}
}

/* ================= to'lovlar ================= */

const payTag = (s) => ({ pending: h('span.tag', 'kutilmoqda'), approved: h('span.tag.ok', 'tasdiqlangan'), rejected: h('span.tag.bad', 'rad etilgan') }[s] || s);

function viewPayments() {
  let filter = 'pending';
  const slot = h('div');
  const chips = h('div.chips.small');
  const F = { pending: 'Kutilmoqda', approved: 'Tasdiqlangan', rejected: 'Rad etilgan', all: 'Hammasi' };
  const paintChips = () => chips.replaceChildren(...Object.entries(F).map(([k, t]) => h('button', { class: filter === k ? 'on' : '', onclick: () => { filter = k; paintChips(); paint(); } }, t)));
  function paint() {
    const rows = data.payments.filter((p) => filter === 'all' || p.status === filter);
    slot.replaceChildren(
      rows.length
        ? tbl(
            ['Vaqt', 'Ism', 'Username', 'Summa', 'Turi', 'To‘lovlar soni', 'Holat', 'Foydalanuvchi izohi', 'Admin izohi', ''],
            rows.map((p) =>
              h(
                'tr',
                h('td', fmt(p.created_at)),
                h('td', h('button.link-btn', { onclick: () => openUser(p.user_id) }, p.name)),
                h('td', handle(p)),
                h('td.num', `${som(p.amount)} so‘m`),
                h('td', p.plan === 'donate' ? h('span.tag.ok', 'istalgan summa') : 'Palli Pro'),
                h('td.num', p.paid_months),
                h('td', payTag(p.status)),
                h('td', p.comment ? h('div', { style: 'max-width:280px;white-space:pre-wrap;word-break:break-word' }, p.comment) : ''),
                h('td', p.note || ''),
                h(
                  'td',
                  { style: 'display:flex;gap:6px' },
                  h('button.small-btn', { onclick: () => showReceipt(p) }, 'Chek'),
                  p.status === 'pending' ? h('button.small-btn', { style: 'color:var(--ok)', onclick: () => review(p, 'approve') }, 'Tasdiqlash') : null,
                  p.status === 'pending' ? h('button.small-btn.danger', { onclick: () => review(p, 'reject') }, 'Rad etish') : null
                )
              )
            )
          )
        : empty('Bu bo‘limda to‘lov yo‘q')
    );
  }
  paintChips();
  paint();
  return h('div.stack', h('div.toolbar', chips), slot);
}

async function showReceipt(p) {
  try {
    const r = await fetch(`/api/admin/payments/${p.id}/receipt`, { headers: { 'x-admin-key': pass } });
    if (!r.ok) throw new Error('Chek topilmadi');
    const url = URL.createObjectURL(await r.blob());
    sheet(`${p.name} — chek`, h('img', { src: url, alt: 'Chek', style: 'width:100%;border-radius:12px;background:#fff' }));
  } catch (e) {
    toast(e.message);
  }
}

async function review(p, action) {
  let note = '';
  let days;
  if (action === 'approve') {
    if (p.plan === 'donate') {
      // Istalgan summa: necha kun ochilishini admin o‘zi yozadi
      const v = prompt(`${p.name}: ${som(p.amount)} so‘m (istalgan summa).${p.comment ? `\nIzoh: ${p.comment}` : ''}\n\nPalli Pro necha kunga ochilsin? 0 — hech narsa ochilmaydi, faqat rahmat xabari.`, '0');
      if (v === null) return;
      days = Math.floor(Number(String(v).replace(/\D/g, '') || 0));
      if (!(days >= 0 && days <= 3650)) return toast('Kunlar sonini 0 dan 3650 gacha kiriting');
    } else if (!confirm(`${p.name}: ${som(p.amount)} so‘m (Palli Pro) to‘lov tasdiqlansinmi? Tarif 30 kunga ochiladi.`)) return;
  } else {
    note = prompt('Rad etish sababi (foydalanuvchiga yuboriladi):', 'Chek ma’lumotlari mos kelmadi') ?? null;
    if (note === null) return;
  }
  try {
    await api(`/payments/${p.id}`, { method: 'POST', body: { action, note, days } });
    toast(action === 'approve' ? (days ? `Tasdiqlandi — Palli Pro ${days} kunga ochildi` : 'Tasdiqlandi — foydalanuvchiga xabar yuborildi') : 'Rad etildi');
    dashboard();
  } catch (e) {
    toast(e.message);
  }
}

/* ================= ommaviy xabar ================= */

let BC_RUN = null;

function viewBroadcast() {
  const wrap = h('div.stack', loading());
  Promise.all([api('/audiences'), api('/broadcasts')])
    .then(([a, b]) => wrap.replaceChildren(...broadcastView(a.items, b.items).filter(Boolean)))
    .catch((e) => wrap.replaceChildren(empty(e.message)));
  return wrap;
}

function broadcastView(auds, items) {
  let aud, text, kind, btnText, btnUrl, btnRow, urlRow, preview, counter, sendBtn;
  const audLabel = (k) => auds.find((a) => a.key === k);
  const week = items.filter((b) => b.created_at > Date.now() - 7 * 86400000 && b.status !== 'cancelled').length;
  const paintPreview = () => {
    counter.textContent = `${text.value.length} / 3500`;
    const k = kind.value;
    btnRow.hidden = k === 'none';
    urlRow.hidden = k !== 'url';
    preview.replaceChildren(
      h('div.tg-bubble', text.value.trim() || h('span.muted', 'Xabar matni shu yerda ko‘rinadi')),
      ...(k !== 'none' ? [h('div.tg-btn', btnText.value.trim() || (k === 'app' ? 'palli’ni ochish' : 'Ochish'))] : [])
    );
    const a = audLabel(aud.value);
    sendBtn.textContent = `Yuborish · ${a?.n ?? 0} kishiga`;
    sendBtn.disabled = !a?.n;
  };
  const body = () => ({ text: text.value.trim(), audience: aud.value, btnKind: kind.value, btnText: btnText.value.trim(), btnUrl: btnUrl.value.trim() });
  const test = async (b) => {
    b.disabled = true;
    try {
      await api('/broadcasts', { method: 'POST', body: { ...body(), test: true } });
      toast('Sinov xabari admin chatiga yuborildi');
    } catch (e) {
      toast(e.message);
    } finally {
      b.disabled = false;
    }
  };
  const send = async () => {
    const a = audLabel(aud.value);
    if (text.value.trim().length < 2) return toast('Xabar matnini yozing');
    if (!confirm(`“${a.label}” — ${a.n} kishiga xabar yuborilsinmi? Yuborilgan xabarni qaytarib bo‘lmaydi.`)) return;
    sendBtn.disabled = true;
    try {
      const { item } = await api('/broadcasts', { method: 'POST', body: body() });
      toast('Yuborish boshlandi');
      runBroadcast(item);
    } catch (e) {
      toast(e.message);
      sendBtn.disabled = false;
    }
  };
  const active = items.find((b) => b.status === 'sending');
  const out = [
    active ? progressPanel(active) : null,
    h(
      'div.grid2',
      h(
        'div.panel.stack',
        h('h3.sec-title', 'Yangi xabar'),
        h('div.field', h('label', 'Kimga'), h('select.input', { ref: (el) => (aud = el), onchange: paintPreview }, auds.map((a) => h('option', { value: a.key }, `${a.label} — ${a.n} kishi`)))),
        h('div.field', h('label', 'Matn'), h('textarea.input', { rows: 7, maxlength: 3500, ref: (el) => (text = el), oninput: paintPreview, placeholder: 'Hurmatli foydalanuvchi! ...' }), h('small.muted', { ref: (el) => (counter = el) })),
        h(
          'div.field',
          h('label', 'Tugma'),
          h('select.input', { ref: (el) => (kind = el), onchange: paintPreview }, h('option', { value: 'none' }, 'Tugmasiz'), h('option', { value: 'app' }, 'palli ilovasini ochish'), h('option', { value: 'url' }, 'Havola (masalan, Instagram)'))
        ),
        h('div.field', { ref: (el) => (btnRow = el) }, h('label', 'Tugma matni'), h('input.input', { maxlength: 40, ref: (el) => (btnText = el), oninput: paintPreview, placeholder: 'Mock’ni ochish' })),
        h('div.field', { ref: (el) => (urlRow = el) }, h('label', 'Havola'), h('input.input', { ref: (el) => (btnUrl = el), placeholder: 'https://instagram.com/palli.uz' })),
        h('div.inline', h('button.btn.btn-ghost', { onclick: (e) => test(e.currentTarget) }, 'Menga sinov yuborish'), h('button.btn.btn-primary', { ref: (el) => (sendBtn = el), onclick: send }, 'Yuborish'))
      ),
      h(
        'div.panel.stack',
        h('h3.sec-title', 'Ko‘rinishi'),
        h('div.tg-preview', { ref: (el) => (preview = el) }),
        h('div.mk-note', week >= 2 ? h('b.bad', `Bu hafta ${week} ta xabar yuborilgan. `) : null, 'Haftasiga 1–2 tadan ko‘p xabar yubormaslikni maslahat beramiz: tez-tez kelgan xabarlar sabab foydalanuvchilar botni bloklaydi.'),
        h('p.small-note', 'Xabar faqat Telegram orqali kirgan va botni bloklamagan foydalanuvchilarga yetadi. Botni bloklaganlar avtomatik belgilanadi va keyingi xabarlarga kiritilmaydi.')
      )
    ),
    h('h3.sec-title', 'Yuborilgan xabarlar'),
    items.length
      ? tbl(
          ['Vaqt', 'Kimga', 'Matn', 'Yetdi', 'Yetmadi', 'Holat'],
          items.map((b) =>
            h('tr', h('td', fmt(b.created_at)), h('td', b.audienceLabel), h('td.wrap', b.text.length > 120 ? b.text.slice(0, 120) + '…' : b.text), h('td.num', `${b.sent} / ${b.total}`), h('td.num', b.failed), h('td', b.status === 'done' ? h('span.tag.ok', 'tugadi') : b.status === 'sending' ? h('span.tag', 'yuborilmoqda') : h('span.tag.bad', 'to‘xtatilgan')))
          )
        )
      : empty('Hozircha ommaviy xabar yuborilmagan'),
  ];
  setTimeout(paintPreview);
  if (active && !BC_RUN) setTimeout(() => runBroadcast(active), 300);
  return out;
}

function progressPanel(b) {
  const done = b.sent + b.failed;
  const p = b.total ? Math.min(100, Math.round((done * 100) / b.total)) : 100;
  return h(
    'div.panel.bc-progress',
    { id: 'bc-progress' },
    h('div.row-between', h('b', `Yuborilmoqda: ${b.audienceLabel || ''}`), h('span.muted', `${done} / ${b.total} · ${p}%`)),
    h('div.progress', h('i', { style: `width:${p}%` })),
    h('div.row-between', h('small.muted', `Yetdi: ${b.sent} · yetmadi: ${b.failed}. Sahifani yopsangiz ham, yuborish fon rejimida davom etadi.`), h('button.small-btn.danger', { onclick: () => cancelBroadcast(b) }, 'To‘xtatish'))
  );
}

async function runBroadcast(b) {
  if (BC_RUN) return;
  BC_RUN = b.id;
  try {
    let cur = b;
    while (cur.status === 'sending' && BC_RUN === b.id) {
      const { item } = await api(`/broadcasts/${cur.id}/step`, { method: 'POST' });
      cur = { ...item, audienceLabel: b.audienceLabel };
      const el = document.getElementById('bc-progress');
      if (el) el.replaceWith(progressPanel(cur));
    }
    if (cur.status === 'done') toast(`Xabar yuborildi: ${cur.sent} kishiga yetdi`);
  } catch (e) {
    toast(e.message);
  } finally {
    BC_RUN = null;
    if (tab === 'broadcast') window.__repaint?.();
  }
}

async function cancelBroadcast(b) {
  if (!confirm('Yuborish to‘xtatilsinmi? Yuborilgan xabarlar qaytarilmaydi.')) return;
  BC_RUN = null;
  try {
    await api(`/broadcasts/${b.id}/cancel`, { method: 'POST' });
    toast('To‘xtatildi');
    window.__repaint?.();
  } catch (e) {
    toast(e.message);
  }
}

/* ================= «Tingla–Yoz–Gapir»: audio darslar ================= */

const SPK = ['A', 'B', 'C'];
const voicedOf = (lines) => lines.filter((l) => l.a).length;
const keepStatus = (V) => (V.status === 'live' && !V.lines.some((l) => l.ko && !l.a) ? 'live' : 'draft');
const blobB64 = (file) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(new Error('Faylni o‘qib bo‘lmadi'));
    r.readAsDataURL(file);
  });
let admAudio = null;
function playHash(a) {
  admAudio?.pause();
  admAudio = new Audio(`/api/audio/${a}`);
  admAudio.play().catch(() => toast('Ovozni o‘ynatib bo‘lmadi'));
}

function viewLessons() {
  const wrap = h('div.stack', loading());
  const load = () =>
    api('/lessons')
      .then((d) => wrap.replaceChildren(...lessonList(d, load, (v) => wrap.replaceChildren(lessonEditor(v, d, load)))))
      .catch((e) => wrap.replaceChildren(empty(e.message)));
  load();
  return wrap;
}

function lessonList(d, reload, edit) {
  const del = async (v) => {
    if (!confirm(`«${v.title}» darsi o‘chirilsinmi? Ovozlari va foydalanuvchilarning shu darsdagi progressi ham o‘chadi.`)) return;
    try {
      await api(`/lessons/${v.id}/delete`, { method: 'POST' });
      toast('Dars o‘chirildi');
      reload();
    } catch (e) {
      toast(e.message);
    }
  };
  return [
    h(
      'div.panel.stack',
      h('div.inline', h('h3.sec-title', { style: 'flex:1' }, 'Tingla–Yoz–Gapir darslari'), h('button.btn.btn-primary', { onclick: () => edit(null) }, '+ Yangi dars')),
      h('p.small-note', 'Mavzu bo‘yicha jumlalarni yozasiz, har biriga so‘zlovchini tanlaysiz va «Ovozlarni yaratish»ni bosasiz — ElevenLabs har bir jumlani alohida ovozlaydi. Foydalanuvchi jumlani tinglaydi, yozadi va aytadi.'),
      d.tts ? null : h('div.ls-adm-warn', 'ElevenLabs kaliti (ELEVENLABS_API_KEY) hali sozlanmagan — ovoz yaratib bo‘lmaydi. Hozircha har bir jumlaga o‘zingiz audio fayl yuklashingiz mumkin.')
    ),
    d.items.length
      ? tbl(
          ['Tartib', 'Nomi', 'Daraja', 'Jumlalar', 'Ovoz', 'Holat', 'Yangilangan', ''],
          d.items.map((v) =>
            h(
              'tr',
              h('td.num', v.sort),
              h('td', h('b', v.title), v.title_ko ? h('div.small-note', v.title_ko) : null),
              h('td', v.level),
              h('td.num', v.lines.length),
              h('td', voicedOf(v.lines) === v.lines.length && v.lines.length ? h('span.tag.ok', 'hammasi') : h('span.tag.bad', `${voicedOf(v.lines)} / ${v.lines.length}`)),
              h('td', v.status === 'live' ? h('span.tag.ok', 'saytda') : h('span.tag', 'qoralama')),
              h('td', fmt(v.updated_at)),
              h('td', h('div.inline', h('button.small-btn', { onclick: () => edit(v) }, 'Tahrirlash'), h('button.small-btn.danger', { onclick: () => del(v) }, 'O‘chirish')))
            )
          )
        )
      : empty('Hozircha dars yo‘q. «+ Yangi dars» tugmasi bilan qo‘shing.'),
  ];
}

function lessonEditor(v, d, back) {
  const V = {
    id: v?.id || 0,
    status: v?.status || 'draft',
    lines: (v?.lines || []).map((l) => ({ ...l })),
    speakers: JSON.parse(JSON.stringify(v?.speakers || { A: { name: '지은', voice: d.voices[0]?.id || '' } })),
    busy: false,
  };
  if (!V.lines.length) V.lines.push({ sp: 'A', ko: '', uz: '' });
  let title, titleKo, level, sort, speed, bulk;
  const rowsEl = h('div.vd-adm-rows');
  const spkEl = h('div.stack');
  const genBtn = h('button.btn.btn-primary');
  const genInfo = h('span.small-note');

  // So‘zlovchilar: ism va ElevenLabs ovozi
  const paintSpeakers = () => {
    spkEl.replaceChildren(
      ...SPK.filter((k) => V.speakers[k]).map((k) => {
        const s = V.speakers[k];
        const preset = d.voices.some((x) => x.id === s.voice);
        const custom = h('input.input', { value: preset ? '' : s.voice || '', placeholder: 'voice_id', 'aria-label': `${k} ovoz ID si`, hidden: preset, oninput: (e) => (s.voice = e.target.value.trim()) });
        return h(
          'div.ls-spk',
          h('span.ls-spk-k', k),
          h('input.input', { value: s.name, maxlength: 20, placeholder: 'Ism: 지은', lang: 'ko', 'aria-label': `${k} so‘zlovchi ismi`, oninput: (e) => (s.name = e.target.value) }),
          h(
            'select.input',
            {
              'aria-label': `${k} so‘zlovchi ovozi`,
              onchange: (e) => {
                const val = e.target.value;
                custom.hidden = val !== '_';
                s.voice = val === '_' ? custom.value.trim() : val;
              },
            },
            d.voices.map((x) => h('option', { value: x.id, selected: s.voice === x.id }, x.label)),
            h('option', { value: '_', selected: !preset }, 'Boshqa ovoz (ID)')
          ),
          custom,
          k !== 'A'
            ? h('button.small-btn.danger', { type: 'button', 'aria-label': `${k} so‘zlovchini olib tashlash`, onclick: () => { delete V.speakers[k]; V.lines.forEach((l) => { if (l.sp === k) l.sp = 'A'; }); paintSpeakers(); paintRows(); } }, '✕')
            : h('span')
        );
      }),
      SPK.some((k) => !V.speakers[k])
        ? h('button.btn.btn-ghost', { type: 'button', onclick: () => { const k = SPK.find((x) => !V.speakers[x]); V.speakers[k] = { name: k === 'B' ? '민수' : '수진', voice: d.voices[k === 'B' ? 2 : 1]?.id || '' }; paintSpeakers(); paintRows(); } }, '+ So‘zlovchi qo‘shish (dialog uchun)')
        : null
    );
  };

  const paintGen = () => {
    const miss = V.lines.filter((l) => l.ko && !l.a).length;
    genBtn.textContent = miss ? `Ovozlarni yaratish (${miss} ta)` : 'Hamma jumlaning ovozi bor ✓';
    genBtn.disabled = !miss || V.busy || !d.tts;
    genInfo.textContent = d.tts ? `Ovozli: ${voicedOf(V.lines)} / ${V.lines.length}. Matn yoki ovoz o‘zgarsa, o‘sha jumla qayta ovozlanadi.` : 'ElevenLabs kaliti sozlanmagan — fayl yuklang.';
  };

  const upload = async (i, file) => {
    if (!file) return;
    if (file.size > 900_000) return toast('Fayl 900 KB dan oshmasin');
    try {
      await save(keepStatus(V), true);
      const r = await api(`/lessons/${V.id}/upload`, { method: 'POST', body: { i, audio: await blobB64(file), mime: file.type || 'audio/mpeg' } });
      V.lines[i] = { ...V.lines[i], ...r.line };
      paintRows();
      toast('Fayl yuklandi');
    } catch (e) {
      toast(e.message);
    }
  };

  const paintRows = () => {
    const many = Object.keys(V.speakers).length > 1;
    rowsEl.replaceChildren(
      ...V.lines.map((l, i) => {
        const fileIn = h('input', { type: 'file', accept: 'audio/*', hidden: true, onchange: (e) => upload(i, e.target.files[0]) });
        const txt = (k, ph, ko) =>
          h('input.input', {
            value: l[k] || '',
            placeholder: ph,
            lang: ko ? 'ko' : 'uz',
            'aria-label': `${i + 1}-jumla ${ko ? 'koreyschasi' : 'tarjimasi'}`,
            oninput: (e) => {
              l[k] = e.target.value;
              if (ko && l.a && l.ak !== l[k].replace(/\s+/g, ' ').trim()) {
                l.a = '';
                e.target.closest('.ls-row').querySelector('.ls-st').replaceWith(stTag(l));
                paintGen();
              }
            },
          });
        return h(
          'div.ls-row',
          h('b', i + 1),
          many
            ? h('select.input.ls-sp', { 'aria-label': `${i + 1}-jumla so‘zlovchisi`, onchange: (e) => { l.sp = e.target.value; if (l.a && l.av !== 'up') l.a = ''; paintRows(); } }, Object.entries(V.speakers).map(([k, s]) => h('option', { value: k, selected: (l.sp || 'A') === k }, `${k} · ${s.name}`)))
            : h('span.ls-sp'),
          txt('ko', '저는 가족이 네 명이에요.', true),
          txt('uz', 'Oilamiz to‘rt kishidan iborat.'),
          stTag(l),
          h('button.small-btn', { type: 'button', title: 'O‘z faylingizni yuklash', 'aria-label': `${i + 1}-jumlaga audio fayl yuklash`, onclick: () => fileIn.click() }, '⤒'),
          h('button.small-btn.danger', { type: 'button', 'aria-label': `${i + 1}-jumlani o‘chirish`, onclick: () => { V.lines.splice(i, 1); if (!V.lines.length) V.lines.push({ sp: 'A', ko: '', uz: '' }); paintRows(); } }, '✕'),
          fileIn
        );
      })
    );
    paintGen();
  };
  const stTag = (l) =>
    l.a
      ? h('button.small-btn.ls-st.ok', { type: 'button', title: 'Tinglash', 'aria-label': 'Ovozni tinglash', onclick: () => playHash(l.a) }, '▶')
      : h('span.tag.bad.ls-st', { title: 'Ovoz hali yaratilmagan' }, 'ovoz yo‘q');

  const addBulk = () => {
    const keys = Object.keys(V.speakers);
    const rows = String(bulk.value || '')
      .split('\n')
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) => {
        const m = r.match(/^([ABC])\s*[:：]\s*(.*)$/);
        const sp = m && keys.includes(m[1]) ? m[1] : 'A';
        const [ko, ...uz] = (m ? m[2] : r).split('|');
        return { sp, ko: ko.trim(), uz: uz.join('|').trim() };
      });
    if (!rows.length) return toast('Har qatorga «koreyscha | tarjima» yozing');
    if (V.lines.length === 1 && !V.lines[0].ko && !V.lines[0].uz) V.lines = [];
    V.lines.push(...rows);
    bulk.value = '';
    paintRows();
    toast(`${rows.length} ta jumla qo‘shildi`);
  };

  const body = (status) => ({ id: V.id, title: title.value, title_ko: titleKo.value, level: level.value, sort: Number(sort.value), speed: Number(speed.value), speakers: V.speakers, status, lines: V.lines });
  const save = async (status, quiet) => {
    const r = await api('/lessons', { method: 'POST', body: body(status) });
    V.id = r.id;
    V.status = r.status;
    V.lines = r.lines;
    if (!quiet) {
      paintRows();
      toast(status === 'live' ? 'Dars saytga chiqarildi' : 'Qoralama saqlandi');
    }
    return r;
  };
  const saveBtn = async (status, b) => {
    b.disabled = true;
    try {
      await save(status);
    } catch (e) {
      toast(e.message);
    } finally {
      b.disabled = false;
    }
  };

  // Ovozi yo‘q jumlalarni bittadan ElevenLabs’ga yuboradi
  const generate = async () => {
    if (V.busy) return;
    V.busy = true;
    paintGen();
    let done = 0;
    try {
      await save(keepStatus(V), true);
      paintRows();
      const todo = V.lines.map((l, i) => (l.ko && !l.a ? i : -1)).filter((i) => i >= 0);
      for (const i of todo) {
        genBtn.textContent = `Ovozlanmoqda… ${done + 1} / ${todo.length}`;
        const r = await api(`/lessons/${V.id}/tts`, { method: 'POST', body: { i } });
        V.lines[i] = { ...V.lines[i], ...r.line };
        done++;
        paintRows();
        genBtn.textContent = `Ovozlanmoqda… ${Math.min(done + 1, todo.length)} / ${todo.length}`;
      }
      toast(done ? `${done} ta jumla ovozlandi. Tinglab tekshiring va «Saytga chiqarish»ni bosing.` : 'Ovozlanadigan jumla yo‘q');
    } catch (e) {
      toast(done ? `${done} ta ovozlandi, keyin xato: ${e.message}` : e.message);
    } finally {
      V.busy = false;
      paintRows();
    }
  };
  genBtn.onclick = generate;

  const close = () => {
    admAudio?.pause();
    back();
  };

  paintSpeakers();
  paintRows();
  return h(
    'div.stack.vd-adm',
    h(
      'div.inline',
      h('button.btn.btn-ghost', { onclick: close }, '← Darslar'),
      h('h3.sec-title', { style: 'flex:1' }, v ? 'Darsni tahrirlash' : 'Yangi dars'),
      h('button.btn.btn-ghost', { onclick: (e) => saveBtn('draft', e.currentTarget) }, 'Qoralama'),
      h('button.btn.btn-primary', { onclick: (e) => saveBtn('live', e.currentTarget) }, 'Saytga chiqarish')
    ),
    h(
      'div.grid2.vd-adm-grid',
      h(
        'div.panel.stack',
        h(
          'div.form-grid',
          h('div.field', h('label', 'Nomi (o‘zbekcha)'), h('input.input', { ref: (x) => (title = x), value: v?.title || '', maxlength: 120, placeholder: 'Mening oilam' })),
          h('div.field', h('label', 'Koreyscha nomi'), h('input.input', { ref: (x) => (titleKo = x), value: v?.title_ko || '', maxlength: 60, lang: 'ko', placeholder: '우리 가족' })),
          h('div.field', h('label', 'Daraja'), h('select.input', { ref: (x) => (level = x) }, d.levels.map((l) => h('option', { value: l, selected: (v?.level || d.levels[0]) === l }, l)))),
          h('div.field', h('label', 'Tartib (kichigi yuqorida)'), h('input.input', { type: 'number', ref: (x) => (sort = x), value: String(v?.sort ?? 0) })),
          h(
            'div.field',
            h('label', 'Gapirish tezligi'),
            h(
              'select.input',
              { ref: (x) => (speed = x), onchange: () => { V.lines.forEach((l) => { if (l.av !== 'up') l.a = ''; }); paintRows(); toast('Tezlik o‘zgardi — ovozlarni qayta yarating'); } },
              [
                [0.8, 'Sekin · 0.8×'],
                [0.9, 'Biroz sekin · 0.9× (초급 uchun)'],
                [1, 'Oddiy · 1×'],
                [1.1, 'Tez · 1.1×'],
              ].map(([x, t]) => h('option', { value: String(x), selected: Number(v?.speed ?? 0.9) === x }, t))
            )
          )
        ),
        h('h4.ls-h4', 'So‘zlovchilar'),
        spkEl,
        h('div.vd-adm-help', h('b', 'Qanday ishlaydi'), h('span', '1) Jumlalarni yozing: har qatorda bitta qisqa gap (nuqta yoki vergulgacha). 2) Dialog bo‘lsa, B so‘zlovchini qo‘shing va har jumlaga kim gapirishini tanlang. 3) «Ovozlarni yaratish» — har jumla alohida ovozlanadi. 4) ▶ bilan tinglab tekshiring, keyin «Saytga chiqarish».'), h('span', 'Ovoz yoqmasa: jumlani biroz o‘zgartiring yoki ⤒ bilan o‘zingiz yozgan faylni yuklang.'))
      ),
      h(
        'div.panel.stack',
        h('div.inline', genBtn, genInfo),
        h('div.ls-row.vd-head', h('b', '№'), h('span', 'Kim'), h('span', 'Koreyscha · tarjima pastda'), h('span'), h('span', 'Ovoz'), h('span'), h('span')),
        rowsEl,
        h('button.btn.btn-ghost', { onclick: () => { const last = V.lines.at(-1); const keys = Object.keys(V.speakers); const sp = keys.length > 1 ? keys[(keys.indexOf(last?.sp || 'A') + 1) % keys.length] : 'A'; V.lines.push({ sp, ko: '', uz: '' }); paintRows(); rowsEl.lastChild?.querySelector('input[lang=ko]')?.focus(); } }, '+ Jumla qo‘shish'),
        h('div.field', h('label', 'Ko‘p jumlani birdaniga qo‘shish: har qatorda «koreyscha | tarjima». Dialogda boshiga «A:» yoki «B:» yozing.'), h('textarea.input', { ref: (x) => (bulk = x), placeholder: 'A: 안녕하세요, 뭐 드릴까요? | Assalomu alaykum, nima beray?\nB: 아메리카노 한 잔 주세요. | Bitta amerikano bering.' })),
        h('div.inline', h('button.btn.btn-ghost', { onclick: addBulk }, 'Ro‘yxatga qo‘shish'))
      )
    )
  );
}

/* ================= testlar, arizalar ================= */

function viewTests() {
  let search;
  const slot = h('div');
  const rows = () => {
    const q = (search?.value || '').trim().toLowerCase();
    return data.tests.filter((t) => !q || `${t.name} ${t.handle || ''}`.toLowerCase().includes(q));
  };
  const paint = () =>
    slot.replaceChildren(
      tbl(
        ['Vaqt', 'Ism', 'Username', 'Daraja', 'Ball', 'To‘g‘ri', 'Davomiyligi'],
        rows().slice(0, 500).map((t) => h('tr', h('td', fmt(t.finished_at)), h('td', h('button.link-btn', { onclick: () => openUser(t.user_id) }, t.name)), h('td', handle(t)), h('td', t.level === 2 ? 'TOPIK II' : 'TOPIK I'), h('td.num', t.score), h('td.num', `${t.correct}/20`), h('td.num', dur(t.started_at, t.finished_at))))
      )
    );
  paint();
  return h('div.stack', h('div.toolbar', h('input.input', { placeholder: 'Qidirish: ism yoki @username', ref: (el) => (search = el), oninput: paint }), h('span.grow'), h('button.btn.btn-ghost', { onclick: () => exportCsv('tests', rows()) }, 'Excel (CSV)')), slot);
}

function viewServices() {
  const st = { new: h('span.tag', 'yangi'), contacted: h('span.tag', 'bog‘lanildi'), done: h('span.tag.ok', 'tayyor'), rejected: h('span.tag.bad', 'rad etilgan') };
  const opts = [['new', 'Yangi'], ['contacted', 'Bog‘lanildi'], ['done', 'Tayyor'], ['rejected', 'Rad etish']];
  const rows = data.services;
  async function setService(x, status, sel) {
    let note;
    if (status === 'rejected' || status === 'done' || status === 'contacted') {
      note = prompt('Foydalanuvchiga izoh (ixtiyoriy, Telegram orqali yuboriladi):', x.note || '');
      if (note === null) { sel.value = x.status; return; }
    }
    try {
      await api(`/services/${x.id}`, { method: 'POST', body: { status, note } });
      x.status = status;
      if (note !== undefined) x.note = note || null;
      toast('Saqlandi — foydalanuvchiga xabar yuborildi');
      window.__repaint?.();
    } catch (e) {
      toast(e.message);
      sel.value = x.status;
    }
  }
  return rows.length
    ? tbl(
        ['Vaqt', 'Ism', 'Username', 'Taklif', 'So‘rov', 'Aloqa', 'Izoh', 'Holat', 'Amal'],
        rows.map((x) =>
          h(
            'tr',
            h('td', fmt(x.created_at)),
            h('td', h('button.link-btn', { onclick: () => openUser(x.user_id) }, x.name)),
            h('td', handle(x)),
            h('td', x.offer === 1 ? '1 · sayt' : '2 · funksiya'),
            h('td', x.offer === 1 ? h('b', `${x.subdomain}.palli.uz`) : (x.features || []).join(', ')),
            h('td', x.contact),
            h('td.wrap', x.details || '—', x.note ? h('div', h('small.muted', `Admin: ${x.note}`)) : null),
            h('td', st[x.status] || x.status),
            h('td', h('select.small-btn', { onchange: (e) => setService(x, e.target.value, e.target) }, opts.map(([v, t]) => h('option', { value: v, selected: v === x.status ? '' : null }, t))))
          )
        )
      )
    : empty('Hozircha arizalar yo‘q');
}

/* ================= jurnal ================= */

function viewLog() {
  const wrap = h('div', loading());
  api('/log')
    .then((d) =>
      wrap.replaceChildren(
        d.items.length
          ? tbl(['Vaqt', 'Harakat', 'Foydalanuvchi', 'Tafsilot'], d.items.map((l) => h('tr', h('td', fmt(l.created_at)), h('td', ACTION[l.action] || l.action), h('td', l.user_id ? h('button.link-btn', { onclick: () => openUser(l.user_id) }, l.name || `#${l.user_id}`) : '—'), h('td.wrap', l.detail || ''))))
          : empty('Jurnal hozircha bo‘sh. Bundan keyingi admin harakatlari shu yerda yoziladi.')
      )
    )
    .catch((e) => wrap.replaceChildren(empty(e.message)));
  return wrap;
}

/* ================= faollik: qaysi bo‘limda qancha vaqt ================= */

const SCREEN_NAME = {
  mock: 'Bosh sahifa', mockIntro: 'Qoidalar', mockCheck: 'Ovoz/klaviatura tekshiruvi', exam: 'Imtihon', mockResult: 'Natija', mockAbandoned: 'Bekor qilingan',
  type: 'Yozish', typeDone: 'Natija', hand: 'Xarita', handDo: 'Mashq', handDone: 'Natija', write: 'Bo‘lim', writeTask: 'Topshiriq', writeResult: 'Natija',
  cards: 'Kartochkalar', cardsList: 'Mening so‘zlarim', game: 'Boshlash', gamePlay: 'O‘yin', gameOver: 'Natija', games: 'O‘yinlar ro‘yxati',
  home: 'Daraja tanlash', quiz: 'Test', result: 'Natija', leaderboard: 'Reyting', listen: 'Darslar', listenPlay: 'Dars', listenDone: 'Natija', services: 'Xizmatlar', pay: 'To‘lov',
};
const actDur = (ms) => {
  const m = Math.round((ms || 0) / 60000);
  if (!ms) return '0';
  if (m < 1) return `${Math.max(1, Math.round(ms / 1000))} soniya`;
  if (m < 60) return `${m} daqiqa`;
  return `${Math.floor(m / 60)} soat ${m % 60} daq`;
};

function viewActivity() {
  let days = Number(sessionStorage.getItem('palli.admin.actDays')) || 7;
  const wrap = h('div.stack', loading());
  const load = () => {
    wrap.replaceChildren(loading());
    api(`/activity?days=${days}`)
      .then((d) => wrap.replaceChildren(...activityView(d, (n) => { days = n; sessionStorage.setItem('palli.admin.actDays', n); load(); })))
      .catch((e) => wrap.replaceChildren(empty(e.message)));
  };
  load();
  return wrap;
}

function activityView(d, setDays) {
  const used = d.sections.filter((s) => s.users > 0);
  const unused = d.sections.filter((s) => s.users === 0);
  const maxMs = Math.max(1, ...used.map((s) => s.ms));
  const share = (ms) => (d.ms ? Math.round((ms * 100) / d.ms) : 0);
  const series = Array.from({ length: d.days }, (_, i) => d.daily.find((x) => x.day === d.since + i * 86400000)?.users || 0);
  const secRow = (s) =>
    h(
      'details.act-row',
      h(
        'summary',
        h('div.act-name', h('b', s.title), h('small.muted', `${s.users} kishi · ${s.visits} marta ochilgan · kishi boshiga ${actDur(s.users ? s.ms / s.users : 0)}`)),
        h('div.act-bar', h('i', { style: `width:${Math.max(2, (s.ms * 100) / maxMs)}%` })),
        h('div.act-val', h('b', actDur(s.ms)), h('small.muted', `${share(s.ms)}%`))
      ),
      tbl(
        ['Ekran', 'Kirganlar', 'Ochilgan', 'Vaqt', 'Kishi boshiga'],
        s.screens.map((x) => h('tr', { class: x.users ? '' : 'muted' }, h('td', SCREEN_NAME[x.screen] || x.screen), h('td.num', x.users), h('td.num', x.visits), h('td.num', actDur(x.ms)), h('td.num', actDur(x.users ? x.ms / x.users : 0))))
      )
    );
  return [
    h('div.row-between', h('h3.sec-title', d.days === 1 ? 'Bugun' : `Oxirgi ${d.days} kun`), h('div.chips.small', [1, 7, 30, 90].map((n) => h('button', { class: d.days === n ? 'on' : '', onclick: () => setDays(n) }, n === 1 ? 'Bugun' : `${n} kun`)))),
    h(
      'div.cards',
      stat('Faol foydalanuvchilar', d.users, 'kamida bitta bo‘limni ochgan'),
      stat('Jami faol vaqt', actDur(d.ms)),
      stat('Kishi boshiga', actDur(d.users ? d.ms / d.users : 0), 'shu davrda o‘rtacha'),
      stat('Ishlatilmagan bo‘limlar', unused.length, `${d.sections.length} tadan`)
    ),
    d.days > 1 ? barChart('Faol foydalanuvchilar (kuniga)', series, d.since, (v) => `${v} kishi`, `eng ko‘pi ${Math.max(0, ...series)}`) : null,
    h('div.panel', h('h3.sec-title', 'Bo‘limlar — eng ko‘p vaqt o‘tkaziladigandan boshlab'), used.length ? h('div.act-list', used.map(secRow)) : empty('Bu davrda ma’lumot yo‘q. Statistika yangi versiya joylangandan keyin yig‘ila boshlaydi.')),
    unused.length
      ? h('div.panel', h('h3.sec-title', 'Umuman ochilmagan bo‘limlar'), h('div.tags', unused.map((s) => h('span.tag.bad', s.title))), h('p.small-note', 'Bu bo‘limlarga shu davrda hech kim kirmagan: ularni ko‘zga ko‘rinadigan joyga chiqarish, soddalashtirish yoki olib tashlash haqida o‘ylab ko‘ring.'))
      : null,
    h('p.small-note', 'Vaqt faqat ilova ochiq turgan va foydalanuvchi oxirgi 3 daqiqada ekranga tekkan paytda hisoblanadi. Kirmagan (ro‘yxatdan o‘tmagan) mehmonlar hisobga olinmaydi.'),
  ].filter(Boolean);
}

/* ================= sozlamalar ================= */

function viewSettings() {
  const wrap = h('div.stack', loading());
  Promise.all([api('/settings'), api('/bot').catch(() => null)])
    .then(([s, bot]) => {
      let one, rem;
      const save = async (b) => {
        if (!confirm(`Palli Pro yangi narxi: ${som(one.value)} so‘m. Saqlansinmi? Kutilayotgan to‘lovlar eski narxda qoladi.`)) return;
        b.disabled = true;
        try {
          await api('/settings', { method: 'POST', body: { prices: { one: Number(one.value) } } });
          toast('Narxlar saqlandi');
        } catch (e) {
          toast(e.message);
        } finally {
          b.disabled = false;
        }
      };
      const setRem = async () => {
        try {
          await api('/settings', { method: 'POST', body: { reminders: rem.checked } });
          toast(rem.checked ? 'Eslatmalar yoqildi' : 'Eslatmalar o‘chirildi');
        } catch (e) {
          toast(e.message);
          rem.checked = !rem.checked;
        }
      };
      wrap.replaceChildren(
        h(
          'div.grid2',
          h(
            'div.panel.stack',
            h('h3.sec-title', 'Narx (30 kun, so‘m)'),
            h('div.field', h('label', 'Palli Pro — yagona tarif'), h('input.input', { type: 'number', min: 1000, step: 500, value: String(s.prices.one), ref: (el) => (one = el) })),
            h('div.inline', h('button.btn.btn-primary', { onclick: (e) => save(e.currentTarget) }, 'Saqlash')),
            h('p.small-note', `Boshlang‘ich narx: ${som(s.defaults.one)} so‘m. Promokod va chegirma yo‘q. «Istalgan summa» to‘lovida summani va izohni foydalanuvchi yozadi; tasdiqlashda Palli Pro necha kunga ochilishini o‘zingiz kiritasiz (0 — ochilmaydi). Bepul: har bo‘limda oyiga 2 ta urinish. Yangi narx ilovada bir daqiqa ichida ko‘rinadi.`)
          ),
          h(
            'div.panel.stack',
            h('h3.sec-title', 'Avtomatik eslatmalar'),
            h('label.check', h('input', { type: 'checkbox', checked: s.reminders ? '' : null, ref: (el) => (rem = el), onchange: setRem }), ' Obuna tugashi haqida eslatish'),
            h('p.small-note', 'Bot obuna tugashiga 3 kun qolganda va tugagan kuni foydalanuvchiga o‘zi yozadi. Har bir obuna muddati uchun bir martadan, faqat 09:00–21:00 oralig‘ida (Toshkent vaqti).'),
            h('div.kv', h('span', 'Cron xizmati'), s.cron ? h('span.tag.ok', 'ulangan') : h('span.tag.bad', 'ulanmagan')),
            h('div.kv', h('span', 'Sinov xabari uchun admin chat'), s.adminChat ? h('span.tag.ok', 'sozlangan') : h('span.tag.bad', 'sozlanmagan'))
          ),
          botPanel(bot)
        )
      );
    })
    .catch((e) => wrap.replaceChildren(empty(e.message)));
  return wrap;
}

function botPanel(bot) {
  const connect = async (b) => {
    const other = bot?.webhook?.url && !bot.connected;
    if (!confirm(other ? `Bot hozir boshqa manzilga ulangan:\n${bot.webhook.url}\n\nUni palli.uz ga o‘tkazilsinmi? Eski manzil endi bot xabarlarini olmaydi.` : 'Bot palli.uz saytiga ulansinmi? Shundan keyin “Telegram orqali kirish” va /start javoblari ishlaydi.')) return;
    b.disabled = true;
    try {
      await api('/bot/webhook', { method: 'POST' });
      toast('Bot ulandi');
      window.__repaint?.();
    } catch (e) {
      toast(e.message);
      b.disabled = false;
    }
  };
  if (!bot) return h('div.panel', h('h3.sec-title', 'Telegram bot'), h('p.small-note.bad', 'Bot ma’lumotini olib bo‘lmadi (BOT_TOKEN tekshirilsin).'));
  return h(
    'div.panel.stack',
    h('h3.sec-title', 'Telegram bot'),
    h('div.kv', h('span', 'Bot'), h('b', bot.bot ? `@${bot.bot}` : '—')),
    h('div.kv', h('span', 'Saytga ulanish (webhook)'), bot.connected ? h('span.tag.ok', 'ulangan') : bot.webhook?.url ? h('span.tag.bad', 'boshqa manzilga ulangan') : h('span.tag.bad', 'ulanmagan')),
    bot.webhook?.url && !bot.connected ? h('p.small-note', `Hozirgi manzil: ${bot.webhook.url}`) : null,
    bot.webhook?.lastError ? h('p.small-note.bad', `Oxirgi xato (${fmt(bot.webhook.lastErrorAt)}): ${bot.webhook.lastError}`) : null,
    h('p.small-note', 'Ulanganda: saytdagi “Telegram orqali kirish” ishlaydi, bot /start ga javob beradi va botni bloklaganlar avtomatik belgilanadi.'),
    bot.connected ? null : h('div.inline', h('button.btn.btn-primary', { onclick: (e) => connect(e.currentTarget) }, 'Botni saytga ulash'))
  );
}

/* ================= CSV ================= */

function exportCsv(kind, rows) {
  const cols =
    kind === 'users'
      ? [['ID', (u) => u.id], ['Ism', (u) => u.name], ['Platforma', (u) => (u.platform === 'ig' ? 'Instagram' : 'Telegram')], ['Username', (u) => u.handle || ''], ['Tarif', (u) => PLAN[planOf(u)]], ['Tarif tugashi', (u) => (u.premium_until > Date.now() ? fmt(u.premium_until) : '')], ['To‘lovlar soni', (u) => u.paid_months], ['Bot', (u) => (!u.has_tg ? 'yo‘q' : u.bot_blocked ? 'bloklangan' : 'yetadi')], ['Testlar', (u) => u.tests], ['TOPIK I eng yaxshi', (u) => u.best1 ?? ''], ['TOPIK II eng yaxshi', (u) => u.best2 ?? ''], ['Ro‘yxatdan o‘tgan', (u) => fmt(u.created_at)], ['Oxirgi kirish', (u) => fmt(u.last_seen)]]
      : [['Vaqt', (t) => fmt(t.finished_at)], ['Ism', (t) => t.name], ['Platforma', (t) => (t.platform === 'ig' ? 'Instagram' : 'Telegram')], ['Username', (t) => t.handle || ''], ['Daraja', (t) => `${t.level}`], ['Ball', (t) => t.score], ['To‘g‘ri', (t) => t.correct], ['Davomiyligi (s)', (t) => Math.round((t.finished_at - t.started_at) / 1000)]];
  const esc = (v) => {
    const s = String(v ?? '');
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.map((c) => esc(c[0])).join(';'), ...rows.map((r) => cols.map((c) => esc(c[1](r))).join(';'))].join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `palli-${kind}-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a);
  a.click();
  a.remove();
}

if (pass) dashboard();
else login();
