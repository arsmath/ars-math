/* Arsinus — бесплатный помощник для Telegram-бота на Cloudflare Workers.
   1) POST /            — проверка подписки на канал для мини-приложения.
      Принимает {initData}, проверяет подпись Telegram токеном бота и спрашивает getChatMember.
      Ответ: {member:true|false}.
   2) POST /tg          — вебхук бота: на /start отвечает приветствием и кнопкой «Открыть тренажёр».
      Ссылки t.me/бот?start=… : d… — вызов на дуэль, i<id> — приглашение (пригласившему придут арсики).
   3) POST /sign        — {initData, kind:'i'|'d', seed}: подпись ссылки-приглашения или дуэли для этого
      пользователя. Без подписи бот никому не пишет (B4, B6: нельзя слать сообщения чужим chat_id).
   4) POST /duel        — {initData, to, seed, sig, score, time, chScore, chTime, name, link}: сообщить автору
      вызова, что друг сыграл его дуэль. sig — подпись автора вызова для seed; одно сообщение на пару и дуэль.
   5) POST /claim       — {initData, p}: проверить, что r<друг>z<подпись> выдан ботом именно этому пользователю,
      а i<id>z<подпись> — приглашение, по которому этот пользователь пришёл новичком (C7).
   Переменные (Settings → Variables and Secrets):
      ADMIN_ID        — числовой ID владельца. ANALYTICS — отдельная привязка D1 для отчётов.
      BOT_TOKEN       — токен бота от @BotFather (тип Secret)
      CHANNEL         — канал без @, например arsinus_ege (бот должен быть админом канала)
      APP_URL         — адрес мини-приложения, например https://имя.github.io/
      WEBHOOK_SECRET  — любая строка из латиницы и цифр (тип Secret), её же передать в setWebhook
      KV (необязательно) — привязка KV-хранилища: надёжный учёт повторов и лимиты. Без неё — только в памяти воркера. */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const enc = new TextEncoder();
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
/* проверка initData по документации Telegram: secret = HMAC("WebAppData", token), hash = HMAC(secret, data_check_string) */
async function verify(initData, token) {
  if (!initData || !token) return null;
  const p = new URLSearchParams(initData), hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => k + '=' + v).join('\n');
  const calc = hex(await hmac(await hmac('WebAppData', token), dcs));
  if (calc !== hash) return null;
  const age = Date.now()/1000 - Number(p.get('auth_date'));
  if (!Number.isFinite(age) || age < -60 || age > 7*86400) return null;
  try { return JSON.parse(p.get('user') || 'null'); } catch (e) { return null; }
}
/* подписи ссылок: ключ выводится из токена бота, отдельный секрет не нужен */
async function tag(env, s) {
  const k = await hmac('arsinus-links', env.BOT_TOKEN || '');
  return hex(await hmac(k, s)).slice(0, 10);
}
const eqTag = async (env, s, t) => typeof t === 'string' && /^[0-9a-f]{10}$/.test(t) && (await tag(env, s)) === t;
const unb64u = (s) => { try { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0))); } catch (e) { return ''; } };
/* повторы и лимиты: KV, если привязан; иначе память этого экземпляра воркера (сбрасывается при перезапуске) */
const MEM = new Map(), CNT = new Map();
async function seen(env, key, ttl) {
  if (env.KV) { if (await env.KV.get(key)) return true; await env.KV.put(key, '1', { expirationTtl: ttl }); return false; }
  const now = Date.now(); for (const [k, v] of MEM) if (v < now) MEM.delete(k);
  if (MEM.has(key)) return true; MEM.set(key, now + ttl * 1000); return false;
}
async function over(env, key, max, ttl) {
  const k = 'n:' + key + ':' + Math.floor(Date.now() / 1000 / ttl);
  if (env.KV) { const n = Number(await env.KV.get(k)) || 0; if (n >= max) return true; await env.KV.put(k, String(n + 1), { expirationTtl: ttl + 60 }); return false; }
  for (const c of CNT.keys()) if (c !== k && c.startsWith('n:' + key + ':')) CNT.delete(c); // старые окна
  const n = CNT.get(k) || 0; if (n >= max) return true; CNT.set(k, n + 1); return false;
}
/* «уже был в Arsinus»: отметка при первом появлении человека (любое сообщение боту или запрос из приложения).
   В KV пишем один раз на человека. Бонус за приглашение — только тем, кого воркер видит впервые. */
const NW = new Map();
async function known(env, id) {
  const k = 'u:' + id;
  if (env.KV) { if (await env.KV.get(k)) return true; await env.KV.put(k, '1'); return false; }
  if (NW.has(k)) return true; NW.set(k, 1); return false;
}
const setInviter = (env, friend, inviter) => env.KV ? env.KV.put('nw:' + friend, inviter, { expirationTtl: 3600 * 24 * 90 }) : NW.set('nw:' + friend, inviter);
const getInviter = async (env, friend) => (env.KV ? await env.KV.get('nw:' + friend) : NW.get('nw:' + friend)) || '';
const tg = (env, method, body) => fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
}).then((r) => r.json());

// Telegram profile texts are applied separately, never on a student's /start.
const WELCOME = {
  "short_description": "Профильный ЕГЭ по математике. Личный план, разбор ошибок, 3D-геометрия и пробники прямо в Telegram.",
  "description": "Arsinus — подготовка к ЕГЭ по профильной математике прямо в Telegram.\n\nЕсть 10 минут? Выбери цель в баллах, и Арсинус подберёт задания на сегодня. Если ошибёшься, он предложит похожую задачу с новыми числами.\n\nВнутри — 761 задача по всем 19 номерам, 197 карточек с формулами и 9 пробников. Можно строить сечения куба в 3D и вызывать друзей на дуэль.\n\nНачни бесплатно. За решения получай арсики и открывай новые варианты.\n\nЖми «Старт» — первая задача уже ждёт.",
  "start": "<b>Привет! Это Арсинус.</b> Давай начнём с одной задачи.\n\nРебро куба увеличили вдвое. Во сколько раз вырос объём — в 2, 4 или 8?\n\n<tg-spoiler>В 8 раз. Длина, ширина и высота удвоились, поэтому объём вырос в 2 × 2 × 2 = 8 раз.</tg-spoiler>\n<i>Нажми на спойлер, чтобы увидеть разбор.</i>\n\n<b>Что хочешь сделать сегодня?</b>\n\n🎯 <b>Подготовиться к своему баллу</b>\nНажми «Составить личный план» и выбери занятие на 10, 25 или 45 минут.\n\n🔎 <b>Разобраться в ошибке</b>\nВ режиме «Одна деталь» сравни две похожие задачи и найди, что меняет ответ.\n\n⏱ <b>Написать пробник</b>\nПройди полный вариант за 3 ч 55 мин или собери свой по темам, в которых чаще ошибаешься.",
  "duel": "<b>Тебя вызывают на дуэль!</b>\n\nУ вас с другом одни и те же 5 задач первой части ЕГЭ. Победит тот, у кого больше верных ответов. При равном счёте решает время.",
  "privacy": "<i>Автор видит активность · /privacy</i>"
};

