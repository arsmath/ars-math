// B16: подпись конструктора; B17: лимит аналогов по местной дате
const {chromium,open,ok,done,G,L}=require('./h.js');
(async()=>{const b=await chromium.launch();
 // B16
 let p=await open(b,{noTG:true,wait:1500});
 await p.$eval('.tabbar a[data-tab-go="exam"]',x=>x.click()).catch(()=>{});await p.waitForTimeout(300);
 const box=await p.evaluate(()=>!!document.querySelector('[data-cn]'));
 if(!box){await p.evaluate(()=>{const b=[...document.querySelectorAll('#ttabs button, button')].find(x=>/Пробник|Конструктор/.test(x.textContent));b&&b.click()});await p.waitForTimeout(300)}
 const sum=async(nums)=>{await p.$$eval('[data-cn]',a=>a.forEach(x=>{if(x.getAttribute('aria-pressed')==='true')x.click()}));
  for(const n of nums)await p.$eval(`[data-cn="${n}"]`,x=>x.click());await p.waitForTimeout(150);return p.textContent('#cSum')};
 let s=await sum([1,2,3,4,5,6,7]);ok(!/бесплатно до/.test(s),'7 задач: без пометки о лимите — «'+s+'»');
 s=await sum([1,2,3,4,5,6,7,8,9,10,11,12]);ok(!/бесплатно до/.test(s),'12 задач: без пометки — «'+s+'»');
 s=await sum([1,2,3,4,5,6,7,8,9,10,11,12,13]);ok(/бесплатно до 12 задач/.test(s),'13 задач: «бесплатно до 12 задач» — «'+s+'»');
 const hdr=await p.$eval('.cons-h',x=>x.textContent);ok(/до 12 задач бесплатно/.test(hdr),'шапка конструктора согласована: '+hdr.trim().slice(-40));
 ok(!p.errs.length,'B16: нет ошибок JS');await p.context().close();
 // B17: 01:00 по Москве 14 декабря = 22:00 UTC 13 декабря
 const t=new Date('2026-12-14T01:00:00+03:00').getTime();
 p=await open(b,{noTG:true,wait:1500,time:t,init:`localStorage.setItem('ars-an-2026-12-13','10')`});
 await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click()).catch(()=>{});
 await p.evaluate(()=>{const b=document.querySelector('#numPick .nb[data-n="5"]');b&&b.click()});await p.waitForTimeout(300);
 const lbl=await p.textContent('#anT');ok(/10/.test(lbl),'14.12 01:00 МСК: вчерашние 10 аналогов не мешают, доступно 10 — «'+lbl+'»');
 await p.click('#anT');await p.waitForTimeout(400);
 const pw=await p.evaluate(()=>!document.getElementById('paywall').hidden);ok(!pw,'аналог открывается без окна PRO');
 ok(await L(p,'ars-an-2026-12-14')===1,'счётчик пишется на местную дату 2026-12-14');
 ok(!p.errs.length,'B17: нет ошибок JS '+p.errs.join(';'));await p.context().close();
 // B17: исчерпан лимит сегодня (местная дата) → окно PRO, хотя по UTC ещё «вчера»
 p=await open(b,{noTG:true,wait:1500,time:t,init:`localStorage.setItem('ars-an-2026-12-14','10')`});
 await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click()).catch(()=>{});
 await p.evaluate(()=>{const b=document.querySelector('#numPick .nb[data-n="5"]');b&&b.click()});await p.waitForTimeout(300);
 await p.click('#anT');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!document.getElementById('paywall').hidden),'лимит на местную дату исчерпан → окно PRO');
 await p.context().close();
 // B17: покупка +5 аналогов в Telegram в 01:00 действует сегодня по местной дате
 p=await open(b,{wait:2500,time:t,init:`localStorage.setItem('ars-an-2026-12-14','10');localStorage.setItem('ars-game',JSON.stringify({bal:500,xp:0,items:{},skins:[],skin:'def',refs:[],id:'abc123'}))`});
 await p.evaluate(()=>ARS_PAGE('game'));await p.waitForTimeout(300);
 const has=await p.$('[data-buy="ana5"]');if(has){await p.$eval('[data-buy="ana5"]',x=>x.click());await p.waitForTimeout(300)}
 const g=await G(p);ok(has&&g.ana&&g.ana.d==='2026-12-14'&&g.ana.n===5,'покупка +5: записана на 2026-12-14 '+JSON.stringify(g.ana));
 await p.evaluate(()=>ARS_PAGE('trainer'));await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click()).catch(()=>{});
 await p.evaluate(()=>{const b=document.querySelector('#numPick .nb[data-n="5"]');b&&b.click()});await p.waitForTimeout(300);
 const l2=await p.textContent('#anT');ok(/· 5/.test(l2),'после покупки доступно ещё 5: «'+l2+'»');
 ok(!p.errs.length,'покупка: нет ошибок JS '+p.errs.join(';'));
 await b.close();process.exit(done()?1:0)})();
