// C14: синхронизация прогресса между устройствами через CloudStorage (ЭМУЛЯЦИЯ: общее «облако» — объект в Node,
// два «устройства» — два контекста браузера с разным localStorage). Настоящий Telegram этим тестом не проверяется.
const {chromium,open,L,ok,done}=require('./h.js');
const cloud=new Map();const net={}; // net[dev] = 'off' | число: сколько setItem пропустить до обрыва
const CS=dev=>`{setItem(k,v,cb){__cs('${dev}','set',k,v).then(()=>cb(null,true),e=>cb(String(e)))},getItems(ks,cb){__cs('${dev}','get',ks).then(r=>cb(null,r),e=>cb(String(e)))},getItem(k,cb){__cs('${dev}','get',[k]).then(r=>cb(null,r[k]||''),e=>cb(String(e)))}}`;
const prep=dev=>async ctx=>{await ctx.exposeBinding('__cs',async(_,d,op,a,b)=>{
  if(net[d]==='off')throw 'offline';
  // как в настоящем Telegram: значение не длиннее 4096 БАЙТ (не символов), иначе ошибка DATA_TOO_LONG
  if(op==='set'){if(typeof net[d]==='number'){if(net[d]<=0){net[d]='off';throw 'offline'}net[d]--}if(Buffer.byteLength(b,'utf8')>4096)throw 'DATA_TOO_LONG';cloud.set(a,b);return true}
  const o={};for(const k of a)o[k]=cloud.get(k)||'';return o})};
