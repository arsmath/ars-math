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
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 7 * 86400) return null; // старше недели — не верим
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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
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
      if (req.method !== 'POST' || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const u = await req.json().catch(() => ({}));
      const m = u.message;
      // новичок ли это: смотрим до того, как отметить (отмечаем при любом сообщении)
      const fromId = String((m && m.from && m.from.id) || '');
      const fresh = !!fromId && !(await known(env, fromId));
      if (m && m.chat && typeof m.text === 'string' && m.text.startsWith('/start')) {
        const arg = m.text.split(' ')[1] || '';
        const ok = /^[A-Za-z0-9_-]{1,64}$/.test(arg);
        const app = env.APP_URL + (ok ? '?tgWebAppStartParam=' + arg : '');
        const who = (m.from && m.from.first_name) || 'Друг';
        let text = 'Привет! 👋 Это Arsinus — тренажёр ЕГЭ по профильной математике.\n\n• задания 1–19 с решениями и бесконечными аналогами\n• пробники с таймером 3:55\n• 3D-сечения, дуэли с друзьями и арсики за задания\n\nЖми кнопку и начинай 👇';
        let btn = '🚀 Открыть тренажёр';
        if (ok && arg[0] === 'd') { text = '⚔️ Тебя вызвали на дуэль по ЕГЭ!\n\n5 задач первой части, у вас одинаковые. Больше верных — победа, при равенстве решает время.'; btn = '⚔️ Принять вызов'; }
        const inv = /^i(\d{3,15})(?:z([0-9a-f]{10}))?$/.exec(arg);
        if (inv) {
          const friend = fromId;
          // бонусы только новичку (раньше не писал боту и не открывал приложение) по подписанной ссылке, один раз
          const good = fresh && friend && friend !== inv[1] && await eqTag(env, 'i' + inv[1], inv[2]) && !(await seen(env, 'inv:' + friend, 3600 * 24 * 365));
          text = (good ? '🎁 Тебя позвал друг — при входе получишь +50 арсиков.\n\n' : '👋 Тебя позвал друг.\n\n') + text;
          if (good) {
            await setInviter(env, friend, inv[1]);
            const r = 'r' + friend + 'z' + await tag(env, 'r' + inv[1] + '.' + friend);
            await tg(env, 'sendMessage', {
              chat_id: inv[1],
              text: `🎉 ${who} пришёл в Arsinus по твоей ссылке! Забирай +150 арсиков 👇`,
              reply_markup: { inline_keyboard: [[{ text: '🎁 Забрать +150 арсиков', web_app: { url: env.APP_URL + '?tgWebAppStartParam=' + r } }]] },
            }).catch(() => null);
          }
        }
        await tg(env, 'sendMessage', { chat_id: m.chat.id, text, reply_markup: { inline_keyboard: [[{ text: btn, web_app: { url: app } }]] } });
      }
      return new Response('ok');
    }
    if (req.method !== 'POST') return new Response('Arsinus check: ok', { headers: CORS });
    const body = await req.json().catch(() => null);
    if (!body) return json({ error: 'bad json' }, 400);
    const user = await verify(String(body.initData || ''), env.BOT_TOKEN);
    if (!user || !user.id) return json({ error: 'bad initData' }, 401);
    const uid = String(user.id);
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
