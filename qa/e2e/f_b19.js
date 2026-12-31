// B19 + B20: одна кнопка «Назад»
const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();
 const p=await open(b,{wait:2500});
 const st=()=>p.evaluate(()=>({vis:__bb.vis,n:__bb.h.length,page:[...document.querySelectorAll('main>section')].filter(s=>!s.classList.contains('pg-off')).map(s=>s.dataset.page||s.id)[0],y:Math.round(scrollY),modal:!!document.querySelector('.shm,.modal:not([hidden])')}));
 const back=async()=>{await p.evaluate(()=>__bb.h.forEach(f=>f()));await p.waitForTimeout(500)};
 let s=await st();ok(s.n===1,'обработчик «Назад» один (было 2): '+s.n);
 ok(!s.vis&&s.page==='home','на главной кнопки нет');
 // B20: каждый раздел нижнего меню — кнопка видна сразу, без прокрутки, и ведёт на главную
 const tabs=await p.$$eval('.tabbar a',a=>a.filter(x=>x.offsetHeight).map(x=>x.getAttribute('href')+'|'+(x.dataset.tabGo||'')));
 for(const t of tabs){const [h,g]=t.split('|');const sel=g?`.tabbar a[data-tab-go="${g}"]`:`.tabbar a[href="${h}"]`;
  await p.$eval(sel,x=>x.click());await p.waitForTimeout(400);s=await st();
  if(s.page==='home'){ok(!s.vis,'пункт '+t+' = главная: кнопки нет');continue}
  ok(s.vis&&s.y<50,'раздел '+s.page+' ('+t+'): «Назад» видна сразу');
  await back();s=await st();ok(s.page==='home'&&!s.vis,'«Назад» из '+t+' → главная, кнопка скрыта')}
 // B19: окно поверх раздела — «Назад» закрывает только окно
 await p.$eval('.tabbar a[data-tab-go="num"]',x=>x.click());await p.waitForTimeout(400);
 await p.evaluate(()=>{document.getElementById('paywall').hidden=false});await p.waitForTimeout(300);s=await st();
 ok(s.modal&&s.vis,'окно открыто — кнопка видна');
 await back();s=await st();ok(!s.modal&&s.page==='trainer'&&s.vis,'«Назад» с окном: окно закрыто, остались в тренажёре ('+s.page+')');
 await back();s=await st();ok(s.page==='home'&&!s.vis,'второе «Назад» → главная');
 // окно-«шторка» (.shm) поверх раздела
 await p.$eval('.tabbar a[href="#cards"]',x=>x.click());await p.waitForTimeout(400);
 await p.evaluate(()=>{const m=document.createElement('div');m.className='shm';m.textContent='x';document.body.appendChild(m)});await p.waitForTimeout(300);
 await back();s=await st();ok(!s.modal&&s.page!=='home'&&s.vis,'шторка закрыта, раздел остался: '+s.page);
 // окно на главной: кнопка появляется, «Назад» закрывает окно и скрывается
 await back();await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);
 await p.evaluate(()=>{document.getElementById('paywall').hidden=false});await p.waitForTimeout(300);s=await st();
 ok(s.page==='home'&&s.vis,'окно на главной: кнопка видна');
 await back();s=await st();ok(!s.modal&&!s.vis&&s.page==='home','окно на главной закрыто, кнопка скрыта');
 // главная, прокрутка вниз: «Назад» — наверх
 await p.evaluate(()=>scrollTo(0,3000));await p.waitForTimeout(500);s=await st();ok(s.vis,'главная прокручена: кнопка видна');
 await back();await p.waitForTimeout(800);s=await st();ok(s.y<50&&s.page==='home','«Назад» на главной → наверх');
 ok(!p.errs.length,'нет ошибок JS '+p.errs.join('; '));
 await b.close();process.exit(done()?1:0)})();
