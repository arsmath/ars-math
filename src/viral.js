function wrapText(x,text,maxW){const out=[];String(text).split('\n').forEach(par=>{let line='';par.split(' ').forEach(w=>{const t=line?line+' '+w:w;if(x.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});out.push(line)});return out}
async function makeCard(o){
 const c=document.createElement('canvas');c.width=1080;c.height=1350;
 const x=c.getContext('2d'),duel=o.kind==='duel',invite=o.kind==='invite';
 const [base,a,b]=({sun:['#331926','#ffb18e','#ffdeac'],gold:['#201f24','#e7ba6c','#fff0bc'],neon:['#06372f','#74ebbd','#c7ffeb']})[gBuy().skin]|| (duel?['#191e48','#a3acff','#6ff2dd']:['#082739','#7ff0d6','#b1d5ff']);
 const face=getComputedStyle(document.body).fontFamily;
 await document.fonts.ready;
 function type(t,y,size,color='#f7fbff',weight=650,max=928,left=76){
  x.font=weight+' '+size+'px '+face;
  while(size>20&&x.measureText(t).width>max)x.font=weight+' '+(--size)+'px '+face;
  x.fillStyle=color;x.fillText(t,left,y,max);
 }
 x.fillStyle=base;x.fillRect(0,0,1080,1350);
 const ink=x.createLinearGradient(0,650,1080,1110);
 ink.addColorStop(0,a);ink.addColorStop(1,b);
 for(let j=0;j<68;j++){
  x.beginPath();x.moveTo(-20,1010+j*2);
  x.bezierCurveTo(320,400+j*10,760,1480-j*9,1110,730+j*4);
  x.strokeStyle=ink;x.globalAlpha=.35+j/135;x.lineWidth=2.6;x.stroke();
 }
 x.globalAlpha=1;
 drawArsinus(x,117,107,85);
 type('arsinus.',126,60,'#ffffff',720,360,182);
 x.textAlign='right';type('Профильный ЕГЭ',121,34,b,500,425,1004);x.textAlign='left';
 x.fillStyle=b;x.fillRect(76,185,928,2);
 type(o.kicker,295,49,a,550);
 type(String(o.big),529,214);
 x.font="460 45px "+face;const lines=wrapText(x,o.sub||'',915);
 lines.slice(0,3).forEach((t,i)=>type(t,622+i*58,45,'#ebf3fb',460));
 drawArsinus(x,duel?390:534,939,duel?235:320,-.32);
 if(duel)drawArsinus(x,690,939,235,.32);
 x.fillStyle=b;x.fillRect(76,1152,928,2);
 type(duel?'Сыграть дуэль':invite?'Начать подготовку':'Математика',1255,42,a,600,464);
 x.textAlign='right';type(TGM?.bot?'@'+TGM.bot:'arsmath.ru',1255,39,'#ffffff',550,443,1004);
 return c;
}
async function shareCard(o){
 const c=await makeCard(o),blob=await new Promise(r=>c.toBlob(r,'image/png'));
 if(!blob){toast('Не удалось создать изображение');return}
 const url=shareUrl(o.url||HOME),text=(o.text||'Arsinus')+' '+url;
 const file=typeof File==='function'?new File([blob],'arsinus.png',{type:'image/png'}):null;
 let native=false;try{native=!!(file&&navigator.canShare?.({files:[file],text}))}catch{}
 const u=URL.createObjectURL(blob),m=document.createElement('div');m.className='shm';m.setAttribute('role','dialog');m.setAttribute('aria-label','Поделиться');
 m.innerHTML=`<div class="shbox"><img src="${u}" alt="Карточка Arsinus"><div class="ctas">${native?'<button class="btn red" data-send>Поделиться изображением</button>':''}<a class="btn ${native?'ghost':'red'}" href="${u}" download="arsinus.png">Сохранить PNG</a>${TGW?'<button class="btn" data-tg>Отправить ссылку в чат</button>':''}<button class="btn ghost" data-copy>Скопировать ссылку</button><button class="btn ghost" data-x>Закрыть</button></div><p class="muted">${o.kind?'Для перехода отправь вместе с картинкой ссылку. ':''}${TGW?'Картинку можно сохранить долгим нажатием.':''}</p></div>`;
 document.body.appendChild(m);
 const close=()=>{m.remove();URL.revokeObjectURL(u)};
 m.querySelector('[data-x]').onclick=close;m.onclick=e=>{if(e.target===m)close()};
 m.addEventListener('ars:close',e=>{e.preventDefault();close()});
 m.onkeydown=e=>{if(e.key==='Escape')close()};
 if(native)m.querySelector('[data-send]').onclick=async()=>{try{await navigator.share({files:[file],text});o.onShare?.();close()}catch(e){if(e.name!=='AbortError')toast('Сохрани изображение и отправь его вместе со ссылкой')}};
 if(TGW)m.querySelector('[data-tg]').onclick=()=>{tgShare(o.text||'Arsinus',url);o.onShare?.()};
 m.querySelector('[data-copy]').onclick=async e=>{try{await navigator.clipboard.writeText(url);o.onShare?.();e.target.textContent='Скопировано'}catch{arsCopyFallback('Скопируй ссылку',url)}};
}
function shareBtn(label,o){const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=(label||'').replace('📸','').trim()||'Поделиться';b.onclick=async()=>{b.disabled=true;try{await shareCard(typeof o==='function'?o():o)}finally{b.disabled=false}};return b}

/* =================== ТЕСТ «КАКОЙ У ТЕБЯ БАЛЛ» =================== */
const QZ_N=[1,2,3,4,5,6,7,8,9,10,11,12],QZ_T=2700;let QZ=null;
function renderQuiz(){const box=$('tab-quiz');if(!box)return;if(QZ&&!QZ.done)return quizStep();if(QZ&&QZ.done)return QZ.test==null?quizSelf():quizResult();
 const last=store.get('ars-quiz',null);
 box.innerHTML=`<div class="runlobby"><div class="big-emoji">🎯</div><h3>Какой у тебя балл ЕГЭ?</h3><p class="muted">Вся первая часть: 12 задач, по одной на каждый номер, 45 минут (на экзамене на неё обычно уходит час). Потом честно отметишь, что решаешь из второй части. Получишь коридор баллов и темы, которые стоит подтянуть. Закончить можно раньше.</p>
  <div class="runstats"><div><b>12</b><span>задач</span></div><div><b>45:00</b><span>минут</span></div><div><b>${last?last.test:'?'}</b><span>${last?'прошлый результат':'твой балл'}</span></div></div>
  <button class="btn red" type="button" id="qzGo">Начать тест</button></div>`;
 $('qzGo').onclick=()=>{QZ={tasks:QZ_N.map((n,i)=>{const g=G[n]();return{id:'qz'+Date.now()+i,n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg}}),i:0,ok:[],ans:[],t0:Date.now()};
  clearInterval(renderQuiz.t);renderQuiz.t=setInterval(()=>{if(!QZ||QZ.done)return clearInterval(renderQuiz.t);const left=QZ_T-Math.floor((Date.now()-QZ.t0)/1000);const c=$('qzClock');if(c)c.textContent=mmss(Math.max(0,left));if(left<=0)quizFinish()},500);quizStep()}}
function quizStep(){const box=$('tab-quiz'),t=QZ.tasks[QZ.i];const left=Math.max(0,QZ_T-Math.floor((Date.now()-QZ.t0)/1000));
 box.innerHTML=`<div class="runbar"><div><span class="eyebrow">Задача</span><b>${QZ.i+1} / 12</b></div><div class="qzdots">${QZ.tasks.map((_,k)=>`<i class="${k<QZ.i?(QZ.ok[k]?'ok':'bad'):k===QZ.i?'cur':''}"></i>`).join('')}</div><div><span class="eyebrow">Осталось</span><b id="qzClock">${mmss(left)}</b></div></div><div class="tasks" id="qzTask"></div>`;
 const c=taskCard(t,{exam:true});const tools=c.querySelector('.tools');const inp=c.querySelector('input');
 const go=skip=>{const v=skip?null:parse(inp.value);if(!skip&&v===null){inp.focus();toast('Впиши ответ числом или нажми «Пропустить»');return}
  const ok=v!==null&&near(v,t.a);QZ.ok[QZ.i]=ok;if(!ok)srsAdd(t);QZ.ans[QZ.i]=skip?'':inp.value.trim();
  const st=stats[t.n]||(stats[t.n]={ok:0,all:0});st.all++;if(ok)st.ok++;countToday(t.n);save();
  c.classList.add(ok?'ok':'bad');c.querySelector('.verdict').textContent=ok?'верно!':'ответ: '+fmt(t.a);inp.disabled=true;tools.innerHTML='';
  setTimeout(()=>{if(!QZ||QZ.done)return;QZ.i++;if(QZ.i>=QZ.tasks.length)quizFinish();else quizStep()},ok?500:1100)};
 const a=document.createElement('button');a.type='button';a.className='btn sm red';a.textContent='Ответить';a.onclick=()=>go(false);
 const s=document.createElement('button');s.type='button';s.className='btn sm ghost';s.textContent='Пропустить';s.onclick=()=>go(true);
 tools.innerHTML='';tools.append(a,s);inp.addEventListener('keydown',e=>{if(e.key==='Enter')a.click()});
 $('qzTask').appendChild(c);setTimeout(()=>inp.focus({preventScroll:true}),60)}
function quizFinish(){if(!QZ||QZ.done)return;clearInterval(renderQuiz.t);QZ.done=true;gameEv('quiz');QZ.time=Math.min(QZ_T,Math.round((Date.now()-QZ.t0)/1000));
 QZ.k=QZ.ok.filter(Boolean).length;QZ.self={};quizSelf();$('trainer').scrollIntoView({behavior:reduce?'auto':'smooth'})}
/* вторая часть: самооценка. «Решаю» ≈ 70% баллов номера (проверка строгая), «иногда» ≈ 30% */
const QZ_W={y:.7,s:.3,n:0};
function quizSelf(){const box=$('tab-quiz');
 box.innerHTML=`<div class="runlobby"><div class="eyebrow">Первая часть: ${QZ.k} из 12 за ${mmss(QZ.time)}</div><h3>Теперь вторая часть</h3><p class="muted">Отметь честно, как у тебя с этими номерами. Решать их здесь не нужно: на них уходит по 15–30 минут.</p>
  <div class="qzself">${[13,14,15,16,17,18,19].map(n=>`<div class="qzs"><span><b>№${n}</b> ${TOP[n]} <em>${MAXP[n]} б.</em></span><div class="seg" data-n="${n}">${[['y','Решаю'],['s','Иногда'],['n','Нет']].map(([k,l])=>`<button type="button" data-k="${k}" aria-pressed="${QZ.self[n]===k}">${l}</button>`).join('')}</div></div>`).join('')}</div>
  <button class="btn red" type="button" id="qzCalc">Показать прогноз</button></div>`;
 box.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{const n=b.parentElement.dataset.n;QZ.self[n]=b.dataset.k;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('qzCalc').onclick=()=>{
  // часть 1: каждая верная задача = 1 первичный балл; одна задача на номер, поэтому погрешность ±1–2
  let p2=0;for(let n=13;n<=19;n++)p2+=MAXP[n]*QZ_W[QZ.self[n]||'n'];
  const k=QZ.k,prim=k+p2,err=1+Math.round(Math.sqrt(k*(12-k)/12)+p2*.25);
  QZ.prim=Math.round(prim);QZ.lo=toTest(Math.max(0,Math.round(prim-err)));QZ.hi=toTest(Math.min(32,Math.round(prim+err)));QZ.test=toTest(QZ.prim);
  const prev=store.get('ars-quiz',null);store.set('ars-quiz',{test:QZ.test,k,date:Date.now(),best:Math.max(QZ.test,prev?prev.best||prev.test:0)});
  if(k>=9)celebrate();checkAch();quizResult()}}
function quizResult(){const box=$('tab-quiz');const weak=[...new Set(QZ.tasks.filter((t,i)=>!QZ.ok[i]).map(t=>t.n))];
 const verdict=QZ.test>=80?'Это уровень на 80+. Осталось добить вторую часть.':QZ.test>=60?'Хорошая база! Подтяни темы ниже — и 70+ реально.':QZ.test>=40?'Порог пройден, но запаса мало. План ниже поможет.':'Есть над чем поработать — начни с тем ниже, это быстро даёт баллы.';
 box.innerHTML=`<div class="runlobby"><div class="eyebrow">Твой прогноз на ЕГЭ</div><div class="qzbig">${QZ.lo===QZ.hi?QZ.lo:QZ.lo+'–'+QZ.hi}</div><h3>≈${QZ.prim} первичных · первая часть ${QZ.k}/12</h3><p class="muted">${verdict} Это коридор, а не точное число: по одной задаче на номер, а вторая часть посчитана по твоей самооценке. Точнее покажет полный пробник.</p>
  ${weak.length?`<div class="eyebrow">Подтянуть</div><div class="chips qzweak">${weak.map(n=>`<button type="button" class="chip" data-n="${n}">№${n} · ${TOP[n]}</button>`).join('')}</div>`:''}
  <div class="ctas" style="justify-content:center" id="qzActs"><button class="btn ghost" type="button" id="qzPlan">Составить план</button><button class="btn ghost" type="button" id="qzAgain">Пройти ещё раз</button></div>
  <button class="linkbtn" type="button" id="qzRev">Показать решения</button></div><div class="tasks" id="qzReview"></div>`;
 $('qzActs').prepend(shareBtn('📸 Поделиться баллом',()=>({kicker:'Мой прогноз на ЕГЭ',emoji:'🎯',big:QZ.lo+'–'+QZ.hi,sub:`Первая часть ЕГЭ: ${QZ.k} из 12. Узнай свой балл`,cta:'А какой балл у тебя?',text:`Мой прогноз на ЕГЭ по профилю — ${QZ.lo}–${QZ.hi} баллов. Проверь свой:`,url:HOME+'?quiz=1&utm_source=quiz'})));
 $('qzActs').firstChild.className='btn red';
 box.querySelectorAll('.qzweak [data-n]').forEach(b=>b.onclick=()=>{setTab('num');openNum(+b.dataset.n,0);$('numHead').scrollIntoView({behavior:reduce?'auto':'smooth'})});
 $('qzPlan').onclick=()=>{setTab('num');planForm();$('plan').scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})};
 $('qzAgain').onclick=()=>{QZ=null;renderQuiz()};
 $('qzRev').onclick=()=>{const w=$('qzReview');if(w.childElementCount){w.innerHTML='';return}QZ.tasks.forEach((t,i)=>{const c=taskCard(t,{exam:true});const inp=c.querySelector('input');inp.value=QZ.ans[i]||'';inp.disabled=true;c.classList.add(QZ.ok[i]?'ok':'bad');
  c.querySelector('.verdict').textContent=QZ.ok[i]?'верно!':'ответ: '+fmt(t.a);const so=c.querySelector('.sol');so.hidden=false;const v=parse(inp.value);so.innerHTML=(!QZ.ok[i]&&v!==null?mistakeHint(v,t):'')+'<b>Решение.</b> '+t.sol;tex(so);w.appendChild(c)})}}

