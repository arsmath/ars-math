/* =================== ВТОРАЯ ЧАСТЬ ПО ШАГАМ (14 и 16) — без ИИ =================== */
/* Задача генерируется с новыми числами, решение разбито на шаги-развилки. Видно, на каком шаге ошибка, и как оформить ответ. */
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
function shuf(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
// k — число шестых долей π: 7 → 7π/6
function piT(k){if(k===0)return'0';const g=gcd(Math.abs(k),6),n=k/g,d=6/g,s=n<0?'-':'',a=Math.abs(n),num=(a===1?'':a)+'\\pi';return s+(d===1?num:`\\frac{${num}}{${d}}`)}
const halfT=r=>r>0?'\\frac12':'-\\frac12';
const sgn=(v,first)=>v<0?'-'+Math.abs(v):(first?''+v:'+'+v),sgnz=v=>v===0?'':sgn(v);
const lin=(c,t)=>c===0?'':(c===1?'+'+t:c===-1?'-'+t:sgn(c)+t);
const xm=p=>p===0?'x':p>0?`x-${p}`:`x+${-p}`;

function genStep14(){
 const f=pick(['sin','cos']),o=f==='sin'?'cos':'sin',r1=pick([.5,-.5]),r2=pick([2,3,-2,-3]);
 const b=-(2*r1+2*r2),c=2*r1*r2; // 2t²+bt+c=0
 // в условии — другая функция в квадрате: 2t² = 2 − 2·o²
 const eq=`2\\${o}^2 x${lin(-b,'\\'+f+' x')}${sgnz(-(c+2))}=0`;
 // корни уравнения f x = r1 в шестых долях π (на [−π; π])
 const base={sin:{'.5':[1,5],'-.5':[-1,-5]},cos:{'.5':[2,-2],'-.5':[4,-4]}}[f][r1>0?'.5':'-.5'];
 const ser={sin:{'.5':'x=\\frac{\\pi}{6}+2\\pi k,\\ x=\\frac{5\\pi}{6}+2\\pi k','-.5':'x=-\\frac{\\pi}{6}+2\\pi k,\\ x=-\\frac{5\\pi}{6}+2\\pi k'},cos:{'.5':'x=\\pm\\frac{\\pi}{3}+2\\pi k','-.5':'x=\\pm\\frac{2\\pi}{3}+2\\pi k'}};
 const key=r1>0?'.5':'-.5',okey=r1>0?'-.5':'.5';
 // отрезок длиной 3π/2, начало кратно π/2, хотя бы один корень
 let S,roots;do{S=3*rnd(-8,6);roots=[];for(let k=-6;k<=6;k++)base.forEach(x=>{const v=x+12*k;if(v>=S&&v<=S+9)roots.push(v)})}while(!roots.length);
 roots=[...new Set(roots)].sort((a,b)=>a-b);
 const seg=`\\left[${piT(S)};\\ ${piT(S+9)}\\right]`,rootsT=roots.map(piT).join(';\\ ');
 const shifted=roots.map(v=>v+12),wrongS=[];for(let k=-6;k<=6;k++)base.forEach(x=>{const v=-x+12*k;if(v>=S&&v<=S+9)wrongS.push(v)});
 const alts=[...new Set([shifted.map(piT).join(';\\ '),[...new Set(wrongS)].sort((a,b)=>a-b).map(piT).join(';\\ ')||piT(S),roots.concat([S]).filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b).map(piT).join(';\\ ')])].filter(x=>x!==rootsT).slice(0,2);
 const q=`а) Решите уравнение $${eq}$.<br>б) Укажите корни этого уравнения, принадлежащие отрезку $${seg}$.`;
 const ff='\\'+f+' x',oo='\\'+o+'^2 x';
 return{n:14,q,steps:[
  {q:'С чего начать?',opts:[`Заменить $${oo}$ на $1-${'\\'+f}^2 x$ — получится уравнение с одной функцией`,`Поделить обе части на $${ff}$`,'Возвести обе части в квадрат'],why:`Основное тождество $\\sin^2x+\\cos^2x=1$ даёт уравнение только с $${ff}$. Делить на $${ff}$ нельзя — можно потерять корни, где $${ff}=0$.`},
  {q:`Сделай замену $t=${ff}$. Какое уравнение получилось?`,opts:[`$2t^2${lin(b,'t')}${sgn(c)}=0$`,`$2t^2${lin(-b,'t')}${sgn(c)}=0$`,`$2t^2${lin(b,'t')}${sgn(-c)}=0$`],why:`$2(1-t^2)${lin(-b,'t')}${sgnz(-(c+2))}=0 \\iff 2t^2${lin(b,'t')}${sgn(c)}=0$.`},
  {q:'Найди корни квадратного уравнения.',opts:[`$t=${halfT(r1)},\\ t=${r2}$`,`$t=${halfT(-r1)},\\ t=${-r2}$`,`$t=${halfT(r1)},\\ t=${-r2}$`],why:`Дискриминант $D=${b*b-8*c}=${Math.sqrt(b*b-8*c)}^2$, корни $t=\\frac{${-b}\\pm${Math.sqrt(b*b-8*c)}}{4}$.`},
  {q:'Какие корни подходят?',opts:[`Только $t=${halfT(r1)}$`,`Только $t=${r2}$`,'Оба'],why:`$|${ff}|\\le1$, поэтому $t=${r2}$ не подходит.`},
  {q:`Реши уравнение $${ff}=${halfT(r1)}$.`,opts:[`$${ser[f][key]}$`,`$${ser[o][key]}$`,`$${ser[f][okey]}$`],why:'Отметь на тригонометрическом круге точки с нужной ординатой (для синуса) или абсциссой (для косинуса).'},
  {q:`б) Сколько корней на отрезке $${seg}$?`,num:roots.length,why:`Отметь отрезок на круге или переберём $k$: подходят $${rootsT}$.`},
  {q:'Какие это корни?',opts:[`$${rootsT}$`,...alts.map(x=>`$${x}$`)],why:`Каждый корень серии проверяем двойным неравенством $${piT(S)}\\le x\\le ${piT(S+9)}$.`}],
  answer:`<b>Ответ:</b> а) $${ser[f][key]},\\ k\\in\\mathbb Z$; б) $${rootsT}$.`,
  tpl:[`Замена $t=${ff}$, $|t|\\le1$: $2t^2${lin(b,'t')}${sgn(c)}=0$, корни $t=${halfT(r1)}$ и $t=${r2}$ (не подходит).`,`$${ff}=${halfT(r1)}$, откуда $${ser[f][key]},\\ k\\in\\mathbb Z$.`,`Отбор на отрезке — с помощью тригонометрической окружности (рисунок обязателен!) или двойного неравенства.`]}}

