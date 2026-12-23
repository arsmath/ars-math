/* =================== УМНЫЕ ПОДСКАЗКИ ПО ОШИБКАМ =================== */
/* Сравниваем неверный ответ с правильным и узнаём типичные промахи: знак, проценты, запятая, «противоположное событие»… */
function mistakeHint(v,t){const k=mistakeKind(v,t.a);
 if(k){const m=store.get('ars-mist',{})||{};m[k]=(m[k]||0)+1;store.set('ars-mist',m);
  const again=m[k]>=3?` <em>Эта ошибка у тебя уже ${m[k]}-й раз — обрати внимание.</em>`:'';
  return`<div class="mhint"><b>🧭 Где ошибка?</b> ${MISTAKE[k]}${again}</div>`}
 return TOPIC_TIP[t.n]?`<div class="mhint soft"><b>🧭 Совет.</b> ${TOPIC_TIP[t.n]}</div>`:''}

/* счётчик задач за сегодня по номерам — для плана подготовки */
function countToday(n){const d=dayStr();let c=store.get('ars-today',null);if(!c||c.d!==d)c={d,n:{}};c.n[n]=(c.n[n]||0)+1;store.set('ars-today',c)}
function todayCnt(n){const c=store.get('ars-today',null);return c&&c.d===dayStr()?(c.n[n]||0):0}

/* =================== ПЛАН ДО ЭКЗАМЕНА =================== */
/* наборы номеров совпадают с блоком «Цели» на главной (B15): 90+ — вариант без параметра */
const P1A=[1,2,3,4,5,6,7,8,9,10,11,12];
const PLAN_ON={40:[1,2,3,4,6,7,8,10],70:[...P1A,13],80:[...P1A,13,15,16,19],90:[...P1A,13,14,15,16,17]};
function planCalc(p){const days=Math.max(0,Math.ceil((new Date(p.date+'T09:00:00')-new Date())/864e5));
 const on=PLAN_ON[p.goal]||PLAN_ON[70];const acc=n=>{const s=stats[n];return s&&s.all>=3?s.ok/s.all:null};
 const need=on.filter(n=>n<=12).map(n=>{const a=acc(n);return{n,a,w:a===null?.7:1-a}}).sort((x,y)=>y.w-x.w);
 const ready=Math.round(need.reduce((s,x)=>s+(x.a||0),0)/need.length*100);
 const per=days>180?6:days>60?9:12;
 // слабые темы первыми; каждый день набор немного меняется, чтобы повторять всё
 const weak=need.filter(x=>x.a===null||x.a<.85);const pool=weak.length>=3?weak:need;const k=Math.min(3,pool.length);
 const top=pool.slice(0,Math.min(pool.length,6));const sh=parseInt(dayStr().replace(/-/g,''),10)%Math.max(1,top.length);
 const pick=[];for(let i=0;i<k;i++)pick.push(top[(sh+i)%top.length]);
 const wsum=pick.reduce((s,x)=>s+x.w+.2,0);const items=pick.map(x=>({n:x.n,cnt:Math.max(2,Math.round(per*(x.w+.2)/wsum))}));
 const p2=on.filter(n=>n>12);let p2n=null;if(p2.length){const sc=n=>{const q=p2s[n];return q&&q.max?q.sum/q.max:0};p2n=p2.slice().sort((x,y)=>sc(x)-sc(y))[sh%Math.min(2,p2.length)]}
 return{days,ready,items,p2n,need}}
