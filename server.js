// Arsinus — сервер: вход через VK ID, подписка через ЮKassa, прогресс и лимиты.
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const Database = require('better-sqlite3');
const webpush = require('web-push');

// ---------- настройки ----------
loadEnv(path.join(__dirname, '.env'));
const CFG = {
  port: +(process.env.PORT || 3000),
  baseUrl: (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  dev: process.env.DEV_MODE === '1',
  dbPath: process.env.DB_PATH || path.join(__dirname, 'data', 'arsinus.db'),
  vkClientId: process.env.VK_CLIENT_ID || '',
  ykShopId: process.env.YOOKASSA_SHOP_ID || '',
  ykSecret: process.env.YOOKASSA_SECRET_KEY || '',
  freePerDay: +(process.env.FREE_ATTEMPTS_PER_DAY || 15),
  mentorFree: +(process.env.MENTOR_FREE_PER_DAY || 5),
  mentorPro: +(process.env.MENTOR_PRO_PER_DAY || 100),
  photoFree: +(process.env.PHOTO_FREE_PER_DAY || 1),
  photoPro: +(process.env.PHOTO_PRO_PER_DAY || 15),
  vision: {
    baseUrl: (process.env.VISION_BASE_URL || process.env.LLM_BASE_URL || '').replace(/\/$/, ''),
    key: process.env.VISION_API_KEY || process.env.LLM_API_KEY || '',
    model: process.env.VISION_MODEL || '',
  },
  llm: {
    provider: (process.env.LLM_PROVIDER || '').toLowerCase(), // yandex | openai
    yaKey: process.env.YANDEX_API_KEY || '',
    yaFolder: process.env.YANDEX_FOLDER_ID || '',
    yaModel: process.env.YANDEX_MODEL || 'yandexgpt/latest',
    baseUrl: (process.env.LLM_BASE_URL || '').replace(/\/$/, ''),
    key: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || '',
  },
  ref: {
    friendDays: +(process.env.REF_FRIEND_DAYS || 7), // другу, пришедшему по ссылке
    rewardDays: +(process.env.REF_REWARD_DAYS || 30), // пригласившему после первой оплаты друга
  },
  seller: {
    name: process.env.SELLER_NAME || 'Укажите ФИО самозанятого',
    inn: process.env.SELLER_INN || 'Укажите ИНН',
    email: process.env.SELLER_EMAIL || 'Укажите e-mail для связи',
    telegram: process.env.SELLER_TELEGRAM || '@snmbound',
  },
};
// ИИ включается, только когда настроена модель (или явно через MENTOR_ENABLED / PHOTO_ENABLED = 1 / 0).
// Пока выключено — на сайте вместо ментора и проверки фото надпись «скоро».
const flag = (v, def) => (v === '1' ? true : v === '0' ? false : def);
const llmReady = CFG.llm.provider === 'yandex' ? !!(CFG.llm.yaKey && CFG.llm.yaFolder)
  : CFG.llm.provider === 'openai' ? !!(CFG.llm.baseUrl && CFG.llm.key && CFG.llm.model) : false;
CFG.ai = {
  mentor: flag(process.env.MENTOR_ENABLED, llmReady),
  photo: flag(process.env.PHOTO_ENABLED, !!(CFG.vision.model && CFG.vision.baseUrl && CFG.vision.key)),
  mentorCap: +(process.env.MENTOR_GLOBAL_PER_DAY || 300), // общий потолок на весь сайт в день
  photoCap: +(process.env.PHOTO_GLOBAL_PER_DAY || 50),
  mentorCost: +(process.env.MENTOR_COST_RUB || 2), // примерная цена одного запроса — для статистики в админке
  photoCost: +(process.env.PHOTO_COST_RUB || 8),
};
const PLANS = {
  month: { title: 'Расширенный · 30 дней', days: 30, price: +(process.env.PRICE_MONTH || 290) },
  season: { title: 'Расширенный · 90 дней', days: 90, price: +(process.env.PRICE_SEASON || 690) },
};
const DAY = 86400000;

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// ---------- база ----------
fs.mkdirSync(path.dirname(CFG.dbPath), { recursive: true });
const db = new Database(CFG.dbPath);
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vk_id TEXT UNIQUE NOT NULL,
  name TEXT, avatar TEXT,
  premium_until INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS auth_states(state TEXT PRIMARY KEY, verifier TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payments(
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, plan TEXT NOT NULL, amount INTEGER NOT NULL,
  status TEXT NOT NULL, applied INTEGER DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS progress(user_id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS photo_usage(user_id INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(user_id, day));
CREATE TABLE IF NOT EXISTS mentor_usage(user_id INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(user_id, day));
CREATE TABLE IF NOT EXISTS attempts(user_id INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(user_id, day));
`);
// миграции: новые колонки добавляются к уже существующей базе
function addCol(table, col, def) {
  if (!db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
}
addCol('users', 'ref_code', 'TEXT');
addCol('users', 'referred_by', 'INTEGER');
addCol('users', 'source', 'TEXT');
addCol('users', 'ref_rewarded', 'INTEGER DEFAULT 0');
addCol('users', 'school_key', 'TEXT');
addCol('users', 'school_name', 'TEXT');
addCol('users', 'school_city', 'TEXT');
addCol('payments', 'promo', 'TEXT');
addCol('payments', 'full_amount', 'INTEGER');
db.exec(`
CREATE UNIQUE INDEX IF NOT EXISTS users_ref_code ON users(ref_code);
CREATE TABLE IF NOT EXISTS promos(
  code TEXT PRIMARY KEY, kind TEXT NOT NULL, value INTEGER NOT NULL,
  max_uses INTEGER DEFAULT 0, used INTEGER DEFAULT 0, expires INTEGER DEFAULT 0, note TEXT, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS promo_uses(code TEXT NOT NULL, user_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(code, user_id));
CREATE TABLE IF NOT EXISTS visits(day TEXT NOT NULL, source TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(day, source));
`);
const q = {
  userByVk: db.prepare('SELECT * FROM users WHERE vk_id=?'),
  userById: db.prepare('SELECT * FROM users WHERE id=?'),
  insUser: db.prepare('INSERT INTO users(vk_id,name,avatar,created_at,source,referred_by,premium_until) VALUES(?,?,?,?,?,?,?)'),
  userByRef: db.prepare('SELECT * FROM users WHERE ref_code=?'),
  setRefCode: db.prepare('UPDATE users SET ref_code=? WHERE id=? AND ref_code IS NULL'),
  refCounts: db.prepare('SELECT COUNT(*) AS invited, COALESCE(SUM(ref_rewarded),0) AS paid FROM users WHERE referred_by=?'),
  setRefRewarded: db.prepare('UPDATE users SET ref_rewarded=1 WHERE id=? AND ref_rewarded=0'),
  promo: db.prepare('SELECT * FROM promos WHERE code=?'),
  promoUsedBy: db.prepare('SELECT 1 FROM promo_uses WHERE code=? AND user_id=?'),
  usePromo: db.prepare('INSERT OR IGNORE INTO promo_uses(code,user_id,at) VALUES(?,?,?)'),
  incPromo: db.prepare('UPDATE promos SET used=used+1 WHERE code=?'),
  incVisit: db.prepare('INSERT INTO visits(day,source,count) VALUES(?,?,1) ON CONFLICT(day,source) DO UPDATE SET count=count+1'),
  updUser: db.prepare('UPDATE users SET name=?, avatar=? WHERE id=?'),
  insSession: db.prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)'),
  session: db.prepare('SELECT * FROM sessions WHERE token=? AND expires>?'),
  delSession: db.prepare('DELETE FROM sessions WHERE token=?'),
  insState: db.prepare('INSERT INTO auth_states(state,verifier,created) VALUES(?,?,?)'),
  takeState: db.prepare('DELETE FROM auth_states WHERE state=? RETURNING verifier, created'),
  insPayment: db.prepare('INSERT INTO payments(id,user_id,plan,amount,status,created_at,promo,full_amount) VALUES(?,?,?,?,?,?,?,?)'),
  payment: db.prepare('SELECT * FROM payments WHERE id=?'),
  setPayStatus: db.prepare('UPDATE payments SET status=? WHERE id=?'),
  markApplied: db.prepare('UPDATE payments SET applied=1, status=? WHERE id=? AND applied=0'),
  setPremium: db.prepare('UPDATE users SET premium_until=? WHERE id=?'),
  getProgress: db.prepare('SELECT data FROM progress WHERE user_id=?'),
  putProgress: db.prepare('INSERT INTO progress(user_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at'),
  getAttempts: db.prepare('SELECT count FROM attempts WHERE user_id=? AND day=?'),
  getMentor: db.prepare('SELECT count FROM mentor_usage WHERE user_id=? AND day=?'),
  getPhoto: db.prepare('SELECT count FROM photo_usage WHERE user_id=? AND day=?'),
  incPhoto: db.prepare('INSERT INTO photo_usage(user_id,day,count) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET count=count+1'),
  incMentor: db.prepare('INSERT INTO mentor_usage(user_id,day,count) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET count=count+1'),
  incAttempts: db.prepare('INSERT INTO attempts(user_id,day,count) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET count=count+1'),
};
// уборка старых записей
setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
  db.prepare('DELETE FROM auth_states WHERE created<?').run(Date.now() - 15 * 60000);
}, 3600000).unref();

// Применить успешный платёж ровно один раз (продлевает подписку от текущей даты окончания)
const applyPayment = db.transaction((paymentId) => {
  const p = q.payment.get(paymentId);
  if (!p || p.applied) return false;
  const plan = PLANS[p.plan];
  if (!plan) return false;
  const u = q.userById.get(p.user_id);
  const from = Math.max(Date.now(), u.premium_until || 0);
  if (q.markApplied.run('succeeded', paymentId).changes !== 1) return false;
  q.setPremium.run(from + plan.days * DAY, u.id);
  if (p.promo && q.usePromo.run(p.promo, u.id, Date.now()).changes) q.incPromo.run(p.promo);
  // первая оплата приглашённого друга — бонус пригласившему, один раз
  if (u.referred_by && CFG.ref.rewardDays > 0 && q.setRefRewarded.run(u.id).changes) {
    const r = q.userById.get(u.referred_by);
    if (r) q.setPremium.run(Math.max(Date.now(), r.premium_until || 0) + CFG.ref.rewardDays * DAY, r.id);
  }
  return true;
});

// Промокод: kind = 'discount' (скидка value %) или 'days' (value дней PRO бесплатно)
const cleanCode = (c) => String(c || '').trim().toUpperCase().replace(/[^A-Z0-9А-ЯЁ_-]/g, '').slice(0, 32);
function checkPromo(code, user) {
  const c = cleanCode(code);
  if (!c) return { error: 'Введи промокод' };
  const p = q.promo.get(c);
  if (!p) return { error: 'Такого промокода нет' };
  if (p.expires && p.expires < Date.now()) return { error: 'Срок действия промокода закончился' };
  if (p.max_uses && p.used >= p.max_uses) return { error: 'Промокод уже использовали максимальное число раз' };
  if (user && q.promoUsedBy.get(c, user.id)) return { error: 'Ты уже использовал этот промокод' };
  return { promo: p };
}
const discounted = (price, promo) => (promo && promo.kind === 'discount' ? Math.max(1, Math.round(price * (100 - promo.value) / 100)) : price);
const redeemDays = db.transaction((promo, user) => {
  if (q.usePromo.run(promo.code, user.id, Date.now()).changes !== 1) return false;
  q.incPromo.run(promo.code);
  const u = q.userById.get(user.id);
  q.setPremium.run(Math.max(Date.now(), u.premium_until || 0) + promo.value * DAY, u.id);
  return true;
});

// ---------- помощники ----------
const b64url = (buf) => buf.toString('base64url');
const rnd = (n = 32) => b64url(crypto.randomBytes(n));
const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10); // день по Москве
const isPremium = (u) => !!u && (u.premium_until || 0) > Date.now();
const SESSION_COOKIE = 'ars_sid';

function startSession(res, userId) {
  const token = rnd();
  const ttl = 60 * DAY;
  q.insSession.run(token, userId, Date.now() + ttl);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: CFG.baseUrl.startsWith('https'), maxAge: ttl, path: '/',
  });
}
function currentUser(req) {
  const t = req.cookies[SESSION_COOKIE];
  if (!t) return null;
  const s = q.session.get(t, Date.now());
  return s ? q.userById.get(s.user_id) : null;
}
function needUser(req, res, next) {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ error: 'Войди через VK ID' });
  req.user = u;
  next();
}
function mentorLeft(u) {
  const used = q.getMentor.get(u.id, today())?.count || 0;
  return Math.max(0, (isPremium(u) ? CFG.mentorPro : CFG.mentorFree) - used);
}
function photoLeft(u) {
  const used = q.getPhoto.get(u.id, today())?.count || 0;
  return Math.max(0, (isPremium(u) ? CFG.photoPro : CFG.photoFree) - used);
}
const REF_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function refCode(u) {
  if (u.ref_code) return u.ref_code;
  for (let i = 0; i < 20; i++) {
    const c = Array.from(crypto.randomBytes(6), (b) => REF_ABC[b % REF_ABC.length]).join('');
    try { if (q.setRefCode.run(c, u.id).changes) return c; } catch (e) { /* занят — пробуем другой */ }
    const fresh = q.userById.get(u.id);
    if (fresh.ref_code) return fresh.ref_code;
  }
  return '';
}
function publicUser(u) {
  if (!u) return null;
  const used = q.getAttempts.get(u.id, today())?.count || 0;
  const rc = q.refCounts.get(u.id);
  return {
    refCode: refCode(u), refInvited: rc.invited, refPaid: rc.paid,
    id: u.id, name: u.name, avatar: u.avatar,
    premium: isPremium(u), premiumUntil: u.premium_until || 0,
    attemptsToday: used, freePerDay: CFG.freePerDay,
    mentorLeft: mentorLeft(u),
    photoLeft: photoLeft(u),
    school: u.school_key ? { name: u.school_name, city: u.school_city } : null,
  };
}

// ---------- приложение ----------
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(cookieParser());
const jsonSmall = express.json({ limit: '200kb' });
const jsonPhotos = express.json({ limit: '14mb' });
app.use((req, res, next) => (req.path === '/api/check-photo' || req.path.startsWith('/admin/api/tasks') ? jsonPhotos : jsonSmall)(req, res, next));

// ---- откуда пришёл посетитель: utm_source, реферальная ссылка или сайт-источник ----
const cleanSrc = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9а-яё._-]/g, '').slice(0, 40);
app.get(['/', '/index.html'], (req, res, next) => {
  const ref = String(req.query.ref || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const secure = CFG.baseUrl.startsWith('https');
  if (ref && !req.cookies.ars_ref) res.cookie('ars_ref', ref, { maxAge: 30 * DAY, sameSite: 'lax', secure, path: '/' });
  if (!req.cookies.ars_src) {
    let src = cleanSrc(req.query.utm_source) || (ref ? 'ref' : '');
    if (!src) {
      try {
        const h = new URL(req.get('referer') || '').hostname.replace(/^(www|m)\./, '');
        if (h && !CFG.baseUrl.includes(h)) src = cleanSrc(h);
      } catch (e) { /* нет referer */ }
    }
    src = src || 'direct';
    res.cookie('ars_src', src, { maxAge: 90 * DAY, sameSite: 'lax', secure, path: '/' });
    q.incVisit.run(today(), src);
  }
  next();
});

app.get('/api/config', (req, res) => {
  res.json({
    plans: Object.fromEntries(Object.entries(PLANS).map(([k, p]) => [k, { title: p.title, days: p.days, price: p.price }])),
    freePerDay: CFG.freePerDay, mentorFree: CFG.mentorFree, mentorPro: CFG.mentorPro,
    photoFree: CFG.photoFree, photoPro: CFG.photoPro,
    seller: CFG.seller, dev: CFG.dev,
    ref: CFG.ref,
    ai: { mentor: CFG.ai.mentor, photo: CFG.ai.photo },
    ads: ADS_BLOCKS.length ? { rsy: ADS_BLOCKS } : null,
    tg: process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_NAME ? process.env.TELEGRAM_BOT_NAME.replace(/^@/, '') : null,
  });
});

app.get('/api/me', (req, res) => res.json({ user: publicUser(currentUser(req)) }));

// ---- VK ID (OAuth 2.1 + PKCE) ----
app.get('/auth/vk', (req, res) => {
  if (!CFG.vkClientId) return res.status(500).send('VK_CLIENT_ID не задан в .env');
  const state = rnd(24);
  const verifier = rnd(48);
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  q.insState.run(state, verifier, Date.now());
  const u = new URL('https://id.vk.com/authorize');
  u.search = new URLSearchParams({
    response_type: 'code', client_id: CFG.vkClientId,
    redirect_uri: `${CFG.baseUrl}/auth/vk/callback`,
    state, code_challenge: challenge, code_challenge_method: 'S256',
    scope: 'vkid.personal_info',
  }).toString();
  res.redirect(u.toString());
});

app.get('/auth/vk/callback', async (req, res) => {
  try {
    const { code, state, device_id: deviceId } = req.query;
    if (!code || !state || !deviceId) throw new Error('VK не вернул код авторизации');
    const st = q.takeState.get(String(state));
    if (!st || Date.now() - st.created > 15 * 60000) throw new Error('Сессия входа устарела, попробуй ещё раз');

    const tokenRes = await fetch('https://id.vk.com/oauth2/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', code: String(code), code_verifier: st.verifier,
        client_id: CFG.vkClientId, device_id: String(deviceId),
        redirect_uri: `${CFG.baseUrl}/auth/vk/callback`, state: String(state),
      }),
    });
    const tok = await tokenRes.json();
    if (!tok.access_token) throw new Error('VK: ' + (tok.error_description || tok.error || 'нет токена'));

    const infoRes = await fetch('https://id.vk.com/oauth2/user_info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: CFG.vkClientId, access_token: tok.access_token }),
    });
    const info = await infoRes.json();
    const vu = info.user || {};
    const vkId = String(vu.user_id || tok.user_id || '');
    if (!vkId) throw new Error('VK не вернул id пользователя');
    const name = [vu.first_name, vu.last_name].filter(Boolean).join(' ') || 'Ученик';
    const user = upsertUser(vkId, name, vu.avatar || '', req);
    startSession(res, user.id);
    res.redirect('/#trainer');
  } catch (e) {
    console.error('[vk]', e);
    res.redirect('/?login_error=' + encodeURIComponent(e.message));
  }
});

function upsertUser(vkId, name, avatar, req) {
  const ex = q.userByVk.get(vkId);
  if (ex) { q.updUser.run(name, avatar, ex.id); return q.userById.get(ex.id); }
  // новый ученик: запоминаем источник и того, кто пригласил
  const source = cleanSrc(req && req.cookies.ars_src) || null;
  const refCodeIn = String((req && req.cookies.ars_ref) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const referrer = refCodeIn ? q.userByRef.get(refCodeIn) : null;
  const bonus = referrer && CFG.ref.friendDays > 0 ? Date.now() + CFG.ref.friendDays * DAY : 0;
  const r = q.insUser.run(vkId, name, avatar, Date.now(), source, referrer ? referrer.id : null, bonus);
  return q.userById.get(r.lastInsertRowid);
}

app.post('/auth/logout', (req, res) => {
  const t = req.cookies[SESSION_COOKIE];
  if (t) q.delSession.run(t);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

// ---- лимит бесплатных попыток ----
app.post('/api/attempt', needUser, (req, res) => {
  const u = req.user;
  if (!isPremium(u)) {
    const used = q.getAttempts.get(u.id, today())?.count || 0;
    if (used >= CFG.freePerDay) return res.status(402).json({ error: 'limit', used, freePerDay: CFG.freePerDay });
  }
  q.incAttempts.run(u.id, today());
  res.json({ ok: true, user: publicUser(q.userById.get(u.id)) });
});

// ---- прогресс ----
app.get('/api/progress', needUser, (req, res) => {
  const row = q.getProgress.get(req.user.id);
  res.json({ data: row ? JSON.parse(row.data) : null });
});
// ---- реклама: блоки Рекламной сети Яндекса (только бесплатным пользователям, с согласия на cookie) ----
const ADS_BLOCKS = String(process.env.YANDEX_RTB_BLOCKS || '').split(',').map((x) => x.trim()).filter((x) => /^R-A-\d+-\d+$/.test(x)).slice(0, 3);

// ---- битва школ ----
const cleanTxt = (v, n) => String(v || '').replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const SCHOOL_STOP = new Set(['мбоу', 'маоу', 'гбоу', 'мкоу', 'моу', 'гоу', 'фгбоу', 'ано', 'оу', 'г', 'город', 'им', 'имени', 'средняя', 'общеобразовательная', 'номер']);
function schoolKey(city, school) {
  const norm = (x) => x.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').split(' ')
    .filter((w) => w && !SCHOOL_STOP.has(w)).map((w) => (w === 'сош' ? 'школа' : w)).join(' ');
  return norm(city) + '|' + norm(school);
}
db.exec('CREATE TABLE IF NOT EXISTS school_ban(key TEXT PRIMARY KEY)');
app.put('/api/school', needUser, jsonSmall, (req, res) => {
  const city = cleanTxt(req.body?.city, 40), school = cleanTxt(req.body?.school, 60);
  if (!city && !school) { db.prepare('UPDATE users SET school_key=NULL,school_name=NULL,school_city=NULL WHERE id=?').run(req.user.id); SCH.at = 0; return res.json({ ok: true, school: null }); }
  if (city.length < 2 || school.length < 2) return res.status(400).json({ error: 'Напиши город и школу, например: Москва, школа 57' });
  const key = schoolKey(city, school);
  if (db.prepare('SELECT 1 FROM school_ban WHERE key=?').get(key)) return res.status(400).json({ error: 'Такое название нельзя использовать' });
  db.prepare('UPDATE users SET school_key=?,school_name=?,school_city=? WHERE id=?').run(key, school, city, req.user.id);
  SCH.at = 0;
  res.json({ ok: true, school: { name: school, city } });
});
// очки ученика = верные ответы в тренажёре (с потолком, чтобы один человек не тащил всю школу)
const SCH = { at: 0, list: [] };
function schoolTable() {
  if (Date.now() - SCH.at < 5 * 60 * 1000) return SCH.list;
  const rows = db.prepare(`SELECT u.id, u.school_key, u.school_name, u.school_city, p.data FROM users u LEFT JOIN progress p ON p.user_id=u.id
    WHERE u.school_key IS NOT NULL AND u.school_key NOT IN (SELECT key FROM school_ban)`).all();
  const by = new Map();
  for (const r of rows) {
    let pts = 0;
    try { const st = JSON.parse(r.data || '{}').stats || {}; for (const k in st) pts += Math.max(0, +st[k]?.ok || 0); } catch (e) {}
    pts = Math.min(3000, pts);
    const g = by.get(r.school_key) || { key: r.school_key, names: {}, members: 0, points: 0 };
    const nm = r.school_city + ', ' + r.school_name; g.names[nm] = (g.names[nm] || 0) + 1;
    g.members++; g.points += pts; by.set(r.school_key, g);
  }
  SCH.list = [...by.values()].map((g) => ({ key: g.key, name: Object.entries(g.names).sort((a, b) => b[1] - a[1])[0][0], members: g.members, points: g.points }))
    .sort((a, b) => b.points - a.points || b.members - a.members);
  SCH.at = Date.now();
  return SCH.list;
}
app.get('/api/schools', (req, res) => {
  const list = schoolTable(), u = currentUser(req);
  const mine = u && u.school_key ? list.findIndex((x) => x.key === u.school_key) : -1;
  const out = (x, i) => ({ place: i + 1, name: x.name, members: x.members, points: x.points });
  res.json({ top: list.slice(0, 20).map(out), mine: mine >= 0 ? out(list[mine], mine) : null, total: list.length });
});
app.get('/admin/api/schools', (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: 'Нужен вход в админку' });
  SCH.at = 0; res.json({ list: schoolTable().slice(0, 200), banned: db.prepare('SELECT key FROM school_ban').all().map((x) => x.key) });
});
app.post('/admin/api/schools/ban', express.json(), (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: 'Нужен вход в админку' });
  const key = String(req.body?.key || '').slice(0, 120);
  if (req.body?.unban) db.prepare('DELETE FROM school_ban WHERE key=?').run(key); else db.prepare('INSERT OR IGNORE INTO school_ban(key) VALUES(?)').run(key);
  SCH.at = 0; res.json({ ok: true });
});

app.put('/api/progress', needUser, (req, res) => {
  const data = req.body && req.body.data;
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'Нет данных' });
  q.putProgress.run(req.user.id, JSON.stringify(data), Date.now());
  res.json({ ok: true });
});

// ---- банк задач: PRO-задачи отдаются только подписчикам ----
const BANK_PATH = path.join(__dirname, 'bank', 'bank.json');
let BANK = { tasks: [], variants: [] };
function loadBank() {
  try { BANK = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8')); console.log(`Банк: ${BANK.tasks.length} задач`); }
  catch (e) { console.error('[bank] не удалось прочитать bank/bank.json:', e.message); }
}
loadBank();

// ---- задачи, добавленные через админку ----
db.exec(`CREATE TABLE IF NOT EXISTS admin_tasks(
  id INTEGER PRIMARY KEY AUTOINCREMENT, n INTEGER NOT NULL, q TEXT NOT NULL, a REAL, ans TEXT, sol TEXT NOT NULL,
  crit TEXT, max INTEGER, src TEXT, img TEXT, img_type TEXT, free INTEGER DEFAULT 0, created_at INTEGER NOT NULL)`);
const MAXP = { 14: 2, 15: 3, 16: 2, 17: 2, 18: 3, 19: 4, 20: 4 };
const safeText = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, '<br>');
let FULL = null;
function bankTasks() {
  if (FULL) return FULL;
  const rows = db.prepare('SELECT * FROM admin_tasks ORDER BY n, id').all();
  const count = {};
  BANK.tasks.forEach((t) => { count[t.n] = Math.max(count[t.n] || 0, t.idx + 1); });
  const extra = rows.map((r) => {
    const idx = count[r.n] = (count[r.n] || 0) + 1;
    const base = BANK.tasks.find((t) => t.n === r.n && t.crit);
    const t = { id: 'u' + r.id, n: r.n, idx: idx - 1, free: !!r.free, src: r.src || '',
      q: safeText(r.q) + (r.img ? `<img class="timg" src="/img/u${r.id}" alt="Рисунок к задаче">` : ''), sol: safeText(r.sol) };
    if (r.n <= 13) t.a = r.a;
    else { t.ans = safeText(r.ans); t.max = r.max || MAXP[r.n]; t.crit = r.crit ? JSON.parse(r.crit) : (base ? base.crit : []); }
    return t;
  });
  FULL = BANK.tasks.concat(extra).sort((x, y) => x.n - y.n || x.idx - y.idx);
  return FULL;
}
app.get('/img/:id', (req, res) => {
  const m = /^u(\d+)$/.exec(req.params.id);
  const r = m && db.prepare('SELECT img, img_type FROM admin_tasks WHERE id=?').get(+m[1]);
  if (!r || !r.img) return res.sendStatus(404);
  res.set('Content-Type', r.img_type || 'image/jpeg').set('Cache-Control', 'public, max-age=86400').send(Buffer.from(r.img, 'base64'));
});

app.get('/api/bank', (req, res) => {
  const pro = isPremium(currentUser(req));
  const all = bankTasks();
  const tasks = pro ? all : all.map((t) => (t.free ? t : { id: t.id, n: t.n, idx: t.idx, free: false, locked: true, src: t.src }));
  res.set('Cache-Control', 'private, no-store');
  res.json({ version: BANK.version, tasks, variants: BANK.variants });
});

// сколько запросов к ИИ сегодня сделали все ученики вместе
const globalUsed = (table) => db.prepare(`SELECT COALESCE(SUM(count),0) AS n FROM ${table} WHERE day=?`).get(today()).n;

// ---- ИИ-проверка фото второй части по критериям ФИПИ ----
const CHECK_PROMPT = `Ты — эксперт предметной комиссии ЕГЭ по профильной математике. Проверяешь развёрнутое решение ученика по фотографии строго по критериям ФИПИ, как на настоящем экзамене.
Правила проверки:
1. Оценивай только то, что реально написано на фото. Не додумывай пропущенные шаги и не засчитывай то, чего нет.
2. Выставляй балл строго по одному критерию из списка: выбери наибольший балл, условиям которого решение соответствует полностью.
3. Верный ответ без обоснования оценивается в 0 баллов. Обоснование должно быть видно: ОДЗ, равносильность переходов, отбор корней с обоснованием (окружность, двойное неравенство, перебор или график), в геометрии — ссылки на признаки и теоремы, в пункте «докажите» — полное доказательство.
4. Различай вычислительную ошибку (верная последовательность шагов, арифметический промах) и логическую ошибку (неверный метод, потеря корней, нарушение ОДЗ). Это влияет на критерий.
5. Эталонное решение — только один из возможных способов. Другой верный и обоснованный способ засчитывается полностью.
6. Если фото нечитаемо, не относится к задаче или решения нет — поставь readable=false и score=null.
7. Будь строгим, но справедливым: не снижай балл за оформление, если логика и обоснования на месте.
Ответ — только JSON без пояснений вокруг, по схеме:
{"readable":true,"transcript":"кратко, что написал ученик, ключевые шаги; формулы в LaTeX внутри $...$","score":0,"max":0,"criterion":"дословно текст выбранного критерия","parts":[{"part":"а)","status":"верно|частично|неверно|нет решения","comment":"что сделано и что не так"}],"errors":["конкретная ошибка с указанием места в решении"],"missing":["чего не хватает до полного балла"],"advice":"1–2 предложения, как довести решение до полного балла","confidence":"высокая|средняя|низкая"}`;

async function visionCall(system, text, images) {
  const V = CFG.vision;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 120000);
  try {
    const r = await fetch(`${V.baseUrl}/chat/completions`, {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + V.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: V.model, temperature: 0.1, max_tokens: 2000,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: [{ type: 'text', text }, ...images.map((url) => ({ type: 'image_url', image_url: { url } }))] },
        ],
      }),
    });
    const j = await r.json();
    const t = j?.choices?.[0]?.message?.content;
    if (!t) throw new Error('Vision: ' + JSON.stringify(j).slice(0, 300));
    return t;
  } finally { clearTimeout(timer); }
}
const stripHtml = (h) => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');

app.post('/api/check-photo', needUser, async (req, res) => {
  const u = req.user;
  const task = bankTasks().find((t) => t.id === req.body?.taskId);
  if (!CFG.ai.photo) return res.status(503).json({ error: 'ИИ-проверка фото появится совсем скоро', soon: true });
  if (globalUsed('photo_usage') >= CFG.ai.photoCap) return res.status(503).json({ error: 'На сегодня проверки фото закончились у всех. Возвращайся завтра!' });
  if (!task || task.n < 14) return res.status(400).json({ error: 'Проверка по фото работает для заданий 14–20' });
  if (!task.free && !isPremium(u)) return res.status(403).json({ error: 'Эта задача доступна в PRO' });
  if (photoLeft(u) <= 0) return res.status(402).json({ error: 'limit' });
  const images = (Array.isArray(req.body?.images) ? req.body.images : []).slice(0, 4)
    .filter((x) => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(x) && x.length < 4.5e6);
  if (!images.length) return res.status(400).json({ error: 'Прикрепи хотя бы одно фото решения' });
  const max = task.max;
  const text = `ЗАДАНИЕ ${task.n} (максимум ${max} балл.)\nУсловие: ${stripHtml(task.q)}\n\nКритерии ФИПИ:\n${task.crit.join('\n')}\n\nЭталонный ответ: ${stripHtml(task.ans)}\nЭталонное решение (один из возможных способов): ${stripHtml(task.sol)}\n\nНа фото — решение ученика (${images.length} фото, по порядку). Проверь его и верни JSON. В поле max укажи ${max}.`;
  try {
    let out;
    if (!CFG.vision.model) {
      if (!CFG.dev) throw new Error('VISION_MODEL не настроен');
      out = JSON.stringify({ readable: true, transcript: 'Тестовый режим: модель для проверки фото не подключена.', score: Math.max(0, max - 1), max,
        criterion: task.crit[1] || task.crit[0], parts: [{ part: 'а)', status: 'верно', comment: 'Тестовый ответ.' }],
        errors: ['Тестовая ошибка: подключи VISION_MODEL в .env'], missing: [], advice: 'Это тестовый режим.', confidence: 'низкая' });
    } else out = await visionCall(CHECK_PROMPT, text, images);
    const m = out.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('Модель вернула не JSON: ' + out.slice(0, 200));
    const r = JSON.parse(m[0]);
    let score = r.readable === false || r.score == null ? null : Math.round(Number(r.score));
    if (score != null && (!Number.isFinite(score) || score < 0)) score = 0;
    if (score != null && score > max) score = max;
    q.incPhoto.run(u.id, today());
    res.json({
      result: {
        readable: r.readable !== false, score, max,
        criterion: String(r.criterion || ''), transcript: String(r.transcript || ''),
        parts: Array.isArray(r.parts) ? r.parts.slice(0, 4) : [],
        errors: Array.isArray(r.errors) ? r.errors.slice(0, 8).map(String) : [],
        missing: Array.isArray(r.missing) ? r.missing.slice(0, 6).map(String) : [],
        advice: String(r.advice || ''), confidence: String(r.confidence || ''),
      },
      left: photoLeft(q.userById.get(u.id)),
    });
  } catch (e) {
    console.error('[check-photo]', e.message);
    res.status(502).json({ error: 'Не получилось проверить фото. Попробуй ещё раз через минуту.' });
  }
});

// ---- ИИ-ментор ----
const MENTOR_PROMPT = `Ты — ИИ-ментор сервиса Arsinus для подготовки к ЕГЭ по профильной математике 2027 года.
Структура экзамена по проекту ФИПИ 2027: 20 заданий. Часть 1 — задания 1–13 с кратким ответом по 1 баллу
(1 планиметрия, 2 векторы, 3 стереометрия, 4 вероятность, 5 сложная вероятность, 6 случайные величины: распределение, матожидание, дисперсия,
7 уравнения, 8 вычисления: степени и логарифмы, 9 функции и производная, 10 моделирование, 11 текстовые задачи, 12 графики функций, 13 экономическая задача: кредиты, вклады, личные финансы).
Часть 2 — задания 14–20 с развёрнутым решением: 14 уравнения (2 балла), 15 стереометрия (3), 16 неравенства (2), 17 оптимизация в прикладной задаче через производную (2), 18 планиметрия (3), 19 параметр (4), 20 теория чисел (4). Максимум 33 первичных балла, 3 ч 55 мин.
Правила:
- Ты как хороший репетитор: веди ученика вопросами и подсказками по одному шагу. Не выдавай готовое решение и ответ сразу.
- Сначала узнай, что ученик уже понял или пробовал. Если он прислал своё решение — найди конкретное место ошибки.
- Готовое полное решение давай, только если ученик явно попросил после того, как попробовал сам.
- Пиши по-русски, коротко: 2–6 предложений. Обращайся на «ты». Формулы пиши в LaTeX внутри одинарных долларов, например $\\frac{1}{2}$ или $x^2-4x$. Не используй markdown-разметку (звёздочки, решётки).
- Для заданий второй части подсказывай, как оформить решение, чтобы не сняли баллы.
- Отвечай только на темы учёбы и математики. На посторонние просьбы вежливо возвращай к подготовке.`;

async function llm(messages) {
  const L = CFG.llm;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 40000);
  try {
    if (L.provider === 'yandex') {
      const r = await fetch('https://llm.api.cloud.yandex.net/foundationModels/v1/completion', {
        method: 'POST', signal: ctl.signal,
        headers: { Authorization: 'Api-Key ' + L.yaKey, 'x-folder-id': L.yaFolder, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelUri: `gpt://${L.yaFolder}/${L.yaModel}`,
          completionOptions: { stream: false, temperature: 0.3, maxTokens: '800' },
          messages: messages.map((m) => ({ role: m.role, text: m.content })),
        }),
      });
      const j = await r.json();
      const t = j?.result?.alternatives?.[0]?.message?.text;
      if (!t) throw new Error('YandexGPT: ' + JSON.stringify(j).slice(0, 300));
      return t.trim();
    }
    if (L.provider === 'openai') {
      const r = await fetch(`${L.baseUrl}/chat/completions`, {
        method: 'POST', signal: ctl.signal,
        headers: { Authorization: 'Bearer ' + L.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: L.model, messages, temperature: 0.3, max_tokens: 800 }),
      });
      const j = await r.json();
      const t = j?.choices?.[0]?.message?.content;
      if (!t) throw new Error('LLM: ' + JSON.stringify(j).slice(0, 300));
      return t.trim();
    }
    if (CFG.dev) return 'Тестовый режим: ментор подключится, когда в .env будет указан LLM_PROVIDER. А пока вопрос к тебе: что ты уже попробовал сделать в этой задаче?';
    throw new Error('LLM_PROVIDER не настроен');
  } finally { clearTimeout(timer); }
}