/* =================== БЛИЦ: 2 МИНУТЫ, КРУПНО — УДОБНО ЗАПИСЫВАТЬ ЭКРАН =================== */
const BZ_N=[2,4,6,7,8,9,11],BZ_T=120;let BZ=null;
function blitzStart(){BZ={score:0,miss:0,t0:Date.now(),T:BZ_T+30*gameUse('time')};if(BZ.T>BZ_T)toast('⏱️ +30 секунд из магазина');clearInterval(blitzStart.t);
 blitzStart.t=setInterval(()=>{if(!BZ)return clearInterval(blitzStart.t);const left=(BZ.T||BZ_T)-(Date.now()-BZ.t0)/1000;const c=$('bzClock');if(c){c.textContent=mmss(Math.max(0,Math.ceil(left)));c.classList.toggle('hot',left<=10)}if(left<=0)blitzEnd()},200);blitzNext()}
function blitzNext(){if(!BZ)return;const box=$('tab-run');let g,n;for(let k=0;k<30;k++){n=BZ_N[Math.floor(Math.random()*BZ_N.length)];g=G[n]();if(!g.svg)break}
 const t={id:'bz'+Date.now(),n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg};
 box.innerHTML=`<div class="runbar blitzbar"><div><span class="eyebrow">Верно</span><b id="bzScore">${BZ.score}</b></div><div class="bzclock" id="bzClock">${mmss(Math.max(0,Math.ceil((BZ.T||BZ_T)-(Date.now()-BZ.t0)/1000)))}</div><div><span class="eyebrow">Рекорд</span><b>${store.get('ars-blitz-best',0)}</b></div></div><div class="tasks blitz" id="bzTask"></div>`;
 const c=taskCard(t,{exam:true});const tools=c.querySelector('.tools'),inp=c.querySelector('input');tools.innerHTML='';
 const go=skip=>{if(!BZ)return;const v=skip?null:parse(inp.value);if(!skip&&v===null){inp.focus();return}const ok=v!==null&&near(v,t.a);
  if(ok)BZ.score++;else BZ.miss++;const st=stats[t.n]||(stats[t.n]={ok:0,all:0});if(!skip){st.all++;if(ok)st.ok++;countToday(t.n);save()}
  c.classList.add(ok?'ok':'bad');c.querySelector('.verdict').textContent=ok?'верно!':'ответ: '+fmt(t.a);inp.disabled=true;tools.innerHTML='';setTimeout(blitzNext,ok?250:900)};
 const a=document.createElement('button');a.type='button';a.className='btn red';a.textContent='Ответ';a.onclick=()=>go(false);
 const s=document.createElement('button');s.type='button';s.className='btn ghost';s.textContent='Пропустить';s.onclick=()=>go(true);tools.append(a,s);
 inp.addEventListener('keydown',e=>{if(e.key==='Enter')a.click()});$('bzTask').appendChild(c);setTimeout(()=>inp.focus({preventScroll:true}),40)}
