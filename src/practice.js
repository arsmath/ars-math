const practice=(()=>{
 const cases=[
 ['2(x − 3) = 10','x = 8',['x − 3 = 5','x − 3 = 10','x + 3 = 5'],'Делим обе части на 2.'],
 ['x² − 5x + 6 = 0','x = 2 или x = 3',['(x − 2)(x − 3) = 0','(x + 2)(x + 3) = 0','(x − 1)(x − 6) = 0'],'Сумма корней равна 5, произведение равно 6.'],
 ['log₂(x − 1) = 3','x = 9',['x − 1 = 8','x − 1 = 6','x + 1 = 8'],'По определению логарифма x − 1 = 2³.'],
 ['−3x + 4 ≥ 10','x ≤ −2',['−3x ≥ 6','−3x ≤ 6','−3x ≥ 14'],'Вычитаем 4. Знак изменится только при делении на −3.'],
 ['f(x) = x³ − 3x','f′(2) = 9',['f′(x) = 3x² − 3','f′(x) = 3x²','f′(x) = x² − 3'],'Производная линейного слагаемого равна −3.'],
 ['sin² α = 0,36','cos α = ±0,8',['cos² α = 0,64','cos² α = 1,36','cos α = 0,64'],'Сумма квадратов синуса и косинуса равна единице.'],
 ['(1/3)ˣ > 9','x < −2',['3⁻ˣ > 3²','3ˣ > 3²','3⁻ˣ < 3²'],'Запиши обе части со степенями тройки.'],
 ['√(2x + 1) = 5','x = 12',['2x + 1 = 25','2x + 1 = 10','2x − 1 = 25'],'Возводим обе части в квадрат. Обе неотрицательны.']
 ];
 function detective(panel,i=0,total=0){
  if(i===cases.length){
   panel.innerHTML=`<h3>Восстановлено шагов — ${total} из ${i}</h3><button>Ещё раз</button>`;
   panel.lastChild.onclick=()=>detective(panel);return;
  }
  const [a,b,opts,why]=cases[i],order=[...opts];
  for(let k=2;k;k--){const j=Math.floor(Math.random()*(k+1));[order[j],order[k]]=[order[k],order[j]]}
  panel.innerHTML=`<small>Математический детектив · ${i+1} / ${cases.length}</small><h3>Восстанови пропуск</h3><div class="explain">${a}<br>…<br>${b}</div><p>Какой шаг пропущен?</p>${order.map(x=>`<button class="verdict-row">${x}</button>`).join('')}<div role="status"></div>`;
  const keys=[...panel.querySelectorAll('button')];
  keys.forEach((key,k)=>key.onclick=()=>{
   const ok=order[k]===opts[0];
   keys.forEach(x=>x.disabled=true);keys[order.indexOf(opts[0])].classList.add('right-choice');
   if(!ok)key.classList.add('wrong-choice');
   panel.lastChild.innerHTML=`<p>${ok?'Верно.':'Правильный шаг выделен.'} ${why}</p><button>Дальше</button>`;
   panel.lastChild.lastChild.onclick=()=>{detective(panel,i+1,total+Number(ok));panel.scrollIntoView({block:'start'})};
  });
 }
 // Plane x + y + k*z = d through the unit cube. Deduplicate vertex hits.
 const points=Array.from({length:8},(_,i)=>[i&1,i>>1&1,i>>2&1]);
 const edges=points.flatMap((p,i)=>[1,2,4].filter(mask=>!(i&mask)).map(mask=>[p,points[i|mask]]));
 function section(k,d){
  const dist=([x,y,z])=>x+y+k*z-d,cut=[];
  for(const [a,b] of edges){
   const f=dist(a),g=dist(b);
   if(f*g>1e-10||f===g)continue;
   const v=a.map((x,j)=>x+(b[j]-x)*f/(f-g));
   if(!cut.some(w=>w.every((x,j)=>Math.abs(x-v[j])<1e-7)))cut.push(v);
  }
  const mean=j=>cut.reduce((s,v)=>s+v[j],0)/cut.length,cx=mean(0),cy=mean(1);
  const ang=([x,y])=>Math.atan2(y-cy,x-cx);
  return cut.sort((a,b)=>ang(a)-ang(b));
 }
 function cube(panel){
  panel.innerHTML='<h3>Сечения куба</h3><svg viewBox="0 0 320 254" role="img"></svg><div class="explain" aria-live="polite"></div><label>Положение плоскости<input type="range" min="5" max="95" value="50"></label><label>Наклон<input type="range" min="10" max="260" value="100"></label><label>Поворот куба<input type="range" min="-180" max="180" value="28"></label>';
  const svg=panel.querySelector('svg'),[pos,slope,rot]=panel.querySelectorAll('input');
  function paint(){
   const k=slope.value/100,cut=section(k,(2+k)*pos.value/100),r=rot.value*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
   const proj=([x,y,z])=>[160+136*((x-.5)*c-(y-.5)*s),127+136*(.49*((x-.5)*s+(y-.5)*c)-.87*(z-.5))];
   const poly=cut.map(proj);
   svg.innerHTML=edges.map(([a,b])=>`<path d="M${proj(a)}L${proj(b)}" opacity=".58"/>`).join('')+`<polygon points="${poly.join(' ')}" fill="var(--pen)" fill-opacity=".29" stroke="var(--pen)" stroke-width="2.6"/>`+poly.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6"/>`).join('');
   const label=['','','','Треугольник','Четырёхугольник','Пятиугольник','Шестиугольник'][cut.length];
   svg.setAttribute('aria-label','Сечение куба. '+label);
   svg.nextElementSibling.textContent=label+' · сторон '+cut.length;
  }
  panel.oninput=paint;paint();
 }
 function weakest(a,b){
  const rank=[];
  for(let n=1;n<=19;n++){
   const rec=(n<=12?a:b)[n]||{},max=n<=12?rec.all:rec.max;
   if(max)rank.push({n,ratio:(n<=12?rec.ok:rec.sum)/max,max});
  }
  return rank.sort((x,y)=>x.ratio-y.ratio||y.max-x.max).slice(0,3).map(x=>x.n);
 }
 function personal(box,cs){
  const nums=weakest(stats,insights.current().longScores),active=cs&&!cs.done;
  const el=document.createElement('section');el.className='knowledge';
  el.innerHTML=`<h3>Персональный пробник</h3><p>${active?'Сначала закончи начатый вариант.':nums.length?'По две задачи на каждый из номеров с самой низкой точностью.':'Начни с диагностики по номерам 1, 6 и 12. После первых ответов подбор станет персональным.'}</p><button class="btn red">${active?'Продолжить вариант':'Начать · №'+(nums.length?nums:[1,6,12]).join(', ')}</button>`;
  el.lastChild.onclick=()=>{
   if(active){runExam('custom');return}
   cons.nums=new Set(nums.length?nums:[1,6,12]);cons.per=2;cons.time='auto';
   renderExamTab();$('cGo').click();
  };
  box.prepend(el);
 }
 const historyKey='ars-history-local';
 function record(){
  const rows=store.get(historyKey,[])||[],day=dayStr();
  const sum=(obj,k)=>Object.values(obj).reduce((a,s)=>a+(s[k]||0),0);
  const row=[day,sum(stats,'ok'),sum(stats,'all'),sum(p2s,'sum'),sum(p2s,'max'),Array.from({length:19},(_,i)=>{
   const n=i+1,r=(n<=12?stats:p2s)[n]||{},max=n<=12?r.all:r.max;
   return max?Math.round(100*(n<=12?r.ok:r.sum)/max):null;
  })];
  if(rows.length&&rows[rows.length-1][0]===day)rows.pop();
  store.set(historyKey,[...rows,row].slice(-90));return row;
 }
 function timeline(box){
  const now=record(),rows=store.get(historyKey,[now]);
  const el=document.createElement('details');el.className='knowledge';
  el.innerHTML=`<summary>Машина времени</summary><p>Итоги к выбранной дате на этом устройстве</p><input aria-label="Дата прогресса" type="range" min="0" max="${rows.length-1}" value="0" ${rows.length<2?'disabled':''}><div class="explain" role="status"></div>`;
  const input=el.querySelector('input');
  input.oninput=()=>{
   const [day,ok,n,score,max,then]=rows[input.value];
   const changes=(then||[]).flatMap((pct,i)=>pct==null||now[5][i]==null||pct===now[5][i]?[]:[{n:i+1,d:now[5][i]-pct}]).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,3);
   el.lastChild.textContent=day+' · Верно '+ok+' из '+n+' · Часть 2 — '+score+' из '+max+' б. '+(rows.length===1?'Сравнение появится в следующий день занятий.':'С тех пор добавилось ответов — '+Math.max(0,now[2]-n)+'.');
   for(const {n,d} of changes){
    const line=document.createElement('p');
    line.textContent='№'+n+' · '+TOP[n]+' · '+then[n-1]+'% → '+now[5][n-1]+'%';
    el.lastChild.append(line);
   }
  };
  input.oninput();box.prepend(el);
 }
 return {cube,section,detective,weakest,personal,record,timeline};
})();