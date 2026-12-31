const {chromium,open,go,G,L,ok,done}=require('./h');
const stTot=async p=>{const s=await L(p,'ars-stats')||{};return Object.values(s).reduce((a,x)=>a+x.all,0)};
(async()=>{const b=await chromium.launch();const p=await open(b);
 await go(p,'.tabbar a[data-tab-go="num"]');await p.click('#pickNumber');await p.click('#numPick .nb[data-n="1"]');await p.waitForTimeout(200);
 const t=await p.evaluate(()=>{const ts=BANK_EMBED.tasks.filter(x=>x.n===1).sort((a,b)=>a.idx-b.idx);return ts[0]});
 // B2: неверный ответ
 await p.fill('#numTask input.ans','99999');await p.click('#numTask button:has-text("Проверить")');await p.waitForTimeout(300);
 const s1=await stTot(p),b1=(await G(p)).bal||0;ok(s1===1,'B2 первая попытка засчитана в статистику ('+s1+')');
 await p.click('#numHead .dot >> nth=1');await p.waitForTimeout(200);await p.click('#numHead .dot >> nth=0');await p.waitForTimeout(200);
 ok(await p.isDisabled('#numTask input.ans'),'B2 после возврата поле заблокировано');
 ok((await p.textContent('#numTask .verdict')).includes('уже решал'),'B2 видно «уже решал»: '+await p.textContent('#numTask .verdict'));
 ok(await p.inputValue('#numTask input.ans')==='99999','B2 прошлый ответ показан');
 await p.click('#numTask button:has-text("Проверить")');await p.waitForTimeout(200);
 ok(await stTot(p)===1,'B2 «Проверить» на решённой ничего не засчитывает');
 // решить ещё раз верно
 await p.click('#numTask button:has-text("Решить ещё раз")');await p.waitForTimeout(150);
 ok(!(await p.isDisabled('#numTask input.ans')),'B2 «Решить ещё раз» открывает поле');
 await p.fill('#numTask input.ans',String(t.a).replace('.',','));await p.click('#numTask button:has-text("Проверить")');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.querySelector('#numTask .task').classList.contains('ok')),'B2 повторная попытка проверена (верно)');
 ok(await stTot(p)===1,'B2 повторная попытка не меняет статистику ('+await stTot(p)+')');
 ok(((await G(p)).bal||0)===b1,'B2 повторная попытка не даёт Σ');
 ok(!(await L(p,'ars-errs')||[]).includes(t.id),'B2 задача ушла из списка ошибок после верного повтора');
 await p.reload();await p.waitForTimeout(1500);await go(p,'.tabbar a[data-tab-go="num"]');await p.click('#pickNumber');await p.click('#numPick .nb[data-n="1"]');await p.waitForTimeout(200);
 ok(await p.isDisabled('#numTask input.ans')&&(await p.textContent('#numTask .verdict')).startsWith('верно'),'B2 после перезагрузки задача помечена решённой (верно)');
 // регресс: другая задача засчитывается как обычно
 await p.click('#numHead .dot >> nth=1');await p.waitForTimeout(200);await p.fill('#numTask input.ans','99999');await p.click('#numTask button:has-text("Проверить")');await p.waitForTimeout(200);
 ok(await stTot(p)===2,'регресс: новая задача банка засчитывается');
 // регресс: аналог засчитывается и не блокируется
 await p.click('#anT');await p.waitForTimeout(200);await p.fill('#numTask input.ans','99999');await p.click('#numTask button:has-text("Проверить")');await p.waitForTimeout(200);
 ok(await stTot(p)===3,'регресс: аналог засчитывается');
 // B14 задача дня
 const s0=await stTot(p);
 await p.click('#dailyGo');await p.waitForTimeout(200);await p.fill('#dailyTask input.ans','99999');await p.click('#dailyTask button:has-text("Проверить")');await p.waitForTimeout(400);
 ok(await stTot(p)===s0+1,'B14 первая попытка задачи дня засчитана');
 // закрыть и открыть
 await p.click('#dailyGo');await p.waitForTimeout(150);if(await p.locator('#dailyTask .task').count()){await p.click('#dailyGo');await p.waitForTimeout(150)}
 await p.click('#dailyGo');await p.waitForTimeout(250);
 ok(await p.isDisabled('#dailyTask input.ans'),'B14 после переоткрытия поле задачи дня заблокировано');
 await p.click('#dailyTask button:has-text("Решить ещё раз")');await p.waitForTimeout(150);
 const da=await p.evaluate(()=>{const d=new Date();return null});
 await p.fill('#dailyTask input.ans','12345');await p.click('#dailyTask button:has-text("Проверить")');await p.waitForTimeout(300);
 ok(await stTot(p)===s0+1,'B14 повторная попытка не засчитана в статистику');
 const dl=await L(p,'ars-daily');ok(!dl||!dl.streak,'B14 серия после ошибки не выросла '+JSON.stringify(dl));
 await p.reload();await p.waitForTimeout(1500);await go(p,'.tabbar a[data-tab-go="num"]');await p.click('#dailyGo');await p.waitForTimeout(250);
 ok(await p.isDisabled('#dailyTask input.ans'),'B14 после перезагрузки задача дня по-прежнему закрыта');
 ok(p.errs.length===0,'ошибок JS нет '+p.errs.join(';'));
 await b.close();process.exit(done()?1:0)})();
