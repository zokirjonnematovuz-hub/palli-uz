// palli — koreyscha yozuvni qoidalar asosida tekshirish (brauzerda, bepul)
// AI emas: aniq qoidalar — imlo, bo'sh joy, qo'shimchalar, uslub, hajm, mavzu so'zlari.

const HANGUL_RE = /[가-힣]/;
const isHangul = (ch) => !!ch && HANGUL_RE.test(ch);
const jong = (ch) => (ch.charCodeAt(0) - 0xac00) % 28; // 0 — patchim yo'q, 8 — ㄹ
const hasBatchim = (ch) => isHangul(ch) && jong(ch) !== 0;
const B = '(?=[\\s.,!?…"”’)\\]]|$)'; // so'z chegarasi (o'ng tomon)

export const countChars = (s) => s.replace(/\r?\n/g, '').length;
export const norm = (s) => s.replace(/[\s.,!?·~'"“”‘’()\-]/g, '');

export function sentencesOf(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s && /[가-힣]/.test(s));
}

// Jumla uslubi: formal (합니다), polite (해요), plain (-다), other
export function styleOf(sent) {
  const s = sent.replace(/[\s.!?…"”’)\]]+$/, '');
  if (/(니다|니까|십시오|시오)$/.test(s)) return 'formal';
  if (/요$/.test(s)) return 'polite';
  if (/다$/.test(s)) return 'plain';
  return 'other';
}

const STYLE_UZ = { formal: '합니다 (rasmiy)', polite: '해요 (hurmat)', plain: '-다 (yozma)', other: '—' };

// Imlo xatolari lug'ati: [regex, to'g'ri variant (funksiya yoki matn), izoh]
const SPELL = [
  [/읍니다/g, '습니다', 'Hozirgi imloda -습니다 yoziladi (-읍니다 eskirgan).'],
  [/([가-힣])슴니다/g, '$1습니다', '“-습니다” — ㅂ bilan yoziladi: 습니다.'],
  [/함니다/g, '합니다', '“합니다” — ㅂ bilan yoziladi.'],
  [/임니다/g, '입니다', '“입니다” — ㅂ bilan yoziladi.'],
  [/됬/g, '됐', '되었 → 됐 (ㅙ bilan).'],
  [/안되요/g, '안 돼요', '되어요 → 돼요; inkor 안 ajratib yoziladi.'],
  [/되요/g, '돼요', '되다 + 어요 = 되어요 → 돼요.'],
  [/되서/g, '돼서', '되어서 → 돼서.'],
  [/몇일/g, '며칠', '“Necha kun / sana” — 며칠.'],
  [/오랫만/g, '오랜만', '오래간만 → 오랜만.'],
  [/어떻해/g, '어떡해', '“Nima qilay” — 어떡해 (어떻게 해).'],
  [/금새/g, '금세', '“Tezda” — 금세 (금시에).'],
  [/웬지/g, '왠지', '“Negadir” — 왠지 (왜인지).'],
  [/왠만/g, '웬만', '“Ancha / o‘rtacha” — 웬만.'],
  [/설겆이/g, '설거지', 'To‘g‘ri imlo: 설거지.'],
  [/역활/g, '역할', 'To‘g‘ri imlo: 역할.'],
  [/희안/g, '희한', 'To‘g‘ri imlo: 희한하다.'],
  [/일일히/g, '일일이', 'To‘g‘ri imlo: 일일이.'],
  [/깨끗히/g, '깨끗이', '깨끗하다 → 깨끗이.'],
  [/곰곰히/g, '곰곰이', 'To‘g‘ri imlo: 곰곰이.'],
  [/틈틈히/g, '틈틈이', 'To‘g‘ri imlo: 틈틈이.'],
  [/설레임/g, '설렘', '설레다 → 설렘.'],
  [/바램/g, '바람', '“Orzu” — 바람 (바라다).'],
  [/뵈요/g, '봬요', '뵈어요 → 봬요.'],
  [/있슴/g, '있음', '-음: 있음.'],
  [/없슴/g, '없음', '-음: 없음.'],
  [/할려고/g, '하려고', '-(으)려고: 하려고 (ㄹ qo‘shilmaydi).'],
  [/갈려고/g, '가려고', '-(으)려고: 가려고.'],
  [/볼려고/g, '보려고', '-(으)려고: 보려고.'],
  [/먹을려고/g, '먹으려고', '-(으)려고: 먹으려고.'],
  [/할려면/g, '하려면', '-(으)려면: 하려면.'],
  [/않돼/g, '안 돼', '“Bo‘lmaydi” — 안 돼 (안 + 되다).'],
  [/않되/g, '안 되', '“Bo‘lmaydi” — 안 되 (안 + 되다).'],
  [/(^|\s)않(하|가|먹|와|봐|해)/g, '$1안 $2', 'Fe’l oldidagi inkor — 안 (않 emas): 안 해요.'],
  [/내꺼/g, '내 거', '“Meniki” — 내 거.'],
  [/제꺼/g, '제 거', '“Meniki” — 제 거.'],
];

const SEP_PARTICLES = '은|는|을|를|에서|에게|에|의|와|과|으로|로|부터|까지|보다|처럼';
const COUNTERS = '명|개월|개|살|시간|권|잔|마리|장|병|달|사람|분';
const NUMS = '한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|몇';

function add(issues, seen, it) {
  const key = `${it.type}|${it.wrong}`;
  if (seen.has(key)) return;
  seen.add(key);
  issues.push(it);
}

// Asosiy tekshiruv: { chars, sents, styles, issues[], checks[], score, stats }
export function analyze(task, text) {
  const issues = [];
  const seen = new Set();
  const chars = countChars(text);
  const sents = sentencesOf(text);
  const styles = { formal: 0, polite: 0, plain: 0, other: 0 };
  const bySty = { formal: [], polite: [], plain: [] };
  for (const s of sents) {
    const st = styleOf(s);
    styles[st]++;
    if (bySty[st]) bySty[st].push(s);
  }

  /* --- 1. Imlo --- */
  for (const [re, right, why] of SPELL) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      // butun so'zni ko'rsatamiz: "먹읍니다" (faqat "읍니다" emas)
      let s = m.index;
      let e = m.index + m[0].length;
      while (s > 0 && isHangul(text[s - 1]) && !/\s/.test(m[0][0])) s--;
      while (e < text.length && isHangul(text[e])) e++;
      const word = text.slice(s, e);
      const wrong = word.trim();
      const fixed = word.replace(new RegExp(re.source), right).trim();
      add(issues, seen, { type: 'spelling', sev: 'err', title: 'Imlo xatosi', wrong, right: fixed, why });
    }
  }
  // -(으)ㄹ께요 → -(으)ㄹ게요
  for (const m of text.matchAll(new RegExp(`([\\uAC00-\\uD7A3])께(요)?${B}`, 'g'))) {
    if (jong(m[1]) === 8) add(issues, seen, { type: 'spelling', sev: 'err', title: 'Imlo xatosi', wrong: m[0], right: `${m[1]}게${m[2] || ''}`, why: 'Va’da/niyat qo‘shimchasi -(으)ㄹ게요 “게” bilan yoziladi.' });
  }

  /* --- 2. Bo'sh joy (띄어쓰기) --- */
  for (const m of text.matchAll(new RegExp(`(\\S*[\\uAC00-\\uD7A3]) +(입니다|이에요|예요|이다|입니까|이었어요|였어요|이었습니다|였습니다)${B}`, 'g'))) {
    add(issues, seen, { type: 'spacing', sev: 'err', title: 'Bo‘sh joy xatosi', wrong: m[0], right: m[1] + m[2], why: '입니다 / 이에요 / 예요 otga qo‘shib yoziladi — oldidan bo‘sh joy qo‘yilmaydi.' });
  }
  for (const m of text.matchAll(new RegExp(`(^|\\s)(${NUMS})(${COUNTERS})(?=[\\s.,!?을를이가은는도에의]|$)`, 'g'))) {
    if (m[2] === '한' && m[3] === '번') continue;
    add(issues, seen, { type: 'spacing', sev: 'err', title: 'Bo‘sh joy xatosi', wrong: m[2] + m[3], right: `${m[2]} ${m[3]}`, why: 'Son va hisob so‘zi (명, 개, 살, 시간…) ajratib yoziladi: 한 명, 두 개.' });
  }
  for (const m of text.matchAll(new RegExp(`(\\S*[\\uAC00-\\uD7A3]) +(${SEP_PARTICLES})${B}`, 'g'))) {
    add(issues, seen, { type: 'spacing', sev: 'err', title: 'Bo‘sh joy xatosi', wrong: m[0], right: m[1] + m[2], why: `Kelishik qo‘shimchasi “${m[2]}” so‘zga qo‘shib yoziladi.` });
  }
  for (const m of text.matchAll(/(^|\s)안(좋|가요|가|먹|해|했|와요|와|오|돼|되|맞|만나|봐|봤|예쁘|예뻐|싫|있)/g)) {
    const w = m[0].trim();
    add(issues, seen, { type: 'spacing', sev: 'err', title: 'Bo‘sh joy xatosi', wrong: w, right: `안 ${w.slice(1)}`, why: 'Inkor 안 fe’l/sifatdan ajratib yoziladi: 안 가요, 안 좋아요.' });
  }

  /* --- 3. Qo'shimcha shakli (을/를, 은/는, 이에요/예요) --- */
  const words = text.split(/\s+/).map((w) => w.replace(/[.,!?…"“”‘’()]/g, '')).filter(Boolean);
  for (const w of words) {
    if (w.length < 2 || !isHangul(w.at(-1))) continue;
    const prev = w.at(-2);
    if (!isHangul(prev)) continue;
    const stem = w.slice(0, -1);
    if (w.endsWith('를') && hasBatchim(prev)) {
      add(issues, seen, { type: 'particle', sev: 'err', title: 'Qo‘shimcha xatosi', wrong: w, right: `${stem}을`, why: `“${stem}” undosh bilan tugaydi — 을 ishlatiladi (를 — unlidan keyin).` });
    } else if (w.endsWith('을') && !hasBatchim(prev) && !['가을', '마을', '고을'].includes(w)) {
      add(issues, seen, { type: 'particle', sev: 'err', title: 'Qo‘shimcha xatosi', wrong: w, right: `${stem}를`, why: `“${stem}” unli bilan tugaydi — 를 ishlatiladi (을 — undoshdan keyin).` });
    } else if (w.endsWith('은') && !hasBatchim(prev)) {
      add(issues, seen, { type: 'particle', sev: 'err', title: 'Qo‘shimcha xatosi', wrong: w, right: `${stem}는`, why: `“${stem}” unli bilan tugaydi — 는 ishlatiladi (은 — undoshdan keyin).` });
    }
    if (w.length >= 3 && w.endsWith('예요') && hasBatchim(w.at(-3))) {
      add(issues, seen, { type: 'copula', sev: 'err', title: 'Qo‘shimcha xatosi', wrong: w, right: `${w.slice(0, -2)}이에요`, why: 'Undosh bilan tugagan otdan keyin 이에요 (예요 — unlidan keyin).' });
    }
    if (w.length >= 4 && w.endsWith('이에요') && isHangul(w.at(-4)) && !hasBatchim(w.at(-4))) {
      add(issues, seen, { type: 'copula', sev: 'err', title: 'Qo‘shimcha xatosi', wrong: w, right: `${w.slice(0, -3)}예요`, why: 'Unli bilan tugagan otdan keyin 예요 (이에요 — undoshdan keyin).' });
    }
    if (w.length >= 3 && w.endsWith('에요') && !/(이에요|예요|니에요|세요|네요|게요|데요|래요)$/.test(w) && isHangul(w.at(-3))) {
      const base = w.slice(0, -2);
      if (hasBatchim(base.at(-1))) add(issues, seen, { type: 'copula', sev: 'err', title: 'Qo‘shimcha xatosi', wrong: w, right: `${base}이에요`, why: 'Undosh bilan tugagan otdan keyin 이에요 yoziladi.' });
      else add(issues, seen, { type: 'copula', sev: 'warn', title: 'Tekshirib ko‘ring', wrong: w, right: `${base}예요`, why: '“…dir” ma’nosida unlidan keyin 예요 yoziladi (masalan, 의사예요). Agar “…ga” (에 + 요) ma’nosida bo‘lsa — to‘g‘ri.' });
    }
  }

  /* --- 4. Uslub (문체) --- */
  const hon = styles.formal + styles.polite;
  if (task.style === 'plain') {
    const bad = [...bySty.formal, ...bySty.polite];
    if (bad.length) {
      add(issues, seen, {
        type: 'style', sev: 'err', title: 'Uslub xatosi', wrong: bad.slice(0, 2).join(' / '), right: '-다 uslubi: …했다, …이다, …ㄴ다',
        why: `TOPIK ${task.n || ''} da faqat -다 uslubida yoziladi. ${bad.length} ta jumla 합니다/해요 bilan tugagan — imtihonda ball kamayadi.`,
      });
    }
    for (const m of text.matchAll(/(^|\s)(저는|저도|제가|저의|저희)(?=\s|$)/g)) {
      add(issues, seen, { type: 'stylePlain', sev: 'warn', title: 'Uslubga mos emas', wrong: m[2], right: m[2].startsWith('제') || m[2] === '저의' ? '나의 / 내가' : '나는 (yoki shaxssiz)', why: '-다 uslubidagi yozma matnda kamtarlik shakli (저) ishlatilmaydi. Yaxshisi shaxssiz yozing yoki 나/필자 ishlating.' });
    }
  } else if (hon && styles.plain) {
    add(issues, seen, {
      type: 'style', sev: 'err', title: 'Uslub aralashgan', wrong: bySty.plain.slice(0, 2).join(' / '), right: '해요 / 합니다 uslubida: …이에요, …했어요',
      why: `Matnning ko‘p qismi hurmat uslubida, lekin ${styles.plain} ta jumla -다 bilan tugagan. Bitta uslubda yozing.`,
    });
  } else if (Math.min(styles.formal, styles.polite) >= 2) {
    add(issues, seen, { type: 'styleMix', sev: 'tip', title: 'Maslahat', wrong: '', right: '', why: `합니다 (${styles.formal} ta) va 해요 (${styles.polite} ta) aralash ishlatilgan. Xato emas, lekin bitta uslubda yozsangiz matn tekisroq o‘qiladi.` });
  }
  if (task.style === 'polite') {
    for (const m of text.matchAll(/(^|\s)(나는|내가|나의|나도)(?=\s|$)/g)) {
      if (hon > styles.plain) add(issues, seen, { type: 'humble', sev: 'tip', title: 'Maslahat', wrong: m[2], right: { 나는: '저는', 내가: '제가', 나의: '제', 나도: '저도' }[m[2]], why: 'Hurmat uslubida (해요/합니다) o‘zingiz haqingizda 저는 / 제가 deyish tabiiyroq.' });
    }
  }

  /* --- 5. Boshqa alifbo --- */
  const latin = text.match(/[A-Za-z]*[a-z]{3,}[A-Za-z]*/g);
  if (latin) add(issues, seen, { type: 'alpha', sev: 'warn', title: 'Lotin harflari', wrong: latin[0], right: 'koreyscha so‘z', why: 'Matnda lotincha so‘z bor. Imtihonda so‘zlarni koreyscha yozing.' });
  if (/[Ѐ-ӿ]/.test(text)) add(issues, seen, { type: 'alpha', sev: 'warn', title: 'Kirill harflari', wrong: (text.match(/[Ѐ-ӿ]+/) || [''])[0], right: 'koreyscha so‘z', why: 'Matnda kirillcha so‘z bor — koreyscha yozing.' });

  /* --- 6. Takror va jumla uzunligi --- */
  const freq = {};
  for (const w of words) if (w.length >= 2 && isHangul(w[0])) freq[w] = (freq[w] || 0) + 1;
  const rep = Object.entries(freq).filter(([w, n]) => n >= Math.max(4, Math.round(chars / 120)) && !['그리고', '있어요', '있습니다', '있다'].includes(w)).sort((a, b) => b[1] - a[1])[0];
  if (rep) add(issues, seen, { type: 'repeat', sev: 'tip', title: 'Takror', wrong: rep[0], right: '', why: `“${rep[0]}” ${rep[1]} marta takrorlangan. Ba’zi jumlalarda tushirib qoldiring yoki boshqa so‘z ishlating — koreys tilida ega ko‘pincha tushiriladi.` });
  const avg = sents.length ? sents.reduce((n, s) => n + s.length, 0) / sents.length : 0;
  const hasConn = /(고 |아서|어서|해서|지만|는데|은데|니까|면 |으면)/.test(text);
  if (sents.length >= 5 && avg < 14 && !hasConn) add(issues, seen, { type: 'connect', sev: 'tip', title: 'Jumlalarni bog‘lang', wrong: '', right: '-고, -아서/어서, -지만, -(으)면', why: 'Jumlalaringiz juda qisqa va alohida. Ikki jumlani bog‘lovchi qo‘shimchalar bilan qo‘shsangiz, daraja yuqoriroq ko‘rinadi.' });
  if (sents.length && !/[.!?]["”’)]?\s*$/.test(text.trim())) add(issues, seen, { type: 'punct', sev: 'tip', title: 'Tinish belgisi', wrong: '', right: '.', why: 'Oxirgi jumla nuqta bilan tugamagan.' });

  /* --- 7. Hajm va tuzilish --- */
  const checks = [];
  if (task.min) {
    const okLen = chars >= task.min && chars <= task.max;
    checks.push({ ok: okLen, label: `Hajm: ${chars} belgi (kerak: ${task.min}–${task.max})` });
    if (chars < task.min) add(issues, seen, { type: 'length', sev: chars < task.min * 0.6 ? 'err' : 'warn', title: 'Hajm yetarli emas', wrong: '', right: '', why: `Kamida ${task.min} belgi kerak, sizda ${chars} ta. ${task.n ? 'TOPIK’da hajm yetmasa ball kamayadi.' : 'Yana bir nechta jumla qo‘shing.'}` });
    if (chars > task.max) add(issues, seen, { type: 'length', sev: 'warn', title: 'Hajm oshib ketdi', wrong: '', right: '', why: `Ko‘pi bilan ${task.max} belgi. ${task.n ? 'TOPIK’da chegaradan oshsa ball kamayadi.' : 'Matnni biroz qisqartiring.'}` });
  }
  if (task.style) {
    const ok = task.style === 'plain' ? sents.length > 0 && styles.plain === sents.filter((s) => styleOf(s) !== 'other').length : hon > 0 && !styles.plain;
    checks.push({ ok, label: task.style === 'plain' ? 'Uslub: faqat -다 (yozma uslub)' : 'Uslub: 해요 / 합니다 (bir xil)' });
  }
  if (task.paras) {
    const p = text.split(/\n+/).filter((x) => x.trim().length > 20).length;
    checks.push({ ok: p >= task.paras, label: `Tuzilish: ${p} ta xatboshi (kamida ${task.paras}: kirish · asosiy qism · xulosa)` });
  }
  if (task.nums) {
    const t = norm(text);
    const hit = task.nums.filter((n) => t.includes(norm(n)));
    checks.push({ ok: hit.length >= Math.ceil(task.nums.length * 0.7), label: `Jadvaldagi raqamlar: ${hit.length}/${task.nums.length} ta ishlatilgan` });
  }
  for (const k of task.kw || []) {
    const ok = k.re ? new RegExp(k.re).test(text) : k.k.some((x) => text.includes(x));
    checks.push({ ok, label: k.uz });
  }

  /* --- 8. Taxminiy ball --- */
  const cnt = { err: 0, warn: 0, tip: 0 };
  for (const i of issues) cnt[i.sev]++;
  let score = 100 - Math.min(48, cnt.err * 7) - Math.min(16, cnt.warn * 4) - Math.min(6, cnt.tip * 1.5);
  if (task.min && chars < task.min) score -= Math.round(((task.min - chars) / task.min) * 35);
  const ck = checks.length ? checks.filter((c) => c.ok).length / checks.length : 1;
  score -= Math.round((1 - ck) * 15);
  score = Math.max(0, Math.min(100, Math.round(score)));
  if (!chars) score = 0;

  const order = { err: 0, warn: 1, tip: 2 };
  issues.sort((a, b) => order[a.sev] - order[b.sev]);
  return { chars, sents: sents.length, styles, styleMain: mainStyle(styles), issues, checks, score, cnt };
}

function mainStyle(st) {
  const e = Object.entries(st).filter(([k]) => k !== 'other').sort((a, b) => b[1] - a[1]);
  return e[0] && e[0][1] ? STYLE_UZ[e[0][0]] : '—';
}

// 51/52: bo'sh joy javoblarini tekshirish
export function checkBlank(task, i, ans) {
  const b = task.blanks[i];
  const a = (ans || '').trim();
  if (!a) return { verdict: 'empty', label: 'Javob yozilmagan', pts: 0 };
  const n = norm(a);
  const st = styleOf(a);
  const styleOk = task.style === 'plain' ? st === 'plain' : task.n === 51 ? st === 'formal' : st === 'formal' || st === 'polite';
  const styleNote = styleOk ? '' : task.style === 'plain' ? ' Javob -다 bilan tugashi kerak.' : ' Javob matn uslubida (-습니다) tugashi kerak.';
  if (b.ok.some((x) => norm(x) === n)) return styleOk ? { verdict: 'ok', label: 'To‘g‘ri', pts: 5 } : { verdict: 'part', label: 'Mazmun to‘g‘ri, uslub xato.' + styleNote, pts: 3 };
  const keysOk = b.keys.every((g) => g.some((k) => n.includes(norm(k))));
  if (keysOk) return { verdict: 'part', label: `Mazmun to‘g‘ri yo‘nalishda — namunaga solishtiring.${styleNote}`, pts: styleOk ? 4 : 2 };
  return { verdict: 'bad', label: `Mazmunga mos emas.${styleNote}`, pts: 0 };
}

// Xatolar asosida mashqlar: foydalanuvchining o'z xatolaridan + bankdan
export function makeDrills(task, res, DRILLS, max = 8) {
  const out = [];
  const used = new Set();
  const own = res.issues.filter((i) => i.wrong && i.right && ['spelling', 'spacing', 'particle', 'copula'].includes(i.type) && i.right.length < 40);
  for (const i of own.slice(0, 4)) {
    out.push({ q: 'Sizning matningizdan: qaysi yozuv to‘g‘ri?', o: [i.right, i.wrong], a: 0, why: i.why, own: true });
  }
  const types = [...new Set(res.issues.map((i) => i.type))];
  const bankKeys = [];
  for (const t of types) {
    if (t === 'style') bankKeys.push(task.style === 'plain' ? 'stylePlain' : 'stylePolite');
    else if (t === 'stylePlain') bankKeys.push('stylePlain');
    else if (DRILLS[t]) bankKeys.push(t);
    else if (t === 'repeat' || t === 'connect') bankKeys.push('connect');
  }
  if (!bankKeys.length) bankKeys.push(task.lvl === 'topik' ? (task.style === 'plain' ? 'topik' : 'stylePolite') : task.lvl === 'mid' ? 'connect' : 'particle');
  if (task.lvl === 'topik' && task.style === 'plain' && !bankKeys.includes('topik')) bankKeys.push('topik');
  let k = 0;
  while (out.length < max && bankKeys.length) {
    const key = bankKeys[k % bankKeys.length];
    const pool = (DRILLS[key] || []).filter((d) => !used.has(d));
    if (!pool.length) {
      bankKeys.splice(k % bankKeys.length, 1);
      continue;
    }
    const d = pool[Math.floor(Math.random() * pool.length)];
    used.add(d);
    out.push(d);
    k++;
  }
  return out;
}

// Matndagi xato bo'laklarini belgilash uchun segmentlar
export function markSegments(text, issues) {
  const marks = [];
  for (const it of issues) {
    if (!it.wrong || it.type === 'style' || it.type === 'repeat') continue;
    let from = 0;
    let idx;
    while ((idx = text.indexOf(it.wrong, from)) !== -1) {
      marks.push([idx, idx + it.wrong.length, it.sev]);
      from = idx + it.wrong.length;
    }
  }
  marks.sort((a, b) => a[0] - b[0]);
  const segs = [];
  let pos = 0;
  for (const [s, e, sev] of marks) {
    if (s < pos) continue;
    if (s > pos) segs.push({ t: text.slice(pos, s) });
    segs.push({ t: text.slice(s, e), sev });
    pos = e;
  }
  if (pos < text.length) segs.push({ t: text.slice(pos) });
  return segs;
}
