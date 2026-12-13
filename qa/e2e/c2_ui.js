// C2 в интерфейсе: кнопка «Аналог» в №10 (все сценарии — аналоги, задача дня, марафон, дуэль, конструктор, ДЗ — берут задачу из одного G[n]).
// PRO для теста включается тестовыми данными в localStorage, чтобы не упираться в дневной лимит аналогов.
const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();
 const p=await open(b,{init:`localStorage.setItem('ars-game',JSON.stringify({proUntil:Date.now()+864e5,bal:0,xp:0}))`});
 await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.waitForTimeout(300);
 await p.$eval('#numPick .nb[data-n="10"]',x=>x.click());await p.waitForTimeout(300);
 let graphs=0,mix=0,n=0;
 for(let i=0;i<300;i++){await p.$eval('#anT',x=>x.click());const r=await p.evaluate(()=>{const t=document.querySelector('#numTask');return{svg:!!t.querySelector('svg:not(.mjx-svg):not([class*=mjx])')&&/На рисунке изображён график/.test(t.textContent),mix:/Смешали/.test(t.textContent)}});
  n++;if(r.svg)graphs++;if(r.mix)mix++}
 ok(n===300&&graphs===0,`№10, 300 аналогов: задач-графиков №11 — ${graphs}`);
 ok(mix>0,`среди аналогов есть «Смеси и сплавы» (${mix})`);
 ok(!p.errs.length,'нет ошибок JS '+p.errs.join('; '));await b.close();process.exit(done()?1:0)})();
