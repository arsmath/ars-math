// B5: дуэль переживает перезагрузку
const {chromium,open,ok,done,L}=require('./h.js');
const toDuel=async p=>{await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.$eval('#ttabs button[data-tab="duel"]',x=>x.click());await p.waitForTimeout(300)};
(async()=>{const b=await chromium.launch();
 for(const mode of ['tg','web']){
  const p=await open(b,mode==='tg'?{wait:2500}:{noTG:true,wait:2500});
  await toDuel(p);await p.fill('#duelName','Ann');await p.click('#duelGo');await p.waitForTimeout(400);
  const seed=await p.evaluate(()=>JSON.parse(localStorage.getItem('ars-duel-run')).seed);
  const ins=await p.$$('#duelTasks input');await ins[0].fill('12');await ins[2].fill('-3,5');await p.waitForTimeout(200);
  await p.waitForTimeout(2200);const clk0=await p.textContent('#duelClock');
  await p.reload();await p.waitForTimeout(2500);
  let vis=await p.evaluate(()=>{const d=document.getElementById('duelTasks');return !!d&&d.offsetParent!==null});
  ok(vis,mode+': после перезагрузки сразу открыта та же дуэль');
  if(!vis)await toDuel(p);
  const r=await p.evaluate(()=>({seed:JSON.parse(localStorage.getItem('ars-duel-run')).seed,ans:[...document.querySelectorAll('#duelTasks input')].map(i=>i.value),clk:document.getElementById('duelClock').textContent}));
  ok(r.seed===seed,mode+': то же зерно (те же задачи)');
  ok(r.ans[0]==='12'&&r.ans[2]==='-3,5'&&r.ans[1]==='',mode+': ответы сохранены: '+JSON.stringify(r.ans));
  await p.waitForTimeout(1200);const clk=await p.textContent('#duelClock');const sec=t=>{const[m,s]=t.split(':');return +m*60+ +s};
  ok(sec(clk)>=sec(clk0)+1,mode+': время не сбросилось ('+clk0+' → '+clk+')');
  await p.evaluate(()=>{window.confirm=()=>true});await p.click('#duelDone');await p.waitForTimeout(500);
  ok(await L(p,'ars-duel-run')===null,mode+': после завершения сохранение удалено');
  const res=await p.evaluate(s=>JSON.parse(localStorage.getItem('ars-duels'))[s],seed);ok(res&&res.ans[0]==='12',mode+': результат записан с ответами из до перезагрузки');
  await p.reload();await p.waitForTimeout(2500);await toDuel(p);
  ok(!(await p.$('#duelTasks')),mode+': после завершения перезагрузка не возобновляет дуэль');
  ok(!p.errs.length,mode+': нет ошибок JS '+p.errs.join('; '));
  await p.context().close()}
 await b.close();process.exit(done()?1:0)})();
