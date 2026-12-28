/* Full variants only. A missing self-assessment is not a zero. */
const insights=(()=>{
 function summarize(history,short,long,id){
  const rows=Array.from({length:19},(_,i)=>{
   const n=i+1,s=(n<=12?short[n]:long[n])||{};
   return {n,ok:(n<=12?s.ok:s.sum)||0,max:(n<=12?s.all:s.max)||0};
  });
  const papers=Object.values(history).filter(e=>e&&!e.custom&&Number.isFinite(e.date)&&
   (!e.max||e.max.p1===12&&e.max.p2===20)&&Number.isInteger(e.p1)&&e.p1>=0&&e.p1<=12)
   .sort((a,b)=>b.date-a.date);
  const complete=[];
  for(const e of papers){
   let total=e.p1,missing=0;
   for(let n=13;n<=19;n++){
    const v=e.p2map?.[n];
    if(!Number.isInteger(v)||v<0||v>MAXP[n]){missing++;continue}
    rows[n-1].ok+=v;rows[n-1].max+=MAXP[n];total+=v;
   }
   if(!missing)complete.push({total,date:e.date,score:toTest(total)});
  }
  const last=papers.includes(history[id])?history[id]:papers[0],loss=[],pending=[];
  if(last){
   const mask=last.first;
   const known=Number.isInteger(mask)&&mask>=0&&mask<4096&&mask.toString(2).split('1').length-1===last.p1;
   for(let n=1;n<=19;n++){
    if(n<=12&&!known)continue;
    const max=MAXP[n]||1,got=n<=12?(mask>>(n-1))&1:last.p2map?.[n];
    if(!Number.isInteger(got)||got<0||got>max)pending.push(n);
    else if(got<max)loss.push({n,max,got,lost:max-got,skipped:n<=12&&Number.isInteger(last.attempted)&&!(last.attempted&(1<<(n-1)))});
   }
   loss.sort((a,b)=>b.lost-a.lost||a.n-b.n);
  }
  const series=complete.slice(0,5).reverse(),scores=series.map(x=>x.score).sort((a,b)=>a-b);
  const mid=Math.floor(scores.length/2);
  const estimate=scores.length<3?null:{low:scores[0],high:scores[scores.length-1],
   median:Math.round((scores[mid]+scores[scores.length%2?mid:mid-1])/2)};
  const seen=rows.filter(r=>r.max);
  const weak=seen.filter(r=>r.ok<r.max).sort((a,b)=>(a.ok+1)/(a.max+2)-(b.ok+1)/(b.max+2))[0];
  const longScores=Object.fromEntries(rows.slice(12).filter(r=>r.max).map(r=>[r.n,{sum:r.ok,max:r.max}]));
  return {rows,longScores,seen:seen.length,weak,last,pending,loss,series,estimate};
 }
 function current(id){return summarize(exams,stats,p2s,id)}
 function graded(e){
  return Object.keys(MAXP).every(n=>Number.isInteger(e.p2map?.[n])&&e.p2map[n]>=0&&e.p2map[n]<=MAXP[n]);
 }
 function chart(series){
  if(series.length<4)return '';
  const points=series.map(({score},i)=>[12+266*i/(series.length-1),81-score*.56]);
  return `<svg class="marks" viewBox="0 0 290 92" aria-hidden="true">
   <path d="M12 25H278M12 53H278M12 81H278" stroke="var(--line)"/>
   <polyline points="${points.join(' ')}" stroke="var(--pen)" stroke-width="2.5" stroke-linejoin="round" fill="none"/>
   ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="var(--pen)"/><text x="${x}" y="${y-10}" text-anchor="middle" fill="currentColor" font-size="12">${series[i].score}</text>`).join('')}</svg>`;
 }
 const date=ms=>new Date(ms).toLocaleDateString('ru-RU');
 function report(data,resume,variant){
  const {series,estimate,last,loss,pending}=data;
  if(!last)return '';
  const missing=12-last.p1-loss.filter(x=>x.n<=12).length;
  return `<section class="review-sheet">
   <div><h3>Ориентир по пробникам</h3>
   ${estimate?`<strong>≈ ${estimate.median}</strong><p>Разброс от ${estimate.low} до ${estimate.high} баллов. Медиана по последним проверенным вариантам (${series.length}).</p>${chart(series)}`:
    `<p>Полностью проверено ${series.length} из 3 вариантов для расчёта. Нужны баллы по каждому заданию второй части, включая нули.</p>`}
   ${series.length?`<details><summary>Результаты по датам</summary>${series.map(x=>`<p>${date(x.date)} · ${x.total} из 32 · ≈ ${x.score} тестовых</p>`).join('')}<p>По одному результату на вариант. Перевод по шкале прошлых лет, на ЕГЭ балл может отличаться.</p></details>`:''}</div>
   <div><h3>Где потеряны баллы</h3><p>${variant?esc(variant.title):'Пробник'} · ${date(last.date)} · первичные баллы</p>
   ${pending.length?`<p>Осталось оценить №${pending.join(', ')}. Пока их не учитываем.</p>${resume?'<button type="button" class="btn ghost" data-resume>Продолжить проверку</button>':''}`:''}
   ${missing?`<p>Часть 1 · ${last.p1} из 12. Разбивка по номерам не сохранилась.</p>`:''}
   ${!loss.length&&!missing?'<p>Во всех проверенных заданиях полный балл.</p>':''}
   ${loss.map(({n,got,max,skipped},i)=>`${i===3?'<details><summary>Остальные номера</summary>':''}<button type="button" class="loss-row" data-drill="${n}" aria-label="Тренировать №${n}. ${esc(TOP[n])}. ${skipped?'Пропуск. ':''}Получено ${got} из ${max}"><b>№${n}</b><span>${esc(TOP[n])}${skipped?'<small>Пропуск</small>':''}</span><b>${got}/${max} →</b></button>`).join('')}${loss.length>3?'</details>':''}</div>
  </section>`;
 }
 function mount(box,data){
  const {seen,rows,weak,loss}=data,raw=store.get('ars-plan',null);
  const plan=raw&&prep.settings(raw),next=plan&&prep.snapshot(plan).next;
  const n=next?.n||loss[0]?.n||weak?.n||rows.find(x=>!x.max)?.n;
  const variant=BANK?.variants?.find(v=>exams[v.id]===data.last);
  const canResume=data.pending.length&&variant&&examState(variant.id)?.end===data.last.date&&!activeExam();
  const setup=!seen&&!plan&&!loss.length;
  const title=next?'Сегодня по плану':loss.length?'Вернись к пробнику':weak?'Стоит повторить':seen?'Следующий шаг':'Первая тренировка';
  const why=next?.reason||(loss.length?`В пробнике от ${date(data.last.date)} здесь ${loss[0].got} из ${loss[0].max}.`:weak?`${weak.ok} из ${weak.max} ${n<=12?'верных ответов':'баллов по самопроверке'}.`:seen?'Проверь себя на новом материале.':'Выбери цель и время. План подстроится под твои ответы.');
  const el=document.createElement('div');el.className='my-study';
  el.innerHTML=`<section class="study-heading"><div class="study-count">
    <svg viewBox="0 0 112 112" aria-hidden="true">${rows.map(({n,max})=>`<path d="M56 6V15" transform="rotate(${(n-1)*360/19} 56 56)" stroke="${max?'var(--pen)':'var(--line)'}" stroke-width="7" stroke-linecap="round"/>`).join('')}</svg>
    <div><strong>${seen}</strong> / 19</div></div>
    <div class="study-label"><b>Номеров в работе</b><span>${plan?'Цель '+plan.goal+'+ · '+plan.minutes+' мин':'Профильная математика'}</span></div>
    <div class="study-step"><small>${title}</small><h3>${n&&!setup?'№'+n+' · '+esc(TOP[n]):seen?'Полный пробник':'Составь свой план'}</h3>
     <p>${esc(why)}</p><button type="button" class="btn red" data-begin>${setup?'Выбрать цель':n?'Решать №'+n:'К пробникам'} ${arsIcon('arrow')}</button>
     ${seen||plan?`<button type="button" class="linkbtn" data-edit>${plan?'Мой план':'Задать цель'}</button>`:''}</div></section>${report(data,canResume,variant)}`;
  el.querySelector('[data-begin]').onclick=()=>{
   if(setup)prep.gotoPlan(true);
   else if(n)prep.launch(n);
   else{setTab('exam');$('tab-exam').scrollIntoView({block:'start'})}
  };
  const resume=el.querySelector('[data-resume]');
  if(resume)resume.onclick=()=>{
   if(activeExam()){toast('Сначала закончи текущий пробник');return}
   setTab('exam');showResults(variant.id);
   const i=getVariant(variant.id).tasks.filter(t=>t.n>12).findIndex(t=>t.n===data.pending[0]);
   const target=$('resP2')?.children[i];
   if(target)target.scrollIntoView({block:'start'});
  };
  const edit=el.querySelector('[data-edit]');if(edit)edit.onclick=()=>prep.gotoPlan(!plan);
  el.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>prep.launch(+b.dataset.drill));
  box.prepend(el);
 }
 return {summarize,current,mount,graded};
})();
