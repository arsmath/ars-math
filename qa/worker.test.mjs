import { readFileSync, writeFileSync } from 'fs';
import { createHmac } from 'crypto';
writeFileSync(new URL('./.worker.tmp.mjs', import.meta.url), readFileSync(new URL('../cloudflare/worker.js', import.meta.url), 'utf8'));
const W = (await import(new URL('./.worker.tmp.mjs', import.meta.url).href)).default;
const env = { ACCESS_MODE:'public', BOT_TOKEN: '123:ABC', APP_URL: 'https://app.test/', WEBHOOK_SECRET: 'sek', CHANNEL: 'arsmath' };
const sent = []; let member = 'member';
globalThis.fetch = async (u, o) => { const m = String(u).split('/').pop(); const b = JSON.parse(o.body || '{}'); sent.push([m, b]);
  if (m === 'getChatMember') return new Response(JSON.stringify({ ok: true, result: { status: member } }));
  return new Response(JSON.stringify({ ok: true, result: {} })); };
const initData = (id) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: 'U' + id }) });
  const dc = [...p.entries()].sort().map(([k, v]) => k + '=' + v).join('\n');
  const sk = createHmac('sha256', 'WebAppData').update(env.BOT_TOKEN).digest();
  p.set('hash', createHmac('sha256', sk).update(dc).digest('hex')); return p.toString(); };
const post = async (path, body) => { const r = await W.fetch(new Request('https://w.test/' + path, { method: 'POST', body: JSON.stringify(body) }), env); return [r.status, await r.json().catch(() => null)]; };
const start = async (from, arg) => { sent.length = 0; const r = await W.fetch(new Request('https://w.test/tg', { method: 'POST', headers: { 'X-Telegram-Bot-Api-Secret-Token': 'sek' }, body: JSON.stringify({ message: { chat: { type:'private', id: from }, from: { id: from, first_name: 'F' }, text: '/start ' + arg } }) }), env); return r.status; };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const b64u = s => Buffer.from(s).toString('base64url');
const A = 1111111, B = 2222222, C = 3333333;

let [s, j] = await post('sign', { initData: initData(A), kind: 'i' }); ok(s === 200 && /^[0-9a-f]{10}$/.test(j.tag) && j.uid === String(A), '/sign i');
const tagIA = j.tag;
[s] = await post('sign', { initData: 'user=%7B%22id%22%3A1%7D&hash=00', kind: 'i' }); ok(s === 401, '/sign с поддельным initData → 401');
[s] = await post('sign', { initData: initData(A), kind: 'x' }); ok(s === 400, '/sign неизвестный вид → 400');
[s, j] = await post('sign', { initData: initData(A), kind: 'd', seed: 4242 }); ok(s === 200 && j.tag, '/sign d'); const tagD = j.tag;

// Profile limits and the real inline button for each entry point.
const source = readFileSync(new URL('../cloudflare/worker.js', import.meta.url), 'utf8');
const copy = JSON.parse(source.split('const WELCOME = ')[1].split('};')[0]+'}');
ok(copy.description.length <= 512 && copy.short_description.length <= 120, 'описания Telegram укладываются в лимиты');
const bank = JSON.parse(readFileSync(new URL('../bank/bank.json',import.meta.url),'utf8'));
ok(copy.description.includes(String(bank.tasks.length)+' задач') && copy.description.includes(String(bank.variants.length)+' пробник'), 'количество задач и пробников в профиле');
await start(7000001,'');
const intro = sent.at(-1)[1];
ok(intro.text===copy.start && intro.parse_mode==='HTML' && intro.text.includes('<tg-spoiler>В 8 раз.') && intro.text.includes('</tg-spoiler>'), 'обычный старт с разбором под спойлером');
ok(intro.reply_markup.inline_keyboard[0][0].web_app.url===env.APP_URL, 'старт открывает главную с личным планом');
const duelArg = 'd'+b64u('4242.1.1');
await start(7000002,duelArg);
const challenge = sent.at(-1)[1];
ok(challenge.text===copy.duel && challenge.reply_markup.inline_keyboard[0][0].web_app.url===env.APP_URL+'?tgWebAppStartParam='+duelArg, 'дуэль открывает вызов без обычного приветствия');
await start(7000003,'trainer');
ok(sent.at(-1)[1].reply_markup.inline_keyboard[0][0].web_app.url.endsWith('=trainer'), 'прямой переход к тренажёру');

// приглашение
await start(6666661, 'i' + A + 'z0123456789'); ok(!sent.some(x => x[1].chat_id === String(A)), '/start с поддельной подписью: пригласившему не пишем');
await start(6666662, 'i' + A); ok(!sent.some(x => x[1].chat_id === String(A)), '/start без подписи: пригласившему не пишем');
await start(B, 'i' + A + 'z' + tagIA); const msg = sent.find(x => x[1].chat_id === String(A)); ok(!!msg, '/start с верной подписью: пригласившему пишем');
await start(B, 'i' + A + 'z' + tagIA); ok(!sent.some(x => x[1].chat_id === String(A)), 'повторный /start того же друга: второй раз не пишем');
await start(A, 'i' + A + 'z' + tagIA); ok(!sent.some(x => x[1].chat_id === String(A) && /пришёл/.test(x[1].text)), 'сам себя пригласить нельзя');
ok(sent.some(x => x[0] === 'sendMessage' && x[1].chat_id === A), 'приветствие пользователю приходит');
const rp = /tgWebAppStartParam=(r\w+)/.exec(JSON.stringify(msg[1]))[1];
[s, j] = await post('claim', { initData: initData(A), p: rp }); ok(j.ok && j.id === String(B), '/claim r: верный параметр пригласившего');
[s, j] = await post('claim', { initData: initData(C), p: rp }); ok(!j.ok, '/claim r: чужой параметр не подходит');
[s, j] = await post('claim', { initData: initData(A), p: 'r' + B + 'z0123456789' }); ok(!j.ok, '/claim r: подделка');
[s, j] = await post('claim', { initData: initData(B), p: 'i' + A + 'z' + tagIA }); ok(j.ok, '/claim i: настоящее приглашение');
[s, j] = await post('claim', { initData: initData(B), p: 'i' + C + 'z' + tagIA }); ok(!j.ok, '/claim i: подпись от другого id');
[s, j] = await post('claim', { initData: initData(A), p: 'i' + A + 'z' + tagIA }); ok(!j.ok, '/claim i: своё приглашение не считается');