function genStep16(){
 const V=[[2,2,1,3],[2,3,2,2],[2,3,1,7],[3,2,1,8],[2,4,2,6],[3,3,3,6],[2,5,4,4]];
 const [a,m,u,d]=pick(V),inv=Math.random()<.4,N=a**m;
 const p=rnd(-5,5),qq=p+d,s=qq+u,r=p-u;
 const B=inv?`\\frac1${a}`:a,rel=inv?'\\ge':'\\le',rhs=inv?-m:m;
 const L=`\\log_{${B}}(${xm(p)})+\\log_{${B}}(${xm(qq)})${rel}${rhs}`;
 const iv=(l,lb,rr,rb)=>`${lb}${l};\\ ${rr}${rb}`;
 const ans=iv(qq,'(',s,']');
 const quad=`x^2${lin(-(p+qq),'x')}${sgnz(p*qq-N)}\\le0`;
 return{n:16,q:`Решите неравенство $${L}$.`,steps:[
  {q:'Какая область допустимых значений?',opts:[`$x>${qq}$`,`$x>${p}$`,`$${p}<x<${qq}$`],why:`Под логарифмом только положительные числа: $${xm(p)}>0$ и $${xm(qq)}>0$, то есть $x>${qq}$.`},
  {q:'Сумма логарифмов — логарифм произведения. Какое неравенство получится?',opts:[`$(${xm(p)})(${xm(qq)})\\le ${N}$`,`$(${xm(p)})(${xm(qq)})\\ge ${N}$`,`$(${xm(p)})+(${xm(qq)})\\le ${N}$`],why:inv?`$${rhs}=\\log_{${B}}${N}$. Основание $${B}<1$ — функция убывает, знак неравенства меняется: $\\ge$ превращается в $\\le$.`:`$${rhs}=\\log_{${a}}${N}$. Основание $${a}>1$ — функция возрастает, знак сохраняется.`},
  {q:`Раскрой скобки: $${quad}$. Корни?`,opts:[`$x=${r},\\ x=${s}$`,`$x=${-r},\\ x=${-s}$`,`$x=${p},\\ x=${qq}$`,`$x=${r+1},\\ x=${s+1}$`],k:3,why:`По теореме Виета: сумма $${p+qq}$, произведение $${p*qq-N}$.`},
  {q:'Решение квадратного неравенства (без учёта ОДЗ)?',opts:[`$${iv(r,'[',s,']')}$`,`$(-\\infty;\\ ${r}]\\cup[${s};\\ +\\infty)$`,`$${iv(r,'(',s,')')}$`],why:'Ветви параболы вверх, значит она не выше нуля между корнями, концы входят (неравенство нестрогое).'},
  {q:'Пересеки с ОДЗ. Ответ?',opts:[`$${ans}$`,`$${iv(r,'[',s,']')}$`,`$${iv(p,'(',s,']')}$`,`$${iv(qq,'[',s,']')}$`],why:`$x>${qq}$ и $${r}\\le x\\le ${s}$ дают $${qq}<x\\le ${s}$. Точка $${qq}$ не входит — там логарифм не определён.`}],
  answer:`<b>Ответ:</b> $${ans}$.`,
  tpl:[`ОДЗ: $x>${qq}$.`,`На ОДЗ неравенство равносильно $(${xm(p)})(${xm(qq)})\\le${N}$ ${inv?`(основание $${B}<1$, знак меняется)`:''}, т.е. $${quad}$, откуда $${r}\\le x\\le${s}$.`,`С учётом ОДЗ: $${qq}<x\\le${s}$.`]}}

