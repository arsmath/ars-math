const {chromium,open,go,G,L,ok,done}=require('./h');
(async()=>{const b=await chromium.launch();const p=await open(b);await go(p,'.tabbar a[data-tab-go="num"]');
 const b0=(await G(p)).bal||0;await p.click('#dailyGo');await p.waitForTimeout(200);await p.evaluate(()=>{Math.abs=()=>0});
 await p.fill('#dailyTask input.ans','1');await p.click('#dailyTask button:has-text("Проверить")');await p.waitForTimeout(400);
 const d=await L(p,'ars-daily');ok(d&&d.streak===1,'регресс: верная задача дня даёт серию 1 '+JSON.stringify(d));ok(((await G(p)).bal||0)>b0,'регресс: верная задача дня даёт Σ');
 ok(p.errs.length===0,'ошибок JS нет');await b.close();process.exit(done()?1:0)})();
