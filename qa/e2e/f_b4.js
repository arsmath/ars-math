// B4 + B6: клиент + настоящий код воркера (подписи, /claim, /duel)
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const fs=require('fs'),path=require('path'),{createHmac}=require('crypto');const DOCS=require('path').join(__dirname,'../../docs');
const env={ACCESS_MODE:'public',BOT_TOKEN:'123:ABC',APP_URL:'https://app.test/',WEBHOOK_SECRET:'sek',CHANNEL:'arsmath'};
const initData=id=>{const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'U'+id})});
 const dc=[...p.entries()].sort().map(([k,v])=>k+'='+v).join('\n');const sk=createHmac('sha256','WebAppData').update(env.BOT_TOKEN).digest();
 p.set('hash',createHmac('sha256',sk).update(dc).digest('hex'));return p.toString()};
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const tgSent=[];
(async()=>{
 const W=(await import('../../.release/worker.mjs')).default;
 const realFetch=globalThis.fetch;
 globalThis.fetch=async(x,o)=>{const m=String(x).split('/').pop(),b=JSON.parse(o.body||'{}');tgSent.push([m,b]);
   return new Response(JSON.stringify(m==='getChatMember'?{ok:true,result:{status:'member'}}:{ok:true,result:{}}))};
 const wcall=async(r,u)=>{  const res=await W.fetch(new Request('https://w.test'+u.pathname,{method:r.request().method(),body:r.request().method()==='POST'?r.request().postData():undefined}),env);
  return r.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()})};
 const fake=(uid,sp)=>`window.__calls=[];const C=n=>(...a)=>{__calls.push([n,...a.map(x=>typeof x==='function'?'fn':x)])};
window.Telegram={WebApp:{platform:'ios',colorScheme:'light',initData:${JSON.stringify(initData(uid))},initDataUnsafe:{user:{id:${uid},first_name:'U'},start_param:${JSON.stringify(sp)}},version:'8.0',
isVersionAtLeast:v=>true,ready:C('r'),expand:C('e'),disableVerticalSwipes:C('d'),setHeaderColor:C('s'),setBackgroundColor:C('s'),setBottomBarColor:C('s'),
onEvent:C('onEvent'),openTelegramLink:C('openTelegramLink'),openLink:C('openLink'),downloadFile:C('dl'),HapticFeedback:{notificationOccurred:C('h'),impactOccurred:C('h'),selectionChanged:C('h')},
BackButton:{show:C('b'),hide:C('b'),onClick:C('b')},CloudStorage:null}};`;
 const b=await chromium.launch();
 async function page(uid,sp,store){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route('**/*',async r=>{const u=new URL(r.request().url());
   if(u.hostname==='telegram.org')return r.fulfill({contentType:'text/javascript',body:fake(uid,sp)});
   if(u.hostname==='arsinus.arsenykudin.workers.dev')return wcall(r,u);
   if(u.hostname==='pages.test'){let f=path.join(DOCS,u.pathname.slice(10)||'index.html');if(f.endsWith('/'))f+='index.html';
    if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/octet-stream'});return r.fulfill({status:404,body:''})}
   return r.abort()});
  if(store)await p.addInitScript(s=>{if(!sessionStorage.getItem('__s')){for(const k in s)localStorage.setItem(k,s[k]);sessionStorage.setItem('__s',1)}},store);
  await p.goto('http://pages.test/ars-math/');await p.waitForTimeout(2500);return p}
 const sig=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ars-sig-i')||'null'));
 const coins=p=>p.evaluate(()=>(JSON.parse(localStorage.getItem('ars-game')||'{}').c)||0);
 const A=111111111,B=222222222,C=333333333;

 // 1. Приглашение: ссылка подписана
 let pa=await page(A,'');const s=await sig(pa);ok(s&&s.u===String(A)&&/^[0-9a-f]{10}$/.test(s.t),'подпись приглашения получена и сохранена');
 await pa.evaluate(()=>{location.hash='#game'});await pa.waitForTimeout(400);
 await pa.$eval('#gInv',x=>x.click());await pa.waitForSelector('.shm img');await pa.click('.shm [data-tg]');await pa.click('.shm [data-x]');await pa.waitForTimeout(600);
 const call=await pa.evaluate(()=>__calls.filter(c=>c[0]==='openTelegramLink').pop());
 const inv=call&&decodeURIComponent(/url=([^&]+)/.exec(call[1])[1]);const ip=inv&&/start(?:app)?=([\w-]+)/.exec(inv);
 ok(ip&&ip[1]==='i'+A+'z'+s.t,'ссылка-приглашение содержит подпись: '+(ip&&ip[1]));

 // 2. Пришедший: +50 только по подписанной ссылке. Как в жизни: ссылка t.me/бот?start=… — сначала /start у бота, потом приложение
 await W.fetch(new Request('https://w.test/tg',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'sek'},body:JSON.stringify({message:{chat:{type:'private',id:B},from:{id:B,first_name:'B'},text:'/start i'+A+'z'+s.t}})}),env);
 let pb=await page(B,'i'+A+'z'+s.t);const g0=await pb.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok(g0.inv===String(A),'подписанное приглашение: бонус пришедшему засчитан (inv='+g0.inv+')');
 let pc=await page(C,'i'+A+'z0123456789');const gc=await pc.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok(!gc.inv,'поддельная подпись приглашения: бонуса нет');
 let pc2=await page(C,'i'+A);const gc2=await pc2.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok(!gc2.inv,'приглашение без подписи: бонуса нет');

 // 3. Пригласивший: +150 только по параметру, выданному ботом
 const botMsg=tgSent.find(x=>x[0]==='sendMessage'&&x[1].chat_id===String(A));const rp=botMsg&&/tgWebAppStartParam=(r\w+)/.exec(JSON.stringify(botMsg[1]))[1];
 ok(!!rp,'бот выдал пригласившему параметр r…z…');
 let pr=await page(A,rp);const gr=await pr.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok((gr.refs||[]).includes(String(B)),'верный r-параметр: +150 пригласившему');
 let pr2=await page(A,'r'+C+'z0123456789');const gr2=await pr2.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok(!(gr2.refs||[]).length,'поддельный r-параметр: награды нет');
 let pr3=await page(A,'r'+C);const gr3=await pr3.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok(!(gr3.refs||[]).length,'старый r-параметр без подписи: награды нет');
 let pr4=await page(C,rp);const gr4=await pr4.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
 ok(!(gr4.refs||[]).length,'чужой r-параметр: награды нет');

 // 4. Дуэль: A вызывает, ссылка подписана; B играет — сообщение A ровно одно
 await pa.click('.tabbar a[data-tab-go="num"]');await pa.click('#ttabs button[data-tab="duel"]');await pa.fill('#duelName','Ann');await pa.click('#duelGo');await pa.waitForTimeout(500);
 pa.on('dialog',d=>d.accept());await pa.click('#duelDone');await pa.click('.ars-dialog .btn.red');await pa.waitForTimeout(300);
 await pa.click('#duelShare');await pa.waitForSelector('.shm img');await pa.click('.shm [data-tg]');await pa.click('.shm [data-x]');await pa.waitForTimeout(300);const dc=await pa.evaluate(()=>__calls.filter(c=>c[0]==='openTelegramLink').pop());
 const dl=decodeURIComponent(/url=([^&]+)/.exec(dc[1])[1]);const dp=(/start(?:app)?=(d[\w-]+)/.exec(dl)||[,console.log('DL',dl)])[1];
 const raw=Buffer.from(dp.slice(1),'base64url').toString();ok(/\.u111111111\.s[0-9a-f]{10}\./.test(raw)&&dp.length<=64,'ссылка дуэли подписана: '+raw+' ('+dp.length+' симв.)');
 tgSent.length=0;
 let pd=await page(B,dp);pd.on('dialog',d=>d.accept());
 await pd.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await pd.$eval('#ttabs button[data-tab="duel"]',x=>x.click());await pd.waitForTimeout(200);
 const hasGo=await pd.$('#duelGo');if(hasGo){await pd.fill('#duelName','Bob');await pd.click('#duelGo');await pd.waitForTimeout(400)}
 await pd.click('#duelDone');await pd.click('.ars-dialog .btn.red');await pd.waitForTimeout(1200);
 const toA=tgSent.filter(x=>x[0]==='sendMessage'&&x[1].chat_id===String(A));ok(toA.length===1&&/сыграл твою дуэль/.test(toA[0][1].text),'соперник доиграл: автору ровно одно сообщение');
 // 5. Подделка: ссылка без подписи — запрос не отправляется вовсе
 tgSent.length=0;const fakeDp='d'+Buffer.from('4242.5.10.u'+A+'.Evil').toString('base64url');
 let pe=await page(C,fakeDp);pe.on('dialog',d=>d.accept());await pe.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await pe.$eval('#ttabs button[data-tab="duel"]',x=>x.click());await pe.waitForTimeout(200);
 const hg=await pe.$('#duelGo');if(hg){await pe.fill('#duelName','Eve');await pe.click('#duelGo');await pe.waitForTimeout(400)}
 await pe.click('#duelDone');await pe.click('.ars-dialog .btn.red');await pe.waitForTimeout(1200);
 ok(!tgSent.some(x=>x[0]==='sendMessage'&&x[1].chat_id===String(A)),'неподписанная дуэль: автору ничего не приходит');
 for(const [n,p] of [['A',pa],['B',pb],['C',pc],['R',pr],['D',pd],['E',pe]])ok(!p.errs.length,'нет ошибок JS ('+n+')'+(p.errs.length?': '+p.errs.join('; '):''));
 await b.close();console.log(fails?`ИТОГ: ${fails} FAIL`:'ИТОГ: всё PASS');process.exit(fails?1:0)})();