function blitzEnd(){if(!BZ)return;clearInterval(blitzStart.t);const r=BZ;BZ=null;gameEv('blitz',{score:r.score});const best=store.get('ars-blitz-best',0),rec=r.score>best;if(rec){store.set('ars-blitz-best',r.score);celebrate()}checkAch();
 const box=$('tab-run');box.innerHTML=`<div class="runlobby"><div class="big-emoji">${rec?'⚡':'⏱'}</div><h3>${rec?'Новый рекорд блица!':'Время вышло'}</h3><div class="qzbig">${r.score}</div><p class="muted">верных за 2 минуты · рекорд ${Math.max(best,r.score)}</p>
  <div class="ctas" style="justify-content:center" id="bzActs"><button class="btn ghost" type="button" id="bzAgain">Ещё раз</button><button class="btn ghost" type="button" id="bzOut">Выйти</button></div></div>`;
 const sb=shareBtn('📸 Поделиться',{kicker:'Блиц ЕГЭ · 2 минуты',emoji:'⚡',big:String(r.score),sub:`${r.score} ${plural(r.score,'верный ответ','верных ответа','верных ответов')} за 2 минуты. Побьёшь?`,text:`Решил ${r.score} задач ЕГЭ за 2 минуты в блице Arsinus. Побьёшь?`,url:HOME+'?utm_source=blitz#trainer'});sb.className='btn red';$('bzActs').prepend(sb);
 $('bzAgain').onclick=blitzStart;$('bzOut').onclick=()=>{RUN=null;renderRun()}}