// C7: бонус только новичку. C уже пользовался приложением (/sign выше) — приглашение ему ничего не даёт
await post('sign', { initData: initData(C), kind: 'i' });
await start(C, 'i' + A + 'z' + tagIA); ok(!sent.some(x => x[1].chat_id === String(A)), 'C7: старый пользователь по приглашению — пригласившему не пишем');
ok(sent.some(x => x[1].chat_id === C && !/\+50/.test(x[1].text)), 'C7: старому пользователю не обещаем +50');
[s, j] = await post('claim', { initData: initData(C), p: 'i' + A + 'z' + tagIA }); ok(!j.ok, 'C7: /claim i для старого пользователя → нет бонуса');
const D = 4444444; await start(D, 'hello'); await start(D, 'i' + A + 'z' + tagIA);
ok(!sent.some(x => x[1].chat_id === String(A)), 'C7: уже писал боту раньше — не новичок');
const E = 5555555; await start(E, 'i' + A + 'z' + tagIA); ok(sent.some(x => x[1].chat_id === String(A)) && sent.some(x => x[1].chat_id === E && /\+50/.test(x[1].text)), 'C7: настоящий новичок — пишем пригласившему и обещаем +50');
[s, j] = await post('claim', { initData: initData(E), p: 'i' + A + 'z' + tagIA }); ok(j.ok && j.id === String(A), 'C7: /claim i новичка → ok');
[s, j] = await post('claim', { initData: initData(E), p: 'i' + C + 'z' + (await post('sign', { initData: initData(C), kind: 'i' }))[1].tag }); ok(!j.ok, 'C7: новичок не может заявить другого пригласившего');

// дуэль
const link = 'd' + b64u('4242.3.100.u' + A + '.s' + tagD + '.Ann');
const duel = (from, o = {}) => post('duel', { initData: initData(from), to: String(A), seed: '4242', sig: tagD, link, score: 4, time: 90, chScore: 3, chTime: 100, ...o });
sent.length = 0; [s] = await duel(B, { sig: '0123456789' }); ok(s === 403 && !sent.some(x => x[0] === 'sendMessage'), 'дуэль с поддельной подписью → 403, без сообщения');
[s] = await duel(B, { seed: '4243', link: 'd' + b64u('4243.3.100.Ann') }); ok(s === 403, 'дуэль: подпись от другого зерна → 403');
[s] = await duel(B, { link: 'd' + b64u('9999.3.100.Ann') }); ok(s === 400, 'дуэль: ссылка про другое зерно → 400');
[s] = await duel(B, { to: '1234567' }); ok(s === 403, 'дуэль другому адресату → 403');
sent.length = 0; [s, j] = await duel(B); ok(s === 200 && j.ok && sent.filter(x => x[0] === 'sendMessage').length === 1, 'настоящая дуэль: одно сообщение');
sent.length = 0; [s] = await duel(B); ok(s === 429 && !sent.length, 'повтор той же дуэли → 429, без сообщения');
[s] = await duel(A); ok(s === 400, 'сам себе → 400');
// лимит: 20 в час от одного человека
let codes = [];
for (let k = 0; k < 22; k++) { const [t, d2] = await post('sign', { initData: initData(A), kind: 'd', seed: 500 + k });
  const [c] = await post('duel', { initData: initData(C), to: String(A), seed: String(500 + k), sig: d2.tag, link: 'd' + b64u((500 + k) + '.1.10.x') }); codes.push(c); }
ok(codes.slice(0, 20).every(c => c === 200) && codes.slice(20).every(c => c === 429), 'лимит 20 дуэлей/час: ' + codes.join(','));

// подписка и защита служебных путей
[s, j] = await post('', { initData: initData(A) }); ok(s === 200 && j.member === true, 'проверка подписки: member');
member = 'left'; [s, j] = await post('', { initData: initData(A) }); ok(j.member === false, 'проверка подписки: left');
[s] = await post('', { initData: 'x' }); ok(s === 401, 'подписка с плохим initData → 401');
let r = await W.fetch(new Request('https://w.test/tg', { method: 'POST', body: '{}' }), env); ok(r.status === 403, '/tg без секрета → 403');
r = await W.fetch(new Request('https://w.test/setup?key=bad'), env); ok(r.status === 403, '/setup с неверным ключом → 403');
console.log(`ИТОГО ${pass} PASS, ${fail} FAIL`);
if(fail)process.exitCode=1;