function renderPlan(){const box=$('plan');if(!box)return;const p=store.get('ars-plan',null);
 if(!p){box.innerHTML=`<div class="plancard intro"><div><div class="eyebrow">План подготовки</div><b>Скажи цель и дату — посчитаю, что решать каждый день</b><p class="muted">План строится по твоим слабым номерам и пересчитывается сам, когда ты решаешь задачи.</p></div><button class="btn sm red" type="button" id="planGo">Составить план</button></div>`;$('planGo').onclick=()=>planForm();return}
 const c=planCalc(p);const doneAll=c.items.every(x=>todayCnt(x.n)>=x.cnt);
 if(doneAll&&store.get('ars-plan-last','')!==dayStr()){store.set('ars-plan-last',dayStr());store.set('ars-plan-days',(store.get('ars-plan-days',0)||0)+1);setTimeout(()=>{celebrate();toast('План на сегодня выполнен! 🎉');checkAch()},300)}
 box.innerHTML=`<div class="plancard${doneAll?' done':''}"><div class="plhead"><div><div class="eyebrow">Твой план · цель ${p.goal}+ · до ЕГЭ ${c.days} ${plural(c.days,'день','дня','дней')}</div><b>${doneAll?'План на сегодня выполнен 🎉':'Сегодня по плану'}</b></div><button class="linkbtn" type="button" id="planEdit">изменить</button></div>
  <div class="plitems">${c.items.map(x=>{const d=Math.min(todayCnt(x.n),x.cnt);return`<button type="button" class="plit${d>=x.cnt?' ok':''}" data-n="${x.n}"><b>№${x.n}</b><span>${TOP[x.n]}</span><em>${d}/${x.cnt}</em><i style="width:${Math.round(d/x.cnt*100)}%"></i></button>`}).join('')}
  ${c.p2n?`<button type="button" class="plit p2" data-n="${c.p2n}"><b>№${c.p2n}</b><span>${TOP[c.p2n]} · вторая часть</span><em>1 задача</em></button>`:''}</div>
  <div class="plfoot"><span>Готовность первой части к цели: <b>${c.ready}%</b></span><div class="track"><i style="width:${c.ready}%" class="${c.ready>=80?'g':c.ready>=50?'y':'r'}"></i></div></div></div>`;
 box.querySelectorAll('.plit').forEach(b=>b.onclick=()=>{openNum(+b.dataset.n,0);$('numHead').scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})});
 $('planEdit').onclick=()=>planForm()}
function plural(n,a,b,c){n=Math.abs(n)%100;const m=n%10;return n>10&&n<20?c:m===1?a:m>=2&&m<=4?b:c}
function planForm(){const p=store.get('ars-plan',null)||{goal:70,date:'2027-06-01'};const box=$('plan');
 box.innerHTML=`<form class="plancard" id="planF"><div class="eyebrow">План подготовки</div><b>На сколько баллов целишься?</b>
  <div class="chips" id="planGoal">${[40,70,80,90].map(g=>`<button type="button" class="chip" data-g="${g}" aria-pressed="${g===p.goal}">${g}+</button>`).join('')}</div>
  <label class="plrow">Дата экзамена <input type="date" id="planDate" value="${p.date}" required></label>
  <p class="muted" style="margin:0">Точную дату смотри в расписании ЕГЭ на 2027 год, когда его опубликуют.</p>
  <div class="ctas"><button class="btn sm red" type="submit">Сохранить план</button>${store.get('ars-plan',null)?'<button class="btn sm ghost" type="button" id="planDel">Удалить план</button>':''}</div></form>`;
 let goal=p.goal;$('planGoal').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{goal=+b.dataset.g;$('planGoal').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b))});
 $('planF').onsubmit=e=>{e.preventDefault();const d=$('planDate').value;if(!d||new Date(d)<new Date(dayStr())){toast('Выбери дату в будущем');return}store.set('ars-plan',{goal,date:d});renderPlan();toast('План готов! Он будет подстраиваться под твои результаты')};
 if($('planDel'))$('planDel').onclick=()=>{store.set('ars-plan',null);renderPlan()}}

