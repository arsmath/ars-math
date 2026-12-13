const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();const p=await open(b);
 // чистая проверка разбора: те же функции из собранной страницы недоступны глобально, поэтому через интерфейс
 await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click()).catch(()=>{});
 const card=async n=>{await p.evaluate(n=>{document.querySelector(`#numPick .nb[data-n="${n}"]`).click()},n);await p.waitForTimeout(200)};
 const tryAns=async(v)=>{await p.evaluate(()=>{const t=document.getElementById('toast');if(t)t.textContent=''});
  await p.fill('#numTask input.ans',v);await p.click('#numTask button:has-text("Проверить")');await p.waitForTimeout(250);
  return p.evaluate(()=>({t:(document.getElementById('toast')||{}).textContent||'',dis:document.querySelector('#numTask input.ans').disabled,cls:document.querySelector('#numTask .task').className}))};
 // ищем задачу с отрицательным ответом в банке
 const neg=await p.evaluate(()=>{for(let n=1;n<=12;n++){const ts=BANK_EMBED.tasks.filter(x=>x.n===n).sort((a,b)=>a.idx-b.idx);const i=ts.slice(0,3).findIndex(t=>t.a<0);if(i>=0)return{n,id:ts[i].id,a:ts[i].a,i}}return null});
 ok(!!neg,'в банке есть задача с отрицательным ответом: '+JSON.stringify(neg));
 const pos=neg.i;
 await card(neg.n);await p.evaluate(i=>document.querySelectorAll('#numHead .dot')[i].click(),pos);await p.waitForTimeout(200);
 const ans=String(neg.a).replace('.',',');
 for(const [sym,name] of [['–','короткое тире'],['—','длинное тире'],['−','знак минуса'],['‐','дефис U+2010']]){
  await p.evaluate(()=>localStorage.removeItem('ars-done'));await p.evaluate(i=>document.querySelectorAll('#numHead .dot')[i].click(),pos);await p.waitForTimeout(150);
  const r=await tryAns(sym+ans.slice(1));ok(r.dis&&/ok/.test(r.cls),`«${sym}${ans.slice(1)}» (${name}) принят как верный`)}
 await p.evaluate(()=>localStorage.removeItem('ars-done'));await p.evaluate(i=>document.querySelectorAll('#numHead .dot')[i].click(),pos);await p.waitForTimeout(150);
 let r=await tryAns('1/2');ok(!r.dis&&/дробей нет/.test(r.t)&&/0,5/.test(r.t),'«1/2» → подсказка про десятичную запись: '+r.t);
 r=await tryAns('1/3');ok(!r.dis&&/дробей нет/.test(r.t)&&!/0,33/.test(r.t),'«1/3» → без неверного округления: '+r.t);
 r=await tryAns('2,5,1');ok(!r.dis&&/две запятые/.test(r.t),'«2,5,1» → две запятые: '+r.t);
 r=await tryAns('abc');ok(!r.dis&&/числом/.test(r.t),'«abc» → «впиши числом»: '+r.t);
 r=await tryAns('- '+ans.slice(1));ok(r.dis,'«- '+ans.slice(1)+'» с пробелом принят');
 ok(!p.errs.length,'нет ошибок JS '+p.errs.join(';'));await b.close();process.exit(done()?1:0)})();
