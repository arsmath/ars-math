const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();
 const p=await open(b,{noTG:true,wait:1200,time:new Date('2026-12-14T12:00:00+03:00').getTime(),init:`localStorage.setItem('ars-fmt','19');localStorage.setItem('ars-plan',JSON.stringify({goal:80,date:'2027-06-01'}));localStorage.setItem('ars-p2',JSON.stringify({13:{sum:9,max:10},15:{sum:9,max:10},16:{sum:9,max:10},19:{sum:0,max:10}}))`});
 const n=await p.$eval('#plan .plit.p2',x=>x.dataset.n);await p.$eval('#plan .plit.p2',x=>x.click());await p.waitForTimeout(500);
 const t=await p.evaluate(()=>{const c=document.querySelector('#tab-num .task,#numTask .task,.task');return c?c.innerText.slice(0,80):''});
 const sel=await p.evaluate(()=>{const x=document.querySelector('#numPick .nb[aria-pressed="true"],#numPick .nb.on');return x&&x.dataset.n});
 ok(sel===n,'план → №'+n+' открывает задачу '+n+': '+sel+' | '+t.replace(/\n/g,' '));ok(!p.errs.length,'нет ошибок');await b.close();done()})();