function stepTrainer(n,box){const P=n===14?genStep14():genStep16();let i=0,errs=0,failAt=null;
 box.innerHTML=`<article class="task p2 stepper"><div class="no">${n}</div><div class="topic">Задание ${n} · ${TOP[n]} · <span class="new">по шагам</span></div><div class="q">${P.q}</div><div class="stlist"></div><div class="stend" hidden></div></article>`;
 const list=box.querySelector('.stlist'),end=box.querySelector('.stend');tex(box);
 function step(){const S=P.steps[i];const el=document.createElement('div');el.className='sstep';
  el.innerHTML=`<div class="stq"><b>Шаг ${i+1} из ${P.steps.length}.</b> ${S.q}</div>${S.num!=null?`<div class="answer"><input class="ans" inputmode="numeric" maxlength="3" aria-label="Ответ"><button class="btn sm red" type="button">Проверить</button></div>`
   :`<div class="stopts">${shuf(S.opts.map((o,k)=>({o,k})).filter((x,j,a)=>a.findIndex(y=>y.o===x.o)===j).slice(0,S.k||S.opts.length)).map(x=>`<button type="button" class="stopt" data-k="${x.k}">${x.o}</button>`).join('')}</div>`}<div class="stwhy" hidden></div>`;
  list.appendChild(el);tex(el);el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'});
  const done=ok=>{if(!ok){errs++;if(failAt==null)failAt=i+1}
   const w=el.querySelector('.stwhy');w.hidden=false;w.className='stwhy '+(ok?'ok':'bad');w.innerHTML=(ok?'✓ ':'Не совсем. ')+S.why;tex(w);
   if(ok){el.classList.add('pass');el.querySelectorAll('button,input').forEach(b=>b.disabled=true);i++;i<P.steps.length?setTimeout(step,250):finish()}};
  if(S.num!=null){const inp=el.querySelector('input'),b=el.querySelector('.btn');b.onclick=()=>{const v=parse(inp.value);if(v===null){inp.focus();return}done(v===S.num)};inp.onkeydown=e=>{if(e.key==='Enter')b.click()};setTimeout(()=>inp.focus({preventScroll:true}),50)}
  else el.querySelectorAll('.stopt').forEach(b=>b.onclick=()=>{const ok=+b.dataset.k===0;b.classList.add(ok?'ok':'bad');if(!ok)b.disabled=true;done(ok)})}
 function finish(){end.hidden=false;const mx=MAXP[n];
  end.innerHTML=`<div class="stsum ${errs?'':'ok'}">${errs?`Решено с подсказками: ошибок ${errs}, первая — на шаге ${failAt}. Повтори такую же задачу с новыми числами.`:'Все шаги без ошибок! На экзамене это был бы полный балл, если оформить, как ниже.'}</div>
   <div class="ref">${P.answer}</div><div class="crit"><b>Как оформить на экзамене (${mx} балла)</b>${P.tpl.map(x=>`<div>${x}</div>`).join('')}</div>
   <div class="tools"><button class="btn sm red" type="button" data-again>Новая задача по шагам</button></div>`;
  tex(end);if(!errs)celebrate();end.querySelector('[data-again]').onclick=()=>stepTrainer(n,box);
  const st=p2s[n]||(p2s[n]={sum:0,max:0});st.sum+=errs?Math.max(0,mx-errs):mx;st.max+=mx;save();renderProgress()}
 step()}
