// palli Mock TOPIK — IBT muhitidagi imtihon ekranlari (telefon uchun moslangan)
// Qoida: imtihon boshlangach ilovani yopish yoki boshqa ilovaga o'tish mumkin emas —
// shunday bo'lsa urinish bekor qilinadi va qaytadan topshirishga to'g'ri keladi.

const SEC_KO = { listen: '듣기', read: '읽기', write: '쓰기' };
const CIRC = ['①', '②', '③', '④'];
const HIDE_LIMIT_MS = 15000; // ilovadan shuncha vaqtdan ko'p chiqilsa — bekor
const IBT_READY_MS = 5000; // IBT tinglash: savol va variantlarni ko'zdan kechirish (대기)
const IBT_READY_GROUP_MS = 9000; // bitta audioga ikki savol bo'lsa
const IBT_ANSWER_MS = 15000; // audio tugagach javob belgilash vaqti (풀이)
const IBT_GRID_CLOSE_S = 30; // 전체 문제 oynasi shuncha soniyada o'zi yopiladi (haqiqiy IBT'dagidek)
const PLAY_NOTE = 'Haqiqiy imtihonda audio 1 marta eshittiriladi. Bu tayyorgarlik bo‘lgani uchun sizga 2-imkoniyat beriladi.';
const PLAN_NAME = { free: 'Bepul', std: 'Standart', pro: 'IBT Pro' };
const KB_TARGET = '한국어능력시험';
const CUTS = { 1: '1급 — 80 ball · 2급 — 140 ball', 2: '3급 — 120 · 4급 — 150 · 5급 — 190 · 6급 — 230 ball' };

const MI = {
  exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 21H20"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
};

