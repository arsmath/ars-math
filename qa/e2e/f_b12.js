const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();
 for(const [w,h] of [[360,640],[390,844],[430,932]]){const p=await open(b,{vp:{width:w,height:h}});
  await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.waitForTimeout(400);
  const r=await p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return{task:Math.round(q('#numTask .task').top),pick:Math.round(q('#numPick').top),daily:Math.round(q('#daily').top),plan:Math.round(q('#plan').top),tb:Math.round(document.querySelector('.tabbar').getBoundingClientRect().top)}});
  if(h>=800)ok(r.task<r.tb-80,w+'×'+h+': задача начинается на первом экране (y='+r.task+', меню с '+r.tb+')');
  else ok(r.task<r.tb+120,w+'×'+h+': маленький экран — задача сразу под первым экраном (y='+r.task+', меню с '+r.tb+')');
  // нажатие на номер: задача на экране целиком сверху
  await p.click('#pickNumber');await p.click('#numPick .nb[data-n="7"]');await p.waitForTimeout(900);
  const r2=await p.evaluate(()=>({head:Math.round(document.getElementById('numHead').getBoundingClientRect().top),task:Math.round(document.querySelector('#numTask .task').getBoundingClientRect().top),tb:Math.round(document.querySelector('.tabbar').getBoundingClientRect().top),hdr:Math.round((document.querySelector('header')||{getBoundingClientRect:()=>({bottom:0})}).getBoundingClientRect().bottom)}));
  ok(r2.head>=0&&r2.head>=r2.hdr-2&&r2.task<r2.tb-150,w+': после нажатия на номер заголовок не под шапкой, задача видна '+JSON.stringify(r2));
  ok(r.pick<r.task&&r.task<r.daily&&r.daily<=r.plan,w+': порядок номер → задача → задача дня → план '+JSON.stringify(r));
  if(w===390)await p.screenshot({path:require('os').tmpdir()+'/b12_390.png'});
  // задача дня по-прежнему работает
  await p.evaluate(()=>document.getElementById('daily').scrollIntoView());await p.click('#dailyGo');await p.waitForTimeout(300);
  ok(await p.$('#daily .task input.ans'),w+': «Задача дня» открывается');
  ok(!p.errs.length,w+': нет ошибок JS');await p.context().close()}
 // компьютер: порядок прежний
 const p=await open(b,{vp:{width:1366,height:900}});await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect().top;return q('#daily')<q('#numPick')&&(document.querySelector('#plan .route-start')?q('#plan')>q('#numTask'):q('#plan')<q('#numPick'))});ok(r,'1366: задача дня сверху, настройка нового плана после тренировки');
 await b.close();process.exit(done()?1:0)})();
