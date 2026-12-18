import { HttpError, json, readJson, now, weekStart, dayStart, randomId } from '../../src/http.js';
import { makeToken, readToken, verifyInitData, safeEqual, deriveSecret } from '../../src/auth.js';
import {
  WORDS,
  LEVELS,
  BY_LEVEL,
  QUESTIONS,
  TIME_LIMIT_MS,
  GRACE_MS,
  FEEDBACK_MS,
  MAX_SCORE,
  buildTest,
  publicQuestion,
  pointsFor,
} from '../../src/quiz.js';
import {
  SETS,
  SET_BY_ID,
  FREE_PER_MONTH,
  SECTION_GRACE_MS,
  HEARTBEAT_LIMIT_MS,
  PREMIUM_DAYS,
  sectionsFor,
  sectionMs,
  publicSet,
  monthStart,
  isPremium,
  planOf,
  PRICES,
  priceFor,
  PLAN_TITLE,
  scoreAttempt,
  reviewOf,
  applyWriteGrade,
  needsWriteGrade,
} from '../../src/mock.js';
import { CARD_ORDER, CARD_BY_ID, cardOut } from '../../src/cards.js';
import { TYPE_WORDS, dailyWords, typeStats, jamo } from '../../src/typing.js';
import { LESSON_LEVELS, SPEAK_DAILY, SPEAK_GLOBAL_DAILY, SPEAK_MAX_BYTES, AUDIO_MAX_BYTES, TTS_MODEL, VOICE_PRESETS, parseJson, parseLines, cleanLesson, liveProblems, publicLine, voiceSig, sha, ttsLine, b64ToBytes, scoreSpeech, transcribeKo } from '../../src/listen.js';
import { AI_DAILY, AI_GLOBAL_DAILY, cleanInput, analyzeWithAI } from '../../src/write-ai.js';
import { gradeMockWriting } from '../../src/mock-write-ai.js';

const TEST_TTL_MS = 60 * 60 * 1000;
const CARD_TTL_MS = 3 * 86400 * 1000;
const CARD_MAX_BYTES = 800 * 1024;

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  const segs = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  const route = `${request.method} /${segs.join('/')}`;
  try {
    if (!env.DB) throw new HttpError(500, 'DB ulanmagan');
    return await dispatch(route, segs, request, env);
  } catch (e) {
    if (e instanceof HttpError) return json({ ...(e.data || {}), error: e.message }, e.status);
    console.error(e);
    return json({ error: "Serverda xatolik. Birozdan keyin qayta urinib ko'ring." }, 500);
  }
}

async function dispatch(route, segs, request, env) {
  switch (route) {
    case 'GET /config':
      return json({
        botUsername: env.BOT_USERNAME || '',
        appShortName: env.APP_SHORT_NAME || '',
        siteUrl: env.SITE_URL || '',
        tgLogin: (await getSettings(env)).tgLogin,
        price: (await getSettings(env)).prices.one,
        freePerMonth: FREE_PER_MONTH,
        audio: await hasAudioFiles(env),
        questions: QUESTIONS,
        timeLimitMs: TIME_LIMIT_MS,
        feedbackMs: FEEDBACK_MS,
        maxScore: MAX_SCORE,
        levels: LEVELS.map((l) => ({ level: l, words: BY_LEVEL[l].length })),
      });
    case 'POST /auth/telegram':
      return authTelegram(request, env);
    case 'POST /auth/guest':
      return authGuest(request, env);
    case 'POST /auth/tg-link':
      return tgLinkStart(request, env);
    case 'POST /auth/tg-link/check':
      return tgLinkCheck(request, env);
    case 'POST /tg/webhook':
      return tgWebhook(request, env);
    case 'GET /me':
      return getMe(request, env);
    case 'PATCH /me':
      return patchMe(request, env);
    case 'POST /free/use':
      return freeUseRoute(request, env);
    case 'POST /test/start':
      return startTest(request, env);
    case 'POST /test/answer':
      return answer(request, env);
    case 'GET /leaderboard':
      return leaderboard(request, env);
    case 'GET /mock/home':
      return mockHome(request, env);
    case 'POST /mock/start':
      return mockStart(request, env);
    case 'POST /mock/answer':
      return mockAnswer(request, env);
    case 'POST /mock/next':
      return mockNext(request, env);
    case 'POST /mock/heartbeat':
      return mockHeartbeat(request, env);
    case 'POST /mock/write-grade':
      return mockWriteGrade(request, env);
    case 'POST /mock/abandon':
      return mockAbandon(request, env);
    case 'GET /pay/info':
      return payInfo(request, env);
    case 'POST /pay/submit':
      return paySubmit(request, env);
    case 'POST /track':
      return trackScreens(request, env);
    case 'POST /cron/tick':
      return cronTick(request, env);
    case 'POST /write/ai':
      return writeAI(request, env);
    case 'GET /hand/state':
      return handState(request, env);
    case 'POST /hand/done':
      return handDone(request, env);
    case 'POST /hand/share':
      return handShare(request, env);
    case 'POST /game/start':
      return gameStart(request, env);
    case 'POST /game/end':
      return gameEnd(request, env);
    case 'GET /game/board':
      return gameBoard(request, env);
    case 'GET /cards':
      return cardsGet(request, env);
    case 'POST /cards/mark':
      return cardsMark(request, env);
    case 'POST /type/start':
      return typeStart(request, env);
    case 'POST /type/submit':
      return typeSubmit(request, env);
    case 'GET /type/board':
      return typeBoard(request, env);
    case 'GET /type/podium':
      return typePodium(request, env);
    case 'GET /lessons':
      return lessonsList(request, env);
    case 'GET /lesson':
      return lessonGet(request, env);
    case 'POST /lesson/progress':
      return lessonProgress(request, env);
    case 'POST /lesson/speak':
      return lessonSpeak(request, env);
    case 'GET /service/info':
      return serviceInfo(request, env);
    case 'POST /service/request':
      return serviceRequest(request, env);
  }
  if (segs[0] === 'mock' && segs[1] === 'result' && segs.length === 3 && request.method === 'GET') {
    return mockResult(request, env, segs[2]);
  }
  if (segs[0] === 'card' && segs.length === 2) {
    if (request.method === 'POST') return uploadCard(request, env, segs[1]);
    if (request.method === 'GET') return getCard(request, env, segs[1]);
  }
  if (segs[0] === 'audio' && segs.length === 2 && request.method === 'GET') return lessonAudio(env, segs[1]);
  if (segs[0] === 'admin') return admin(segs.slice(1), request, env);
  throw new HttpError(404, 'Topilmadi');
}

/* ---------------- yordamchilar ---------------- */

function cleanName(v) {
  const s = String(v ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length < 2) throw new HttpError(400, "Ism kamida 2 ta harfdan iborat bo'lsin");
  if (s.length > 40) throw new HttpError(400, 'Ism juda uzun (40 ta belgigacha)');
  return s;
}

function cleanHandle(platform, v) {
  let s = String(v ?? '').trim();
  s = s.replace(/^https?:\/\//i, '').replace(/^(www\.)?(t\.me|telegram\.me|instagram\.com)\//i, '');
  s = s.replace(/^@/, '').split(/[/?#]/)[0].trim();
  const re = platform === 'ig' ? /^[A-Za-z0-9._]{1,30}$/ : /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
  if (!re.test(s)) {
    throw new HttpError(
      400,
      platform === 'ig'
        ? "Instagram username noto'g'ri (faqat harf, raqam, nuqta va _)"
        : "Telegram username noto'g'ri (5–32 belgi: harf, raqam va _)"
    );
  }
  return s;
}

async function requireUser(request, env) {
  const uid = await readToken(env, request);
  if (!uid) throw new HttpError(401, 'Qaytadan kiring');
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(uid).first();
  if (!user) throw new HttpError(401, 'Qaytadan kiring');
  return user;
}

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  handle: u.handle,
  platform: u.platform,
  photo: u.photo,
  verified: !!u.verified,
  onboarded: !!u.onboarded,
  premium: isPremium(u),
  plan: planOf(u),
  premiumUntil: u.premium_until || 0,
});

// Yozish mashqi ballari (hand_days) shu davr uchun test natijasiga qo'shiladi
const HAND_BONUS_SQL = '(SELECT COALESCE(SUM(hd.points), 0) FROM hand_days hd WHERE hd.user_id = u.id AND hd.day >= ?)';

async function bestOf(env, userId, level, since) {
  const r = await env.DB.prepare(
    `SELECT MAX(t.score) + ${HAND_BONUS_SQL} AS s FROM tests t JOIN users u ON u.id = t.user_id
     WHERE t.user_id = ? AND t.level = ? AND t.finished_at >= ?`
  )
    .bind(since, userId, level, since)
    .first();
  return r && r.s != null ? r.s : null;
}

async function rankOf(env, userId, level, since) {
  const score = await bestOf(env, userId, level, since);
  if (score == null) return null;
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS c FROM (
       SELECT t.user_id, MAX(t.score) + ${HAND_BONUS_SQL} AS s FROM tests t JOIN users u ON u.id = t.user_id
       WHERE t.level = ? AND t.finished_at >= ? AND u.blocked = 0
       GROUP BY t.user_id
     ) WHERE s > ?`
  )
    .bind(since, level, since, score)
    .first();
  return { rank: (r?.c ?? 0) + 1, score };
}

/* ---------------- kirish ---------------- */

async function authTelegram(request, env) {
  const body = await readJson(request);
  const tg = await verifyInitData(body.initData, env.BOT_TOKEN);
  if (!tg) throw new HttpError(401, "Telegram ma'lumotlari tasdiqlanmadi. Mini App'ni qayta oching.");
  const user = await upsertTgUser(env, tg);
  return json({ token: await makeToken(env, user.id), user: publicUser(user) });
}

// Telegram foydalanuvchisini topadi yoki yaratadi (Mini App va bot orqali kirish uchun umumiy)
async function upsertTgUser(env, tg, { onboarded = 0 } = {}) {
  const t = now();
  const handle = tg.username || null;
  const photo = typeof tg.photo_url === 'string' && tg.photo_url.startsWith('https://') ? tg.photo_url : null;
  const tgName = [tg.first_name, tg.last_name].filter(Boolean).join(' ').trim() || handle || 'Foydalanuvchi';

  const user = await env.DB.prepare('SELECT * FROM users WHERE tg_id = ?').bind(tg.id).first();
  if (user) {
    await env.DB.prepare('UPDATE users SET handle = ?, photo = COALESCE(?, photo), platform = ?, last_seen = ? WHERE id = ?')
      .bind(handle, photo, 'tg', t, user.id)
      .run();
  } else {
    // Avval brauzerda shu @username bilan kirgan bo'lsa — o'sha yozuvni tasdiqlab, natijalarini saqlab qolamiz
    const guest = handle
      ? await env.DB.prepare(
          "SELECT * FROM users WHERE tg_id IS NULL AND platform = 'tg' AND handle = ? COLLATE NOCASE LIMIT 1"
        )
          .bind(handle)
          .first()
      : null;
    if (guest) {
      await env.DB.prepare(
        'UPDATE users SET tg_id = ?, handle = ?, photo = ?, verified = 1, last_seen = ? WHERE id = ?'
      )
        .bind(tg.id, handle, photo, t, guest.id)
        .run();
    } else {
      await env.DB.prepare(
        `INSERT INTO users (tg_id, name, handle, platform, photo, verified, onboarded, created_at, last_seen)
         VALUES (?, ?, ?, 'tg', ?, 1, ?, ?, ?)`
      )
        .bind(tg.id, tgName.slice(0, 40), handle, photo, onboarded, t, t)
        .run();
    }
  }
  return env.DB.prepare('SELECT * FROM users WHERE tg_id = ?').bind(tg.id).first();
}

async function authGuest(request, env) {
  const body = await readJson(request);
  const platform = body.platform === 'ig' ? 'ig' : 'tg';
  const name = cleanName(body.name);
  const handle = cleanHandle(platform, body.handle);
  const t = now();

  const existing = await env.DB.prepare(
    'SELECT * FROM users WHERE platform = ? AND handle = ? COLLATE NOCASE ORDER BY verified DESC LIMIT 1'
  )
    .bind(platform, handle)
    .first();
  if (existing && existing.verified) {
    throw new HttpError(
      409,
      'Bu username Telegram orqali tasdiqlangan. Iltimos, Telegram’dagi palli Mini App orqali kiring.'
    );
  }
  let id;
  if (existing) {
    id = existing.id;
    await env.DB.prepare('UPDATE users SET name = ?, handle = ?, onboarded = 1, last_seen = ? WHERE id = ?')
      .bind(name, handle, t, id)
      .run();
  } else {
    const r = await env.DB.prepare(
      `INSERT INTO users (tg_id, name, handle, platform, verified, onboarded, created_at, last_seen)
       VALUES (NULL, ?, ?, ?, 0, 1, ?, ?)`
    )
      .bind(name, handle, platform, t, t)
      .run();
    id = r.meta.last_row_id;
  }
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  return json({ token: await makeToken(env, id), user: publicUser(user) });
}

async function getMe(request, env) {
  const user = await requireUser(request, env);
  await env.DB.prepare('UPDATE users SET last_seen = ? WHERE id = ?').bind(now(), user.id).run();
  const ws = weekStart();
  const counts = await env.DB.prepare(
    'SELECT level, COUNT(*) AS n, MAX(score) AS best FROM tests WHERE user_id = ? AND finished_at IS NOT NULL GROUP BY level'
  )
    .bind(user.id)
    .all();
  const levels = {};
  for (const l of LEVELS) {
    const row = counts.results.find((r) => r.level === l);
    levels[l] = {
      tests: row?.n ?? 0,
      best: row?.best ?? null,
      week: await rankOf(env, user.id, l, ws),
    };
  }
  return json({ user: publicUser(user), levels });
}

async function patchMe(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const name = cleanName(body.name);
  await env.DB.prepare('UPDATE users SET name = ?, onboarded = 1 WHERE id = ?').bind(name, user.id).run();
  return json({ user: publicUser({ ...user, name, onboarded: 1 }) });
}

/* ---------------- test ---------------- */

async function startTest(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const level = Number(body.level);
  if (!LEVELS.includes(level)) throw new HttpError(400, "Daraja noto'g'ri");
  const free = await useFree(env, user, 'quiz');
  const qs = buildTest(level);
  const id = randomId();
  const t = now();
  await env.DB.prepare(
    `INSERT INTO tests (id, user_id, level, questions, q_started_at, started_at) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(id, user.id, level, JSON.stringify(qs), t, t)
    .run();
  return json({
    _free: free,
    testId: id,
    level,
    timeLimitMs: TIME_LIMIT_MS,
    feedbackMs: FEEDBACK_MS,
    questions: qs.map(publicQuestion),
  });
}

async function answer(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const { testId } = body;
  const i = Number(body.i);
  const choice = Number(body.choice);
  const t = now();

  const test = await env.DB.prepare('SELECT * FROM tests WHERE id = ?').bind(String(testId || '')).first();
  if (!test || test.user_id !== user.id) throw new HttpError(404, 'Test topilmadi');
  if (test.finished_at) throw new HttpError(409, 'Bu test allaqachon tugagan');
  if (t - test.started_at > TEST_TTL_MS) throw new HttpError(410, "Test muddati o'tgan. Yangisini boshlang.");
  if (i !== test.n_answered) throw new HttpError(409, 'Savol tartibi buzildi');

  const qs = JSON.parse(test.questions);
  const q = qs[i];
  const ms = Math.max(0, t - test.q_started_at);
  const valid = Number.isInteger(choice) && choice >= 0 && choice < q.o.length;
  const ok = valid && choice === q.a && ms <= TIME_LIMIT_MS + GRACE_MS;
  const pts = pointsFor(ok, Math.min(ms, TIME_LIMIT_MS));
  const answers = JSON.parse(test.answers);
  answers.push({ c: valid ? choice : -1, ms, p: pts });
  const score = test.score + pts;
  const correct = test.correct + (ok ? 1 : 0);
  const done = answers.length >= qs.length;

  const upd = await env.DB.prepare(
    `UPDATE tests SET answers = ?, n_answered = n_answered + 1, score = ?, correct = ?, q_started_at = ?, finished_at = ?
     WHERE id = ? AND n_answered = ?`
  )
    .bind(JSON.stringify(answers), score, correct, t + FEEDBACK_MS, done ? t : null, test.id, i)
    .run();
  if (!upd.meta.changes) throw new HttpError(409, 'Javob allaqachon qabul qilingan');

  const res = { ok, correctIndex: q.a, points: pts, score, correct, done };
  if (done) {
    const prevBest = await env.DB.prepare(
      'SELECT MAX(score) AS s FROM tests WHERE user_id = ? AND level = ? AND finished_at IS NOT NULL AND id != ?'
    )
      .bind(user.id, test.level, test.id)
      .first();
    const week = await rankOf(env, user.id, test.level, weekStart());
    res.result = {
      testId: test.id,
      level: test.level,
      score,
      correct,
      total: qs.length,
      maxScore: MAX_SCORE,
      prevBest: prevBest?.s ?? null,
      isBest: prevBest?.s == null || score > prevBest.s,
      week,
      wrong: qs
        .map((qq, k) => ({ qq, a: answers[k] }))
        .filter(({ a }) => a.p === 0)
        .map(({ qq, a }) => ({
          id: qq.w,
          ko: WORDS[qq.w].ko,
          uz: WORDS[qq.w].uz,
          chosen: a.c >= 0 ? WORDS[qq.o[a.c]].uz : null,
        })),
    };
  }
  return json(res);
}

/* ---------------- reyting ---------------- */

async function leaderboard(request, env) {
  const url = new URL(request.url);
  const level = Number(url.searchParams.get('level') || 1);
  if (!LEVELS.includes(level)) throw new HttpError(400, "Daraja noto'g'ri");
  const period = url.searchParams.get('period') === 'all' ? 'all' : 'week';
  const since = period === 'all' ? 0 : weekStart();
  const uid = await readToken(env, request);

  // SQLite: MAX() bilan birga olingan ustunlar aynan o'sha eng yaxshi natija qatoridan keladi
  const rows = await env.DB.prepare(
    `SELECT u.id, u.name, u.handle, u.platform, u.photo, u.verified,
            MAX(t.score) + ${HAND_BONUS_SQL} AS score, t.correct AS correct, t.finished_at AS at
     FROM tests t JOIN users u ON u.id = t.user_id
     WHERE t.level = ? AND t.finished_at >= ? AND u.blocked = 0
     GROUP BY t.user_id
     ORDER BY score DESC, at ASC
     LIMIT 100`
  )
    .bind(since, level, since)
    .all();

  let prevScore = null;
  let prevRank = 0;
  const items = rows.results.map((r, idx) => {
    const rank = r.score === prevScore ? prevRank : idx + 1;
    prevScore = r.score;
    prevRank = rank;
    return {
      rank,
      name: r.name,
      handle: r.handle,
      platform: r.platform,
      photo: r.photo,
      verified: !!r.verified,
      score: r.score,
      correct: r.correct,
      isMe: r.id === uid,
    };
  });
  const me = uid ? await rankOf(env, uid, level, since) : null;
  return json({ level, period, items, me });
}

/* ---------------- yozish mashqi (qo'lda yozish) ---------------- */

const HAND_POINTS = 10;
const HAND_STAGE = /^(jamo|syl|start|l[1-6])$/;

async function handStreak(env, userId) {
  const rows = await env.DB.prepare('SELECT day FROM hand_days WHERE user_id = ? ORDER BY day DESC LIMIT 400').bind(userId).all();
  const days = new Set(rows.results.map((r) => r.day));
  let d = dayStart();
  if (!days.has(d)) d = dayStart(d - 12 * 3600 * 1000);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = dayStart(d - 12 * 3600 * 1000);
  }
  return n;
}

