/* Arsinus — бесплатный помощник для Telegram-бота на Cloudflare Workers.
   1) POST /            — проверка подписки на канал для мини-приложения.
      Принимает {initData}, проверяет подпись Telegram токеном бота и спрашивает getChatMember.
      Ответ: {member:true|false}.
   2) POST /tg          — вебхук бота: на /start отвечает приветствием и кнопкой «Открыть тренажёр».
   Переменные (Settings → Variables and Secrets):
      BOT_TOKEN       — токен бота от @BotFather (тип Secret)
      CHANNEL         — канал без @, например arsinus_ege (бот должен быть админом канала)
      APP_URL         — адрес мини-приложения, например https://имя.github.io/
      WEBHOOK_SECRET  — любая строка из латиницы и цифр (тип Secret), её же передать в setWebhook */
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
      if (m && m.chat && typeof m.text === 'string' && m.text.startsWith('/start')) {
        const arg = m.text.split(' ')[1] || '';
        const app = env.APP_URL + (/^[A-Za-z0-9_-]{1,64}$/.test(arg) ? '?tgWebAppStartParam=' + arg : '');
        await tg(env, 'sendMessage', {
          chat_id: m.chat.id,
          text: 'Привет! 👋 Это Arsinus — тренажёр ЕГЭ по профильной математике.\n\n• задания 1–19 с решениями и бесконечными аналогами\n• пробники с таймером 3:55\n• 3D-сечения, дуэли с друзьями и сигмы Σ за задания\n\nЖми кнопку и начинай 👇',
          reply_markup: { inline_keyboard: [[{ text: '🚀 Открыть тренажёр', web_app: { url: app } }]] },
        });
      }
      return new Response('ok');
    }
    if (req.method !== 'POST') return new Response('Arsinus check: ok', { headers: CORS });
    // проверка подписки
    const b = await req.json().catch(() => null);
    if (!b) return json({ error: 'bad json' }, 400);
    const user = await verify(String(b.initData || ''), env.BOT_TOKEN);
    if (!user || !user.id) return json({ error: 'bad initData' }, 401);
    const r = await tg(env, 'getChatMember', { chat_id: '@' + String(env.CHANNEL || '').replace(/^@/, ''), user_id: user.id });
    if (!r.ok) return json({ error: r.description || 'telegram error' }, 502);
    const s = r.result.status;
    return json({ member: ['creator', 'administrator', 'member'].includes(s) || (s === 'restricted' && !!r.result.is_member) });
  },
};
