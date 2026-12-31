const {chromium,open,go,ok,done}=require('./h');
(async()=>{const b=await chromium.launch();let base=null;
 for(const w of [360,390,768,1024,1366,1920]){const p=await open(b,{vp:{width:w,height:w<700?800:900},plat:w>700?'tdesktop':'android'});
  const links=await p.$$eval('.tabbar a',a=>a.filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(x).visibility!=='hidden'}).map(x=>x.getAttribute('href')+'|'+(x.dataset.tabGo||'')));
  if(!base)base=links.join(',');
  ok(links.length>=5&&links.join(',')===base,`B1 ${w}px: видно ${links.length} пунктов меню (${links.join(' ')})`);
  // по каждому пункту реально переходим
  for(const l of links){const [h,g]=l.split('|');const sel=g?`.tabbar a[data-tab-go="${g}"]`:`.tabbar a[href="${h}"]`;await p.click(await p.locator(sel).isVisible()?sel:sel.replace('.tabbar','.world-rail'));await p.waitForTimeout(250);
   const vis=await p.$eval(h,s=>{const sec=s.closest('main>section')||s;return !sec.classList.contains('pg-off')&&s.getBoundingClientRect().height>0}).catch(()=>false);
   if(!vis)ok(false,`B1 ${w}px: переход ${l} не показал раздел`)}
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(sw<=0,`B1 ${w}px: нет горизонтальной прокрутки (${sw})`);
  if(w===1366)await p.screenshot({path:require('os').tmpdir()+'/b1_1366.png'});
  ok(p.errs.length===0,`B1 ${w}px: ошибок JS нет ${p.errs.join(';')}`);await p.context().close()}
 await b.close();process.exit(done()?1:0)})();