export default {
  async scheduled(event,env){ await SCHOOL.tick(env); await SCHOOL.notifyLaunch(env); },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/metrics' && req.method === 'GET') return json({version:1,enabled:REPORTS.enabled(env)});
    // настройка бота одной ссылкой: /setup?key=WEBHOOK_SECRET — вебхук, кнопка меню и проверка канала
    if (url.pathname === '/setup') {
      if (!env.WEBHOOK_SECRET || url.searchParams.get('key') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const out = [];
      const me = await tg(env, 'getMe', {});
      if (!me.ok) return new Response('❌ BOT_TOKEN неверный: ' + (me.description || '') + '\nСкопируй токен заново в @BotFather → API Token и обнови BOT_TOKEN в Settings.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      out.push('✅ Токен верный: @' + me.result.username);
      const wh = await tg(env, 'setWebhook', { url: url.origin + '/tg', secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message'] });
      out.push((wh.ok ? '✅' : '❌') + ' Ответ на /start: ' + (wh.description || ''));
      if (env.APP_URL) {
        const mb = await tg(env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Тренажёр', web_app: { url: env.APP_URL } } });
        out.push((mb.ok ? '✅' : '❌') + ' Кнопка меню «Тренажёр» → ' + env.APP_URL + (mb.ok ? '' : ' (' + (mb.description || '') + ')'));
      } else out.push('❌ Не задан APP_URL');
      const ch = String(env.CHANNEL || '').replace(/^@/, '');
      const cm = ch ? await tg(env, 'getChatMember', { chat_id: '@' + ch, user_id: me.result.id }) : { ok: false, description: 'не задан CHANNEL' };
      out.push(cm.ok && ['administrator', 'creator'].includes(cm.result.status) ? '✅ Бот — администратор канала @' + ch : '❌ Бот не администратор канала @' + ch + ' — добавь его в админы канала (' + (cm.description || (cm.result && cm.result.status) || '') + ')');
      return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    // вебхук бота
    if (url.pathname === '/tg') {
      if (!env.WEBHOOK_SECRET || req.method !== 'POST' || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const u = await req.json().catch(() => ({}));
      const m = u.message;
      const access=await SCHOOL.accessCommand(env,m,u.update_id);
      if (access===true) return new Response('ok');
      if (await SCHOOL.command(env,m)) return new Response('ok');
      if (await REPORTS.command(env,m)) return new Response('ok');
      // новичок ли это: смотрим до того, как отметить (отмечаем при любом сообщении)
      const fromId = String((m && m.from && m.from.id) || '');
      const fresh = !!fromId && !(await known(env, fromId));
      if (m && m.chat && typeof m.text === 'string' && /^\/start(?:@arsmath_bot)?(?:\s|$)/i.test(m.text)) {
        const arg = (access && access.referral) || m.text.split(/\s+/)[1] || '';
        const ok = /^[A-Za-z0-9_-]{1,64}$/.test(arg);
        const app = env.APP_URL + (ok ? '?tgWebAppStartParam=' + arg : '');
        const who = (m.from && m.from.first_name) || 'Друг';
        const duel = ok && arg[0] === 'd';
        let text = duel ? WELCOME.duel : WELCOME.start;
        const btn = duel ? 'Принять вызов' : 'Открыть тренажёр';
        if (REPORTS.enabled(env) && m.chat.type==='private' && fromId===String(m.chat.id)) {
          text+='\n\n'+WELCOME.privacy;
          await REPORTS.record(env,m.from,[{id:'start-'+u.update_id,kind:'start'}]).catch(()=>{});
        }
        const inv = /^i(\d{3,15})(?:z([0-9a-f]{10}))?$/.exec(arg);
        if (inv) {
          const friend = fromId;
          // бонусы только новичку (раньше не писал боту и не открывал приложение) по подписанной ссылке, один раз
          const good = fresh && friend && friend !== inv[1] && await eqTag(env, 'i' + inv[1], inv[2]) && !(await seen(env, 'inv:' + friend, 3600 * 24 * 365));
          text = (good ? '🎁 Тебя позвал друг — при входе получишь +50 🪙.\n\n' : '👋 Тебя позвал друг.\n\n') + text;
          if (good) {
            await setInviter(env, friend, inv[1]);
            const r = 'r' + friend + 'z' + await tag(env, 'r' + inv[1] + '.' + friend);
            await tg(env, 'sendMessage', {
              chat_id: inv[1],
              text: `🎉 ${who} пришёл в Arsinus по твоей ссылке! Забирай +150 🪙 👇`,
              reply_markup: { inline_keyboard: [[{ text: '🎁 Забрать +150 🪙', web_app: { url: env.APP_URL + '?tgWebAppStartParam=' + r } }]] },
            }).catch(() => null);
          }
        }
        await tg(env, 'sendMessage', { chat_id: m.chat.id, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: btn, web_app: { url: app } }]] } });
      }
      return new Response('ok');
    }
    if (req.method !== 'POST') return new Response('Arsinus check: ok', { headers: CORS });
    const body = await req.json().catch(() => null);
    if (!body) return json({ error: 'bad json' }, 400);
    if(url.pathname==='/app' && !body.initData){
      try{return await SCHOOL.allowed(env,'') ? trainingPage() : json({closed:true},403)}
      catch{return json({error:'unavailable'},503)}
    }
    const user = await verify(String(body.initData || ''), env.BOT_TOKEN);
    if (!user || !Number.isSafeInteger(user.id) || user.id<=0) return json({ error: 'bad initData' }, 401);
    const uid = String(user.id);
    if (url.pathname === '/teacher') return SCHOOL.api(env,user,body);
    try {
      if(url.pathname==='/entrance')return json(await SCHOOL.entrance(env,user,body.action));
      if(url.pathname==='/invite'){
        const link=await SCHOOL.links(env,uid);
        return link?json({friend:link.friend}):json({closed:true},403);
      }
      if(url.pathname==='/app'){
        const role=await SCHOOL.role(env,uid);
        return role?trainingPage(role):json({closed:true},403);
      }
      if(!await SCHOOL.allowed(env,uid))return json({closed:true},403);
    }catch{return json({error:'unavailable'},503)}
    if (url.pathname === '/metrics') return REPORTS.collect(env,user,body);
    await known(env, uid); // человек уже пользуется приложением — приглашение ему бонусов не даст
    // подпись своей ссылки: приглашение i<uid> или дуэль с зерном seed
    if (url.pathname === '/sign') {
      if (body.kind === 'i') return json({ uid, tag: await tag(env, 'i' + uid) });
      const seed = String(body.seed ?? '');
      if (body.kind === 'd' && /^\d{1,7}$/.test(seed)) return json({ uid, tag: await tag(env, 'd' + seed + '.' + uid) });
      return json({ error: 'bad request' }, 400);
    }
    // проверка параметров наград: r<друг>z<подпись> выдан ботом именно этому пользователю (+150 пригласившему);
    // i<id>z<подпись> — настоящая ссылка-приглашение другого человека (+50 пришедшему)
    if (url.pathname === '/claim') {
      const c = /^([ri])(\d{3,15})z([0-9a-f]{10})$/.exec(String(body.p || ''));
      let okc = !!c && c[2] !== uid && await eqTag(env, c[1] === 'r' ? 'r' + uid + '.' + c[2] : 'i' + c[2], c[3]);
      // +50 пришедшему — только если бот записал его новичком именно по этой ссылке
      if (okc && c[1] === 'i') okc = (await getInviter(env, uid)) === c[2];
      return json({ ok: okc, id: okc ? c[2] : null });
    }
    // друг сыграл дуэль — пишем автору вызова
    if (url.pathname === '/duel') {
      const d = body;
      const to = String(d.to || ''), arg = String(d.link || ''), seed = String(d.seed ?? '');
      if (!/^\d{3,15}$/.test(to) || to === uid || !/^\d{1,7}$/.test(seed) || !/^d[A-Za-z0-9_-]{1,63}$/.test(arg)) return json({ error: 'bad request' }, 400);
      // вызов настоящий: автор сам получил подпись на это зерно; ссылка-кнопка про ту же дуэль
      if (!(await eqTag(env, 'd' + seed + '.' + to, d.sig))) return json({ error: 'bad signature' }, 403);
      if (unb64u(arg.slice(1)).split('.')[0] !== seed) return json({ error: 'bad link' }, 400);
      // одно сообщение на пару «кто → кому» и дуэль; не больше 20 сообщений в час от одного человека
      if (await seen(env, 'duel:' + uid + ':' + to + ':' + seed, 3600 * 24 * 30)) return json({ ok: false, error: 'already sent' }, 429);
      if (await over(env, 'duel:' + uid, 20, 3600)) return json({ ok: false, error: 'rate limit' }, 429);
      const n = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
      const sc = n(d.score, 5), tm = n(d.time, 99999), cs = n(d.chScore, 5), ct = n(d.chTime, 99999);
      const mm = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
      const name = String(d.name || user.first_name || 'Друг').replace(/[\u0000-\u001f]/g, '').slice(0, 20);
      const win = cs > sc || (cs === sc && ct < tm), draw = cs === sc && ct === tm;
      const r = await tg(env, 'sendMessage', {
        chat_id: to,
        text: `⚔️ ${name} сыграл твою дуэль: ${sc}/5 за ${mm(tm)}.\nТвой результат: ${cs}/5 за ${mm(ct)}.\n\n${draw ? '🤝 Ничья!' : win ? '🏆 Ты победил!' : '💪 Победа за соперником. Реванш?'}`,
        reply_markup: { inline_keyboard: [[{ text: '👀 Посмотреть дуэль', web_app: { url: env.APP_URL + '?tgWebAppStartParam=' + arg } }]] },
      });
      return json({ ok: !!r.ok });
    }
    // проверка подписки
    const r = await tg(env, 'getChatMember', { chat_id: '@' + String(env.CHANNEL || '').replace(/^@/, ''), user_id: user.id });
    if (!r.ok) return json({ error: r.description || 'telegram error' }, 502);
    const s = r.result.status;
    return json({ member: ['creator', 'administrator', 'member'].includes(s) || (s === 'restricted' && !!r.result.is_member) });
  },
};

// Private Telegram reports. Keep this file self-contained for the dashboard editor.
const REPORTS = (() => {
  const MSK = 3 * 3600000;
  const dayOf = time => Math.floor((time + MSK) / 86400000);
  const stamp = time => new Date(time + MSK).toISOString().slice(0, 16).replace('T', ' ');
  const features = { num:'По номерам', exam:'Пробники', prog:'Прогресс', discovery:'Открытия',
    formulas:'Формулы', game:'Награды', quiz:'Диагностика', run:'Марафон', duel:'Дуэль' };
  const privacy = 'Для улучшения Arsinus владелец видит имя, @username, Telegram ID и время посещений. Учитываем запуск, разделы, номера заданий, верно ли решено и сдачу пробников. Тексты ответов и фото в статистику не попадают.\n\n/stopstats — удалить свои данные аналитики и отключить её. Для отключения останется ID в списке исключений. Учебный прогресс сохранится.\n/allowstats — включить снова.';
  const owner = env => /^[1-9]\d{0,15}$/.test(String(env.ADMIN_ID || '')) ? String(env.ADMIN_ID) : '';
  const enabled = env => !!(owner(env) && env.ANALYTICS);
  const clean = (s, n) => String(s || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0,n);
  const ready = new WeakMap();
  function init(db) {
    if (!ready.has(db)) {
      const statements = [
        'CREATE TABLE IF NOT EXISTS excluded (uid TEXT PRIMARY KEY)',
        'CREATE TABLE IF NOT EXISTS people (uid TEXT PRIMARY KEY, name TEXT, handle TEXT, search TEXT, first_ms INTEGER, last_ms INTEGER, first_day INTEGER, open_day INTEGER)',
        'CREATE INDEX IF NOT EXISTS recent ON people(last_ms DESC, uid)',
        'CREATE INDEX IF NOT EXISTS new_people ON people(first_day)',
        'CREATE TABLE IF NOT EXISTS events (uid TEXT, eid TEXT, day INTEGER, kind TEXT, num INTEGER, hit INTEGER, PRIMARY KEY(uid,eid), FOREIGN KEY(uid) REFERENCES people(uid) ON DELETE CASCADE)',
        'CREATE INDEX IF NOT EXISTS by_day ON events(day,kind,uid)',
        'CREATE INDEX IF NOT EXISTS by_user ON events(uid,day,kind)'
      ];
      ready.set(db, db.batch(statements.map(s => db.prepare(s))).catch(e => { ready.delete(db); throw e; }));
    }
    return ready.get(db);
  }
  function valid(e) {
    if (!e || typeof e.id !== 'string' || !/^[a-zA-Z0-9_-]{10,64}$/.test(e.id)) return false;
    if (e.kind === 'answer') return Number.isInteger(e.n) && e.n >= 1 && e.n <= 19 && typeof e.ok === 'boolean';
    return typeof e.kind === 'string' && (['open','paper'].includes(e.kind) || Object.hasOwn(features,e.kind));
  }
  async function record(env, user, events) {
    const db = env.ANALYTICS, uid = String(user.id);
    if (!enabled(env) || owner(env) === uid || user.is_bot) return;
    await init(db);
    const now = Date.now(), day = dayOf(now), name = clean(user.first_name,48), handle = clean(user.username,32);
    const open = events.some(e => e.kind === 'open');
    const person = db.prepare(`INSERT INTO people(uid,name,handle,search,first_ms,last_ms,first_day,open_day)
      SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM excluded WHERE uid=?)
      ON CONFLICT(uid) DO UPDATE SET name=excluded.name,handle=excluded.handle,search=excluded.search,
      last_ms=max(people.last_ms,excluded.last_ms), open_day=coalesce(people.open_day,excluded.open_day)`)
      .bind(uid,name,handle,(name+' '+handle+' '+uid).toLowerCase(),now,now,day,open?day:null,uid);
    const add = db.prepare('INSERT OR IGNORE INTO events(uid,eid,day,kind,num,hit) SELECT uid,?,?,?,?,? FROM people WHERE uid=?');
    await db.batch([person,...events.map(e => add.bind(e.id,day,e.kind,e.kind==='answer'?e.n:0,e.kind==='answer'?Number(e.ok):0,uid))]);
  }
  async function collect(env,user,body) {
    if (!enabled(env)) return json({enabled:false});
    if (body.version!==1 || !Array.isArray(body.events) || !body.events.length || body.events.length>24 || !body.events.every(valid))
      return json({error:'invalid events'},400);
    try {
      await record(env,user,body.events);
      return json({ok:true});
    } catch { return json({error:'stats unavailable'},503); }
  }
  async function users(db, arg) {
    const [,q,page] = /^(.*?)(?:\s*#(\d{1,6}))?$/.exec(arg.slice(0,80));
    const needle = clean(q,48).replace(/^@/,'').toLowerCase(), index = Math.max(1,Number(page)||1);
    const [count,pageRows] = await db.batch([
      db.prepare('SELECT count(*) total FROM people WHERE instr(search,?)>0').bind(needle),
      db.prepare('SELECT uid,name,handle,first_ms,last_ms,open_day FROM people WHERE instr(search,?)>0 ORDER BY last_ms DESC,uid LIMIT 10 OFFSET ?')
        .bind(needle,10*(index-1))
    ]);
    const total=count.results[0].total, pages=Math.max(1,Math.ceil(total/10)), results=pageRows.results;
    const link=n=>'/users '+(needle?needle+' ':'')+'#'+n;
    if(index>pages)return 'Найдено: '+total+'. Последняя страница → '+link(pages);
    const lines = results.map(p => (p.name||'Ученик')+(p.handle?' @'+p.handle:'')+' · '+p.uid+
      '\nВпервые '+stamp(p.first_ms)+'\nПоследняя активность '+stamp(p.last_ms)+(p.open_day==null?' · без входа в приложение':''));
    return [(needle?'Найдено':'Пользователей')+' · '+total+' · стр. '+index+' из '+pages+' · МСК', ...lines, !lines.length?'Никого не нашёл.':'',
      index>1?'Назад → '+link(index-1):'',index<pages?'Дальше → '+link(index+1):'',
      'Поиск по имени, @нику или ID → /users Анна\n/admin'].filter(Boolean).join('\n\n');
  }
  async function report(db, todayOnly) {
    const day = dayOf(Date.now()), start = todayOnly ? day : 0;
    const sql = (s,...args) => db.prepare(s).bind(...args);
    const results = await db.batch([
      sql('SELECT count(*) total, count(CASE WHEN first_day=? THEN 1 END) fresh FROM people',day),
      sql("SELECT kind, count(DISTINCT uid) users, count(*) amount, sum(hit) hits FROM events WHERE day>=? GROUP BY kind",start),
      sql("SELECT count(DISTINCT uid) weekly, count(DISTINCT CASE WHEN day=? THEN uid END) daily FROM events WHERE day>=? AND kind!='start'",day,day-6),
      sql("SELECT num, count(*) tries, sum(1-hit) mistakes FROM events WHERE kind='answer' AND day>=? GROUP BY num HAVING sum(1-hit)>0 ORDER BY mistakes DESC,num LIMIT 4",start),
      sql('SELECT first_day d,count(*) c FROM people WHERE first_day>=? GROUP BY first_day',day-6),
      ...[1,7].map(n=>sql("SELECT count(*) total, count(CASE WHEN EXISTS(SELECT 1 FROM events e WHERE e.uid=p.uid AND e.day=p.open_day+? AND kind!='start') THEN 1 END) back FROM people p WHERE p.open_day+?<?",n,n,day))
    ]);
    const [[p],rows,[a],errors,growth,...returns] = results.map(r=>r.results);
    const row = k => rows.find(r=>r.kind===k) || {users:0,amount:0,hits:0};
    const top = rows.filter(r=>Object.hasOwn(features,r.kind)).sort((x,y)=>y.users-x.users).slice(0,5);
    const lines = [todayOnly?'Сегодня · '+stamp(Date.now()).slice(0,10)+' · МСК':'Arsinus · с начала учёта · МСК',
      'Всего пользователей  '+p.total+'   ·   новых сегодня  '+p.fresh,
      'Активны в приложении сегодня  '+a.daily+'   ·   за 7 дней  '+a.weekly,'',
      'Люди по действиям'+(todayOnly?' за сегодня':''),
      'Нажали /start  '+row('start').users,'Открыли приложение  '+row('open').users,
      'Проверили задачу  '+row('answer').users,'Сдали пробник  '+row('paper').users,'',
      'Проверок задач  '+row('answer').amount+'   ·   верно  '+row('answer').hits,
      'Сдано пробников  '+row('paper').amount,
      'Частые ошибки · ошибок / попыток',errors.map(e=>'№'+e.num+'   '+e.mistakes+'/'+e.tries).join('     ')||'Пока нет ошибок',
      '', 'Разделы · уникальные ученики',top.map(r=>features[r.kind]+'  '+r.users).join('\n')||'Пока нет данных'];
    if (!todayOnly) {
      const max = Math.max(1,...growth.map(r=>r.c));
      lines.push('','Новые за 7 дней');
      for (let d=day-6; d<=day; d++) {
        const c = growth.find(r=>r.d===d)?.c || 0;
        lines.push(stamp(d*86400000).slice(5,10).split('-').reverse().join('.')+'  '+(c?'▰'.repeat(Math.ceil(10*c/max)):'·')+'  '+c);
      }
      lines.push('','Возврат после первого открытия · полные дни');
      returns.forEach(([r],i)=>lines.push((i?'На 7-й день':'На следующий день')+'  '+(r.total?Math.round(100*r.back/r.total)+'% ('+r.back+'/'+r.total+')':'пока нет данных')));
    }
    return lines.concat('','Без владельца и отключивших аналитику.','/admin   /users   '+(todayOnly?'/stats':'/today')).join('\n');
  }
  async function command(env,m) {
    const uid = String(m?.from?.id||'');
    if (!uid || m?.chat?.type!=='private' || String(m.chat.id)!==uid || m.from.is_bot || typeof m.text!=='string') return false;
    const [cmd,...args] = m.text.trim().split(/\s+/);
    const db = env.ANALYTICS;
    const send = text => tg(env,'sendMessage',{chat_id:m.chat.id,text,protect_content:true,link_preview_options:{is_disabled:true}});
    if (cmd==='/myid') { await send('Твой Telegram ID — '+uid); return true; }
    if (cmd==='/privacy') { await send(privacy+'\n\nРасписание и учёт оплат в группе хранятся отдельно. Выйти из группы и удалить карточку ученика — /stoplessons.'); return true; }
    const personal = ['/stopstats','/allowstats'].includes(cmd);
    if (!personal && (!['/admin','/stats','/users','/today'].includes(cmd) || uid!==owner(env))) return false;
    if (!enabled(env)) { await send('Статистика не подключена.'); return true; }
    let text;
    try {
      await init(db);
      if (cmd==='/stopstats') {
        await db.batch([db.prepare('INSERT OR IGNORE INTO excluded(uid) VALUES(?)').bind(uid),
          db.prepare('DELETE FROM events WHERE uid=?').bind(uid),db.prepare('DELETE FROM people WHERE uid=?').bind(uid)]);
        await SCHOOL.unshare(db,uid);
        text='Статистика удалена и отключена. Осталась только отметка об отказе. Твой прогресс в тренажёре сохранён. Вернуть участие → /allowstats';
      } else if (cmd==='/allowstats') {
        await db.prepare('DELETE FROM excluded WHERE uid=?').bind(uid).run();
        text='Участие в статистике включено. /privacy';
      } else if (cmd==='/users') text=await users(db,args.join(' '));
      else if (cmd==='/admin') text='Arsinus · кабинет владельца\n\n/today — как проходит день\n/stats — рост, ошибки и возвраты\n/users — последние активные\n/users Анна — поиск по имени, @нику или ID\n\nВремя по Москве. Один человек считается один раз в каждом действии. Учитываются первые проверки в тренажёре, самопроверка на полный балл считается верной. Сдачи пробников считаются отдельно.';
      else text=await report(db,cmd==='/today');
    } catch { text='Статистика временно недоступна. Повтори команду позже.'; }
    if(cmd==='/admin')await tg(env,'sendMessage',{chat_id:m.chat.id,text:text+'\n\n/teacher — группы и занятия\n/access — доступ и список ожидания',protect_content:true,...SCHOOL.button(env)});
    else await send(text);
    return true;
  }
  return {command,collect,record,enabled,init};
})();

// Classroom. Times are integer minutes since epoch, calendars use UTC+3.
const SCHOOL = (() => {
  const MSK=180, DAY=1440, now=()=>Math.floor(Date.now()/60000);
  const hhmm=m=>new Date((m+MSK)*60000).toISOString().slice(11,16);
  const date=m=>new Date((m+MSK)*60000).toISOString().slice(0,10).split('-').reverse().join('.');
  const ready=new WeakMap();
  const schema=[
    'CREATE TABLE IF NOT EXISTS classes(id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT NOT NULL, active INTEGER NOT NULL, rules TEXT NOT NULL)',
    "CREATE TABLE IF NOT EXISTS pupils(uid TEXT PRIMARY KEY, name TEXT, handle TEXT, gid TEXT DEFAULT '', consent INTEGER DEFAULT 0, amount REAL DEFAULT 0, base INTEGER DEFAULT 0, discount INTEGER DEFAULT 0, unit TEXT DEFAULT 'rub', mode TEXT DEFAULT 'once', paid INTEGER DEFAULT 0, balance INTEGER DEFAULT 0, period TEXT DEFAULT '', joined INTEGER NOT NULL)",
    'CREATE TABLE IF NOT EXISTS exceptions(gid TEXT, original INTEGER, moved INTEGER, duration INTEGER, PRIMARY KEY(gid,original))',
    'CREATE TABLE IF NOT EXISTS notices(token TEXT PRIMARY KEY, uid TEXT, gid TEXT, kind TEXT, at INTEGER, status TEXT)',
    'CREATE INDEX IF NOT EXISTS notice_time ON notices(at DESC)',
    'CREATE TABLE IF NOT EXISTS invitations(uid TEXT PRIMARY KEY, gid TEXT)',
    'CREATE TABLE IF NOT EXISTS early_access(uid TEXT PRIMARY KEY)',
    'CREATE VIEW IF NOT EXISTS arsinus_students AS SELECT uid FROM early_access UNION SELECT p.uid FROM pupils p JOIN classes c ON c.id=p.gid',
    'CREATE TABLE IF NOT EXISTS student_links(uid TEXT PRIMARY KEY, personal TEXT UNIQUE NOT NULL, friend TEXT UNIQUE NOT NULL)',
    'CREATE TABLE IF NOT EXISTS guest_access(uid TEXT PRIMARY KEY, host TEXT NOT NULL)',
    'CREATE INDEX IF NOT EXISTS by_host ON guest_access(host)',
    'CREATE TABLE IF NOT EXISTS launch_queue(uid TEXT PRIMARY KEY, state TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS launch_state(id INTEGER PRIMARY KEY, opened INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS access_requests(uid TEXT PRIMARY KEY, name TEXT, handle TEXT, token TEXT UNIQUE, at INTEGER, state TEXT)',
    'CREATE TABLE IF NOT EXISTS request_alert(id INTEGER PRIMARY KEY, at INTEGER)',
  ];
  async function init(db){
    if(!ready.has(db))ready.set(db,db.batch(schema.map(s=>db.prepare(s))).catch(e=>{ready.delete(db);throw e}));
    await ready.get(db);
  }
  const query=(db,s,...args)=>args.length?db.prepare(s).bind(...args):db.prepare(s);
  const all=async(db,s,...args)=>(await query(db,s,...args).all()).results;
  const one=async(...args)=>(await all(...args))[0];
  const run=(db,s,...args)=>query(db,s,...args).run();
  const clean=(s,n)=>String(s||'').replace(/[\p{C}\s]+/gu,' ').trim().slice(0,n);
  const privateChat=m=>m?.chat?.type==='private' && m.from?.id && !m.from.is_bot && m.from.id===m.chat.id;
  const studentInfo='Уроки с Арсением\n\nПо команде /joinlessons ты разрешаешь передать преподавателю имя, @ник и ID для группы и получать в личке напоминания за 30 минут, задания, объявления и сообщения об оплате. Преподаватель ведёт учёт занятий и оплат. Доступ к результатам включается отдельно.\n\n/joinlessons — подать заявку\n/lessons — расписание\n/shareprogress — показать статистику заданий и пробников за последние 30 дней\n/hideprogress — скрыть её\n/stoplessons — выйти и удалить карточку ученика';
  async function command(env,m){
    if(!privateChat(m)||!REPORTS.enabled(env)||typeof m.text!=='string')return false;
    const cmd=m.text.trim().split(/\s+/)[0],uid=String(m.from.id),db=env.ANALYTICS;
    if(!['/lessons','/joinlessons','/stoplessons','/shareprogress','/hideprogress','/teacher'].includes(cmd))return false;
    if(cmd==='/teacher' && uid!==String(env.ADMIN_ID))return false;
    let text=studentInfo;
    try{
      await init(db);
      if(cmd==='/teacher')text='Кабинет преподавателя · МСК\nГруппы, расписание, оплаты и задания.';
      else if(cmd==='/stoplessons'){
        await remove(db,uid);
        text='Напоминания выключены. Карточка ученика удалена. Проверить доступ к тренажёру — /start.';
      }else if(cmd==='/joinlessons'){
        const invite=await one(db,'SELECT gid FROM invitations WHERE uid=?',uid);
        await run(db,"INSERT OR IGNORE INTO pupils(uid,name,handle,gid,joined) VALUES(?,?,?,?,?)",uid,clean(m.from.first_name,48),clean(m.from.username,32),invite?.gid||'',now());
        await run(db,'DELETE FROM invitations WHERE uid=?',uid);
        text='Заявка принята. Когда преподаватель добавит тебя в группу, отправь /start для входа. Расписание — /lessons. Отключить — /stoplessons.';
      }else{
        const p=await one(db,'SELECT p.*,c.title,c.rules,c.active FROM pupils p LEFT JOIN classes c ON c.id=p.gid WHERE uid=?',uid);
        if(p && cmd!=='/lessons'){
          const share=cmd==='/shareprogress';
          await run(db,'UPDATE pupils SET consent=? WHERE uid=?',Number(share),uid);
          text=share?'Преподавателю доступна сводка за 30 дней, если включена статистика. Отключить — /hideprogress.':'Сводка скрыта.';
        }else if(p?.title){
          const exceptions=await all(db,'SELECT * FROM exceptions WHERE gid=?',p.gid);
          const next=slots({...p,id:p.gid},exceptions,now(),now()+14*DAY).slice(0,4);
          text=p.title+' · МСК\n'+(next.map(s=>date(s.time)+' · '+hhmm(s.time)+'–'+hhmm(s.time+s.duration)).join('\n')||'На ближайшие две недели занятий нет.')+
            (p.active?'':'\nНапоминания приостановлены.')+'\n\n'+studentInfo;
        }else if(p) text='Заявка у преподавателя.\n\n'+studentInfo;
      }
    }catch{text='Пока не удалось обновить данные. Повтори команду позже.'}
    await tg(env,'sendMessage',{chat_id:m.chat.id,text,protect_content:true,...(cmd==='/teacher'?button(env):{})});
    return true;
  }
  function button(env,access=false){
    const base=new URL(env.APP_URL);
    if(!base.pathname.endsWith('/')&&!base.pathname.endsWith('.html'))base.pathname+='/';
    return {reply_markup:{inline_keyboard:[[{text:access?'Посмотреть заявки':'Группы и занятия',web_app:{url:new URL(access?'teacher.html?requests=1':'teacher.html',base).href}}]]}};
  }
  async function remove(db,uid){
    await db.batch([...['invitations','pupils','notices'].map(table=>db.prepare('DELETE FROM '+table+' WHERE uid=?').bind(uid)),...dropLinks(db,uid)]);
  }
  function slots(g,exceptions,from,to){
    const changes=exceptions.filter(x=>x.gid===g.id),rules=JSON.parse(g.rules),out=[];
    for(let i=Math.floor((from+MSK)/DAY);i<=Math.floor((to+MSK)/DAY);i++){
      for(const [dow,start,duration] of rules){
        const time=i*DAY+start-MSK;
        if((i+4)%7===dow && time>=from && time<=to && !changes.some(x=>x.original===time))out.push({gid:g.id,original:time,time,duration});
      }
    }
    for(const x of changes)if(x.moved>0 && x.moved>=from && x.moved<=to)out.push({gid:g.id,original:x.original,time:x.moved,duration:x.duration});
    return out.sort((a,b)=>a.time-b.time);
  }
  // One atomic claim per recipient. An ambiguous timeout never causes an automatic duplicate.
  async function deliver(env,uid,gid,token,kind,text,markup){
    const db=env.ANALYTICS;
    const claimed=await one(db,"INSERT OR IGNORE INTO notices(token,uid,gid,kind,at,status) SELECT ?,uid,gid,?,?,'pending' FROM pupils WHERE uid=? AND gid=? AND gid<>'' RETURNING token",token,kind,now(),uid,gid);
    if(!claimed)return 'skipped';
    let status='unknown';
    try{
      const r=await tg(env,'sendMessage',{chat_id:uid,text:text+'\n\n/stoplessons — отключить сообщения',protect_content:true,link_preview_options:{is_disabled:true},...markup});
      status=r.ok?'sent':'failed';
    }catch{}
    await run(db,'UPDATE notices SET status=? WHERE token=?',status,token);
    return status;
  }
  async function tick(env){
    if(!REPORTS.enabled(env))return;
    const db=env.ANALYTICS,at=now();
    await init(db);
    const groups=await all(db,'SELECT * FROM classes WHERE active=1');
    const changes=await all(db,'SELECT * FROM exceptions WHERE original>=? OR moved>=?',at,at);
    for(const g of groups){
      for(const s of slots(g,changes,at+26,at+30)){
        const key='lesson:'+g.id+':'+s.time+':';
        const recipients=await all(db,'SELECT uid FROM pupils WHERE gid=? AND NOT EXISTS(SELECT 1 FROM notices WHERE token=?||pupils.uid) LIMIT 12',g.id,key);
        const body='Занятие через '+(s.time-at)+' мин · '+g.title+'\n\n'+date(s.time)+' с '+hhmm(s.time)+' до '+hhmm(s.time+s.duration)+' МСК.\nПодготовь тетрадь и вопросы по домашней работе.';
        const markup=g.url?{reply_markup:{inline_keyboard:[[{text:'Подключиться к уроку',url:g.url}]]}}:{};
        for(const p of recipients)await deliver(env,p.uid,g.id,key+p.uid,'Урок',body,markup);
      }
    }
    if(at%DAY===0)await run(db,'DELETE FROM notices WHERE at<?',at-90*DAY);
  }
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  function validLink(s){try{const u=new URL(s);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password}catch{return false}}
  function validRules(rules){
    return Array.isArray(rules)&&rules.length>0&&rules.length<=10&&rules.every((r,i)=>
      Array.isArray(r)&&r.length===3&&int(r[0],0,6)&&int(r[1],0,1439)&&int(r[2],5,300)&&r[1]+r[2]<=1440&&
      rules.every((q,j)=>i===j||q[0]!==r[0]||q[1]+q[2]<=r[1]||r[1]+r[2]<=q[1]));
  }
  async function overview(db){
    const t=now();
    const [groups,changes,pupils,log,progress,invites,requests,personal,waiting]=(await db.batch([
      db.prepare('SELECT * FROM classes ORDER BY title'),
      db.prepare('SELECT * FROM exceptions WHERE original>=? OR moved>=?').bind(t,t),
      db.prepare('SELECT * FROM pupils ORDER BY name,uid'),
      db.prepare('SELECT n.*,p.name FROM notices n JOIN pupils p ON p.uid=n.uid ORDER BY n.at DESC,n.rowid DESC LIMIT 50'),
      db.prepare("SELECT e.uid,count(CASE WHEN kind='answer' THEN 1 END) attempts,sum(hit) hits,count(CASE WHEN kind='paper' THEN 1 END) papers FROM events e JOIN pupils p ON p.uid=e.uid WHERE p.consent=1 AND p.gid<>'' AND day>=? GROUP BY e.uid").bind(Math.floor((t+MSK)/DAY)-29),
      db.prepare('SELECT i.*,p.name,p.handle FROM invitations i JOIN people p ON p.uid=i.uid'),
      db.prepare("SELECT uid,name,handle,token,at FROM access_requests WHERE state='pending' ORDER BY at,uid LIMIT 100"),
      db.prepare('SELECT a.uid,coalesce(r.name,p.name) name,coalesce(r.handle,p.handle) handle FROM early_access a LEFT JOIN access_requests r ON a.uid=r.uid LEFT JOIN people p ON p.uid=a.uid ORDER BY name,a.uid'),
      db.prepare("SELECT count(*) n FROM launch_queue WHERE state='waiting'")
    ])).map(r=>r.results);
    const lessons=groups.flatMap(g=>slots(g,changes,t,t+28*DAY)).sort((a,b)=>a.time-b.time);
    return {groups,lessons,pupils,log,progress,invites,requests,personal,waiting:waiting[0].n};
  }
  function message(env,g,p,b){
    if(b.type==='payment'){
      if(!p || p.paid || !p.amount || !p.period)return null;
      const units={once:'занятие',week:'неделю',month:'месяц',pack:'абонемент'};
      return {kind:'Оплата',text:'Напоминание об оплате · '+g.title+'\n\nЗа '+units[p.mode]+' · '+p.period+(p.discount?'\nЦена — '+p.base.toLocaleString('ru-RU')+' ₽. Скидка — '+p.discount+(p.unit==='pct'?'%':' ₽')+'.':'')+'\nК оплате — '+p.amount.toLocaleString('ru-RU',{minimumFractionDigits:Number.isInteger(p.amount)?0:2})+' ₽.\n\nЕсли уже оплатили, спасибо! Сообщите об этом преподавателю.'};
    }
    const note=String(b.note||'').trim();
    if(note.length>700)return null;
    if(b.type==='task'&&int(b.n,1,19)&&int(b.index,1,3)){
      const url=new URL(env.APP_URL);url.searchParams.set('arsTask',b.n+'-'+b.index);
      return {kind:'Домашнее задание',text:'Домашнее задание · '+g.title+'\n№'+b.n+' · задача '+b.index+(note?'\n\n'+note:''),
        markup:{reply_markup:{inline_keyboard:[[{text:'Открыть задачу',web_app:{url:url.href}}]]}}};
    }
    if(b.type==='note'&&note)return {kind:'Объявление',text:g.title+'\n\n'+note};
  }
  async function api(env,user,b){
    if(!REPORTS.enabled(env)||String(user.id)!==String(env.ADMIN_ID)||Date.now()/1000-Number(new URLSearchParams(b.initData).get('auth_date'))>3600)
      return json({error:'Открой кабинет заново через /teacher с аккаунта владельца.'},403);
    const db=env.ANALYTICS,uid=String(b.uid||''),gid=String(b.gid||''),action=b.action;
    const fail=(error='Проверь поля и обнови кабинет.')=>json({error},400);
    try{
      await REPORTS.init(db);await init(db);
      if(action==='view')return json({...await overview(db),publicAccess:await opened(env)});
      if(action==='admitMany'){
        const ids=[...new Set(String(b.ids||'').trim().split(/[\s,;]+/).filter(Boolean))];
        if(!ids.length||ids.length>100||ids.some(i=>!/^[1-9]\d{0,15}$/.test(i)||!Number.isSafeInteger(+i)||i===String(env.ADMIN_ID)))
          return fail('Укажи от 1 до 100 числовых Telegram ID учеников без своего ID. Список не изменён.');
        const list=JSON.stringify(ids);
        const [added]=await db.batch([
          query(db,'INSERT OR IGNORE INTO early_access(uid) SELECT value FROM json_each(?) WHERE value NOT IN (SELECT uid FROM arsinus_students) RETURNING uid',list),
          query(db,"UPDATE access_requests SET state='allowed' WHERE state='pending' AND uid IN (SELECT value FROM json_each(?))",list)]);
        return json({ok:true,added:added.results.length,total:ids.length});
      }
      if(action==='personal'){
        const link=await links(env,uid);
        if(!link)return fail('Ученик не найден. Обнови список.');
        return json({url:'https://t.me/arsmath_bot?start=p'+link.personal});
      }
      if(action==='review'){
        if(!['allow','decline'].includes(b.decision)||!/^[1-9]\d{0,15}$/.test(uid)||typeof b.token!=='string')return fail();
        const accept=b.decision==='allow';
        const ops=[];
        if(accept)ops.push(query(db,"INSERT OR IGNORE INTO early_access(uid) SELECT uid FROM access_requests WHERE uid=? AND token=? AND state='pending'",uid,b.token));
        ops.push(query(db,"UPDATE access_requests SET state=?,at=? WHERE uid=? AND token=? AND state='pending' RETURNING uid",accept?'allowed':'declined',now(),uid,b.token));
        const result=await db.batch(ops);
        if(!result.at(-1).results.length)return fail('Эта заявка уже закрыта. Обнови список.');
        if(!accept)return json({ok:true});
        let notified=false;
        try{notified=!!(await tg(env,'sendMessage',{chat_id:uid,text:'Арсений подтвердил заявку. Можно начинать тренировку!',reply_markup:{inline_keyboard:[[{text:'Открыть тренажёр',web_app:{url:env.APP_URL}}]]}})).ok}catch{}
        return json({ok:true,notified});
      }
      if(action==='revokeAccess'&&uid){
        await revoke(db,uid);
        return json({ok:true,stillAllowed:await allowed(env,uid)});
      }
      const g=gid?await one(db,'SELECT * FROM classes WHERE id=?',gid):null;
      const p=uid?await one(db,'SELECT * FROM pupils WHERE uid=?',uid):null;
      if(action==='group'){
        const title=clean(b.title,60),url=String(b.url||'').trim(),id=g?.id||crypto.randomUUID();
        if((gid&&!g)||!title||!validRules(b.rules)||typeof b.active!=='boolean')return fail('Проверь название и время. Уроки не должны пересекаться.');
        if(url && (url.length>800||!/^https:\/\/[^/\s]+/i.test(url)||!validLink(url)))return fail('Нужна полная ссылка https://');
        await run(db,'INSERT INTO classes VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,url=excluded.url,active=excluded.active,rules=excluded.rules',id,title,url,Number(b.active),JSON.stringify(b.rules));
        return json({ok:true,id});
      }else if(action==='change'&&g){
        if(!int(b.original,1,99999999)||!int(b.moved,0,99999999)||!int(b.duration,5,300))return fail();
        const t=now(),changes=await all(db,'SELECT * FROM exceptions WHERE gid=?',gid);
        const plan=slots(g,changes,t,t+28*DAY);
        if(!plan.some(s=>s.original===b.original))return fail('Это занятие уже изменилось.');
        if(b.moved && (b.moved<=t || b.moved>t+28*DAY || (b.moved+MSK)%DAY+b.duration>DAY ||
          plan.some(s=>s.original!==b.original&&s.time<b.moved+b.duration&&s.time+s.duration>b.moved)))return fail('Выбери свободное время в следующие 28 дней.');
        await run(db,'INSERT OR REPLACE INTO exceptions VALUES(?,?,?,?)',gid,b.original,b.moved,b.duration);
      }else if(action==='invite'&&g&&!p){
        if(!await one(db,'SELECT uid FROM people WHERE uid=?',uid))return fail('Нужен ID ученика из /users. Можно также попросить его отправить /lessons.');
        await run(db,'INSERT OR REPLACE INTO invitations VALUES(?,?)',uid,gid);
      }else if(action==='remove'&&uid){
        await remove(db,uid);
      }else if(action==='enroll'&&p&&g){
        await db.batch([query(db,'UPDATE pupils SET gid=? WHERE uid=?',gid,uid),
          query(db,'DELETE FROM invitations WHERE uid=?',uid),
          query(db,"DELETE FROM access_requests WHERE uid=? AND state='pending'",uid)]);
      }else if(action==='billing'&&p&&g&&p.gid===gid){
        const amount=finalAmount(b.base,b.discount,b.unit);
        if(amount===null||!int(b.balance,0,500)||!['once','week','month','pack'].includes(b.mode)||typeof b.paid!=='boolean')return fail('Проверь цену, скидку и остаток занятий.');
        await run(db,'UPDATE pupils SET mode=?,base=?,discount=?,unit=?,amount=?,balance=?,paid=?,period=? WHERE uid=? AND gid=?',b.mode,b.base,b.discount,b.unit,amount,b.balance,Number(b.paid),clean(b.period,60),uid,gid);
      }else if(['preview','send'].includes(action)&&g){
        const msg=message(env,g,p,b);
        if(!msg || (uid&&p?.gid!==gid))return fail('Укажи ученика, сумму и период. Оплаченные занятия напоминаний не требуют.');
        const people=uid?[p]:await all(db,'SELECT uid,name,handle FROM pupils WHERE gid=? ORDER BY uid',gid);
        if(!people.length||people.length>12)return fail('Выбери от 1 до 12 учеников за раз.');
        const targets=people.map(x=>[x.uid,x.name,x.handle]);
        const expires=action==='preview'?now()+5:b.expires;
        const proof=hex(await hmac(env.BOT_TOKEN,'school:'+JSON.stringify([gid,targets,msg,expires])));
        if(action==='preview')return json({text:msg.text,targets,expires,proof});
        if(!int(expires,now(),now()+5)||proof!==b.proof)return fail('Данные изменились. Проверь сообщение ещё раз.');
        const result=[];
        for(const [id] of targets){
          const status=await deliver(env,id,gid,'manual:'+proof+':'+id,msg.kind,msg.text,msg.markup||{});
          result.push(status);
        }
        return json({result});
      }else return fail();
      return json({ok:true});
    }catch{return json({error:'Не удалось завершить операцию. Обнови кабинет и проверь журнал.'},503)}
  }
  async function unshare(db,uid){await init(db);await run(db,'UPDATE pupils SET consent=0 WHERE uid=?',uid)}
  async function opened(env){
    if(env.ACCESS_MODE==='public')return true;
    if(!REPORTS.enabled(env))return false;
    await init(env.ANALYTICS);
    return !!(await one(env.ANALYTICS,'SELECT id FROM launch_state WHERE id=1 AND opened=1'));
  }
  async function role(env,uid,checkPro=true){
    const live=await opened(env);
    if(live&&!checkPro)return 'public';
    if(uid && uid===String(env.ADMIN_ID))return live?'public':'owner';
    if(!uid||!REPORTS.enabled(env))return live?'public':'';
    const db=env.ANALYTICS;
    await init(db);
    if(await one(db,'SELECT uid FROM arsinus_students WHERE uid=?',uid))return live?'student-pro':'student';
    if(live)return 'public';
    return await one(db,'SELECT g.uid FROM guest_access g JOIN arsinus_students s ON s.uid=g.host WHERE g.uid=?',uid)?'guest':'';
  }
  async function allowed(env,uid){
    return !!(uid&&uid===String(env.ADMIN_ID)||await role(env,uid,false));
  }
  async function links(env,uid){
    if(!REPORTS.enabled(env))return;
    const db=env.ANALYTICS,token=()=>crypto.randomUUID().replaceAll('-','');
    await init(db);
    const [,row]=await db.batch([
      query(db,'INSERT OR IGNORE INTO student_links SELECT uid,?,? FROM arsinus_students WHERE uid=?',token(),token(),uid),
      query(db,'SELECT personal,friend FROM student_links WHERE uid=?',uid)]);
    return row.results[0];
  }
  function dropLinks(db,uid){
    return [query(db,'DELETE FROM student_links WHERE uid=? AND uid NOT IN (SELECT uid FROM arsinus_students)',uid),
      query(db,'DELETE FROM guest_access WHERE host=? AND host NOT IN (SELECT uid FROM arsinus_students)',uid)];
  }
  async function revoke(db,uid){
    await db.batch([query(db,'DELETE FROM early_access WHERE uid=?',uid),
      query(db,"DELETE FROM access_requests WHERE uid=? AND state='allowed'",uid),...dropLinks(db,uid)]);
  }
  async function entrance(env,user,action){
    const db=env.ANALYTICS,uid=String(user.id);
    if(await allowed(env,uid))return {allowed:true};
    if(!REPORTS.enabled(env))throw Error('offline');
    const t=now();
    if(action==='request'){
      const request=await one(db,"INSERT INTO access_requests(uid,name,handle,token,at,state) VALUES(?,?,?,?,?,'pending') ON CONFLICT(uid) DO UPDATE SET name=excluded.name,handle=excluded.handle,token=excluded.token,at=excluded.at,state='pending' WHERE access_requests.state='declined' AND access_requests.at<=? RETURNING uid",
        uid,clean([user.first_name,user.last_name].filter(Boolean).join(' '),60),clean(user.username,32),crypto.randomUUID(),t,t-1440);
      // Alert the owner only once per burst, even if a Telegram update is retried.
      if(request&&await one(db,'INSERT INTO request_alert VALUES(1,?) ON CONFLICT(id) DO UPDATE SET at=excluded.at WHERE request_alert.at<=? RETURNING id',t,t-5)){
        await tg(env,'sendMessage',{chat_id:env.ADMIN_ID,text:'Новая заявка в Арсинус. Проверь ученика перед выдачей доступа.',protect_content:true,...button(env,true)}).catch(()=>{});
      }
    }else if(action==='cancel'){
      await run(db,"DELETE FROM access_requests WHERE uid=? AND state='pending'",uid);
    }else if(action==='notify'){
      await run(db,"INSERT OR IGNORE INTO launch_queue(uid,state) SELECT ?,'waiting' WHERE NOT EXISTS(SELECT 1 FROM launch_state WHERE opened=1)",uid);
    }else if(action==='unnotify'){
      await run(db,'DELETE FROM launch_queue WHERE uid=?',uid);
    }
    const row=await one(db,"SELECT (SELECT count(*) FROM launch_queue WHERE uid=? AND state='waiting') waiting,(SELECT state FROM access_requests WHERE uid=? AND (state='pending' OR at>?)) state",uid,uid,t-1440);
    return {waiting:!!row.waiting,state:row.state||''};
  }
  async function accessCommand(env,m,update){
    const raw=typeof m?.text==='string'?m.text.trim():'';
    const ask='Я ученик · Запросить доступ',bell='Уведомить о запуске';
    const shortcut=raw===ask||raw===bell;
    const [cmd,arg]=(raw===ask?'/request':raw===bell?'/notify':raw.replace(/^\/start@arsmath_bot\b/i,'/start')).split(/\s+/);
    const start=cmd?.toLowerCase()==='/start';
    if(!start && !['/access','/admit','/revoke','/openall','/notify','/unnotify','/request','/cancelrequest'].includes(cmd))return false;
    if(!privateChat(m))return true;
    const uid=String(m.from.id),db=env.ANALYTICS,owner=uid===String(env.ADMIN_ID);
    const send=(text,extra={})=>tg(env,'sendMessage',{chat_id:m.chat.id,text,protect_content:true,...(shortcut?{reply_markup:{remove_keyboard:true}}:{}),...extra});
    const notify=cmd==='/notify'||(start&&arg==='notify');
    if(!start&&!notify&&!['/unnotify','/request','/cancelrequest'].includes(cmd)&&!owner)return true;
    try{
      if(start&&/^[pf][a-f0-9]{32}$/.test(arg||'')&&REPORTS.enabled(env)){
        await init(db);
        const code=arg.slice(1);
        if(arg[0]==='p'){
          if(!await one(db,'SELECT uid FROM student_links WHERE personal=? AND uid=?',code,uid)){
            await send('Личная ссылка привязана к аккаунту ученика. Попроси ссылку для друзей или нажми /start.');
            return true;
          }
        }else{
          const host=await one(db,'SELECT l.uid FROM student_links l JOIN arsinus_students s ON s.uid=l.uid WHERE l.friend=?',code);
          if(host&&host.uid!==uid&&!owner){
            if(!await opened(env)){
              const [grant]=await db.batch([
                query(db,'INSERT OR IGNORE INTO guest_access(uid,host) SELECT ?,uid FROM student_links WHERE friend=? AND ? NOT IN (SELECT uid FROM arsinus_students) RETURNING uid',uid,code,uid),
                query(db,"DELETE FROM access_requests WHERE state='pending' AND uid=? AND uid IN (SELECT uid FROM guest_access)",uid)]);
              if(!grant.results.length&& !await allowed(env,uid))return true;
              if(!grant.results.length)return false;
            }
            return {referral:'i'+host.uid+'z'+await tag(env,'i'+host.uid)};
          }
        }
      }
      if(start&&!notify && await allowed(env,uid))return false;
      if(!REPORTS.enabled(env))throw Error('offline');
      await init(db);
      if(cmd==='/unnotify'){
        await run(db,'DELETE FROM launch_queue WHERE uid=?',uid);
        await send('Уведомление об открытии отключено.');
      }else if(notify){
        if(await opened(env))await send('Арсинус уже открыт! Войти — /start.');
        else{
          await run(db,"INSERT OR IGNORE INTO launch_queue(uid,state) SELECT ?,'waiting' WHERE NOT EXISTS(SELECT 1 FROM launch_state WHERE opened=1)",uid);
          await send(await opened(env)?'Арсинус уже открыт! Войти — /start.':'Напишу один раз, когда Арсинус откроется для всех. Отменить — /unnotify.');
        }
      }else if(cmd==='/request'||cmd==='/cancelrequest'){
        const state=await entrance(env,m.from,cmd.slice(1)==='request'?'request':'cancel');
        await send(state.allowed?'У тебя уже есть доступ. Войти — /start.':state.state==='pending'?'Заявка у Арсения. Когда он подтвердит доступ, здесь появится кнопка входа.\n\nОтменить — /cancelrequest.':state.state==='declined'?'Заявка отклонена. Если это ошибка, напиши Арсению.':'Заявка отменена.');
      }else if(start){
        await REPORTS.record(env,m.from,[{id:'start-'+update,kind:'start'}]).catch(()=>{});
        const current=await entrance(env,m.from,'status');
        const pending=current.state==='pending',declined=current.state==='declined';
        const info=pending?'Арсений уже получил твою заявку. Отменить — /cancelrequest.':declined?'Заявка не подтверждена. Если это ошибка, напиши Арсению.':'Учишься у Арсения? Нажми «Запросить доступ». Арсений увидит твоё имя и профиль Telegram. После подтверждения я пришлю кнопку входа.';
        const buttons=[...(!pending&&!declined?[[{text:ask}]]:[]),...(!current.waiting?[[{text:bell}]]:[])];
        await send('<b>Арсинус скоро откроется</b>\n\nСейчас войти могут ученики Арсения и друзья по их приглашениям.\n\n'+info+(current.waiting?'\n\nУведомление о запуске включено. Отменить — /unnotify.':'')+'\n\n<i>Автор видит активность · /privacy</i>',{parse_mode:'HTML',reply_markup:buttons.length?{keyboard:buttons,resize_keyboard:true,one_time_keyboard:true}:{remove_keyboard:true}});
      }else if(cmd==='/access'){
        const total=await one(db,"SELECT count(*) n FROM launch_queue WHERE state='waiting'");
        const roster=await one(db,'SELECT count(*) n FROM (SELECT uid FROM early_access UNION SELECT p.uid FROM pupils p JOIN classes c ON c.id=p.gid)');
        await send((await opened(env)?'Доступ открыт для всех':'Закрытый доступ · учеников '+roster.n)+'\nЖдут запуска · '+total.n+
          '\n\nПодтверждай заявки в кабинете. Для групп — /teacher.\n/openall — условия открытия для всех',button(env,true));
      }else if(cmd==='/openall'){
        if(await opened(env))await send('Уже открыто для всех.');
        else if(raw!=='/openall ОТКРЫТЬ')await send('Тренажёр откроется для всех. Ученики получат бесплатный PRO, а подписавшиеся — разовое уведомление. Для подтверждения отправь вручную /openall ОТКРЫТЬ');
        else{
          await run(db,'INSERT OR IGNORE INTO launch_state(id,opened) VALUES(1,1)');
          await send('Доступ открыт. У учеников включится PRO при следующем входе. Уведомления подписавшимся отправятся по очереди.');
        }
      }else if(!/^[1-9]\d{0,15}$/.test(arg||'')||!Number.isSafeInteger(Number(arg))||uid===arg){
        await send('Укажи числовой ID ученика после команды. Его можно узнать через /myid.');
      }else if(cmd==='/admit'){
        await db.batch([query(db,'INSERT OR IGNORE INTO early_access(uid) VALUES(?)',arg),query(db,'DELETE FROM access_requests WHERE uid=?',arg)]);
        await send('Личный доступ открыт для '+arg+'. Попроси ученика нажать /start.');
      }else{
        await revoke(db,arg);
        await send('Личный доступ для '+arg+' снят.'+(await allowed(env,arg)?' Вход остаётся доступен через группу или общий запуск.':''));
      }
    }catch{await send('Не удалось проверить доступ. Попробуй ещё раз через минуту.')}
    return true;
  }
  async function notifyLaunch(env){
    if(!REPORTS.enabled(env)||!await opened(env))return;
    const db=env.ANALYTICS;
    await init(db);
    const rows=await all(db,"SELECT uid FROM launch_queue WHERE state='waiting' LIMIT 8");
    for(const {uid} of rows){
      if(!await one(db,"UPDATE launch_queue SET state='sending' WHERE uid=? AND state='waiting' RETURNING uid",uid))continue;
      let ok=false;
      try{ok=(await tg(env,'sendMessage',{chat_id:uid,text:'Арсинус открыт! Начни с короткой тренировки по профильной математике.',reply_markup:{inline_keyboard:[[{text:'Открыть тренажёр',web_app:{url:env.APP_URL}}]]}})).ok}catch{}
      if(ok)await run(db,"DELETE FROM launch_queue WHERE uid=? AND state='sending'",uid);
      else await run(db,"UPDATE launch_queue SET state='failed' WHERE uid=? AND state='sending'",uid);
    }
  }
  return {api,command,tick,button,unshare,allowed,role,links,accessCommand,notifyLaunch,entrance};
})();

// build.py inserts the compressed private page only in the deployable Worker.
function trainingPage(role='public'){
  const packed='%%PRIVATE_APP%%';
  if(packed.startsWith('%'))return json({error:'not built'},503);
  const raw=atob(packed),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')),{
    headers:{...CORS,'Access-Control-Expose-Headers':'X-Arsinus-Role','X-Arsinus-Role':role,'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  });
}

function finalAmount(base,discount,unit){
  if(!Number.isInteger(base)||base<1||base>1000000||!Number.isInteger(discount)||discount<0)return null;
  if(unit==='rub' && discount<=base)return base-discount;
  if(unit==='pct' && discount<=100)return base*(100-discount)/100;
  return null;
}