/* =================== АЧИВКИ =================== */
const okSum=()=>Object.values(stats).reduce((s,x)=>s+(x&&x.ok||0),0);
const dmax=()=>{const st=store.get('ars-daily',{})||{};const m=Math.max(store.get('ars-dmax',0)||0,st.best||0,st.streak||0);store.set('ars-dmax',m);return m};
const ACH=[
 ['first','✓','Первый ответ','Реши первую задачу',()=>okSum()>=1],
 ['ok10','✏️','Разогрев','10 верных ответов',()=>okSum()>=10],
 ['ok100','100','Сто решений','100 верных ответов',()=>okSum()>=100],
 ['ok500','500','Пятьсот решений','500 верных ответов',()=>okSum()>=500],
 ['all12','🗺️','Вся первая часть','Верный ответ в каждом номере 1–12',()=>Array.from({length:12},(_,i)=>i+1).every(n=>(stats[n]||{}).ok>0)],
 ['day3','🔥','Три дня подряд','Задача дня 3 дня подряд',()=>dmax()>=3],
 ['day7','🔥','Неделя','Задача дня 7 дней подряд',()=>dmax()>=7],
 ['day30','🌋','Месяц','Задача дня 30 дней подряд',()=>dmax()>=30],
 ['run10','🏃','Марафонец','10 подряд в марафоне',()=>store.get('ars-run-best',0)>=10],
 ['run25','25','Без ошибок','25 подряд в марафоне',()=>store.get('ars-run-best',0)>=25],
 ['blitz10','⚡','Молния','10 верных в блице',()=>store.get('ars-blitz-best',0)>=10],
 ['duel','⚔️','Дуэлянт','Победи друга в дуэли',()=>store.get('ars-duel-wins',0)>=1],
 ['quiz','🎯','Знаю свой балл','Пройди тест «Какой у тебя балл»',()=>!!store.get('ars-quiz',null)],
 ['exam','📝','Боевое крещение','Напиши пробник',()=>Object.keys(exams).length>0],
 ['exam70','🏆','70+','70+ тестовых в пробнике',()=>Object.values(exams).some(e=>e&&e.score!=null&&!e.custom&&toTest(e.score)>=70)],
 ['plan','📅','По плану','Выполни дневной план',()=>store.get('ars-plan-days',0)>=1],
 ['plan7','🗓️','Режим','7 дней по плану',()=>store.get('ars-plan-days',0)>=7],
 ['lab','🔬','Исследователь','Открой все тренажёры лаборатории',()=>(store.get('ars-labs',[])||[]).length>=4],
 ['owl','🦉','Сова','Реши задачу между полуночью и 5 утра',()=>{const h=new Date().getHours();if(h<5&&okSum()>0)store.set('ars-owl',1);return !!store.get('ars-owl',0)}],
 ['ok1000','🚀','Тысяча','1000 верных ответов',()=>okSum()>=1000],
 ['run50','🏅','Ультрамарафон','50 подряд в марафоне',()=>store.get('ars-run-best',0)>=50],
 ['blitz15','🌩️','Гроза блица','15 верных в блице',()=>store.get('ars-blitz-best',0)>=15],
 ['duel5','🥇','Чемпион дуэлей','5 побед в дуэлях',()=>store.get('ars-duel-wins',0)>=5],
 ['exam3','📚','Три пробника','Напиши 3 пробника',()=>Object.keys(exams).length>=3],
 ['exam80','👑','80+','80+ тестовых в пробнике',()=>Object.values(exams).some(e=>e&&e.score!=null&&!e.custom&&toTest(e.score)>=80)],
 ['p2','✍️','Вторая часть','Баллы за задание второй части',()=>Object.values(p2s).some(x=>x&&x.sum>0)],
 ['all19','🌍','Весь ЕГЭ','Баллы в каждом номере с 1 по 19',()=>Array.from({length:12},(_,i)=>i+1).every(n=>(stats[n]||{}).ok>0)&&Array.from({length:7},(_,i)=>i+13).every(n=>(p2s[n]||{}).sum>0)],
 ['lvl5','⭐','Хорошист','Дойди до 5 уровня',()=>gLevel((store.get('ars-game',{})||{}).xp)>=5],
 ['lvl10','🌟','Легенда ЕГЭ','Дойди до 10 уровня',()=>gLevel((store.get('ars-game',{})||{}).xp)>=10],
 ['rich','💰','Копилка','Накопи 1000 арсиков',()=>((store.get('ars-game',{})||{}).bal||0)>=1000],
 ['buy','🛒','Первая покупка','Купи что-нибудь в магазине наград',()=>{const g=store.get('ars-game',{})||{};return Object.values(g.items||{}).some(x=>x>0)||(g.skins||[]).length>0||(g.vars||[]).length>0||!!g.proUntil||!!g.ana}],
 ['friend','🤝','Командный игрок','Друг пришёл по твоей ссылке',()=>((store.get('ars-game',{})||{}).refs||[]).length>=1]];
