// Реальный обмен: лимит 1024 ключа, многолетняя история, обрыв и повреждение снимка.
const assert=require('node:assert/strict');
const {device,advance,cloud,snap,check}=require('./sync-runtime.test');
function history(W,years){let g=W.ensure({bal:1000,xp:1000,id:'load-test',items:{},skins:[],vars:[],refs:[]},1),w=g._wallet;
 for(let i=0;i<365*years;i++){const day=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
  w.earn['ok:'+day]={A:{coins:60},B:{coins:60}};w.grants['daily:'+day]={t:0,coins:20};
  w.days[day]={seed:{t:i+2,a:'A',q:[{id:'ok10',n:0},{id:'daily',n:0},{id:'num',n:6}]},parts:{A:{ans:60,okN:30,'q:ok10':10,'q:daily':1,'q:num':3},B:{ans:60,okN:30}},claimed:{ok10:1,daily:1,num:1},chest:1};
  w.ops['A-buy-'+i]={t:i+2,kind:'buy',sku:'life',cost:25};w.ops['A-use-'+i]={t:i+3,kind:'use',sku:'life',n:1};
 }return W.materialize(g)}
(async()=>{
 const a=device();await advance(4000);const W=a.context.window.ARS_STATE.wallet,g=history(W,3);
 a.set('ars-game',g);await advance(12000);
 check('три года ежедневной истории помещаются в облако',()=>assert.equal(JSON.parse(snap()['ars-game']).bal,g.bal));
 const b=device(),c=device();await advance(12000);
 check('два новых устройства читают всю многолетнюю историю',()=>{assert.equal(b.get('ars-game').bal,g.bal);assert.equal(c.get('ars-game').bal,g.bal)});
 for(let i=0;i<9;i++){const d=[a,b,c][i%3];d.set('ars-note','Обмен '+i);await advance(12000)}
 check('девять обменов на трёх устройствах не исчерпывают 1024 ключа',()=>{assert.ok(cloud.size<=1024);assert.equal(JSON.parse(snap()['ars-note']),'Обмен 8')});
 b.net.mode='off';c.net.mode='off';const protectedBefore=new Map();for(const raw of [cloud.get('sp'),cloud.get('sp0')]){const p=JSON.parse(raw);for(let i=0;i<p.n;i++)protectedBefore.set(p.k+i,cloud.get(p.k+i))}
 const interruptedHead=cloud.get('sp'),interruptedBackup=cloud.get('sp0');a.net.failSetAfter=1;a.set('ars-partial','Y'.repeat(12000));await advance(6000);
 check('обрыв записи не повреждает ни основную, ни запасную версию',()=>{assert.equal(cloud.get('sp'),interruptedHead);assert.equal(cloud.get('sp0'),interruptedBackup);for(const [k,v]of protectedBefore)assert.equal(cloud.get(k),v)});
 a.net.failSetAfter=null;a.events.online();await advance(12000);
 check('после обрыва недописанный слот переиспользуется и обмен продолжается',()=>assert.equal(JSON.parse(snap()['ars-partial']).length,12000));
 const current=cloud.get('sp'),backup=cloud.get('sp0');
 for(let i=0;cloud.size<1024;i++)cloud.set('foreign_'+i,'reserved');
 a.set('ars-capacity','X'.repeat(250000));await advance(16000);
 check('при заполнении облака основной и запасной указатели не меняются',()=>{assert.equal(cloud.get('sp'),current);assert.equal(cloud.get('sp0'),backup)});
 check('новая локальная работа при переполнении сохраняется',()=>assert.equal(a.get('ars-capacity').length,250000));
 check('пользователь видит причину остановки обмена',()=>assert.ok(a.context.toasts.some(s=>s.includes('заполнено'))));
 for(const key of [...cloud.keys()])if(key.startsWith('foreign_'))cloud.delete(key);
 a.events.online();await advance(18000);
 check('после освобождения места обмен восстанавливается',()=>assert.equal(JSON.parse(snap()['ars-capacity']).length,250000));
 // Повреждён основной снимок, запасной должен оставаться доступным до публикации замены.
 const p=JSON.parse(cloud.get('sp'));cloud.set(p.k+'0','BROKEN');const fallback=cloud.get('sp0');
 a.set('ars-recovery','Восстановлено');a.events.online();await advance(16000);
 check('повреждённый основной снимок восстанавливается из запасного',()=>{assert.equal(JSON.parse(snap()['ars-recovery']),'Восстановлено');assert.equal(cloud.get('sp0'),fallback)});
 const p1=JSON.parse(cloud.get('sp')),p0=JSON.parse(cloud.get('sp0'));cloud.set(p1.k+'0','BROKEN');cloud.set(p0.k+'0','BROKEN');const head=cloud.get('sp');
 a.set('ars-local-safe','Не терять');a.events.online();await advance(16000);
 check('две повреждённые версии не перезаписываются пустым облаком',()=>{assert.equal(cloud.get('sp'),head);assert.equal(a.get('ars-local-safe'),'Не терять');assert.ok(a.context.toasts.some(s=>s.includes('не перезаписано')))});
 console.log('ИТОГ: всё PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