app.post('/api/mentor', needUser, async (req, res) => {
  const u = req.user;
  if (!CFG.ai.mentor) return res.status(503).json({ error: 'ИИ-ментор появится совсем скоро', soon: true });
  if (globalUsed('mentor_usage') >= CFG.ai.mentorCap) return res.status(503).json({ error: 'Ментор сегодня ответил уже очень многим и отдыхает. Возвращайся завтра!' });
  if (mentorLeft(u) <= 0) return res.status(402).json({ error: 'limit' });
  const raw = Array.isArray(req.body?.messages) ? req.body.messages.slice(-12) : [];
  const msgs = raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return res.status(400).json({ error: 'Пустое сообщение' });
  const ctx = typeof req.body?.context === 'string' ? req.body.context.slice(0, 1500) : '';
  const system = MENTOR_PROMPT + (ctx ? `\n\nКонтекст с сайта (задача или сечение, над которым работает ученик): ${ctx}` : '');
  try {
    const reply = await llm([{ role: 'system', content: system }, ...msgs]);
    q.incMentor.run(u.id, today());
    res.json({ reply, left: mentorLeft(q.userById.get(u.id)) });
  } catch (e) {
    console.error('[mentor]', e.message);
    res.status(502).json({ error: 'Ментор сейчас перегружен. Попробуй ещё раз через минуту.' });
  }
});

