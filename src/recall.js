// Append only. Existing 0–126 are saved on pupils' devices.
const formulaTopics={
 'Тригонометрия':[1,6,7,13,17], 'Производная':[8,12], 'Степени':[6,7,13,15],
 'Логарифмы':[6,7,13,15], 'Квадраты':[7], 'Стереометрия':[3,14],
 'Планиметрия':[1,17], 'Алгебра':[6,7,13,15,18], 'Вероятность':[4,5],
 'Прогрессии':[16,19]
};
function addFormulas(topic,nums,items){
 for(const [front,back,targets] of items)C.push([topic,front,back,targets||nums]);
}
addFormulas('Векторы',[2],[
 ['Вектор из A в B',T`$(x_B-x_A;\,y_B-y_A)$`],
 ['Длина вектора (x; y)',T`$\sqrt{x^2+y^2}$`],
 ['Скалярное произведение в координатах',T`$x_1x_2+y_1y_2$`],
 ['Скалярное произведение через угол',T`$|\vec a|\,|\vec b|\cos\alpha$`],
 ['Признак перпендикулярности ненулевых векторов',T`$\vec a\cdot\vec b=0$`],
 ['Условие коллинеарности на плоскости',T`$x_1y_2=x_2y_1$`]
]);
addFormulas('Вероятность',[4,5],[
 ['Вероятность события при m благоприятных исходах из n равновозможных',T`$P=\frac mn$`],
 ['Сумма вероятностей всех исходов конечного опыта','1'],
 ['Вероятность хотя бы одного успеха за n независимых попыток с вероятностью p',T`$1-(1-p)^n$`,[5]],
 ['Вероятность объединения событий A и B',T`$P(A)+P(B)-P(A\cap B)$`,[5]],
 ['Вероятность двух несовместных событий одновременно','0'],
 ['Два броска честной монеты. Вероятность ровно одного орла',T`$\frac12$`]
]);
addFormulas('Прикладные формулы',[9],[
 ['Вырази время из s = vt при v > 0',T`$t=s/v$`],
 ['Вырази R из U = IR при I ≠ 0',T`$R=U/I$`],
 ['Кинетическая энергия тела',T`$E_k=mv^2/2$`],
 ['Вырази скорость через кинетическую энергию и массу',T`$v=\sqrt{2E_k/m}$`],
 ['Вырази плотность через массу и объём',T`$\rho=m/V$`],
 ['Переведи скорость из км/ч в м/с','Раздели на 3,6']
]);
addFormulas('Движение и работа',[10],[
 ['Средняя скорость за всю поездку','Весь путь разделить на всё время'],
 ['Скорость по течению при собственной скорости v и скорости течения u',T`$v+u$`],
 ['Скорость против течения при v > u',T`$v-u$`],
 ['Производительность, если вся работа занимает t часов',T`$1/t$ работы в час`],
 ['Время совместной работы, если по отдельности нужно a и b часов',T`$\frac{ab}{a+b}$ ч`],
 ['Средняя скорость на двух равных отрезках пути со скоростями u и v',T`$\frac{2uv}{u+v}$`]
]);
addFormulas('Графики функций',[11],[
 ['Наклон прямой через две точки с разными абсциссами',T`$k=\frac{y_2-y_1}{x_2-x_1}$`,[8,11]],
 ['Где прямая y = kx + b пересекает ось Oy?',T`$(0;b)$`],
 ['Абсцисса вершины параболы y = ax² + bx + c',T`$x_0=-\frac b{2a}$`,[11,12,18]],
 ['Как сдвинется график y = f(x − 3)?','На 3 вправо'],
 ['Как сдвинется график y = f(x) + 2?','На 2 вверх'],
 ['Когда ветви параболы направлены вниз?',T`$a\lt 0$`,[11,12,18]],
 ['Касательная к графику в точке с абсциссой a',T`$y=f(a)+f'(a)(x-a)$`,[8,11,12]]
]);
addFormulas('Проценты и кредиты',[10,16],[
 ['Множитель при увеличении на p процентов',T`$1+\frac{p}{100}$`],
 ['Множитель при снижении на p процентов',T`$1-\frac{p}{100}$`],
 ['Вклад S через n лет с ежегодной капитализацией под p процентов',T`$S(1+p/100)^n$`,[16]],
 ['Остаток долга S после начисления p процентов и взноса A',T`$S(1+p/100)-A$`,[16]],
 ['Переплата по кредиту без комиссий','Сумма платежей минус сумма кредита',[16]],
 ['Основной долг S уменьшается равномерно за n платежей. На сколько за один платёж?',T`$S/n$`,[16]]
]);
addFormulas('Неравенства',[15],[
 ['При делении неравенства на отрицательное число…','Знак меняется на противоположный'],
 ['Когда логарифмическая функция убывает?',T`$0\lt a\lt 1$`],
 ['При каких основаниях показательная функция возрастает?',T`$a>1$`],
 ['Что происходит со знаком произведения при переходе через корень чётной кратности?','Знак сохраняется'],
 ['Реши |x| < a при a > 0',T`$-a\lt x\lt a$`,[15,18]]
]);
addFormulas('Параметры',[18],[
 ['При каком дискриминанте квадратное уравнение имеет один корень?',T`$D=0$`],
 ['Когда ax = b имеет бесконечно много решений?',T`$a=b=0$`],
 ['Когда ax = b не имеет решений?',T`$a=0,\ b\ne0$`],
 ['Число решений |x| = a при a > 0','Два'],
 ['Сколько корней уравнения f(x) = a видно на графике?','Столько, сколько пересечений с прямой y = a']
]);
addFormulas('Теория чисел',[19],[
 ['Двузначное число с цифрами a и b',T`$10a+b$`],
 ['Общий вид нечётного числа',T`$2k+1,\ k\in\mathbb Z$`],
 ['Признак делимости на 9','Сумма цифр делится на 9'],
 ['Возможные остатки квадрата целого числа при делении на 4','0 или 1'],
 ['Число при делении на 7 даёт остаток 3. Как его записать?',T`$7k+3,\ k\in\mathbb Z$`],
 ['Произведение НОД и НОК натуральных чисел a и b',T`$ab$`]
]);
addFormulas('Планиметрия',[1,17],[
 ['Теорема синусов через радиус описанной окружности',T`$\frac a{\sin A}=2R$`],
 ['Теорема косинусов для стороны c',T`$c^2=a^2+b^2-2ab\cos C$`],
 ['Площадь треугольника через две стороны и угол между ними',T`$\frac12 ab\sin C$`],
 ['Площадь треугольника через полупериметр p и радиус вписанной окружности r',T`$S=pr$`]
]);
addFormulas('Стереометрия',[3,14],[
 ['Пространственная диагональ куба со стороной a',T`$a\sqrt3$`],
 ['Диагональ прямоугольного параллелепипеда',T`$\sqrt{a^2+b^2+c^2}$`],
 ['Объём призмы через площадь основания S и высоту h',T`$V=Sh$`],
 ['Угол между прямой и плоскостью для наклонной','Угол между наклонной и её проекцией на плоскость',[14]]
]);
// Specific exceptions for the original stable deck.
for(const i of [4,5,6])C[i][3]=[6,7,13];
for(const i of [15,16])C[i][3]=[14];
for(const i of [11,12])C[i][3]=[7];
for(let i=33;i<77;i++)if(C[i][0]==='Логарифмы')C[i][3]=[6,7];
addFormulas('Производная',[8,12],[
 ['Внутри интервала производная положительна. Как ведёт себя функция?','Возрастает'],
 ['Знак производной меняется с плюса на минус. Что в этой точке непрерывной функции?','Локальный максимум'],
 ['Знак производной меняется с минуса на плюс. Что в этой точке непрерывной функции?','Локальный минимум'],
 ['Где искать наибольшее значение непрерывной функции на отрезке?','На концах и во внутренних критических точках',[12]],
 ['Геометрический смысл производной в точке','Угловой коэффициент касательной',[8]]
]);
addFormulas('Алгебра',[6,13],[
 ['Когда квадратный корень определён в действительных числах?','Подкоренное выражение неотрицательно'],
 ['Что проверить перед сокращением дроби?','Знаменатель не равен нулю',[6,7,13,15]],
 ['Когда логарифм определён?',T`$x>0,\ a>0,\ a\ne1$ для $\log_a x$`,[6,7,13,15]],
 ['Какие корни могут появиться при возведении уравнения в квадрат?','Посторонние. Нужна проверка.']
]);
const cardTargets=id=>C[id][3]||formulaTopics[C[id][0]];
let known=store.get('ars-known',[])||[];
const flash=(()=>{
 const ids=C.map((_,i)=>i),modes=['all','topic','number','hard'];
 const select=$('cFilter'),face=$('flip'),flags=new Set(store.get('ars-hard-local',[])||[]);
 const topics=[...new Set(C.map(c=>c[0]))].sort((a,b)=>a.localeCompare(b,'ru'));
 const numbers=Object.keys(TOP).map(Number);
 let mode='all',pool=[],queue=[],last=-1,timer,round=1;
 const picked={topic:topics[0],number:1};
 function shuffle(list){
  for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  if(list.length>1&&list[0]===last)list.push(list.shift());
  return list;
 }
 function filter(){
  return ids.filter(id=>mode==='all'||(mode==='topic'?C[id][0]===picked.topic:mode==='number'?cardTargets(id).includes(picked.number):flags.has(id)));
 }
 function reset(){
  pool=filter();round=1;
  queue=shuffle(pool.filter(id=>!known.includes(id)));
  if(!queue.length)queue=shuffle([...pool]);
  show();
 }
 function choose(key){
  mode=key;
  for(const name of modes)$('cm-'+name).setAttribute('aria-pressed',String(name===mode));
  select.hidden=key!=='topic'&&key!=='number';
  $('cPractice').hidden=key!=='number';
  if(!select.hidden){
   const topic=key==='topic';
   select.setAttribute('aria-label',topic?'Тема карточек':'Номер задания ЕГЭ');
   const compact={5:'Вероятность (сложная)',12:'Максимум и минимум',16:'Экономика'};
   select.replaceChildren(...(topic?topics:numbers).map(x=>new Option(topic?x:'№'+x+' · '+(compact[x]||TOP[x]),String(x))));
   select.value=String(picked[key]);
   $('cPractice').textContent='К задачам №'+picked.number+' →';
  }
  reset();
 }
 function side(back){
  face.classList.toggle('on',back);
  face.setAttribute('aria-pressed',String(back));face.setAttribute('aria-describedby',back?'cBack':'cFront');
  $('cQuestion').setAttribute('aria-hidden',String(back));$('cAnswer').setAttribute('aria-hidden',String(!back));
 }
 function refreshCount(){
  if(!pool.length)return;
  const count=pool.filter(id=>known.includes(id)).length;
  $('cReset').hidden=count===0;
  $('cDone').textContent=count;$('cTotal').textContent=pool.length;
  $('cBar').style.width=Math.round(count/pool.length*100)+'%';
 }
 function show(){
  clearTimeout(timer);
  const was=face.classList.contains('on');
  side(false);
  $('hardCount').textContent=flags.size||'';
  const empty=!pool.length;
  $('cEmpty').hidden=!empty;$('cStudy').hidden=empty;
  if(empty){last=-1;return}
  if(!queue.length){round++;queue=shuffle([...pool])}
  last=queue[0];
  refreshCount();
  $('cRound').textContent='Круг '+round;
  $('cKnow').disabled=$('cAgain').disabled=false;
  const [topic,q,a]=C[last];
  face.setAttribute('aria-busy','true');
  timer=setTimeout(()=>{
   $('cTopic').textContent=topic;
   window.MathJax?.typesetClear?.([face]);
   $('cFront').innerHTML=q;$('cBack').innerHTML=a;
   $('cNums').textContent='№ '+cardTargets(last).join(' · ');
   tex(face);face.setAttribute('aria-busy','false');
  },was&&!reduce?170:0);
 }
 function mark(id,ok){
  if(ok){flags.delete(id);if(!known.includes(id))known.push(id)}
  else{flags.add(id);known=known.filter(n=>n!==id)}
  store.set('ars-hard-local',[...flags]);store.set('ars-known',known);sync();
 }
 function rate(ok){
  if(last<0||face.getAttribute('aria-busy')==='true')return;
  const id=queue.shift();
  mark(id,ok);
  if(mode==='hard')pool=filter();
  if(!ok&&pool.length>1&&!queue.length)queue=shuffle(pool.filter(n=>n!==id));
  if(!ok)queue.splice(Math.min(4,queue.length),0,id);
  show();
 }
 for(const name of modes)$('cm-'+name).onclick=()=>{if(mode!==name)choose(name)};
 select.onchange=()=>{picked[mode]=mode==='number'?+select.value:select.value;reset();$('cPractice').textContent='К задачам №'+picked.number+' →'};
 face.onclick=()=>side(!face.classList.contains('on'));
 face.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();face.onclick()}};
 $('cKnow').onclick=()=>rate(true);$('cAgain').onclick=()=>rate(false);
 $('cAllBack').onclick=()=>choose('all');
 $('cPractice').onclick=()=>{if(!BANK)return;setTab('num');if(cur.n!==picked.number)openNum(picked.number,0);$('numHead').scrollIntoView({block:'start'})};
 $('cReset').onclick=async()=>{
  if(await arsConfirm('Снять отметки «Знаю» в этой подборке?','Снять отметки')){
   known=known.filter(id=>!pool.includes(id));store.set('ars-known',known);sync();reset();
  }
 };
 choose('all');
 function forNumber(n){
  formulaSessions.close();picked.number=n;choose('number');
  $('cards').scrollIntoView({block:'start'});
 }
 return {reset,refreshCount,forNumber,mark,selected:filter,hard:()=>[...flags]};
})();
function rebuild(){flash.reset()}
