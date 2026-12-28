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
  "privacy": "<i>Автор видит имя, @ник, ID и статистику занятий. Подробнее — /privacy. Удалить и отключить статистику — /stopstats.</i>"
};

export default {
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
      if (await REPORTS.command(env,m)) return new Response('ok');
      // новичок ли это: смотрим до того, как отметить (отмечаем при любом сообщении)
      const fromId = String((m && m.from && m.from.id) || '');
      const fresh = !!fromId && !(await known(env, fromId));
      if (m && m.chat && typeof m.text === 'string' && /^\/start(?:@arsmath_bot)?(?:\s|$)/i.test(m.text)) {
        const arg = m.text.split(/\s+/)[1] || '';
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
    const user = await verify(String(body.initData || ''), env.BOT_TOKEN);
    if (!user || !Number.isSafeInteger(user.id) || user.id<=0) return json({ error: 'bad initData' }, 401);
    const uid = String(user.id);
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
    const {results} = await db.prepare('SELECT uid,name,handle,first_ms,last_ms,open_day FROM people WHERE instr(search,?)>0 ORDER BY last_ms DESC,uid LIMIT 11 OFFSET ?')
      .bind(needle,10*(index-1)).all();
    const lines = results.slice(0,10).map(p => (p.name||'Ученик')+(p.handle?' @'+p.handle:'')+' · '+p.uid+
      '\nВпервые '+stamp(p.first_ms)+'\nПоследняя активность '+stamp(p.last_ms)+(p.open_day==null?' · без входа в приложение':''));
    return ['Пользователи · МСК · стр. '+index, ...lines, !lines.length?'Никого не нашёл.':'',
      results.length>10?'Дальше → /users '+(needle?needle+' ':'')+'#'+(index+1):'',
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
    if (cmd==='/privacy') { await send(privacy); return true; }
    const personal = ['/stopstats','/allowstats'].includes(cmd);
    if (!personal && (!['/admin','/stats','/users','/today'].includes(cmd) || uid!==owner(env))) return false;
    if (!enabled(env)) { await send('Статистика не подключена.'); return true; }
    let text;
    try {
      await init(db);
      if (cmd==='/stopstats') {
        await db.batch([db.prepare('INSERT OR IGNORE INTO excluded(uid) VALUES(?)').bind(uid),
          db.prepare('DELETE FROM events WHERE uid=?').bind(uid),db.prepare('DELETE FROM people WHERE uid=?').bind(uid)]);
        text='Статистика удалена и отключена. Осталась только отметка об отказе. Твой прогресс в тренажёре сохранён. Вернуть участие → /allowstats';
      } else if (cmd==='/allowstats') {
        await db.prepare('DELETE FROM excluded WHERE uid=?').bind(uid).run();
        text='Участие в статистике включено. /privacy';
      } else if (cmd==='/users') text=await users(db,args.join(' '));
      else if (cmd==='/admin') text='Arsinus · кабинет владельца\n\n/today — как проходит день\n/stats — рост, ошибки и возвраты\n/users — последние активные\n/users Анна — поиск по имени, @нику или ID\n\nВремя по Москве. Один человек считается один раз в каждом действии. Учитываются первые проверки в тренажёре, самопроверка на полный балл считается верной. Сдачи пробников считаются отдельно.';
      else text=await report(db,cmd==='/today');
    } catch { text='Статистика временно недоступна. Повтори команду позже.'; }
    await send(text);
    return true;
  }
  return {command,collect,record,enabled};
})();