/* =================== ДУЭЛЬ ПО ССЫЛКЕ =================== */
/* Ссылка #duel=зерно.счёт.секунды.имя — у друга те же 5 задач, сервер не нужен */
let DUEL=null;
function duelTasks(seed){return seeded(seed,()=>{const all=[1,2,3,4,5,6,7,8,9,10,11,12];const nums=[];while(nums.length<5){const n=all.splice(Math.floor(Math.random()*all.length),1)[0];nums.push(n)}nums.sort((a,b)=>a-b);
 return nums.map((n,i)=>{const g=G[n]();return{id:'du'+seed+'_'+i,n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg}})})}
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function duelFromHash(){const m=/^#duel=(\d+)\.(\d)\.(\d+)(?:\.u(\d+))?(?:\.s([0-9a-f]{10}))?\.?(.*)$/.exec(location.hash);if(!m)return null;let name='Друг';try{name=decodeURIComponent(m[6]).slice(0,30)||'Друг'}catch(e){}return{seed:+m[1]>>>0,score:+m[2],time:+m[3],uid:m[4]||'',sig:m[5]||'',name}}
/* свои результаты дуэлей по зерну: открыл ссылку на уже сыгранную дуэль — сразу видишь сравнение */
const duelMine=seed=>(store.get('ars-duels',{})||{})[seed]||null;
function duelOpen(ch){const mine=duelMine(ch.seed),me=window.TG_UID||'',base={seed:ch.seed,tasks:duelTasks(ch.seed),res:mine,play:false};
 if(mine&&(ch.uid&&ch.uid===me||!ch.uid&&ch.score===mine.score&&ch.time===mine.time))DUEL=base; // своя ссылка
 else DUEL=mine?{...base,challenge:ch}:{challenge:ch}}
/* незаконченная дуэль переживает перезагрузку (B5): зерно, время старта, соперник и ответы — в ars-duel-run */
const DRUN='ars-duel-run';
function duelRun(){const r=store.get(DRUN,null);if(!r||typeof r.seed!=='number'||!(Date.now()-r.t0<6*36e5)||duelMine(r.seed)){if(r)store.set(DRUN,null);return null}return r}
function renderDuel(){const box=$('tab-duel');if(!box)return;
 if(!(DUEL&&DUEL.play)){const run=duelRun();if(run&&!(DUEL&&DUEL.res)&&(!DUEL||!DUEL.challenge||DUEL.challenge.seed===run.seed)){DUEL={challenge:run.ch||(DUEL&&DUEL.challenge)||undefined};return duelPlay(run.seed,run)}}
 const ch=DUEL&&DUEL.challenge;
 if(DUEL&&DUEL.play)return;
 if(DUEL&&DUEL.res)return duelResult();
 const nm=esc(store.get('ars-name','')||'');
 box.innerHTML=`<div class="runlobby"><div class="big-emoji">⚔️</div><h3>${ch?`${esc(ch.name)} вызывает тебя на дуэль`:'Дуэль с другом'}</h3>
  <p class="muted">${ch?`Результат соперника: <b>${ch.score} из 5</b> за <b>${mmss(ch.time)}</b>. У тебя будут те же 5 задач. Больше верных — победа, при равенстве решает время.`:'5 задач первой части, одинаковых для обоих. Решаешь и отправляешь ссылку другу. Он решает те же задачи, а бот пришлёт тебе, кто победил. Можно скинуть в беседу класса.'}</p>
  <label class="plrow" style="justify-content:center">Твоё имя <input id="duelName" maxlength="20" value="${nm}" placeholder="например, Арсений"></label>
  <button class="btn red" type="button" id="duelGo">${ch?'Принять вызов':'Начать дуэль'}</button>${ch?'<div style="margin-top:10px"><button class="linkbtn" type="button" id="duelNew">или начать свою дуэль</button></div>':''}</div>`;
 $('duelGo').onclick=()=>{const name=$('duelName').value.trim().slice(0,20);if(!name){$('duelName').focus();toast('Напиши имя — его увидит соперник');return}store.set('ars-name',name);
  const seed=ch?ch.seed:(crypto.getRandomValues(new Uint32Array(1))[0]%1e6);duelPlay(seed)};
 if($('duelNew'))$('duelNew').onclick=()=>{DUEL=null;history.replaceState(null,'',location.pathname+location.search);renderDuel()}}
function duelPlay(seed,run){const box=$('tab-duel');const tasks=duelTasks(seed);DUEL={...(DUEL||{}),seed,tasks,play:true,t0:run?run.t0:Date.now()};
 const runSave=()=>{const c=$('duelTasks');store.set(DRUN,{seed,t0:DUEL.t0,ch:DUEL.challenge||null,ans:c?[...c.children].map(x=>x.querySelector('input').value.slice(0,20)):[]})};if(typeof tgSign==='function'&&window.TG_UID){DUEL.sig=null;tgSign('d',seed).then(t=>{if(DUEL&&DUEL.seed===seed)DUEL.sig=t})}
 box.innerHTML=`<div class="runbar"><div><span class="eyebrow">Дуэль</span><b>5 задач</b></div><div><span class="eyebrow">Время</span><b id="duelClock">0:00</b></div>${DUEL.challenge?`<div><span class="eyebrow">${esc(DUEL.challenge.name)}</span><b>${DUEL.challenge.score}/5 · ${mmss(DUEL.challenge.time)}</b></div>`:''}</div><div class="tasks" id="duelTasks"></div><div class="tfoot"><button class="btn red" type="button" id="duelDone">Завершить и сравнить</button></div>`;
 tasks.forEach((t,i)=>{const c=taskCard(t,{exam:true});if(run&&run.ans&&run.ans[i])c.querySelector('input').value=run.ans[i];$('duelTasks').appendChild(c)});
 $('duelTasks').addEventListener('input',runSave);runSave();if(run)toast('Дуэль продолжается — время идёт с начала');
 clearInterval(duelPlay.t);duelPlay.t=setInterval(()=>{const c=$('duelClock');if(!c||!DUEL||!DUEL.play)return clearInterval(duelPlay.t);c.textContent=mmss(Math.round((Date.now()-DUEL.t0)/1000))},1000);
 $('duelDone').onclick=async()=>{const b=$('duelDone');if(b.disabled)return;const cards=[...$('duelTasks').children];const empty=cards.filter(c=>!c.querySelector('input').value.trim()).length;
  if(empty){b.disabled=true;const yes=await arsConfirm(`Без ответа ${empty} ${plural(empty,'задача','задачи','задач')}. Завершить?`,'Завершить');b.disabled=false;if(!yes)return}b.disabled=true;
  clearInterval(duelPlay.t);const time=Math.round((Date.now()-DUEL.t0)/1000);
  const ans=cards.map(c=>c.querySelector('input').value.trim());const ok=tasks.map((t,i)=>{const v=parse(ans[i]);return v!==null&&near(v,t.a)});
  tasks.forEach((t,i)=>{const st=stats[t.n]||(stats[t.n]={ok:0,all:0});st.all++;if(ok[i])st.ok++;else srsAdd(t);countToday(t.n)});save();
  store.set(DRUN,null);  DUEL={...DUEL,play:false,res:{score:ok.filter(Boolean).length,time,ans,ok}};{const all=store.get('ars-duels',{})||{};all[DUEL.seed]=DUEL.res;const ks=Object.keys(all);if(ks.length>30)delete all[ks[0]];store.set('ars-duels',all)}duelNotify();gameEv('duel');duelResult();$('trainer').scrollIntoView({behavior:reduce?'auto':'smooth'})}}
function duelLink(){const r=DUEL.res,name=store.get('ars-name','')||'Я';return HOME+'#duel='+DUEL.seed+'.'+r.score+'.'+r.time+(window.TG_UID?'.u'+window.TG_UID+(DUEL.sig?'.s'+DUEL.sig:''):'')+'.'+encodeURIComponent(name)}
/* сыграл чужой вызов в Телеграме — бот сам напишет автору вызова результат */
function duelNotify(){const ch=DUEL&&DUEL.challenge,r=DUEL&&DUEL.res;if(!ch||!ch.uid||!ch.sig||!r||ch.uid===window.TG_UID||!TGM||!TGM.check)return;
 const W=window.Telegram&&Telegram.WebApp;if(!W||!W.initData)return;const p=/start=([^&]+)/.exec(shareUrl(duelLink()));if(!p)return;
 try{fetch(new URL('duel',TGM.check.replace(/\/?$/,'/')).href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:W.initData,to:ch.uid,seed:String(DUEL.seed),sig:ch.sig,score:r.score,time:r.time,chScore:ch.score,chTime:ch.time,name:store.get('ars-name','')||'',link:p[1]})}).then(x=>x.json()).then(j=>{if(j&&j.ok)toast(`${ch.name} получит твой результат в боте ⚔️`)}).catch(()=>{})}catch(e){}}
