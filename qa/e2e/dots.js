const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();const p=await open(b,{vp:{width:390,height:844}});
 await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.waitForTimeout(300);
 await p.evaluate(()=>{const d=document.querySelectorAll('#numHead .dot');d[15].click()});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const ds=document.querySelector('#numHead .dots'),a=document.querySelector('#numHead .dot[aria-pressed="true"]');const R=ds.getBoundingClientRect(),A=a.getBoundingClientRect();return{inView:A.left>=R.left-1&&A.right<=R.right+1,scroll:ds.scrollLeft,idx:[...ds.children].indexOf(a)}});
 ok(r.idx===15&&r.inView&&r.scroll>0,'16-я точка: ряд прокручен, активная точка видна '+JSON.stringify(r));
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'страница без горизонтальной прокрутки');
 ok(!p.errs.length,'нет ошибок');await b.close();process.exit(done()?1:0)})();