async function handState(request, env) {
  const user = await requireUser(request, env);
  const [prog, today, streak] = await Promise.all([
    env.DB.prepare('SELECT data FROM hand_progress WHERE user_id = ?').bind(user.id).first(),
    env.DB.prepare('SELECT points, words FROM hand_days WHERE user_id = ? AND day = ?').bind(user.id, dayStart()).first(),
    handStreak(env, user.id),
  ]);
  let progress = {};
  try {
    progress = JSON.parse(prog?.data || '{}');
  } catch {}
  return json({ progress, todayDone: !!today, todayWords: today ? JSON.parse(today.words || '[]') : [], streak, points: HAND_POINTS });
}

function cleanHandWords(v) {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 6).map((w) => [String(w?.[0] ?? '').replace(/[^가-힣ㄱ-ㅣ ]/g, '').slice(0, 20), String(w?.[1] ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 80)]).filter((w) => w[0]);
}

async function handDone(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const stage = String(b?.stage || '');
  const pos = Math.floor(Number(b?.pos));
  if (!HAND_STAGE.test(stage) || !Number.isFinite(pos) || pos < 0 || pos > 5000) throw new HttpError(400, 'Ma’lumot noto‘g‘ri');
  const words = cleanHandWords(b?.words);
  const t = now();
  const prog = await env.DB.prepare('SELECT data FROM hand_progress WHERE user_id = ?').bind(user.id).first();
  let data = {};
  try {
    data = JSON.parse(prog?.data || '{}');
  } catch {}
  data[stage] = Math.max(Number(data[stage]) || 0, pos);
  data.cur = stage;
  const day = dayStart(t);
  const [, ins] = await env.DB.batch([
    env.DB.prepare('INSERT INTO hand_progress (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').bind(user.id, JSON.stringify(data), t),
    env.DB.prepare('INSERT OR IGNORE INTO hand_days (user_id, day, points, words, created_at) VALUES (?, ?, ?, ?, ?)').bind(user.id, day, HAND_POINTS, JSON.stringify(words), t),
  ]);
  const points = ins?.meta?.changes ? HAND_POINTS : 0;
  return json({ points, progress: data, streak: await handStreak(env, user.id) });
}

/* ---------------- «So‘z kartochkalari» ---------------- */

async function cardMarks(env, uid) {
  const { results } = await env.DB.prepare('SELECT word_id, known FROM card_marks WHERE user_id = ?').bind(uid).all();
  const m = new Map();
  for (const r of results) if (CARD_BY_ID.has(r.word_id)) m.set(r.word_id, r.known);
  return m;
}
function cardCounts(m) {
  let good = 0;
  for (const k of m.values()) if (k) good++;
  return { total: CARD_ORDER.length, good, bad: m.size - good };
}

// mode: new — hali ko‘rilmaganlar (tartib bo‘yicha), bad — bilmaydiganlar, good — biladiganlar
async function cardsGet(request, env) {
  const url = new URL(request.url);
  const user = await requireUser(request, env);
  const mode = ['new', 'bad', 'good'].includes(url.searchParams.get('mode')) ? url.searchParams.get('mode') : 'new';
  const limit = Math.max(0, Math.min(3000, Number(url.searchParams.get('limit')) || 0));
  const skip = new Set(String(url.searchParams.get('skip') || '').split(',').map(Number).filter(Boolean).slice(0, 200));
  const m = await cardMarks(env, user.id);
  const items = [];
  let next = 0;
  for (let i = 0; i < CARD_ORDER.length; i++) {
    const w = CARD_ORDER[i];
    const k = m.get(w.id);
    if (mode === 'new' ? k === undefined : k === (mode === 'good' ? 1 : 0)) {
      if (mode === 'new' && !next) next = i + 1;
      if (items.length < limit && !skip.has(w.id)) items.push(cardOut(w));
    }
  }
  return json({ counts: cardCounts(m), next, items });
}

// known: true — bilaman, false — bilmayman, null — belgini olib tashlash («qaytarish» uchun)
async function cardsMark(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const id = Number(b.id);
  if (!CARD_BY_ID.has(id)) throw new HttpError(400, 'So‘z topilmadi');
  if (b.known === null) {
    await env.DB.prepare('DELETE FROM card_marks WHERE user_id = ? AND word_id = ?').bind(user.id, id).run();
  } else {
    await env.DB.prepare(
      'INSERT INTO card_marks (user_id, word_id, known, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, word_id) DO UPDATE SET known = excluded.known, updated_at = excluded.updated_at'
    ).bind(user.id, id, b.known ? 1 : 0, now()).run();
  }
  return json({ ok: true });
}

/* ---------------- «Tez yozish» ---------------- */

// mode: day — bugungi umumiy 25 so‘z; mine — «So‘z kartochkalari»dagi «Bilmayman» so‘zlari (yetmasa «Bilaman», keyin bugungilar)
async function typeStart(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request).catch(() => ({}));
  const free = await useFree(env, user, 'type');
  const mode = b?.mode === 'mine' ? 'mine' : 'day';
  const day = dayStart();
  const id = randomId(16);
  let words = dailyWords(day);
  let bad = 0;
  if (mode === 'mine') {
    const m = await cardMarks(env, user.id);
    const ok = (w) => /^[가-힣]{1,5}$/.test(w.ko);
    const mix = (a) => a.map((w) => [Math.random(), w]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const pick = (k) => mix([...m].filter(([, v]) => v === k).map(([wid]) => CARD_BY_ID.get(wid)).filter(ok));
    const badW = pick(0);
    bad = badW.length;
    const seen = new Set();
    const out = [];
    for (const w of [...badW, ...pick(1), ...words]) {
      if (out.length >= TYPE_WORDS) break;
      if (seen.has(w.ko)) continue;
      seen.add(w.ko);
      out.push({ ko: w.ko, uz: w.uz });
    }
    words = out;
  }
  await env.DB.prepare('INSERT INTO type_runs (id, user_id, day, started_at, mode, words) VALUES (?, ?, ?, ?, ?, ?)').bind(id, user.id, day, now(), mode, mode === 'mine' ? JSON.stringify(words.map((w) => w.ko)) : null).run();
  const best = await env.DB.prepare('SELECT MAX(wpm) AS w FROM type_runs WHERE user_id = ? AND day = ? AND finished_at IS NOT NULL').bind(user.id, day).first();
  return json({ id, day, mode, bad, words, best: best?.w || 0, _free: free });
}

// Natijani server o‘zi qayta hisoblaydi: telefon faqat yozilgan so‘zlar va vaqtni yuboradi
async function typeSubmit(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const id = String(b?.id || '').slice(0, 64);
  const ms = Math.floor(Number(b?.ms));
  const typed = Array.isArray(b?.typed) ? b.typed.slice(0, TYPE_WORDS).map((x) => String(x || '').slice(0, 20)) : [];
  if (!id || !Number.isFinite(ms) || ms <= 0 || typed.length !== TYPE_WORDS) throw new HttpError(400, 'Ma’lumot noto‘g‘ri');
  const run = await env.DB.prepare('SELECT user_id, day, started_at, finished_at, words FROM type_runs WHERE id = ?').bind(id).first();
  if (!run || run.user_id !== user.id) throw new HttpError(404, 'Natija topilmadi');
  if (run.finished_at) throw new HttpError(409, 'Bu natija allaqachon reytingga qo‘shilgan');
  const t = now();
  const words = run.words ? parseJson(run.words, []) : dailyWords(run.day).map((w) => w.ko);
  if (words.length !== TYPE_WORDS) throw new HttpError(400, 'Natija topilmadi');
  // Vaqt server hisoblagan vaqtdan uzun bo‘lmaydi va har bir harfga kamida 35 ms (daqiqasiga ~1700 harf — rekorddan ham tez)
  const minMs = words.reduce((n, w) => n + jamo(w).length, 0) * 35;
  if (ms > t - run.started_at + 3000 || ms < minMs) throw new HttpError(400, 'Natija tekshiruvdan o‘tmadi');
  const errs = b?.errs == null ? null : Math.max(0, Math.min(9999, Math.floor(Number(b.errs)) || 0));
  const st = typeStats(words, typed, ms, errs);
  await env.DB.prepare('UPDATE type_runs SET finished_at = ?, wpm = ?, acc = ?, cpm = ?, ms = ? WHERE id = ? AND finished_at IS NULL').bind(t, st.wpm, st.acc, st.cpm, ms, id).run();
  return json({ ok: true, ...st, me: await typeRankOf(env, user.id, run.day, 'day') });
}

const typeSince = (period) => (period === 'week' ? weekStart() : dayStart());