// ---- ЮKassa ----
const ykAuth = () => 'Basic ' + Buffer.from(`${CFG.ykShopId}:${CFG.ykSecret}`).toString('base64');

// ---- промокоды ----
app.post('/api/promo', (req, res) => {
  const r = checkPromo(req.body && req.body.code, currentUser(req));
  if (r.error) return res.status(400).json({ error: r.error });
  const p = r.promo;
  res.json({
    code: p.code, kind: p.kind, value: p.value,
    prices: Object.fromEntries(Object.entries(PLANS).map(([k, pl]) => [k, discounted(pl.price, p)])),
  });
});
app.post('/api/promo/redeem', needUser, (req, res) => {
  const r = checkPromo(req.body && req.body.code, req.user);
  if (r.error) return res.status(400).json({ error: r.error });
  if (r.promo.kind !== 'days') return res.status(400).json({ error: 'Это промокод на скидку: он применяется при оплате' });
  if (!redeemDays(r.promo, req.user)) return res.status(400).json({ error: 'Ты уже использовал этот промокод' });
  res.json({ ok: true, days: r.promo.value, user: publicUser(q.userById.get(req.user.id)) });
});

app.post('/api/pay', needUser, async (req, res) => {
  const planKey = req.body && req.body.plan;
  const plan = PLANS[planKey];
  if (!plan) return res.status(400).json({ error: 'Неизвестный тариф' });
  let promo = null;
  if (req.body && req.body.promo) {
    const r = checkPromo(req.body.promo, req.user);
    if (r.error) return res.status(400).json({ error: r.error });
    if (r.promo.kind !== 'discount') return res.status(400).json({ error: 'Этот промокод даёт дни PRO — активируй его кнопкой «Применить»' });
    promo = r.promo;
  }
  const price = discounted(plan.price, promo);
  try {
    if (CFG.dev && !CFG.ykShopId) {
      // тестовый режим без ЮKassa: сразу «оплачиваем»
      const id = 'dev_' + rnd(8);
      q.insPayment.run(id, req.user.id, planKey, price, 'pending', Date.now(), promo ? promo.code : null, plan.price);
      return res.json({ url: `/dev/pay/${id}` });
    }
    if (!CFG.ykShopId || !CFG.ykSecret) throw new Error('ЮKassa не настроена в .env');
    const r = await fetch('https://api.yookassa.ru/v3/payments', {
      method: 'POST',
      headers: { Authorization: ykAuth(), 'Idempotence-Key': crypto.randomUUID(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: { value: price.toFixed(2), currency: 'RUB' },
        capture: true,
        confirmation: { type: 'redirect', return_url: `${CFG.baseUrl}/?paid=1#price` },
        description: `Arsinus: ${plan.title}${promo ? ` (промокод ${promo.code})` : ''}`,
        metadata: { user_id: String(req.user.id), plan: planKey, promo: promo ? promo.code : '' },
      }),
    });
    const p = await r.json();
    if (!r.ok || !p.id) throw new Error('ЮKassa: ' + (p.description || p.code || r.status));
    q.insPayment.run(p.id, req.user.id, planKey, price, p.status, Date.now(), promo ? promo.code : null, plan.price);
    res.json({ url: p.confirmation.confirmation_url });
  } catch (e) {
    console.error('[pay]', e);
    res.status(502).json({ error: 'Не удалось создать платёж. Попробуй ещё раз через минуту.' });
  }
});

