// palli Qo'shimcha tariflar — 2 ta taklif:
// 1) ismingiz.palli.uz — alohida subdomendagi shaxsiy sayt
// 2) mavjud saytimizdan faqat kerakli funksiyalarni olish

const SI = {
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
  puzzle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
};

const OFFERS = {
  1: {
    icon: 'globe',
    kicker: '1-taklif',
    title: 'Shaxsiy sayt',
    domain: 'ismingiz.palli.uz',
    text: 'O‘z nomingiz, o‘z saytingiz, o‘z o‘quvchilaringiz. Kitoblar, testlar, grammatika — hammasini o‘zingiz boshqarasiz.',
    prices: [
      ['150 000', 'so‘m · 1 martalik to‘lov'],
      ['50 000', 'so‘m · oylik to‘lov'],
    ],
  },
  2: {
    icon: 'puzzle',
    kicker: '2-taklif',
    title: 'Kerakli funksiyalar',
    text: 'Mavjud saytimizdan faqat Sizga keraklisini olasiz: faqat yozish mashqi, faqat reyting yoki faqat TOPIK testlari — qo‘shib beramiz. Bir marta to‘laysiz, har oy to‘lov yo‘q. 2 kun ichida tayyor bo‘ladi.',
    prices: [['10 000 – 20 000', 'so‘m · 1 martalik to‘lov, oylik emas']],
  },
};

const STATUS = {
  new: ['Ko‘rib chiqilmoqda', 'Arizangiz qabul qilindi. Tez orada siz bilan bog‘lanamiz.'],
  contacted: ['Bog‘lanildi', 'Siz bilan bog‘landik — ish jarayonda.'],
  done: ['Tayyor', 'Arizangiz bo‘yicha ish yakunlandi.'],
  rejected: ['Bajarilmadi', 'Afsuski, bu arizani hozircha bajara olmadik.'],
};