export function installMock(c) {
  const { h, icon, ICONS, api, go, Screens, state, toast, haptic, confirm2, openSheet, closeSheet, IN_TG, tg, relogin, Sound, avatar, openProfile, bottomNav, servicesTeaser } = c;
  Object.assign(ICONS, MI);

  let EX = null; // joriy imtihon holati
  let HOME = null; // oxirgi /mock/home javobi

  /* ---------------- yordamchilar ---------------- */
  const pad = (n) => String(n).padStart(2, '0');
  const fmtTime = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  };
  const fmtDate = (ts) => {
    const d = new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  };
  const som = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const lvl = (l) => (l === 2 ? 'TOPIK II' : 'TOPIK I');
  const skel = (n = 3) => Array.from({ length: n }, () => h('div.skeleton', { style: { height: '96px' } }));
  const subTop = (title, onBack = () => go('mock')) =>
    h('div.mk-top', h('button.icon-btn', { 'aria-label': 'Orqaga', onclick: onBack }, icon('left')), h('b', title));
  const fail = (box, e, retry) => {
    if (e.status === 401) return relogin();
    box.replaceChildren(h('div.empty', h('p', e.message), h('button.btn.btn-ghost', { onclick: retry }, 'Qayta urinish')));
  };

  /* ================= Mock bosh sahifasi ================= */
  // Ilova ochilayotganda /mock/home oldindan so‘raladi; birinchi Screens.mock shu javobni ishlatadi
  let PREFETCH = null;
  function prefetch(on = true) {
    PREFETCH = on ? api('/mock/home') : null;
    PREFETCH?.catch(() => {});
  }

  Screens.mock = () => {
    const user = state.user || {};
    const body = h('div.mk-body', skel(3));
    const load = () =>
      (PREFETCH ? ((p) => ((PREFETCH = null), p))(PREFETCH) : api('/mock/home'))
        .then((d) => {
          HOME = d;
          body.replaceChildren(...homeContent(d));
        })
        .catch((e) => fail(body, e, load));
    load();
    return h(
      'div.screen.with-nav.mk-home',
      h('div.topbar', h('img.brand-logo', { src: '/img/logo.png', alt: 'palli' }), h('button.me-btn', { 'aria-label': 'Profil', onclick: openProfile }, avatar(user, 40))),
      body,
      bottomNav('mock')
    );
  };

  function homeContent(d) {
    const out = [];
    if (d.cancelled) {
      out.push(
        h('div.mk-alert', icon('warn'), h('div', h('b', 'Oldingi imtihoningiz bekor qilindi'), h('span', 'Imtihon davomida ilova yopilgan yoki boshqa ilovaga o‘tilgan edi. Qaytadan topshirishingiz mumkin.')))
      );
    }
    out.push(
      h(
        'div.mk-hero',
        h('span.mk-kicker', 'IBT · kompyuterda topshiriladigan TOPIK'),
        h('h1', 'Mock TOPIK'),
        h('p', 'Haqiqiy imtihon muhiti: bo‘limlar, vaqt va ball — xuddi imtihondagidek. Natijada taxminiy darajangizni bilib olasiz.')
      )
    );
    // Avval imtihonlar; tarif bloki ostida. Bepul mock tugagan bo'lsa — tepada.
    const outOfFree = !d.premium && !d.freeLeft;
    if (outOfFree) out.push(planCard(d));
    out.push(h('div.mk-sets', d.sets.map((s) => setCard(s, d))));
    if (!outOfFree) out.push(planCard(d));
    if (servicesTeaser) out.push(servicesTeaser());
    if (d.history.length) {
      out.push(h('div.section-head', h('h2', icon('exam'), 'Natijalaringiz')));
      out.push(h('div.list', d.history.map(histRow)));
    }
    return out;
  }

  function planCard(d) {
    if (d.plan === 'pro') {
      return h(
        'div.mk-plan.on',
        h('div.mk-plan-ic', icon('shield')),
        h('div', h('b', 'IBT Pro faol'), h('span', `${fmtDate(d.premiumUntil)} gacha · IBT rejimi, cheklovsiz mock, yozish bo‘limi, tahlil, AI ustoz va AI talaffuz bahosi`)),
        h('button.link', { onclick: () => go('pay') }, 'Uzaytirish')
      );
    }
    if (d.plan === 'std') {
      return h(
        'div.mk-plan.on',
        h('div.mk-plan-ic', icon('shield')),
        h('div', h('b', 'Standart faol'), h('span', `${fmtDate(d.premiumUntil)} gacha · cheklovsiz mock, yozish bo‘limi va tahlil`)),
        h('button.link', { onclick: () => go('pay', { plan: 'pro' }) }, 'IBT Pro’ga o‘tish')
      );
    }
    return h(
      'div.mk-plan',
      h(
        'div.mk-plan-head',
        h('div', h('b', 'Bepul tarif'), h('span', d.freeLeft ? 'Bu oy 1 ta mockni bepul topshirishingiz mumkin' : 'Bu oygi bepul mock ishlatildi')),
        h('div.mk-dots', Array.from({ length: d.freePerMonth }, (_, i) => h('i', { class: i < d.freePerMonth - d.freeLeft ? 'used' : '' })))
      ),
      h(
        'div.mk-plan-btns',
        h('button.btn.btn-outline', { onclick: () => go('pay', { plan: 'std' }) }, h('b', 'Standart'), h('small', `${som(d.prices.std)} so‘m/oy`)),
        h('button.btn.btn-primary', { onclick: () => go('pay', { plan: 'pro' }) }, h('b', 'IBT Pro'), h('small', `${som(d.prices.pro)} so‘m/oy`))
      ),
      h('small.mk-plan-note', 'Standart: cheklovsiz mock, yozish (쓰기), tahlil, ovoz va klaviatura tekshiruvi. IBT Pro: bularning hammasi + haqiqiy IBT rejimi, AI ustoz va «Tingla–Yoz–Gapir»da AI talaffuz bahosi.')
    );
  }

  function setCard(s, d) {
    const secs = s.sections.filter((x) => d.premium || !x.premium);
    const minutes = secs.reduce((n, x) => n + x.minutes, 0);
    const blocked = !d.premium && d.freeLeft === 0;
    const ibtOk = d.plan === 'pro' || d.ibtTrial;
    return h(
      'div.mk-set',
      { class: `l${s.level}` },
      h('div.mk-set-top', h('span.mk-lvl', lvl(s.level)), h('span.mk-set-title', s.title.split('·')[1]?.trim() || s.title)),
      h(
        'div.mk-secs',
        s.sections.map((x) => {
          const locked = x.premium && !d.premium;
          return h('div.mk-sec', { class: locked ? 'lock' : '' }, h('b.ko', x.ko), h('span', `${x.n} ta savol`), h('span', `${x.minutes} daqiqa`), locked ? h('small', icon('lock'), 'Standart') : null);
        })
      ),
      h('div.mk-set-foot', h('span', `Jami ${minutes} daqiqa · ${s.level === 1 ? 200 : 300} ball`)),
      h(
        'div.mk-set-btns',
        h('button.btn.btn-ghost.mk-go', { onclick: () => (blocked ? go('pay', { plan: 'std' }) : go('mockIntro', { set: s, mode: 'std' })) }, blocked ? h('span', 'Oddiy mock', h('small', 'Standart tarif')) : 'Oddiy mock', icon('arrow')),
        h(
          'button.btn.btn-primary.mk-go.ibt',
          { onclick: () => (ibtOk ? go('mockIntro', { set: s, mode: 'ibt' }) : go('pay', { plan: 'pro' })) },
          h('span', 'IBT rejimi', d.plan !== 'pro' ? h('small', d.ibtTrial ? '1 marta bepul' : 'IBT Pro') : null),
          icon(ibtOk ? 'arrow' : 'lock')
        )
      )
    );
  }

  function histRow(x) {
    const right =
      x.status === 'finished' && x.result
        ? h(
            'button.mk-hscore',
            { onclick: () => go('mockResult', { id: x.id }) },
            h('span', h('b', x.result.total), h('small', ` / ${x.result.max}`)),
            h('em', { class: x.result.grade ? '' : 'none' }, x.result.grade ? `${x.result.grade}급` : 'daraja yo‘q'),
            icon('arrow')
          )
        : h('span.mk-void', x.status === 'abandoned' ? 'Bekor qilingan' : 'Yakunlanmagan');
    return h('div.row', h('div.who', h('b', x.title), h('small', fmtDate(x.at), x.reason ? ` · ${x.reason}` : '')), right);
  }

  /* ================= Imtihon oldidan: qoidalar ================= */
  Screens.mockIntro = ({ set, mode = 'std' }) => {
    const d = HOME || { premium: false, plan: 'free', freeLeft: 0, freePerMonth: 1 };
    const ibt = mode === 'ibt';
    const secs = set.sections.filter((x) => d.premium || !x.premium);
    // 2-paket (ovoz va klaviatura tekshiruvi): Standart, IBT Pro va IBT rejimida
    const withCheck = ibt || d.plan !== 'free';
    let agree = false;
    let startBtn, checkEl;

    const rules = [
      ['Ilovani yopmang', `Imtihon boshlangach ilovani yopmang va boshqa ilovaga o‘tmang. ${HIDE_LIMIT_MS / 1000} soniyadan ko‘proq chiqib ketsangiz yoki ilova yopilsa, imtihon bekor qilinadi va qaytadan topshirishga to‘g‘ri keladi.`],
      ['Tanaffus yo‘q', 'Bo‘limlar ketma-ket keladi. Bo‘lim vaqti tugasa, keyingisi avtomatik boshlanadi.'],
      ibt
        ? ['Tinglash (듣기) — IBT tartibi', `Har bir savolda avval savol va variantlarni ko‘rib chiqasiz (대기), keyin audio o‘zi eshittiriladi (듣기), so‘ng javob uchun ${IBT_ANSWER_MS / 1000} soniya beriladi (풀이). Vaqt tugagach keyingi savolga o‘zi o‘tadi, ortga qaytib bo‘lmaydi. ${PLAY_NOTE}`]
        : ['Tinglash (듣기)', `Har bir audioni 2 marta eshitishingiz mumkin. ${PLAY_NOTE} Javobni tasdiqlagach o‘zgartirib bo‘lmaydi va oldingi savolga qaytilmaydi.`],
      ibt
        ? ['O‘qish (읽기) va yozish (쓰기)', '이전 / 다음 tugmalari bilan savollar orasida yurasiz. “전체 문제” barcha savollar va javoblaringizni ko‘rsatadi (oyna 30 soniyada o‘zi yopiladi). “답안 제출” orqali javoblarni tekshirib, bo‘limni topshirasiz.']
        : ['O‘qish (읽기)', 'Savollar orasida erkin o‘tishingiz va javobni o‘zgartirishingiz mumkin. “Savollar” tugmasi orqali istalgan savolga o‘ting.'],
      ['Tayyorgarlik', 'Telefon ovozini yoqing (naushnik tavsiya etiladi), internet barqaror bo‘lsin, telefoningiz quvvati yetarli bo‘lsin. Haqiqiy imtihon kompyuterda o‘tadi — imkon bo‘lsa, kompyuterdan ham mashq qiling.'],
    ];

    const note = ibt
      ? d.plan !== 'pro'
        ? 'IBT rejimini 1 marta bepul sinab ko‘rasiz. Imtihon bekor qilinsa ham bu imkoniyat ishlatilgan hisoblanadi.'
        : null
      : !d.premium
        ? `Bepul tarif: oyiga ${d.freePerMonth} ta mock. Bu imtihon bitta urinish hisoblanadi (bekor qilinsa ham).`
        : null;

    return h(
      'div.screen.mk-intro',
      subTop(ibt ? `${set.title} · IBT` : set.title),
      ibt ? h('div.mk-info.ibt', icon('exam'), h('span', h('b', 'IBT rejimi. '), 'Ekran, tugmalar va tinglash tartibi haqiqiy TOPIK IBT imtihoniga moslashtirilgan. Bu rasmiy imtihon emas, mustaqil tayyorgarlik muhiti.')) : null,
      h(
        'div.mk-struct',
        secs.map((x) => h('div', h('b.ko', SEC_KO[x.key]), h('span', x.uz), h('small', `${x.n} savol · ${x.minutes} daq`)))
      ),
      !d.premium && set.sections.some((x) => x.premium)
        ? h('div.mk-info', icon('lock'), h('span', 'Yozish (쓰기) bo‘limi Standart va IBT Pro tariflarida. Hozir tinglash va o‘qish bo‘limlarini topshirasiz.'))
        : null,
      h('h2.mk-h2', 'Imtihon qoidalari'),
      h(
        'ol.mk-rules',
        rules.map(([b, t], i) => h('li', { class: i === 0 ? 'key' : '' }, h('b', b), h('span', t)))
      ),
      withCheck
        ? h('div.mk-info', icon('speaker'), h('span', 'Keyingi qadamda ovoz (소리 확인) va koreys klaviaturasi (키보드 확인) tekshiriladi — xuddi imtihon markazidagidek.'))
        : h(
            'div.mk-check',
            h('div', h('b', 'Ovozni tekshiring'), h('span', { ref: (el) => (checkEl = el) }, 'Tugmani bosing — koreyscha jumla eshitilishi kerak.')),
            h('button.btn.btn-ghost', { onclick: () => soundCheck(checkEl) }, icon('speaker'), 'Tekshirish')
          ),
      h(
        'label.mk-agree',
        h('input', {
          type: 'checkbox',
          onchange: (e) => {
            agree = e.target.checked;
            startBtn.disabled = !agree;
          },
        }),
        h('span', 'Qoidalarni o‘qidim. Ilova yopilsa imtihon bekor bo‘lishiga roziman.')
      ),
      note ? h('p.note', note) : null,
      h(
        'button.btn.btn-primary.btn-block',
        { ref: (el) => (startBtn = el), disabled: true, onclick: () => (withCheck ? go('mockCheck', { set, mode }) : begin(set.id, startBtn, mode)) },
        withCheck ? 'Davom etish' : 'Imtihonni boshlash',
        icon('arrow')
      )
    );
  };

  /* ================= 2-paket: ovoz va klaviatura tekshiruvi ================= */
  Screens.mockCheck = ({ set, mode = 'std' }) => {
    let step = 0; // 0 — 소리 확인, 1 — 키보드 확인
    let soundOk = false;
    const box = h('div.mk-body');
    const steps = h('div.ck-steps');

    const paintSteps = () =>
      steps.replaceChildren(
        ...['소리 확인', '키보드 확인', '시험 시작'].map((t, i) => h('i', { class: i < step ? 'done' : i === step ? 'now' : '' }, h('b', i + 1), t))
      );

    const soundStep = () => {
      let msg;
      return [
        h('h2.mk-h2', '소리 확인 · Ovozni tekshirish'),
        h('p.ck-lead', 'Naushnikni ulang va “재생” tugmasini bosing. Koreyscha jumla aniq eshitilsa, ovoz balandligini telefon tugmalari bilan qulay darajaga keltiring.'),
        h(
          'div.ck-sound',
          h('button.ex-play', { 'aria-label': 'Sinov ovozini eshitish', onclick: () => soundCheck(msg).then(() => { soundOk = true; nextBtn.disabled = false; }) }, icon('play')),
          h('div.ex-audio-txt', h('b', '재생 · Eshitish'), h('span', { ref: (el) => (msg = el) }, 'Sinov ovozi taxminan 3 soniya davom etadi.'))
        ),
        h('div.mk-info', icon('warn'), h('span', 'Ovoz eshitilmasa, telefonning ovozi va “jim” rejimini tekshiring. Muammo hal bo‘lmasa, tinglash savollarida audio matni yozma ko‘rinishda beriladi.')),
      ];
    };

    const kbStep = () => {
      let charsEl, countEl, inp;
      const paint = () => {
        const v = [...(inp.value || '').replace(/\s/g, '')];
        let ok = 0;
        charsEl.replaceChildren(
          ...[...KB_TARGET].map((c, i) => {
            const t = v[i];
            const cls = t == null ? '' : t === c ? 'ok' : 'bad';
            if (cls === 'ok') ok++;
            return h('span', { class: cls }, c);
          })
        );
        countEl.textContent = `${ok} / ${KB_TARGET.length}`;
        const done = ok === KB_TARGET.length && v.length === KB_TARGET.length;
        countEl.classList.toggle('ok', done);
        nextBtn.disabled = !done;
      };
      const view = [
        h('h2.mk-h2', '키보드 확인 · Klaviaturani tekshirish'),
        h('p.ck-lead', 'Quyidagi so‘zni koreys klaviaturasida aynan shunday yozing. To‘g‘ri harf ko‘k, xato harf qizil bilan belgilanadi.'),
        h('div.ck-target', h('small', '제시 글자'), h('div.ck-chars.ko', { ref: (el) => (charsEl = el) })),
        h('input.input.ck-input.ko', {
          ref: (el) => (inp = el),
          placeholder: '여기에 입력하세요',
          autocomplete: 'off',
          autocapitalize: 'off',
          autocorrect: 'off',
          spellcheck: 'false',
          lang: 'ko',
          oninput: () => paint(),
          oncompositionend: () => paint(),
        }),
        h('div.ck-count', { ref: (el) => (countEl = el) }, `0 / ${KB_TARGET.length}`),
        h(
          'div.mk-info',
          icon('warn'),
          h('span', 'Koreys klaviaturasi yo‘qmi? Telefon sozlamalarida yoqing: Sozlamalar → Til va kiritish (Klaviatura) → 한국어 (두벌식). Haqiqiy imtihonda kompyuterning 두벌식 klaviaturasi bo‘ladi.')
        ),
        h('button.link.ck-skip', { onclick: () => next(true) }, 'Hozircha o‘tkazib yuborish'),
      ];
      setTimeout(paint);
      return view;
    };

    const startView = () => [
      h('h2.mk-h2', '시험 시작 · Imtihonni boshlash'),
      h('p.ck-lead', 'Tekshiruv tugadi. “Imtihonni boshlash” tugmasini bosganingizdan keyin vaqt hisoblana boshlaydi va ilovadan chiqib bo‘lmaydi.'),
      mode === 'ibt' ? h('div.mk-info.ibt', icon('exam'), h('span', 'Tinglash bo‘limida audio o‘zi boshlanadi. Har bir savol: 대기 → 듣기 → 풀이.')) : null,
    ];

    const nextBtn = h('button.btn.btn-primary.btn-block', { onclick: () => next(false) }, 'Keyingi', icon('arrow'));
    function next(skip) {
      if (step === 2) return begin(set.id, nextBtn, mode);
      if (!skip && step === 0 && !soundOk) return;
      step++;
      render();
    }
    function render() {
      paintSteps();
      const v = step === 0 ? soundStep() : step === 1 ? kbStep() : startView();
      box.replaceChildren(...v.filter(Boolean));
      nextBtn.replaceChildren(step === 2 ? 'Imtihonni boshlash' : 'Keyingi', icon('arrow'));
      nextBtn.disabled = step === 0 ? !soundOk : step === 1;
      if (step === 2) nextBtn.disabled = false;
      skipSound.hidden = step !== 0;
    }
    const skipSound = h('button.link.ck-skip', { onclick: () => step === 0 && next(true) }, 'Ovoz chiqmayapti — davom etish');
    render();
    return h('div.screen.mk-check-screen', subTop('Imtihon oldidan tekshiruv', () => go('mockIntro', { set, mode })), steps, box, h('div.ck-foot', nextBtn, skipSound));
  };

  async function hasFile(url) {
    try {
      const r = await fetch(url, { method: 'HEAD' });
      return r.ok && (r.headers.get('content-type') || '').includes('audio');
    } catch {
      return false;
    }
  }

  // Bitta umumiy audio pleyer: foydalanuvchi bosganda "ochiladi", keyin audio avtomatik ham ijro etiladi (iOS/Telegram)
  let PLAYER = null;
  const SILENT = 'data:audio/mp4;base64,AAAAHGZ0eXBNNEEgAAACAE00QSBpc29taXNvMgAAAwZtb292AAAAbG12aGQAAAAA50CAyedAgMkAAAPoAAAAXQABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAACMXRyYWsAAABcdGtoZAAAAAPnQIDJ50CAyQAAAAEAAAAAAAAAXQAAAAAAAAAAAAAAAQEAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAACRlZHRzAAAAHGVsc3QAAAAAAAAAAQAAAF0AAAQAAAEAAAAAAaltZGlhAAAAIG1kaGQAAAAA50CAyedAgMkAAKxEAAAUAFXEAAAAAAAtaGRscgAAAAAAAAAAc291bgAAAAAAAAAAAAAAAFNvdW5kSGFuZGxlcgAAAAFUbWluZgAAABBzbWhkAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAEYc3RibAAAAGpzdHNkAAAAAAAAAAEAAABabXA0YQAAAAAAAAABAAAAAAAAAAAAAQAQAAAAAKxEAAAAAAA2ZXNkcwAAAAADgICAJQABAASAgIAXQBUAAAAAAH0AAAAJawWAgIAFEghW5QAGgICAAQIAAAAYc3R0cwAAAAAAAAABAAAABQAABAAAAAAcc3RzYwAAAAAAAAABAAAAAQAAAAUAAAABAAAAKHN0c3oAAAAAAAAAAAAAAAUAAAATAAAABAAAAAQAAAAEAAAABAAAABRzdGNvAAAAAAAAAAEAAAMyAAAAGnNncGQBAAAAcm9sbAAAAAIAAAAB//8AAAAcc2JncAAAAAByb2xsAAAAAQAAAAUAAAABAAAAYXVkdGEAAABZbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAsaWxzdAAAACSpdG9vAAAAHGRhdGEAAAABAAAAAExhdmY2MS4xLjEwMAAAAAhmcmVlAAAAK21kYXTcAExhdmM2MS4zLjEwMAACMEAOARggBwEYIAcBGCAHARggBw==';
  function unlockAudio() {
    try {
      if (!PLAYER) PLAYER = new Audio();
      PLAYER.src = SILENT;
      const p = PLAYER.play();
      p?.catch?.(() => {});
    } catch {
      /* e'tiborsiz */
    }
  }

  async function soundCheck(el) {
    unlockAudio();
    const url = `/audio/mock/check.m4a`;
    if (await hasFile(url)) {
      try {
        PLAYER.src = url;
        await PLAYER.play();
        if (el) el.textContent = 'Ovoz eshitildimi? Unda hammasi tayyor.';
        return;
      } catch {
        /* pastda TTS */
      }
    }
    if (Sound.voice) {
      speakLines('여자: 안녕하세요. 소리가 잘 들립니까?', () => {});
      if (el) el.textContent = 'Ovoz eshitildimi? Unda hammasi tayyor.';
      return;
    }
    if (el) el.textContent = 'Bu qurilmada audio hozircha mavjud emas: tinglash savollarida audio matni yozma ko‘rinishda beriladi.';
  }

  async function begin(setId, btn, mode = 'std') {
    unlockAudio(); // bosish paytida — keyingi avtomatik ijro uchun
    btn.disabled = true;
    btn.replaceChildren(h('span.spin'), 'Tayyorlanmoqda…');
    try {
      const d = await api('/mock/start', { method: 'POST', body: { setId, mode } });
      const first = d.set.sections.find((s) => s.key === 'listen')?.items[0];
      EX = {
        id: d.attemptId,
        set: d.set,
        premium: d.premium,
        plan: d.plan || (d.premium ? 'pro' : 'free'),
        ibt: d.mode === 'ibt',
        examNo: d.examNo || '',
        sec: 0,
        idx: d.set.sections.map(() => 0),
        answers: {},
        sel: null,
        plays: {},
        warned: {},
        deadline: Date.now() + d.remainingMs,
        hbMs: d.heartbeatMs || 15000,
        hiddenAt: 0,
        ended: false,
        advancing: false,
        retryAt: 0,
        chain: Promise.resolve(),
        files: first ? await hasFile(`/audio/mock/${d.set.id}/${first.clip}.m4a`) : false,
        tts: !!Sound.voice,
      };
      lockOn();
      haptic('tap');
      go('exam');
    } catch (e) {
      if (e.status === 401) return relogin();
      toast(e.message, 4000);
      if (e.status === 402) return go('pay', { plan: mode === 'ibt' ? 'pro' : 'std' });
      btn.disabled = false;
      btn.replaceChildren('Imtihonni boshlash', icon('arrow'));
    }
  }

  /* ================= Qulf: ilovani yopish/chiqib ketish nazorati ================= */
  let wakeLock = null;
  async function keepAwake() {
    try {
      if ('wakeLock' in navigator && !document.hidden) wakeLock = await navigator.wakeLock.request('screen');
    } catch {
      /* qo'llab-quvvatlanmaydi */
    }
  }
  const onVis = () => (document.hidden ? onHide() : onShow());
  function onHide() {
    if (!EX || EX.ended) return;
    if (!EX.hiddenAt) EX.hiddenAt = Date.now();
  }
  function onShow() {
    if (!EX || EX.ended || !EX.hiddenAt) return;
    const gone = Date.now() - EX.hiddenAt;
    EX.hiddenAt = 0;
    keepAwake();
    if (gone > HIDE_LIMIT_MS) return abandon('hidden');
    haptic('warning');
    toast(`Diqqat! Imtihon davomida ilovadan chiqmang — ${HIDE_LIMIT_MS / 1000} soniyadan ko‘proq chiqsangiz, imtihon bekor bo‘ladi.`, 5000);
  }
  function onPageHide() {
    if (!EX || EX.ended) return;
    EX.ended = true;
    const blob = new Blob([JSON.stringify({ id: EX.id, token: state.token, reason: 'closed' })], { type: 'text/plain' });
    try {
      navigator.sendBeacon('/api/mock/abandon', blob);
    } catch {
      /* server baribir signal yo'qligidan bekor qiladi */
    }
  }
  function onPageShow(e) {
    // Sahifa keshdan qaytdi — imtihon allaqachon bekor qilingan
    if (e.persisted && EX && EX.ended && state.screen === 'exam') {
      lockOff();
      go('mockAbandoned', { msg: 'Imtihon bekor qilindi: ilova yopildi. Qaytadan topshirishingiz mumkin.' });
    }
  }
  function onBeforeUnload(e) {
    if (!EX || EX.ended) return;
    e.preventDefault();
    e.returnValue = '';
  }
  function onPop() {
    if (!EX || EX.ended) return;
    history.pushState({ exam: 1 }, '');
    askExit();
  }

  function lockOn() {
    if (IN_TG) {
      try { tg.enableClosingConfirmation?.(); } catch {}
      try { if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); } catch {}
      try { tg.onEvent?.('deactivated', onHide); tg.onEvent?.('activated', onShow); } catch {}
    } else {
      history.pushState({ exam: 1 }, '');
      window.addEventListener('popstate', onPop);
    }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('beforeunload', onBeforeUnload);
    keepAwake();
    EX.hbTimer = setInterval(heartbeat, EX.hbMs);
    EX.tickTimer = setInterval(tick, 1000);
  }

  function lockOff() {
    if (!EX) return;
    clearInterval(EX.hbTimer);
    clearInterval(EX.tickTimer);
    clearTimeout(EX.wTimer);
    clearListen();
    stopAudio();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('beforeunload', onBeforeUnload);
    window.removeEventListener('popstate', onPop);
    if (IN_TG) {
      try { tg.disableClosingConfirmation?.(); } catch {}
      try { tg.offEvent?.('deactivated', onHide); tg.offEvent?.('activated', onShow); } catch {}
    }
    try { wakeLock?.release(); } catch {}
    wakeLock = null;
  }

  async function abandon(reason) {
    if (!EX || EX.ended) return;
    EX.ended = true;
    lockOff();
    try {
      await api('/mock/abandon', { method: 'POST', body: { id: EX.id, reason } });
    } catch {
      /* server signal yo'qligidan baribir bekor qiladi */
    }
    const why = reason === 'hidden' ? 'ilovadan uzoq vaqt chiqib ketildi' : 'imtihondan chiqildi';
    haptic('error');
    go('mockAbandoned', { msg: `Imtihon bekor qilindi: ${why}.` });
  }

  function serverAbandoned(msg) {
    if (!EX || EX.ended) return;
    EX.ended = true;
    lockOff();
    haptic('error');
    go('mockAbandoned', { msg });
  }

  async function askExit() {
    const ok = await confirm2('Imtihondan chiqsangiz, u bekor qilinadi va qaytadan topshirishga to‘g‘ri keladi. Chiqasizmi?');
    if (ok) abandon('exit');
  }

  function heartbeat() {
    if (!EX || EX.ended || document.hidden) return;
    const sec = EX.sec;
    api('/mock/heartbeat', { method: 'POST', body: { id: EX.id } })
      .then((d) => {
        if (EX && !EX.ended && d.section === sec && sec === EX.sec) EX.deadline = Date.now() + d.remainingMs;
      })
      .catch((e) => {
        if (e.status === 410 || e.status === 404) serverAbandoned(e.message);
      });
  }

  /* ================= Imtihon ekrani ================= */
  const cur = () => {
    const sec = EX.set.sections[EX.sec];
    const i = EX.idx[EX.sec];
    return { sec, i, it: sec.items[i] };
  };
  const clock = () => {
    const d = new Date();
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  const isAnswered = (it) => {
    const v = EX.answers[it.id];
    return it.write ? !!(v && v.trim()) : v != null;
  };
  // 전체 문제 jadvalida raqam ostidagi belgi: tanlangan variant (①–④)
  const ansMark = (it) => {
    const v = EX.answers[it.id];
    if (it.write) return v && v.trim() ? '✓' : '';
    if (v == null) return '';
    return CIRC[v] || '•';
  };
  // Tartiblash savoli kartochka bilan (2-paket): pullik tarif yoki IBT rejimida
  const useOrderBox = (sec, it) => it.order && sec.key === 'read' && (EX.plan !== 'free' || EX.ibt);

  Screens.exam = () => {
    // IBT rejimi — oq fon va to'q ko'k panel (haqiqiy IBT ekraniga o'xshash)
    const root = h('div.exam', { class: EX.ibt ? 'classic ibt' : 'dark' });
    EX.root = root;
    renderAll();
    return root;
  };

  function renderAll() {
    const { sec } = cur();
    EX.root.replaceChildren(
      h(
        'header.ex-head',
        EX.ibt
          ? h(
              'div.ex-ibt-bar',
              h('span', '수험번호 ', h('b', EX.examNo)),
              h('span.ex-ibt-name', `palli IBT · ${lvl(EX.set.level)}`),
              h('span', '현재시간 ', h('b', { ref: (el) => (EX.clockEl = el) }, clock()))
            )
          : null,
        h(
          'div.ex-head-row',
          h('div.ex-sec', h('b.ko', SEC_KO[sec.key]), h('span', sec.uz)),
          h('div.ex-count', { ref: (el) => (EX.countEl = el) }),
          h('div.ex-timer', { ref: (el) => (EX.timerEl = el) }, EX.ibt ? h('small', '남은 시간') : icon('clock'), h('span'))
        ),
        h('div.ex-steps', EX.set.sections.map((s, k) => h('i', { class: k < EX.sec ? 'done' : k === EX.sec ? 'now' : '' }, SEC_KO[s.key]))),
        h('div.ex-prog', h('i', { ref: (el) => (EX.progEl = el) }))
      ),
      h('div.ex-body', { ref: (el) => (EX.bodyEl = el) }),
      h('div.ex-foot', { ref: (el) => (EX.footEl = el) })
    );
    tick();
    renderQ();
  }

  function answeredCount(sec) {
    return sec.items.filter(isAnswered).length;
  }

  function renderQ() {
    clearListen();
    const { sec, i, it } = cur();
    EX.countEl.replaceChildren(h('b', i + 1), ` / ${sec.items.length}`);
    EX.progEl.style.width = `${(answeredCount(sec) / sec.items.length) * 100}%`;
    const ibtListen = EX.ibt && sec.key === 'listen';
    const order = useOrderBox(sec, it);

    const kids = [h('div.ex-g', h('p.ex-inst.ko', it.g), h('span.ex-type', it.t))];
    if (sec.key === 'listen') kids.push(ibtListen ? ibtStages() : audioCard(it));
    if (it.passage && !order) kids.push(h('div.ex-passage.ko', it.passage));
    kids.push(h('div.ex-q', h('span.ex-qn', it.n), it.q ? h('span.ko', it.q) : h('span.faint', order ? 'Gaplarni to‘g‘ri tartibda joylashtiring' : 'Javobni tanlang')));
    if (it.write) kids.push(writeBox(it));
    else if (order) kids.push(orderBox(it));
    else {
      const chosen = sec.key === 'listen' ? EX.sel : EX.answers[it.id];
      kids.push(
        h(
          'div.ex-opts',
          { role: 'radiogroup' },
          it.o.map((o, k) =>
            h(
              'button.ex-opt',
              { class: chosen === k ? 'on' : '', role: 'radio', 'aria-checked': chosen === k ? 'true' : 'false', onclick: () => pick(k) },
              h('span.ex-num', CIRC[k]),
              h('span.ko', o)
            )
          )
        )
      );
    }
    EX.bodyEl.replaceChildren(...kids);
    EX.bodyEl.scrollTop = 0;
    renderFoot();
    if (ibtListen) startListen();
  }

  function renderFoot() {
    const { sec, i } = cur();
    const last = i === sec.items.length - 1;
    if (sec.key === 'listen') {
      if (EX.ibt) {
        EX.footEl.replaceChildren(h('div.ex-lnote', icon('clock'), h('span', { ref: (el) => (EX.lnoteEl = el) }, listenHint())));
        return;
      }
      EX.footEl.replaceChildren(
        h(
          'button.btn.ex-main.btn-block',
          { onclick: listenNext },
          last ? 'Tinglashni yakunlash' : EX.sel == null ? 'Keyingi savol' : 'Tasdiqlash va keyingi',
          icon('arrow')
        )
      );
      return;
    }
    if (EX.ibt) {
      EX.footEl.replaceChildren(
        h('button.ex-kbtn', { disabled: i === 0, onclick: () => move(-1) }, icon('left'), h('span', '이전')),
        h('button.ex-kbtn.wide', { onclick: openGridIBT }, icon('grid'), h('span', '전체 문제')),
        h('button.ex-kbtn.wide.sub', { onclick: openSubmitIBT }, h('span', '답안 제출')),
        h('button.ex-kbtn.fwd', { disabled: last, onclick: () => move(1) }, h('span', '다음'), icon('arrow'))
      );
      return;
    }
    EX.footEl.replaceChildren(
      h('button.ex-nav-btn', { 'aria-label': 'Oldingi savol', disabled: i === 0, onclick: () => move(-1) }, icon('left')),
      h('button.ex-grid-btn', { onclick: openNavigator }, icon('grid'), h('span', `${answeredCount(sec)}/${sec.items.length}`), h('small', 'Savollar')),
      last
        ? h('button.btn.ex-main', { onclick: () => finishSection(false) }, 'Yakunlash')
        : h('button.ex-nav-btn.fwd', { 'aria-label': 'Keyingi savol', onclick: () => move(1) }, icon('arrow'))
    );
  }

  function pick(k) {
    const { sec, it } = cur();
    haptic('tap');
    if (sec.key === 'listen') EX.sel = k;
    else {
      EX.answers[it.id] = k;
      save(it.id, k);
    }
    EX.bodyEl.querySelectorAll('.ex-opt').forEach((b, j) => {
      b.classList.toggle('on', j === k);
      b.setAttribute('aria-checked', j === k ? 'true' : 'false');
    });
    updateProgress();
    if (!(EX.ibt && sec.key === 'listen')) renderFoot();
  }

  function updateProgress() {
    const { sec } = cur();
    const n = answeredCount(sec);
    EX.progEl.style.width = `${(n / sec.items.length) * 100}%`;
    const g = EX.footEl.querySelector('.ex-grid-btn span');
    if (g) g.textContent = `${n}/${sec.items.length}`;
  }

  function move(d) {
    flushWrite();
    const { sec, i } = cur();
    const n = Math.min(sec.items.length - 1, Math.max(0, i + d));
    if (n === i) return;
    EX.idx[EX.sec] = n;
    renderQ();
  }

  function jump(n) {
    flushWrite();
    EX.idx[EX.sec] = n;
    closeSheet();
    renderQ();
  }

  async function listenNext() {
    const { sec, i, it } = cur();
    const last = i === sec.items.length - 1;
    if (EX.sel == null) {
      const ok = await confirm2(last ? 'Bu savolga javob belgilanmadi. Tinglash bo‘limini yakunlaysizmi?' : 'Javob belgilanmadi. Keyingi savolga o‘tasizmi? Bu savolga qaytib bo‘lmaydi.');
      if (!ok || !EX || EX.ended) return;
    } else {
      EX.answers[it.id] = EX.sel;
      save(it.id, EX.sel);
    }
    EX.sel = null;
    // Keyingi savol shu audio guruhida bo'lmasa — audioni to'xtatamiz
    if (last || sec.items[i + 1].clip !== it.clip) stopAudio();
    if (last) return finishSection(true, true);
    EX.idx[EX.sec] = i + 1;
    renderQ();
  }

  /* ---------- IBT tinglash: 대기 → 듣기 → 풀이, keyin avtomatik keyingi savol ---------- */
  function clearListen() {
    if (EX?.L) {
      clearInterval(EX.L.iv);
      EX.L = null;
    }
    if (EX) EX.stActKey = null;
  }

  function ibtStages() {
    return h(
      'div.ex-stages',
      h(
        'div.ex-stage-row',
        { ref: (el) => (EX.stEl = el) },
        ['대기', '듣기', '풀이'].map((t, k) => h('div.ex-stage', h('b', t), h('small', ['kutish', 'tinglash', 'javob'][k]), h('span', '--')))
      ),
      h('div.ex-stage-act', { ref: (el) => (EX.stActEl = el) })
    );
  }

  function startListen() {
    const { sec, i, it } = cur();
    const prevSame = i > 0 && sec.items[i - 1].clip === it.clip;
    const nextSame = i < sec.items.length - 1 && sec.items[i + 1].clip === it.clip;
    EX.L = { stage: null, end: 0, blocked: false, iv: setInterval(listenTick, 250) };
    if (!EX.files && !EX.tts) return setStage('answer', 40000); // audio yo'q: matnni o'qib javob berish
    if (prevSame || EX.plays[it.clip]) return setStage('answer', IBT_ANSWER_MS);
    setStage('ready', nextSame ? IBT_READY_GROUP_MS : IBT_READY_MS);
  }

  function setStage(st, ms = 0) {
    if (!EX?.L) return;
    const L = EX.L;
    L.stage = st;
    L.end = ms ? Date.now() + ms : 0;
    if (st === 'listen') {
      L.blocked = false;
      const it = cur().it;
      playClip(
        it,
        () => {
          if (EX?.L === L && L.stage === 'listen') setStage('answer', IBT_ANSWER_MS);
        },
        () => {
          if (EX?.L === L) {
            L.blocked = true;
            paintStages();
          }
        }
      );
    }
    paintStages();
  }

  function listenTick() {
    if (!EX || EX.ended || !EX.L) return;
    const L = EX.L;
    if (L.end && Date.now() >= L.end) {
      if (L.stage === 'ready') return setStage('listen');
      if (L.stage === 'answer') return listenAutoNext();
    }
    paintStages();
  }

  function listenHint() {
    const st = EX?.L?.stage;
    if (st === 'ready') return 'Savol va variantlarni o‘qing — audio o‘zi boshlanadi.';
    if (st === 'listen') return 'Audioni diqqat bilan tinglang.';
    return 'Javobni belgilang. Vaqt tugagach keyingi savolga o‘zi o‘tiladi, ortga qaytilmaydi.';
  }

  function paintStages() {
    if (!EX?.L || !EX.stEl) return;
    const L = EX.L;
    const it = cur().it;
    const order = ['ready', 'listen', 'answer'];
    const now = order.indexOf(L.stage);
    const rem = L.end ? Math.max(0, Math.ceil((L.end - Date.now()) / 1000)) : 0;
    [...EX.stEl.children].forEach((el, k) => {
      el.classList.toggle('on', k === now);
      el.classList.toggle('done', k < now);
      el.lastChild.textContent = k === now ? (L.stage === 'listen' ? '♪' : `00:${pad(rem)}`) : k < now ? '✓' : '--';
    });
    EX.stEl.parentNode?.classList.toggle('low', L.stage === 'answer' && rem <= 5);
    const left = it.plays - (EX.plays[it.clip] || 0);
    const key = `${L.stage}|${left}|${L.blocked}`;
    if (EX.stActKey !== key) {
      EX.stActKey = key;
      EX.stActEl.replaceChildren(...stageAction(L, it, left));
    }
    if (EX.lnoteEl) EX.lnoteEl.textContent = listenHint();
  }

  function stageAction(L, it, left) {
    if (!EX.files && !EX.tts) return [h('div.ex-script.ko', it.s), h('small.faint', 'Bu qurilmada audio mavjud emas — matnni o‘qib javob bering.')];
    if (L.stage === 'ready') return [h('small', 'Audio birozdan keyin o‘zi eshittiriladi.')];
    if (L.stage === 'listen') {
      if (L.blocked) return [h('button.btn.btn-primary', { onclick: () => setStage('listen') }, icon('play'), 'Audioni boshlash'), h('small', 'Telefon audioni o‘zi boshlashga ruxsat bermadi — tugmani bosing.')];
      return [h('div.ex-wave.on', [1, 2, 3, 4, 5].map(() => h('i'))), h('small', 'Audio eshittirilmoqda…')];
    }
    return [
      left > 0
        ? h('button.btn.btn-ghost.ex-replay', { onclick: () => setStage('listen') }, icon('play'), `Yana eshitish · ${it.plays - left + 1}-imkoniyat`)
        : h('small', 'Audio eshittirildi.'),
      h('small.ex-pnote', PLAY_NOTE),
    ];
  }

  function listenAutoNext() {
    const { sec, i, it } = cur();
    clearListen();
    if (EX.sel != null) {
      EX.answers[it.id] = EX.sel;
      save(it.id, EX.sel);
    }
    EX.sel = null;
    const last = i === sec.items.length - 1;
    if (last || sec.items[i + 1].clip !== it.clip) stopAudio();
    if (last) return finishSection(true, true);
    EX.idx[EX.sec] = i + 1;
    renderQ();
  }

  /* ---------- IBT: 전체 문제 va 답안 제출 ---------- */
  function openGridIBT() {
    flushWrite();
    const { sec, i } = cur();
    let tab = 'all';
    let left = IBT_GRID_CLOSE_S;
    let iv = null;
    const tabs = h('div.ibt-tabs');
    const grid = h('div.ibt-grid');
    const cnt = h('p.ibt-close');
    const unans = () => sec.items.filter((it) => !isAnswered(it));
    const cell = (it) => {
      const k = sec.items.indexOf(it);
      return h(
        'button',
        {
          class: `${isAnswered(it) ? 'a' : 'u'}${k === i ? ' c' : ''}`,
          onclick: () => {
            clearInterval(iv);
            jump(k);
          },
        },
        h('b', pad(it.n)),
        h('span', ansMark(it))
      );
    };
    const paint = () => {
      const list = tab === 'all' ? sec.items : unans();
      tabs.replaceChildren(
        h('button', { class: tab === 'all' ? 'on' : '', onclick: () => ((tab = 'all'), paint()) }, `전체문제 : ${sec.items.length}개`),
        h('button', { class: tab === 'un' ? 'on' : '', onclick: () => ((tab = 'un'), paint()) }, `안 푼 문제 : ${unans().length}개`)
      );
      grid.replaceChildren(...(list.length ? list.map(cell) : [h('p.note', 'Barcha savollarga javob berdingiz.')]));
    };
    const upd = () => (cnt.textContent = `${left}초 후 팝업이 자동으로 닫혀집니다 · ${left} soniyadan keyin oyna o‘zi yopiladi`);
    paint();
    upd();
    const sheet = openSheet(
      h('h3', `전체 문제 · ${sec.uz}`),
      tabs,
      grid,
      cnt,
      h('button.btn.btn-ghost.btn-block', { onclick: () => (clearInterval(iv), closeSheet()) }, 'Yopish')
    );
    sheet.classList.add('ibt-sheet');
    iv = setInterval(() => {
      left--;
      if (left <= 0 || !document.body.contains(sheet)) {
        clearInterval(iv);
        if (document.body.contains(sheet)) closeSheet();
        return;
      }
      upd();
    }, 1000);
  }

  function openSubmitIBT() {
    flushWrite();
    const { sec } = cur();
    const un = sec.items.filter((it) => !isAnswered(it));
    const sheet = openSheet(
      h('h3', `답안 제출 · ${sec.uz} bo‘limi`),
      h('div.ibt-sum', h('span', '전체문제 ', h('b', `${sec.items.length}개`)), h('span', { class: un.length ? 'bad' : 'ok' }, '안 푼 문제 ', h('b', `${un.length}개`))),
      h(
        'div.ibt-grid.small',
        sec.items.map((it, k) => h('button', { class: isAnswered(it) ? 'a' : 'u', onclick: () => jump(k) }, h('b', pad(it.n)), h('span', ansMark(it))))
      ),
      un.length ? h('p.ibt-warn', `Javob berilmagan savollar: ${un.map((it) => it.n).join(', ')}`) : h('p.note', 'Barcha savollarga javob berdingiz.'),
      h('p.note', 'Topshirgandan keyin bu bo‘limga qaytib bo‘lmaydi.'),
      h('button.btn.btn-primary.btn-block', { onclick: () => (closeSheet(), finishSection(true)) }, '답안 제출 · Bo‘limni topshirish'),
      h('button.btn.btn-ghost.btn-block', { onclick: closeSheet }, 'Savollarga qaytish')
    );
    sheet.classList.add('ibt-sheet');
  }

  /* ---------- 2-paket: gaplarni tartiblash (bosib joylashtirish) ---------- */
  function orderBox(it) {
    const lines = {};
    for (const l of String(it.passage || '').split('\n')) {
      const m = l.match(/^\s*\(([가-라])\)\s*(.*)$/);
      if (m) lines[m[1]] = m[2];
    }
    const labels = ['가', '나', '다', '라'].filter((x) => lines[x] != null);
    EX.ord = EX.ord || {};
    const v0 = EX.answers[it.id];
    let seq = EX.ord[it.id] ? EX.ord[it.id].slice() : Number.isInteger(v0) && v0 >= 0 ? it.o[v0].match(/[가-라]/g) || [] : [];
    const wrap = h('div.ord');
    const commit = () => {
      EX.ord[it.id] = seq.slice();
      if (seq.length === labels.length) {
        const k = it.o.indexOf(seq.map((x) => `(${x})`).join('-'));
        const v = k >= 0 ? k : -1; // variantlarda yo'q tartib — noto'g'ri javob
        EX.answers[it.id] = v;
        save(it.id, v);
      } else if (EX.answers[it.id] !== undefined) {
        delete EX.answers[it.id];
        save(it.id, null);
      }
      updateProgress();
      paint();
    };
    const paint = () => {
      wrap.replaceChildren(
        h('p.ord-help', 'Kartani bosing — u navbatdagi bo‘sh katakka tushadi. To‘lgan katakni bossangiz, karta qaytadi.'),
        h(
          'div.ord-slots',
          labels.map((_, k) => {
            const x = seq[k];
            return h(
              'button.ord-slot',
              { class: x ? 'full' : k === seq.length ? 'next' : '', onclick: () => x && (seq.splice(k, 1), commit()) },
              h('i', k + 1),
              x ? h('span.ko', h('b', `(${x}) `), lines[x]) : h('span.faint', k === seq.length ? 'Bu yerga karta tushadi' : '')
            );
          })
        ),
        h('div.ord-ans', '답  ', labels.map((_, k) => (seq[k] ? `(${seq[k]})` : '(  )')).join(' - ')),
        h(
          'div.ord-pool',
          labels.map((x) =>
            h(
              'button.ord-card',
              { disabled: seq.includes(x), onclick: () => !seq.includes(x) && (haptic('tap'), seq.push(x), commit()) },
              h('b', `(${x})`),
              h('span.ko', lines[x])
            )
          )
        ),
        seq.length ? h('button.link.ord-clear', { onclick: () => ((seq = []), commit()) }, 'Tozalash') : null
      );
    };
    paint();
    return wrap;
  }

  function openNavigator() {
    flushWrite();
    const { sec, i } = cur();
    const un = sec.items.length - answeredCount(sec);
    openSheet(
      h('h3', `${SEC_KO[sec.key]} · ${sec.uz}`),
      h('div.ex-legend', h('span', h('i.a'), 'Javob berilgan'), h('span', h('i'), 'Javobsiz'), h('span', h('i.c'), 'Hozirgi')),
      h(
        'div.ex-navgrid',
        sec.items.map((it, k) => h('button', { class: `${isAnswered(it) ? 'a' : ''} ${k === i ? 'c' : ''}`, onclick: () => jump(k) }, it.n))
      ),
      h('p.note', un ? `${un} ta savolga javob berilmagan.` : 'Barcha savollarga javob berdingiz.'),
      h('button.btn.btn-primary.btn-block', { onclick: () => finishSection(false) }, `${sec.uz} bo‘limini yakunlash`)
    );
  }

  /* ---------- javoblarni saqlash ---------- */
  function save(qid, v) {
    if (!EX) return;
    const id = EX.id;
    const send = async (tries = 0) => {
      try {
        await api('/mock/answer', { method: 'POST', body: { id, qid, v } });
      } catch (e) {
        if (e.status === 410) return serverAbandoned(e.message);
        if (e.network && tries < 3) {
          await new Promise((r) => setTimeout(r, 1500 * (tries + 1)));
          return send(tries + 1);
        }
        if (e.network) toast('Internet aloqasini tekshiring — javob saqlanmadi', 3500);
        else if (e.status !== 409) toast(e.message);
      }
    };
    EX.chain = EX.chain.then(() => send());
  }

  function writeBox(it) {
    const val = EX.answers[it.id] || '';
    let counter;
    const count = (s) => s.replace(/\n/g, '').length;
    const paint = (s) => {
      const n = count(s);
      const okRange = it.min ? n >= it.min && n <= it.max : n > 0 && n <= it.max;
      counter.replaceChildren(h('b', n), it.min ? ` / ${it.min}–${it.max} belgi` : ` / ${it.max} belgigacha`);
      counter.classList.toggle('ok', okRange);
      counter.classList.toggle('over', n > it.max);
    };
    const ta = h('textarea.ex-write.ko', {
      rows: it.max > 300 ? 12 : it.max > 150 ? 8 : 4,
      placeholder: 'Javobingizni koreys tilida yozing…',
      maxlength: 2000,
      spellcheck: 'false',
      autocapitalize: 'off',
      autocorrect: 'off',
      oninput: (e) => {
        EX.answers[it.id] = e.target.value;
        paint(e.target.value);
        updateProgress();
        clearTimeout(EX.wTimer);
        EX.wTimer = setTimeout(() => flushWrite(), 1500);
        EX.wDirty = it.id;
      },
    });
    ta.value = val;
    const box = h('div.ex-wbox', ta, h('div.ex-wfoot', h('span', `${it.pts} ball`), h('span.ex-counter', { ref: (el) => (counter = el) })));
    paint(val);
    return box;
  }

  function flushWrite() {
    if (!EX || !EX.wDirty) return;
    clearTimeout(EX.wTimer);
    const qid = EX.wDirty;
    EX.wDirty = null;
    save(qid, EX.answers[qid] || '');
  }

  /* ---------- vaqt va bo'limlar ---------- */
  function tick() {
    if (!EX || EX.ended || !EX.timerEl) return;
    const rem = EX.deadline - Date.now();
    EX.timerEl.lastChild.textContent = fmtTime(rem);
    EX.timerEl.classList.toggle('warn', rem < 5 * 60000);
    EX.timerEl.classList.toggle('crit', rem < 60000);
    if (EX.clockEl) EX.clockEl.textContent = clock();
    // IBT: oxirgi 5 va 1 daqiqa haqida ogohlantirish
    if (EX.ibt && rem > 0) {
      for (const m of [5, 1]) {
        const k = `${EX.sec}-${m}`;
        if (rem <= m * 60000 && rem > m * 60000 - 3000 && !EX.warned[k]) {
          EX.warned[k] = true;
          haptic('warning');
          toast(`Bo‘lim tugashiga ${m} daqiqa qoldi`, 3000);
        }
      }
    }
    if (rem <= 0 && !EX.advancing && Date.now() >= EX.retryAt) {
      toast('Bo‘lim vaqti tugadi');
      finishSection(true);
    }
  }

  async function finishSection(auto, silent) {
    if (!EX || EX.ended || EX.advancing) return;
    const { sec } = cur();
    if (!auto) {
      flushWrite();
      const un = sec.items.length - answeredCount(sec);
      const ok = await confirm2(`${sec.uz} bo‘limini yakunlaysizmi?${un ? ` ${un} ta savol javobsiz qoldi.` : ''} Bu bo‘limga qaytib bo‘lmaydi.`);
      if (!ok || !EX || EX.ended) return;
    }
    EX.advancing = true;
    // Tinglashda belgilangan, lekin hali yuborilmagan javob
    if (sec.key === 'listen' && EX.sel != null) {
      const { it } = cur();
      if (EX.answers[it.id] == null) {
        EX.answers[it.id] = EX.sel;
        save(it.id, EX.sel);
      }
    }
    clearListen();
    closeSheet();
    stopAudio();
    flushWrite();
    showBusy(true);
    try {
      await EX.chain;
      const d = await api('/mock/next', { method: 'POST', body: { id: EX.id, section: EX.sec } });
      if (d.done) {
        const id = EX.id;
        EX.ended = true;
        lockOff();
        haptic('success');
        go('mockResult', { id, fresh: true });
        return;
      }
      EX.sec = d.section;
      EX.deadline = Date.now() + d.remainingMs;
      EX.sel = null;
      renderAll();
      banner();
      if (!silent) haptic('success');
    } catch (e) {
      if (e.status === 410 || e.status === 404) return serverAbandoned(e.message);
      EX.retryAt = Date.now() + 4000;
      toast(e.network ? 'Internet aloqasini tekshiring — qayta urinilmoqda…' : e.message, 3500);
    } finally {
      if (EX) EX.advancing = false;
      showBusy(false);
    }
  }

  function showBusy(on) {
    EX?.root?.querySelector('.ex-busy')?.remove();
    if (on && EX?.root) EX.root.append(h('div.ex-busy', h('span.spin')));
  }

  function banner() {
    const { sec } = cur();
    const el = h('div.ex-switch', h('b.ko', SEC_KO[sec.key]), h('span', `${sec.uz} bo‘limi boshlandi · ${sec.minutes} daqiqa`));
    EX.root.append(el);
    setTimeout(() => el.remove(), 2200);
  }

  /* ---------- audio (tinglash) ---------- */
  function audioCard(it) {
    if (!EX.files && !EX.tts) {
      return h(
        'div.ex-audio.nosound',
        h('div.ex-audio-txt', h('b', icon('warn'), 'Bu qurilmada audio mavjud emas'), h('span', 'Hozircha audio matnini o‘qib javob bering.')),
        h('div.ex-script.ko', it.s)
      );
    }
    const used = EX.plays[it.clip] || 0;
    const left = it.plays - used;
    const playing = EX.playing === it.clip;
    const card = h(
      'div.ex-audio',
      { class: playing ? 'playing' : '' },
      h('button.ex-play', { 'aria-label': 'Audioni eshitish', disabled: left <= 0 || !!EX.playing, onclick: () => playClip(it) }, icon('play')),
      h(
        'div.ex-audio-txt',
        h('b', playing ? 'Eshittirilmoqda…' : left > 0 ? (used ? 'Yana bir marta eshitish mumkin' : 'Audioni eshiting') : 'Audio eshittirildi'),
        h('span', `Eshitish imkoniyati: ${left} / ${it.plays}`),
        h('small.ex-pnote', PLAY_NOTE)
      ),
      h('div.ex-wave', [1, 2, 3, 4, 5].map(() => h('i')))
    );
    return card;
  }

  function refreshAudio() {
    if (!EX || EX.ended || state.screen !== 'exam') return;
    const { sec, it } = cur();
    if (sec.key !== 'listen') return;
    EX.bodyEl.querySelector('.ex-audio')?.replaceWith(audioCard(it));
  }

  function playClip(it, onEnd, onFail) {
    if (EX.playing) return;
    const left = it.plays - (EX.plays[it.clip] || 0);
    if (left <= 0) return;
    EX.plays[it.clip] = (EX.plays[it.clip] || 0) + 1;
    EX.playing = it.clip;
    refreshAudio();
    let fin = false;
    const done = () => {
      if (fin) return;
      fin = true;
      if (!EX || EX.playing !== it.clip) return;
      EX.playing = null;
      EX.audio = null;
      refreshAudio();
      onEnd?.();
    };
    // Telefon audioni o'zi boshlashga ruxsat bermadi: imkoniyat qaytariladi, foydalanuvchi bosadi
    const blocked = () => {
      if (fin) return;
      fin = true;
      if (!EX) return;
      EX.plays[it.clip] = Math.max(0, (EX.plays[it.clip] || 1) - 1);
      EX.playing = null;
      EX.audio = null;
      refreshAudio();
      onFail?.();
    };
    if (EX.files) {
      if (!PLAYER) PLAYER = new Audio();
      const a = PLAYER;
      a.onended = done;
      a.onerror = () => (EX.tts ? speakLines(it.s, done) : done());
      a.src = `/audio/mock/${EX.set.id}/${it.clip}.m4a`;
      EX.audio = a;
      a.play().catch((e) => (e?.name === 'NotAllowedError' ? blocked() : EX.tts ? speakLines(it.s, done) : done()));
    } else speakLines(it.s, done);
  }

  function stopAudio() {
    if (!EX) return;
    try { EX.audio?.pause(); if (EX.audio) EX.audio.onended = EX.audio.onerror = null; } catch {}
    try { window.speechSynthesis?.cancel(); } catch {}
    EX.audio = null;
    EX.playing = null;
  }

  // Qurilmaning koreyscha ovozi bilan o'qish: har bir jumla alohida (uzun matnda uzilib qolmasin)
  function speakLines(text, onDone) {
    if (!Sound.voice) return onDone();
    speechSynthesis.cancel();
    const parts = [];
    for (const line of String(text || '').split('\n')) {
      const m = line.match(/^\s*(남자|여자)\s*:\s*(.*)$/);
      const who = m ? m[1] : null;
      const body = (m ? m[2] : line).trim();
      for (const s of body.split(/(?<=[.?!])\s+/)) if (s.trim()) parts.push({ who, s: s.trim() });
    }
    if (!parts.length) return onDone();
    parts.forEach((p, k) => {
      const u = new SpeechSynthesisUtterance(p.s);
      u.lang = 'ko-KR';
      u.voice = Sound.voice;
      u.rate = 0.92;
      u.pitch = p.who === '남자' ? 0.7 : p.who === '여자' ? 1.15 : 1;
      if (k === parts.length - 1) {
        u.onend = onDone;
        u.onerror = onDone;
      }
      speechSynthesis.speak(u);
    });
  }

  /* ================= Bekor qilingan imtihon ================= */
  Screens.mockAbandoned = ({ msg }) => {
    EX = null;
    return h(
      'div.screen.mk-void-screen',
      h('div.mk-void-ic', icon('warn')),
      h('h1', 'Imtihon bekor qilindi'),
      h('p', msg || 'Imtihon davomida ilova yopildi yoki boshqa ilovaga o‘tildi.'),
      h('div.mk-info', icon('shield'), h('span', 'Haqiqiy imtihondagidek: imtihon davomida ilovani yopish yoki boshqa ilovaga o‘tish mumkin emas. Qaytadan topshirishingiz mumkin.')),
      h('button.btn.btn-primary.btn-block', { onclick: () => go('mock') }, 'Mock sahifasiga qaytish')
    );
  };

  /* ================= Natija ================= */
  Screens.mockResult = ({ id }) => {
    const body = h('div.mk-body', skel(2));
    // Yozish bo'limi bo'lsa — natija darhol ko'rsatiladi, AI bahosi esa fonda olinadi
    const grade = (d) =>
      api('/mock/write-grade', { method: 'POST', body: { id } })
        .then((g) => {
          if (!body.isConnected) return;
          haptic('success');
          body.replaceChildren(...resultContent({ ...d, result: g.result, writePending: false }));
        })
        .catch((e) => {
          if (!body.isConnected) return;
          body.replaceChildren(...resultContent({ ...d, writePending: false, writeError: e.message || 'AI bahosini olib bo‘lmadi', retry: () => { body.replaceChildren(...resultContent(d)); grade(d); } }));
        });
    const load = () =>
      api(`/mock/result/${encodeURIComponent(id)}`)
        .then((d) => {
          body.replaceChildren(...resultContent(d));
          if (d.writePending) grade(d);
        })
        .catch((e) => fail(body, e, load));
    load();
    return h('div.screen.mk-result', subTop('Imtihon natijasi'), body);
  };

  function resultContent(d) {
    if (d.status !== 'finished') {
      return [h('div.empty', h('p', `Bu imtihon yakunlanmagan${d.reason ? `: ${d.reason}` : ''}.`)), h('button.btn.btn-primary.btn-block', { onclick: () => go('mock') }, 'Mock sahifasi')];
    }
    const r = d.result;
    const out = [];
    out.push(
      h(
        'div.mk-score',
        { class: `l${r.level}` },
        h('small', r.title),
        h('div.mk-big', h('b', r.total), h('span', `/ ${r.max}`)),
        r.grade ? h('span.mk-grade', `${r.grade}급`, h('small', r.aiWrite ? 'AI bahosi bilan' : 'taxminiy')) : h('span.mk-grade.none', 'Daraja olinmadi'),
        h('p.mk-cuts', CUTS[r.level])
      )
    );
    if (d.writePending) out.push(h('p.mk-note', 'Yozish bo‘limingizni AI hozir baholamoqda. Bu 20–40 soniya vaqt oladi, umumiy ball keyin yangilanadi.'));
    else if (r.aiWrite) out.push(h('p.mk-note', 'Yozish (쓰기) bo‘limi TOPIK mezonlari asosida AI tomonidan baholandi. Haqiqiy imtihonda baho biroz farq qilishi mumkin.'));
    else if (r.estimated) out.push(h('p.mk-note', 'Yozish bo‘limi baholanmagani uchun ball tinglash va o‘qish natijasi asosida 300 ballik shkalaga keltirildi.'));
    if (d.writeError) out.push(h('div.mk-werr', h('span', d.writeError), h('button.btn.btn-ghost', { onclick: d.retry }, icon('retry'), 'Qayta baholash')));
    out.push(
      h(
        'div.mk-secbars',
        r.sections.map((s) =>
          s.key === 'write' && !s.graded
            ? h(
                'div.mk-secbar',
                h('div.mk-secbar-row', h('b', `${SEC_KO[s.key]} · ${s.uz}`), d.writePending ? h('span.mk-wait', h('i.mk-spin'), 'AI baholamoqda…') : h('span', 'baholanmagan')),
                d.writePending ? h('div.mk-bar.loading', h('i')) : null,
                h('small.faint', `Yozilgan: ${s.written.map((n, k) => `${k + 1}-topshiriq ${n} belgi`).join(' · ')}`)
              )
            : s.key === 'write'
            ? h(
                'div.mk-secbar',
                h('div.mk-secbar-row', h('b', `${SEC_KO[s.key]} · ${s.uz}`), h('span', h('b', s.score), ' ball · AI bahosi')),
                h('div.mk-bar', h('i', { style: { width: `${s.score}%` } }))
              )
            : h(
                'div.mk-secbar',
                h('div.mk-secbar-row', h('b', `${SEC_KO[s.key]} · ${s.uz}`), h('span', h('b', s.score), ` ball · ${s.correct}/${s.total} to‘g‘ri`)),
                h('div.mk-bar', h('i', { style: { width: `${s.score}%` } }))
              )
        )
      )
    );
    const w = r.sections.find((s) => s.key === 'write' && s.graded && s.items);
    if (w) out.push(...writeFeedback(w));
    if (d.premium) out.push(...premiumAnalysis(r, d.review));
    else out.push(lockedTeaser());
    out.push(
      h(
        'div.mk-actions',
        h('button.btn.btn-ghost', { onclick: () => go('mock') }, 'Mock sahifasi'),
        h('button.btn.btn-primary', { onclick: () => go('mock') }, icon('retry'), 'Yana topshirish')
      )
    );
    return out;
  }

  // Yozish bo'limi: har bir topshiriq bo'yicha AI bahosi va izohlari
  function writeFeedback(w) {
    return [
      h('h2.mk-h2', 'Yozish (쓰기) — AI bahosi'),
      h(
        'div.mk-wlist',
        w.items.map((x) =>
          h(
            'details.mk-witem',
            h('summary', h('span.rv-n', x.n), h('span.rv-t', x.t), h('b.mk-wscore', `${x.score}`, h('small', ` / ${x.pts}`))),
            h(
              'div.rv-body',
              x.parts.length > 1 ? h('div.mk-wparts', x.parts.map((p) => h('div', h('span', p.name), h('b', `${p.score} / ${p.max}`)))) : null,
              x.summary ? h('p', x.summary) : null,
              x.errors.length ? h('div.rv-label', 'Xatolar') : null,
              x.errors.length ? h('ul.mk-werrs', x.errors.map((e) => h('li', h('s.ko', e.wrong), ' → ', h('b.ko', e.right), e.why ? h('small', e.why) : null))) : null,
              x.tips.length ? h('div.rv-label', 'Maslahatlar') : null,
              x.tips.length ? h('ul.mk-wtips', x.tips.map((t) => h('li', t))) : null
            )
          )
        )
      ),
    ];
  }

  function lockedTeaser() {
    const feats = ['To‘g‘ri javob va sizning javobingiz', 'Audio matni va o‘qish matni', 'Zaif savol turlari tahlili', 'Har bir bo‘limga sarflangan vaqt', 'Yozish (쓰기) bo‘limi, AI bahosi va namuna javoblar', 'Cheklovsiz mock imtihonlar'];
    return h(
      'div.mk-lock',
      h('div.mk-lock-head', icon('lock'), h('b', 'Batafsil tahlil — Standart va IBT Pro tariflarida')),
      h('ul', feats.map((f) => h('li', icon('ok'), f))),
      h('button.btn.btn-rose.btn-block', { onclick: () => go('pay', { plan: 'std' }) }, `Standart · ${som(HOME?.prices?.std || 14000)} so‘m/oy`),
      h('small.faint', 'To‘lov tasdiqlangach, shu imtihon tahlili ham ochiladi.')
    );
  }

  function premiumAnalysis(r, review) {
    const out = [];
    const weak = (r.types || [])
      .map((t) => ({ ...t, p: t.correct / t.total }))
      .sort((a, b) => a.p - b.p)
      .slice(0, 6);
    if (weak.length) {
      out.push(h('h2.mk-h2', 'Savol turlari bo‘yicha'));
      out.push(
        h(
          'div.mk-types',
          weak.map((t) =>
            h(
              'div.mk-type',
              h('div.mk-secbar-row', h('span', h('b.ko', SEC_KO[t.sec]), ` · ${t.t}`), h('span', `${t.correct}/${t.total}`)),
              h('div.mk-bar', { class: t.p < 0.5 ? 'low' : '' }, h('i', { style: { width: `${Math.round(t.p * 100)}%` } }))
            )
          )
        )
      );
    }
    const timed = r.sections.filter((s) => s.ms != null);
    if (timed.length) {
      out.push(h('h2.mk-h2', 'Sarflangan vaqt'));
      out.push(h('div.mk-struct', timed.map((s) => h('div', h('b.ko', SEC_KO[s.key]), h('span', s.uz), h('small', fmtTime(s.ms))))));
    }
    if (review) {
      out.push(h('h2.mk-h2', 'Savollar tahlili'));
      for (const sec of review) {
        out.push(h('h3.mk-h3', `${SEC_KO[sec.key]} · ${sec.uz}`));
        out.push(h('div.rv-list', sec.items.map((it) => reviewItem(sec.key, it))));
      }
    }
    return out;
  }

  function reviewItem(key, it) {
    const status = it.write ? 'w' : it.mine === it.a ? 'ok' : 'bad';
    const body = [h('p.ex-inst.ko', it.g)];
    if (it.script) body.push(h('div.rv-label', 'Audio matni'), h('div.ex-passage.ko', it.script));
    if (it.passage) body.push(h('div.ex-passage.ko', it.passage));
    if (it.q) body.push(h('p.rv-q.ko', it.q));
    if (it.write) {
      body.push(h('div.rv-label', 'Sizning javobingiz'), h('div.ex-passage.ko', it.mine || '—'));
      body.push(h('div.rv-label', 'Namuna javob'), h('div.ex-passage.ko.model', it.model));
    } else {
      body.push(
        h(
          'div.rv-opts',
          it.o.map((o, k) =>
            h('div.rv-opt', { class: k === it.a ? 'right' : k === it.mine ? 'wrong' : '' }, h('span.ex-num', CIRC[k]), h('span.ko', o), k === it.a ? icon('ok') : k === it.mine ? icon('x') : null)
          )
        )
      );
      if (it.mine == null) body.push(h('p.faint', 'Bu savolga javob berilmagan.'));
    }
    return h(
      'details.rv',
      { class: status },
      h('summary', h('span.rv-n', it.n), h('span.rv-t', it.t), h('span.rv-s', status === 'ok' ? icon('ok') : status === 'bad' ? icon('x') : 'yozma')),
      h('div.rv-body', body)
    );
  }

  /* ================= To'lov ================= */
  Screens.pay = ({ plan } = {}) => {
    const body = h('div.mk-body', skel(2));
    const load = () =>
      api('/pay/info')
        .then((d) => body.replaceChildren(...payContent(d, load, plan)))
        .catch((e) => fail(body, e, load));
    load();
    return h('div.screen.mk-pay', subTop('palli tariflari'), body);
  };

  function payContent(d, reload, want) {
    const out = [];
    let sel = want === 'std' || want === 'pro' ? want : d.plan === 'std' ? 'std' : 'pro';
    if (d.premium) {
      out.push(
        h(
          'div.mk-plan.on',
          h('div.mk-plan-ic', icon('shield')),
          h('div', h('b', `${PLAN_NAME[d.plan]} faol`), h('span', `${fmtDate(d.premiumUntil)} gacha. To‘lov qilsangiz, muddat yana 30 kunga uzayadi.`))
        )
      );
    }
    const FEATS = {
      std: ['Cheklovsiz oddiy mock', 'Yozish (쓰기) bo‘limi', 'Har bir savol tahlili', 'Zaif turlar va vaqt tahlili', 'Ovoz va klaviatura tekshiruvi', 'Gaplarni kartochka bilan tartiblash'],
      pro: ['Standart’dagi hamma narsa', 'Haqiqiy IBT rejimi: avtomatik tinglash (대기 → 듣기 → 풀이)', '전체 문제 oynasi va 답안 제출 ekrani', 'IBT ko‘rinishidagi ekran va koreyscha tugmalar', 'Yozishda AI ustoz tahlili', 'Tingla–Yoz–Gapir: AI talaffuzingizni baholaydi'],
    };
    let priceEl, cardNote, promoInput, promoMsg;
    let promo = null; // { code, plan, price, percent }
    const igPct = Math.round((1 - d.list.proIg / d.list.pro) * 100);
    const priceNow = () => (promo && promo.plan === sel ? promo.price : d.prices[sel]);
    const planBtn = (k) =>
      h(
        'button.pay-plan',
        { class: sel === k ? 'on' : '', 'data-k': k, onclick: () => pickPlan(k) },
        h('div.pay-plan-top', h('b', PLAN_NAME[k]), h('span', h('b', som(d.prices[k])), ' so‘m/oy')),
        h('ul', FEATS[k].map((f) => h('li', icon('ok'), f)))
      );
    const plans = h('div.pay-plans', planBtn('std'), planBtn('pro'));
    function pickPlan(k) {
      sel = k;
      haptic('tap');
      [...plans.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k));
      paintPrice();
      if (promo && promo.plan !== k) applyPromo(true);
    }
    async function applyPromo(silent) {
      const code = promoInput.value.trim();
      promoMsg.className = 'faint';
      if (!code) {
        promo = null;
        promoMsg.textContent = '';
        return paintPrice();
      }
      if (!silent) promoMsg.textContent = 'Tekshirilmoqda…';
      try {
        const r = await api(`/pay/promo?code=${encodeURIComponent(code)}&plan=${sel}`);
        promo = r.better ? r : null;
        promoMsg.className = r.better ? 'ok-text' : 'faint';
        promoMsg.textContent = r.better ? `${r.code} promokodi qo‘llandi: −${r.percent}%` : 'Sizdagi chegirma bu promokoddan ham foydaliroq, shuning uchun narx o‘zgarmadi.';
      } catch (e) {
        promo = null;
        promoMsg.className = 'form-error';
        promoMsg.textContent = e.message;
      }
      paintPrice();
    }
    const paintPrice = () => {
      priceEl?.replaceChildren(
        h('small', `${PLAN_NAME[sel]} · 30 kun`),
        h('div', promo && promo.plan === sel ? h('s.mk-old', som(d.prices[sel])) : null, h('b', som(priceNow())), h('span', ' so‘m')),
        h('p', promo && promo.plan === sel ? `${promo.code} promokodi bilan −${promo.percent}% chegirma.` : sel === 'pro' ? (d.igFollow ? `Instagram obunachisi chegirmasi (−${igPct}%) qo‘llandi.` : `Instagram’da sahifamizga obuna bo‘lsangiz — ${som(d.list.proIg)} so‘m (−${igPct}%).`) : 'To‘lovdan oldin oddiy mockni oyiga 1 marta bepul sinab ko‘rishingiz mumkin.')
      );
      if (cardNote) cardNote.textContent = `Aynan ${som(priceNow())} so‘m o‘tkazing va to‘lov chekining rasmini (skrinshot) saqlab qo‘ying.`;
    };
    out.push(h('h2.mk-h2', 'Tarifni tanlang'), plans);
    out.push(h('div.mk-price', { ref: (el) => (priceEl = el) }));
    out.push(
      h(
        'div.field.pay-promo',
        h('label', 'Promokod (bo‘lsa)'),
        h(
          'div.pay-promo-row',
          h('input.input', { ref: (el) => (promoInput = el), placeholder: 'Masalan: TOPIK20', maxlength: 24, autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', onkeydown: (e) => e.key === 'Enter' && applyPromo() }),
          h('button.btn.btn-ghost', { onclick: () => applyPromo() }, 'Qo‘llash')
        ),
        h('small', { ref: (el) => (promoMsg = el), role: 'status' })
      )
    );
    paintPrice();
    out.push(h('p.note', 'Bepul: oyiga 1 ta oddiy mock (tinglash va o‘qish) va IBT rejimini 1 marta sinab ko‘rish.'));

    const last = d.last;
    if (last && last.status === 'pending') {
      out.push(
        h('div.mk-status', h('span.spin'), h('div', h('b', 'To‘lovingiz tekshirilmoqda'), h('span', `${PLAN_NAME[last.plan] || ''} · ${som(last.amount)} so‘m · ${fmtDate(last.created_at)}. Tasdiqlangach Telegram orqali xabar beramiz (odatda bir necha soat ichida).`)))
      );
      out.push(h('button.btn.btn-ghost.btn-block', { onclick: reload }, icon('retry'), 'Holatni yangilash'));
      return out;
    }
    if (last && last.status === 'rejected') {
      out.push(h('div.mk-alert', icon('warn'), h('div', h('b', 'Oxirgi to‘lov tasdiqlanmadi'), h('span', last.note ? `Sabab: ${last.note}` : 'Chek ma’lumotlari mos kelmadi. Iltimos, qayta yuboring.'))));
    }

    // 1-qadam: kartaga o'tkazish
    out.push(h('h2.mk-h2', '1. Kartaga o‘tkazing'));
    if (d.card) {
      const digits = d.card.replace(/\s/g, '');
      out.push(
        h(
          'div.mk-card',
          h('small', 'Karta raqami'),
          h('b', digits.replace(/(\d{4})(?=\d)/g, '$1 ')),
          d.cardOwner ? h('span', d.cardOwner) : null,
          h(
            'button.btn.btn-ghost',
            {
              onclick: async () => {
                try {
                  await navigator.clipboard.writeText(digits);
                  toast('Karta raqami nusxalandi');
                } catch {
                  toast(digits, 5000);
                }
              },
            },
            icon('copy'),
            'Nusxalash'
          )
        )
      );
      out.push(h('p.note', { ref: (el) => (cardNote = el) }));
      paintPrice();
    } else {
      out.push(h('div.mk-info', icon('warn'), h('span', 'To‘lov rekvizitlari tez orada qo‘shiladi. Hozircha bizga Telegram orqali yozing.')));
    }

    // 2-qadam: chek va Instagram
    let file = null;
    let preview, igInput, sendBtn, errEl;
    const pickInput = h('input', {
      type: 'file',
      accept: 'image/*',
      class: 'hidden',
      onchange: (e) => {
        file = e.target.files?.[0] || null;
        if (!file) return;
        const url = URL.createObjectURL(file);
        preview.replaceChildren(h('img', { src: url, alt: 'Chek' }));
        preview.classList.add('has');
        sendBtn.disabled = false;
      },
    });
    out.push(h('h2.mk-h2', '2. Chek rasmini yuklang'));
    out.push(
      h('button.mk-upload', { ref: (el) => (preview = el), onclick: () => pickInput.click() }, icon('image', 'ic-lg'), h('span', 'Chek rasmini tanlash')),
      pickInput
    );
    out.push(
      h(
        'div.field',
        h('label', 'Instagram username (chegirma uchun, ixtiyoriy)'),
        h('div.input-wrap', h('span.at', '@'), h('input.input', { ref: (el) => (igInput = el), placeholder: 'instagram_username', maxlength: 30, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' })),
        h('small.faint', `Sahifamizga obuna bo‘lganingizni tekshirib, IBT Pro tarifiga −${igPct}% chegirma beramiz.`)
      )
    );
    out.push(h('div.form-error', { ref: (el) => (errEl = el), role: 'alert' }));
    out.push(
      h(
        'button.btn.btn-primary.btn-block',
        {
          ref: (el) => (sendBtn = el),
          disabled: true,
          onclick: async () => {
            if (!file) return;
            errEl.textContent = '';
            sendBtn.disabled = true;
            sendBtn.replaceChildren(h('span.spin'), 'Yuborilmoqda…');
            try {
              const blob = await compressImage(file);
              await api('/pay/submit', { method: 'POST', body: blob, raw: true, contentType: 'image/jpeg', headers: { 'x-ig': igInput.value.trim(), 'x-plan': sel, 'x-promo': promo && promo.plan === sel ? promo.code : '' } });
              haptic('success');
              toast('Chek yuborildi. Tasdiqlangach xabar beramiz!', 4000);
              reload();
            } catch (e) {
              if (e.status === 401) return relogin();
              errEl.textContent = e.message;
              sendBtn.disabled = false;
              sendBtn.replaceChildren('Chekni yuborish');
            }
          },
        },
        'Chekni yuborish'
      )
    );
    out.push(h('p.note', '3. Admin chekni tekshiradi. Tasdiqlangach tanlangan tarif darhol ochiladi va 30 kun amal qiladi.'));
    return out;
  }

  async function compressImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('Rasmni ochib bo‘lmadi. Boshqa rasm tanlang.'));
        i.src = url;
      });
      let max = 1600;
      let q = 0.82;
      for (let k = 0; k < 7; k++) {
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * s);
        cv.height = Math.round(img.naturalHeight * s);
        const x = cv.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, cv.width, cv.height);
        x.drawImage(img, 0, 0, cv.width, cv.height);
        const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', q));
        if (blob && blob.size <= 780 * 1024) return blob;
        max = Math.round(max * 0.8);
        q = Math.max(0.5, q - 0.07);
      }
      throw new Error('Rasm juda katta. Skrinshot yuboring.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ================= navigatsiya bilan bog'lash ================= */
  const SCREENS = new Set(['exam', 'mockIntro', 'mockCheck', 'mockResult', 'mockAbandoned', 'pay']);
  function back() {
    if (state.screen === 'exam') return askExit();
    go('mock');
  }
  function leave(next) {
    if (state.screen === 'exam' && next !== 'exam' && EX && !EX.ended) {
      // Ichki xato tufayli imtihon ekranidan chiqilsa ham qoida bir xil
      abandon('exit');
    }
  }
  return { prefetch, SCREENS, back, leave };
}
