/* Today is a commitment. Future days are previews, recomputed from current results. */
const prep=(()=>{
 const key='ars-route-day',weekdays=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
 function settings(p){
  return {goal:[40,70,80,90].includes(+p.goal)?+p.goal:70,
   minutes:[10,25,45].includes(+p.minutes)?+p.minutes:25,
   focus:Number.isInteger(+p.focus)&&+p.focus>0&&+p.focus<=19?+p.focus:0,
   date:/^\d{4}-\d{2}-\d{2}$/.test(p.date)?p.date:''};
 }
 function rank(p,scores,longScores,due,mistakes,offset=0){
  const pool=[...new Set([...(PLAN_ON[p.goal]||PLAN_ON[70]),...(p.focus?[p.focus]:[])])];
  const dateIndex=Math.floor(Date.parse(dayStr())/864e5)+offset;
  function order(n){
   const size=n<=12?12:7,index=n<=12?n-1:n-13;
   return (index+size-dateIndex%size)%size;
  }
  const sorted=pool.map(n=>{
   const row=(n<=12?scores[n]:longScores[n])||{};
   const all=n<=12?row.all:row.max,good=n<=12?row.ok:row.sum;
   const pending=due.has(n),wrong=mistakes.has(n);
   const priority=(n===p.focus?5:0)+(pending?2:0)+(wrong?1:0)+(all?1-(good+1)/(all+2):.52);
   const reason=n===p.focus?'Ты выбрал этот номер для тренировки.':pending?'Пора вернуться к ошибке после перерыва.':wrong?'В этом номере остались ошибки.':all?(n<=12?'Верных ответов — ':'Баллов за самопроверку — ')+good+' из '+all+'.':'Пока нет попыток. Проверим, как даётся тема.';
   return {n,priority,reason};
  }).sort((a,b)=>b.priority-a.priority||order(a.n)-order(b.n));
  const basics=sorted.filter(x=>x.n<=12),advanced=sorted.filter(x=>x.n>12);
  const take=(x,cnt)=>({n:x.n,cnt,reason:x.reason});
  if(p.minutes===10){
   if(p.focus>12)return [take(advanced.find(x=>x.n===p.focus),1)];
   return [take(basics[0],2)];
  }
  const includeLong=advanced.length&&(p.minutes===45||p.focus>12||dateIndex%2===1||advanced[0].priority>basics[0].priority);
  const items=includeLong?[take(basics[0],p.minutes===45?3:1),take(advanced[0],1)]:[take(basics[0],3),take(basics[1],2)];
  if(p.minutes===45)items.splice(1,0,take(basics[includeLong?1:2],includeLong?2:4));
  if(p.focus>12)items.unshift(items.pop());
  return items;
 }
 function snapshot(p){
  const day=dayStr(),token=day+JSON.stringify(p);
  const errors=new Set(errs.slice(-30));
  const mistakes=new Set((BANK?.tasks||[]).filter(t=>errors.has(t.id)).map(t=>t.n));
  const due=new Set(srsDue().map(x=>x.n));
  const cache=store.get(key,null);
  const {longScores}=insights.current();
  const pick=d=>rank(p,stats,longScores,due,mistakes,d);
  const valid=cache?.token===token&&Array.isArray(cache.items)&&cache.items.length&&
   cache.items.every(x=>x&&Number.isInteger(x.n)&&TOP[x.n]&&Number.isInteger(x.cnt)&&x.cnt>0&&typeof x.reason==='string');
  const items=valid?cache.items:pick(0);
  if(!valid)store.set(key,{token,items});
  const total=items.reduce((sum,x)=>sum+x.cnt,0);
  const completed=items.reduce((sum,x)=>sum+Math.min(x.cnt,todayCnt(x.n)),0);
  const next=items.find(x=>todayCnt(x.n)<x.cnt);
  return {items,total,completed,next,pick};
 }
 function gotoPlan(edit){
  setTab('num');
  if(edit)planForm();else{renderPlan();const sheet=$('plan').querySelector('details');if(sheet)sheet.open=true}
  $('plan').scrollIntoView({block:'start'});
 }
 function launch(n){
  const list=BY[n]||[],done=doneAll();
  const available=list.filter(t=>!locked(t));
  if(!available.length){toast('Для этого номера сейчас нет доступных задач');return}
  const bad=list.find(t=>errs.includes(t.id)&&t.grp);
  const unseen=available.filter(t=>!done[t.id]);
  const task=(n>12?available[(Math.floor(Date.parse(dayStr())/864e5)+todayCnt(n))%available.length]:null)||unseen.find(t=>DRAFTS.get(t))||unseen.find(t=>bad&&t.grp===bad.grp&&t.id!==bad.id)||unseen[0]||available[todayCnt(n)%available.length];
  setTab('num');openNum(n,list.indexOf(task));
  if(n<=12&&done[task.id]){
   const card=taskCard(task);card.dataset.retry=1;
   $('numTask').replaceChildren(card);
  }
  $('numHead').scrollIntoView({block:'start'});
 }
 function hero(p,c){
  const host=$('myLesson');if(!host)return;
  host.hidden=!p;$('routeSetup').hidden=!!p;
  $('routeSetup').onclick=()=>gotoPlan(true);
  const intro=$('intro');
  intro.classList.toggle('has-route',!!p);
  $('lessonTitle').innerHTML=p?'Занятие <em>на сегодня</em>':'Математика<br><em>по шагам.</em>';
  if(!p){host.replaceChildren();return}
  const {next,completed,total}=c;
  host.innerHTML=`<div class="my-meta"><span>Цель ${p.goal}+ · ${p.minutes} мин</span><button class="linkbtn" type="button" data-week>Мой план ↗</button></div>
   <div class="my-line"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><circle cx="32" cy="32" r="28" pathLength="100" stroke-dasharray="${100*completed/total} 100" transform="rotate(-90 32 32)"/><text x="32" y="37">${completed}/${total}</text></svg>
   <div><b>${next?'№'+next.n+' · '+TOP[next.n]:'План выполнен'}</b><p>${next?esc(next.reason):'На сегодня всё. Посмотри, как меняются результаты.'}</p></div></div>
   <button class="btn red" type="button" data-begin>${next?(completed?'Продолжить':'Начать занятие'):'Мой прогресс'} ${arsIcon('arrow')}</button>`;
  host.querySelector('[data-week]').onclick=()=>gotoPlan(false);
  host.querySelector('[data-begin]').onclick=()=>{if(next)launch(next.n);else{setTab('prog');$('tab-prog').scrollIntoView({block:'start'})}};
 }
 function render(){
  const box=$('plan');if(!box||!BANK)return;
  const raw=store.get('ars-plan',null);
  if(!raw){
   hero(null);
   box.innerHTML='<button class="route-start" id="planGo" type="button">Составить личный план <span>→</span></button>';
   $('planGo').onclick=planForm;return;
  }
  const p=settings(raw),c=snapshot(p),day=dayStr();
  hero(p,c);
  if(!c.next&&store.get('ars-plan-last','')!==day){
   store.set('ars-plan-last',day);store.set('ars-plan-days',(store.get('ars-plan-days',0)||0)+1);
   setTimeout(()=>{toast('План на сегодня выполнен');checkAch()},300);
  }
  if($('planF'))return;
  const days=p.date?Math.max(1,Math.min(7,1+Math.round((Date.parse(p.date)-Date.parse(day))/864e5))):7;
  const opened=box.querySelector('details')?.open;
  box.innerHTML=`<details class="route" ${opened?'open':''}><summary><span><b>${c.next?'Мой план':'План выполнен'}</b><small>${c.completed} из ${c.total} · ${p.minutes} мин</small></span></summary>
   <div class="route-goal">Цель ${p.goal}+${p.date?' · до '+p.date.split('-').reverse().join('.'):''}<button class="linkbtn" type="button" id="planEdit">Изменить</button></div>
   <div class="route-days" aria-label="Дни занятий">${Array.from({length:days},(_,i)=>{
    const date=new Date(dayAdd(i)+'T12:00:00');
    return `<button type="button" data-offset="${i}" aria-label="${i===0?'Сегодня':date.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}"><small>${weekdays[date.getDay()]}</small>${date.getDate()}</button>`
   }).join('')}</div><div id="routeItems"></div></details>`;
  const keys=box.querySelectorAll('[data-offset]');
  function pick(i){
   keys.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.offset===i)));
   const list=i?c.pick(i):c.items;
   $('routeItems').innerHTML=`<p>${i?'Предварительный план · обновится после занятий':p.date&&p.date<day?'Дата прошла. Обнови её в настройках.':'Сегодня'}</p>${list.map(x=>{
    const d=i?0:Math.min(todayCnt(x.n),x.cnt);
    return `<div class="route-step"><button class="plit ${x.n>12?'p2':''} ${d===x.cnt?'ok':''}" type="button" data-n="${x.n}"><b>№${x.n}</b><span>${TOP[x.n]}</span><em>${i?'×'+x.cnt:d+'/'+x.cnt}</em></button>
    <div><small>${esc(x.reason)}</small><button class="linkbtn" type="button" data-form="${x.n}">Формулы</button></div></div>`
   }).join('')}${i?'<small>Можно потренироваться сейчас. Завтрашний план это не закроет.</small>':''}`;
   box.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>launch(+b.dataset.n));
   box.querySelectorAll('[data-form]').forEach(b=>b.onclick=()=>flash.forNumber(+b.dataset.form));
  }
  keys.forEach(b=>b.onclick=()=>pick(+b.dataset.offset));
  $('planEdit').onclick=planForm;pick(0);
 }
 function after(card,n){
  if(!card.closest('#numTask'))return;
  const raw=store.get('ars-plan',null);if(!raw)return;
  const c=snapshot(settings(raw));
  if(!c.items.some(x=>x.n===n))return;
  const btn=document.createElement('button');btn.type='button';btn.className='btn ghost next-lesson';
  btn.textContent=c.next?'Дальше по плану · №'+c.next.n:'План выполнен · Мой прогресс';
  btn.onclick=()=>{if(c.next)launch(c.next.n);else{setTab('prog');$('tab-prog').scrollIntoView({block:'start'})}};
  card.querySelector('.next-lesson')?.remove();card.append(btn);
 }
 return {settings,rank,snapshot,render,gotoPlan,launch,after};
})();
function renderPlan(){prep.render()}
function planForm(){
 const box=$('plan'),old=store.get('ars-plan',null),p=prep.settings(old||{});
 const choices=(key,values,selected,suffix)=>`<div class="route-options">${values.map(v=>`<button type="button" class="chip" data-${key}="${v}" aria-pressed="${v===selected}">${v}${suffix}</button>`).join('')}</div>`;
 box.innerHTML=`<form id="planF" class="route">
  <div class="route-goal"><b>Мой план</b><button type="button" class="linkbtn" id="routeCancel">Отмена</button></div>
  <fieldset><legend>Цель в баллах</legend>${choices('g',[40,70,80,90],p.goal,'+')}</fieldset>
  <fieldset><legend>Сколько времени есть на занятие?</legend>${choices('minutes',[10,25,45],p.minutes,' мин')}</fieldset>
  <label>На что сделать упор?
  <select id="routeFocus"><option value="0">Подобрать по моим ошибкам</option>${Object.entries(TOP).map(([n,t])=>`<option value="${n}" ${+n===p.focus?'selected':''}>№${n} · ${t}</option>`).join('')}</select></label>
  <label>Дата экзамена · необязательно<input id="planDate" type="date" min="${dayStr()}" value="${p.date}"></label>
  <button class="btn red" type="submit">Сохранить план</button>
  ${old?'<button class="linkbtn" id="planDel" type="button">Удалить план</button>':''}</form>`;
 const form=$('planF');
 for(const [attr,field] of [['g','goal'],['minutes','minutes']]){
  const keys=form.querySelectorAll('[data-'+attr+']');
  keys.forEach(b=>b.onclick=()=>{p[field]=+b.dataset[attr];keys.forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
 }
 function back(){
  box.replaceChildren();renderPlan();
  const el=box.querySelector('details');if(el)el.open=true;
  box.scrollIntoView({block:'start'});
 }
 $('routeCancel').onclick=back;
 form.onsubmit=e=>{
  e.preventDefault();p.date=$('planDate').value;p.focus=+$('routeFocus').value;
  store.set('ars-plan',p);store.set('ars-route-day',null);back();
 };
 if($('planDel'))$('planDel').onclick=async()=>{
  if(await arsConfirm('Удалить план? Результаты задач сохранятся.','Удалить')){
   store.set('ars-plan',null);store.set('ars-route-day',null);back();
  }
 };
 box.scrollIntoView({block:'start'});
}