export function installServices(c) {
  const { h, icon, ICONS, api, go, Screens, state, toast, haptic, relogin } = c;
  Object.assign(ICONS, SI);

  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (ts) => {
    const d = new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  };
  const top = () =>
    h('div.mk-top', h('button.icon-btn', { 'aria-label': 'Orqaga', onclick: () => go('mock') }, icon('left')), h('b', 'Qo‘shimcha tariflar'));

  /* Mock bosh sahifasidagi kichik kartochka */
  function servicesTeaser() {
    return h(
      'button.svc-teaser',
      { onclick: () => go('services') },
      h('span.svc-teaser-ic', icon('spark')),
      h('span.svc-teaser-txt', h('b', 'Qo‘shimcha tariflar'), h('span', 'ismingiz.palli.uz yoki faqat kerakli funksiyalar')),
      icon('right')
    );
  }

  Screens.services = ({ offer } = {}) => {
    const body = h('div.mk-body', h('div.skeleton', { style: { height: '180px' } }), h('div.skeleton', { style: { height: '180px' } }));
    const load = () =>
      api('/service/info')
        .then((d) => body.replaceChildren(...content(d, offer, load)))
        .catch((e) => {
          if (e.status === 401) return relogin();
          body.replaceChildren(h('div.empty', h('p', e.message), h('button.btn.btn-ghost', { onclick: load }, 'Qayta urinish')));
        });
    load();
    return h('div.screen.svc', top(), body);
  };

  function offerCard(n, selected, onPick, locked) {
    const o = OFFERS[n];
    return h(
      'div.svc-card',
      { class: selected ? 'on' : '', 'data-offer': n },
      h('div.svc-card-head', h('span.svc-ic', icon(o.icon)), h('div', h('span.mk-kicker', o.kicker), h('b', o.title))),
      o.domain ? h('div.svc-domain', o.domain) : null,
      h('p', o.text),
      h('div.svc-prices', o.prices.map(([sum, label]) => h('div', h('b', sum), h('span', label)))),
      locked ? null : h('button.btn.btn-block', { class: selected ? 'btn-rose' : 'btn-outline', onclick: onPick }, selected ? 'Tanlandi ✓' : 'Shu taklifni tanlash')
    );
  }

  function content(d, preOffer, reload) {
    const out = [];
    out.push(
      h(
        'div.mk-hero',
        h('span.mk-kicker', 'palli.uz foydalanuvchilari uchun'),
        h('h1', '2 xil taklif'),
        h('p', 'O‘quvchilaringiz uchun o‘z saytingizni oching yoki saytimizdan faqat kerakli qismlarni oling.')
      )
    );

    const open = d.items.find((x) => x.status === 'new');
    const last = d.items[0];
    if (last) {
      const [title, sub] = STATUS[last.status] || STATUS.new;
      const what = last.offer === 1 ? `${last.subdomain}.palli.uz` : (last.features || []).join(', ');
      out.push(
        h(
          'div.mk-status',
          { class: last.status === 'done' ? 'ok' : last.status === 'rejected' ? 'bad' : '' },
          last.status === 'new' ? h('span.spin') : icon(last.status === 'rejected' ? 'warn' : 'ok'),
          h('div', h('b', `Arizangiz: ${title}`), h('span', `${OFFERS[last.offer].kicker} · ${what} · ${fmtDate(last.created_at)}`), h('span', last.note ? `Izoh: ${last.note}` : sub))
        )
      );
    }

    let offer = Number(preOffer) === 2 ? 2 : Number(preOffer) === 1 ? 1 : 0;
    const cards = h('div.svc-cards');
    const formSlot = h('div.svc-form-slot');
    const paint = () => {
      cards.replaceChildren(offerCard(1, offer === 1, () => pick(1), !!open), offerCard(2, offer === 2, () => pick(2), !!open));
      formSlot.replaceChildren(...(offer && !open ? form(offer, d.features, reload) : []));
    };
    const pick = (n) => {
      offer = n;
      haptic?.('tap');
      paint();
      requestAnimationFrame(() => formSlot.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    paint();
    out.push(cards, formSlot);

    if (open) {
      out.push(h('p.note', { style: { textAlign: 'center' } }, 'Yangi ariza yuborish uchun avvalgisi ko‘rib chiqilishini kuting.'));
    }
    const ADMIN = 'Zokirjon_Nematjonov';
    const openAdmin = (e) => {
      const wa = window.Telegram?.WebApp;
      if (wa?.initData && wa.openTelegramLink) {
        e.preventDefault();
        wa.openTelegramLink(`https://t.me/${ADMIN}`);
      }
    };
    out.push(
      h(
        'div.mk-info',
        icon('telegram'),
        h('span', 'Savollaringiz bo‘lsa, Telegram orqali yozing: ', h('a', { href: `https://t.me/${ADMIN}`, target: '_blank', rel: 'noopener', onclick: openAdmin }, `@${ADMIN}`))
      )
    );
    return out;
  }

  function form(offer, features, reload) {
    const u = state.user || {};
    const picked = new Set();
    let subInput, contactInput, detailsInput, sendBtn, errEl;

    const chips = h(
      'div.svc-chips',
      features.map((f) =>
        h(
          'button',
          {
            type: 'button',
            onclick: (e) => {
              picked.has(f) ? picked.delete(f) : picked.add(f);
              e.currentTarget.classList.toggle('on', picked.has(f));
            },
          },
          f
        )
      )
    );

    async function send() {
      errEl.textContent = '';
      const payload = {
        offer,
        contact: contactInput.value,
        details: detailsInput.value,
        subdomain: offer === 1 ? subInput.value.trim().toLowerCase() : undefined,
        features: offer === 2 ? [...picked] : undefined,
      };
      if (offer === 2 && !picked.size) return (errEl.textContent = 'Kamida bitta funksiyani tanlang');
      sendBtn.disabled = true;
      try {
        await api('/service/request', { method: 'POST', body: payload });
        haptic?.('success');
        toast('Arizangiz yuborildi ✓');
        reload();
      } catch (e) {
        if (e.status === 401) return relogin();
        errEl.textContent = e.message;
        sendBtn.disabled = false;
      }
    }

    return [
      h('h2.mk-h2', offer === 1 ? 'Saytingiz nomini tanlang' : 'Qaysi funksiyalar kerak?'),
      offer === 1
        ? h(
            'div.field',
            h('label', 'Sayt manzili'),
            h(
              'div.svc-sub',
              h('input.input', {
                ref: (el) => (subInput = el),
                placeholder: 'ismingiz',
                maxlength: 20,
                autocapitalize: 'off',
                autocorrect: 'off',
                spellcheck: 'false',
                oninput: (e) => (e.target.value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')),
              }),
              h('span', '.palli.uz')
            ),
            h('small.faint', '3–20 belgi: lotin harflari, raqam va chiziqcha (-)')
          )
        : h('div.field', chips, h('small.faint', 'Bir nechtasini tanlashingiz mumkin')),
      h(
        'div.field',
        h('label', 'Siz bilan qanday bog‘lanamiz?'),
        h('input.input', {
          ref: (el) => (contactInput = el),
          value: u.handle && u.platform !== 'ig' ? `@${u.handle}` : '',
          placeholder: '@telegram_username yoki +998 90 123 45 67',
          maxlength: 60,
        })
      ),
      h(
        'div.field',
        h('label', 'Qo‘shimcha izoh (ixtiyoriy)'),
        h('textarea.input', {
          ref: (el) => (detailsInput = el),
          rows: 3,
          maxlength: 600,
          placeholder: offer === 1 ? 'Masalan: o‘quv markazim uchun, 40 ta o‘quvchi' : 'Masalan: faqat TOPIK I testlari va reyting kerak',
        })
      ),
      h('div.form-error', { ref: (el) => (errEl = el), role: 'alert' }),
      h('button.btn.btn-rose.btn-block', { ref: (el) => (sendBtn = el), onclick: send }, 'Ariza yuborish'),
      h('small.mk-plan-note', 'To‘lov kelishilgandan keyin amalga oshiriladi. Ariza yuborish bepul.'),
    ];
  }

  return { servicesTeaser };
}
