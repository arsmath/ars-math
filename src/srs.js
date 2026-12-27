/* =================== УМНОЕ ПОВТОРЕНИЕ =================== */
/* Ошибся — тот же тип задачи вернётся с новыми числами через 1, 3 и 7 дней. Три верных подряд в разные дни — тема закрыта. */
const SRS_STEPS=[1,3,7];
const dayAdd=d=>{const x=new Date();x.setDate(x.getDate()+d);return dayStr(x)};
const srsList=()=>store.get('ars-srs',[])||[];
function srsAdd(t){if(!t||t.n>12)return;const L=srsList(),type=t.extension==='practice'?t.grp:t.type||'',k=t.n+'|'+type;let it=L.find(x=>x.k===k);
 if(it){it.step=0;it.due=dayAdd(1)}else{it={k,n:t.n,type,step:0,due:dayAdd(1)};L.push(it)}
 if(t.extension==='practice')it.practice=t.id;
 store.set('ars-srs',L.slice(-60));renderSrs()}
function srsDue(){const d=dayStr();return srsList().filter(x=>x.due<=d)}
function srsGen(it){
 if(it.practice){
  const pool=(BY[it.n]||[]).filter(t=>t.extension==='practice'&&t.grp===it.type&&t.id!==it.practice&&!locked(t));
  if(pool.length){
   const t=pool[Math.floor(Math.random()*pool.length)];
   return {id:'srs'+Date.now(),n:t.n,gen:1,type:t.grp,q:t.q,a:t.a,sol:t.sol,srs:it.k};
  }
 }
 const f=it.type&&(GT[it.n]||[]).find(x=>x[0]===it.type);let g;if(f){g=f[1]();g.type=it.type}else g=G[it.n]();
 return{id:'srs'+Date.now(),n:it.n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg,srs:it.k}}
function srsResult(k,ok){const L=srsList();const i=L.findIndex(x=>x.k===k);if(i<0)return;const it=L[i];
 if(ok){gameEv('srs');it.step++;if(it.step>=SRS_STEPS.length){L.splice(i,1);store.set('ars-srs-done',(store.get('ars-srs-done',0)||0)+1);toast('Тема закрыта: 3 верных ответа в разные дни 💪')}else it.due=dayAdd(SRS_STEPS[it.step])}
 else{it.step=0;it.due=dayAdd(1)}
 store.set('ars-srs',L)}
let SRS=null;
function renderSrs(){const box=$('srs');if(!box)return;const L=srsList(),due=srsDue();
 const jump=$('reviewJump');
 jump.hidden=!due.length&&!SRS;
 jump.innerHTML=arsIcon('repeat')+'Повторение <b>'+due.length+'</b> ↓';
 jump.onclick=()=>box.scrollIntoView({block:'start'});
 if(SRS)return;
 if(!due.length){box.innerHTML=L.length?`<div class="srsline">🔁 Умное повторение: в очереди ${L.length} ${plural(L.length,'тема','темы','тем')}, следующие задачи — ${fmtDay(L.reduce((m,x)=>x.due<m?x.due:m,L[0].due))}</div>`:'';return}
 const done=store.get('ars-srs-done',0)||0;
 const count=due.length;
 const row=x=>`<li><strong>№${x.n}</strong><span>${esc(x.type||TOP[x.n])}</span><small aria-label="Верных повторений: ${x.step} из 3">${x.step}/3</small></li>`;
 box.innerHTML=`<div class="plancard srs">
  <div class="review-heading"><div><div class="eyebrow">${arsIcon('repeat')} Умное повторение</div>
  <h3>${count} ${plural(count,'задача','задачи','задач')} на сегодня</h3></div>
  <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M5 46 Q32 -24 59 46M5 34 Q32 80 59 16"/><circle cx="49" cy="25" r="5"/></svg></div>
  <div class="review-actions"><button class="btn red" type="button" id="srsGo">${count>3?'Повторить 3':'Повторить'} ${arsIcon('arrow')}</button>
  ${count>3?`<button class="btn ghost" type="button" id="srsAll">Все ${count}</button>`:''}</div>
  <ul class="review-list">${due.slice(0,3).map(row).join('')}</ul>
  ${count>3?`<details><summary>Ещё ${count-3} ${plural(count-3,'тема','темы','тем')}</summary><ul class="review-list">${due.slice(3).map(row).join('')}</ul></details>`:''}
  <p>Три верных ответа в разные дни закроют тему. Интервалы между попытками — 1, 3 и 7 дней.${done?` Закрыто тем: ${done}.`:''}</p></div>`;
 function start(items){jump.innerHTML=arsIcon('repeat')+'Продолжить повторение ↓';SRS={q:items.map(x=>x.k),i:0,ok:0};srsNext()}
 $('srsGo').onclick=()=>start(due.slice(0,3));
 if($('srsAll'))$('srsAll').onclick=()=>start(due)}
function fmtDay(d){const t=dayStr(),tm=dayAdd(1);return d<=t?'сегодня':d===tm?'завтра':new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}
function srsNext(){const box=$('srs');if(!SRS)return;
 if(SRS.i>=SRS.q.length){const r=SRS;SRS=null;if(r.ok===r.q.length)celebrate();toast(`Повторение готово: ${r.ok} из ${r.q.length} верно`);renderSrs();return}
 const it=srsList().find(x=>x.k===SRS.q[SRS.i]);if(!it){SRS.i++;return srsNext()}
 const t=srsGen(it),session=SRS;
 box.innerHTML=`<div class="plancard srs"><div class="plhead"><div><div class="eyebrow">Повторение · ${SRS.i+1} из ${SRS.q.length}</div><b>№${t.n} · ${esc(t.type||TOP[t.n])}</b></div><button class="linkbtn" type="button" id="srsStop">закончить</button></div><div class="tasks" id="srsTask"></div></div>`;
 $('srsStop').onclick=()=>{SRS=null;renderSrs()};
 const c=taskCard(t,{onCheck:ok=>{if(session!==SRS)return;srsResult(it.k,ok);if(ok)SRS.ok++;SRS.i++;
  c.querySelector('.tools .red').hidden=true;
  const nb=document.createElement('button');nb.type='button';nb.className='btn red';nb.textContent=SRS.i<SRS.q.length?'Дальше →':'Готово';nb.onclick=srsNext;c.querySelector('.tools').prepend(nb);setTimeout(()=>nb.focus({preventScroll:true}),50)}});
 $('srsTask').appendChild(c);box.scrollIntoView({block:'start'})}