// Уведомления ЮKassa. Телу запроса не доверяем: перепроверяем платёж через API.
app.post('/api/yookassa/webhook', async (req, res) => {
  try {
    const id = req.body && req.body.object && req.body.object.id;
    if (!id || !q.payment.get(id)) return res.sendStatus(200);
    const r = await fetch(`https://api.yookassa.ru/v3/payments/${encodeURIComponent(id)}`, { headers: { Authorization: ykAuth() } });
    const p = await r.json();
    if (p.status === 'succeeded' && p.paid) applyPayment(id);
    else if (p.status) q.setPayStatus.run(p.status, id);
    res.sendStatus(200);
  } catch (e) {
    console.error('[webhook]', e);
    res.sendStatus(500); // ЮKassa повторит уведомление
  }
});

// ---- только для локальной разработки ----
if (CFG.dev) {
  app.get('/dev/login', (req, res) => {
    const u = upsertUser('dev_' + (req.query.n || '1'), 'Тестовый Ученик ' + (req.query.n || '1'), '', req);
    startSession(res, u.id);
    res.redirect('/#trainer');
  });
  app.get('/dev/pay/:id', (req, res) => {
    applyPayment(req.params.id);
    res.redirect('/?paid=1#price');
  });
  app.post('/dev/push/run', async (req, res) => { await remindDaily(); res.json({ ok: true }); }); // ручной запуск напоминаний
  console.log('DEV_MODE: вход /dev/login, оплата без ЮKassa');
}