async function typeRankOf(env, userId, _day, period) {
  const since = typeSince(period);
  const mine = await env.DB.prepare('SELECT MAX(wpm) AS w FROM type_runs WHERE user_id = ? AND finished_at >= ?').bind(userId, since).first();
  if (!mine?.w) return null;
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS c FROM (
       SELECT t.user_id, MAX(t.wpm) AS w FROM type_runs t JOIN users u ON u.id = t.user_id
       WHERE t.finished_at >= ? AND u.blocked = 0 GROUP BY t.user_id
     ) WHERE w > ?`
  )
    .bind(since, mine.w)
    .first();
  return { rank: (r?.c ?? 0) + 1, wpm: mine.w };
}

async function typeBoard(request, env) {
  const period = new URL(request.url).searchParams.get('period') === 'week' ? 'week' : 'day';
  const since = typeSince(period);
  const uid = await readToken(env, request);
  const rows = await env.DB.prepare(
    `SELECT u.id, u.name, u.handle, u.platform, u.photo, u.verified, MAX(t.wpm) AS wpm,
            (SELECT acc FROM type_runs x WHERE x.user_id = t.user_id AND x.finished_at >= ? ORDER BY x.wpm DESC, x.acc DESC LIMIT 1) AS acc
     FROM type_runs t JOIN users u ON u.id = t.user_id
     WHERE t.finished_at >= ? AND u.blocked = 0
     GROUP BY t.user_id
     ORDER BY wpm DESC, MIN(t.finished_at) ASC
     LIMIT 50`
  )
    .bind(since, since)
    .all();
  let prev = null;
  let prevRank = 0;
  const items = rows.results.map((r, i) => {
    const rank = r.wpm === prev ? prevRank : i + 1;
    prev = r.wpm;
    prevRank = rank;
    return { rank, name: r.name, handle: r.handle, platform: r.platform, photo: r.photo, verified: !!r.verified, wpm: r.wpm, acc: r.acc, isMe: r.id === uid };
  });
  const me = uid ? await typeRankOf(env, uid, null, period) : null;
  return json({ period, items, me });
}

// Bosh sahifa uchun: eng tez 3 ta (ism bilan) va eng sekin 3 ta (ismsiz; o‘zi bo‘lsa «Siz»)
async function typePodium(request, env) {
  const period = new URL(request.url).searchParams.get('period') === 'day' ? 'day' : 'week';
  const since = typeSince(period);
  const uid = await readToken(env, request);
  const rows = await env.DB.prepare(
    `SELECT u.id, u.name, u.handle, u.platform, u.photo, u.verified, MAX(t.wpm) AS wpm
     FROM type_runs t JOIN users u ON u.id = t.user_id
     WHERE t.finished_at >= ? AND u.blocked = 0 AND t.wpm IS NOT NULL
     GROUP BY t.user_id
     ORDER BY wpm DESC, MIN(t.finished_at) ASC`
  )
    .bind(since)
    .all();
  const all = rows.results;
  const top = all.slice(0, 3).map((r, i) => ({ rank: i + 1, name: r.name, handle: r.handle, platform: r.platform, photo: r.photo, verified: !!r.verified, wpm: r.wpm, isMe: r.id === uid }));
  // Pastki uchlik tepadagilar bilan kesishmaydi: kamida 4 ishtirokchi bo‘lsa chiqadi
  const rest = all.slice(3);
  const bottom = rest.slice(-3).reverse().map((r, k) => ({ rank: all.length - k, wpm: r.wpm, isMe: r.id === uid }));
  const mine = uid ? all.findIndex((r) => r.id === uid) : -1;
  return json({ period, total: all.length, top, bottom, me: mine >= 0 ? { rank: mine + 1, wpm: all[mine].wpm } : null });
}

/* ---------------- bepul urinishlar: har bo‘limda oyiga 2 ta ---------------- */

// Istalgan summa → kunlar: tarif narxi 30 kunga teng, kamida 1 kun

const FREE_SECTIONS = {
  quiz: 'So‘z testi', type: 'Tez yozish', game: 'So‘z ovchisi', hand: 'So‘z yozish', cards: 'So‘z kartochkalari',
  listen: 'Tingla–Yoz–Gapir', write: '쓰기 · matn yozish', writeai: 'AI ustoz', mock: 'Mock TOPIK',
};
const limitError = (section) =>
  new HttpError(402, `«${FREE_SECTIONS[section]}» bo‘limidagi bu oygi ${FREE_PER_MONTH} ta bepul urinish tugadi.`, { code: 'limit', section, title: FREE_SECTIONS[section], free: FREE_PER_MONTH });

// Palli Pro bo‘lsa — cheklovsiz (null). Aks holda urinishni yozadi va qolganini qaytaradi; tugagan bo‘lsa 402.
async function useFree(env, user, section) {
  if (isPremium(user)) return null;
  const month = monthStart();
  const row = await env.DB.prepare('SELECT n FROM free_uses WHERE user_id = ? AND section = ? AND month = ?').bind(user.id, section, month).first();
  const n = row?.n || 0;
  if (n >= FREE_PER_MONTH) throw limitError(section);
  await env.DB.prepare('INSERT INTO free_uses (user_id, section, month, n) VALUES (?, ?, ?, 1) ON CONFLICT(user_id, section, month) DO UPDATE SET n = n + 1')
    .bind(user.id, section, month)
    .run();
  return { section, left: FREE_PER_MONTH - n - 1, of: FREE_PER_MONTH };
}

// Faqat brauzerda ishlaydigan bo‘limlar (qo‘lda yozish, kartochkalar, audio dars, 쓰기 topshiriq) boshlanishida chaqiriladi
async function freeUseRoute(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const section = String(b?.section || '');
  if (!['hand', 'cards', 'listen', 'write'].includes(section)) throw new HttpError(400, 'Bo‘lim noto‘g‘ri');
  return json({ ok: true, _free: await useFree(env, user, section) });
}

/* ---------------- faollik statistikasi ---------------- */

// Ekranlar bo‘limlarga guruhlanadi; admin «Faollik» sahifasi shu tartibda ko‘rsatadi
const SECTIONS = [
  ['mock', 'Mock TOPIK', ['mock', 'mockIntro', 'mockCheck', 'exam', 'mockResult', 'mockAbandoned']],
  ['type', 'Tez yozish', ['type', 'typeDone']],
  ['hand', 'So‘z yozish (qo‘lda)', ['hand', 'handDo', 'handDone']],
  ['write', '쓰기 · matn yozish', ['write', 'writeTask', 'writeResult']],
  ['cards', 'So‘z kartochkalari', ['cards', 'cardsList']],
  ['game', 'So‘z ovchisi', ['game', 'gamePlay', 'gameOver']],
  ['games', 'O‘yinlar bo‘limi', ['games']],
  ['quiz', 'So‘z testi', ['home', 'quiz', 'result']],
  ['board', 'Reyting', ['leaderboard']],
  ['listen', 'Tingla–Yoz–Gapir', ['listen', 'listenPlay', 'listenDone']],
  ['pay', 'To‘lov sahifasi', ['pay']],
];
const SCREEN_SECTION = Object.fromEntries(SECTIONS.flatMap(([k, , list]) => list.map((s) => [s, k])));

async function trackScreens(request, env) {
  const uid = await readToken(env, request);
  if (!uid) return json({ ok: false });
  const b = await readJson(request);
  const items = (Array.isArray(b?.items) ? b.items : []).slice(0, 40);
  const day = dayStart();
  const stmts = [];
  for (const x of items) {
    const s = String(x?.s || '');
    if (!SCREEN_SECTION[s]) continue;
    const v = Math.max(0, Math.min(50, Math.floor(Number(x.v)) || 0));
    const ms = Math.max(0, Math.min(15 * 60 * 1000, Math.floor(Number(x.ms)) || 0)); // bir yuborishda ekran boshiga ≤ 15 daqiqa
    if (!v && !ms) continue;
    stmts.push(
      env.DB.prepare(
        'INSERT INTO screen_time (user_id, day, screen, visits, ms) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, day, screen) DO UPDATE SET visits = visits + excluded.visits, ms = ms + excluded.ms'
      ).bind(uid, day, s, v, ms)
    );
  }
  if (stmts.length) await env.DB.batch(stmts);
  return json({ ok: true });
}

// Admin uchun: davr bo‘yicha bo‘limlar va ekranlar (kirganlar soni, ochilishlar, vaqt), kunlik faollar
async function activityReport(env, days) {
  const since = dayStart() - (days - 1) * 86400000;
  const [byScreen, bySection, daily, total] = await env.DB.batch([
    env.DB.prepare('SELECT screen, COUNT(DISTINCT user_id) AS users, SUM(visits) AS visits, SUM(ms) AS ms FROM screen_time WHERE day >= ? GROUP BY screen').bind(since),
    env.DB.prepare('SELECT user_id, screen, SUM(ms) AS ms, SUM(visits) AS v FROM screen_time WHERE day >= ? GROUP BY user_id, screen').bind(since),
    env.DB.prepare('SELECT day, COUNT(DISTINCT user_id) AS users, SUM(ms) AS ms FROM screen_time WHERE day >= ? GROUP BY day ORDER BY day').bind(since),
    env.DB.prepare('SELECT COUNT(DISTINCT user_id) AS users, SUM(ms) AS ms FROM screen_time WHERE day >= ?').bind(since),
  ]);
  const scr = Object.fromEntries(byScreen.results.map((r) => [r.screen, r]));
  const secUsers = {};
  for (const r of bySection.results) {
    const k = SCREEN_SECTION[r.screen];
    if (!k) continue;
    (secUsers[k] ||= new Set()).add(r.user_id);
  }
  const sections = SECTIONS.map(([key, title, list]) => {
    const screens = list.map((s) => ({ screen: s, users: scr[s]?.users || 0, visits: scr[s]?.visits || 0, ms: scr[s]?.ms || 0 }));
    return { key, title, users: secUsers[key]?.size || 0, visits: screens.reduce((n, x) => n + x.visits, 0), ms: screens.reduce((n, x) => n + x.ms, 0), screens };
  }).sort((a, b) => b.ms - a.ms);
  return { days, since, users: total.results[0]?.users || 0, ms: total.results[0]?.ms || 0, daily: daily.results, sections };
}

/* ---------------- «Tingla–Yoz–Gapir» (audio darslar) ---------------- */

const speakerNames = (txt) => Object.fromEntries(Object.entries(parseJson(txt, {})).map(([k, v]) => [k, v?.name || k]));

async function lessonsList(request, env) {
  const user = await requireUser(request, env);
  const [v, p] = await env.DB.batch([
    env.DB.prepare("SELECT id, title, title_ko, level, speakers, lines FROM lessons WHERE status = 'live' ORDER BY sort, id"),
    env.DB.prepare('SELECT lesson_id, pos, finished_at FROM lesson_progress WHERE user_id = ?').bind(user.id),
  ]);
  const prog = Object.fromEntries(p.results.map((r) => [r.lesson_id, { pos: r.pos, finished: !!r.finished_at }]));
  const items = v.results.map((r) => ({ id: r.id, title: r.title, title_ko: r.title_ko, level: r.level, count: parseLines(r.lines).length, dialog: Object.keys(parseJson(r.speakers, {})).length > 1 }));
  return json({ items, progress: prog, pro: planOf(user) === 'pro' });
}

async function lessonGet(request, env) {
  const user = await requireUser(request, env);
  const id = Number(new URL(request.url).searchParams.get('id'));
  const r = await env.DB.prepare("SELECT id, title, title_ko, level, speakers, lines FROM lessons WHERE id = ? AND status = 'live'").bind(id).first();
  if (!r) throw new HttpError(404, 'Dars topilmadi');
  const p = await env.DB.prepare('SELECT pos, finished_at FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').bind(user.id, id).first();
  return json({
    lesson: { id: r.id, title: r.title, title_ko: r.title_ko, level: r.level, speakers: speakerNames(r.speakers), lines: parseLines(r.lines).map(publicLine) },
    progress: p ? { pos: p.pos, finished: !!p.finished_at } : { pos: 0, finished: false },
    pro: planOf(user) === 'pro',
  });
}

async function lessonProgress(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const id = Number(b.id);
  const r = await env.DB.prepare("SELECT lines FROM lessons WHERE id = ? AND status = 'live'").bind(id).first();
  if (!r) throw new HttpError(404, 'Dars topilmadi');
  const count = parseLines(r.lines).length;
  const pos = Math.max(0, Math.min(count, Math.floor(Number(b.pos) || 0)));
  const t = now();
  await env.DB.prepare(
    `INSERT INTO lesson_progress (user_id, lesson_id, pos, finished_at, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, lesson_id) DO UPDATE SET pos = excluded.pos, finished_at = COALESCE(lesson_progress.finished_at, excluded.finished_at), updated_at = excluded.updated_at`
  ).bind(user.id, id, pos, pos >= count ? t : null, t).run();
  return json({ ok: true });
}

// Jumla ovozi: xesh bo‘yicha, o‘zgarmaydi — brauzer uzoq saqlaydi
async function lessonAudio(env, hash) {
  if (!/^[tu][a-f0-9]{30}$/.test(hash)) throw new HttpError(404, 'Topilmadi');
  const r = await env.DB.prepare('SELECT mime, data FROM lesson_audio WHERE hash = ?').bind(hash).first();
  if (!r) throw new HttpError(404, 'Ovoz topilmadi');
  return new Response(new Uint8Array(r.data), { headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable' } });
}

// Talaffuz tekshiruvi — bepul darslar ichida va Palli Pro’da. Ovoz saqlanmaydi: matnga aylantirilib, darhol solishtiriladi.
async function lessonSpeak(request, env) {
  const user = await requireUser(request, env);
  // Bepul foydalanuvchi: shu oy bepul darsni ochgan bo‘lsa, dars ichida AI talaffuz ham ishlaydi (kunlik limit bilan)
  if (!isPremium(user)) {
    const u = await env.DB.prepare("SELECT n FROM free_uses WHERE user_id = ? AND section = 'listen' AND month = ?").bind(user.id, monthStart()).first();
    if (!u?.n) throw limitError('listen');
  }
  const b = await readJson(request);
  const id = Number(b.id);
  const i = Math.floor(Number(b.i));
  const audio = typeof b.audio === 'string' ? b.audio : '';
  if (!audio || audio.length * 0.75 > SPEAK_MAX_BYTES) throw new HttpError(400, 'Yozuv juda uzun yoki bo‘sh. 30 soniyadan qisqa gapiring.');
  if (!/^[A-Za-z0-9+/=]+$/.test(audio.slice(0, 2000))) throw new HttpError(400, 'Yozuv formati noto‘g‘ri');
  const r = await env.DB.prepare("SELECT lines FROM lessons WHERE id = ? AND status = 'live'").bind(id).first();
  const line = r ? parseLines(r.lines)[i] : null;
  if (!line?.ko) throw new HttpError(404, 'Jumla topilmadi');
  const ds = dayStart();
  const [mine, all] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM speak_log WHERE user_id = ? AND created_at >= ?').bind(user.id, ds),
    env.DB.prepare('SELECT COUNT(*) AS n FROM speak_log WHERE created_at >= ?').bind(ds),
  ]);
  if ((mine.results[0]?.n || 0) >= SPEAK_DAILY) throw new HttpError(429, `Bugungi ${SPEAK_DAILY} ta talaffuz tekshiruvi tugadi. Ertaga yana davom etasiz.`);
  if ((all.results[0]?.n || 0) >= SPEAK_GLOBAL_DAILY) throw new HttpError(429, 'Bugun talaffuz tekshiruvi juda ko‘p ishlatildi. Ertaga qayta urinib ko‘ring.');
  const heard = await transcribeKo(env, audio);
  const res = scoreSpeech(line.ko, heard);
  // speak_log.video_id ustuni endi dars ID sini saqlaydi (faqat kunlik limit uchun)
  await env.DB.prepare('INSERT INTO speak_log (user_id, video_id, score, created_at) VALUES (?, ?, ?, ?)').bind(user.id, id, res.score, now()).run();
  return json({ ...res, heard: heard.trim().slice(0, 300), left: Math.max(0, SPEAK_DAILY - (mine.results[0]?.n || 0) - 1) });
}

/* ---------------- ovoz fayllari ---------------- */

// /audio/*.mp3 joylangan-joylanmaganini bir marta tekshiradi (worker yashagancha eslab qoladi)
let AUDIO_FILES = null;
async function hasAudioFiles(env) {
  if (AUDIO_FILES !== null) return AUDIO_FILES;
  try {
    const r = await env.ASSETS.fetch(new Request('https://palli.uz/audio/0.mp3', { method: 'HEAD' }));
    AUDIO_FILES = r.ok && (r.headers.get('content-type') || '').includes('audio');
  } catch {
    AUDIO_FILES = false;
  }
  return AUDIO_FILES;
}

/* ---------------- «So‘z ovchisi» o'yini ---------------- */

// Bitta so'z uchun eng ko'p ball: (10 + 5 tezlik) × 2 kombo
const GAME_MAX_PER_WORD = 30;

async function gameStart(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const mode = b?.mode === 'uz' ? 'uz' : 'ko';
  const free = await useFree(env, user, 'game');
  const id = randomId(16);
  await env.DB.prepare('INSERT INTO game_runs (id, user_id, mode, started_at) VALUES (?, ?, ?, ?)').bind(id, user.id, mode, now()).run();
  return json({ id, _free: free });
}

async function gameEnd(request, env) {
  const user = await requireUser(request, env);
  const b = await readJson(request);
  const id = String(b?.id || '').slice(0, 64);
  const score = Math.floor(Number(b?.score));
  const words = Math.floor(Number(b?.words));
  if (!id || !Number.isFinite(score) || !Number.isFinite(words) || score < 0 || words < 0) throw new HttpError(400, 'Ma’lumot noto‘g‘ri');
  const run = await env.DB.prepare('SELECT user_id, started_at, finished_at FROM game_runs WHERE id = ?').bind(id).first();
  if (!run || run.user_id !== user.id) throw new HttpError(404, 'O‘yin topilmadi');
  if (run.finished_at) throw new HttpError(409, 'Bu o‘yin natijasi allaqachon saqlangan');
  const t = now();
  // Telefon hisoblagan ballni tekshirish: soniyasiga 2 tadan ko'p so'z va so'z boshiga 30 balldan ko'p bo'lmaydi
  const secs = Math.max(1, (t - run.started_at) / 1000);
  if (words > secs * 2 + 3 || score > words * GAME_MAX_PER_WORD) throw new HttpError(400, 'Natija tekshiruvdan o‘tmadi');
  await env.DB.prepare('UPDATE game_runs SET finished_at = ?, score = ?, words = ? WHERE id = ? AND finished_at IS NULL').bind(t, score, words, id).run();
  return json({ ok: true, me: await gameRankOf(env, user.id, weekStart()) });
}

async function gameRankOf(env, userId, since) {
  const mine = await env.DB.prepare('SELECT SUM(score) AS s, SUM(words) AS w FROM game_runs WHERE user_id = ? AND finished_at >= ?').bind(userId, since).first();
  if (!mine?.s) return null;
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS c FROM (
       SELECT g.user_id, SUM(g.score) AS s FROM game_runs g JOIN users u ON u.id = g.user_id
       WHERE g.finished_at >= ? AND u.blocked = 0 GROUP BY g.user_id
     ) WHERE s > ?`
  )
    .bind(since, mine.s)
    .first();
  return { rank: (r?.c ?? 0) + 1, score: mine.s, words: mine.w };
}

