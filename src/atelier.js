const atelier=(()=>{
 const lessons=[
 ['Угол при вершине','AC = BC, угол A равен 37°. Найди угол C.',[
  ['Проводим основание AB.','<path d="M30 158H310"/><text x="23" y="178">A</text><text x="304" y="178">B</text>'],
  ['Строим равные стороны. Углы у основания равны.','<path d="M30 158L170 52.5L310 158M96 99l8 12M236 111l8-12"/><text x="165" y="42">C</text>'],
  ['Отмечаем по 37° при A и B.','<path class="lit" d="M65 158Q65 145 58 137M275 158Q275 145 282 137"/><text x="78" y="149">37°</text><text x="233" y="149">37°</text>'],
  ['Из суммы углов вычитаем два известных. Получаем 180° − 74° = 106°.','<path class="lit" d="M146 71Q170 95 194 71"/><text x="150" y="106">106°</text>']]],
 ['Средняя линия','Площадь ABC равна 24. D и E — середины AC и BC. Найди площадь CDE.',[
  ['Построим треугольник ABC.','<path d="M30 165L130 25L310 165Z"/><text x="20" y="183">A</text><text x="307" y="183">B</text><text x="125" y="18">C</text>'],
  ['Делим стороны пополам.','<circle cx="80" cy="95" r="4"/><circle cx="220" cy="95" r="4"/><text x="58" y="97">D</text><text x="232" y="97">E</text>'],
  ['DE параллельна AB и вдвое короче. Треугольники подобны.','<path class="lit" d="M80 95H220"/>'],
  ['Площадь уменьшается в квадрат коэффициента подобия. 24 × (½)² = 6.','<path class="shade" d="M80 95L130 25L220 95Z"/><text x="133" y="79">6</text>']]],
 ['Высота к гипотенузе','Катеты равны 9 и 12. Найди высоту CH, опущенную на гипотенузу.',[
  ['Проводим два перпендикулярных катета.','<path d="M75 26V161H255M75 149H87V161"/><text x="56" y="24">A</text><text x="264" y="168">B</text><text x="55" y="177">C</text><text x="53" y="98">9</text><text x="151" y="182">12</text>'],
  ['По теореме Пифагора AB = √(81 + 144) = 15.','<path d="M75 26L255 161"/><text x="190" y="95">15</text>'],
  ['Опускаем перпендикуляр из C на AB.','<path class="lit" d="M75 161L139.8 74.6M133.8 82.6l8 6 6-8"/><text x="141" y="65">H</text>'],
  ['Вычисляем площадь двумя способами. 9 × 12 = 15 × CH, поэтому CH = 7,2.','<text x="117" y="130">7,2</text>']]]];
 const papers=[
 ['Решить x² = 16',['Переносим 16 влево. Получаем x² − 16 = 0.','Раскладываем на множители (x − 4)(x + 4) = 0.','Ответ только x = 4.'],2,'Нулю может равняться любой множитель. Подходят 4 и −4.'],
 ['Найти минимум y = x² − 6x + 11',['Выделим квадрат (x − 3)² + 2.','Квадрат неотрицателен и равен нулю при x = 3.','Наименьшее значение равно 2.'],-1,'При x = 3 нижняя граница достигается.'],
 ['Решить 0,5ˣ > 0,25',['Запишем 0,25 как 0,5².','Сравним показатели и получим x > 2.'],1,'Основание между 0 и 1. Функция убывает, поэтому x < 2.'],
 ['Найти вероятность хотя бы одного орла за два независимых броска честной монеты',['Вероятность двух решек равна ½ + ½.','Вычтем её из единицы. Получим 0.'],0,'Для двух независимых событий вероятности перемножаются. Ответ равен 1 − ¼ = ¾.'],
 ['Найти площадь круга диаметра 8',['Радиус равен 4.','Площадь равна π × 4² = 16π.'],-1,'Верно использован радиус, равный половине диаметра.'],
 ['Решить √(x + 2) = x',['После возведения в квадрат x² − x − 2 = 0.','Кандидаты равны 2 и −1.','Оба корня подходят.'],2,'Корень неотрицателен. Проверка оставляет только x = 2.']];
 function mount(host){
  const block=document.createElement('section');block.className='atelier';
  block.innerHTML='<div class="studio-tabs"><button type="button" data-mode="draw">Живой чертёж</button><button type="button" data-mode="judge">Экзаменатор</button><button type="button" data-mode="cube">Сечения куба</button><button type="button" data-mode="detect">Детектив</button></div><div class="workshop"></div>';
  host.prepend(block);
  const panel=block.lastChild;
  function draw(n){
   const [name,q,steps]=lessons[n];
   panel.innerHTML=`<select aria-label="Выбери построение">${lessons.map(([title],i)=>`<option value="${i}" ${i===n?'selected':''}>${title}</option>`).join('')}</select><p>${q}</p><svg viewBox="0 0 340 194" aria-label="${name}" role="img"></svg><div class="seek"><button type="button" aria-label="Предыдущий шаг">←</button><input type="range" min="0" max="${steps.length-1}" value="0" aria-label="Перемотка построения"><button type="button" aria-label="Следующий шаг">→</button></div><div class="explain" aria-live="polite"></div>`;
   const slider=panel.querySelector('input'),[back,next]=panel.querySelectorAll('button'),svg=panel.querySelector('svg');
   function go(i){
    const from=svg.children.length;
    while(svg.children.length>i+1)svg.lastElementChild.remove();
    for(let k=from;k<=i;k++)svg.insertAdjacentHTML('beforeend','<g>'+steps[k][1]+'</g>');
    slider.value=i;back.disabled=i===0;next.disabled=i===steps.length-1;
    panel.lastChild.textContent=(i+1)+' / '+steps.length+' · '+steps[i][0];
   }
   slider.oninput=()=>go(+slider.value);back.onclick=()=>go(+slider.value-1);next.onclick=()=>go(+slider.value+1);
   panel.firstChild.onchange=e=>draw(+e.target.value);go(0);
  }
  function judge(i,score){
   if(i===papers.length){
    panel.innerHTML=`<h3>Верных проверок — ${score} из ${i}</h3><button type="button">Проверить заново</button>`;
    panel.lastChild.onclick=()=>judge(0,0);return;
   }
   const [title,lines,bad,why]=papers[i];
   panel.innerHTML=`<small>Работа ${i+1} из ${papers.length} · Верно ${score}</small><h3>${title}</h3><p>Выбери первую ошибочную строку или зачти работу целиком.</p>${[...lines,'Всё верно'].map((l,k)=>`<button type="button" class="verdict-row">${k<lines.length?k+1+'. ':''}${l}</button>`).join('')}<div aria-live="polite"></div>`;
   const keys=[...panel.querySelectorAll('button')],correct=bad===-1?lines.length:bad;
   keys.forEach((b,k)=>b.onclick=()=>{
    keys.forEach(x=>x.disabled=true);keys[correct].classList.add('right-choice');
    const ok=k===correct;if(!ok)b.classList.add('wrong-choice');
    panel.lastChild.innerHTML=`<p><b>${ok?'Верно.':bad===-1?'В работе нет ошибок.':'Ошибка в строке '+(bad+1)+'.'}</b> ${why}</p><button type="button">${i+1===papers.length?'Итоги':'Следующая работа'}</button>`;
    panel.lastChild.lastChild.onclick=()=>{judge(i+1,score+Number(ok));block.scrollIntoView({block:'start'})};
   });
  }
  const modes=block.querySelectorAll('[data-mode]');
  modes.forEach(b=>b.onclick=()=>{
   if(panel.childElementCount&&b.getAttribute('aria-pressed')==='true')return;
   modes.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   panel.oninput=null;
   if(b.dataset.mode==='cube')practice.cube(panel);else if(b.dataset.mode==='detect')practice.detective(panel);else if(b.dataset.mode==='draw')draw(0);else judge(0,0);
  });
  modes[0].click();
 }
 const branches=[['Геометрия',1,2,3,14,17],['Вероятность',4,5],['Алгебра',6,7,13,15,18,19],['Функции',8,11,12],['Модели и задачи',9,10,16]];
 function map(box,rows){
  const node=document.createElement('section');node.className='knowledge';
  const results={};
  function point(n){
   const {max,ok}=rows[n-1];
   const pct=max?Math.round(100*ok/max):null;
   results[n]=max?ok+' из '+max+(n<=12?' верных ответов':' баллов по самопроверке'):'Пока нет попыток';
   return `<button type="button" data-topic="${n}" aria-label="№${n}. ${esc(TOP[n])}. ${results[n]}" style="--pct:${pct||0}%"><b>${n}</b><small>${pct===null?'—':pct+'%'}</small></button>`;
  }
  node.innerHTML=`<h3>Карта знаний</h3><p>Часть 1 — точность ответов. Часть 2 — доля баллов по самопроверке. Нажми на номер для тренировки.</p>${branches.map(([label,...nums])=>`<div class="branch"><b>${label}</b><div>${nums.map(point).join('')}</div></div>`).join('')}<div class="topic-info" aria-live="polite"></div>`;
  const info=node.lastChild;
  const keys=node.querySelectorAll('[data-topic]');
  keys.forEach(b=>b.onclick=e=>{
   const n=+b.dataset.topic;
   keys.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   b.closest('.branch').after(info);
   info.innerHTML=`<b>№${n} · ${esc(TOP[n])}</b><p>${results[n]}</p><button type="button" class="btn red">Тренировать №${n}</button>`;
   if(e.isTrusted)info.scrollIntoView({block:'nearest'});
   info.lastChild.onclick=()=>prep.launch(n);
   const formulas=document.createElement('button');formulas.type='button';formulas.className='linkbtn';formulas.textContent='Формулы';
   formulas.onclick=()=>flash.forNumber(n);info.append(formulas);
  });
  box.prepend(node);
 }
 return {mount,map,branches,lessons,papers};
})();
