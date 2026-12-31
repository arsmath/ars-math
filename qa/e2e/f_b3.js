const {chromium,open,go,G,L,ok,done}=require('./h');
async function exam(p,selfMax){await go(p,'.tabbar a[data-tab-go="exam"]');await p.waitForTimeout(200);
 await p.evaluate(()=>{const s=document.getElementById('vSel');s.value=s.options[0].value;s.dispatchEvent(new Event('change'))});await p.waitForTimeout(200);
 await p.click('#vCard [data-start]');await p.waitForTimeout(400);const answers=await p.evaluate(()=>BANK_EMBED.variants[0].tasks.map(id=>BANK_EMBED.tasks.find(t=>t.id===id)).filter(t=>t.n<=12).map(t=>String(t.a)));
 const n=await p.locator('#exTasks input.ans').count();for(let i=0;i<n;i++){await p.locator('#exTasks input.ans').nth(i).fill(answers[i]);await p.locator('#exTasks input.ans').nth(i).dispatchEvent('input');await p.locator('#exTasks input.ans').nth(i).dispatchEvent('change')}
 await p.click('#exFinish');await p.waitForTimeout(150);await p.click('#exYes');await p.waitForTimeout(500);
 const k=await p.locator('#resP2 .selfscore').count();
 for(let i=0;i<k;i++){const btns=p.locator('#resP2 .selfscore').nth(i).locator('[data-p]');const c=await btns.count();await btns.nth(selfMax?c-1:0).click();await p.waitForTimeout(60)}
 await p.waitForTimeout(400);return{p1n:n,total:await p.textContent('#exTotal'),test:await p.textContent('#exTest').catch(()=>'-')}}
(async()=>{const b=await chromium.launch();
 let p=await open(b);let r=await exam(p,true);const ach=await L(p,'ars-ach')||{};
 ok(+r.total===32,`B3 полный пробник: все верно → ${r.total}/32, ${r.test} тестовых`);
 ok(!!ach.exam70&&!!ach.exam80,'B3 ачивки 70+ и 80+ получены: '+Object.keys(ach).join(','));
 ok(p.errs.length===0,'ошибок JS нет '+p.errs.join(';'));await p.context().close();
 // отрицательный: часть 1 верно, часть 2 на 0 → 12 → 70 тестовых → 70+ да, 80+ нет
 p=await open(b);r=await exam(p,false);const a2=await L(p,'ars-ach')||{};
 ok(+r.total===12,`B3 только часть 1: ${r.total}/32 → ${r.test}`);
 ok(!!a2.exam70&&!a2.exam80,'B3 при 70 тестовых: 70+ есть, 80+ нет: '+Object.keys(a2).join(','));
 // свой (конструктор) не считается
 await p.evaluate(()=>{const e=JSON.parse(localStorage.getItem('ars-exams'));localStorage.setItem('ars-exams',JSON.stringify({c1:{score:30,custom:true,max:30}}));localStorage.setItem('ars-ach','{}')});
 await p.reload();await p.waitForTimeout(1500);const a3=await L(p,'ars-ach')||{};ok(!a3.exam70&&!a3.exam80,'B3 конструктор (custom) ачивки не даёт');
 await b.close();process.exit(done()?1:0)})();
