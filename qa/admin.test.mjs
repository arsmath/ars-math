import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source = readFileSync('cloudflare/worker.js','utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const sql=new DatabaseSync(':memory:');
const db={
  prepare(text, params=[]){
    return {bind:(...args)=>db.prepare(text,args),
      all:()=>({results:sql.prepare(text).all(...params)}),run:()=>sql.prepare(text).run(...params)};
  },
  async batch(rows){
    sql.exec('BEGIN');
    try{const values=rows.map(s=>s.all());sql.exec('COMMIT');return values}
    catch(e){sql.exec('ROLLBACK');console.error(e.message);throw e}
  }
};
const owner=4321956789,student=3211111111;
const env={BOT_TOKEN:'test',WEBHOOK_SECRET:'secret',ADMIN_ID:String(owner),ANALYTICS:db,APP_URL:'https://test.invalid/'};
const sent=[];
globalThis.fetch=async (url,options)=>{sent.push(JSON.parse(options.body));return Response.json({ok:true})};
let updates=0;
async function chat(id,text,type='private',to=id,secret='secret'){
  sent.length=0;
  const message={text,from:{id,first_name:'Аня',username:'math1'},chat:{id:to,type}};
  const r=await worker.fetch(new Request('https://test.invalid/tg',{method:'POST',
    headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify({update_id:++updates,message})}),env);
  if(secret!=='secret')assert.equal(r.status,403);
  return sent[0]?.text||'';
}
function sign(id){
  const u={id,first_name:'Аня',username:'math1'};
  const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify(u)});
  const key=createHmac('sha256','WebAppData').update(env.BOT_TOKEN).digest();
  p.set('hash',createHmac('sha256',key).update([...p].map(r=>r.join('=')).join('\n')).digest('hex'));
  return p.toString();
}
const send=async (id,events,initData=sign(id))=>worker.fetch(new Request('https://test.invalid/metrics',
  {method:'POST',body:JSON.stringify({version:1,initData,events})}),env);
const open={id:'open-0123456',kind:'open'}, answer={id:'task-0123456',kind:'answer',n:12,ok:false};
const events=[open,answer,{kind:'paper',id:'exam-1234567'},{kind:'formulas',id:'view-1234567'}];
for(const cmd of ['/admin','/stats','/users','/today']){
  assert.equal(await chat(student,cmd),'');
  assert.equal(await chat(owner,cmd,'group',owner),'');
  assert.equal(await chat(owner,cmd,'private',student),'');
  assert.equal(await chat(owner,cmd,'private',owner,'bad'),'');
}
assert.match(await chat(owner,'/admin'),/кабинет/);assert.equal(sent[0].protect_content,true);
assert.equal((await send(student,[open],'invalid')).status,401);
assert.equal((await send(student,[{...answer,n:20}])).status,400);
assert.equal((await send(student,[{...answer,kind:'start'}])).status,400);
assert.equal((await send(student,[{...answer,kind:'constructor'}])).status,400);
assert.equal((await send(student,Array(25).fill(open))).status,400);
assert.equal((await send(owner,[open])).status,200);
console.log('PASS private owner access and event validation');
let now=Date.parse('2026-12-10T20:59:30Z');
Date.now=()=>now;
assert.match(await chat(student,'/start'),/stopstats/);
assert.match(await chat(owner,'/today'),/Открыли приложение  0/);
for(let retry=0;retry<2;retry++)assert.deepEqual(await(await send(student,events)).json(),{ok:true});
const today=await chat(owner,'/today');
for(const part of ['Всего пользователей  1','Нажали /start  1','Открыли приложение  1','Проверок задач  1','Сдано пробников  1','№12','Формулы  1'])assert.ok(today.includes(part),today);
assert.match(await chat(owner,'/users АНЯ'),/@math1/);
assert.match(await chat(owner,'/users @MATH1'),/Аня/);
assert.match(await chat(owner,'/users 3211111111'),/Аня/);
assert.match(await chat(owner,"/users ' OR 1=1"),/Никого/);
now+=60000;
assert.match(await chat(owner,'/today'),/Открыли приложение  0/);
await send(student,[{...open,id:'next-0123456'}]);
now+=6*86400000;
await send(student,[{...open,id:'week-0123456'}]);
now+=86400000;
const report=await chat(owner,'/stats');
assert.equal((report.match(/100%/g)||[]).length,2,report);
assert.match(report,/за 7 дней  1/);
console.log('PASS Moscow day, totals, search, repeat delivery, D1 and D7 retention');
assert.match(await chat(student,'/stopstats'),/отключена/);
await send(student,events);await chat(student,'/start');
assert.match(await chat(owner,'/stats'),/Всего пользователей  0/);
assert.equal(sql.prepare('SELECT count(*) n FROM events').get().n,0);
await chat(student,'/allowstats');
for(let id=student;id<=student+10;id++)await send(id,[open]);
assert.match(await chat(owner,'/users'),/#2/);
assert.match(await chat(owner,'/users #2'),/стр. 2/);
env.ANALYTICS={batch:async()=>{throw Error('offline')},prepare:()=>({})};
assert.match(await chat(student,'/start'),/Привет/);
assert.match(await chat(owner,'/stats'),/недоступна/);
env.ADMIN_ID='';
assert.equal(await chat(owner,'/users'),'');
assert.deepEqual(await(await send(student,[open])).json(),{enabled:false});
console.log('PASS opt out, pagination, service failure and unset owner');
const client=readFileSync('src/metrics.js','utf8'), sentEvents=[], listeners={};
const w={TG_UID:String(student)};
const ctx={window:w,TGW:{initData:'test'},TGM:{check:'https://test.invalid/'},URL,
  document:{documentElement:{dataset:{arsPage:'home'}},addEventListener(){}},
  addEventListener:(k,fn)=>listeners[k]=fn,clearTimeout,setTimeout,
  fetch:async()=>Response.json({version:1,enabled:true}),
  tgPost:async(k,data)=>{assert.equal(k,'metrics');sentEvents.push(...data.events);return {ok:true}}};
vm.runInNewContext(client,ctx);
w.arsReport('answer',12,true);
ctx.document.documentElement.dataset.arsPage='formulas';listeners['ars-page']();listeners['ars-page']();
await new Promise(r=>setImmediate(r));
assert.deepEqual(sentEvents.map(x=>x.kind),['open','answer','formulas']);
assert.deepEqual(Object.keys(sentEvents[1]),['id','kind','n','ok']);
const plain={};vm.runInNewContext(client,{window:plain,TGW:null});assert.equal(plain.arsReport,undefined);
console.log('PASS telemetry payload, dedup and outside Telegram');