async function gameBoard(request, env) {
  const url = new URL(request.url);
  const period = url.searchParams.get('period') === 'all' ? 'all' : 'week';
  const since = period === 'all' ? 1 : weekStart();
  const uid = await readToken(env, request);
  const rows = await env.DB.prepare(
    `SELECT u.id, u.name, u.handle, u.platform, u.photo, u.verified, SUM(g.score) AS score, SUM(g.words) AS words, MAX(g.score) AS best
     FROM game_runs g JOIN users u ON u.id = g.user_id
     WHERE g.finished_at >= ? AND u.blocked = 0
     GROUP BY g.user_id HAVING score > 0
     ORDER BY score DESC, MIN(g.finished_at) ASC
     LIMIT 50`
  )
    .bind(since)
    .all();
  let prev = null;
  let prevRank = 0;
  const items = rows.results.map((r, i) => {
    const rank = r.score === prev ? prevRank : i + 1;
    prev = r.score;
    prevRank = rank;
    return { rank, name: r.name, handle: r.handle, platform: r.platform, photo: r.photo, verified: !!r.verified, score: r.score, words: r.words, best: r.best, isMe: r.id === uid };
  });
  const me = uid ? await gameRankOf(env, uid, since) : null;
  return json({ period, items, me });
}

async function handShare(request, env) {
  const user = await requireUser(request, env);
  if (!user.tg_id) throw new HttpError(400, 'Natijani yuborish uchun saytga Telegram orqali kiring.');
  const today = await env.DB.prepare('SELECT points, words FROM hand_days WHERE user_id = ? AND day = ?').bind(user.id, dayStart()).first();
  if (!today) throw new HttpError(400, 'Avval bugungi mashqni tugating.');
  const words = JSON.parse(today.words || '[]');
  const streak = await handStreak(env, user.id);
  const text = [
    '✍️ Men bugun shuni yozdim:',
    '',
    ...words.map((w) => `${w[0]} — ${w[1]}`),
    '',
    `+${today.points} ball · ketma-ket ${streak} kun`,
    'palli.uz',
  ].join('\n');
  const res = await sendToUser(env, user, text, { kind: 'app', text: 'Yozishni davom ettirish' });
  if (!res.ok) {
    if (unreachable(res)) throw new HttpError(400, `Yuborib bo‘lmadi. Avval @${env.BOT_USERNAME || 'Palliuzbot'} ga /start yozing.`);
    throw new HttpError(502, 'Telegram’ga yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.');
  }
  return json({ ok: true });
}

/* ---------------- natija kartochkasi ---------------- */

async function uploadCard(request, env, testId) {
  const user = await requireUser(request, env);
  const test = await env.DB.prepare('SELECT user_id, finished_at FROM tests WHERE id = ?').bind(testId).first();
  if (!test || test.user_id !== user.id || !test.finished_at) throw new HttpError(404, 'Test topilmadi');
  const buf = new Uint8Array(await request.arrayBuffer());
  if (buf.length < 100 || buf.length > CARD_MAX_BYTES) throw new HttpError(413, 'Rasm hajmi mos emas');
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (!isPng && !isJpg) throw new HttpError(415, 'Faqat PNG yoki JPG');
  const t = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM cards WHERE created_at < ?').bind(t - CARD_TTL_MS),
    env.DB.prepare('INSERT OR REPLACE INTO cards (test_id, mime, data, created_at) VALUES (?, ?, ?, ?)').bind(
      testId,
      isPng ? 'image/png' : 'image/jpeg',
      buf,
      t
    ),
  ]);
  const origin = new URL(request.url).origin;
  return json({ url: `${origin}/api/card/${encodeURIComponent(testId)}` });
}

async function getCard(request, env, testId) {
  const row = await env.DB.prepare('SELECT mime, data FROM cards WHERE test_id = ?').bind(testId).first();
  if (!row) return new Response('Topilmadi', { status: 404 });
  const bytes = row.data instanceof ArrayBuffer ? new Uint8Array(row.data) : Uint8Array.from(row.data);
  const headers = {
    'content-type': row.mime,
    'cache-control': 'public, max-age=86400',
    'access-control-allow-origin': '*',
  };
  if (new URL(request.url).searchParams.has('dl')) {
    headers['content-disposition'] = `attachment; filename="palli-natija.${row.mime === 'image/png' ? 'png' : 'jpg'}"`;
  }
  return new Response(bytes, { headers });
}

/* ---------------- mock imtihon ---------------- */

const RECEIPT_MAX_BYTES = 800 * 1024;

const END_TEXT = {
  closed: 'ilova yopildi',
  hidden: 'ilovadan uzoq vaqt chiqib ketildi',
  back: 'imtihondan chiqildi',
  exit: 'imtihondan chiqildi',
  signal: 'aloqa uzildi yoki ilova yopildi',
  reopen: 'ilova qayta ochildi',
  restart: 'yangi imtihon boshlandi',
};

async function tgSend(env, chatId, text) {
  if (!env.BOT_TOKEN || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  } catch (e) {
    console.error('tgSend', e);
  }
}

async function closeAttempt(env, a, status, reason, extra = {}) {
  const set = SET_BY_ID[a.set_id];
  const result = status === 'finished' && set ? scoreAttempt(set, { ...a, ...extra }) : null;
  const r = await env.DB.prepare(
    `UPDATE mock_attempts SET status = ?, end_reason = ?, finished_at = ?, result = COALESCE(?, result)
     WHERE id = ? AND status = 'active'`
  )
    .bind(status, reason, now(), result ? JSON.stringify(result) : null, a.id)
    .run();
  return { changed: r.meta.changes > 0, result };
}

function abandonedError(reason) {
  return new HttpError(410, `Imtihon bekor qilindi: ${END_TEXT[reason] || 'qoida buzildi'}. Qaytadan topshirishingiz mumkin.`);
}

// Faol urinishni yuklaydi; signal uzoq kelmagan bo'lsa — bekor qiladi
async function loadActive(env, user, id) {
  const a = await env.DB.prepare('SELECT * FROM mock_attempts WHERE id = ?').bind(String(id || '')).first();
  if (!a || a.user_id !== user.id) throw new HttpError(404, 'Imtihon topilmadi');
  if (a.status === 'finished') throw new HttpError(409, 'Bu imtihon allaqachon yakunlangan');
  if (a.status !== 'active') throw abandonedError(a.end_reason);
  const t = now();
  if (t - a.last_seen > HEARTBEAT_LIMIT_MS) {
    await closeAttempt(env, a, 'abandoned', 'signal');
    throw abandonedError('signal');
  }
  const set = SET_BY_ID[a.set_id];
  const secs = sectionsFor(set, !!a.premium);
  const sec = secs[a.section];
  const remainingMs = a.section_started_at + sectionMs(sec) - t;
  return { a, set, secs, sec, remainingMs, t };
}

async function freeUsed(env, userId) {
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM mock_attempts WHERE user_id = ? AND plan = 'free' AND started_at >= ?"
  )
    .bind(userId, monthStart())
    .first();
  return r?.n ?? 0;
}

async function mockHome(request, env) {
  const user = await requireUser(request, env);
  // Ochiq qolgan imtihon — ilova yopilib, qayta ochilgan: qoidaga ko'ra bekor qilinadi
  const act = await env.DB.prepare("SELECT * FROM mock_attempts WHERE user_id = ? AND status = 'active'")
    .bind(user.id)
    .all();
  let cancelled = null;
  for (const a of act.results) {
    await closeAttempt(env, a, 'abandoned', a.last_seen < now() - HEARTBEAT_LIMIT_MS ? 'signal' : 'reopen');
    cancelled = { id: a.id, title: SET_BY_ID[a.set_id]?.title || '' };
  }
  const premium = isPremium(user);
  const plan = planOf(user);
  const used = await freeUsed(env, user.id);
  const hist = await env.DB.prepare(
    `SELECT id, set_id, level, mode, status, end_reason, started_at, finished_at, result
     FROM mock_attempts WHERE user_id = ? ORDER BY started_at DESC LIMIT 10`
  )
    .bind(user.id)
    .all();
  return json({
    premium,
    plan,
    premiumUntil: user.premium_until || 0,
    price: priceFor(user, 'pro', (await getSettings(env)).prices),
    planTitle: PLAN_TITLE,
    ibtTrial: plan !== 'pro' && used < FREE_PER_MONTH,
    examNo: `P${String(user.id).padStart(6, '0')}`,
    freePerMonth: FREE_PER_MONTH,
    freeLeft: premium ? null : Math.max(0, FREE_PER_MONTH - used),
    cancelled,
    sets: SETS.map((s) => ({
      id: s.id,
      level: s.level,
      title: s.title,
      sections: s.sections.map((x) => ({ key: x.key, uz: x.uz, ko: x.ko, minutes: x.minutes, n: x.items.length, premium: x.premium })),
    })),
    history: hist.results.map((h) => {
      let r = null;
      if (h.status === 'finished' && h.result) {
        const full = JSON.parse(h.result);
        r = { total: full.total, max: full.max, grade: full.grade, estimated: full.estimated };
      }
      return {
        id: h.id,
        title: (SET_BY_ID[h.set_id]?.title || h.set_id) + (h.mode === 'ibt' ? ' · IBT' : ''),
        level: h.level,
        status: h.status,
        reason: h.status === 'abandoned' ? END_TEXT[h.end_reason] || '' : null,
        at: h.started_at,
        result: r,
      };
    }),
  });
}

async function mockStart(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const set = SET_BY_ID[String(body.setId || '')];
  if (!set) throw new HttpError(404, 'Imtihon topilmadi');
  const premium = isPremium(user);
  const plan = planOf(user);
  const mode = body.mode === 'ibt' ? 'ibt' : 'std';

  const act = await env.DB.prepare("SELECT * FROM mock_attempts WHERE user_id = ? AND status = 'active'")
    .bind(user.id)
    .all();
  for (const a of act.results) await closeAttempt(env, a, 'abandoned', 'restart');

  // Bepul: oddiy va IBT mock birga — oyiga FREE_PER_MONTH ta
  if (!premium && (await freeUsed(env, user.id)) >= FREE_PER_MONTH) throw limitError('mock');
  const id = randomId();
  const t = now();
  await env.DB.prepare(
    `INSERT INTO mock_attempts (id, user_id, set_id, level, premium, mode, plan, status, section, section_started_at, answers, last_seen, started_at, result)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, '{}', ?, ?, '{"times":{}}')`
  )
    .bind(id, user.id, set.id, set.level, premium ? 1 : 0, mode, plan, t, t, t)
    .run();
  const pub = publicSet(set, premium);
  return json({
    attemptId: id,
    premium,
    plan,
    mode,
    examNo: `P${String(user.id).padStart(6, '0')}`,
    set: pub,
    section: 0,
    remainingMs: pub.sections[0].minutes * 60000,
    heartbeatMs: 15000,
  });
}

async function mockAnswer(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const { a, sec, remainingMs, t } = await loadActive(env, user, body.id);
  const item = sec.items.find((it) => it.id === body.qid);
  if (!item) throw new HttpError(409, 'Bu savol joriy bo‘limda emas');
  if (remainingMs < -SECTION_GRACE_MS) throw new HttpError(409, 'Bu bo‘lim vaqti tugagan');

  // O'qish bo'limida javobni bekor qilish (masalan, tartiblash kartochkalari olib tashlansa)
  if (body.v === null && sec.key === 'read' && !item.write) {
    await env.DB.prepare(
      `UPDATE mock_attempts SET answers = json_remove(answers, ?), last_seen = ? WHERE id = ? AND status = 'active' AND section = ?`
    )
      .bind(`$.${item.id}`, t, a.id, a.section)
      .run();
    return json({ ok: true, remainingMs });
  }
  let v;
  if (item.write) {
    v = String(body.v ?? '').slice(0, 2000);
  } else {
    v = Number(body.v);
    if (!Number.isInteger(v) || v < (item.order ? -1 : 0) || v >= item.o.length) throw new HttpError(400, 'Javob noto‘g‘ri');
  }
  const path = `$.${item.id}`;
  const lockListen = sec.key === 'listen' ? ' AND json_extract(answers, ?) IS NULL' : '';
  const stmt = env.DB.prepare(
    `UPDATE mock_attempts SET answers = json_set(answers, ?, ?), last_seen = ?
     WHERE id = ? AND status = 'active' AND section = ?${lockListen}`
  );
  const binds = [path, v, t, a.id, a.section];
  if (lockListen) binds.push(path);
  const r = await stmt.bind(...binds).run();
  if (!r.meta.changes) {
    if (sec.key === 'listen') throw new HttpError(409, 'Tinglash bo‘limida javobni o‘zgartirib bo‘lmaydi');
    throw new HttpError(409, 'Javob saqlanmadi, qayta urinib ko‘ring');
  }
  return json({ ok: true, remainingMs });
}