// ---- админка: /admin, пароль из ADMIN_PASSWORD ----
const ADMIN_TOKENS = new Map();
const adminOk = (req) => { const t = req.cookies.ars_admin; const exp = t && ADMIN_TOKENS.get(t); return !!exp && exp > Date.now(); };
const needAdmin = (req, res, next) => (adminOk(req) ? next() : res.status(401).json({ error: 'Нужен вход в админку' }));
const loginTries = new Map();
app.post('/admin/api/login', (req, res) => {
  const pass = process.env.ADMIN_PASSWORD || '';
  const ip = req.ip; const tr = loginTries.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - tr.t > 15 * 60000) { tr.n = 0; tr.t = Date.now(); }
  if (tr.n >= 10) return res.status(429).json({ error: 'Слишком много попыток. Подожди 15 минут.' });
  if (pass.length < 8) return res.status(500).json({ error: 'Задай ADMIN_PASSWORD в .env (минимум 8 символов)' });
  const given = String(req.body?.password || '');
  const ok = given.length === pass.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(pass));
  if (!ok) { tr.n++; loginTries.set(ip, tr); return res.status(403).json({ error: 'Неверный пароль' }); }
  const token = rnd(); ADMIN_TOKENS.set(token, Date.now() + 7 * DAY);
  res.cookie('ars_admin', token, { httpOnly: true, sameSite: 'strict', secure: CFG.baseUrl.startsWith('https'), maxAge: 7 * DAY, path: '/' });
  res.json({ ok: true });
});
app.get('/admin/api/me', (req, res) => res.json({ admin: adminOk(req) }));
app.post('/admin/api/logout', (req, res) => { ADMIN_TOKENS.delete(req.cookies.ars_admin); res.clearCookie('ars_admin', { path: '/' }); res.json({ ok: true }); });
const adminJson = express.json({ limit: '4mb' });
function readTask(b) {
  const n = +b.n;
  if (!(n >= 1 && n <= 20)) throw new Error('Номер задания от 1 до 20');
  const q = String(b.q || '').trim(), sol = String(b.sol || '').trim();
  if (!q) throw new Error('Заполни условие');
  if (!sol) throw new Error('Заполни решение');
  let a = null, ans = null;
  if (n <= 13) { a = Number(String(b.a ?? '').replace(',', '.').replace('−', '-')); if (!Number.isFinite(a)) throw new Error('Ответ к заданиям 1–13 — число, например 2,5'); }
  else { ans = String(b.ans || '').trim(); if (!ans) throw new Error('Заполни ответ'); }
  let img = null, imgType = null;
  if (b.img) { const m = /^data:(image\/(?:jpeg|png|webp|gif|svg\+xml));base64,(.+)$/.exec(b.img); if (!m) throw new Error('Картинка: JPG, PNG, WEBP, GIF или SVG'); imgType = m[1]; img = m[2]; if (img.length > 3e6) throw new Error('Картинка слишком большая'); }
  const crit = Array.isArray(b.crit) && b.crit.filter(Boolean).length ? JSON.stringify(b.crit.filter(Boolean).map(String)) : null;
  return { n, q, a, ans, sol, crit, max: n > 13 ? (+b.max || MAXP[n]) : null, src: String(b.src || '').slice(0, 120), img, imgType, keepImg: !!b.keepImg, free: b.free ? 1 : 0 };
}
app.get('/admin/api/tasks', needAdmin, (req, res) => {
  res.json({ tasks: db.prepare('SELECT id,n,q,a,ans,sol,crit,max,src,free,created_at,(img IS NOT NULL) AS has_img FROM admin_tasks ORDER BY id DESC').all(),
    builtin: BANK.tasks.length });
});
app.post('/admin/api/tasks', needAdmin, adminJson, (req, res) => {
  try {
    const t = readTask(req.body || {});
    const r = db.prepare('INSERT INTO admin_tasks(n,q,a,ans,sol,crit,max,src,img,img_type,free,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(t.n, t.q, t.a, t.ans, t.sol, t.crit, t.max, t.src, t.img, t.imgType, t.free, Date.now());
    FULL = null; res.json({ ok: true, id: r.lastInsertRowid });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.put('/admin/api/tasks/:id', needAdmin, adminJson, (req, res) => {
  try {
    const t = readTask(req.body || {}); const id = +req.params.id;
    const old = db.prepare('SELECT img,img_type FROM admin_tasks WHERE id=?').get(id);
    if (!old) return res.status(404).json({ error: 'Задача не найдена' });
    const img = t.img || (t.keepImg ? old.img : null), imgType = t.img ? t.imgType : (t.keepImg ? old.img_type : null);
    db.prepare('UPDATE admin_tasks SET n=?,q=?,a=?,ans=?,sol=?,crit=?,max=?,src=?,img=?,img_type=?,free=? WHERE id=?')
      .run(t.n, t.q, t.a, t.ans, t.sol, t.crit, t.max, t.src, img, imgType, t.free, id);
    FULL = null; res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.delete('/admin/api/tasks/:id', needAdmin, (req, res) => {
  db.prepare('DELETE FROM admin_tasks WHERE id=?').run(+req.params.id); FULL = null; res.json({ ok: true });
});
// ---- push-уведомления: напоминание о задаче дня и рассылки ----
db.exec(`CREATE TABLE IF NOT EXISTS push_subs(
  endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, user_id INTEGER,
  hour INTEGER DEFAULT 19, tz INTEGER DEFAULT 180, streak INTEGER DEFAULT 0,
  last_done TEXT, last_sent TEXT, created_at INTEGER NOT NULL)`);
// ключи VAPID: из .env или создаются один раз и хранятся рядом с базой
const VAPID = (() => {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  const f = path.join(path.dirname(CFG.dbPath), 'vapid.json');
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* создадим */ }
  const k = webpush.generateVAPIDKeys();
  fs.writeFileSync(f, JSON.stringify(k), { mode: 0o600 });
  return k;
})();
const vapidSubject = process.env.VAPID_SUBJECT
  || (CFG.seller.email.includes('@') ? 'mailto:' + CFG.seller.email : '')
  || (CFG.baseUrl.startsWith('https') ? CFG.baseUrl : 'mailto:admin@' + new URL(CFG.baseUrl).hostname);
webpush.setVapidDetails(vapidSubject, VAPID.publicKey, VAPID.privateKey);

const TOPIC = { 1: 'Планиметрия', 2: 'Векторы', 3: 'Стереометрия', 4: 'Вероятность', 5: 'Сложная вероятность', 6: 'Случайные величины', 7: 'Уравнения',
  8: 'Вычисления', 9: 'Функции и производная', 10: 'Моделирование', 11: 'Текстовые задачи', 12: 'Графики функций', 13: 'Финансы и кредиты' };
// номер задачи дня — та же формула, что на сайте
function dailyNum(day) { let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 13 + 1; }
const localNow = (tz) => new Date(Date.now() + tz * 60000);
const dayOf = (d) => d.toISOString().slice(0, 10);
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);
const ps = {
  upsert: db.prepare(`INSERT INTO push_subs(endpoint,p256dh,auth,user_id,hour,tz,streak,last_done,created_at) VALUES(@endpoint,@p256dh,@auth,@user_id,@hour,@tz,@streak,@last_done,@now)
    ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, user_id=COALESCE(excluded.user_id,user_id), hour=excluded.hour, tz=excluded.tz, streak=excluded.streak, last_done=COALESCE(excluded.last_done,last_done)`),
  get: db.prepare('SELECT * FROM push_subs WHERE endpoint=?'),
  del: db.prepare('DELETE FROM push_subs WHERE endpoint=?'),
  state: db.prepare('UPDATE push_subs SET streak=?, last_done=COALESCE(?,last_done) WHERE endpoint=?'),
  all: db.prepare('SELECT * FROM push_subs'),
  sent: db.prepare('UPDATE push_subs SET last_sent=? WHERE endpoint=?'),
  count: db.prepare('SELECT COUNT(*) AS n FROM push_subs'),
};
async function sendPush(sub, payload) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 6 * 3600 });
    return 'ok';
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { ps.del.run(sub.endpoint); return 'gone'; } // подписку отменили
    console.error('[push]', e.statusCode || '', e.body || e.message);
    return 'fail';
  }
}
function dailyPayload(sub, day, yesterday) {
  const n = dailyNum(day);
  const streak = sub.last_done === yesterday ? sub.streak : 0;
  return streak > 0
    ? { title: `🔥 Серия ${streak} ${plural(streak, 'день', 'дня', 'дней')} — не прерывай!`, body: `Задача дня: задание ${n} · ${TOPIC[n]}. Пара минут — и серия станет ${streak + 1}.`, url: '/?utm_source=push#trainer', tag: 'daily' }
    : { title: '🎯 Задача дня готова', body: `Сегодня — задание ${n} · ${TOPIC[n]}. Решишь за 5 минут?`, url: '/?utm_source=push#trainer', tag: 'daily' };
}
let pushBusy = false;
async function remindDaily() {
  if (pushBusy) return; pushBusy = true;
  try {
    for (const sub of ps.all.all()) {
      const now = localNow(sub.tz), day = dayOf(now);
      if (now.getUTCHours() !== sub.hour || sub.last_sent === day || sub.last_done === day) continue;
      ps.sent.run(day, sub.endpoint);
      await sendPush(sub, dailyPayload(sub, day, dayOf(new Date(now.getTime() - DAY))));
    }
  } finally { pushBusy = false; }
}
setInterval(() => remindDaily().catch((e) => console.error('[push]', e)), 5 * 60000).unref();

function readSub(b) {
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000 || !s.keys || !s.keys.p256dh || !s.keys.auth) return null;
  return { endpoint: s.endpoint, p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100) };
}
const pushTests = new Map();
app.get('/api/push/key', (req, res) => res.json({ key: VAPID.publicKey }));
app.post('/api/push/subscribe', (req, res) => {
  const sub = readSub(req.body);
  if (!sub) return res.status(400).json({ error: 'Некорректная подписка' });
  const hour = Math.min(23, Math.max(6, Math.round(+req.body.hour || 19)));
  const tz = Math.min(840, Math.max(-720, Math.round(+req.body.tz || 180)));
  const u = currentUser(req);
  ps.upsert.run({ ...sub, user_id: u ? u.id : null, hour, tz, streak: Math.max(0, Math.round(+req.body.streak || 0)), last_done: /^\d{4}-\d\d-\d\d$/.test(req.body.lastDone || '') ? req.body.lastDone : null, now: Date.now() });
  // приветственное уведомление — сразу видно, что всё работает (не чаще раза в минуту)
  if (req.body.test && (pushTests.get(sub.endpoint) || 0) < Date.now() - 60000) {
    pushTests.set(sub.endpoint, Date.now());
    sendPush(sub, { title: 'Уведомления включены 🔔', body: `Напомню о задаче дня в ${hour}:00, если ты её ещё не решишь.`, url: '/#trainer', tag: 'hello' });
  }
  res.json({ ok: true, hour });
});
app.post('/api/push/state', (req, res) => {
  const ep = req.body && req.body.endpoint;
  if (typeof ep === 'string') ps.state.run(Math.max(0, Math.round(+req.body.streak || 0)), /^\d{4}-\d\d-\d\d$/.test(req.body.lastDone || '') ? req.body.lastDone : null, ep);
  res.json({ ok: true });
});
app.post('/api/push/unsubscribe', (req, res) => {
  const ep = req.body && req.body.endpoint;
  if (typeof ep === 'string') ps.del.run(ep);
  res.json({ ok: true });
});

