// Keys refer to stable card IDs. The correct answer always comes from the deck.
const recallDrills=(()=>{
 const traps={
  0:['$1$',T`$\frac{\sqrt3}{2}$`,'Синус 30° равен половине. Корень из трёх пополам — косинус этого угла.'],
  3:[T`$\frac1{\sqrt3}$`,'$1$','Раздели синус 60° на косинус 60°. Обратное отношение даёт котангенс.'],
  7:['$3x$','$x^2$','Вынеси показатель степени и уменьши его на единицу.'],
  9:[T`$\sin x$`,T`$-\cos x$`,'У производной косинуса перед синусом появляется минус.'],
  10:[T`$\frac1{x^2}$`,'$x$','На области x > 0 производная натурального логарифма равна обратному числу.'],
  17:[T`$4\pi R^2$`,T`$\frac13\pi R^3$`,'Площадь сферы зависит от квадрата радиуса. В объёме шара нужен куб радиуса и коэффициент 4/3.'],
  103:['$a^2-b^2$','$a^2+2ab+b^2$','При умножении двух одинаковых скобок получаются два слагаемых −ab.'],
  104:['$(a-b)^2$','$(a+b)^2$','Разность квадратов раскладывается на две скобки с разными знаками.'],
  105:['$D=b^2+4ac$','$D=b^2-2ac$','Для уравнения ax² + bx + c = 0 из квадрата b вычитают 4ac.'],
  107:['$a_1+nd$','$a_1+(n+1)d$','От первого члена до n-го ровно n − 1 переходов.'],
  109:[T`$\sin x\cos x$`,T`$2\sin^2 x$`,'В формуле синуса суммы при одинаковых углах оба слагаемых равны.'],
  110:[T`$\cos^2 x+\sin^2 x$`,T`$\sin^2 x-\cos^2 x$`,'Проверь при x = 0 и x = 90°. Сумма квадратов всегда равна единице.'],
  112:["$u'v'$","$u'v-uv'$",'Дифференцируем каждый множитель по очереди и складываем два произведения.'],
  114:[T`$-\cos x$`,T`$-\sin x$`,'Производная синуса равна косинусу. При x = 0 наклон положительный.'],
  115:['$(a+b)h$',T`$\frac{a-b}{2}h$`,'Высоту умножают на среднюю линию, то есть на полусумму оснований.'],
  117:['$d_1d_2$',T`$\frac{d_1+d_2}2$`,'Диагонали перпендикулярны. Площадь равна половине их произведения.'],
  120:[T`$\pi R^2h$`,T`$\frac13\pi Rh^2$`,'У конуса треть объёма цилиндра с тем же основанием и высотой.'],
  122:['$1+P(A)$','$-P(A)$','Событие и его дополнение вместе исчерпывают все исходы.'],
  123:['$P(A)+P(B)$','$P(A)-P(B)$','Для одновременного наступления независимых событий вероятности перемножают.'],
  124:[T`$\log_a x\cdot\log_a y$`,T`$\log_a x-\log_a y$`,'Произведению под логарифмом соответствует сумма. Разность получилась бы для частного.'],
  125:['$a^{mn}$','$a^{m-n}$','При умножении степеней одного основания показатели складываются.'],
  128:[T`$\sqrt{x^2-y^2}$`,'$x^2+y^2$','Применяем теорему Пифагора. Сумма квадратов даёт квадрат длины.'],
  129:['$x_1y_2+x_2y_1$','$x_1x_2-y_1y_2$','Умножаем одноимённые координаты, затем складываем произведения.'],
  135:['$p^n$','$(1-p)^n$','Вычти из единицы вероятность того, что ни одна попытка не удалась.'],
  140:['$R=I/U$','$R=UI$','Чтобы оставить R, раздели обе части на силу тока I.'],
  144:['Умножь на 3,6','Раздели на 60','В километре 1000 метров, а в часе 3600 секунд. Отношение равно 1/3,6.'],
  149:[T`$\frac{a+b}{2}$ ч`,T`$\frac{a+b}{ab}$ ч`,'Сначала сложи производительности 1/a и 1/b. Время равно единице, делённой на сумму.'],
  153:[T`$\frac b{2a}$`,T`$-\frac b{a}$`,'В вершине производная равна нулю. Реши 2ax + b = 0.'],
  154:['На 3 влево','На 3 вниз','Старое значение аргумента достигается при x на три больше.'],
  159:[T`$\frac p{100}$`,T`$1+\frac p{100}$`,'После скидки остаётся 100 − p процентов первоначального значения.'],
  160:['$S(1+np/100)$','$S(1+p/100)^{n-1}$','При капитализации каждый год весь накопленный вклад умножается на один и тот же коэффициент.'],
  165:[T`$a\gt1$`,T`$a\lt0$`,'Убывание соответствует положительному основанию меньше единицы.'],
  169:['$D>0$',T`$D\lt0$`,'При нулевом дискриминанте два корня совпадают.'],
  174:['$a+10b$','$a+b$','Первая цифра даёт число десятков, вторая — число единиц.'],
  177:['0 или 2','1 или 3','Квадрат чётного числа делится на 4, а квадрат нечётного даёт остаток 1.'],
  184:[T`$a\sqrt2$`,'$3a$','У пространственной диагонали квадрат длины равен сумме трёх квадратов рёбер.']
 };
 function plan(ids,hard,weak,shuffle){
  const rank=id=>hard.has(id)?2:cardTargets(id).some(n=>weak.has(n))?1:0;
  const ordered=shuffle(ids.slice()).sort((a,b)=>rank(b)-rank(a)||Number(b>=103)-Number(a>=103));
  const result=[];
  // Mix retrieval and multiple choice without repeating a card in one session.
  for(let i=0;i<12&&ordered.length;i++){
   const index=i%2?ordered.findIndex(id=>traps[id]&&rank(id)>=rank(ordered[0])):ordered.findIndex(id=>!traps[id]&&rank(id)===rank(ordered[0]));
   const [id]=ordered.splice(index<0?0:index,1);
   result.push({id,choice:i%2===1&&index>=0});
  }
  return result;
 }
 function shortAnswer(text){
  return text.replace(/^\$[^$=]+=/,'$');
 }
 return {traps,plan,shortAnswer};
})();
function mountFormulaSessions(){
 const panel=$('drillPanel'),menu=$('drillMenu'),toggle=$('drillToggle'),deck=$('basicDeck');
 const {traps,plan,shortAnswer}=recallDrills;
 const titles={trap:'Антиловушки ЕГЭ',oral:'Устный зачёт',exam:'Перед экзаменом'};
 let current=null,interval;
 function shuffle(list){
  for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list;
 }
 function menuOpen(open){
  menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
 }
 function paint(content){
  window.MathJax?.typesetClear?.([panel]);
  panel.innerHTML=content;
  tex(panel);
 }
 function top(){
  if($('cards').offsetWidth&&$('cards').getBoundingClientRect().top<0&&document.documentElement.dataset.arsPage!=='trainer')$('cards').scrollIntoView({block:'start'});
 }
 function close(){
  clearInterval(interval);current=null;
  deck.hidden=false;panel.hidden=true;toggle.hidden=false;menuOpen(false);
  $('recallTitle').textContent='Повтори формулы';paint('');flash.reset();
 }
 function tick(){
  const s=current;
  if(!s||!s.until)return;
  const left=Math.max(0,Math.ceil((s.until-Date.now())/1000));
  if(!left){finish(true);return}
  if($('drillTime'))$('drillTime').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 }
 function start(kind){
  clearInterval(interval);menuOpen(false);toggle.hidden=true;
  const selected=flash.selected(),hard=new Set(flash.hard());
  if(kind==='oral'&&!selected.length){toggle.hidden=false;toast('Выбери подборку с карточками для зачёта');return}
  const missed=new Set(errs.slice(-30));
  const weak=new Set((BANK?.tasks||[]).filter(t=>missed.has(t.id)).map(t=>t.n));
  let batch;
  if(kind==='exam')batch=plan(C.map((_,i)=>i),hard,weak,shuffle);
  else if(kind==='trap')batch=shuffle(Object.keys(traps).map(Number)).slice(0,6).map(id=>({id,choice:true}));
  else batch=shuffle(selected).slice(0,7).map(id=>({id,choice:false}));
  current={kind,batch,answers:[],until:kind==='exam'?Date.now()+600000:0,
   label:kind==='exam'?(weak.size||hard.size?'Сложные формулы и темы ошибок':'Стартовая подборка · 10 минут'):kind==='oral'?'Ответь вслух и сверь себя':'Выбери верный ответ'};
  deck.hidden=true;panel.hidden=false;
  $('recallTitle').textContent=titles[kind];
  if(current.until)interval=setInterval(tick,500);
  ask();
 }
 function record(ok){
  const s=current;
  if(!s||s.finished)return;
  if(s.until&&Date.now()>=s.until){finish(true);return}
  const {id,choice}=s.batch[s.answers.length];
  s.answers.push({id,ok});
  if(!ok||!choice)flash.mark(id,ok);
  return true;
 }
 function finish(expired=false){
  clearInterval(interval);
  const s=current;if(!s||s.finished)return;
  s.finished=true;
  const wrong=s.answers.filter(x=>!x.ok),done=s.answers.length;
  paint(`<div class="drill-result"><small>${expired?'Время вышло':done===s.batch.length?'Готово':'Итоги'}</small><h3>${done?'Верно '+(done-wrong.length)+' из '+done:'Нет проверенных ответов'}</h3>
   ${wrong.length?'К повторению · '+wrong.length+'<p>'+[...new Set(wrong.map(x=>C[x.id][0]))].join(' · ')+'</p><button class="btn red" data-do="review">Повторить ошибки</button>':''}
   <button class="btn ghost" data-do="again">Ещё раз</button><button class="btn ghost" data-do="close">К карточкам</button></div>`);
  top();
 }
 function ask(){
  const s=current,i=s.answers.length;
  if(i>=s.batch.length){finish();return}
  const {id,choice}=s.batch[i], [topic,q,a]=C[id];
  const answer=choice?shortAnswer(a):a;
  const options=choice?shuffle([answer,...traps[id].slice(0,2).map(shortAnswer)]):[];
  paint(`<div class="drill-meta"><b>${i+1} из ${s.batch.length}</b><span id="drillTime"></span><button class="linkbtn" data-do="stop">Завершить</button></div>
   <div class="progress"><i style="width:${100*i/s.batch.length}%"></i></div>
   <p class="drill-guide">${s.label}</p>
   <div class="drill-q"><small>${topic}</small><div>${q}</div></div>
   ${choice?options.map((v,k)=>`<button class="drill-option" data-answer="${k}"><span>${'АБВ'[k]}</span><b>${v}</b></button>`).join(''):'<button class="btn red" data-do="reveal">Сверить ответ</button>'}
   <div id="drillWhy" role="status"></div>`);
  tick();top();
  if(s.finished)return;
  if(choice){
   const keys=[...panel.querySelectorAll('[data-answer]')];
   keys.forEach((key,k)=>key.onclick=()=>{
    if(key.disabled||s!==current||i!==s.answers.length)return;
    const ok=options[k]===answer;if(!record(ok))return;
    keys.forEach((b,j)=>{b.disabled=true;if(options[j]===answer){b.classList.add('drill-good');b.firstChild.textContent='✓'}});
    if(!ok){key.classList.add('drill-bad');key.firstChild.textContent='×'}
    $('drillWhy').innerHTML=`<p><b>${ok?'Верно.':'Есть ошибка.'}</b> ${traps[id][2]}</p><button class="btn red" data-do="next">${i+1===s.batch.length?'Итоги':'Дальше'}</button>`;
    $('drillWhy').scrollIntoView({block:'nearest'});
   });
  }else{
   panel.querySelector('[data-do="reveal"]').onclick=e=>{
    e.currentTarget.hidden=true;
    $('drillWhy').innerHTML=`<div class="drill-a">${a}</div><div class="decktools"><button class="btn ghost" data-do="no">Повторить</button><button class="btn red" data-do="yes">Вспомнил</button></div>`;
    tex($('drillWhy'));$('drillWhy').scrollIntoView({block:'nearest'});
   };
  }
 }
 toggle.onclick=()=>menuOpen(menu.hidden);
 menu.onclick=e=>{const b=e.target.closest('[data-drill]');if(b)start(b.dataset.drill)};
 panel.onclick=e=>{
  const action=e.target.closest('[data-do]')?.dataset.do;
  if(action==='close')close();
  if(action==='again'){
   if(current.review){current={...current,finished:false,answers:[]};ask()}
   else if(current.kind==='oral'&&!flash.selected().length)close();
   else start(current.kind);
  }
  if(action==='stop'){if(current.answers.length)finish();else close()}
  if(action==='next')ask();
  if(action==='review'){
   const batch=current.answers.filter(x=>!x.ok).map(x=>({id:x.id,choice:false}));
   current={batch,review:true,answers:[],kind:'oral',label:'Ответь вслух и сверь себя'};
   $('recallTitle').textContent='Повтори ошибки';ask();
  }
  if(action==='yes'||action==='no'){if(record(action==='yes'))ask()}
 };
 return {close};
}
const formulaSessions=mountFormulaSessions();