function checkAch(silent){const un=store.get('ars-ach',{})||{};const fresh=[],ids=[];
 ACH.forEach(([id,,name,,test])=>{if(!un[id]){let ok=false;try{ok=test()}catch(e){}if(ok){un[id]=Date.now();fresh.push(name);ids.push(id)}}});
 if(fresh.length){store.set('ars-ach',un);if(!silent){toast('Новое достижение · '+fresh.join(', '));celebrate(70);gameEv('ach',{n:fresh.length,ids})}renderAch()}}
function renderAch(){['achBox','achBoxG'].forEach(i=>{const b=$(i);if(b)renderAchIn(b)})}
function renderAchIn(box){const un=store.get('ars-ach',{})||{};const n=ACH.filter(a=>un[a[0]]).length;
 box.innerHTML=`<div class="pcard"><h3>Достижения · ${n} из ${ACH.length}</h3><p class="muted">Нажми на достижение, чтобы поделиться результатом.</p><div class="achs">${ACH.map(([id,e,name,desc])=>`<button type="button" class="ach${un[id]?' on':''}" data-a="${id}" ${un[id]?'':'disabled'} title="${desc}"><span>${e}</span><b>${name}</b><small>${desc}</small></button>`).join('')}</div></div>`;
 box.querySelectorAll('.ach.on').forEach(b=>b.onclick=()=>{const a=ACH.find(x=>x[0]===b.dataset.a);shareCard({kicker:'Достижение',emoji:a[1],big:a[2],sub:a[3],text:`Новое достижение в подготовке к ЕГЭ: «${a[2]}»`,url:HOME+'?utm_source=ach'})})}
