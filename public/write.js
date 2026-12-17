// palli — Yozish mashg'uloti (쓰기 연습)
// Bepul: mavzular, avtomatik (qoidaga asoslangan) tekshiruv, namuna javob, xatolar asosida mashqlar.
// Premium: AI ustoz to'liq tahlili (server, Workers AI).
import { LEVELS, TASKS, DRILLS } from "/write-data.js?v=202612171808";
import { analyze, checkBlank, makeDrills, markSegments, countChars } from "/write-check.js?v=202612171808";

const WI = {
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z"/><path d="M19 15l.9 2.1 2.1.9-2.1.9L19 21l-.9-2.1-2.1-.9 2.1-.9z"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="3"/></svg>',
};

const HIST_KEY = 'palli_wr_hist';
const DRAFT = (id) => `palli_wr_d_${id}`;
const SEV_UZ = { err: 'Xato', warn: 'Diqqat', tip: 'Maslahat' };

export function installWrite(c) {
  const { h, icon, ICONS, api, go, Screens, state, toast, haptic, relogin, avatar, openProfile, bottomNav, writeTabs } = c;
  Object.assign(ICONS, WI);
  let LVL = localStorage.getItem('palli_wr_lvl') || 'easy';

  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {}
    },
  };
  const hist = () => store.get(HIST_KEY, {});
  const subTop = (title, onBack) => h('div.mk-top', h('button.icon-btn', { 'aria-label': 'Orqaga', onclick: onBack }, icon('left')), h('b', title));
  const shuffle = (a) => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };

  /* ================= Bosh sahifa: daraja va mavzular ================= */
  Screens.write = () => {
    const user = state.user || {};
    const list = h('div.wr-list');
    const tabs = h('div.chips.wr-tabs');
    const H = hist();
    const draw = () => {
      tabs.replaceChildren(
        ...LEVELS.map((l) =>
          h('button', { class: l.key === LVL ? 'on' : '', onclick: () => { LVL = l.key; localStorage.setItem('palli_wr_lvl', LVL); haptic?.('tap'); draw(); } }, l.title)
        )
      );
      const lv = LEVELS.find((l) => l.key === LVL);
      list.replaceChildren(
        h('p.wr-lvl-sub', lv.sub),
        ...TASKS.filter((t) => t.lvl === LVL).map((t) => taskCard(t, H[t.id]))
      );
    };
    draw();
    localStorage.setItem('palli.writeTab', 'write');
    return h(
      'div.screen.with-nav.wr-home',
      h('div.topbar', h('img.brand-logo', { src: '/img/logo.png', alt: 'palli' }), h('button.me-btn', { 'aria-label': 'Profil', onclick: openProfile }, avatar(user, 40))),
      writeTabs?.('write'),
      h(
        'div.mk-hero',
        h('span.mk-kicker', '쓰기 연습 · bepul'),
        h('h1', 'Yozish mashg‘uloti'),
        h('p', 'Mavzuni tanlang, koreyscha yozing — xatolaringiz, to‘g‘ri variant, namuna javob va xatolaringiz asosidagi mashqlar darhol chiqadi.')
      ),
      h(
        'div.wr-plan',
        h('div', icon('ok'), h('span', 'Bepul: avtomatik tekshiruv, namuna javob, mashqlar')),
        h('div', icon('spark'), h('span', h('b', 'IBT Pro: '), 'AI ustoz har bir xatoni tushuntiradi va matningizni to‘liq tuzatadi'))
      ),
      tabs,
      list,
      bottomNav('write')
    );
  };

  function taskCard(t, last) {
    const meta = t.type === 'blank' ? '㉠ ㉡ · 2 ta qisqa javob' : `${t.min}–${t.max} belgi · ${t.style === 'plain' ? '-다 uslubi' : '해요 / 합니다'}`;
    return h(
      'button.wr-card',
      { onclick: () => go('writeTask', { id: t.id }) },
      h('div.wr-card-main', h('b.ko', t.ko), h('span', t.uz), h('small', meta)),
      last ? h('span.wr-last', { class: last.score >= 80 ? 'good' : last.score >= 50 ? 'mid' : 'low' }, h('b', last.score), h('small', 'ball')) : h('span.wr-new', icon('pen'))
    );
  }

  /* ================= Topshiriq: yozish ekrani ================= */
  Screens.writeTask = ({ id, text }) => {
    const t = TASKS.find((x) => x.id === id);
    if (!t) return Screens.write();
    const draft = store.get(DRAFT(id), null);
    let submitBtn, counter;

    const saveDraft = (v) => store.set(DRAFT(id), v);
    let inputs;
    let body;
    if (t.type === 'blank') {
      const vals = Array.isArray(text) ? text : Array.isArray(draft) ? draft : ['', ''];
      inputs = t.blanks.map((_, i) =>
        h('input.wr-blank.ko', {
          type: 'text',
          value: vals[i] || '',
          maxlength: '80',
          placeholder: i === 0 ? '㉠ javobi' : '㉡ javobi',
          autocomplete: 'off',
          oninput: () => {
            saveDraft(inputs.map((x) => x.value));
            upd();
          },
        })
      );
      body = h('div.wr-blanks', inputs.map((inp, i) => h('label.wr-blank-row', h('span.wr-bl', i ? '㉡' : '㉠'), inp)));
    } else {
      const ta = h('textarea.wr-text.ko', {
        placeholder: t.style === 'plain' ? '여기에 쓰십시오… (-다 uslubida)' : '여기에 써 보세요…',
        maxlength: String((t.max || 400) + 300),
        rows: t.max > 400 ? '14' : '9',
        spellcheck: 'false',
        autocapitalize: 'off',
        oninput: () => {
          saveDraft(ta.value);
          upd();
        },
      });
      ta.value = typeof text === 'string' ? text : typeof draft === 'string' ? draft : '';
      inputs = [ta];
      counter = h('div.wr-counter');
      body = h('div.wr-editor', ta, counter);
    }

    function upd() {
      if (t.type === 'blank') {
        submitBtn.disabled = !inputs.some((x) => x.value.trim());
        return;
      }
      const n = countChars(inputs[0].value);
      counter.textContent = `${n} / ${t.min}–${t.max} belgi`;
      counter.className = `wr-counter ${n === 0 ? '' : n < t.min ? 'low' : n > t.max ? 'over' : 'ok'}`;
      submitBtn.disabled = n < 10;
    }

    const submit = () => {
      const val = t.type === 'blank' ? inputs.map((x) => x.value) : inputs[0].value;
      haptic?.('tap');
      go('writeResult', { id, text: val });
    };

    const view = h(
      'div.screen.wr-task',
      subTop(t.ko, () => go('write')),
      taskBox(t),
      t.hints?.length ? hintsBox(t) : null,
      body,
      h('div.wr-actions', h('button.btn.btn-primary.btn-block', { ref: (el) => (submitBtn = el), onclick: submit }, icon('ok'), 'Tekshirish')),
      h('p.wr-foot', 'Qoralama avtomatik saqlanadi. Tekshiruv bepul va darhol chiqadi.')
    );
    upd();
    return view;
  };

  function taskBox(t) {
    const kids = [h('div.wr-q-head', t.n ? h('span.wr-n', `${t.n}번`) : h('span.wr-n', LEVELS.find((l) => l.key === t.lvl).ko), h('b', t.uz))];
    kids.push(h('p.wr-prompt', { class: /[가-힣]/.test(t.prompt.slice(0, 6)) ? 'ko' : '' }, t.prompt));
    if (t.passage) kids.push(h('div.wr-passage.ko', t.passage));
    if (t.data) {
      kids.push(
        h(
          'div.wr-data',
          h('small.ko', t.data.title),
          h('table.ko', h('thead', h('tr', t.data.head.map((x) => h('th', x)))), h('tbody', t.data.rows.map((r) => h('tr', r.map((x, i) => h(i ? 'td' : 'th', { colspan: r.length < t.data.head.length && i === r.length - 1 ? String(t.data.head.length - r.length + 1) : null }, x))))))
        )
      );
    }
    if (t.guide) kids.push(h('ul.wr-guide.ko', t.guide.map((g) => h('li', g))));
    return h('div.wr-q', kids);
  }

  function hintsBox(t) {
    const box = h('details.wr-hints', h('summary', icon('bulb'), 'Foydali iboralar', h('small', `${t.hints.length} ta`)), h('div', t.hints.map(([ko, uz]) => h('div.wr-hint', h('b.ko', ko), h('span', uz)))));
    return box;
  }

  /* ================= Natija ================= */
  Screens.writeResult = ({ id, text }) => {
    const t = TASKS.find((x) => x.id === id);
    if (!t) return Screens.write();
    const out = [subTop('Natija', () => go('writeTask', { id, text }))];
    let score;
    let res = null;

    if (t.type === 'blank') {
      const rs = t.blanks.map((_, i) => checkBlank(t, i, text[i]));
      const pts = rs.reduce((n, r) => n + r.pts, 0);
      score = pts * 10;
      out.push(scoreCard(score, `${pts} / 10 ball (taxminiy)`, 'TOPIK 51–52 da har bir bo‘sh joy 5 ballgacha baholanadi.'));
      out.push(
        h(
          'div.wr-blank-res',
          rs.map((r, i) =>
            h(
              'div.wr-br',
              { class: r.verdict },
              h('div.wr-br-top', h('span.wr-bl', i ? '㉡' : '㉠'), h('b', r.label), h('em', `${r.pts}/5`)),
              h('div.wr-br-row', h('small', 'Sizning javobingiz'), h('span.ko', text[i]?.trim() || '—')),
              h('div.wr-br-row', h('small', 'Namuna javob'), h('span.ko.good', t.blanks[i].model)),
              t.blanks[i].ok.length > 1 ? h('div.wr-br-row', h('small', 'Boshqa to‘g‘ri variantlar'), h('span.ko.faint', t.blanks[i].ok.filter((x) => x !== t.blanks[i].model).slice(0, 3).join(' · '))) : null
            )
          )
        )
      );
      const joined = text.filter(Boolean).join('. ');
      res = analyze({ ...t, kw: [], min: 0 }, joined);
      res.issues = res.issues.filter((i) => !['punct', 'repeat', 'connect', 'style', 'styleMix', 'humble'].includes(i.type));
    } else {
      res = analyze(t, text);
      score = res.score;
      out.push(scoreCard(score, `${res.chars} belgi · ${res.sents} jumla · uslub: ${res.styleMain}`, 'Avtomatik tekshiruv imlo, bo‘sh joy, qo‘shimcha, uslub va hajmni ko‘radi. Mazmun va grammatikani to‘liq baholash — AI tahlilida.'));
      out.push(markedText(text, res.issues));
    }

    out.push(issuesBox(res.issues));
    if (res.checks?.length && t.type !== 'blank') out.push(checklist(res.checks));
    out.push(drillsBox(makeDrills(t, res, DRILLS), res.issues.length > 0));
    out.push(aiBox(t, text));
    if (t.model) out.push(modelBox(t));
    out.push(
      h(
        'div.mk-actions',
        h('button.btn.btn-ghost', { onclick: () => go('writeTask', { id, text }) }, icon('pen'), 'Tuzatish'),
        h('button.btn.btn-primary', { onclick: () => go('write') }, 'Boshqa mavzu')
      )
    );

    const H = hist();
    H[id] = { score, at: Date.now() };
    store.set(HIST_KEY, H);
    return h('div.screen.wr-result', out);
  };

  function scoreCard(score, line, note) {
    const cls = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'low';
    const word = score >= 90 ? 'A’lo!' : score >= 80 ? 'Juda yaxshi' : score >= 60 ? 'Yaxshi, lekin xatolar bor' : score >= 40 ? 'Ko‘proq mashq kerak' : 'Qaytadan urinib ko‘ring';
    return h('div.wr-score', { class: cls }, h('div.wr-ring', { style: { '--p': score } }, h('b', score), h('small', '/100')), h('div', h('b', word), h('span', line), h('small', note)));
  }

  function markedText(text, issues) {
    const segs = markSegments(text, issues);
    return h(
      'div.wr-box',
      h('div.wr-box-h', icon('pen'), h('b', 'Sizning matningiz')),
      h('div.wr-marked.ko', segs.map((s) => (s.sev ? h('mark', { class: s.sev }, s.t) : s.t)))
    );
  }

  function issuesBox(issues) {
    if (!issues.length) {
      return h('div.wr-box.wr-clean', h('div.wr-box-h', icon('ok'), h('b', 'Avtomatik tekshiruvda xato topilmadi')), h('p.muted', 'Ajoyib! Imlo, bo‘sh joy, qo‘shimcha va uslub bo‘yicha xato yo‘q. Mazmun va grammatikani chuqurroq tekshirish uchun AI tahlilidan foydalaning.'));
    }
    const n = { err: 0, warn: 0, tip: 0 };
    issues.forEach((i) => n[i.sev]++);
    return h(
      'div.wr-box',
      h('div.wr-box-h', icon('list'), h('b', 'Topilgan xatolar'), h('span.wr-cnt', n.err ? h('i.err', `${n.err} xato`) : null, n.warn ? h('i.warn', `${n.warn} diqqat`) : null, n.tip ? h('i.tip', `${n.tip} maslahat`) : null)),
      h(
        'div.wr-issues',
        issues.map((i) =>
          h(
            'div.wr-issue',
            { class: i.sev },
            h('div.wr-issue-top', h('span.wr-sev', SEV_UZ[i.sev]), h('b', i.title)),
            i.wrong || i.right ? h('div.wr-fix.ko', i.wrong ? h('s', i.wrong) : null, i.wrong && i.right ? icon('arrow') : null, i.right ? h('span', i.right) : null) : null,
            h('p', i.why)
          )
        )
      )
    );
  }

  function checklist(checks) {
    return h(
      'div.wr-box',
      h('div.wr-box-h', icon('shield'), h('b', 'Topshiriq talablari'), h('span.wr-cnt', h('i.tip', `${checks.filter((x) => x.ok).length}/${checks.length}`))),
      h('ul.wr-checks', checks.map((x) => h('li', { class: x.ok ? 'ok' : 'no' }, icon(x.ok ? 'ok' : 'x'), h('span', x.label))))
    );
  }

  function drillsBox(drills, fromErrors) {
    if (!drills.length) return null;
    let right = 0;
    let done = 0;
    const sum = h('span.wr-cnt', h('i.tip', `0/${drills.length}`));
    const items = drills.map((d, qi) => {
      const opts = shuffle(d.o.map((o, i) => ({ o, ok: i === d.a })));
      const why = h('p.wr-dr-why.hidden', d.why);
      const btns = opts.map((x) =>
        h(
          'button.wr-opt.ko',
          {
            onclick: (e) => {
              const wrap = e.currentTarget.parentElement;
              if (wrap.dataset.done) return;
              wrap.dataset.done = '1';
              done++;
              if (x.ok) right++;
              haptic?.(x.ok ? 'success' : 'error');
              [...wrap.children].forEach((b, bi) => b.classList.add(opts[bi].ok ? 'ok' : b === e.currentTarget ? 'bad' : 'dim'));
              why.classList.remove('hidden');
              sum.firstChild.textContent = `${right}/${drills.length}`;
              if (done === drills.length) toast(right === drills.length ? 'Barchasi to‘g‘ri! Zo‘r 👏' : `${right} / ${drills.length} to‘g‘ri. Xatolarni yana bir bor ko‘rib chiqing.`);
            },
          },
          x.o
        )
      );
      return h('div.wr-drill', h('div.wr-dr-q', h('span.wr-dr-n', qi + 1), h('b.ko', d.q), d.own ? h('em', 'sizning xatoingiz') : null), h('div.wr-opts', btns), why);
    });
    return h('div.wr-box', h('div.wr-box-h', icon('retry'), h('b', fromErrors ? 'Xatolaringiz asosida mashqlar' : 'Mustahkamlash mashqlari'), sum), h('div.wr-drills', items));
  }

  function modelBox(t) {
    return h('details.wr-box.wr-model', h('summary.wr-box-h', icon('star'), h('b', 'Namuna javob'), h('small', 'ochish')), h('div.wr-model-text.ko', t.model));
  }

  /* ---------------- AI ustoz (IBT Pro) ---------------- */
  function aiBox(t, text) {
    const pro = state.user?.plan === 'pro';
    if (!pro) {
      return h(
        'div.mk-lock.wr-ai-lock',
        h('div.mk-lock-head', icon('spark'), h('b', 'AI ustoz tahlili — IBT Pro tarifida')),
        h(
          'ul',
          [
            'Grammatika va so‘z tanlovidagi har bir xato — o‘zbekcha tushuntirish bilan',
            'Noto‘g‘ri ishlatilgan so‘zlar va ularning to‘g‘ri o‘rni',
            'Matningizning to‘liq tuzatilgan varianti',
            'Aynan sizning xatolaringiz asosida yangi topshiriqlar',
          ].map((x) => h('li', icon('ok'), x))
        ),
        h('button.btn.btn-rose.btn-block', { onclick: () => go('pay', { plan: 'pro' }) }, icon('shield'), 'IBT Pro’ni ochish'),
        h('small.faint', 'Avtomatik tekshiruv, namuna javob va mashqlar bepul qoladi.')
      );
    }
    const box = h('div.wr-box.wr-ai');
    const start = () => {
      box.replaceChildren(h('div.wr-box-h', icon('spark'), h('b', 'AI ustoz tahlil qilmoqda…')), h('div.wr-ai-wait', h('div.skeleton'), h('div.skeleton'), h('small.faint', 'Odatda 10–25 soniya. Iltimos, sahifani yopmang.')));
      const payload = {
        task: t.id,
        title: `${t.ko} (${t.uz})`,
        prompt: [t.prompt, t.passage, t.guide?.join(' / ')].filter(Boolean).join('\n'),
        style: t.style,
        min: t.min || 0,
        max: t.max || 0,
        level: t.lvl,
        text: Array.isArray(text) ? text.map((x, i) => `${i ? '㉡' : '㉠'} ${x}`).join('\n') : text,
      };
      api('/write/ai', { method: 'POST', body: payload })
        .then((r) => renderAI(box, r, start))
        .catch((e) => {
          if (e.status === 401) return relogin();
          box.replaceChildren(h('div.wr-box-h', icon('warn'), h('b', 'AI tahlil bajarilmadi')), h('p.muted', e.message), h('button.btn.btn-ghost.btn-block', { onclick: start }, icon('retry'), 'Qayta urinish'));
        });
    };
    box.append(
      h('div.wr-box-h', icon('spark'), h('b', 'AI ustoz tahlili'), h('span.wr-cnt', h('i.tip', 'IBT Pro'))),
      h('p.muted', 'Grammatika, so‘z tanlovi va mazmunni chuqur tekshiradi, har bir xatoni o‘zbekcha tushuntiradi va matningizni to‘liq tuzatadi.'),
      h('button.btn.btn-rose.btn-block', { onclick: start }, icon('spark'), 'AI bilan tahlil qilish')
    );
    return box;
  }

  function renderAI(box, r, again) {
    const kids = [h('div.wr-box-h', icon('spark'), h('b', 'AI ustoz tahlili'), r.score != null ? h('span.wr-cnt', h('i.tip', `${r.score}/100`)) : null)];
    if (r.summary) kids.push(h('p.wr-ai-sum', r.summary));
    if (r.errors?.length) {
      kids.push(h('div.rv-label', `Xatolar (${r.errors.length})`));
      kids.push(h('div.wr-issues', r.errors.map((e) => h('div.wr-issue.err', h('div.wr-fix.ko', h('s', e.wrong), icon('arrow'), h('span', e.right)), e.why ? h('p', e.why) : null))));
    }
    if (r.words?.length) {
      kids.push(h('div.rv-label', 'Noto‘g‘ri ishlatilgan so‘zlar'));
      kids.push(h('div.wr-issues', r.words.map((e) => h('div.wr-issue.warn', h('div.wr-fix.ko', h('s', e.wrong), icon('arrow'), h('span', e.right)), e.why ? h('p', e.why) : null))));
    }
    if (r.corrected) {
      kids.push(h('div.rv-label', 'Tuzatilgan matn'));
      kids.push(h('div.wr-model-text.ko', r.corrected));
    }
    if (r.tips?.length) {
      kids.push(h('div.rv-label', 'Maslahatlar'));
      kids.push(h('ul.wr-tips', r.tips.map((x) => h('li', icon('bulb'), h('span', x)))));
    }
    if (r.exercises?.length) {
      kids.push(h('div.rv-label', 'Siz uchun yangi topshiriqlar'));
      kids.push(
        h(
          'div.wr-ai-ex',
          r.exercises.map((x, i) => {
            const ans = h('div.wr-ai-ans.ko.hidden', x.a);
            return h('div.wr-drill', h('div.wr-dr-q', h('span.wr-dr-n', i + 1), h('b', x.q)), x.a ? h('button.btn-text', { onclick: (e) => { ans.classList.remove('hidden'); e.currentTarget.remove(); } }, 'Javobni ko‘rish') : null, ans);
          })
        )
      );
    }
    kids.push(h('small.faint.wr-ai-left', r.left != null ? `Bugun yana ${r.left} ta AI tahlil qila olasiz.` : ''));
    if (!r.errors?.length && !r.corrected) kids.push(h('button.btn.btn-ghost.btn-block', { onclick: again }, icon('retry'), 'Qayta urinish'));
    box.replaceChildren(...kids);
  }

  const SCREENS = new Set(['writeTask', 'writeResult']);
  function back() {
    if (state.screen === 'writeResult') return go('write');
    go('write');
  }
  return { SCREENS, back };
}
