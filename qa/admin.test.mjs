import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const worker=(await import('../.release/worker.mjs')).default;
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
const env={ACCESS_MODE:'public',BOT_TOKEN:'test',WEBHOOK_SECRET:'secret',ADMIN_ID:String(owner),ANALYTICS:db,APP_URL:'https://test.invalid/'};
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
const greeting=await chat(student,'/start');
assert.match(greeting,/активность · \/privacy/);
assert.ok(!greeting.includes('stopstats'));
assert.match(await chat(student,'/privacy'),/stopstats[\s\S]*stoplessons/);
assert.ok(!readFileSync('src/metrics.js','utf8').includes('toast('));
assert.ok(readFileSync('src/trainer.js','utf8').includes('Приватность</summary>'));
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
assert.match(await chat(owner,'/users'),/Никого не нашёл/);
assert.equal(sql.prepare('SELECT count(*) n FROM events').get().n,0);
await chat(student,'/allowstats');
for(let id=student;id<=student+10;id++)await send(id,[open]);
assert.match(await chat(owner,'/users'),/Пользователей · 11 · стр. 1 из 2[\s\S]*#2/);
assert.match(await chat(owner,'/users #2'),/Назад → \/users #1/);
assert.match(await chat(owner,'/users #5'),/Последняя страница/);
assert.match(await chat(owner,'/users @math1'),/Найдено · 11/);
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

// Private classroom routes. All outgoing Telegram calls are mocked at the top of this file.
env.ADMIN_ID=String(owner);env.ANALYTICS=db;
now=Date.parse('2027-01-11T13:29:00Z'); // Monday 16:29 MSK
const teach=async(body,id=owner,auth=sign(id))=>{
 const r=await worker.fetch(new Request('https://test.invalid/teacher',{method:'POST',body:JSON.stringify({...body,initData:auth})}),env);
 return {status:r.status,...await r.json()};
};
const view=async()=>teach({action:'view'});
assert.equal((await teach({action:'view'},student)).status,403);
assert.equal((await teach({action:'view'},owner,'invalid')).status,401);
assert.equal(await chat(student,'/teacher'),'');
await chat(owner,'/admin');assert.equal(sent[0].reply_markup.inline_keyboard[0][0].web_app.url,'https://test.invalid/teacher.html');
assert.match(await chat(owner,'/teacher'),/Кабинет/);
assert.match(await chat(student,'/lessons'),/joinlessons/);
const firstGroup=await teach({action:'group',title:'Тестовая группа',active:true,rules:[[1,1020,90],[5,1020,90]]});
assert.ok(firstGroup.id);
const initial=await view(),gid=firstGroup.id,uid=String(student);
assert.equal(initial.groups[0].title,'Тестовая группа');
assert.equal(initial.lessons[0].time,now/60000+31);
assert.equal(initial.lessons[1].time,initial.lessons[0].time+4*1440);
assert.equal(initial.lessons[0].duration,90);
assert.equal((await teach({action:'invite',gid,uid})).ok,true);
assert.equal((await view()).pupils.length,0);
await chat(student,'/joinlessons');await chat(student+1,'/joinlessons');
assert.match(await chat(student,'/lessons'),/17:00–18:30/);
sent.length=0;await worker.scheduled({},env);assert.equal(sent.length,0);
now+=60000;await Promise.all([worker.scheduled({},env),worker.scheduled({},env)]);
assert.equal(sent.length,1);assert.equal(sent[0].chat_id,uid);
assert.match(sent[0].text,/30 мин/);assert.match(sent[0].text,/17:00 до 18:30/);
assert.equal((await view()).log[0].status,'sent');
const friday=initial.lessons[1].time;
assert.ok((await teach({action:'change',gid,original:friday,moved:friday+60,duration:90})).ok);
now=(friday-30)*60000;await worker.scheduled({},env);assert.equal(sent.length,1);
now+=3600000;await worker.scheduled({},env);assert.equal(sent.length,2);
assert.match(sent[1].text,/18:00 до 19:30/);
const monday=initial.lessons[2].time;
assert.ok((await teach({action:'change',gid,original:monday,moved:0,duration:90})).ok);
now=(monday-30)*60000;await worker.scheduled({},env);assert.equal(sent.length,2);
console.log('PASS Moscow schedule, consent, owner access, duplicate scheduler, reschedule and cancellation');
const charge={action:'billing',uid,gid,amount:1,balance:5,paid:false,period:'январь'};
for(const [mode,base,discount,unit,expected] of [['month',9000,0,'rub',9000],['week',2250,250,'rub',2000],['once',1125,10,'pct',1012.5]]){
 const bill={...charge,mode,base,discount,unit};
 assert.ok((await teach(bill)).ok);
 const studentRow=(await view()).pupils.find(p=>p.uid===uid);
 assert.equal(studentRow.amount,expected);
 assert.equal((await teach({...bill,discount:base+1})).status,400);
}
sent.length=0;
const pay={action:'preview',type:'payment',uid,gid};
const preview=await teach(pay);assert.equal(sent.length,0);
assert.match(preview.text,/10%/);assert.match(preview.text,/1.012,5/);
const confirmPay={...pay,action:'send',expires:preview.expires,proof:preview.proof};
assert.equal((await teach({...confirmPay,proof:'bad'})).status,400);
assert.deepEqual((await teach(confirmPay)).result,['sent']);
assert.deepEqual((await teach(confirmPay)).result,['skipped']);
assert.equal(sent.length,1);assert.equal(sent[0].chat_id,uid);
await teach({...charge,mode:'month',base:9000,discount:0,unit:'pct',paid:true});
assert.equal((await teach(confirmPay)).status,400);
assert.equal((await teach(pay)).status,400);
assert.equal((await teach({...pay,uid:''})).status,400);
const task={action:'preview',type:'task',gid,n:19,index:3,note:'Задание к пятнице'};
const assign=await teach(task);assert.equal(assign.targets.length,1);
const sendTask={...task,action:'send',proof:assign.proof,expires:assign.expires};
await teach({action:'enroll',gid,uid:String(student+1)});
assert.equal((await teach(sendTask)).status,400);
const changed=await teach(task);
assert.deepEqual((await teach({...sendTask,proof:changed.proof})).result,['sent','sent']);
assert.match(sent.at(-1).reply_markup.inline_keyboard[0][0].web_app.url,/arsTask=19-3/);
assert.equal((await view()).progress.length,0);
await chat(student,'/shareprogress');await send(student,[{...answer,id:'school-1234567'}]);
assert.equal((await view()).progress[0].attempts,1);
await chat(student,'/hideprogress');assert.equal((await view()).progress.length,0);
await chat(student,'/stoplessons');assert.equal((await view()).pupils.some(p=>p.uid===uid),false);
const oldSign=sign(owner);now+=3601000;assert.equal((await teach({action:'view'},owner,oldSign)).status,403);
console.log('PASS three tariffs, rubles and percent, paid guard, confirmation, recipients, homework and revoke');
const ui=readFileSync('docs/teacher.html','utf8');
assert.ok(!ui.includes('%%TEACHER_URL%%')&&ui.includes('workers.dev/teacher'));
new vm.Script(ui.split('<script>').pop().split('</script>')[0]);
const bank=JSON.parse(readFileSync('bank/bank.json','utf8'));
for(let i=1;i<=19;i++){
 const top=bank.tasks.filter(t=>t.n===i).slice(0,3);
 assert.equal(top.length,3);assert.ok(top.every(t=>!t.locked && (t.idx|0)<3));
}
console.log('PASS teacher page syntax and 57 open homework links');

// Exercise the packed release, with public-mode overrides removed.
delete env.ACCESS_MODE;
const app=(id,auth=id?sign(id):'',path='app')=>worker.fetch(new Request('https://test.invalid/'+path,
 {method:'POST',body:JSON.stringify({initData:auth,kind:'i'})}),env);
const full=async id=>{
 const r=await app(id);
 assert.equal(r.status,200);assert.match(r.headers.get('Cache-Control'),/no-store/);
 assert.equal((await r.text())===readFileSync('.release/app.html','utf8'),true);
};
assert.equal((await app()).status,403);
assert.equal((await app(student,'untrusted')).status,401);
assert.equal((await app(student,sign(student).replace(String(student),String(owner)))).status,401);
await full(owner);await full(student+1);
assert.equal((await app(student)).status,403);
assert.equal((await send(student,[open])).status,403);
for(const path of ['sign','duel','claim',''])assert.equal((await app(student,sign(student),path)).status,403);
assert.match(await chat(student,'/start dabc'),/скоро откроется/);
const [requestBtn,notifyBtn]=sent[0].reply_markup.keyboard.map(row=>row[0].text);
assert.match(requestBtn,/Запросить доступ/);assert.equal(notifyBtn,'Уведомить о запуске');
assert.equal(sent.length,1);
assert.doesNotMatch(await chat(student,'/start student'),new RegExp(uid));
const enter=async(id,action,auth=sign(id))=>{
 const r=await worker.fetch(new Request('https://test.invalid/entrance',{method:'POST',
   body:JSON.stringify({action,initData:auth,uid:student+99})}),env);
 return {status:r.status,...await r.json()};
};
assert.equal((await enter(student,'request','broken')).status,401);
assert.equal((await enter(student+1,'request')).allowed,true);
await chat(student,requestBtn);
assert.equal(sent.length,2);
assert.equal(sent[0].chat_id,env.ADMIN_ID);
assert.match(sent[0].reply_markup.inline_keyboard[0][0].web_app.url,/teacher.html\?requests=1/);
assert.match(sent[1].text,/Заявка у Арсения/);
assert.match(await chat(student,requestBtn),/Заявка у Арсения/);
assert.equal(sent.length,1);
const firstRequest=(await view()).requests[0];
assert.equal(firstRequest.uid,uid);
assert.equal((await app(student)).status,403);
assert.equal((await enter(student,'status')).state,'pending');
const decision={action:'review',decision:'allow',uid,token:firstRequest.token};
assert.equal((await teach(decision,student)).status,403);
assert.equal((await enter(student,'cancel')).state,'');
assert.equal((await enter(student,'request')).state,'pending');
assert.equal((await teach(decision)).status,400);
assert.equal((await app(student)).status,403);
decision.token=(await view()).requests[0].token;
sent.length=0;
const reviewed=await Promise.all([teach(decision),teach(decision)]);
assert.deepEqual(reviewed.map(r=>r.status).sort(),[200,400]);
assert.equal(sent.length,1);
assert.equal(sent[0].chat_id,uid);
assert.equal(sent[0].reply_markup.inline_keyboard[0][0].web_app.url,env.APP_URL);
assert.equal((await view()).personal[0].uid,uid);
await full(student);
assert.equal((await teach({action:'revokeAccess',uid})).stillAllowed,false);
assert.equal((await app(student)).status,403);
await enter(student+5,'request');
const decline=(await view()).requests[0];
assert.equal((await teach({action:'review',decision:'decline',uid:decline.uid,token:decline.token})).ok,true);
assert.equal((await enter(student+5,'request')).state,'declined');
assert.equal((await view()).requests.length,0);
assert.equal((await app(student+5)).status,403);
assert.equal((await enter(student,'notify')).waiting,true);
assert.equal((await view()).waiting,1);
assert.equal((await enter(student,'unnotify')).waiting,false);
assert.equal((await view()).waiting,0);
console.log('PASS student request, cancellation, private owner alert, stale decision, duplicate approval, rejection, revocation and waitlist');
await chat(student,'/joinlessons');
assert.equal((await app(student)).status,403);
for(const cmd of ['/admit '+uid,'/openall ОТКРЫТЬ']){
 assert.equal(await chat(student,cmd),'');
 assert.equal(await chat(owner,cmd,'group'),'');
 assert.equal(await chat(owner,cmd,'private',student),'');
 assert.equal((await app(student)).status,403);
}
assert.match(await chat(owner,'/admit '+uid),/открыт/);
await full(student);
await chat(owner,'/revoke '+uid);
assert.equal((await app(student)).status,403);
await teach({action:'enroll',gid,uid});await full(student);
await teach({action:'remove',uid});assert.equal((await app(student)).status,403);
assert.match(await chat(student,'/start notify'),/один раз/);
await chat(student,'/notify');await chat(student+3,'/notify');await chat(student+3,'/unnotify');
assert.match(await chat(owner,'/access'),/Ждут запуска · 1/);
assert.match(await chat(owner,'/openall'),/подтверждения/);
assert.equal((await app()).status,403);
env.ANALYTICS=null;assert.equal((await app(student)).status,403);env.ANALYTICS=db;
const hostId=student+21,friendId=student+22,other=student+23;
const bulk={action:'admitMany',ids:hostId+', '+hostId+'\n'+(student+1)+'; '+(student+25)};
assert.equal((await teach(bulk,student)).status,403);
assert.equal((await teach({...bulk,ids:bulk.ids+' abc'})).status,400);
assert.equal((await app(hostId)).status,403);
await enter(hostId,'request');
sent.length=0;
assert.deepEqual(await teach(bulk),{status:200,ok:true,added:2,total:3});
assert.equal((await teach(bulk)).added,0);
assert.equal(sent.length,0);
assert.equal((await view()).requests.length,0);
const roleOf=async id=>(await app(id)).headers.get('X-Arsinus-Role');
assert.equal(await roleOf(hostId),'student');
assert.equal(await roleOf(student+1),'student');
const personal={action:'personal',uid:String(hostId)};
assert.equal((await teach(personal,other)).status,403);
const code=new URL((await teach(personal)).url).searchParams.get('start');
assert.match(code,/^p[a-f0-9]{32}$/);
assert.match(await chat(other,'/start '+code),/привязана/);
assert.equal((await app(other)).status,403);
await chat(hostId,'/start '+code);
assert.ok(sent.some(m=>m.reply_markup?.inline_keyboard));
const invitation=id=>app(id,sign(id),'invite');
const friendCode=(await (await invitation(hostId)).json()).friend;
assert.match(friendCode,/^[a-f0-9]{32}$/);
assert.equal((await (await invitation(hostId)).json()).friend,friendCode);
const useFriend='/start f'+friendCode;
await chat(other,useFriend,'group');
assert.equal((await app(other)).status,403);
for(const id of [friendId,other,student+24,friendId]){
 await chat(id,useFriend);
 assert.ok(sent.some(m=>m.chat_id===id&&m.reply_markup?.inline_keyboard));
 assert.equal(await roleOf(id),'guest');
 assert.equal((await invitation(id)).status,403);
}
await chat(student+1,useFriend);
assert.equal(await roleOf(student+1),'student');
await teach({action:'revokeAccess',uid:String(hostId)});
assert.equal((await app(friendId)).status,403);
await teach(bulk);
await chat(friendId,useFriend);
assert.equal((await app(friendId)).status,403);
await chat(friendId,'/start f'+(await (await invitation(hostId)).json()).friend);
assert.equal(await roleOf(friendId),'guest');
console.log('PASS bulk admission, personal links, reusable invitations, revocation and no guest delegation');
await chat(owner,'/openall ОТКРЫТЬ');
assert.equal(await roleOf(hostId),'student-pro');
assert.equal(await roleOf(student+1),'student-pro');
for(const id of [null,friendId,other,student])assert.equal(await roleOf(id),'public');
await teach({action:'revokeAccess',uid:String(hostId)});
assert.equal(await roleOf(hostId),'public');
console.log('PASS free student PRO only after confirmed launch, regular access for friends');
await full(student);await full(null);
sent.length=0;
await Promise.all([worker.scheduled({},env),worker.scheduled({},env)]);
assert.equal(sent.filter(m=>m.text.startsWith('Арсинус открыт!')).length,1);
assert.equal(sent.find(m=>m.text.startsWith('Арсинус открыт!')).chat_id,uid);
console.log('PASS private release, owner, group, revocation, invitations, waiting list and confirmed launch');
