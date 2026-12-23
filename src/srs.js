/* =================== УМНОЕ ПОВТОРЕНИЕ =================== */
/* Ошибся — тот же тип задачи вернётся с новыми числами через 1, 3 и 7 дней. Три верных подряд в разные дни — тема закрыта. */
const SRS_STEPS=[1,3,7];
const dayAdd=d=>{const x=new Date();x.setDate(x.getDate()+d);return dayStr(x)};
const srsList=()=>store.get('ars-srs',[])||[];
function srsAdd(t){if(!t||t.n>12)return;const L=srsList(),k=t.n+'|'+(t.type||'');let it=L.find(x=>x.k===k);
 if(it){it.step=0;it.due=dayAdd(1)}else L.push({k,n:t.n,type:t.type||'',step:0,due:dayAdd(1)});
 store.set('ars-srs',L.slice(-60));renderSrs()}
function srsDue(){const d=dayStr();return srsList().filter(x=>x.due<=d)}
function srsGen(it){const f=it.type&&(GT[it.n]||[]).find(x=>x[0]===it.type);let g;if(f){g=f[1]();g.type=it.type}else g=G[it.n]();
 return{id:'srs'+Date.now(),n:it.n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg,srs:it.k}}
function srsResult(k,ok){const L=srsList();const i=L.findIndex(x=>x.k===k);if(i<0)return;const it=L[i];
 if(ok){gameEv('srs');it.step++;if(it.step>=SRS_STEPS.length){L.splice(i,1);store.set('ars-srs-done',(store.get('ars-srs-done',0)||0)+1);toast('Тема закрыта: 3 верных ответа в разные дни 💪')}else it.due=dayAdd(SRS_STEPS[it.step])}
 else{it.step=0;it.due=dayAdd(1)}
 store.set('ars-srs',L)}
let SRS=null;
function renderSrs(){const box=$('srs');if(!box)return;const L=srsList(),due=srsDue();
 if(SRS)return;
 if(!due.length){box.innerHTML=L.length?`<div class="srsline">🔁 Умное повторение: в очереди ${L.length} ${plural(L.length,'тема','темы','тем')}, следующие задачи — ${fmtDay(L.reduce((m,x)=>x.due<m?x.due:m,L[0].due))}</div>`:'';return}
 const done=store.get('ars-srs-done',0)||0;
 box.innerHTML=`<div class="plancard srs"><div class="plhead"><div><div class="eyebrow">${arsIcon('repeat')} Умное повторение · ${due.length} ${plural(due.length,'задача','задачи','задач')} на сегодня</div><b>Вернулись темы, где ты ошибался</b></div><button class="btn sm red" type="button" id="srsGo">Повторить</button></div>
  <p class="muted" style="margin:0">Те же типы задач с новыми числами. Решишь тему верно 3 раза в разные дни (через 1, 3 и 7 дней) — она закрыта.${done?` Закрыто тем: <b>${done}</b>.`:''}</p>
  <div class="chips">${due.slice(0,8).map(x=>`<span class="chip">№${x.n}${x.type?' · '+esc(x.type.toLowerCase()):''} <small>${'●'.repeat(x.step)}${'○'.repeat(SRS_STEPS.length-x.step)}</small></span>`).join('')}${due.length>8?`<span class="chip">+${due.length-8}</span>`:''}</div></div>`;
 $('srsGo').onclick=()=>{SRS={q:due.map(x=>x.k),i:0,ok:0};srsNext()}}
function fmtDay(d){const t=dayStr(),tm=dayAdd(1);return d<=t?'сегодня':d===tm?'завтра':new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}
function srsNext(){const box=$('srs');if(!SRS)return;
 if(SRS.i>=SRS.q.length){const r=SRS;SRS=null;if(r.ok===r.q.length)celebrate();toast(`Повторение готово: ${r.ok} из ${r.q.length} верно`);renderSrs();return}
 const it=srsList().find(x=>x.k===SRS.q[SRS.i]);if(!it){SRS.i++;return srsNext()}
 const t=srsGen(it);
 box.innerHTML=`<div class="plancard srs"><div class="plhead"><div><div class="eyebrow">Повторение · ${SRS.i+1} из ${SRS.q.length}</div><b>№${t.n} · ${esc(t.type||TOP[t.n])}</b></div><button class="linkbtn" type="button" id="srsStop">закончить</button></div><div class="tasks" id="srsTask"></div></div>`;
 $('srsStop').onclick=()=>{SRS=null;renderSrs()};
 const c=taskCard(t,{onCheck:ok=>{srsResult(it.k,ok);if(ok)SRS.ok++;SRS.i++;
  const nb=document.createElement('button');nb.type='button';nb.className='btn red';nb.textContent=SRS.i<SRS.q.length?'Дальше →':'Готово';nb.onclick=srsNext;c.querySelector('.tools').prepend(nb);setTimeout(()=>nb.focus({preventScroll:true}),50)}});
 $('srsTask').appendChild(c)}