function duelResult(){const box=$('tab-duel');const r=DUEL.res,ch=DUEL.challenge,name=store.get('ars-name','')||'Я';
 let verdict='',emo='⚔️';if(ch){const win=r.score>ch.score||(r.score===ch.score&&r.time<ch.time),draw=r.score===ch.score&&r.time===ch.time;emo=draw?'🤝':win?'🏆':'💪';verdict=draw?'Ничья!':win?`Ты победил ${esc(ch.name)}!`:`Победа за ${esc(ch.name)}. Реванш?`;if(win){const key=DUEL.seed+':'+ch.name+':'+ch.score+':'+ch.time,done=store.get('ars-duel-won',[])||[];if(!done.includes(key)){done.push(key);store.set('ars-duel-won',done.slice(-50));celebrate();store.set('ars-duel-wins',(store.get('ars-duel-wins',0)||0)+1);checkAch();gameEv('duelwin')}}}
 const link0=duelLink(),link=shareUrl(link0);
 box.innerHTML=`<div class="runlobby"><div class="big-emoji">${emo}</div><h3>${verdict||`${r.score} из 5 за ${mmss(r.time)}`}</h3>
  ${ch?`<div class="duelvs"><div class="${r.score>ch.score||(r.score===ch.score&&r.time<ch.time)?'w':''}"><span>${esc(name)}</span><b>${r.score}/5</b><em>${mmss(r.time)}</em></div><i>vs</i><div class="${ch.score>r.score||(r.score===ch.score&&ch.time<r.time)?'w':''}"><span>${esc(ch.name)}</span><b>${ch.score}/5</b><em>${mmss(ch.time)}</em></div></div>`:'<p class="muted">Теперь отправь ссылку другу: у него будут те же задачи, а твой результат он увидит до старта.</p>'}
  <div class="ctas" style="justify-content:center"><button class="btn red" type="button" id="duelShare">${ch?'Отправить результат':'Вызвать друга'}</button><button class="btn ghost" type="button" id="duelAgain">Новая дуэль</button></div></div>
  <div class="tasks" id="duelReview"></div>`;
 DUEL.tasks.forEach((t,i)=>{const c=taskCard(t,{exam:true});const inp=c.querySelector('input');inp.value=r.ans[i];inp.disabled=true;c.classList.add(r.ok[i]?'ok':'bad');c.dataset.done=1;
  c.querySelector('.verdict').textContent=r.ok[i]?'верно!':'ответ: '+fmt(t.a);const so=c.querySelector('.sol');so.hidden=false;const v=parse(r.ans[i]);so.innerHTML=(!r.ok[i]&&v!==null?mistakeHint(v,t):'')+'<b>Решение.</b> '+t.sol;tex(so);$('duelReview').appendChild(c)});
 $('duelShare').onclick=async()=>{const text=`${name}: ${r.score} из 5 за ${mmss(r.time)} в дуэли Arsinus по ЕГЭ. Сможешь лучше? ⚔️`;
  if(tgShare(text,link0))return;
  if(navigator.share){try{await navigator.share({title:'Дуэль Arsinus',text,url:link});return}catch(e){if(e&&e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text+' '+link);toast('Ссылка скопирована — отправь её другу')}catch(e){arsCopyFallback('Скопируй ссылку и отправь другу',link)}};
 const won=ch&&(r.score>ch.score||(r.score===ch.score&&r.time<ch.time));$('duelShare').parentNode.appendChild(shareBtn('📸 Карточка',{kicker:'Дуэль по ЕГЭ',emoji:won?'🏆':'⚔️',big:ch?`${r.score}:${ch.score}`:`${r.score} из 5`,sub:ch?(won?`Победил ${ch.name} в дуэли по профильной математике`:`Дуэль с ${ch.name}: ${r.score} против ${ch.score}. Реванш!`):`5 задач ЕГЭ за ${mmss(r.time)}. Вызови меня на дуэль`,cta:'Прими вызов',text:`Дуэль по ЕГЭ: ${r.score} из 5 за ${mmss(r.time)}. Сможешь лучше?`,url:link0}));
 $('duelAgain').onclick=()=>{DUEL=null;history.replaceState(null,'',location.pathname+location.search);renderDuel()}}

/* =================== ДОМАШНЕЕ ЗАДАНИЕ ОТ ПРЕПОДАВАТЕЛЯ =================== */
/* ?hw=КОД — задание группе; ?hw=КОД&print=1[&key=…] — печатная версия (с ключом — с ответами) */
function hwBuild(hw){return seeded(hw.seed,()=>{const out=[];for(const n of hw.nums)for(let i=0;i<hw.per;i++){const g=G[n]();out.push({id:'hw'+hw.code+'_'+out.length,n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg})}return out})}
async function openHW(code,print,key){const box=$('tab-hw');setTab('hw');$('trainer').scrollIntoView({behavior:'instant'});
 if(!ONLINE){box.innerHTML='<div class="runlobby"><div class="big-emoji">📚</div><h3>Домашнее задание</h3><p class="muted">Задания от преподавателя открываются на сайте arsmath.ru — в этой версии нет связи с сервером.</p></div>';return}
 box.innerHTML='<p class="muted">Загружаю задание…</p>';
 const r=await api('/api/hw/'+encodeURIComponent(code)+(key?'?key='+encodeURIComponent(key):'')).catch(()=>null);
 if(!r||!r.ok){box.innerHTML=`<div class="runlobby"><div class="big-emoji">🤷</div><h3>Задание не открылось</h3><p class="muted">${esc((r&&r.data&&r.data.error)||'Нет связи с сервером. Попробуй позже.')}</p></div>`;return}
 const hw=r.data,tasks=hwBuild(hw);if(print)return hwPrint(hw,tasks);
 const done=store.get('ars-hw-'+hw.code,null);const dl=hw.deadline?`Сдать до ${new Date(hw.deadline).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}`:'Без срока';
 box.innerHTML=`<div class="hwhead"><div><div class="eyebrow">Задание от преподавателя · ${tasks.length} ${plural(tasks.length,'задача','задачи','задач')} · ${dl}</div><h3>${esc(hw.title)}</h3></div>
  <label class="plrow">Имя и фамилия <input id="hwName" maxlength="60" value="${esc(store.get('ars-fullname','')||'')}" placeholder="Иван Петров"></label></div>
  ${done?`<p class="mhint soft">Ты уже сдавал это задание: <b>${done.score} из ${done.total}</b>. Можно решить ещё раз — преподаватель увидит все попытки.</p>`:''}
  <div class="tasks" id="hwTasks"></div><div class="tfoot"><button class="btn red" type="button" id="hwSend">Сдать работу</button></div>`;
 tasks.forEach(t=>$('hwTasks').appendChild(taskCard(t,{exam:true})));const t0=Date.now();
 $('hwSend').onclick=async()=>{if($('hwSend').disabled)return;const name=$('hwName').value.trim();if(name.length<2){$('hwName').focus();toast('Напиши имя и фамилию — так преподаватель найдёт твою работу');return}
  const cards=[...$('hwTasks').children],ans=cards.map(c=>c.querySelector('input').value.trim());const empty=ans.filter(a=>!a).length;
  if(empty){const b=$('hwSend');b.disabled=true;const yes=await arsConfirm(`Без ответа ${empty} ${plural(empty,'задача','задачи','задач')}. Сдать так?`,'Сдать работу');b.disabled=false;if(!yes)return}
  const b=$('hwSend');b.disabled=true;store.set('ars-fullname',name);
  const s=await api('/api/hw/'+hw.code+'/submit',{method:'POST',body:{name,answers:ans,timeMs:Date.now()-t0}}).catch(()=>null);
  if(!s||!s.ok){b.disabled=false;toast((s&&s.data&&s.data.error)||'Не получилось отправить. Проверь интернет и попробуй ещё раз.');return}
  store.set('ars-hw-'+hw.code,{score:s.data.score,total:s.data.total});
  cards.forEach((c,i)=>{const t=tasks[i],ok=s.data.results[i];c.classList.add(ok?'ok':'bad');c.querySelector('input').disabled=true;c.querySelector('.verdict').textContent=ok?'верно!':'ответ: '+fmt(t.a);
   const so=c.querySelector('.sol');so.hidden=false;const v=parse(ans[i]);so.innerHTML=(!ok&&v!==null?mistakeHint(v,t):'')+'<b>Решение.</b> '+t.sol;tex(so);
   const st=stats[t.n]||(stats[t.n]={ok:0,all:0});st.all++;if(ok)st.ok++;countToday(t.n)});save();
  b.remove();const sc=s.data.score,tot=s.data.total;if(sc===tot)celebrate();
  const res=document.createElement('div');res.className='runlobby';res.innerHTML=`<div class="big-emoji">${sc===tot?'🏆':sc>=tot*.7?'💪':'📘'}</div><h3>Сдано: ${sc} из ${tot}</h3><p class="muted">Преподаватель уже видит результат. Ниже разобраны решения — посмотри ошибки, пока свежо.</p>`;
  box.insertBefore(res,$('hwTasks'));res.scrollIntoView({behavior:reduce?'auto':'smooth'})}}
function hwPrint(hw,tasks){const pv=document.createElement('div');pv.id='printv';
 pv.innerHTML=`<div class="pv-bar"><button class="btn red" type="button" id="pvPrint">🖨 Печать / сохранить PDF</button><button class="btn ghost" type="button" id="pvClose">Закрыть</button>${hw.answers?'':'<span class="muted">Версия для учеников, без ответов</span>'}</div>
  <div class="pv-sheet"><div class="pv-head"><div><b>${esc(hw.title)}</b><span>arsmath.ru · код задания ${hw.code}</span></div><div class="pv-name">Фамилия, имя ____________________________</div></div>
  ${tasks.map((t,i)=>`<div class="pv-task"><div class="pv-n">${i+1}</div><div><div class="pv-topic">Задание ${t.n} · ${TOP[t.n]}</div><div class="pv-q">${t.q}</div>${t.svg||''}<div class="pv-ans">Ответ: ____________</div></div></div>`).join('')}</div>
  ${hw.answers?`<div class="pv-sheet pv-key"><div class="pv-head"><div><b>Ответы и решения · ${esc(hw.title)}</b><span>Для преподавателя</span></div></div>
  <table class="pv-tab"><tr>${tasks.map((t,i)=>`<th>${i+1}</th>`).join('')}</tr><tr>${hw.answers.map(a=>`<td>${fmt(a)}</td>`).join('')}</tr></table>
  ${tasks.map((t,i)=>`<div class="pv-sol"><b>${i+1}.</b> ${t.sol}</div>`).join('')}</div>`:''}`;
 document.body.appendChild(pv);document.documentElement.classList.add('printing');window.scrollTo(0,0);tex(pv);
 $('pvPrint').onclick=()=>window.print();$('pvClose').onclick=()=>{pv.remove();document.documentElement.classList.remove('printing');history.replaceState(null,'',location.pathname)}}

/* запуск по ссылкам: дуэль и домашка */
function extrasInit(){renderPlan();renderSrs();checkAch(true);adsInit();
 const sp=new URLSearchParams(location.search);const hw=sp.get('hw');
 if(sp.has('quiz')||location.hash==='#quiz'){setTab('quiz');setTimeout(()=>$('trainer').scrollIntoView({behavior:'instant'}),50);return}
 if(hw&&/^[A-Za-z0-9]{4,12}$/.test(hw)){openHW(hw.toUpperCase(),sp.has('print'),sp.get('key')||'');return}
 const ch=duelFromHash();if(ch){duelOpen(ch);setTab('duel');setTimeout(()=>$('trainer').scrollIntoView({behavior:'instant'}),50);return}
 if(DISC.entry())return;
 if(duelRun()){setTab('duel');setTimeout(()=>{if(typeof window.ARS_PAGE==='function')window.ARS_PAGE('trainer');$('trainer').scrollIntoView({behavior:'instant'})},50)}}
addEventListener('hashchange',()=>{const ch=duelFromHash();if(ch&&!(DUEL&&DUEL.play)){duelOpen(ch);setTab('duel');$('trainer').scrollIntoView({behavior:reduce?'auto':'smooth'})}});