async function mockNext(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const { a, secs, sec, t } = await loadActive(env, user, body.id);
  if (Number(body.section) !== a.section) {
    // takroriy so'rov — joriy holatni qaytaramiz
    return json({ section: a.section, remainingMs: a.section_started_at + sectionMs(sec) - t });
  }
  const times = JSON.parse(a.result || '{}').times || {};
  times[sec.key] = Math.min(Math.max(0, t - a.section_started_at), sectionMs(sec));
  const meta = JSON.stringify({ times });

  if (a.section >= secs.length - 1) {
    const { changed } = await closeAttempt(env, a, 'finished', 'done', { result: meta });
    if (!changed) throw new HttpError(409, 'Imtihon holati o‘zgargan');
    return json({ done: true, attemptId: a.id });
  }
  const r = await env.DB.prepare(
    `UPDATE mock_attempts SET section = section + 1, section_started_at = ?, last_seen = ?, result = ?
     WHERE id = ? AND status = 'active' AND section = ?`
  )
    .bind(t, t, meta, a.id, a.section)
    .run();
  if (!r.meta.changes) throw new HttpError(409, 'Imtihon holati o‘zgargan');
  return json({ section: a.section + 1, remainingMs: sectionMs(secs[a.section + 1]) });
}

async function mockHeartbeat(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const { a, remainingMs, t } = await loadActive(env, user, body.id);
  await env.DB.prepare("UPDATE mock_attempts SET last_seen = ? WHERE id = ? AND status = 'active'").bind(t, a.id).run();
  return json({ section: a.section, remainingMs });
}

// navigator.sendBeacon sarlavha yubora olmaydi — token so'rov tanasida keladi
async function mockAbandon(request, env) {
  let body = {};
  try {
    body = JSON.parse(await request.text());
  } catch {
    /* bo'sh */
  }
  const headers = new Headers(request.headers);
  if (body.token && !headers.get('authorization')) headers.set('authorization', `Bearer ${body.token}`);
  const uid = await readToken(env, { headers });
  if (!uid) throw new HttpError(401, 'Qaytadan kiring');
  const a = await env.DB.prepare('SELECT * FROM mock_attempts WHERE id = ?').bind(String(body.id || '')).first();
  if (!a || a.user_id !== uid) throw new HttpError(404, 'Imtihon topilmadi');
  const reason = END_TEXT[body.reason] ? body.reason : 'closed';
  if (a.status === 'active') await closeAttempt(env, a, 'abandoned', reason);
  return json({ ok: true });
}

async function mockResult(request, env, id) {
  const user = await requireUser(request, env);
  const a = await env.DB.prepare('SELECT * FROM mock_attempts WHERE id = ?').bind(id).first();
  if (!a || a.user_id !== user.id) throw new HttpError(404, 'Natija topilmadi');
  if (a.status !== 'finished') {
    return json({ status: a.status, reason: END_TEXT[a.end_reason] || '' });
  }
  const set = SET_BY_ID[a.set_id];
  const premium = isPremium(user);
  const result = JSON.parse(a.result);
  const out = { status: 'finished', premium, at: a.finished_at, result, writePending: needsWriteGrade(result) };
  if (premium) out.review = reviewOf(set, a);
  else {
    // Bepul: faqat bo'lim ballari va taxminiy daraja. Tahlil — Premium'da.
    delete result.types;
    for (const s of result.sections) delete s.ms;
  }
  return json(out);
}

// TOPIK II mock: yozish bo'limini AI bilan baholash (natija sahifasi ochilganda bir marta)
async function mockWriteGrade(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const a = await env.DB.prepare('SELECT * FROM mock_attempts WHERE id = ?').bind(String(body.id || '')).first();
  if (!a || a.user_id !== user.id) throw new HttpError(404, 'Natija topilmadi');
  if (a.status !== 'finished') throw new HttpError(409, 'Imtihon yakunlanmagan');
  const set = SET_BY_ID[a.set_id];
  const result = JSON.parse(a.result);
  if (!set || !needsWriteGrade(result)) return json({ result });
  const since = dayStart();
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM write_ai WHERE created_at >= ?').bind(since).first();
  if ((all?.n || 0) >= AI_GLOBAL_DAILY) throw new HttpError(503, 'Bugun AI xizmatiga talab juda yuqori. Yozish bahosini ertaga ko‘rishingiz mumkin.');
  // Bir vaqtda ikki marta baholanmasin: 2 daqiqalik "band" belgisi
  const t = now();
  const lock = await env.DB.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value WHERE CAST(settings.value AS INTEGER) < ?"
  )
    .bind(`wgrade:${a.id}`, String(t), t - 120000)
    .run();
  if (!lock.meta.changes) throw new HttpError(409, 'Yozish hozir baholanmoqda. Birozdan keyin sahifani yangilang.');
  const items = sectionsFor(set, true).find((s) => s.key === 'write')?.items || [];
  let graded;
  try {
    graded = await gradeMockWriting(env, items, JSON.parse(a.answers || '{}'));
  } finally {
    await env.DB.prepare('DELETE FROM settings WHERE key = ?').bind(`wgrade:${a.id}`).run();
  }
  applyWriteGrade(result, graded);
  await env.DB.batch([
    env.DB.prepare('UPDATE mock_attempts SET result = ? WHERE id = ?').bind(JSON.stringify(result), a.id),
    env.DB.prepare("INSERT INTO write_ai (user_id, task, chars, score, created_at) VALUES (?, 'mock', ?, ?, ?)").bind(
      user.id,
      graded.reduce((n, x) => n + x.chars, 0),
      result.sections.find((s) => s.key === 'write').score,
      t
    ),
  ]);
  if (!isPremium(user)) {
    delete result.types;
    for (const s of result.sections) delete s.ms;
  }
  return json({ result });
}

/* ---------------- yozish mashg'uloti: AI tahlil (Premium) ---------------- */

async function writeAI(request, env) {
  const user = await requireUser(request, env);
  const free = await useFree(env, user, 'writeai');
  const x = cleanInput(await readJson(request));
  const since = dayStart();
  const mine = await env.DB.prepare("SELECT COUNT(*) AS n FROM write_ai WHERE user_id = ? AND created_at >= ? AND task != 'mock'").bind(user.id, since).first();
  if ((mine?.n || 0) >= AI_DAILY) throw new HttpError(429, `Bugungi ${AI_DAILY} ta AI tahlil limiti tugadi. Ertaga yana foydalanishingiz mumkin.`);
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM write_ai WHERE created_at >= ?').bind(since).first();
  if ((all?.n || 0) >= AI_GLOBAL_DAILY) throw new HttpError(503, 'Bugun AI xizmatiga talab juda yuqori. Iltimos, ertaga qayta urinib ko‘ring.');
  // Avval joy band qilamiz (bir vaqtda ko'p so'rov limitdan oshmasin); xato bo'lsa — o'chiramiz
  const ins = await env.DB.prepare('INSERT INTO write_ai (user_id, task, chars, created_at) VALUES (?, ?, ?, ?)')
    .bind(user.id, x.task || '-', x.text.length, now())
    .run();
  const rowId = ins.meta?.last_row_id;
  let r;
  try {
    r = await analyzeWithAI(env, x);
  } catch (e) {
    if (rowId) await env.DB.prepare('DELETE FROM write_ai WHERE id = ?').bind(rowId).run();
    throw e;
  }
  if (rowId) await env.DB.prepare('UPDATE write_ai SET score = ? WHERE id = ?').bind(r.score, rowId).run();
  return json({ ...r, left: Math.max(0, AI_DAILY - (mine?.n || 0) - 1), _free: free });
}

/* ---------------- to'lov ---------------- */

async function payInfo(request, env) {
  const user = await requireUser(request, env);
  const last = await env.DB.prepare(
    "SELECT id, amount, plan, status, note, created_at, reviewed_at FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 1"
  )
    .bind(user.id)
    .first();
  return json({
    price: priceFor(user, 'pro', (await getSettings(env)).prices),
    planTitle: PLAN_TITLE,
    plan: planOf(user),
    paidMonths: user.paid_months || 0,
    premium: isPremium(user),
    premiumUntil: user.premium_until || 0,
    card: env.PAY_CARD || '',
    cardOwner: env.PAY_CARD_OWNER || '',
    instagram: env.INSTAGRAM || 'palli.uz',
    last: last || null,
  });
}

async function paySubmit(request, env) {
  const user = await requireUser(request, env);
  const pending = await env.DB.prepare("SELECT id FROM payments WHERE user_id = ? AND status = 'pending' LIMIT 1")
    .bind(user.id)
    .first();
  if (pending) throw new HttpError(409, 'Avvalgi to‘lovingiz tekshirilmoqda. Tasdiqlangach xabar beramiz.');
  const buf = new Uint8Array(await request.arrayBuffer());
  if (buf.length < 1000 || buf.length > RECEIPT_MAX_BYTES) throw new HttpError(413, 'Chek rasmi hajmi mos emas');
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (!isPng && !isJpg) throw new HttpError(415, 'Chek rasmi PNG yoki JPG bo‘lsin');
  // Ikki xil to'lov: yagona tarif (narx serverda) yoki qo'llab-quvvatlash (summani foydalanuvchi yozadi, minimal yo'q)
  const donate = request.headers.get('x-kind') === 'donate';
  let amount = priceFor(user, 'pro', (await getSettings(env)).prices);
  if (donate) {
    amount = Math.floor(Number(request.headers.get('x-amount')));
    if (!(amount >= 1 && amount <= 100000000)) throw new HttpError(400, 'Summani so‘mda kiriting');
  }
  const plan = donate ? 'donate' : 'pro';
  // Izoh (ixtiyoriy): sarlavhada encodeURIComponent bilan keladi
  let comment = '';
  try {
    comment = decodeURIComponent(request.headers.get('x-comment') || '');
  } catch {}
  comment = comment.replace(/\s+/g, ' ').trim().slice(0, 1000) || null;
  await env.DB.prepare(
    `INSERT INTO payments (user_id, amount, base_amount, promo, plan, ig_handle, mime, receipt, status, created_at, comment) VALUES (?, ?, ?, NULL, ?, NULL, ?, ?, 'pending', ?, ?)`
  )
    .bind(user.id, amount, amount, plan, isPng ? 'image/png' : 'image/jpeg', buf, now(), comment)
    .run();
  await tgSend(
    env,
    env.ADMIN_CHAT_ID,
    `${donate ? 'Istalgan summa' : `Yangi to‘lov (${PLAN_TITLE})`}: ${user.name}${user.handle ? ' @' + user.handle : ''} — ${amount.toLocaleString('ru-RU')} so‘m.${comment ? `\nIzoh: ${comment}` : ''}\nAdmin panelda tekshiring.`
  );
  return json({ ok: true });
}

/* ---------------- xizmatlar (subdomen sayt / funksiyalar) ---------------- */

const SERVICE_FEATURES = ['So‘z testi', 'TOPIK testlari', 'Mock imtihon', 'Yozish mashqi', 'Reyting', 'Grammatika', 'Kitoblar', 'Boshqa'];
const SERVICE_OFFER_NAME = { 1: '1-taklif: shaxsiy sayt (subdomen)', 2: '2-taklif: kerakli funksiyalar' };
const SERVICE_RESERVED = new Set(['www', 'api', 'admin', 'bot', 'mail', 'app', 'test', 'dev', 'static', 'cdn', 'palli']);

function cleanText(v, max) {
  return String(v ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, max);
}

async function serviceInfo(request, env) {
  const user = await requireUser(request, env);
  const r = await env.DB.prepare(
    'SELECT id, offer, subdomain, features, details, contact, status, note, created_at, updated_at FROM service_requests WHERE user_id = ? ORDER BY id DESC LIMIT 5'
  )
    .bind(user.id)
    .all();
  return json({
    features: SERVICE_FEATURES,
    items: r.results.map((x) => ({ ...x, features: x.features ? JSON.parse(x.features) : [] })),
  });
}

async function serviceRequest(request, env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const offer = Number(body.offer);
  if (offer !== 1 && offer !== 2) throw new HttpError(400, 'Taklifni tanlang');

  const open = await env.DB.prepare("SELECT id FROM service_requests WHERE user_id = ? AND status = 'new' LIMIT 1")
    .bind(user.id)
    .first();
  if (open) throw new HttpError(409, 'Arizangiz ko‘rib chiqilmoqda. Tez orada siz bilan bog‘lanamiz.');

  const contact = cleanText(body.contact, 60);
  if (contact.replace(/[^0-9A-Za-z]/g, '').length < 5) throw new HttpError(400, 'Bog‘lanish uchun Telegram username yoki telefon raqamingizni yozing');

  let subdomain = null;
  let features = null;
  if (offer === 1) {
    subdomain = String(body.subdomain || '').trim().toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{1,18}[a-z0-9])$/.test(subdomain)) {
      throw new HttpError(400, 'Sayt nomi 3–20 belgidan iborat bo‘lsin: lotin harflari, raqam va chiziqcha (-)');
    }
    if (SERVICE_RESERVED.has(subdomain)) throw new HttpError(400, 'Bu nom band. Boshqa nom tanlang');
    const taken = await env.DB.prepare("SELECT id FROM service_requests WHERE subdomain = ? AND status != 'rejected' AND user_id != ? LIMIT 1")
      .bind(subdomain, user.id)
      .first();
    if (taken) throw new HttpError(409, `${subdomain}.palli.uz nomi band. Boshqa nom tanlang`);
  } else {
    const list = Array.isArray(body.features) ? body.features.filter((f) => SERVICE_FEATURES.includes(f)) : [];
    if (!list.length) throw new HttpError(400, 'Kamida bitta funksiyani tanlang');
    features = JSON.stringify([...new Set(list)]);
  }
  const details = cleanText(body.details, 600) || null;

  await env.DB.prepare(
    `INSERT INTO service_requests (user_id, offer, subdomain, features, details, contact, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'new', ?)`
  )
    .bind(user.id, offer, subdomain, features, details, contact, now())
    .run();

  const what = offer === 1 ? `Sayt: ${subdomain}.palli.uz` : `Funksiyalar: ${JSON.parse(features).join(', ')}`;
  await tgSend(
    env,
    env.ADMIN_CHAT_ID,
    `Yangi ariza (${SERVICE_OFFER_NAME[offer]})\n${user.name}${user.handle ? ' @' + user.handle : ''}\n${what}\nAloqa: ${contact}${details ? `\nIzoh: ${details}` : ''}\nAdmin panel → Arizalar`
  );
  return json({ ok: true });
}

/* ---------------- saytga Telegram bot orqali kirish ---------------- */

const LOGIN_TTL_MS = 10 * 60 * 1000;

async function tgLinkStart(request, env) {
  if (!env.BOT_USERNAME) throw new HttpError(503, 'Bot sozlanmagan');
  const t = now();
  const code = randomId(18).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_codes WHERE created_at < ?').bind(t - 86400000),
    env.DB.prepare('INSERT INTO login_codes (code, created_at) VALUES (?, ?)').bind(code, t),
  ]);
  return json({ code, url: `https://t.me/${env.BOT_USERNAME}?start=login_${code}`, ttlMs: LOGIN_TTL_MS });
}