addEventListener('ars-engaged',()=>checkAch());

/* =================== БИТВА ШКОЛ =================== */
async function renderSchools(){const box=$('schoolBox');if(!box)return;
 if(!ONLINE){box.innerHTML='';return}
 box.innerHTML=`<div class="pcard"><h3>🏫 Битва школ</h3><p class="muted">Загружаю рейтинг…</p></div>`;
 const r=await api('/api/schools').catch(()=>null);const d=r&&r.ok?r.data:{top:[],mine:null,total:0};const my=ME&&ME.school;
 box.innerHTML=`<div class="pcard"><h3>🏫 Битва школ</h3><p class="muted">Очки школы — верные ответы всех её учеников в тренажёре. Позови одноклассников и поднимите школу в топ.</p>
  ${d.mine?`<div class="schmine">Твоя школа на <b>${d.mine.place} месте</b> из ${d.total} · ${d.mine.points} очков · ${d.mine.members} ${plural(d.mine.members,'ученик','ученика','учеников')}</div>`:''}
  <div class="schtop">${d.top.length?d.top.map(s=>`<div class="${d.mine&&d.mine.place===s.place?'me':''}"><b>${s.place<=3?['🥇','🥈','🥉'][s.place-1]:s.place}</b><span>${esc(s.name)}</span><em>${s.points}</em></div>`).join(''):'<p class="muted">Пока ни одной школы — стань первым!</p>'}</div>
  ${ME?`<form class="schform" id="schF"><input id="schCity" maxlength="40" placeholder="Город" value="${esc(my?my.city:'')}" aria-label="Город"><input id="schName" maxlength="60" placeholder="Школа, например: школа 57 или лицей 2" value="${esc(my?my.name:'')}" aria-label="Школа"><button class="btn sm red" type="submit">${my?'Сохранить':'Играть за школу'}</button></form>`
   :`<button class="btn sm red" type="button" id="schLogin">Войти через VK и играть за свою школу</button>`}
  <div class="ctas" id="schActs"></div></div>`;
 if($('schLogin'))$('schLogin').onclick=()=>location.href='/auth/vk';
 if($('schF'))$('schF').onsubmit=async e=>{e.preventDefault();const r2=await api('/api/school',{method:'PUT',body:{city:$('schCity').value,school:$('schName').value}}).catch(()=>null);
  if(r2&&r2.ok){ME.school=r2.data.school;toast(r2.data.school?'Ты играешь за свою школу! Позови одноклассников':'Школа убрана');checkAch();renderSchools()}else toast((r2&&r2.data&&r2.data.error)||'Не получилось сохранить')};
 if(d.mine)$('schActs').appendChild(shareBtn('📸 Позвать одноклассников',{kicker:'Битва школ · ЕГЭ',emoji:'🏫',big:d.mine.place+' место',sub:`${d.mine.name}: ${d.mine.points} очков. Помоги своей школе подняться в рейтинге`,cta:'Играй за свою школу',text:`Наша школа на ${d.mine.place} месте в битве школ по ЕГЭ. Заходи и помогай:`,url:HOME+'?utm_source=school#trainer'}))}

