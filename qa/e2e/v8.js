const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();
 for(const w of [360,390,430,768,1366]){const p=await open(b,{vp:{width:w,height:800}});
  for(const pg of ['home','trainer','formulas','game','author']){await p.evaluate(g=>ARS_PAGE(g),pg);await p.waitForTimeout(200);
   const sx=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(sx<=0,w+'px '+pg+': нет горизонтальной прокрутки ('+sx+')')}
  for(const t of ['num','exam']){await p.$eval(`.tabbar a[data-tab-go="${t}"]`,x=>x.click()).catch(()=>{});await p.waitForTimeout(200);const sx=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(sx<=0,w+'px тренажёр '+t+': без прокрутки')}
  if(w===360){await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('numHead').scrollIntoView());await p.screenshot({path:require('os').tmpdir()+'/b8_360.png'})}
  ok(!p.errs.length,w+'px: нет ошибок JS');await p.context().close()}
 await b.close();process.exit(done()?1:0)})();
