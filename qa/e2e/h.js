// общий помощник для тестов исправлений
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const fs=require('fs'),path=require('path');const DOCS=require('path').join(__dirname,'../../docs');
const fakeTG=(o={})=>`window.__calls=[];window.__bb={vis:false,h:[]};window.Telegram={WebApp:{platform:'${o.plat||'android'}',colorScheme:'light',initData:${JSON.stringify(o.initData||'')},initDataUnsafe:${JSON.stringify(o.unsafe||{})},version:'8.0',isVersionAtLeast:()=>true,ready(){},expand(){},disableVerticalSwipes(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},onEvent(){},requestFullscreen(){},
openTelegramLink(u){__calls.push(['openTelegramLink',u])},openLink(u){__calls.push(['openLink',u])},downloadFile(){},shareToStory(){},HapticFeedback:{notificationOccurred(){},impactOccurred(){},selectionChanged(){}},
BackButton:{show(){__bb.vis=true},hide(){__bb.vis=false},onClick(f){__bb.h.push(f)}}${o.cloud?',CloudStorage:'+o.cloud:''}}};`;
async function open(b,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},timezoneId:o.tz||'Europe/Moscow',acceptDownloads:true});
 if(o.init)await ctx.addInitScript(o.init);
 if(o.prep)await o.prep(ctx);
 const p=await ctx.newPage();const errs=[];p.errs=errs;p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.dismiss());
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.hostname==='telegram.org')return o.noTG?r.abort():r.fulfill({contentType:'text/javascript',body:fakeTG(o)});
  if(u.hostname==='arsinus.arsenykudin.workers.dev'&&u.pathname==='/app'){
   const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'};
   if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(o.guest)return r.fulfill({status:403,headers,body:'{"closed":true}'});
   return r.fulfill({headers,contentType:'text/html; charset=utf-8',body:(o.transform||((s)=>s))(fs.readFileSync(path.join(DOCS,'../.release/app.html'),'utf8'))});
  }
  if(o.worker&&u.hostname==='arsinus.arsenykudin.workers.dev')return o.worker(r,u);
  if(u.hostname==='pages.test'){let f=path.join(DOCS,u.pathname.slice(10)||'index.html');if(f.endsWith('/'))f+='index.html';
   if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':f.endsWith('.pdf')?'application/pdf':'application/octet-stream'});return r.fulfill({status:404,body:''})}
  return r.abort()});
 if(o.time)await p.clock.setFixedTime(o.time);
 await p.goto('http://pages.test/ars-math/'+(o.q||''));await p.waitForTimeout(o.wait||1800);return p}
const go=async(p,sel)=>{await p.$eval(sel,a=>a.click());await p.waitForTimeout(300)};
const G=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ars-game')||'{}'));
const L=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),k);
let fails=0;const ok=(cond,msg)=>{console.log((cond?'PASS ':'FAIL ')+msg);if(!cond)fails++};
module.exports={chromium,open,go,G,L,ok,done:()=>{console.log(fails?`ИТОГ: ${fails} FAIL`:'ИТОГ: всё PASS');return fails}};