async function tgLinkCheck(request, env) {
  const body = await readJson(request);
  const code = String(body.code || '');
  const row = await env.DB.prepare('SELECT * FROM login_codes WHERE code = ?').bind(code).first();
  if (!row || row.created_at < now() - LOGIN_TTL_MS) throw new HttpError(410, 'Kirish havolasi eskirdi. Qaytadan urinib ko‘ring.');
  if (!row.user_id) return json({ pending: true });
  if (row.done_at) throw new HttpError(410, 'Bu havola allaqachon ishlatilgan. Qaytadan urinib ko‘ring.');
  const r = await env.DB.prepare('UPDATE login_codes SET done_at = ? WHERE code = ? AND done_at IS NULL').bind(now(), code).run();
  if (!r.meta.changes) throw new HttpError(410, 'Bu havola allaqachon ishlatilgan. Qaytadan urinib ko‘ring.');
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(row.user_id).first();
  if (!user) throw new HttpError(404, 'Foydalanuvchi topilmadi');
  return json({ token: await makeToken(env, user.id), user: publicUser(user) });
}

const appButton = (env, text = 'palli’ni ochish') => (env.SITE_URL ? { inline_keyboard: [[{ text, web_app: { url: env.SITE_URL } }]] } : undefined);

// Telegram webhook: /start, kirishni tasdiqlash, botni bloklash/ochish
async function tgWebhook(request, env) {
  const expected = await deriveSecret(env, 'tg-webhook');
  if (!(await safeEqual(request.headers.get('x-telegram-bot-api-secret-token') || '', expected))) throw new HttpError(401, 'Ruxsat yo‘q');
  try {
    const u = await request.json();
    await handleUpdate(env, u);
  } catch (e) {
    console.error('tgWebhook', e);
  }
  return json({ ok: true }); // Telegram qayta yubormasligi uchun har doim 200
}

async function handleUpdate(env, u) {
  const DB = env.DB;
  if (u.my_chat_member && u.my_chat_member.chat?.type === 'private') {
    const st = u.my_chat_member.new_chat_member?.status;
    await DB.prepare('UPDATE users SET bot_blocked = ? WHERE tg_id = ?').bind(st === 'kicked' ? 1 : 0, u.my_chat_member.from.id).run();
    return;
  }
  if (u.callback_query) {
    const q = u.callback_query;
    const m = /^login:([A-Za-z0-9_-]{8,40})$/.exec(q.data || '');
    if (!m) return tgCall(env, 'answerCallbackQuery', { callback_query_id: q.id });
    const row = await DB.prepare('SELECT * FROM login_codes WHERE code = ?').bind(m[1]).first();
    const chat = q.message?.chat?.id;
    const msgId = q.message?.message_id;
    if (!row || row.created_at < now() - LOGIN_TTL_MS || row.done_at) {
      await tgCall(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Havola eskirgan. Saytda qaytadan “Telegram orqali kirish” tugmasini bosing.', show_alert: true });
      return;
    }
    const user = await upsertTgUser(env, q.from, { onboarded: 1 });
    await DB.batch([
      DB.prepare('UPDATE login_codes SET user_id = ? WHERE code = ? AND done_at IS NULL AND user_id IS NULL').bind(user.id, m[1]),
      DB.prepare('UPDATE users SET bot_blocked = 0 WHERE id = ?').bind(user.id),
    ]);
    await tgCall(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Kirish tasdiqlandi' });
    if (chat && msgId) {
      await tgCall(env, 'editMessageText', {
        chat_id: chat,
        message_id: msgId,
        text: `Kirish tasdiqlandi, ${user.name}! Endi brauzerdagi palli sahifasiga qayting — u avtomatik ochiladi.`,
      });
    }
    return;
  }
  const msg = u.message;
  if (!msg || msg.chat?.type !== 'private' || !msg.from || msg.from.is_bot) return;
  await DB.prepare('UPDATE users SET bot_blocked = 0 WHERE tg_id = ?').bind(msg.from.id).run();
  const text = String(msg.text || '');
  const login = /^\/start\s+login_([A-Za-z0-9_-]{8,40})$/.exec(text.trim());
  if (login) {
    const row = await DB.prepare('SELECT created_at, done_at FROM login_codes WHERE code = ?').bind(login[1]).first();
    if (!row || row.done_at || row.created_at < now() - LOGIN_TTL_MS) {
      await tgCall(env, 'sendMessage', { chat_id: msg.chat.id, text: 'Bu kirish havolasi eskirgan. Saytda “Telegram orqali kirish” tugmasini qaytadan bosing.' });
      return;
    }
    await tgCall(env, 'sendMessage', {
      chat_id: msg.chat.id,
      text: 'palli.uz saytiga Telegram hisobingiz orqali kirmoqchisiz. Tasdiqlaysizmi?\n\nAgar bu havolani o‘zingiz ochmagan bo‘lsangiz, tugmani bosmang.',
      reply_markup: { inline_keyboard: [[{ text: '✅ Ha, kirishni tasdiqlayman', callback_data: `login:${login[1]}` }]] },
    });
    return;
  }
  if (/^\/id(@\w+)?$/.test(text.trim())) {
    await tgCall(env, 'sendMessage', { chat_id: msg.chat.id, text: `Sizning Telegram ID raqamingiz: ${msg.from.id}` });
    return;
  }
  if (text.startsWith('/start') || text.startsWith('/help')) {
    await tgCall(env, 'sendMessage', {
      chat_id: msg.chat.id,
      text: 'Assalomu alaykum! palli — TOPIK imtihoniga tayyorgarlik: so‘z testlari, haqiqiy imtihon ko‘rinishidagi Mock TOPIK va yozish mashqlari.\n\nBoshlash uchun pastdagi tugmani bosing.',
      reply_markup: appButton(env),
    });
    return;
  }
  await tgCall(env, 'sendMessage', {
    chat_id: msg.chat.id,
    text: 'Savol yoki taklifingiz bo‘lsa, @Zokirjon_Nematjonov ga yozing. Mashq qilish uchun pastdagi tugmani bosing.',
    reply_markup: appButton(env),
  });
}

/* ---------------- sozlamalar, Telegram, eslatmalar ---------------- */

let SETTINGS_CACHE = null;
let SETTINGS_AT = 0;

async function getSettings(env, fresh = false) {
  if (!fresh && SETTINGS_CACHE && Date.now() - SETTINGS_AT < 30000) return SETTINGS_CACHE;
  const rows = await env.DB.prepare('SELECT key, value FROM settings').all().catch(() => ({ results: [] }));
  const m = Object.fromEntries(rows.results.map((r) => [r.key, r.value]));
  let prices = { ...PRICES };
  try {
    const p = JSON.parse(m.prices || '{}');
    if (Number(p.one) >= 1000) prices.one = Math.round(Number(p.one));
  } catch {}
  SETTINGS_CACHE = { prices, reminders: m.reminders !== '0', tgLogin: m.tg_login === '1' };
  SETTINGS_AT = Date.now();
  return SETTINGS_CACHE;
}


// Telegram API chaqiruvi: natija va xato sababi bilan
async function tgCall(env, method, payload) {
  if (!env.BOT_TOKEN) return { ok: false, code: 0, desc: 'BOT_TOKEN yo‘q' };
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await r.json().catch(() => ({}));
    return { ok: !!d.ok, code: d.error_code || r.status, desc: d.description || '', retry: d.parameters?.retry_after || 0 };
  } catch (e) {
    return { ok: false, code: 0, desc: String(e?.message || e) };
  }
}

async function tgCallJson(env, method, payload = {}) {
  if (!env.BOT_TOKEN) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const d = await r.json();
    return d.ok ? d.result : null;
  } catch {
    return null;
  }
}

// Foydalanuvchi botni bloklagan yoki bot bilan hech gaplashmagan
const unreachable = (res) => res.code === 403 || (res.code === 400 && /chat not found|user not found|PEER_ID_INVALID/i.test(res.desc));

function msgPayload(env, chatId, text, btn) {
  const p = { chat_id: chatId, text, disable_web_page_preview: true };
  if (btn?.kind === 'app' && env.SITE_URL) p.reply_markup = { inline_keyboard: [[{ text: btn.text || 'palli’ni ochish', web_app: { url: env.SITE_URL } }]] };
  if (btn?.kind === 'url' && btn.url) p.reply_markup = { inline_keyboard: [[{ text: btn.text || 'Ochish', url: btn.url }]] };
  return p;
}

async function sendToUser(env, user, text, btn) {
  if (!user.tg_id) return { ok: false, code: 0, desc: 'Telegram orqali kirmagan' };
  const res = await tgCall(env, 'sendMessage', msgPayload(env, user.tg_id, text, btn));
  if (res.ok && user.bot_blocked) await env.DB.prepare('UPDATE users SET bot_blocked = 0 WHERE id = ?').bind(user.id).run();
  if (!res.ok && unreachable(res)) await env.DB.prepare('UPDATE users SET bot_blocked = 1 WHERE id = ?').bind(user.id).run();
  return res;
}

async function logAdmin(env, action, userId, detail) {
  await env.DB.prepare('INSERT INTO admin_log (action, user_id, detail, created_at) VALUES (?, ?, ?, ?)')
    .bind(action, userId ?? null, detail ? String(detail).slice(0, 500) : null, now())
    .run()
    .catch((e) => console.error('logAdmin', e));
}

// Auditoriyalar: SQL sharti (users jadvali uchun) va nomi
const AUDIENCES = {
  all: ['Hammaga', '?1 = ?1'],
  free: ['Bepul foydalanuvchilar', 'premium_until <= ?1'],
  paid: ['Barcha obunachilar', 'premium_until > ?1'],
  expiring: ['Obunasi 3 kunda tugaydiganlar', 'premium_until > ?1 AND premium_until <= ?1 + 259200000'],
  expired: ['Obunasi tugaganlar', 'premium_until > 0 AND premium_until <= ?1'],
  inactive: ['7 kundan beri kirmaganlar', 'last_seen < ?1 - 604800000'],
};
const audienceWhere = (aud) => `tg_id IS NOT NULL AND bot_blocked = 0 AND (${(AUDIENCES[aud] || AUDIENCES.all)[1]})`;