const dev=(b,name,extra={})=>open(b,{cloud:CS(name),prep:prep(name),wait:2500,...extra});
const W=ms=>new Promise(r=>setTimeout(r,ms));
const set=(p,k,v)=>p.evaluate(([k,v])=>ARS_SYNC.store.set(k,v),[k,v]);
const show=p=>p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{get:()=>'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))});
const hide=p=>p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}))});
const cloudSnap=()=>{const p=JSON.parse(cloud.get('sp')||'null');if(!p)return null;let s='';for(let i=0;i<p.n;i++)s+=cloud.get(p.k+i)||'';return JSON.parse(s).d};
const CJ=k=>{const d=cloudSnap();return d&&d[k]?JSON.parse(d[k]):null};
(async()=>{const b=await chromium.launch();
 // 1. первое устройство: прогресс уходит в облако; второе, чистое, его получает
 const A=await dev(b,'A');
 await set(A,'ars-stats',{1:{ok:3,all:5}});await set(A,'ars-name','Аня');await W(3500);
 ok(CJ('ars-stats')&&CJ('ars-stats')[1].all===5,'1. правка на устройстве A ушла в облако');
 const B=await dev(b,'B',{wait:4500});
 ok((await L(B,'ars-stats'))?.[1]?.all===5&&(await L(B,'ars-name'))==='Аня','1. чистое устройство B получило прогресс A');
 ok(B.errs.length===0&&A.errs.length===0,'1. без ошибок JS: '+[...A.errs,...B.errs].join('; '));
 // 2. одновременная работа: A решает №1, B решает №2 — в облаке и на обоих устройствах остаются обе части
 await set(A,'ars-stats',{1:{ok:5,all:8}});await set(B,'ars-stats',{1:{ok:3,all:5},2:{ok:1,all:1}});
 await W(3500);await hide(A);await W(800);await hide(B);await W(1200);
 const cs=CJ('ars-stats');ok(cs&&cs[1]&&cs[1].all===8&&cs[2]&&cs[2].all===1,'2. одновременные правки счётчиков: в облаке №1 8 попыток и №2 1 ('+JSON.stringify(cs)+')');
 // 3. одна и та же настройка на двух устройствах: побеждает более поздняя правка
 await set(A,'ars-name','Аня А');await W(3000);await set(B,'ars-name','Аня Б');await W(3500);
 ok(CJ('ars-name')==='Аня Б','3. более поздняя правка (B) в облаке');
 // A возвращается в приложение — подтягивает общий прогресс (перезагрузка)
 await show(A);await W(4000);
 ok((await L(A,'ars-name'))==='Аня Б'&&(await L(A,'ars-stats'))?.[2]?.all===1,'3. A при возвращении получил правки B: '+(await L(A,'ars-name'))+' '+JSON.stringify(await L(A,'ars-stats')));
 // 4. устаревшее не затирает свежее: старая копия без новых ключей не откатывает облако
 const before=JSON.stringify(cloudSnap());await show(B);await W(3500);
 ok(CJ('ars-name')==='Аня Б'&&CJ('ars-stats')[1].all===8,'4. повторная синхронизация B не откатила облако');
 // 5. часы устройства C отстают на час: его правка после синхронизации всё равно новее
 const C=await dev(b,'C',{wait:4500,init:`(()=>{const d=Date.now;Date.now=()=>d()-3600e3})()`});
 await set(C,'ars-name','Аня В');await W(3500);ok(CJ('ars-name')==='Аня В','5. правка с устройства с отстающими часами не теряется');
 // 6. обрыв связи посреди записи: облако остаётся целым, после восстановления связи данные доходят
 await set(A,'ars-stats',{1:{ok:5,all:8},2:{ok:1,all:1},3:{ok:2,all:2}});await set(A,'ars-big',{x:'y'.repeat(9000)});
 net.A=1;await W(3500); // запишется один кусок, дальше обрыв
 const mid=cloudSnap();ok(mid&&mid['ars-name']&&!mid['ars-big'],'6. при обрыве посреди записи облако читается целиком (старая версия)');
 const D=await dev(b,'D',{wait:4500});ok((await L(D,'ars-name'))==='Аня В','6. другое устройство во время обрыва получает целую старую версию');
 net.A=undefined;await A.evaluate(()=>dispatchEvent(new Event('online')));await W(2500);
 ok(CJ('ars-stats')?.[3]?.all===2&&CJ('ars-big'),'6. после восстановления связи правки A дошли');
 // 7. правка до ответа облака не теряется
 net.E='off';const E=await dev(b,'E',{wait:1500});await set(E,'ars-run-best',7);net.E=undefined;
 await E.evaluate(()=>dispatchEvent(new Event('online')));await W(4500);
 ok((await L(E,'ars-run-best'))===7&&CJ('ars-run-best')===7,'7. правка, сделанная офлайн до первой синхронизации, сохранилась и ушла в облако');
 ok((await L(E,'ars-stats'))?.[3]?.all===2,'7. и устройство при этом получило общий прогресс');
 // 8. перезагрузка и повторный вход
 await A.reload();await W(4000);ok((await L(A,'ars-run-best'))===7&&(await L(A,'ars-name'))==='Аня В','8. после перезагрузки прогресс на месте');
 // 9. испорченный текущий слот (две записи одновременно) — читаем прошлый
 const p=JSON.parse(cloud.get('sp'));cloud.set(p.k+'0','{испорчено');
 const F=await dev(b,'F',{wait:4500});ok((await L(F,'ars-stats'))?.[1]?.all===8,'9. испорченный слот: устройство берёт прошлую целую версию');
 // 10. облако в старом формате (одна строка bn/bt от прошлой версии): новое устройство его читает и переводит в новый
 const old=new Map(cloud);cloud.clear();const snap=JSON.stringify({'ars-stats':JSON.stringify({4:{ok:2,all:3}}),'ars-name':'"Старый"'});
 cloud.set('b0',snap);cloud.set('bn','1');cloud.set('bt',String(Date.now()-1000));
 const G=await dev(b,'G',{wait:4500});ok((await L(G,'ars-stats'))?.[4]?.all===3&&CJ('ars-name')==='Старый','10. прогресс из старого формата перенесён');
 // 11. кириллица: 4000 символов — это до 8000 байт; запись не должна упираться в лимит 4096 байт (DATA_TOO_LONG)
 const ru='Решить задачу про кредит. '.repeat(250);await set(G,'ars-big2',ru);await W(4000);
 ok(CJ('ars-big2')===ru,'11. длинный русский текст ушёл в облако (лимит 4096 байт)');
 const H=await dev(b,'H',{wait:4500});ok((await L(H,'ars-big2'))===ru&&(await L(H,'ars-name'))==='Старый','11. новое устройство получило его без искажений');
 const errs=[A,B,C,D,E,F,G,H].flatMap(x=>x.errs);ok(errs.length===0,'без ошибок JS: '+errs.join('; '));
 await b.close();process.exit(done()?1:0)})();