// ---- домашние задания для групп: задачи генерируются из «зерна» теми же генераторами, что на сайте ----
const GENS = (() => {
  const src = ['gens.js', 'gens2.js'].map((f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8')).join('\n');
  return new Function(src + ';return {G, GT};')();
})();
// тот же генератор случайных чисел, что в браузере (seeded в trainer.js)
function seededRun(seed, fn) {
  const orig = Math.random;
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = orig; }
}
function hwTasks(hw) {
  const nums = JSON.parse(hw.nums);
  return seededRun(hw.seed, () => {
    const out = [];
    for (const n of nums) for (let i = 0; i < hw.per; i++) { const g = GENS.G[n](); out.push({ n, type: g.type, a: g.a }); }
    return out;
  });
}
const parseAns = (v) => { const s = String(v ?? '').trim().replace(',', '.').replace(/[−–]/g, '-'); return /^-?\d+(\.\d+)?$/.test(s) ? +s : null; };
db.exec(`
CREATE TABLE IF NOT EXISTS hw(code TEXT PRIMARY KEY, title TEXT NOT NULL, seed INTEGER NOT NULL, nums TEXT NOT NULL, per INTEGER NOT NULL,
  key TEXT NOT NULL, deadline INTEGER DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS hw_sub(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, name TEXT NOT NULL, user_id INTEGER,
  answers TEXT NOT NULL, res TEXT NOT NULL, score INTEGER NOT NULL, total INTEGER NOT NULL, time_ms INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hw_sub_code ON hw_sub(code);
`);
const hwGet = db.prepare('SELECT * FROM hw WHERE code=?');
app.get('/api/hw/:code', (req, res) => {
  const hw = hwGet.get(String(req.params.code).toUpperCase());
  if (!hw) return res.status(404).json({ error: 'Задание не найдено. Проверь ссылку у преподавателя.' });
  const out = { code: hw.code, title: hw.title, seed: hw.seed, nums: JSON.parse(hw.nums), per: hw.per, deadline: hw.deadline };
  // ключ преподавателя открывает ответы — для печати варианта с ответами
  const k = String(req.query.key || '');
  if (k && k.length === hw.key.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(hw.key))) out.answers = hwTasks(hw).map((t) => t.a);
  res.json(out);
});
app.post('/api/hw/:code/submit', jsonSmall, (req, res) => {
  const hw = hwGet.get(String(req.params.code).toUpperCase());
  if (!hw) return res.status(404).json({ error: 'Задание не найдено' });
  if (hw.deadline && Date.now() > hw.deadline) return res.status(403).json({ error: 'Срок сдачи прошёл' });
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (name.length < 2) return res.status(400).json({ error: 'Напиши имя и фамилию, чтобы преподаватель увидел результат' });
  if (db.prepare('SELECT COUNT(*) AS n FROM hw_sub WHERE code=?').get(hw.code).n >= 500) return res.status(429).json({ error: 'Слишком много ответов на это задание' });
  const tasks = hwTasks(hw);
  const answers = (Array.isArray(req.body?.answers) ? req.body.answers : []).slice(0, tasks.length).map((x) => String(x ?? '').slice(0, 20));
  const resArr = tasks.map((t, i) => { const v = parseAns(answers[i]); return v !== null && Math.abs(v - t.a) < 1e-6 * Math.max(1, Math.abs(t.a)); });
  const score = resArr.filter(Boolean).length;
  const u = currentUser(req);
  const timeMs = Math.max(0, Math.min(864e5, Math.round(+req.body?.timeMs || 0)));
  db.prepare('INSERT INTO hw_sub(code,name,user_id,answers,res,score,total,time_ms,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(hw.code, name, u ? u.id : null, JSON.stringify(answers), JSON.stringify(resArr), score, tasks.length, timeMs, Date.now());
  res.json({ score, total: tasks.length, results: resArr, correct: tasks.map((t) => t.a) });
});

// ---- удаление аккаунта (требование App Store и 152-ФЗ) ----
// Платежи остаются в базе без персональных данных — это нужно для учёта доходов.
const deleteAccount = db.transaction((id) => {
  for (const t of ['sessions', 'progress', 'photo_usage', 'mentor_usage', 'attempts', 'promo_uses', 'push_subs']) db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(id);
  db.prepare('UPDATE users SET referred_by=NULL WHERE referred_by=?').run(id);
  db.prepare('DELETE FROM users WHERE id=?').run(id);
});
app.delete('/api/account', needUser, (req, res) => {
  deleteAccount(req.user.id);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

// ---- админка: промокоды ----
app.get('/admin/api/promos', needAdmin, (req, res) => {
  res.json({ promos: db.prepare('SELECT * FROM promos ORDER BY created_at DESC').all() });
});
app.post('/admin/api/promos', needAdmin, (req, res) => {
  const b = req.body || {};
  const code = cleanCode(b.code);
  const kind = b.kind === 'days' ? 'days' : 'discount';
  const value = Math.round(+b.value);
  if (code.length < 3) return res.status(400).json({ error: 'Код — минимум 3 символа: буквы, цифры, «-» и «_»' });
  if (kind === 'discount' && !(value >= 1 && value <= 90)) return res.status(400).json({ error: 'Скидка от 1 до 90 %' });
  if (kind === 'days' && !(value >= 1 && value <= 365)) return res.status(400).json({ error: 'Дней PRO от 1 до 365' });
  if (q.promo.get(code)) return res.status(400).json({ error: 'Такой промокод уже есть' });
  const maxUses = Math.max(0, Math.round(+b.maxUses || 0));
  const days = Math.max(0, +b.validDays || 0);
  db.prepare('INSERT INTO promos(code,kind,value,max_uses,used,expires,note,created_at) VALUES(?,?,?,?,0,?,?,?)')
    .run(code, kind, value, maxUses, days ? Date.now() + days * DAY : 0, String(b.note || '').slice(0, 120), Date.now());
  res.json({ ok: true, code });
});
app.delete('/admin/api/promos/:code', needAdmin, (req, res) => {
  db.prepare('DELETE FROM promos WHERE code=?').run(cleanCode(req.params.code));
  res.json({ ok: true });
});

// ---- админка: домашние задания для групп ----
const HW_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
app.post('/admin/api/hw', needAdmin, adminJson, (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim().slice(0, 80) || 'Домашнее задание';
  const nums = [...new Set((Array.isArray(b.nums) ? b.nums : []).map(Number).filter((n) => n >= 1 && n <= 13))].sort((x, y) => x - y);
  const per = Math.min(5, Math.max(1, Math.round(+b.per || 1)));
  if (!nums.length) return res.status(400).json({ error: 'Выбери хотя бы один номер (1–13)' });
  let code;
  do { code = Array.from(crypto.randomBytes(6), (x) => HW_ABC[x % HW_ABC.length]).join(''); } while (hwGet.get(code));
  const days = Math.max(0, +b.deadlineDays || 0);
  db.prepare('INSERT INTO hw(code,title,seed,nums,per,key,deadline,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(code, title, crypto.randomBytes(4).readUInt32BE(0), JSON.stringify(nums), per, rnd(12), days ? Date.now() + days * DAY : 0, Date.now());
  res.json({ ok: true, code });
});
app.get('/admin/api/hw', needAdmin, (req, res) => {
  res.json({ hw: db.prepare(`SELECT hw.*, (SELECT COUNT(*) FROM hw_sub s WHERE s.code=hw.code) AS subs,
    (SELECT ROUND(AVG(score*100.0/total)) FROM hw_sub s WHERE s.code=hw.code) AS avg FROM hw ORDER BY created_at DESC`).all()
    .map((h) => ({ ...h, nums: JSON.parse(h.nums) })) });
});
app.get('/admin/api/hw/:code', needAdmin, (req, res) => {
  const hw = hwGet.get(String(req.params.code).toUpperCase());
  if (!hw) return res.status(404).json({ error: 'Не найдено' });
  const tasks = hwTasks(hw).map((t) => ({ n: t.n, type: t.type, a: t.a }));
  const subs = db.prepare('SELECT name,score,total,time_ms,created_at,res,answers FROM hw_sub WHERE code=? ORDER BY created_at DESC').all(hw.code)
    .map((x) => ({ ...x, res: JSON.parse(x.res), answers: JSON.parse(x.answers) }));
  res.json({ hw: { ...hw, nums: JSON.parse(hw.nums) }, tasks, subs });
});
app.delete('/admin/api/hw/:code', needAdmin, (req, res) => {
  const c = String(req.params.code).toUpperCase();
  db.prepare('DELETE FROM hw_sub WHERE code=?').run(c);
  db.prepare('DELETE FROM hw WHERE code=?').run(c);
  res.json({ ok: true });
});

// ---- админка: рассылка push всем подписчикам ----
app.post('/admin/api/push', needAdmin, async (req, res) => {
  const title = String(req.body?.title || '').trim().slice(0, 80), body = String(req.body?.body || '').trim().slice(0, 200);
  if (!title) return res.status(400).json({ error: 'Заполни заголовок' });
  let raw = String(req.body?.url || '/').trim().slice(0, 200);
  if (!raw.startsWith('/') || raw.startsWith('//')) raw = '/'; // только ссылки на свой сайт
  const u = new URL(raw, 'https://x.invalid');
  u.searchParams.set('utm_source', 'push');
  const url = u.pathname + u.search + u.hash;
  const r = { ok: 0, gone: 0, fail: 0 };
  const subs = ps.all.all();
  for (let i = 0; i < subs.length; i += 50) {
    const out = await Promise.all(subs.slice(i, i + 50).map((s) => sendPush(s, { title, body, url, tag: 'news' })));
    out.forEach((x) => r[x]++);
  }
  res.json({ sent: r.ok, removed: r.gone, failed: r.fail, total: subs.length });
});

// ---- админка: статистика по источникам, рефералам и деньгам ----
app.get('/admin/api/stats', needAdmin, (req, res) => {
  const since = +req.query.days > 0 ? Date.now() - +req.query.days * DAY : 0;
  const sinceDay = since ? new Date(since + 3 * 3600000).toISOString().slice(0, 10) : '0000';
  const paid = `SELECT user_id, SUM(amount) AS revenue, COUNT(*) AS n FROM payments WHERE applied=1 AND created_at>=? GROUP BY user_id`;
  const sources = db.prepare(`
    WITH p AS (${paid}),
    u AS (SELECT COALESCE(NULLIF(source,''),'нет данных') AS source, id FROM users WHERE created_at>=?),
    pu AS (SELECT COALESCE(NULLIF(users.source,''),'нет данных') AS source, p.user_id, p.revenue FROM p JOIN users ON users.id=p.user_id),
    v AS (SELECT source, SUM(count) AS visits FROM visits WHERE day>=? GROUP BY source),
    keys AS (SELECT source FROM u UNION SELECT source FROM pu UNION SELECT source FROM v)
    SELECT keys.source,
      COALESCE((SELECT visits FROM v WHERE v.source=keys.source),0) AS visits,
      (SELECT COUNT(*) FROM u WHERE u.source=keys.source) AS signups,
      (SELECT COUNT(*) FROM pu WHERE pu.source=keys.source) AS payers,
      COALESCE((SELECT SUM(revenue) FROM pu WHERE pu.source=keys.source),0) AS revenue
    FROM keys ORDER BY revenue DESC, signups DESC, visits DESC`).all(since, since, sinceDay);
  const totals = db.prepare(`SELECT
      (SELECT COUNT(*) FROM users WHERE created_at>=?) AS users,
      (SELECT COUNT(DISTINCT user_id) FROM payments WHERE applied=1 AND created_at>=?) AS payers,
      (SELECT COALESCE(SUM(amount),0) FROM payments WHERE applied=1 AND created_at>=?) AS revenue,
      (SELECT COUNT(*) FROM payments WHERE applied=1 AND created_at>=?) AS payments,
      (SELECT COUNT(*) FROM users WHERE premium_until>?) AS activePro,
      (SELECT COALESCE(SUM(count),0) FROM visits WHERE day>=?) AS visits,
      (SELECT COUNT(*) FROM push_subs) AS pushSubs`).get(since, since, since, since, Date.now(), sinceDay);
  try { totals.tgUsers = db.prepare('SELECT COUNT(*) AS n FROM tg_users WHERE blocked=0').get().n; } catch (e) { totals.tgUsers = 0; }
  const referrers = db.prepare(`SELECT r.name, r.ref_code AS code, COUNT(u.id) AS invited, COALESCE(SUM(u.ref_rewarded),0) AS paid
    FROM users u JOIN users r ON r.id=u.referred_by WHERE u.created_at>=? GROUP BY r.id ORDER BY paid DESC, invited DESC LIMIT 15`).all(since);
  const promos = db.prepare(`SELECT promo AS code, COUNT(*) AS payments, SUM(amount) AS revenue, SUM(full_amount-amount) AS discount
    FROM payments WHERE applied=1 AND promo IS NOT NULL AND created_at>=? GROUP BY promo ORDER BY revenue DESC`).all(since);
  const daily = db.prepare(`SELECT date((created_at+3*3600000)/1000,'unixepoch') AS day, COUNT(*) AS payments, SUM(amount) AS revenue
    FROM payments WHERE applied=1 AND created_at>=? GROUP BY day ORDER BY day DESC LIMIT 60`).all(Math.max(since, Date.now() - 60 * DAY));
  const aiDaily = db.prepare(`
    WITH d AS (SELECT day, count AS m, 0 AS ph FROM mentor_usage WHERE day>=? UNION ALL SELECT day, 0, count FROM photo_usage WHERE day>=?)
    SELECT day, SUM(m) AS mentor, SUM(ph) AS photo FROM d GROUP BY day ORDER BY day DESC LIMIT 60`).all(sinceDay, sinceDay)
    .map((r) => ({ ...r, cost: Math.round(r.mentor * CFG.ai.mentorCost + r.photo * CFG.ai.photoCost) }));
  const sum = (k) => aiDaily.reduce((a, r) => a + r[k], 0);
  const ai = {
    mentor: CFG.ai.mentor, photo: CFG.ai.photo, mentorCap: CFG.ai.mentorCap, photoCap: CFG.ai.photoCap,
    mentorCost: CFG.ai.mentorCost, photoCost: CFG.ai.photoCost,
    today: { mentor: globalUsed('mentor_usage'), photo: globalUsed('photo_usage') },
    total: { mentor: sum('mentor'), photo: sum('photo'), cost: sum('cost') },
    daily: aiDaily,
  };
  res.json({ totals, sources, referrers, promos, daily, ai });
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

// Android-приложение: ссылки arsmath.ru открываются сразу в приложении (App Links).
// ANDROID_CERT_SHA256 — отпечаток SHA-256 ключа подписи (RuStore / keytool), можно несколько через запятую.
app.get('/.well-known/assetlinks.json', (req, res) => {
  const fps = String(process.env.ANDROID_CERT_SHA256 || '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
  res.json(fps.length ? [{ relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: process.env.ANDROID_PACKAGE || 'ru.arsmath.app', sha256_cert_fingerprints: fps } }] : []);
});

// PWA: service worker и манифест не кэшируем, чтобы обновления доходили сразу
app.get('/sw.js', (req, res) => {
  res.set({ 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' });
  res.sendFile(path.join(__dirname, 'public', 'sw.js'));
});
app.get('/manifest.webmanifest', (req, res) => {
  res.set({ 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.sendFile(path.join(__dirname, 'public', 'manifest.webmanifest'));
});
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], maxAge: '1h' }));

// ---- Telegram-бот ----
const TG = process.env.TELEGRAM_BOT_TOKEN ? require('./tgbot')({
  db, token: process.env.TELEGRAM_BOT_TOKEN, botName: (process.env.TELEGRAM_BOT_NAME || '').replace(/^@/, ''), site: CFG.baseUrl,
  GENS, seededRun, TOPIC, plural, apiBase: process.env.TG_API_BASE,
}) : null;
if (TG && CFG.dev) app.post('/dev/tg/remind', async (req, res) => { await TG.remind(); res.json({ ok: true }); });

app.listen(CFG.port, () => console.log(`Arsinus запущен: ${CFG.baseUrl} (порт ${CFG.port})`));