async function audienceCount(env, aud) {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM users WHERE ${audienceWhere(aud)}`).bind(now()).first();
  return r?.n || 0;
}

const BROADCAST_BATCH = 25;

// Ommaviy xabarning navbatdagi qismini yuboradi (sekundiga ~20 ta)
async function broadcastStep(env, b) {
  if (b.status !== 'sending') return b;
  const users = await env.DB.prepare(`SELECT id, tg_id, bot_blocked FROM users WHERE id > ?2 AND ${audienceWhere(b.audience)} ORDER BY id LIMIT ${BROADCAST_BATCH}`)
    .bind(now(), b.cursor)
    .all();
  const btn = { kind: b.btn_kind, text: b.btn_text, url: b.btn_url };
  let sent = 0;
  let failed = 0;
  let cursor = b.cursor;
  for (const u of users.results) {
    const res = await sendToUser(env, u, b.text, btn);
    if (res.code === 429) break; // Telegram sekinlashtirishni so'radi — keyingi qadamda davom etamiz
    if (res.ok) sent++;
    else failed++;
    cursor = u.id;
    await new Promise((r) => setTimeout(r, 45));
  }
  const done = users.results.length < BROADCAST_BATCH && cursor === (users.results.at(-1)?.id ?? cursor);
  const t = now();
  await env.DB.prepare(
    `UPDATE broadcasts SET sent = sent + ?, failed = failed + ?, cursor = ?, updated_at = ?,
       status = CASE WHEN ? THEN 'done' ELSE status END, finished_at = CASE WHEN ? THEN ? ELSE finished_at END
     WHERE id = ? AND status = 'sending'`
  )
    .bind(sent, failed, cursor, t, done ? 1 : 0, done ? 1 : 0, t, b.id)
    .run();
  return env.DB.prepare('SELECT * FROM broadcasts WHERE id = ?').bind(b.id).first();
}

const fmtDayTz = (ts) => {
  const d = new Date(ts + 5 * 3600000);
  return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
};

// Obuna tugashi haqida eslatmalar (har bir obuna muddati uchun bir marta)
async function sendReminders(env, limit = 20) {
  const t = now();
  const DAY = 86400000;
  const rows = await env.DB.prepare(
    `SELECT u.id, u.tg_id, u.bot_blocked, u.plan, u.premium_until,
            CASE WHEN u.premium_until > ?1 THEN 'exp3' ELSE 'exp0' END AS kind
     FROM users u
     WHERE u.tg_id IS NOT NULL AND u.bot_blocked = 0
       AND ((u.premium_until > ?1 AND u.premium_until <= ?1 + ?2) OR (u.premium_until <= ?1 AND u.premium_until > ?1 - ?3))
       AND NOT EXISTS (SELECT 1 FROM reminders_sent r WHERE r.user_id = u.id AND r.until = u.premium_until
                       AND r.kind = CASE WHEN u.premium_until > ?1 THEN 'exp3' ELSE 'exp0' END)
     LIMIT ${limit}`
  )
    .bind(t, 3 * DAY, DAY)
    .all();
  let n = 0;
  for (const u of rows.results) {
    const name = PLAN_TITLE;
    const text =
      u.kind === 'exp3'
        ? `Hurmatli foydalanuvchi, ${name} tarifingiz ${fmtDayTz(u.premium_until)} kuni tugaydi. Mashg‘ulotlaringiz to‘xtab qolmasligi uchun obunani oldindan uzaytirishingiz mumkin.`
        : `${name} tarifingiz muddati tugadi. Oyiga 1 ta bepul mock sizda saqlanib qoladi. Cheklovsiz mashq qilishni davom ettirish uchun obunani yangilashingiz mumkin.`;
    await env.DB.prepare('INSERT OR IGNORE INTO reminders_sent (user_id, kind, until, created_at) VALUES (?, ?, ?, ?)').bind(u.id, u.kind, u.premium_until, t).run();
    const res = await sendToUser(env, u, text, { kind: 'app', text: 'Obunani uzaytirish' });
    if (res.ok) n++;
    await new Promise((r) => setTimeout(r, 45));
  }
  return n;
}

// Cron Worker har 10 daqiqada chaqiradi: eslatmalar va to'xtab qolgan ommaviy xabarlar
async function cronTick(request, env) {
  const key = env.CRON_KEY || '';
  if (key.length < 16 || !(await safeEqual(request.headers.get('x-cron-key') || '', key))) throw new HttpError(401, 'Ruxsat yo‘q');
  const out = { reminders: 0, broadcasts: 0 };
  const hour = new Date(now() + 5 * 3600000).getUTCHours(); // Toshkent vaqti
  if ((await getSettings(env, true)).reminders && hour >= 9 && hour < 21) out.reminders = await sendReminders(env);
  const stale = await env.DB.prepare("SELECT * FROM broadcasts WHERE status = 'sending' AND updated_at < ? ORDER BY id LIMIT 1").bind(now() - 60000).first();
  if (stale) {
    let b = stale;
    for (let i = 0; i < 3 && b.status === 'sending'; i++) b = await broadcastStep(env, b);
    out.broadcasts = 1;
  }
  return json(out);
}

/* ---------------- admin ---------------- */

// Hech qaysi darsda ishlatilmayotgan ovozlarni o‘chiradi
async function cleanAudio(env) {
  await env.DB.prepare(
    "DELETE FROM lesson_audio WHERE hash NOT IN (SELECT json_extract(j.value, '$.a') FROM lessons, json_each(lessons.lines) AS j WHERE json_extract(j.value, '$.a') IS NOT NULL)"
  ).run();
}

async function admin(segs, request, env) {
  const pass = env.ADMIN_PASSWORD || '';
  if (pass.length < 8) throw new HttpError(503, "ADMIN_PASSWORD sozlanmagan (kamida 8 ta belgi)");
  const key = request.headers.get('x-admin-key') || '';
  if (!(await safeEqual(key, pass))) {
    await new Promise((r) => setTimeout(r, 600));
    throw new HttpError(401, "Parol noto'g'ri");
  }
  const route = `${request.method} /${segs.join('/')}`;
  const DB = env.DB;

  if (route === 'GET /summary') {
    const ds = dayStart();
    const ws = weekStart();
    const [u, t, avg] = await DB.batch([
      DB.prepare('SELECT COUNT(*) AS users, SUM(verified) AS verified, SUM(last_seen >= ?) AS active_week FROM users').bind(ws),
      DB.prepare(
        'SELECT COUNT(*) AS total, SUM(finished_at >= ?) AS today, SUM(finished_at >= ?) AS week FROM tests WHERE finished_at IS NOT NULL'
      ).bind(ds, ws),
      DB.prepare(
        'SELECT level, COUNT(*) AS n, ROUND(AVG(score), 1) AS avg, ROUND(AVG(correct) * 100.0 / ?, 1) AS pct FROM tests WHERE finished_at IS NOT NULL GROUP BY level'
      ).bind(QUESTIONS),
    ]);
    const [m, p] = await DB.batch([
      DB.prepare(
        `SELECT COUNT(*) AS total, SUM(status = 'finished') AS finished, SUM(status = 'abandoned') AS abandoned,
                SUM(started_at >= ?) AS week FROM mock_attempts`
      ).bind(ws),
      DB.prepare(
        `SELECT SUM(status = 'pending') AS pending, SUM(status = 'approved') AS approved,
                SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END) AS revenue,
                (SELECT COUNT(*) FROM users WHERE premium_until > ?) AS premium FROM payments`
      ).bind(now()),
    ]);
    return json({
      users: u.results[0],
      tests: t.results[0],
      levels: avg.results,
      maxScore: MAX_SCORE,
      mocks: m.results[0],
      payments: p.results[0],
    });
  }

  if (route === 'GET /payments') {
    const st = new URL(request.url).searchParams.get('status') || 'pending';
    const r = await DB.prepare(
      `SELECT p.id, p.amount, p.base_amount, p.promo, p.plan, p.ig_handle, p.status, p.note, p.comment, p.created_at, p.reviewed_at,
              u.id AS user_id, u.name, u.handle, u.platform, u.paid_months, u.ig_follow, u.premium_until, u.plan AS user_plan
       FROM payments p JOIN users u ON u.id = p.user_id
       WHERE (? = 'all' OR p.status = ?)
       ORDER BY p.id DESC LIMIT 300`
    )
      .bind(st, st)
      .all();
    return json({ items: r.results });
  }

  if (segs[0] === 'payments' && segs.length === 3 && segs[2] === 'receipt' && request.method === 'GET') {
    const row = await DB.prepare('SELECT mime, receipt FROM payments WHERE id = ?').bind(Number(segs[1])).first();
    if (!row || !row.receipt) throw new HttpError(404, 'Chek topilmadi');
    const bytes = row.receipt instanceof ArrayBuffer ? new Uint8Array(row.receipt) : Uint8Array.from(row.receipt);
    return new Response(bytes, { headers: { 'content-type': row.mime, 'cache-control': 'no-store' } });
  }

  if (segs[0] === 'payments' && segs.length === 2 && request.method === 'POST') {
    const id = Number(segs[1]);
    const body = await readJson(request);
    const pay = await DB.prepare('SELECT * FROM payments WHERE id = ?').bind(id).first();
    if (!pay) throw new HttpError(404, 'To‘lov topilmadi');
    if (pay.status !== 'pending') throw new HttpError(409, 'Bu to‘lov allaqachon ko‘rib chiqilgan');
    const user = await DB.prepare('SELECT * FROM users WHERE id = ?').bind(pay.user_id).first();
    const t = now();
    const note = String(body.note || '').slice(0, 300) || null;
    // Istalgan summa: necha kun ochilishini admin o‘zi yozadi (0 — hech narsa ochilmaydi, faqat rahmat)
    if (body.action === 'approve' && pay.plan === 'donate') {
      const days = Math.floor(Number(body.days));
      if (!(days >= 0 && days <= 3650)) throw new HttpError(400, 'Kunlar sonini 0 dan 3650 gacha kiriting');
      const amt = pay.amount.toLocaleString('ru-RU');
      if (!days) {
        await DB.prepare("UPDATE payments SET status = 'approved', note = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'").bind(note, t, id).run();
        await logAdmin(env, 'pay_approve', user.id, `${pay.amount} so‘m · istalgan summa · kun ochilmadi`);
        await tgSend(env, user.tg_id, `Qo‘llab-quvvatlaganingiz uchun katta rahmat! ${amt} so‘m qabul qilindi. Izohingizni jamoamiz albatta o‘qiydi.`);
        return json({ ok: true, days: 0 });
      }
      const until = Math.max(t, user.premium_until || 0) + days * 86400000;
      await DB.batch([
        DB.prepare("UPDATE payments SET status = 'approved', note = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'").bind(note, t, id),
        DB.prepare("UPDATE users SET premium_until = ?, plan = 'pro' WHERE id = ?").bind(until, user.id),
      ]);
      await logAdmin(env, 'pay_approve', user.id, `${pay.amount} so‘m · istalgan summa · ${days} kun`);
      await tgSend(env, user.tg_id, `Qo‘llab-quvvatlaganingiz uchun katta rahmat! ${amt} so‘m qabul qilindi, ${PLAN_TITLE} ${days} kunga ochildi (${fmtDayTz(until)} gacha).`);
      return json({ ok: true, premiumUntil: until, days });
    }
    if (body.action === 'approve') {
      const until = Math.max(t, user.premium_until || 0) + PREMIUM_DAYS * 86400000;
      await DB.batch([
        DB.prepare("UPDATE payments SET status = 'approved', note = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'").bind(note, t, id),
        DB.prepare("UPDATE users SET premium_until = ?, plan = 'pro', paid_months = paid_months + 1 WHERE id = ?").bind(until, user.id),
      ]);
      const d = new Date(until + 5 * 3600000);
      const ds = `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
      await logAdmin(env, 'pay_approve', user.id, `${pay.amount} so‘m · ${PLAN_TITLE}`);
      await tgSend(env, user.tg_id, `To‘lovingiz tasdiqlandi. ${PLAN_TITLE} tarifi ${ds} gacha faol. Omad tilaymiz!`);
      return json({ ok: true, premiumUntil: until });
    }
    if (body.action === 'reject') {
      await DB.prepare("UPDATE payments SET status = 'rejected', note = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'")
        .bind(note, t, id)
        .run();
      await logAdmin(env, 'pay_reject', user.id, note || '');
      await tgSend(
        env,
        user.tg_id,
        `To‘lovingiz tasdiqlanmadi.${note ? ' Sabab: ' + note + '.' : ''} Savollar bo‘lsa, bizga yozing.`
      );
      return json({ ok: true });
    }
    throw new HttpError(400, 'Amal noto‘g‘ri');
  }

  if (route === 'GET /services') {
    const r = await DB.prepare(
      `SELECT s.id, s.offer, s.subdomain, s.features, s.details, s.contact, s.status, s.note, s.created_at, s.updated_at,
              u.id AS user_id, u.name, u.handle, u.platform
       FROM service_requests s JOIN users u ON u.id = s.user_id
       ORDER BY s.id DESC LIMIT 500`
    ).all();
    return json({ items: r.results.map((x) => ({ ...x, features: x.features ? JSON.parse(x.features) : [] })) });
  }

  if (segs[0] === 'services' && segs.length === 2 && request.method === 'POST') {
    const id = Number(segs[1]);
    const body = await readJson(request);
    const status = String(body.status || '');
    if (!['new', 'contacted', 'done', 'rejected'].includes(status)) throw new HttpError(400, 'Holat noto‘g‘ri');
    const row = await DB.prepare('SELECT s.*, u.tg_id FROM service_requests s JOIN users u ON u.id = s.user_id WHERE s.id = ?').bind(id).first();
    if (!row) throw new HttpError(404, 'Ariza topilmadi');
    const note = body.note === undefined ? row.note : String(body.note || '').slice(0, 300) || null;
    await DB.prepare('UPDATE service_requests SET status = ?, note = ?, updated_at = ? WHERE id = ?').bind(status, note, now(), id).run();
    if (status !== row.status && row.tg_id) {
      const msg = {
        contacted: 'Arizangiz qabul qilindi — tez orada siz bilan bog‘lanamiz.',
        done: 'Arizangiz bo‘yicha ish tayyor! Batafsil ma’lumot uchun yozing: @Zokirjon_Nematjonov',
        rejected: 'Afsuski, arizangizni hozircha bajara olmaymiz.',
      }[status];
      if (msg) await tgSend(env, row.tg_id, `palli: ${msg}${note ? '\nIzoh: ' + note : ''}`);
    }
    return json({ ok: true });
  }

  if (request.method === 'POST' && segs[0] === 'users' && segs.length === 3 && segs[2] === 'premium') {
    const id = Number(segs[1]);
    const body = await readJson(request);
    const days = Math.max(0, Math.min(366, Number(body.days) || 0));
    const user = await DB.prepare('SELECT premium_until FROM users WHERE id = ?').bind(id).first();
    if (!user) throw new HttpError(404, 'Foydalanuvchi topilmadi');
    const until = days ? Math.max(now(), user.premium_until || 0) + days * 86400000 : 0;
    await DB.prepare("UPDATE users SET premium_until = ?, plan = 'pro' WHERE id = ?").bind(until, id).run();
    await logAdmin(env, days ? 'plan_grant' : 'plan_revoke', id, days ? `+${days} kun · ${PLAN_TITLE}` : 'tarif o‘chirildi');
    return json({ ok: true, premiumUntil: until });
  }

  if (route === 'GET /activity') {
    const d = Number(new URL(request.url).searchParams.get('days'));
    return json(await activityReport(env, [1, 7, 30, 90].includes(d) ? d : 7));
  }

  if (route === 'GET /users') {
    const q = new URL(request.url).searchParams.get('q')?.trim() || '';
    const like = `%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    const r = await DB.prepare(
      `SELECT u.id, u.name, u.handle, u.platform, u.verified, u.blocked, u.created_at, u.last_seen, u.premium_until, u.paid_months, u.plan, u.bot_blocked, (u.tg_id IS NOT NULL) AS has_tg,
              COUNT(t.id) AS tests,
              MAX(CASE WHEN t.level = 1 THEN t.score END) AS best1,
              MAX(CASE WHEN t.level = 2 THEN t.score END) AS best2
       FROM users u LEFT JOIN tests t ON t.user_id = u.id AND t.finished_at IS NOT NULL
       WHERE (? = '' OR u.name LIKE ? ESCAPE '\\' OR u.handle LIKE ? ESCAPE '\\')
       GROUP BY u.id ORDER BY u.id DESC LIMIT 1000`
    )
      .bind(q, like, like)
      .all();
    return json({ items: r.results });
  }

  if (route === 'GET /tests') {
    const r = await DB.prepare(
      `SELECT t.id, t.level, t.score, t.correct, t.started_at, t.finished_at,
              u.id AS user_id, u.name, u.handle, u.platform, u.verified
       FROM tests t JOIN users u ON u.id = t.user_id
       WHERE t.finished_at IS NOT NULL
       ORDER BY t.finished_at DESC LIMIT 1000`
    ).all();
    return json({ items: r.results, total: QUESTIONS });
  }

  if (request.method === 'POST' && segs[0] === 'users' && segs.length === 2) {
    const id = Number(segs[1]);
    const body = await readJson(request);
    await DB.prepare('UPDATE users SET blocked = ? WHERE id = ?').bind(body.blocked ? 1 : 0, id).run();
    await logAdmin(env, body.blocked ? 'user_block' : 'user_unblock', id, '');
    return json({ ok: true });
  }

  /* ---- foydalanuvchi kartochkasi ---- */
  if (route.startsWith('GET /users/') && segs.length === 2) {
    const id = Number(segs[1]);
    const u = await DB.prepare(
      `SELECT id, tg_id IS NOT NULL AS has_tg, name, handle, platform, photo, verified, blocked, bot_blocked, created_at, last_seen,
              premium_until, paid_months, plan, ig_follow FROM users WHERE id = ?`
    )
      .bind(id)
      .first();
    if (!u) throw new HttpError(404, 'Foydalanuvchi topilmadi');
    const [tests, mocks, pays, ai, svc, log, act] = await DB.batch([
      DB.prepare('SELECT level, score, correct, started_at, finished_at FROM tests WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 20').bind(id),
      DB.prepare(
        `SELECT set_id, level, mode, plan, status, end_reason, started_at, finished_at,
                json_extract(result, '$.total') AS total, json_extract(result, '$.grade') AS grade
         FROM mock_attempts WHERE user_id = ? ORDER BY started_at DESC LIMIT 20`
      ).bind(id),
      DB.prepare('SELECT id, amount, base_amount, promo, plan, status, note, created_at, reviewed_at FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 20').bind(id),
      DB.prepare('SELECT COUNT(*) AS n, MAX(created_at) AS last FROM write_ai WHERE user_id = ?').bind(id),
      DB.prepare('SELECT offer, subdomain, status, created_at FROM service_requests WHERE user_id = ? ORDER BY id DESC LIMIT 5').bind(id),
      DB.prepare('SELECT action, detail, created_at FROM admin_log WHERE user_id = ? ORDER BY id DESC LIMIT 30').bind(id),
      DB.prepare('SELECT screen, SUM(visits) AS visits, SUM(ms) AS ms, MAX(day) AS last FROM screen_time WHERE user_id = ? AND day >= ? GROUP BY screen').bind(id, dayStart() - 29 * 86400000),
    ]);
    const secMap = {};
    for (const r of act.results) {
      const k = SCREEN_SECTION[r.screen];
      if (!k) continue;
      const x = (secMap[k] ||= { key: k, title: SECTIONS.find((s) => s[0] === k)[1], visits: 0, ms: 0, last: 0 });
      x.visits += r.visits;
      x.ms += r.ms;
      x.last = Math.max(x.last, r.last);
    }
    const activity = Object.values(secMap).sort((a, b) => b.ms - a.ms);
    return json({ user: u, tests: tests.results, mocks: mocks.results, payments: pays.results, ai: ai.results[0], services: svc.results, log: log.results, activity });
  }

  if (request.method === 'POST' && segs[0] === 'users' && segs.length === 3 && segs[2] === 'message') {
    const id = Number(segs[1]);
    const body = await readJson(request);
    const text = cleanText(body.text, 3500);
    if (text.length < 2) throw new HttpError(400, 'Xabar matnini yozing');
    const u = await DB.prepare('SELECT id, tg_id, bot_blocked FROM users WHERE id = ?').bind(id).first();
    if (!u) throw new HttpError(404, 'Foydalanuvchi topilmadi');
    const res = await sendToUser(env, u, text, body.app ? { kind: 'app' } : null);
    if (!res.ok) throw new HttpError(422, unreachable(res) ? 'Xabar yetmadi: foydalanuvchi botni bloklagan yoki botni ochmagan' : `Xabar yetmadi: ${res.desc || 'Telegram xatosi'}`);
    await logAdmin(env, 'message', id, text.slice(0, 200));
    return json({ ok: true });
  }

  /* ---- statistika ---- */
  if (route === 'GET /stats') {
    const days = Math.max(7, Math.min(90, Number(new URL(request.url).searchParams.get('days')) || 30));
    const TZ = 5 * 3600000;
    const today = Math.floor((now() + TZ) / 86400000);
    const since = (today - days + 1) * 86400000 - TZ;
    const dayExpr = (col) => `CAST((${col} + ${TZ}) / 86400000 AS INTEGER)`;
    const [nu, act, rev, mk, monthly, funnel, plans] = await DB.batch([
      DB.prepare(`SELECT ${dayExpr('created_at')} AS d, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY d`).bind(since),
      DB.prepare(
        `SELECT d, COUNT(DISTINCT user_id) AS n FROM (
           SELECT ${dayExpr('finished_at')} AS d, user_id FROM tests WHERE finished_at >= ?1
           UNION ALL SELECT ${dayExpr('started_at')} AS d, user_id FROM mock_attempts WHERE started_at >= ?1
           UNION ALL SELECT ${dayExpr('created_at')} AS d, user_id FROM write_ai WHERE created_at >= ?1
         ) GROUP BY d`
      ).bind(since),
      DB.prepare(`SELECT ${dayExpr('reviewed_at')} AS d, SUM(amount) AS n FROM payments WHERE status = 'approved' AND reviewed_at >= ? GROUP BY d`).bind(since),
      DB.prepare(`SELECT ${dayExpr('started_at')} AS d, COUNT(*) AS n FROM mock_attempts WHERE started_at >= ? GROUP BY d`).bind(since),
      DB.prepare(
        `SELECT strftime('%Y-%m', (reviewed_at + ${TZ}) / 1000, 'unixepoch') AS m, SUM(amount) AS sum, COUNT(*) AS n
         FROM payments WHERE status = 'approved' AND reviewed_at IS NOT NULL GROUP BY m ORDER BY m DESC LIMIT 12`
      ),
      DB.prepare(
        `SELECT (SELECT COUNT(*) FROM users) AS users,
                (SELECT COUNT(*) FROM users WHERE tg_id IS NOT NULL) AS tg,
                (SELECT COUNT(*) FROM users WHERE tg_id IS NOT NULL AND bot_blocked = 0) AS reachable,
                (SELECT COUNT(DISTINCT user_id) FROM tests WHERE finished_at IS NOT NULL) AS tested,
                (SELECT COUNT(DISTINCT user_id) FROM mock_attempts) AS mocked,
                (SELECT COUNT(*) FROM users WHERE paid_months > 0) AS paid,
                (SELECT COUNT(*) FROM users WHERE paid_months > 1) AS renewed,
                (SELECT COUNT(*) FROM users WHERE premium_until > ?1) AS active_paid`
      ).bind(now()),
      DB.prepare("SELECT 0 AS std, COUNT(*) AS pro FROM users WHERE premium_until > ?").bind(now()),
    ]);
    const series = (rows) => {
      const m = Object.fromEntries(rows.results.map((r) => [r.d, r.n || 0]));
      return Array.from({ length: days }, (_, i) => m[today - days + 1 + i] || 0);
    };
    return json({
      days,
      start: since,
      newUsers: series(nu),
      active: series(act),
      revenue: series(rev),
      mocks: series(mk),
      monthly: monthly.results.reverse(),
      funnel: funnel.results[0],
      plans: plans.results[0],
    });
  }

  /* ---- ommaviy xabarlar ---- */
  if (route === 'GET /audiences') {
    const out = [];
    for (const [k, [label]] of Object.entries(AUDIENCES)) out.push({ key: k, label, n: await audienceCount(env, k) });
    return json({ items: out });
  }

  if (route === 'GET /broadcasts') {
    const r = await DB.prepare('SELECT * FROM broadcasts ORDER BY id DESC LIMIT 50').all();
    return json({ items: r.results.map((b) => ({ ...b, audienceLabel: AUDIENCES[b.audience]?.[0] || b.audience })) });
  }

  if (route === 'POST /broadcasts') {
    const body = await readJson(request);
    const text = cleanText(body.text, 3500);
    if (text.length < 2) throw new HttpError(400, 'Xabar matnini yozing');
    const kind = ['app', 'url'].includes(body.btnKind) ? body.btnKind : 'none';
    const btnText = cleanText(body.btnText, 40) || null;
    let btnUrl = null;
    if (kind === 'url') {
      btnUrl = String(body.btnUrl || '').trim();
      if (!/^https:\/\/[^\s]{3,300}$/.test(btnUrl)) throw new HttpError(400, 'Tugma havolasi https:// bilan boshlansin');
    }
    const btn = { kind, text: btnText, url: btnUrl };
    if (body.test) {
      if (!env.ADMIN_CHAT_ID) throw new HttpError(400, 'ADMIN_CHAT_ID sozlanmagan — sinov xabarini yuborib bo‘lmaydi');
      const res = await tgCall(env, 'sendMessage', msgPayload(env, env.ADMIN_CHAT_ID, text, btn));
      if (!res.ok) throw new HttpError(422, `Sinov xabari yetmadi: ${res.desc || 'Telegram xatosi'}`);
      return json({ ok: true, test: true });
    }
    const aud = AUDIENCES[body.audience] ? body.audience : null;
    if (!aud) throw new HttpError(400, 'Auditoriyani tanlang');
    const running = await DB.prepare("SELECT id FROM broadcasts WHERE status = 'sending' LIMIT 1").first();
    if (running) throw new HttpError(409, 'Avvalgi xabar hali yuborilmoqda. U tugagach yangisini yuboring.');
    const total = await audienceCount(env, aud);
    if (!total) throw new HttpError(400, 'Bu auditoriyada xabar oladigan foydalanuvchi yo‘q');
    const t = now();
    const r = await DB.prepare(
      'INSERT INTO broadcasts (text, btn_kind, btn_text, btn_url, audience, total, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *'
    )
      .bind(text, kind, btnText, btnUrl, aud, total, t, t)
      .first();
    await logAdmin(env, 'broadcast', null, `${AUDIENCES[aud][0]} · ${total} kishi · ${text.slice(0, 120)}`);
    return json({ item: r });
  }

  if (request.method === 'POST' && segs[0] === 'broadcasts' && segs.length === 3) {
    const b = await DB.prepare('SELECT * FROM broadcasts WHERE id = ?').bind(Number(segs[1])).first();
    if (!b) throw new HttpError(404, 'Xabar topilmadi');
    if (segs[2] === 'cancel') {
      await DB.prepare("UPDATE broadcasts SET status = 'cancelled', finished_at = ?, updated_at = ? WHERE id = ? AND status = 'sending'").bind(now(), now(), b.id).run();
      await logAdmin(env, 'broadcast_cancel', null, `#${b.id}`);
      return json({ ok: true });
    }
    if (segs[2] === 'step') return json({ item: await broadcastStep(env, b) });
  }

  /* ---- jurnal va sozlamalar ---- */
  /* ---- Tingla–Yoz–Gapir: audio darslar ---- */
  if (route === 'GET /lessons') {
    const { results } = await DB.prepare('SELECT * FROM lessons ORDER BY sort, id').all();
    return json({
      items: results.map((v) => ({ ...v, speakers: parseJson(v.speakers, {}), lines: parseLines(v.lines) })),
      levels: LESSON_LEVELS,
      voices: VOICE_PRESETS,
      tts: !!env.ELEVENLABS_API_KEY,
    });
  }
  if (route === 'POST /lessons') {
    const b = await readJson(request);
    const L = cleanLesson(b);
    const live = b.status === 'live';
    if (live) {
      const why = liveProblems(L.lines);
      if (why) throw new HttpError(400, why);
    }
    const status = live ? 'live' : 'draft';
    const t = now();
    let id = Number(b.id) || 0;
    const args = [L.title, L.title_ko, L.level, JSON.stringify(L.speakers), L.speed, JSON.stringify(L.lines), status, L.sort, t];
    if (id) {
      const r = await DB.prepare('UPDATE lessons SET title = ?, title_ko = ?, level = ?, speakers = ?, speed = ?, lines = ?, status = ?, sort = ?, updated_at = ? WHERE id = ?').bind(...args, id).run();
      if (!r.meta.changes) throw new HttpError(404, 'Dars topilmadi');
    } else {
      const r = await DB.prepare('INSERT INTO lessons (title, title_ko, level, speakers, speed, lines, status, sort, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(...args, t).run();
      id = r.meta.last_row_id;
    }
    await cleanAudio(env);
    await logAdmin(env, live ? 'lesson_live' : 'lesson_save', null, L.title);
    return json({ ok: true, id, lines: L.lines, status });
  }
  if (request.method === 'POST' && segs[0] === 'lessons' && segs.length === 3 && ['tts', 'upload', 'delete'].includes(segs[2])) {
    const id = Number(segs[1]);
    const row = await DB.prepare('SELECT * FROM lessons WHERE id = ?').bind(id).first();
    if (!row) throw new HttpError(404, 'Dars topilmadi. Avval saqlang.');
    if (segs[2] === 'delete') {
      await DB.batch([DB.prepare('DELETE FROM lessons WHERE id = ?').bind(id), DB.prepare('DELETE FROM lesson_progress WHERE lesson_id = ?').bind(id)]);
      await cleanAudio(env);
      await logAdmin(env, 'lesson_delete', null, row.title);
      return json({ ok: true });
    }
    const b = await readJson(request);
    const lines = parseLines(row.lines);
    const speakers = parseJson(row.speakers, {});
    const i = Math.floor(Number(b.i));
    const l = lines[i];
    if (!l?.ko) throw new HttpError(400, 'Bu jumlaning koreyschasi yozilmagan (yoki o‘zgarishlar saqlanmagan)');
    let hash;
    let av;
    if (segs[2] === 'tts') {
      const voice = speakers[l.sp]?.voice;
      av = voiceSig(speakers, l.sp, row.speed);
      hash = 't' + (await sha(`${voice}|${row.speed}|${TTS_MODEL}|${l.ko}`));
      const have = await DB.prepare('SELECT 1 FROM lesson_audio WHERE hash = ?').bind(hash).first();
      if (!have) {
        const bytes = await ttsLine(env, voice, row.speed, l.ko);
        await DB.prepare('INSERT OR REPLACE INTO lesson_audio (hash, mime, data, bytes, created_at) VALUES (?, ?, ?, ?, ?)').bind(hash, 'audio/mpeg', bytes, bytes.length, now()).run();
      }
    } else {
      const audio = typeof b.audio === 'string' ? b.audio : '';
      const mime = /^audio\/(mpeg|mp3|mp4|x-m4a|aac|ogg|webm|wav|x-wav)$/.test(b.mime || '') ? b.mime : '';
      if (!mime) throw new HttpError(400, 'Faqat audio fayl yuklash mumkin (mp3, m4a, ogg, wav)');
      if (!audio || audio.length * 0.75 > AUDIO_MAX_BYTES) throw new HttpError(400, 'Fayl bo‘sh yoki juda katta (900 KB dan oshmasin)');
      const bytes = b64ToBytes(audio);
      av = 'up';
      hash = 'u' + (await sha(bytes));
      await DB.prepare('INSERT OR REPLACE INTO lesson_audio (hash, mime, data, bytes, created_at) VALUES (?, ?, ?, ?, ?)').bind(hash, mime, bytes, bytes.length, now()).run();
    }
    lines[i] = { ...l, a: hash, ak: l.ko, av };
    await DB.prepare('UPDATE lessons SET lines = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(lines), now(), id).run();
    return json({ ok: true, line: lines[i] });
  }
  if (route === 'GET /log') {
    const r = await DB.prepare(
      'SELECT l.id, l.action, l.detail, l.created_at, l.user_id, u.name FROM admin_log l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 300'
    ).all();
    return json({ items: r.results });
  }

  if (route === 'GET /settings') {
    const st = await getSettings(env, true);
    return json({ ...st, defaults: PRICES, cron: !!env.CRON_KEY, adminChat: !!env.ADMIN_CHAT_ID });
  }

  if (route === 'POST /settings') {
    const body = await readJson(request);
    const cur = await getSettings(env, true);
    const stmts = [];
    if (body.prices) {
      const v = Math.round(Number(body.prices.one));
      if (!(v >= 1000 && v <= 10000000)) throw new HttpError(400, 'Narx 1 000 so‘mdan katta bo‘lsin');
      const p = { one: v };
      stmts.push(DB.prepare("INSERT INTO settings (key, value) VALUES ('prices', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(p)));
      await logAdmin(env, 'prices', null, `${PLAN_TITLE}: ${cur.prices.one}→${p.one}`);
    }
    if (typeof body.reminders === 'boolean') {
      stmts.push(DB.prepare("INSERT INTO settings (key, value) VALUES ('reminders', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(body.reminders ? '1' : '0'));
      await logAdmin(env, 'reminders', null, body.reminders ? 'yoqildi' : 'o‘chirildi');
    }
    if (stmts.length) await DB.batch(stmts);
    return json(await getSettings(env, true));
  }

  /* ---- bot va webhook ---- */
  if (route === 'GET /bot') {
    const [me, wh] = await Promise.all([tgCallJson(env, 'getMe'), tgCallJson(env, 'getWebhookInfo')]);
    const want = `${env.SITE_URL || ''}/api/tg/webhook`;
    return json({
      bot: me?.username || null,
      webhook: wh ? { url: wh.url || '', pending: wh.pending_update_count || 0, lastError: wh.last_error_message || '', lastErrorAt: wh.last_error_date ? wh.last_error_date * 1000 : 0 } : null,
      want,
      connected: !!wh && wh.url === want,
    });
  }

  if (route === 'POST /bot/webhook') {
    if (!env.SITE_URL) throw new HttpError(400, 'SITE_URL sozlanmagan');
    const res = await tgCall(env, 'setWebhook', {
      url: `${env.SITE_URL}/api/tg/webhook`,
      secret_token: await deriveSecret(env, 'tg-webhook'),
      allowed_updates: ['message', 'callback_query', 'my_chat_member'],
      drop_pending_updates: false,
    });
    if (!res.ok) throw new HttpError(422, `Telegram xatosi: ${res.desc || res.code}`);
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('tg_login', '1') ON CONFLICT(key) DO UPDATE SET value = '1'").run();
    SETTINGS_CACHE = null;
    await logAdmin(env, 'bot_webhook', null, 'bot saytga ulandi');
    return json({ ok: true });
  }

  throw new HttpError(404, 'Topilmadi');
}
