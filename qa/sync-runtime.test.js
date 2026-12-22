// Реальный код CloudStorage в VM; время и Telegram заменены моделями. Не тест клиента Telegram.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.SYNC_SOURCE||require('node:path').join(__dirname,'../src/tg.js'),'utf8');
const code=source.slice(source.indexOf('const SYNC='));
let now=1700000000000,next=0;const timers=new Map(),cloud=new Map();
function later(fn,ms=0){const id=++next;timers.set(id,{fn,at:now+ms});return id}
async function drain(){for(let i=0;i<500;i++)await Promise.resolve()}
async function advance(ms){const end=now+ms;await drain();
 while(true){let id=null,at=Infinity;for(const [k,t]of timers)if(t.at<at){id=k;at=t.at}if(at>end)break;
  now=at;const t=timers.get(id);timers.delete(id);t.fn();await drain()}
 now=end;await drain()}
function storage(){const m=new Map();return{get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
function device(mode='on'){const localStorage=storage(),sessionStorage=storage(),events={},tgEvents={};
 const net={mode,calls:0},done=fn=>{net.calls++;if(net.mode==='hang')return;if(net.mode==='off')throw Error('offline');return fn()};
 const CS={getItems(keys,cb){done(()=>{const o={};for(const k of keys)o[k]=cloud.get(k)||'';cb(null,o)})},
  getKeys(cb){done(()=>cb(null,[...cloud.keys()]))},removeItems(keys,cb){done(()=>{for(const k of keys)cloud.delete(k);cb(null,true)})},
  setItem(k,v,cb){done(()=>{if(net.failSetAfter!=null&&net.failSetAfter--<=0)throw Error('interrupted write');assert.ok(Buffer.byteLength(v)<=4096);if(!cloud.has(k)&&cloud.size>=1024)throw Error('CloudStorage quota exceeded');cloud.set(k,v);cb(null,true)})}};
 const context={window:{},localStorage,sessionStorage,store:{set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))},
  Date:{now:()=>now},Math,setTimeout:later,clearTimeout:id=>timers.delete(id),toasts:[],toast(s){context.toasts.push(s)},
  TGW:{isVersionAtLeast:()=>true,CloudStorage:CS,onEvent:(n,f)=>tgEvents[n]=f},
  document:{visibilityState:'visible',addEventListener:(n,f)=>events[n]=f},
  addEventListener:(n,f)=>events[n]=f,location:{reload(){context.reloaded=true}}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../src/state.js'),'utf8'),context);vm.runInContext(code,context);
 return{context,net,set:(k,v,opt)=>context.store.set(k,v,opt),get:k=>JSON.parse(localStorage.getItem(k)),events,tgEvents}}
function snap(){const ptr=JSON.parse(cloud.get('sp'));let s='';for(let i=0;i<ptr.n;i++)s+=cloud.get(ptr.k+i);return JSON.parse(s).d}
function check(name,fn){fn();console.log('PASS '+name)}
module.exports={device,advance,cloud,snap,check};
if(require.main===module)(async()=>{
 const a=device();await advance(4000);a.set('ars-name','Аня 🧮');await advance(6000);
 check('данные с кириллицей и emoji записались',()=>assert.equal(JSON.parse(snap()['ars-name']),'Аня 🧮'));
 const b=device();await advance(4000);check('второе устройство прочитало облако',()=>assert.equal(b.get('ars-name'),'Аня 🧮'));
 a.set('ars-stats',{1:{all:3,ok:2}});b.set('ars-stats',{2:{all:2,ok:1}});await advance(16000);
 check('правки разных номеров сошлись',()=>{const s=JSON.parse(snap()['ars-stats']);assert.equal(s[1].all,3);assert.equal(s[2].all,2)});
 a.net.mode='hang';a.set('ars-name','После зависания');await advance(14000);
 a.net.mode='on';await advance(20000);
 check('потерянный callback не блокирует последующие записи',()=>assert.equal(JSON.parse(snap()['ars-name']),'После зависания'));
 a.net.mode='off';a.set('ars-note','Правка без сети');await advance(3500);a.net.mode='on';await advance(16000);
 check('повтор после ошибки без события online',()=>assert.equal(JSON.parse(snap()['ars-note']),'Правка без сети'));
 a.net.mode='off';a.set('ars-note','Ещё офлайн');await advance(3500);const n=a.net.calls;await advance(180000);
 check('повторы ограничены задержкой, без частого опроса',()=>assert.ok(a.net.calls-n<=7));
 a.net.mode='on';await advance(65000);
 const c=device('hang');c.set('ars-new','Сохранить до первого ответа');await advance(13000);c.net.mode='on';await advance(20000);
 check('зависание первой загрузки не теряет локальную правку',()=>assert.equal(JSON.parse(snap()['ars-new']),'Сохранить до первого ответа'));
 c.set('ars-big','Текст 🧮'.repeat(2500));await advance(6000);
 check('длинный текст делится на допустимые значения',()=>assert.equal(JSON.parse(snap()['ars-big']),'Текст 🧮'.repeat(2500)));
 const d=device(),e=device();await advance(8000);
 const dv=d.get('ars-stats'),ev=e.get('ars-stats'),base=dv[1].all;
 dv[1].all+=2;dv[1].ok+=1;ev[1].all+=3;ev[1].ok+=2;
 d.set('ars-stats',dv);e.set('ars-stats',ev);await advance(16000);
 check('одновременные попытки одного номера суммируются',()=>assert.equal(JSON.parse(snap()['ars-stats'])[1].all,base+5));
 const total=JSON.parse(snap()['ars-stats'])[1].all;
 d.set('ars-stats',dv);await advance(12000);d.events.online();e.events.online();await advance(8000);
 check('повторное сохранение и доставка не удваивают попытки',()=>assert.equal(JSON.parse(snap()['ars-stats'])[1].all,total));
 const live=d.get('ars-stats');live[1].all++;live[1].ok++;d.set('ars-stats',live);await advance(6000);
 check('новая попытка после получения облака учитывается один раз',()=>assert.equal(JSON.parse(snap()['ars-stats'])[1].all,total+1));
 a.set('ars-game',{bal:62,xp:62,refs:[],inv:null});await advance(6000);
 const fresh=device();fresh.set('ars-game',{bal:0,xp:0,refs:[],inv:null,day:{d:'today'}},{bootstrap:true});await advance(12000);
 check('начальные квесты нового устройства не обнуляют баланс облака',()=>assert.equal(JSON.parse(snap()['ars-game']).bal,62));
 check('новое устройство получает игровой прогресс вместо нулевого начального',()=>assert.equal(fresh.get('ars-game').bal,62));
 d.events.online();e.events.online();await advance(8000);
 const wd=d.context.window.ARS_STATE.wallet,we=e.context.window.ARS_STATE.wallet;
 d.net.mode='off';e.net.mode='off';
 d.set('ars-game',wd.grant(d.get('ars-game'),2,'D').game);e.set('ars-game',we.grant(e.get('ars-game'),2,'E').game);
 await advance(3000);d.net.mode='on';e.net.mode='on';d.events.online();e.events.online();await advance(16000);
 check('настоящий код обмена сохраняет обе награды',()=>assert.equal(JSON.parse(snap()['ars-game']).bal,66));
 d.events.online();e.events.online();await advance(8000);d.net.mode='off';e.net.mode='off';
 d.set('ars-game',wd.buy(d.get('ars-game'),'time',20,{},'D-time',now).game);e.set('ars-game',we.buy(e.get('ars-game'),'life',25,{},'E-life',now+1).game);
 await advance(3000);d.net.mode='on';e.net.mode='on';d.events.online();e.events.online();await advance(16000);
 check('настоящий код обмена сохраняет обе покупки',()=>{const g=JSON.parse(snap()['ars-game']);assert.equal(g.bal,21);assert.equal(g.items.time,1);assert.equal(g.items.life,1)});
 d.net.mode='off';e.net.mode='off';d.set('ars-known',['card-a']);e.set('ars-known',['card-b']);d.set('ars-done',{'1-1':[1,'106']});e.set('ars-done',{'1-2':[1,'66']});
 await advance(3000);let applied=0;d.context.window.ARS_APPLY_PROGRESS=()=>applied++;d.net.mode='on';e.net.mode='on';d.events.online();e.events.online();await advance(16000);
 check('обмен объединяет карточки и отметки задач',()=>{assert.equal(JSON.parse(snap()['ars-known']).length,2);assert.equal(Object.keys(JSON.parse(snap()['ars-done'])).length,2)});
 check('полученный прогресс применяется без перезагрузки',()=>{assert.ok(applied>0);assert.ok(!d.context.reloaded);assert.ok(!e.context.reloaded)});
 d.events.online();e.events.online();await advance(8000);e.net.mode='off';d.set('ars-known',[]);await advance(6000);e.net.mode='on';e.events.online();await advance(8000);
 check('сброс карточек не отменяется устаревшим устройством',()=>assert.equal(JSON.parse(snap()['ars-known']).length,0));
 check('миграция выбирает свежий старый баланс по настоящему времени',()=>{const local={d:{'ars-game':JSON.stringify(wd.ensure({bal:50,xp:50},10))},m:{'ars-game':10}},remote={d:{'ars-game':JSON.stringify({bal:80,xp:80})},m:{'ars-game':20}};assert.equal(JSON.parse(d.context.window.ARS_SYNC.merge(local,remote).d['ars-game']).bal,80)});
 check('часы синхронизации растут после игровых операций',()=>{const t=d.context.window.ARS_STATE.clock();d.set('ars-note','После игровых часов');assert.ok(d.get('ars-sync-m')['ars-note']>t)});
 console.log('ИТОГ: всё PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
