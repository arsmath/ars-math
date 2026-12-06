// Telegram-бот Arsinus: задача дня (та же, что на сайте), задачи по номерам картинкой с формулами,
// проверка ответа с подсказкой «где ошибка», серия дней, напоминания. Работает через long polling — вебхук не нужен.
const fs = require('fs');
const path = require('path');

module.exports = function startBot({ db, token, site, botName, GENS, seededRun, TOPIC, plural, apiBase }) {
  const API = `${apiBase || 'https://api.telegram.org'}/bot${token}`;
  let render = null;
  try { render = require('./render.js').renderTask; } catch (e) { console.error('[tg] картинки отключены:', e.message); }
  const H = new Function(fs.readFileSync(path.join(__dirname, 'src', 'hints.js'), 'utf8') + ';return {mistakeKind, MISTAKE, TOPIC_TIP};')();

  db.exec(`CREATE TABLE IF NOT EXISTS tg_users(chat_id INTEGER PRIMARY KEY, name TEXT, created_at INTEGER NOT NULL,
    hour INTEGER DEFAULT 19, remind INTEGER DEFAULT 1, last_sent TEXT, last_done TEXT, tried_day TEXT,
    streak INTEGER DEFAULT 0, best INTEGER DEFAULT 0, solved INTEGER DEFAULT 0, ok INTEGER DEFAULT 0, cur TEXT, blocked INTEGER DEFAULT 0)`);
  const Q = {
    get: db.prepare('SELECT * FROM tg_users WHERE chat_id=?'),
    add: db.prepare('INSERT OR IGNORE INTO tg_users(chat_id,name,created_at) VALUES(?,?,?)'),
    cur: db.prepare('UPDATE tg_users SET cur=? WHERE chat_id=?'),
    stat: db.prepare('UPDATE tg_users SET solved=solved+1, ok=ok+? WHERE chat_id=?'),
    daily: db.prepare('UPDATE tg_users SET last_done=?, streak=?, best=MAX(best,?) WHERE chat_id=?'),
    tried: db.prepare('UPDATE tg_users SET tried_day=? WHERE chat_id=?'),
    hour: db.prepare('UPDATE tg_users SET hour=?, remind=? WHERE chat_id=?'),
    sent: db.prepare('UPDATE tg_users SET last_sent=? WHERE chat_id=?'),
    blocked: db.prepare('UPDATE tg_users SET blocked=1, remind=0 WHERE chat_id=?'),
    due: db.prepare('SELECT * FROM tg_users WHERE remind=1 AND blocked=0 AND hour=? AND (last_sent IS NULL OR last_sent<>?) AND (last_done IS NULL OR last_done<>?)'),
    count: db.prepare('SELECT COUNT(*) AS n, SUM(remind) AS r FROM tg_users WHERE blocked=0'),
  };
  // день и час по Москве
  const msk = () => new Date(Date.now() + 3 * 3600e3);
  const today = () => msk().toISOString().slice(0, 10);
  const yesterday = () => new Date(Date.now() + 3 * 3600e3 - 864e5).toISOString().slice(0, 10);
  const fmt = (n) => String(+(+n).toFixed(6)).replace('.', ',').replace('-', '−');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/\$([^$]+)\$/g, '$1').replace(/\\[a-z]+/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  const link = (p = '') => `${site}/${p}${p.includes('?') ? '&' : '?'}utm_source=telegram`;

  async function call(method, body) {
    const isForm = body instanceof FormData;
    const r = await fetch(`${API}/${method}`, { method: 'POST', headers: isForm ? {} : { 'Content-Type': 'application/json' }, body: isForm ? body : JSON.stringify(body || {}) });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) { const e = new Error(d.description || 'telegram ' + r.status); e.code = d.error_code; throw e; }
    return d.result;
  }
  const KB = { keyboard: [[{ text: '🎯 Задача дня' }, { text: '🎲 Случайная задача' }], [{ text: '📚 По номеру' }, { text: '📊 Мой прогресс' }], [{ text: '🔔 Напоминания' }, { text: '🌐 Сайт' }]], resize_keyboard: true };
  const send = (chat, text, extra = {}) => call('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });

  // задача дня — та же, что на сайте (то же «зерно» по дате)
  function dailyTask(day) {
    let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const n = h % 13 + 1; const g = seededRun(h, () => GENS.G[n]());
    return { n, type: g.type, q: g.q, a: g.a, s: g.s, svg: g.svg || '', day };
  }
  function randomTask(n) { n = n || 1 + Math.floor(Math.random() * 13); const g = GENS.G[n](); return { n, type: g.type, q: g.q, a: g.a, s: g.s, svg: g.svg || '' }; }

  async function sendTask(chat, t, intro) {
    Q.cur.run(JSON.stringify(t), chat);
    const caption = `${intro ? intro + '\n\n' : ''}<b>Задание ${t.n}</b> · ${esc(TOPIC[t.n])}${t.type ? ' · ' + esc(t.type.toLowerCase()) : ''}\nПришли ответ числом, например <code>2,5</code>`;
    if (render) {
      try {
        const png = await render({ n: t.n, topic: TOPIC[t.n], type: t.type, q: t.q, svg: t.svg }, { title: t.day ? 'Задача дня' : `Задание ${t.n}` });
        const fd = new FormData();
        fd.append('chat_id', String(chat)); fd.append('caption', caption); fd.append('parse_mode', 'HTML');
        fd.append('photo', new Blob([png], { type: 'image/png' }), 'task.png');
        return await call('sendPhoto', fd);
      } catch (e) { if (e.code === 403) throw e; console.error('[tg] render', e.message); }
    }
    return send(chat, `${caption}\n\n${esc(plain(t.q))}${t.svg ? `\n\nУ задачи есть рисунок — <a href="${link('#trainer')}">открой на сайте</a>.` : ''}`);
  }

  async function sendDaily(chat, reminder) {
    const u = Q.get.get(chat), day = today(), t = dailyTask(day);
    if (!reminder && u && u.last_done === day) {
      return send(chat, `✅ Задача дня уже решена! Серия: <b>${u.streak} ${plural(u.streak, 'день', 'дня', 'дней')}</b> 🔥\nНовая будет завтра. А пока — случайная задача?`, { reply_markup: { inline_keyboard: [[{ text: '🎲 Случайная задача', callback_data: 'rnd' }, { text: '📚 По номеру', callback_data: 'nums' }]] } });
    }
    const st = u && u.last_done === yesterday() ? u.streak : 0;
    const intro = reminder ? (st > 0 ? `🔥 Серия ${st} ${plural(st, 'день', 'дня', 'дней')} — не прерывай!` : '🎯 Задача дня готова. 5 минут — и день засчитан!') : `🎯 <b>Задача дня</b> — одна для всех на сайте и в боте.${st ? ` Твоя серия: ${st} 🔥` : ''}`;
    return sendTask(chat, t, intro);
  }

  async function onAnswer(chat, u, text) {
    const cur = u.cur && JSON.parse(u.cur);
    const v = /^-?\d+([.,]\d+)?$/.test(text.replace(/[−–]/g, '-').replace(/\s/g, '')) ? +text.replace(/[−–]/g, '-').replace(',', '.').replace(/\s/g, '') : null;
    if (!cur) return send(chat, 'Сначала возьми задачу: «🎯 Задача дня» или «🎲 Случайная задача».', { reply_markup: KB });
    if (v === null) return send(chat, 'Ответ — это число, например <code>12</code> или <code>-0,25</code>. Попробуй ещё раз.');
    const ok = Math.abs(v - cur.a) < 1e-6 * Math.max(1, Math.abs(cur.a));
    Q.stat.run(ok ? 1 : 0, chat); Q.cur.run(null, chat);
    let extra = '';
    const day = today();
    if (cur.day === day && u.last_done !== day && u.tried_day !== day) {
      if (ok) { const st = (u.last_done === yesterday() ? u.streak : 0) + 1; Q.daily.run(day, st, st, chat); extra = `\n🔥 Задача дня решена! Серия: <b>${st} ${plural(st, 'день', 'дня', 'дней')}</b>`; }
      else { Q.tried.run(day, chat); extra = '\nСерия сегодня не засчитана — разбери решение, завтра новая задача.'; }
    }
    const k = ok ? null : H.mistakeKind(v, cur.a);
    const hint = ok ? '' : (k ? H.MISTAKE[k] : (H.TOPIC_TIP[cur.n] || ''));
    const caption = (ok ? '✅ <b>Верно!</b>' : `❌ Не так. Правильный ответ: <b>${fmt(cur.a)}</b>`) + extra;
    const kb = { inline_keyboard: [[{ text: '🔁 Ещё такую же', callback_data: 'n:' + cur.n }, { text: '🎲 Другую', callback_data: 'rnd' }], [{ text: '📚 Выбрать номер', callback_data: 'nums' }]] };
    if (render) {
      try {
        const png = await render({ n: cur.n, topic: TOPIC[cur.n], type: cur.type, q: cur.q, svg: cur.svg }, { title: ok ? 'Верно!' : 'Разбор', result: { ok, answer: fmt(cur.a), sol: cur.s, hint: hint ? (k ? 'Где ошибка? ' : 'Совет: ') + hint : '' } });
        const fd = new FormData();
        fd.append('chat_id', String(chat)); fd.append('caption', caption); fd.append('parse_mode', 'HTML'); fd.append('reply_markup', JSON.stringify(kb));
        fd.append('photo', new Blob([png], { type: 'image/png' }), 'result.png');
        return await call('sendPhoto', fd);
      } catch (e) { if (e.code === 403) throw e; console.error('[tg] render', e.message); }
    }
    return send(chat, `${caption}${hint ? `\n\n🧭 ${esc(hint)}` : ''}\n\n<b>Решение.</b> ${esc(plain(cur.s))}`, { reply_markup: kb });
  }

  const numsKb = () => ({ inline_keyboard: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].reduce((rows, n, i) => { if (i % 4 === 0) rows.push([]); rows[rows.length - 1].push({ text: `${n} · ${TOPIC[n].split(' ')[0]}`, callback_data: 'n:' + n }); return rows; }, []) });
  const hoursKb = (u) => ({ inline_keyboard: [[7, 8, 9, 15, 16], [17, 18, 19, 20, 21], [22]].map((r) => r.map((h) => ({ text: (u.remind && u.hour === h ? '✅ ' : '') + h + ':00', callback_data: 'h:' + h }))).concat([[{ text: u.remind ? '🔕 Выключить' : 'Сейчас выключены', callback_data: 'h:off' }]]) });

  async function onMessage(m) {
    const chat = m.chat.id; if (m.chat.type !== 'private') return;
    const text = String(m.text || '').trim();
    Q.add.run(chat, [m.from?.first_name, m.from?.last_name].filter(Boolean).join(' ').slice(0, 60), Date.now());
    const u = Q.get.get(chat);
    if (text.startsWith('/start')) {
      await send(chat, `Привет${m.from?.first_name ? ', ' + esc(m.from.first_name) : ''}! Я бот <b>Arsinus</b> — тренажёр ЕГЭ по профильной математике.\n\n• Каждый день — задача дня, та же, что на сайте. Решаешь — растёт серия 🔥\n• Задачи по любому номеру 1–13, каждый раз новые числа\n• Ошибся — подскажу, где именно: знак, проценты, запятая…\n• Напомню о задаче дня в удобное время\n\nОтвет присылай просто числом.`, { reply_markup: KB });
      return sendDaily(chat);
    }
    if (text === '/day' || text === '🎯 Задача дня') return sendDaily(chat);
    if (text === '/random' || text === '🎲 Случайная задача') return sendTask(chat, randomTask());
    if (text === '/num' || text === '📚 По номеру') return send(chat, 'Выбери номер задания:', { reply_markup: numsKb() });
    if (/^\/n\d+$/.test(text)) { const n = +text.slice(2); if (n >= 1 && n <= 13) return sendTask(chat, randomTask(n)); }
    if (text === '/stats' || text === '📊 Мой прогресс') {
      const st = u.last_done === today() || u.last_done === yesterday() ? u.streak : 0;
      return send(chat, `📊 <b>Твой прогресс в боте</b>\nРешено задач: <b>${u.solved}</b>, верно: <b>${u.ok}</b>${u.solved ? ` (${Math.round(u.ok / u.solved * 100)}%)` : ''}\nСерия задачи дня: <b>${st}</b> 🔥 · рекорд: ${u.best}\n\nПробники, 3D-сечения, вторая часть по шагам и подробная статистика — на сайте.`, { reply_markup: { inline_keyboard: [[{ text: '🌐 Открыть arsmath.ru', url: link('#trainer') }]] } });
    }
    if (text === '/remind' || text === '🔔 Напоминания') return send(chat, u.remind ? `🔔 Напоминаю о задаче дня в <b>${u.hour}:00</b> по Москве, если она не решена. Поменять время:` : '🔕 Напоминания выключены. Выбери время (по Москве):', { reply_markup: hoursKb(u) });
    if (text === '/site' || text === '🌐 Сайт') return send(chat, 'Сайт с полным тренажёром, пробниками на 3:55 и 3D-сечениями:', { reply_markup: { inline_keyboard: [[{ text: '🌐 arsmath.ru', url: link() }], [{ text: '🎯 Узнать свой балл за 5 минут', url: link('?quiz=1') }]] } });
    if (text === '/help') return send(chat, 'Команды: /day — задача дня, /random — случайная, /num — по номеру, /stats — прогресс, /remind — напоминания.', { reply_markup: KB });
    return onAnswer(chat, u, text);
  }
  async function onCallback(c) {
    const chat = c.message?.chat?.id, d = String(c.data || ''); if (!chat) return;
    Q.add.run(chat, '', Date.now());
    await call('answerCallbackQuery', { callback_query_id: c.id }).catch(() => {});
    if (d === 'rnd') return sendTask(chat, randomTask());
    if (d === 'nums') return send(chat, 'Выбери номер задания:', { reply_markup: numsKb() });
    if (d.startsWith('n:')) { const n = +d.slice(2); if (n >= 1 && n <= 13) return sendTask(chat, randomTask(n)); }
    if (d.startsWith('h:')) {
      const off = d === 'h:off', h = off ? 19 : Math.min(23, Math.max(0, +d.slice(2)));
      Q.hour.run(h, off ? 0 : 1, chat); const u = Q.get.get(chat);
      await call('editMessageReplyMarkup', { chat_id: chat, message_id: c.message.message_id, reply_markup: hoursKb(u) }).catch(() => {});
      return send(chat, off ? '🔕 Напоминания выключены.' : `🔔 Готово! Напомню в ${h}:00 по Москве, если задача дня не будет решена.`);
    }
  }
  async function handle(upd) {
    try {
      if (upd.message) await onMessage(upd.message);
      else if (upd.callback_query) await onCallback(upd.callback_query);
    } catch (e) {
      const chat = upd.message?.chat?.id || upd.callback_query?.message?.chat?.id;
      if (e.code === 403 && chat) Q.blocked.run(chat); else console.error('[tg]', e.message);
    }
  }

  // long polling
  let offset = 0, stopped = false;
  (async function poll() {
    try { const me = await call('getMe'); console.log(`Telegram-бот @${me.username} запущен`); await call('setMyCommands', { commands: [{ command: 'day', description: 'Задача дня' }, { command: 'random', description: 'Случайная задача' }, { command: 'num', description: 'Задача по номеру' }, { command: 'stats', description: 'Мой прогресс' }, { command: 'remind', description: 'Напоминания' }] }).catch(() => {}); }
    catch (e) { console.error('[tg] не удалось подключиться:', e.message); }
    while (!stopped) {
      try {
        const ups = await call('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] });
        for (const u of ups) { offset = u.update_id + 1; await handle(u); }
      } catch (e) { console.error('[tg] polling:', e.message); await new Promise((r) => setTimeout(r, 5000)); }
    }
  })();

  // напоминания о задаче дня
  let busy = false;
  async function remind() {
    if (busy) return; busy = true;
    try {
      const day = today();
      for (const u of Q.due.all(msk().getUTCHours(), day, day)) {
        Q.sent.run(day, u.chat_id);
        try { await sendDaily(u.chat_id, true); } catch (e) { if (e.code === 403) Q.blocked.run(u.chat_id); }
        await new Promise((r) => setTimeout(r, 60)); // лимит Telegram — до 30 сообщений в секунду
      }
    } finally { busy = false; }
  }
  setInterval(() => remind().catch((e) => console.error('[tg] remind', e.message)), 5 * 60000).unref();
  return { remind, stats: () => Q.count.get(), stop: () => { stopped = true; }, name: botName };
};
