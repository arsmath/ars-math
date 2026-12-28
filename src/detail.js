/* Paired examples. Change exactly one detail, keep all reasoning local. */
const detailLab=(()=>{
 function pair(n,i,reverse){
  const a=i+2,b=i+3,d=20+i*3,k=i+1;
  const [name,prompt,left,right,x,y,trap,why]=[
   ['Углы','В равнобедренном треугольнике угол при основании равен '+d+'°. Найди угол…','при другом конце основания','при вершине',d,180-2*d,180-d,'Углы при основании равны. На вершину остаётся 180° − 2 × '+d+'° = '+(180-2*d)+'°.'],
   ['Векторы','Даны векторы a = ('+a+'; 3) и b = (1; 2). Найди первую координату вектора…','a + b','a − b',a+1,a-1,a,'Первые координаты складываются или вычитаются отдельно. Получаем '+a+' + 1 и '+a+' − 1.'],
   ['Объём','Найди объём куба, если его ребро равно…',a,2*a,a**3,(2*a)**3,2*a**3,'Объём равен ребру в кубе. Удвоение ребра увеличивает объём в 2³ = 8 раз.'],
   ['Вероятность','Из 20 билетов '+a+' содержат вопрос о спорте. Случайно выбранный билет… Найди вероятность.','содержит вопрос о спорте','не содержит вопроса о спорте',a/20,(20-a)/20,1/20,'События противоположны. Для второго подходят '+(20-a)+' из 20 билетов. Сумма вероятностей равна 1.'],
   ['Два события','Монету бросают два раза независимо. Вероятность орла в каждом броске равна 0,'+k+'. Найди вероятность, что орёл выпадет…','оба раза','хотя бы раз',k*k/100,(100-(10-k)**2)/100,k/10,'Два орла — произведение вероятностей. Для «хотя бы раз» вычти из единицы вероятность двух решек.'],
   ['Уравнения','Найди корень уравнения.',`x + ${a} = 20`,`x − ${a} = 20`,20-a,20+a,20,'Чтобы оставить x, выполни обратную операцию с обеих сторон уравнения.'],
   ['Степени','Вычисли значение выражения.',`2${"⁰¹²³⁴⁵⁶⁷⁸⁹"[a]} × 2²`,`2${"⁰¹²³⁴⁵⁶⁷⁸⁹"[a]} : 2²`,2**(a+2),2**(a-2),2**a,'При умножении степеней с одинаковым основанием показатели складываются, при делении — вычитаются.'],
   ['Производная','Касательная к графику в точке x₀ задана уравнением ниже. Найди производную в x₀.',`y = ${a}x + 12`,`y = −${a}x + 12`,a,-a,12,'Производная равна угловому коэффициенту касательной. Число 12 отвечает за сдвиг по вертикали.'],
   ['Формула пути','Путь в километрах равен s = vt. Скорость '+(6*a)+' км/ч. Сколько километров пройдено за…','10 минут','20 минут',a,2*a,6*a,'Время нужно перевести в часы. 10 минут — это 1/6 часа, а 20 минут — 1/3 часа.'],
   ['Проценты','Цена товара '+(a*100)+' ₽. Найди новую цену в рублях после…','скидки 10%','повышения на 10%',a*90,a*110,a*10,'Десятая часть цены — '+(a*10)+' ₽. При скидке её вычитают, при повышении прибавляют.'],
   ['Прямая','Найди ординату точки пересечения прямой с осью Oy.',`y = 12x + ${a}`,`y = 12x − ${a}`,a,-a,12,'На оси Oy координата x равна нулю. Поэтому остаётся только свободный член.'],
   ['Экстремумы','Для функции f(x) = x² + '+k+' на отрезке [0; '+b+'] найди…','наименьшее значение','наибольшее значение',k,b*b+k,b,'Функция возрастает на этом отрезке. Сравни f(0) = '+k+' и f('+b+') = '+(b*b+k)+'.']
  ][n-1];
  return {name,prompt,from:reverse?right:left,to:reverse?left:right,was:reverse?y:x,answer:reverse?x:y,trap,why};
 }
 function similar(t,list,done,blocked){
  if(!t.grp)return null;
  return list.find(x=>x.id!==t.id&&x.n===t.n&&x.grp===t.grp&&x.q!==t.q&&!done[x.id]&&!blocked(x))||null;
 }
 function attach(card,t){
  if(t.gen||t.n>12||!card.closest('#numTask'))return;
  const sol=card.querySelector('.sol');
  if(sol.querySelector('.again-step'))return;
  const match=similar(t,BY[t.n]||[],doneAll(),locked);
  const el=document.createElement('div');el.className='again-step';
  if(match){
   const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent='Решить по той же теме';
   b.onclick=()=>{openNum(t.n,BY[t.n].indexOf(match));$('numTask').scrollIntoView({block:'start'})};
   el.append(b);
  }
  const quick=document.createElement('button');quick.type='button';quick.className='linkbtn';quick.textContent='Одна деталь · '+pair(t.n,0,false).name;
  quick.onclick=()=>open(t.n);el.append(quick);sol.append(el);
 }
 function open(n){
  const modal=document.createElement('dialog');modal.className='detail-lab ars-dialog';modal.setAttribute('aria-label','Одна деталь');
  modal.innerHTML=`<div class="detail-title"><b>Одна деталь</b><button type="button" aria-label="Закрыть">×</button></div>
   <select aria-label="Номер задания">${Array.from({length:12},(_,i)=>`<option value="${i+1}">№${i+1} · ${esc(pair(i+1,0,false).name)}</option>`).join('')}</select>
   <div class="detail-stage"></div>`;
  const select=modal.querySelector('select'),stage=modal.lastElementChild,back=document.activeElement;
  let index=Math.floor(Math.random()*8),reverse=Math.random()<.5;
  function paint(){
   const p=pair(n,index,reverse);
   const nums=[p.was,p.answer,p.trap];
   for(let j=2;j>0;j--){const r=Math.floor(Math.random()*(j+1));[nums[j],nums[r]]=[nums[r],nums[j]]}
   stage.innerHTML=`<p>${p.prompt}</p>
    <div class="detail-compare"><div><small>Было</small><b>${p.from}</b><strong>${fmt(p.was)}</strong></div>
    <div><small>Стало</small><b>${p.to}</b><strong>?</strong></div></div>
    <h3>Какой теперь ответ?</h3>
    <div class="detail-answers">${nums.map(v=>`<button type="button">${fmt(v)}</button>`).join('')}</div>
    <div role="status"></div>`;
   modal.scrollTop=0;
   const buttons=stage.querySelectorAll('button'),result=stage.lastElementChild;
   buttons.forEach((b,j)=>b.onclick=()=>{
    const ok=nums[j]===p.answer;
    buttons.forEach((btn,h)=>{btn.disabled=true;btn.classList.toggle('right',nums[h]===p.answer)});
    stage.querySelector('.detail-compare div:last-child strong').textContent=fmt(p.answer);
    result.innerHTML=`<p><b>${ok?'Верно.':'Ответ — '+fmt(p.answer)+'.'}</b> ${p.why}</p>
     <button type="button" class="btn red">Ещё пример</button><button type="button" class="linkbtn">К задачам №${n}</button>`;
    result.querySelector('.btn').onclick=()=>{index=(index+1)%8;reverse=!reverse;paint();stage.querySelector('button').focus({preventScroll:true})};
    result.lastChild.onclick=()=>{modal.close();prep.launch(n)};
    if(result.getBoundingClientRect().bottom>modal.getBoundingClientRect().bottom)modal.scrollTop=modal.scrollHeight;
   });
  }
  select.value=String(n);select.onchange=()=>{n=+select.value;paint()};
  modal.querySelector('button').onclick=()=>modal.close();
  modal.addEventListener('ars:close',e=>{e.preventDefault();modal.close()});
  modal.onclose=()=>{modal.remove();if(back?.isConnected)back.focus({preventScroll:true})};
  paint();document.body.append(modal);
  if(modal.showModal)modal.showModal();else{modal.setAttribute('open','');modal.close=()=>modal.onclose()}
 }
 function start(){
  const p=store.get('ars-plan',null),focus=+p?.focus;
  const weak=practice.weakest(stats,{}).find(n=>n<=12);
  open(Number.isInteger(focus)&&focus>0&&focus<=12?focus:weak||1);
 }
 return {pair,similar,attach,start};
})();