/* =================== РЕКЛАМА (РСЯ) И СОГЛАСИЕ НА COOKIE =================== */
/* Реклама показывается только бесплатным пользователям и только после согласия на cookie. В PRO рекламы нет. */
function adsInit(){const ads=ONLINE&&CONF.ads&&CONF.ads.rsy;if(!ads||!ads.length)return;
 document.documentElement.classList.add('has-ads');if(isPro())return;
 const c=store.get('ars-consent',null);if(!c)return consentBanner();
 if(c!=='all')return;
 const slots=[...document.querySelectorAll('.adslot')];slots.forEach((s,i)=>{if(!ads[i])return;s.hidden=false;s.querySelector('.adin').id='yandex_rtb_'+ads[i]});
 window.yaContextCb=window.yaContextCb||[];
 slots.forEach((s,i)=>{if(ads[i])window.yaContextCb.push(()=>{try{Ya.Context.AdvManager.render({blockId:ads[i],renderTo:'yandex_rtb_'+ads[i]})}catch(e){}})});
 const sc=document.createElement('script');sc.src='https://yandex.ru/ads/system/context.js';sc.async=true;document.head.appendChild(sc)}
function consentBanner(){if($('consent'))return;const b=document.createElement('div');b.id='consent';b.className='consent';b.setAttribute('role','dialog');b.setAttribute('aria-label','Cookie');
 b.innerHTML=`<p>Мы используем cookie: обязательные — для входа, и рекламные — чтобы показывать рекламу Яндекса бесплатным пользователям. <a href="/privacy">Подробнее</a></p><div class="ctas"><button class="btn sm red" type="button" data-c="all">Принять</button><button class="btn sm ghost" type="button" data-c="min">Только обязательные</button></div>`;
 document.body.appendChild(b);b.querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{store.set('ars-consent',x.dataset.c);b.remove();adsInit()})}
