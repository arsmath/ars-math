/* =================== БАНК, ТРЕНАЖЁР, ПРОБНИКИ, ПРОГРЕСС =================== */
/* ЕГЭ по профильной математике: 19 заданий. Часть 1 — 1–12 (краткий ответ), часть 2 — 13–19.
   Часть текстов писалась под проект 2027 года (20 номеров): to19 (src/hints.js) переводит такие словари в нумерацию ЕГЭ. */
const TOP={1:'Планиметрия',2:'Векторы',3:'Стереометрия',4:'Вероятность',5:'Сложная вероятность',6:'Уравнения',7:'Вычисления',8:'Производная',9:'Прикладные задачи',10:'Текстовые задачи',11:'Графики функций',12:'Наибольшее и наименьшее',
 13:'Уравнения',14:'Стереометрия',15:'Неравенства',16:'Экономическая задача',17:'Планиметрия',18:'Параметр',19:'Теория чисел'};
const MAXP={13:2,14:3,15:2,16:2,17:3,18:4,19:4};
const NEW={};
const HINT=to19({1:T`Сумма углов треугольника $180^\circ$; в прямоугольном: $\sin A=\dfrac{a}{c}$, $\cos A=\dfrac{b}{c}$, $c^2=a^2+b^2$.`,2:T`$\vec a\cdot\vec b=x_1x_2+y_1y_2=|\vec a||\vec b|\cos\varphi$, $|\vec a|=\sqrt{x^2+y^2}$.`,3:T`$V_{\text{пар}}=abc$, $V_{\text{конуса}}=\tfrac13\pi R^2h$; при подобии с коэффициентом $k$ объём меняется в $k^3$ раз.`,4:T`$P=\dfrac{m}{n}$: благоприятные исходы делим на все.`,5:T`Независимые события перемножаются: $P(AB)=P(A)P(B)$. «Хотя бы один» считай через $1-P(\text{ни одного})$.`,6:T`$M(X)=\sum x_ip_i$, $\sum p_i=1$, $D(X)=M(X^2)-(M(X))^2$; для $n$ бросков монеты $M=np$, $D=np(1-p)$.`,7:T`Приведи к одному основанию или используй $\log_a b=c\iff a^c=b$. Не забывай проверку.`,8:T`$a^m a^n=a^{m+n}$, $\log_a x+\log_a y=\log_a xy$, $a^{\log_a b}=b$.`,9:T`Ищи $y'=0$. Максимум: знак $y'$ меняется с «+» на «−». Наибольшее/наименьшее — сравни экстремумы и концы отрезка.`,10:T`Подставь известные величины в формулу и вырази нужную. Для «не менее» решай неравенство.`,11:T`Время $=\dfrac{S}{v}$. По течению $v+u$, против $v-u$. Проценты: умножай на $(1\pm\tfrac{p}{100})$.`,12:T`Найди параметры по отмеченным точкам с целыми координатами, затем подставь нужный $x$.`,13:T`Кредит с равными платежами: $x(q^{n-1}+\dots+q+1)=Sq^n$, где $q=1+\tfrac{r}{100}$. Дифференцированный: долг убывает равномерно, проценты — арифметическая прогрессия. Изменение на $p\%$ — умножение на $(1\pm\tfrac{p}{100})$.`,
 14:T`Сведи к простейшим уравнениям (замена, формулы двойного угла), отбор делай по окружности или двойным неравенством.`,15:T`Введи координаты или построй линейный угол. Расстояние до плоскости — через объём или перпендикуляр.`,16:T`Сначала ОДЗ, потом замена и метод интервалов. Следи за граничными точками.`,17:T`Запиши величину как функцию одной переменной, найди область определения, производную и её нули. Обоснуй максимум сменой знака производной с «+» на «−».`,18:T`Ищи подобные треугольники и пары равных углов. Для вычислений: теорема косинусов, формула Герона, площади.`,19:T`Нарисуй графики: где параметр — подвижная прямая или окружность. Считай точки пересечения.`,20:T`Смотри на чётность и остатки, ищи пример для «да» и инвариант для «нет».`},{12:9});
const EXAM_MS=(3*60+55)*60*1000;
let BANK=null,BY={},DEMO_PRO=false;
const newRun=()=>{const x=gameUse('life');if(x)toast('❤️ Доп. жизнь из магазина: у тебя 4 жизни');return{score:0,lives:3+x,max:3+x}};
const HOME=location.origin+location.pathname.replace(/[^/]*$/,'');
let stats=store.get('ars-stats',{})||{},p2s=store.get('ars-p2',{})||{},errs=store.get('ars-errs',[])||[],exams=store.get('ars-exams',{})||{};
// прогресс, набранный при нумерации проекта 2027 (20 номеров), переводим в нумерацию ЕГЭ (19 номеров) один раз
if(store.get('ars-fmt',0)!==19){stats=to19(stats);p2s=to19(p2s);Object.values(exams).forEach(e=>{if(e&&e.p2map)e.p2map=to19(e.p2map)});errs=[];
 store.set('ars-stats',stats);store.set('ars-p2',p2s);store.set('ars-exams',exams);store.set('ars-errs',errs);store.set('ars-srs',[]);store.set('ars-fmt',19)}
function save(){practice.record();store.set('ars-stats',stats);store.set('ars-p2',p2s);store.set('ars-errs',errs);store.set('ars-exams',exams);sync()}
/* покупки за арсики лежат в ars-game (game.js): PRO на время, открытые пробники, доп. аналоги */
const gBuy=()=>store.get('ars-game',{})||{};
const gPro=()=>(gBuy().proUntil||0)>Date.now();
const varOpen=v=>!!(v.free||(gBuy().vars||[]).includes(v.id));
const anaLim=()=>{const a=gBuy().ana;return 10+(a&&a.d===dayStr()?a.n:0)};
const isPro=()=>!!(globalThis.ARS_ROLE==='student-pro'||(typeof ME!=='undefined'&&ME&&ME.premium)||DEMO_PRO||gPro());
/* бесплатно: первая треть задач каждого номера (не меньше 3) */
const freeN=n=>Math.max(3,Math.ceil(((BY&&BY[n])||[]).length/3));
const locked=t=>!t||t.locked||(!t.free&&!t.gen&&!isPro()&&!gBuy().items?.['topic_'+t.n]&&!((t.idx|0)<freeN(t.n)));
function tex(el){if(window.MathJax&&MathJax.typesetPromise){(MathJax.startup&&MathJax.startup.promise||Promise.resolve()).then(()=>MathJax.typesetPromise([el])).catch(()=>{})}}
/* ответ — число, как в бланке ЕГЭ; любой знак минуса (−, –, —, ‐) считается минусом, пробелы внутри числа игнорируются (B11) */
const normAns=v=>String(v).trim().replace(/[\u2212\u2012-\u2015\u2010\u2011\uFE63\uFF0D]/g,'-').replace(/[\s\u00a0\u202f]+/g,'').replace(',','.');
function parse(v){v=normAns(v);if(!/^-?\d+(\.\d+)?$/.test(v))return null;return+v}
/* подсказка, почему ответ не принят */
function ansHint(v){v=normAns(v);if(!v)return'Впиши ответ числом, например 2,5';
 const f=/^(-?\d+)\/(\d+)$/.exec(v);if(f&&+f[2]){const x=+f[1]/+f[2],ok=Math.abs(x*1e4-Math.round(x*1e4))<1e-9;return ok?`В бланке ЕГЭ дробей нет: запиши ${v} как ${String(+x.toFixed(4)).replace('.',',')}`:'В бланке ЕГЭ дробей нет — ответ всегда целое число или конечная десятичная дробь'}
 if((v.match(/[.,]/g)||[]).length>1)return'Похоже, в числе две запятые. Напиши одно число, например 2,5';
 return'Впиши ответ числом, например 2,5 или −3'}
const plain=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent};
const hms=ms=>{ms=Math.max(0,ms);const s=Math.floor(ms/1000);return Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const toPrice=()=>{document.getElementById(window.ARS_TG?'game':'price').scrollIntoView({behavior:reduce?'auto':'smooth'})};

async function loadBank(){
 if(window.BANK_EMBED)BANK=window.BANK_EMBED;
 else{try{const r=await fetch('/api/bank',{credentials:'same-origin'});if(r.ok)BANK=await r.json()}catch(e){}}
 if(BANK&&BANK.variants)BANK.variants.forEach(v=>{if(v.id==='v2')v.free=true}); // два пробника бесплатно
 if(!BANK){$('tab-num').innerHTML='<p class="muted">Не получилось загрузить задачи. Обнови страницу.</p>';return}
 BY={};BANK.tasks.forEach(t=>(BY[t.n]=BY[t.n]||[]).push(t));
 const total=BANK.tasks.length,free=BANK.tasks.filter(t=>!t.locked&&(t.free||(t.idx|0)<freeN(t.n))).length;
 document.querySelectorAll('.bankN').forEach(e=>e.textContent=total);document.querySelectorAll('.bankFree').forEach(e=>e.textContent=free);
 document.querySelectorAll('.bankFreeWord').forEach(e=>e.textContent=plural(free,'задача','задачи','задач'));
 document.querySelectorAll('.bankWord').forEach(e=>e.textContent=plural(total,'задача','задачи','задач'));
 document.querySelectorAll('.bankDesc').forEach(e=>e.textContent=plural(total,'задача','задачи','задач')+' в банке по прототипам ФИПИ');
 document.querySelectorAll('.varN').forEach(e=>e.textContent=BANK.variants.length);document.querySelectorAll('.typeN').forEach(e=>e.textContent=Object.values(GT).reduce((s,x)=>s+x.length,0));
 renderNumPicker();openNum(cur.n,cur.i);renderExamTab();renderProgress();renderDaily();if(!loadBank.once){loadBank.once=1;if(!openAssignedTask()) {extrasInit();restoreDraft()}else{renderPlan();renderSrs();checkAch(true);adsInit()}}}

/* ---------- карточка задачи ---------- */
function lockedCard(n){const d=document.createElement('article');d.className='task lockcard';
 d.innerHTML=`<div class="no">${n}</div><div class="topic">Задание ${n} · ${TOP[n]}</div><div class="blurlines" aria-hidden="true"><i></i><i></i><i style="width:60%"></i></div>
 <div class="lockmsg"><span class="pill pro">PRO</span><b>Эта задача доступна в PRO</b><span>Бесплатны первые задачи каждого номера и подборка для практики. В PRO — весь банк и бесконечные аналоги.</span><button class="btn sm red" type="button">Открыть PRO</button></div>`;
 d.querySelector('button').onclick=toPrice;return d}

function taskCard(t,o={}){const n=t.n,p2=n>12;const d=document.createElement('article');d.className='task'+(p2?' p2':'');
 d.innerHTML=`<div class="no">${n}</div><div class="topic">Задание ${n} · ${t.grp?esc(t.grp):TOP[n]}${NEW[n]?' · <span class="new">новое в 2027</span>':''}${t.gen?` · <span class="new">аналог${t.type?': '+t.type.toLowerCase():''}</span>`:''}${p2?` · до ${t.max||MAXP[n]} баллов`:''}${t.src?` · <span class="src">${esc(t.src)}</span>`:''}</div>
 <div class="q">${t.q}</div>${t.svg||''}
 ${p2?`<div class="answer"><span class="note">Решение пишешь на листке, как на экзамене.</span></div>`:`<div class="answer"><label for="a_${t.id}">Ответ:</label><input class="ans" id="a_${t.id}" inputmode="decimal" autocomplete="off" maxlength="10"><button class="pm" type="button" aria-label="Поставить минус" title="Минус">−</button><span class="verdict" aria-live="polite"></span></div>`}
 <div class="tools"></div><div class="sol" hidden></div>`;
 const tools=d.querySelector('.tools'),sol=d.querySelector('.sol');
 if(n===3&&!o.exam&&!t.gen)cubeView.attach(d,t);
 if(!p2&&!o.exam){const input=d.querySelector('input');input.value=DRAFTS.get(t)||'';
  input.addEventListener('input',()=>DRAFTS.put(t,input.value,d.closest('#numTask')?{n:cur.n,i:cur.i}:null))}
 const btn=(txt,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className=cls;const ic={'Проверить':'check','Сверить решение':'cards','Подсказка':'hint','Живое решение':'spark'}[txt];if(ic)b.innerHTML=arsIcon(ic)+'<span>'+esc(txt)+'</span>';else b.textContent=txt;b.onclick=fn;tools.appendChild(b);return b};
 if(!o.exam){
  if(!p2){const chk=btn('Проверить','btn sm red',async()=>{if(d.dataset.done||d.dataset.checking)return;d.dataset.checking=1;try{if(!await gate()||!d.isConnected||d.dataset.done)return;const ok=checkCard(d,t);if(ok!==null&&o.onCheck)o.onCheck(ok,d)}finally{delete d.dataset.checking}});d.querySelector('input').addEventListener('keydown',e=>{if(e.key==='Enter')chk.click()})}
  else btn('Сверить решение','btn sm red',()=>{revealP2(d,t,true)});
  const hb=btn('Подсказка','btn sm ghost',()=>{if(sol.hidden||!sol.innerHTML){sol.hidden=false;sol.innerHTML='<b>Подсказка.</b> '+HINT[n];tex(sol)}hb.remove()});
  const live=typeof DISC!=='undefined'&&DISC.forTask(t.id);if(live)btn('Живое решение','btn sm ghost',()=>DISC.openLive(live));
 }
 btn('Разобрать с ментором','linkbtn mentor-link',()=>{const ans=d.querySelector('input')?d.querySelector('input').value.trim():'';MENTOR.open(`Задание ${n} (${TOP[n]}): ${plain(t.q)}${ans?' Мой ответ: '+ans+'.':''}`,ans?'Проверь мой ответ и помоги найти ошибку, не говоря сразу правильный ответ.':'С чего начать решение этой задачи?')});
 if(p2&&o.photo!==false&&(!o.exam||o.photo)&&!aiOff('photo'))btn('📷 Проверить фото (ИИ)','btn sm ai-btn',()=>aiPanel(d,t,o.onScore||(sc=>{revealP2(d,t,true);const c=d.querySelector('.selfscore [data-p="'+sc+'"]');if(c&&c.getAttribute('aria-pressed')!=='true')c.click()})));
 if(t.sec3d)btn('Открыть в 3D','linkbtn',()=>{SEC.load(t.sec3d.fig,t.sec3d.pts);document.getElementById('sections').scrollIntoView({behavior:reduce?'auto':'smooth'})});
 if(o.track&&!p2){
  d.dataset.track=1;
  d.restoreAnswer=()=>restoreAnswer(d,t);
  d.restoreAnswer();
 }
 tex(d);return d}

/* B2/B14: результат задачи банка и задачи дня запоминается; повторное открытие показывает его, повторная попытка — без зачёта */
const doneAll=()=>store.get('ars-done',{})||{};
const doneGet=id=>doneAll()[id]||null;
function doneSet(id,ok,v){const m=doneAll(),td='day'+dayStr();for(const k in m)if(k.startsWith('day')&&k!==td)delete m[k];m[id]=[ok?1:0,String(v).slice(0,12)];store.set('ars-done',m)}
// A late cloud response may arrive after the initial render. Leave work in progress intact.
function restoreAnswer(card,t){
 const input=card.querySelector('input.ans');
 if(!input||card.dataset.done||card.dataset.retry||card.dataset.checking||input===document.activeElement||input.value)return;
 const result=doneGet(t.id);
 if(!result)return;
 showDone(card,t,result);
 if(!result[0])detailLab.attach(card,t);
}
function showDone(d,t,r){const inp=d.querySelector('input'),sol=d.querySelector('.sol'),vd=d.querySelector('.verdict');if(!inp)return;
 inp.value=r[1];inp.disabled=true;d.dataset.done=1;d.classList.add(r[0]?'ok':'bad');vd.textContent=(r[0]?'верно':'ответ: '+fmt(t.a))+' · уже решал';
 sol.hidden=false;sol.innerHTML='<b>Решение.</b> '+t.sol;if(!r[0]&&typeof ERROR_COACH!=='undefined')ERROR_COACH.attach(d,t);tex(sol);
 const b=document.createElement('button');b.type='button';b.className='btn sm ghost';b.textContent='Решить ещё раз';b.title='Тренировка: без зачёта в статистику и без арсиков';
 b.onclick=()=>{d.dataset.retry=1;delete d.dataset.done;d.classList.remove('ok','bad');inp.disabled=false;inp.value='';vd.textContent='тренировка, без зачёта';sol.hidden=true;sol.innerHTML='';b.remove();inp.focus()};
 d.querySelector('.tools').prepend(b)}
function checkCard(d,t){const inp=d.querySelector('input');const v=parse(inp.value);if(v===null){inp.focus();toast(ansHint(inp.value));return null}
 if(d.dataset.track&&!d.dataset.retry&&doneGet(t.id)){
  // Compare the typed answer without awarding points twice.
  d.dataset.synced=1;d.dataset.retry=1;toast('Уже зачтено на другом устройстве. Проверим без повторного начисления.');
 }
 const ok=Math.abs(v-t.a)<1e-6;DRAFTS.drop(t);d.dataset.done=1;d.classList.add(ok?'ok':'bad');inp.disabled=true;d.querySelector('.verdict').textContent=ok?'верно!':'ответ: '+fmt(t.a);
 const sol=d.querySelector('.sol');sol.hidden=false;sol.innerHTML=(ok?'':mistakeHint(v,t))+'<b>Решение.</b> '+t.sol;if(!ok&&typeof ERROR_COACH!=='undefined')ERROR_COACH.attach(d,t);if(!ok)detailLab.attach(d,t);tex(sol);countToday(t.n);if(!ok&&!t.srs)srsAdd(t);
 if(d.dataset.track&&!d.dataset.synced)doneSet(t.id,ok,inp.value.trim());
 if(d.dataset.retry){if(!t.gen){errs=errs.filter(x=>x!==t.id);if(!ok)errs.push(t.id)}save();renderProgress();renderPlan();prep.after(d,t.n);return ok}
 globalThis.arsReport?.('answer',t.n,ok);
 const st=stats[t.n]||(stats[t.n]={ok:0,all:0});st.all++;if(ok)st.ok++;
 if(!t.gen){errs=errs.filter(x=>x!==t.id);if(!ok)errs.push(t.id)}
 if(window.ARS_HAPTIC)ARS_HAPTIC(ok);gameEv(ok?'ok':'bad',{n:t.n});
 if(ok){streak++;if(streak%5===0){celebrate();toast(`${streak} верных подряд! 🔥`)}}else streak=0;save();renderNumPicker();renderProgress();renderPlan();prep.after(d,t.n);updStat();dispatchEvent(new Event('ars-engaged'));return ok}

function revealP2(d,t,record){if(d.dataset.done)return;d.dataset.done=1;const mx=t.max||MAXP[t.n];const sol=d.querySelector('.sol');sol.hidden=false;
 sol.innerHTML=`<div class="exam-sheet"><div class="exam-caption">${arsIcon('cards')} Развёрнутое решение · задание ${t.n}</div><div class="exam-work">${examSolution(t)}</div><div class="exam-answer"><b>Ответ</b><div>${t.ans}</div></div></div><div class="crit"><b class="crit-title">Ориентиры для самопроверки</b><p>Оцени полноту записи и обоснований. Это учебная памятка; точные критерии зависят от задания.</p>${(t.crit||[]).map(c=>`<div>${c}</div>`).join('')}</div>${record?`<div class="selfscore"><span>Сколько баллов ты бы себе поставил?</span><div class="chips">${Array.from({length:mx+1},(_,i)=>`<button type="button" class="chip" data-p="${i}">${i}</button>`).join('')}</div></div>`:''}`;
 if(record)sol.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const p=+b.dataset.p;sol.querySelectorAll('[data-p]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const s=p2s[t.n]||(p2s[t.n]={sum:0,max:0});if(!b.closest('.selfscore').dataset.saved){globalThis.arsReport?.('answer',t.n,p===mx);s.sum+=p;s.max+=mx;countToday(t.n);b.closest('.selfscore').dataset.saved=1;sol.querySelectorAll('[data-p]').forEach(x=>x.disabled=true)}
  errs=errs.filter(x=>x!==t.id);if(p<mx)errs.push(t.id);save();renderProgress();renderPlan();prep.after(d,t.n);toast(p===mx?'Полный балл, красиво!':`Записал ${p} из ${mx}. Задача добавлена в работу над ошибками.`)});
 tex(sol)}

/* ---------- по номерам ---------- */
let cur={n:1,i:0},streak=0,analogsToday=()=>store.get('ars-an-'+dayStr(),0);
function suggestPractice(){
 if(!BANK)return;
 const done=doneAll();
 const rank=n=>{
  const s=stats[n];
  return s&&s.all?(s.ok+1)/(s.all+2):.5;
 };
 const next=BANK.tasks.filter(t=>t.extension==='practice'&&!locked(t)&&!done[t.id])
  .sort((a,b)=>rank(a.n)-rank(b.n)||a.n-b.n)[0];
 const button=$('smartPractice');
 button.hidden=!next;
 if(!next)return;
 button.innerHTML=arsIcon('target')+'<span>Подобрать задачу</span>'+arsIcon('arrow');
 button.onclick=()=>{
  openNum(next.n,BY[next.n].indexOf(next));
  $('numTask').scrollIntoView({block:'start'});
 };
}
if($('fastProgress'))$('fastProgress').onclick=()=>{setTab('prog');$('trainer').scrollIntoView({block:'start'})};
if($('oneDetail'))$('oneDetail').onclick=()=>detailLab.start();
function renderNumPicker(){suggestPractice();const mk=(a,b)=>{let h='';for(let n=a;n<=b;n++){const s=stats[n],q=p2s[n];const pct=n<=12?(s&&s.all?Math.round(s.ok/s.all*100):0):(q&&q.max?Math.round(q.sum/q.max*100):0);
  h+=`<button type="button" class="nb" aria-label="№${n}. ${TOP[n]}" data-n="${n}" aria-pressed="${n===cur.n}" title="${TOP[n]}"><b>${n}</b><small>${TOP[n]}</small><i style="width:${pct}%"></i></button>`}return h};
 $('numPick').innerHTML=`<div class="pick-mode"><b>Выбери задание</b><button id="pickNumber" type="button" aria-expanded="false" aria-controls="pickFirst pickSecond">Выбрать номер ↓</button><button type="button" id="pickMode"></button></div><div id="pickFirst" class="prow"><span class="eyebrow">Часть 1 · краткий ответ</span><div class="nbs">${mk(1,12)}</div></div><div id="pickSecond" class="prow"><span class="eyebrow">Часть 2 · развёрнутое решение</span><div class="nbs p2">${mk(13,19)}</div></div>`;
 const mode=()=>{$('pickMode').textContent=$('numPick').classList.contains('by-topic')?'Сетка':'По темам'};
 const togglePick=expanded=>{
  $('numPick').classList.toggle('expanded',expanded);
  $('pickNumber').setAttribute('aria-expanded',String(expanded));
  $('pickNumber').textContent=expanded?'Свернуть ↑':'Выбрать номер ↓';
 };
 $('pickNumber').onclick=()=>togglePick(!$('numPick').classList.contains('expanded'));
 mode();$('pickMode').onclick=()=>{$('numPick').classList.toggle('by-topic');togglePick(true);mode()};
 $('numPick').querySelectorAll('.nb').forEach(b=>b.onclick=()=>{togglePick(false);streak=0;openNum(+b.dataset.n,0);$('numHead').scrollIntoView({behavior:reduce?'auto':'smooth',block:matchMedia('(max-width:760px)').matches?'start':'nearest'})})}
function openNum(n,i){if(!BANK)return;cur={n,i};const list=BY[n]||[];const fr=list.filter(t=>!locked(t)).length;
 $('numPick').querySelectorAll('.nb').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===n));
 $('numHead').innerHTML=`<div><div class="eyebrow">Задание ${n}${n>12?` · часть 2 · до ${MAXP[n]} баллов`:' · часть 1'}</div><h3>${TOP[n]}${NEW[n]?' <span class="pill wip">новое в 2027</span>':''}</h3>${theoryBtn(n)}<button type="button" id="jumpPick">↑ Все номера</button><button type="button" id="numRecall" class="linkbtn">Формулы №${n}</button></div>
  <div class="dots" role="group" aria-label="Задачи банка">${list.map((t,k)=>`<button type="button" class="dot${locked(t)?' lk':''}" aria-pressed="${k===i}" aria-label="Задача ${k+1}${locked(t)?', PRO':''}">${locked(t)?arsIcon('lock'):k+1}</button>`).join('')}</div>
  <div class="bankinfo">В банке ${list.length} · доступно тебе ${fr}${fr===list.length?'':' · остальное в PRO'}</div>`;
 $('numRecall').onclick=()=>flash.forNumber(n);
 $('jumpPick').onclick=()=>{
  if(matchMedia('(max-width:760px)').matches&&!$('numPick').classList.contains('expanded'))$('pickNumber').click();
  $('numPick').scrollIntoView({block:'start'});
 };
 $('numHead').querySelectorAll('.dot').forEach((b,k)=>b.onclick=()=>openNum(n,k));
 {const ds=$('numHead').querySelector('.dots'),a=ds&&ds.children[i];if(a&&ds.scrollWidth>ds.clientWidth)ds.scrollLeft=a.offsetLeft-ds.clientWidth/2+a.offsetWidth/2}
 const t=list[i];$('numTask').innerHTML='';$('numTask').appendChild(locked(t)?lockedCard(n):taskCard(t,{track:1}));
 const answered=$('numTask').querySelector('.task.bad');if(answered)detailLab.attach(answered,t);
 const an=n<=12;const left=isPro()?'∞':Math.max(0,anaLim()-analogsToday());
 $('numFoot').innerHTML=`<button class="btn ghost sm" id="prevT" type="button" ${i===0?'disabled':''}>← Назад</button><button class="btn sm" id="nextT" type="button" ${i>=list.length-1?'disabled':''}>Следующая →</button>${an?`<button class="btn sm red" id="anT" type="button">Аналог · ${left}</button>`:''}${n===13||n===15?'<button class="btn sm red" id="stepT" type="button">'+arsIcon('steps')+' Решить по шагам</button>':''}`;
 if($('stepT'))$('stepT').onclick=()=>{$('numHead').querySelectorAll('.dot').forEach(b=>b.setAttribute('aria-pressed','false'));stepTrainer(n,$('numTask'));$('numTask').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})};
 $('prevT').onclick=()=>openNum(n,i-1);$('nextT').onclick=()=>openNum(n,i+1);
 if(an)$('anT').onclick=()=>{if(!isPro()){const u=analogsToday();if(u>=anaLim()){paywall('Аналоги на сегодня закончились. В «Наградах» можно купить ещё 5 за арсики, а в PRO аналогов сколько угодно.');return}store.set('ars-an-'+dayStr(),u+1)}
  const g=G[n]();const t2={id:'g'+Date.now(),n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg};$('numTask').innerHTML='';$('numTask').appendChild(taskCard(t2));$('numHead').querySelectorAll('.dot').forEach(b=>b.setAttribute('aria-pressed','false'));
  $('anT').textContent='Аналог · '+(isPro()?'∞':Math.max(0,anaLim()-analogsToday()))};
 updStat()}
function updStat(){const tot=Object.values(stats).reduce((a,s)=>[a[0]+s.ok,a[1]+s.all],[0,0]);
 $('statline').innerHTML=`<span>Решено: <b>${tot[1]}</b></span><span>Верно: <b>${tot[1]?Math.round(tot[0]/tot[1]*100):0}%</b></span><span>Серия: <b>${streak}</b></span><span>На разбор: <b>${errs.length}</b></span>`}

/* ---------- пробники и свой вариант ---------- */
const exKey=v=>'ars-exam-'+v;
function examState(v){return store.get(exKey(v),null)}
/* перевод первичных баллов в тестовые по шкале прошлых лет (32 первичных) */
const SCALE_OLD=[0,6,11,17,22,27,34,40,46,52,58,64,70,72,74,76,78,80,82,84,86,88,90,92,94,95,96,97,98,99,100,100,100];
const toTest=p=>SCALE_OLD[Math.max(0,Math.min(32,p))];
function getVariant(id){
 if(id==='custom'){const c=store.get('ars-custom',null);return c?{id,custom:true,title:'Свой вариант',tasks:c.tasks,ms:c.ms}:null}
 const v=BANK.variants.find(x=>x.id===id);if(!v)return null;return{id,title:v.title,free:v.free,tasks:v.tasks.map(tid=>BANK.tasks.find(t=>t.id===tid)),ms:EXAM_MS}}
const maxOf=tasks=>({p1:tasks.filter(t=>t.n<=12).length,p2:tasks.filter(t=>t.n>12).reduce((a,t)=>a+(t.max||MAXP[t.n]),0)});
function activeExam(){const ids=['custom',...BANK.variants.map(v=>v.id)];return ids.find(id=>{const s=examState(id);return s&&!s.done})}

const dur=ms=>{const m=Math.round(ms/60000),h=Math.floor(m/60),r=m%60;return(h?h+' ч':'')+(h&&r?' ':'')+(r?r+' мин':'')||'0 мин'};
let cons={nums:new Set([1,2,3,4,5,6,7,8,9,10,11,12]),per:1,time:'auto'};
function renderExamTab(){if(!BANK)return;const box=$('tab-exam');
 if(box.dataset.view==='run'&&activeExam())return;
 box.dataset.view='lobby';const pro=isPro();
 if(!cons.init){cons.nums=new Set(Array.from({length:pro?12:6},(_,k)=>k+1));cons.init=1}
 const cs=examState('custom'),cr=exams.custom;
 const vinfo=v=>{const s=examState(v.id),r=exams[v.id];return s&&!s.done?`идёт, осталось ${hms(s.start+EXAM_MS-Date.now())}`:r?`${r.score} из 32 · ${insights.graded(r)?'≈'+toTest(r.score)+' тестовых':'проверь часть 2'}`:'не начат'};
 if(!BANK.variants.some(v=>v.id===cons.vsel))cons.vsel=(BANK.variants.find(v=>{const s=examState(v.id);return s&&!s.done})||BANK.variants.find(v=>!exams[v.id]&&(varOpen(v)||pro))||BANK.variants[0]).id;
 box.innerHTML=`<div class="cons">
  <div class="cons-h"><div><div class="eyebrow">Конструктор</div><h3>Собери свой вариант</h3></div>${pro?'':'<span class="pill pro">до 12 задач бесплатно · в PRO без ограничений</span>'}</div>
  <div class="prow"><span class="eyebrow">Номера · часть 1</span><div class="cchips">${Array.from({length:12},(_,k)=>k+1).map(n=>`<button type="button" class="chip" data-cn="${n}" aria-pressed="${cons.nums.has(n)}" title="${TOP[n]}">${n}</button>`).join('')}</div></div>
  <div class="prow"><span class="eyebrow">Номера · часть 2</span><div class="cchips">${Array.from({length:7},(_,k)=>k+13).map(n=>`<button type="button" class="chip" data-cn="${n}" aria-pressed="${cons.nums.has(n)}" title="${TOP[n]}">${n}</button>`).join('')}</div></div>
  <div class="cons-row">
   <label class="sel">Задач на номер<select id="cPer">${[1,2,3,5].map(k=>`<option value="${k}"${cons.per===k?' selected':''}>${k}</option>`).join('')}</select></label>
   <label class="sel">Таймер<select id="cTime"><option value="auto"${cons.time==='auto'?' selected':''}>по нормам ЕГЭ</option><option value="0"${cons.time==='0'?' selected':''}>без таймера</option><option value="1800000"${cons.time==='1800000'?' selected':''}>30 минут</option><option value="3600000"${cons.time==='3600000'?' selected':''}>1 час</option><option value="${EXAM_MS}"${cons.time===String(EXAM_MS)?' selected':''}>3:55</option></select></label>
   <div class="chips"><button type="button" class="chip" data-q="p1">Вся часть 1</button><button type="button" class="chip" data-q="p2">Вся часть 2</button><button type="button" class="chip" data-q="all">Все 19</button><button type="button" class="chip" data-q="none">Сбросить</button></div>
  </div>
  <div class="cons-f"><span class="muted" id="cSum"></span><div class="ctas">${cs&&!cs.done?'<button class="btn sm red" id="cCont" type="button">Продолжить свой вариант</button>':''}${cr?'<button class="btn sm ghost" id="cRes" type="button">Разбор прошлого</button>':''}<button class="btn sm red" id="cGo" type="button">Собрать и начать</button></div></div>
 </div>
 <div class="vpick"><div class="cons-h"><div><div class="eyebrow">Пробники в формате ЕГЭ</div><h3>Готовые варианты</h3></div></div>
  <p class="muted vmeta">В каждом 19 заданий, таймер 3:55, максимум 32 первичных балла. Часть 1 проверяется автоматически, часть 2 ты оцениваешь сам по обоснованиям и ориентирам в разборе. Можно закрыть страницу: таймер и ответы сохранятся.</p>
  <label class="sel vsel">Вариант<select id="vSel">${BANK.variants.map(v=>`<option value="${v.id}"${v.id===cons.vsel?' selected':''}>${v.title}${!varOpen(v)&&!pro?' 🔒':''} — ${vinfo(v)}</option>`).join('')}</select></label>
  <div id="vCard"></div></div>`;
 const vcard=()=>{const v=BANK.variants.find(x=>x.id===cons.vsel),s=examState(v.id),r=exams[v.id],lk=!varOpen(v)&&!pro;
  const act=s&&!s.done?'Продолжить':r?'Решить заново':'Начать';
  $('vCard').innerHTML=`<div class="vcard${lk?' lk':''}"><div class="vt"><b>${v.title}</b>${v.free?'<span class="pill done">бесплатно</span>':varOpen(v)?'<span class="pill done">открыт за арсики</span>':pro?'':'<span class="pill pro">PRO</span>'}</div><div class="vs">${r?`Результат: <b>${r.score} из 32</b> · ${insights.graded(r)?'≈'+toTest(r.score)+' тестовых':'проверь часть 2'}`:s&&!s.done?`Идёт · осталось ${hms(s.start+EXAM_MS-Date.now())}`:'Не начат'}</div>
  <div class="ctas">${lk?'<button class="btn sm red" data-pro>Открыть в PRO</button>':`<button class="btn sm${s&&!s.done?' red':''}" data-start="${v.id}">${act}</button>${r?`<button class="btn sm ghost" data-res="${v.id}">Разбор</button>`:''}`}</div></div>`;
  $('vCard').querySelectorAll('[data-pro]').forEach(b=>b.onclick=()=>paywall('Пробники №3 и дальше доступны в PRO. Пробники №1 и №2 бесплатные, а любой другой можно открыть за арсики в «Наградах».'));
  $('vCard').querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{const id=b.dataset.start,s=examState(id);if(!s||s.done)store.set(exKey(id),{start:Date.now(),ans:{},done:false});runExam(id)});
  $('vCard').querySelectorAll('[data-res]').forEach(b=>b.onclick=()=>showResults(b.dataset.res))};
 vcard();$('vSel').onchange=e=>{cons.vsel=e.target.value;vcard()};
 const est=()=>{const ts=[...cons.nums].reduce((a,n)=>a+cons.per*(n<=12?6:25),0);return Math.min(ts*60000,EXAM_MS)};   // не дольше настоящего экзамена
 const sum=()=>{const n=cons.nums.size*cons.per;const tm=cons.time==='auto'?est():+cons.time;$('cSum').textContent=n?`${n} ${n%10===1&&n%100!==11?'задача':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'задачи':'задач'} · ${tm?'таймер '+dur(tm):'без таймера'}${!pro&&n>12?' · бесплатно до 12 задач':''}`:'Выбери хотя бы один номер'};
 box.querySelectorAll('[data-cn]').forEach(b=>b.onclick=()=>{const n=+b.dataset.cn;cons.nums.has(n)?cons.nums.delete(n):cons.nums.add(n);b.setAttribute('aria-pressed',cons.nums.has(n));sum()});
 box.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const q=b.dataset.q;cons.nums=new Set(q==='p1'?Array.from({length:12},(_,k)=>k+1):q==='p2'?Array.from({length:7},(_,k)=>k+13):q==='all'?Array.from({length:19},(_,k)=>k+1):[]);
  box.querySelectorAll('[data-cn]').forEach(x=>x.setAttribute('aria-pressed',cons.nums.has(+x.dataset.cn)));sum()});
 $('cPer').onchange=e=>{cons.per=+e.target.value;sum()};$('cTime').onchange=e=>{cons.time=e.target.value;sum()};
 if($('cCont'))$('cCont').onclick=()=>runExam('custom');if($('cRes'))$('cRes').onclick=()=>showResults('custom');
 $('cGo').onclick=()=>{const nums=[...cons.nums].sort((a,b)=>a-b);if(!nums.length){toast('Выбери хотя бы один номер');return}
  const total=nums.length*cons.per;if(!pro&&total>12){paywall('Бесплатно — свой вариант до 12 задач. В PRO собирай варианты любого размера из всего банка и бесконечных аналогов.');return}
  const tasks=[];let k=0;for(const n of nums){const pool=(BY[n]||[]).filter(t=>!locked(t));const used=new Set();
   for(let i=0;i<cons.per;i++){let t;if(n<=12&&(i>=pool.length||Math.random()<.6)){const g=G[n]();t={id:'cg'+Date.now()+'_'+(k++),n,gen:1,q:g.q,a:g.a,sol:g.s,svg:g.svg}}
    else{const left=pool.filter(x=>!used.has(x.id));if(!left.length)break;t=P(left);used.add(t.id)}tasks.push(t)}}
  if(!tasks.length){toast('Для выбранных номеров нет доступных задач');return}
  if(tasks.length<total)toast(`Собрано задач: ${tasks.length}. В части 2 ${pro?'в банке':'бесплатно'} пока не хватает задач на выбранное количество.`);
  store.set('ars-custom',{tasks,ms:cons.time==='auto'?est():+cons.time});store.set(exKey('custom'),{start:Date.now(),ans:{},done:false});runExam('custom')};
 practice.personal(box,cs);sum()}

let exTimer=null;
function runExam(id){const v=getVariant(id);const s=examState(id);if(!v||!s){renderExamTab();return}const box=$('tab-exam');box.dataset.view='run';const tasks=v.tasks;
 {const bv=BANK.variants.find(x=>x.id===id);if(!(bv&&varOpen(bv))&&tasks.some(t=>locked(t))){paywall('Этот пробник доступен в PRO.');store.set(exKey(id),null);renderExamTab();return}}
 const mx=maxOf(tasks);
 box.innerHTML=`<div class="exbar" id="exbar"><div><div class="eyebrow">${v.title}</div><b class="clock" id="clock">${v.ms?hms(v.ms):'без таймера'}</b></div><div class="exprog" id="exprog"></div><div class="exact" id="exact"><button class="btn sm red" id="exFinish" type="button">Завершить</button></div></div>
 <div class="exnav${tasks.length>20?' many':''}" id="exnav">${tasks.map((t,i)=>`<a href="#ex_${i}" data-i="${i}" class="${t.n>12?'p2':''}" title="Задание ${t.n}">${t.n}</a>`).join('')}</div><div class="tasks" id="exTasks"></div>
 <div class="tfoot"><button class="btn red" id="exFinish2" type="button">Завершить и проверить</button><span class="muted">Ответы сохраняются автоматически.</span></div>`;
 const wrap=$('exTasks');tasks.forEach((t,i)=>{const c=taskCard(t,{exam:true});c.id='ex_'+i;wrap.appendChild(c);
  const inp=c.querySelector('input');if(inp){inp.value=s.ans[i]||'';inp.addEventListener('input',()=>{const st=examState(id);st.ans[i]=inp.value;store.set(exKey(id),st);prog()})}});
 $('exnav').querySelectorAll('a').forEach(a=>a.onclick=e=>{e.preventDefault();document.getElementById('ex_'+a.dataset.i).scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})});
 function prog(){const st=examState(id);const done=tasks.filter((t,i)=>t.n<=12&&(st.ans[i]||'').trim()).length;$('exprog').innerHTML=mx.p1?`Часть 1: <b>${done} / ${mx.p1}</b>`:'Часть 2: решения на листке';
  $('exnav').querySelectorAll('a').forEach(a=>a.classList.toggle('filled',!!(st.ans[a.dataset.i]||'').trim()))}
 prog();
 const ask=()=>{$('exact').innerHTML=`<span class="muted">Точно завершить?</span><button class="btn sm red" id="exYes" type="button">Да</button><button class="btn sm ghost" id="exNo" type="button">Нет</button>`;
  $('exYes').onclick=()=>finishExam(id);$('exNo').onclick=()=>{$('exact').innerHTML='<button class="btn sm red" id="exFinish" type="button">Завершить</button>';$('exFinish').onclick=ask}};
 $('exFinish').onclick=ask;$('exFinish2').onclick=()=>{ask();$('exbar').scrollIntoView({block:'nearest'})};
 clearInterval(exTimer);
 if(v.ms){const tick=()=>{const st=examState(id);if(!st||st.done){clearInterval(exTimer);return}const left=st.start+v.ms-Date.now();
  const c=$('clock');if(!c){clearInterval(exTimer);return}c.textContent=hms(left);c.classList.toggle('warn',left<Math.min(15*60000,v.ms/10));if(left<=0){clearInterval(exTimer);toast('Время вышло! Проверяем ответы.');finishExam(id)}};
  tick();exTimer=setInterval(tick,1000)}
 else{const tick=()=>{const st=examState(id);const c=$('clock');if(!st||st.done||!c){clearInterval(exTimer);return}c.textContent='прошло '+hms(Date.now()-st.start)};tick();exTimer=setInterval(tick,1000)}
 $('trainer').scrollIntoView({behavior:reduce?'auto':'smooth'})}

function finishExam(id){clearInterval(exTimer);const v=getVariant(id);const st=examState(id);if(!st||st.done)return;st.done=true;st.end=Date.now();
 let p1=0,first=0,attempted=0;
 v.tasks.forEach((t,i)=>{
  if(t.n>12||!String(st.ans[i]??'').trim())return;
  attempted|=1<<(t.n-1);
  const a=parse(st.ans[i]);const ok=a!==null&&Math.abs(a-t.a)<1e-6;if(ok){p1++;first|=1<<(t.n-1)}
  const s=stats[t.n]||(stats[t.n]={ok:0,all:0});s.all++;if(ok)s.ok++;if(!t.gen){errs=errs.filter(x=>x!==t.id);if(!ok)errs.push(t.id)}});
 st.p1=p1;st.p2={};store.set(exKey(id),st);const time=v.ms?Math.min(v.ms,st.end-st.start):st.end-st.start;
 exams[id]={score:p1,p1,first,attempted,p2:0,time,date:st.end,custom:!!v.custom,max:maxOf(v.tasks)};save();globalThis.arsReport?.('paper');gameEv('exam',{p1});showResults(id);if(typeof checkAch==='function')checkAch()}

function showResults(id){const v=getVariant(id);const st=examState(id);if(!v||!st?.done||!exams[id]||exams[id].date!==st.end){renderExamTab();toast('Подробный разбор доступен на устройстве, где ты писал пробник.');return}const box=$('tab-exam');box.dataset.view='res';const tasks=v.tasks;const mx=maxOf(tasks);const full=!v.custom;
 box.innerHTML=`<div class="result"><div><div class="eyebrow">${v.title} · первичные баллы</div><div class="big"><span id="exTotal">0</span> / ${mx.p1+mx.p2}</div></div>${full?`<div><div class="eyebrow">≈ тестовые</div><div class="big red" id="exTest">0</div></div>`:''}${mx.p1?`<div><div class="eyebrow">часть 1</div><div class="big sm">${st.p1||0} / ${mx.p1}</div></div>`:''}${mx.p2?`<div><div class="eyebrow">часть 2</div><div class="big sm"><span id="exP2">0</span> / ${mx.p2}</div></div>`:''}<div><div class="eyebrow">время</div><div class="big sm">${hms((v.ms?Math.min(v.ms,(st.end||Date.now())-st.start):(st.end||Date.now())-st.start))}</div></div>
 <p>${mx.p2?'Оцени вторую часть по критериям: нажми, сколько баллов поставил бы эксперт. ':''}${full?'Тестовые баллы — перевод по шкале прошлых лет, официальная шкала на 2027 год может немного отличаться.':''}</p></div>
 ${mx.p1?`<div class="restable">${tasks.map((t,i)=>{if(t.n>12)return'';const a=st.ans[i]||'',pv=parse(a),ok=pv!==null&&Math.abs(pv-t.a)<1e-6;return`<div class="rr ${ok?'ok':'bad'}"><b>${t.n}</b><span>${a?esc(a):'—'}</span><span>${fmt(t.a)}</span><i>${ok?'✓':'✗'}</i></div>`}).join('')}</div>`:''}
 <div class="tasks" id="resP2"></div><div class="tfoot"><button class="btn" id="exBack" type="button">К вариантам</button>${mx.p1?'<button class="btn ghost" id="exP1" type="button">Разбор части 1</button>':''}</div><div class="tasks" id="resP1"></div>`;
 tasks.forEach((t,i)=>{if(t.n<=12)return;let c;c=taskCard(t,{exam:true,photo:true,onScore:sc=>{const b=c.querySelector('.selfscore [data-p="'+sc+'"]');if(b)b.click()}});revealP2(c,t,false);const m=t.max||MAXP[t.n];const ss=document.createElement('div');ss.className='selfscore';
  ss.innerHTML=`<span>Баллы за задание ${t.n}:</span><div class="chips">${Array.from({length:m+1},(_,k)=>`<button type="button" class="chip" data-p="${k}" aria-pressed="${(st.p2||{})[i]===k}">${k}</button>`).join('')}</div>`;c.appendChild(ss);
  ss.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const s2=examState(id);s2.p2=s2.p2||{};s2.p2[i]=+b.dataset.p;store.set(exKey(id),s2);ss.querySelectorAll('[data-p]').forEach(x=>x.setAttribute('aria-pressed',x===b));tot()});$('resP2').appendChild(c)});
 function tot(){const s2=examState(id)||{p2:{}};const p2=Object.values(s2.p2||{}).reduce((a,b)=>a+b,0);if($('exP2'))$('exP2').textContent=p2;$('exTotal').textContent=(s2.p1||0)+p2;if($('exTest'))$('exTest').textContent=toTest((s2.p1||0)+p2);
  if(exams[id]?.date===s2.end&&s2.end===st.end){const byN={};Object.entries(s2.p2||{}).forEach(([i,p])=>{const t=tasks[+i];if(t)byN[t.n]=p});exams[id].p2=p2;exams[id].score=(s2.p1||0)+p2;exams[id].p2map=byN;save();renderProgress();renderPlan();if(typeof checkAch==='function')checkAch()}}
 tot();
 if(full){
  const review=document.createElement('button');review.type='button';review.className='btn ghost';review.textContent='Разобрать результат';
  review.onclick=()=>{setTab('prog',id);$('tab-prog').scrollIntoView({block:'start'})};
  box.querySelector('.tfoot').appendChild(review);
  const sb=shareBtn('📸 Поделиться',()=>{const sc=+$('exTotal').textContent||0,ts=toTest(sc);return{kicker:v.title+' · пробник ЕГЭ',emoji:ts>=80?'🏆':ts>=60?'💪':'📝',big:ts+' баллов',sub:`${sc} первичных из 32 в пробнике с таймером 3:55`,text:`Написал пробник ЕГЭ по профилю на ${ts} баллов. Проверь себя:`,url:HOME+'?utm_source=exam#trainer'}});box.querySelector('.tfoot').appendChild(sb)}
 $('exBack').onclick=()=>{renderExamTab()};
 if($('exP1'))$('exP1').onclick=()=>{const w=$('resP1');if(w.childElementCount){w.innerHTML='';return}tasks.forEach((t,i)=>{if(t.n>12)return;const c=taskCard(t,{exam:true});const inp=c.querySelector('input');inp.value=st.ans[i]||'';const pv=parse(inp.value);const ok=pv!==null&&Math.abs(pv-t.a)<1e-6;
  c.classList.add(ok?'ok':'bad');inp.disabled=true;c.querySelector('.verdict').textContent=ok?'верно!':'ответ: '+fmt(t.a);const so=c.querySelector('.sol');so.hidden=false;so.innerHTML='<b>Решение.</b> '+t.sol;tex(so);w.appendChild(c)})};
 $('trainer').scrollIntoView({behavior:reduce?'auto':'smooth'})}

/* ---------- прогресс ---------- */
/* Прогноз: точность по номеру сглаживаем (мало попыток — ближе к 50%), на экзамене
   снижаем на 10% (волнение, нет подсказок). Номера без попыток считаем нерешёнными. */
function forecast(){let p1=0,miss=[];for(let n=1;n<=12;n++){const s=stats[n];if(s&&s.all){p1+=.9*(s.ok+1.5)/(s.all+3)}else miss.push(n)}
 let p2=0;for(let n=13;n<=19;n++){const s=p2s[n];let r=s&&s.max?s.sum/s.max:null;const ex=Object.values(exams).filter(e=>e.p2map&&e.p2map[n]!=null);if(ex.length){const er=ex.reduce((a,e)=>a+e.p2map[n],0)/(ex.length*MAXP[n]);r=r==null?er:(r+er)/2}if(r!=null)p2+=.85*r*MAXP[n]}
 const t=p1+p2,att=12-miss.length,err=Math.round(1+(12-att)*.3+Math.sqrt(Math.max(1,t)));
 return{p1:Math.round(p1),p2:Math.round(p2),total:Math.round(t),lo:toTest(Math.max(0,Math.round(t-err))),hi:toTest(Math.min(32,Math.round(t+err))),miss}}
function renderProgress(reviewId){const box=$('tab-prog');if(!box)return;
 const data=insights.current(reviewId);
 let bars='';for(const {n,ok,max} of data.rows){
  const pct=max?ok/max:0,cnt=max?ok+'/'+max+(n>12?' б.':''):'—';
  bars+=`<div class="pbar"><b>${n}</b><span>${TOP[n]}</span><div class="track"><i style="width:${Math.round(pct*100)}%" class="${pct>=.8?'g':pct>=.5?'y':'r'}"></i></div><em>${cnt}</em></div>`}
 const f=forecast(),pro=isPro();
 const errList=errs.slice(-30).reverse().map(id=>{const t=BANK&&BANK.tasks.find(x=>x.id===id);return t?`<button type="button" class="erow" data-id="${id}"><b>${t.n}</b><span>${TOP[t.n]}</span><em>задача ${t.idx+1}</em></button>`:''}).join('');
 const hist=BANK?[...BANK.variants.filter(v=>exams[v.id]).map(v=>{const e=exams[v.id],done=insights.graded(e);return`<div class="hrow"><b>${v.title}</b><span>${new Date(e.date).toLocaleDateString('ru-RU')}</span><em>${e.score} / 32 · ${done?'≈'+toTest(e.score):'ждёт оценки'}</em></div>`}),exams.custom?`<div class="hrow"><b>Свой вариант</b><span>${new Date(exams.custom.date).toLocaleDateString('ru-RU')}</span><em>${exams.custom.score} / ${exams.custom.max?exams.custom.max.p1+exams.custom.max.p2:'—'}</em></div>`:''].join(''):'';
 box.innerHTML=`<div class="pgrid">
  <details class="pcard"><summary>Точность по номерам</summary><p class="muted">Часть 1 — доля верных ответов, часть 2 — баллы по самопроверке.</p><div class="pbars">${bars}</div></details>
  <div class="pside">
   <div class="pcard${pro?'':' locked'}"><h3>Прогноз по тренировкам ${pro?'':'<span class="pill pro">PRO</span>'}</h3>
    <div class="fc"><b>${pro?f.lo+'–'+f.hi:'??'}</b><span>тестовых · ≈${pro?f.total:'?'} из 32 первичных</span></div><p class="muted">${pro?`Часть 1: ≈${f.p1} из 12, часть 2: ≈${f.p2} из 20. Считаем по точности в тренажёре и пробниках с поправкой на волнение на экзамене.${f.miss.length?` Пока нет попыток по №${f.miss.join(', ')}: они считаются нерешёнными.`:''}`:'Считаем прогноз по твоей точности в каждом номере и результатам пробников.'}</p>
    ${pro?'':'<button class="btn sm red" type="button" data-topro>Открыть прогноз</button>'}</div>
   <div class="pcard${pro?'':' locked'}"><h3>Работа над ошибками ${pro?'':'<span class="pill pro">PRO</span>'}</h3>
    <p class="muted">${errs.length?`Задач на разбор: <b>${errs.length}</b>. ${pro?'Нажми, чтобы решить заново.':'В PRO они собраны в список: решаешь заново, пока не получится.'}`:'Ошибок пока нет. Решай задачи, и сюда попадут те, где ты ошибся.'}</p>
    <div class="elist${pro?'':' blur'}">${errList||''}</div>${pro||!errs.length?'':'<button class="btn sm red" type="button" data-topro>Разобрать ошибки</button>'}</div>
   <div class="pcard"><h3>История пробников</h3>${hist||'<p class="muted">Ещё не было. Попробуй бесплатный Пробник №1.</p>'}</div>
   ${ME?`<div class="pcard"><h3>Аккаунт</h3><p class="muted">Ты вошёл как <b>${esc(ME.name||'Ученик')}</b>. Удаление аккаунта сотрёт прогресс, статистику и подписки на уведомления. Отменить это нельзя.</p><button class="btn sm ghost" type="button" id="delAcc">Удалить аккаунт</button></div>`:''}
   <div class="pcard"><h3>Готовиться вместе веселее</h3>${ONLINE?`<p class="muted">Позови друга по личной ссылке: ему — ${(CONF.ref||{}).friendDays||7} дней PRO, тебе — ${(CONF.ref||{}).rewardDays||30} дней после его первой оплаты.</p><button class="btn sm red" type="button" data-toref>Пригласить друга</button>`:'<p class="muted">Вызови друга на дуэль: 5 одинаковых задач, побеждает тот, кто решит больше и быстрее.</p><button class="btn sm red" type="button" data-toduel>Вызвать на дуэль</button>'}</div>
   ${globalThis.arsReport?'<details><summary class="muted" style="padding:12px 0;cursor:pointer">Приватность</summary><p class="muted">Автор видит профиль и активность. Команды в чате с ботом — /privacy для подробностей и /stopstats для отключения.</p></details>':''}
  </div></div><div id="schoolBox"></div>`;
 practice.timeline(box);atelier.map(box,data.rows);insights.mount(box,data);
 renderAch();renderSchools();
 box.querySelectorAll('[data-topro]').forEach(b=>b.onclick=toPrice);
 if($('delAcc'))$('delAcc').onclick=async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно удалить? Нажми ещё раз';b.classList.add('red');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Удалить аккаунт';b.classList.remove('red')}},5000);return}
  b.disabled=true;const r=await api('/api/account',{method:'DELETE'}).catch(()=>null);
  if(r&&r.ok){['ars-route-day','ars-hard-local','ars-history-local','ars-stats','ars-p2','ars-errs','ars-exams','ars-known','ars-daily','ars-push','ars-run-best','ars-ach','ars-quiz','ars-blitz-best','ars-dmax','ars-plan','ars-plan-days','ars-duel-wins','ars-mist','ars-today','ars-srs','ars-srs-done','ars-done'].forEach(k=>store.set(k,null));stats={};p2s={};errs=[];exams={};ME=null;renderAcct();MENTOR.refresh();await loadBank();toast('Аккаунт удалён')}else{b.disabled=false;toast('Не получилось удалить аккаунт. Попробуй ещё раз.')}};
 box.querySelectorAll('[data-toduel]').forEach(b=>b.onclick=()=>{setTab('duel');$('trainer').scrollIntoView({behavior:reduce?'auto':'smooth'})});
 box.querySelectorAll('[data-toref]').forEach(b=>b.onclick=()=>$('refBox').scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}));
 if(pro)box.querySelectorAll('.erow').forEach(b=>b.onclick=()=>{const t=BANK.tasks.find(x=>x.id===b.dataset.id);setTab('num');openNum(t.n,t.idx);$('numHead').scrollIntoView({behavior:reduce?'auto':'smooth'})})}

/* ---------- вкладки ---------- */
function setTab(k,reviewId){document.querySelectorAll('#ttabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===k));
 {const ex=k==='exam'||k==='prog';document.querySelectorAll('#ttabs button').forEach(b=>b.hidden=ex!==(b.dataset.tab==='exam'||b.dataset.tab==='prog'));const h=document.querySelector('#trainer .thead h2'),e=document.querySelector('#trainer .thead .eyebrow');if(h)h.textContent=({num:'По номерам',exam:'Пробники',prog:'Мой прогресс',run:'Марафон',duel:'Дуэль',discovery:'Открытия',quiz:'Твой уровень',hw:'Домашняя работа'})[k]||'Тренажёр';if(e)e.textContent='ЕГЭ · Профиль'}if(window.ARS_MARK)setTimeout(window.ARS_MARK,0);['num','run','duel','exam','prog','hw','quiz','discovery'].forEach(x=>{const el=$('tab-'+x);if(el)el.hidden=x!==k});
 if(typeof DISC!=='undefined'){if(k==='discovery')DISC.render();else{DISC.pause();DISC.leaveRoute()}}
 if(k==='duel')renderDuel();if(k==='quiz')renderQuiz();
 if(k==='run')renderRun();
 if(k==='exam'){const box=$('tab-exam');const active=BANK&&activeExam();if(active&&box.dataset.view!=='run')runExam(active);else if(box.dataset.view!=='run'&&box.dataset.view!=='res')renderExamTab()}
 if(document.documentElement.dataset.arsPage==='trainer'&&['num','exam','prog','discovery','quiz','run','duel'].includes(k))globalThis.arsReport?.(k);
 if(k==='prog')renderProgress(reviewId)}
document.querySelectorAll('#ttabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function refreshAccess(){if(!BANK)return;openNum(cur.n,cur.i);if($('tab-exam').dataset.view!=='run')renderExamTab();renderProgress()}

/* ---------- ИИ-проверка фото второй части ---------- */
async function shrink(file){const url=URL.createObjectURL(file);try{const img=new Image();await new Promise((ok,err)=>{img.onload=ok;img.onerror=err;img.src=url});
 const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}finally{URL.revokeObjectURL(url)}}
function aiPanel(card,t,onScore){let box=card.querySelector('.ai');if(box){box.remove();return}
 box=document.createElement('div');box.className='ai';const mx=t.max||MAXP[t.n];
 const left=!ONLINE?'демо':(ME?(ME.photoLeft!=null?`осталось сегодня: ${ME.photoLeft}`:''):'нужен вход');
 box.innerHTML=`<div class="ai-h"><b>ИИ-проверка по критериям ФИПИ</b><span class="ai-left">${left}</span></div>
 <p class="muted">Сфотографируй решение целиком: ровно, при хорошем свете, разборчиво. До 4 фото по порядку.</p>
 <div class="ai-row"><label class="btn sm ghost ai-pick">Выбрать фото<input type="file" accept="image/*" multiple class="vh"></label><button class="btn sm red ai-go" type="button" disabled>Проверить</button></div>
 <div class="thumbs"></div><div class="ai-res" aria-live="polite"></div>`;
 card.appendChild(box);let imgs=[];const th=box.querySelector('.thumbs'),go=box.querySelector('.ai-go'),res=box.querySelector('.ai-res');
 const draw=()=>{th.innerHTML=imgs.map((u,i)=>`<div class="th"><img src="${u}" alt="Фото ${i+1}"><button type="button" aria-label="Убрать фото ${i+1}" data-i="${i}">×</button></div>`).join('');go.disabled=!imgs.length;
  th.querySelectorAll('button').forEach(b=>b.onclick=()=>{imgs.splice(+b.dataset.i,1);draw()})};
 box.querySelector('input').onchange=async e=>{const fs=[...e.target.files].slice(0,4-imgs.length);for(const f of fs){try{imgs.push(await shrink(f))}catch(err){toast('Не получилось открыть фото. Попробуй JPG или PNG.')}}e.target.value='';draw()};
 go.onclick=async()=>{if(!imgs.length)return;
  if(!ONLINE){res.innerHTML='<div class="ai-card"><b>Здесь фото не проверяется</b><p class="muted">В этом превью ИИ не подключён, поэтому балл не выставляется. Настоящая проверка по критериям ФИПИ заработает на arsmath.ru, когда на сервере будет подключена модель для фото.</p></div>';return}
  if(!ME){toast('Войди через VK ID, чтобы проверять фото');setTimeout(()=>location.href='/auth/vk',900);return}
  go.disabled=true;go.textContent='Проверяю…';res.innerHTML='<div class="ai-wait"><i></i>Эксперт-ИИ читает решение и сверяет с критериями. Это до минуты.</div>';
  try{const r=await api('/api/check-photo',{method:'POST',body:{taskId:t.id,images:imgs}});
   if(r.status===503){res.innerHTML=`<p class="muted">${esc((r.data&&r.data.error)||'Проверка фото сейчас недоступна.')}</p>`}
   else if(r.status===402){res.innerHTML='';paywall(`Бесплатно — ${CONF.photoFree||1} проверка фото в день. В PRO — ${CONF.photoPro||15} в день: проверяй каждое решение второй части.`)}
   else if(r.ok){ME.photoLeft=r.data.left;box.querySelector('.ai-left').textContent=`осталось сегодня: ${r.data.left}`;renderAI(res,r.data.result,t,onScore,false)}
   else res.innerHTML=`<p class="muted">${esc((r.data&&r.data.error)||'Не получилось проверить. Попробуй ещё раз.')}</p>`}
  catch(e){res.innerHTML='<p class="muted">Нет связи с сервером. Попробуй ещё раз.</p>'}
  go.disabled=false;go.textContent='Проверить'};
 box.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})}
function renderAI(el,r,t,onScore,demo){const st={'верно':'ok','частично':'mid','неверно':'bad','нет решения':'bad'};
 if(!r.readable||r.score==null){el.innerHTML=`<div class="ai-card"><b>Не получилось разобрать решение</b><p class="muted">${esc(r.transcript||'Фото нечитаемо или на нём нет решения этой задачи.')} Сфотографируй ещё раз: ровно, при хорошем свете, весь лист целиком.</p></div>`;return}
 const cls=r.score===r.max?'ok':r.score===0?'bad':'mid';
 el.innerHTML=`<div class="ai-card">${demo?'<div class="demo-tag">пример проверки · демо</div>':''}
  <div class="ai-score ${cls}"><b>${r.score}</b><span>из ${r.max} баллов</span></div>
  <div class="ai-crit"><span class="eyebrow">Критерий</span><div>${esc(r.criterion)}</div></div>
  ${r.parts&&r.parts.length?`<div class="ai-parts">${r.parts.map(p=>`<div class="ai-part"><b>${esc(p.part)}</b><span class="st ${st[p.status]||'mid'}">${esc(p.status)}</span><span>${esc(p.comment)}</span></div>`).join('')}</div>`:''}
  ${r.errors&&r.errors.length?`<div class="ai-list"><span class="eyebrow">Ошибки</span><ul>${r.errors.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
  ${r.missing&&r.missing.length?`<div class="ai-list"><span class="eyebrow">Чего не хватает до полного балла</span><ul>${r.missing.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
  ${r.advice?`<p class="ai-adv"><b>Совет.</b> ${esc(r.advice)}</p>`:''}
  ${r.transcript?`<details class="ai-tr"><summary>Что ИИ прочитал на фото</summary><p>${esc(r.transcript)}</p></details>`:''}
  <p class="ai-note">Уверенность проверки: ${esc(r.confidence||'—')}. ИИ-проверка — ориентир, а не официальная оценка эксперта.</p>
  <div class="ai-row"><button class="btn sm" type="button" data-apply>Записать ${r.score} в результат</button><button class="btn sm ghost" type="button" data-ment>Разобрать ошибки с ментором</button></div></div>`;
 tex(el);
 el.querySelector('[data-apply]').onclick=e=>{onScore&&onScore(r.score);e.target.disabled=true;e.target.textContent='Записано'};
 el.querySelector('[data-ment]').onclick=()=>MENTOR.open(`Задание ${t.n} (${TOP[t.n]}): ${plain(t.q)} ИИ-проверка поставила ${r.score} из ${r.max}. Ошибки: ${(r.errors||[]).join('; ')||'нет'}.`,'Помоги разобраться с ошибками в моём решении и понять, как получить полный балл.')}

/* ---------- задача дня: одна и та же у всех, новая каждый день ---------- */
const dayStr=(d=new Date())=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
function seeded(seed,fn){const orig=Math.random;let a=seed>>>0;Math.random=()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};try{return fn()}finally{Math.random=orig}}
function dailyTask(){const d=dayStr();let h=2166136261;for(const c of d)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;const n=h%12+1;
 const g=seeded(h,()=>G[n]());return{id:'day'+d,n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg}}
function renderDaily(){const box=$('daily');if(!box||!BANK)return;const st=store.get('ars-daily',{})||{},today=dayStr();
 const y=new Date();y.setDate(y.getDate()-1);const alive=st.last===today||st.last===dayStr(y);const streakD=alive?(st.streak||0):0;
 const done=st.last===today,tried=st.tried===today,t=dailyTask();
 box.innerHTML=`<div class="daily${done?' done':''}"><div class="dl"><span class="dic" aria-hidden="true">${arsIcon(done?'check':'target')}</span><div><div class="eyebrow">Задача дня · задание ${t.n}</div><b>${done?'Решена! Новая — завтра':tried?'Сегодня не получилось — разбери решение':'Реши задачу и продли серию'}</b></div></div>
  <div class="dr"><div class="dstreak" title="Дней подряд"><b>${streakD}</b><span>${streakD%10===1&&streakD%100!==11?'день':[2,3,4].includes(streakD%10)&&![12,13,14].includes(streakD%100)?'дня':'дней'} подряд</span></div>${st.best?`<div class="dstreak"><b>${st.best}</b><span>рекорд</span></div>`:''}<button class="btn sm red" type="button" id="dailyGo">${done||tried?'Открыть':'Решить'}</button></div></div><div class="dpush" id="dpush"></div><div id="dailyTask"></div>`;
 renderPushRow();
 if(done&&streakD>=2){const sb=shareBtn('📸',{kicker:'Задача дня · серия',emoji:'🔥',big:streakD+' '+plural(streakD,'день','дня','дней'),sub:'Каждый день решаю задачу ЕГЭ по профильной математике. Присоединяйся!',cta:'Начни свою серию',text:`${streakD} ${plural(streakD,'день','дня','дней')} подряд решаю задачу дня ЕГЭ 🔥`,url:HOME+'?utm_source=streak#trainer'});sb.className='btn sm ghost';sb.title='Поделиться серией';box.querySelector('.dr').insertBefore(sb,$('dailyGo'))}
 $('dailyGo').onclick=()=>{const w=$('dailyTask');if(w.childElementCount){w.innerHTML='';return}
  const c=taskCard(t,{track:1,onCheck:ok=>{const s2=store.get('ars-daily',{})||{};if(s2.last===today||s2.tried===today)return;
   if(ok){s2.streak=(s2.last===dayStr(y)?(s2.streak||0):0)+1;s2.last=today;s2.best=Math.max(s2.best||0,s2.streak);store.set('ars-daily',s2);PUSH.sync();celebrate();toast(`Задача дня решена! Серия: ${s2.streak} 🔥`);gameEv('daily',{streak:s2.streak})}
   else{s2.tried=today;store.set('ars-daily',s2);toast('Не беда: разбери решение, завтра будет новая задача')}
   const keep=$('dailyTask').firstChild;renderDaily();$('dailyTask').appendChild(keep)}});
  w.appendChild(c)}}

/* ---------- марафон: случайные задания 1–12, три жизни ---------- */
let RUN=null;
function renderRun(){const box=$('tab-run');if(!box)return;const best=store.get('ars-run-best',0);
 if(!RUN){box.innerHTML=`<div class="runlobby"><div class="big-emoji">🔥</div><h3>Марафон</h3><p class="muted">Случайные задания первой части подряд, каждый раз новые числа. Три ошибки — и забег окончен. Сколько решишь без остановки?</p>
  <div class="runstats"><div><b>${best}</b><span>твой рекорд</span></div><div><b>3</b><span>жизни</span></div><div><b>∞</b><span>заданий</span></div></div><div class="ctas" style="justify-content:center"><button class="btn red" type="button" id="runGo">Начать марафон</button><button class="btn ghost" type="button" id="blitzGo">⚡ Блиц: 2 минуты</button></div><p class="muted" style="font-size:.85rem">Блиц — сколько успеешь решить за 2 минуты. Крупный шрифт: удобно записать экран для ТикТока.</p></div>`;
  $('runGo').onclick=()=>{RUN=newRun();runNext()};$('blitzGo').onclick=blitzStart;return}
 if(RUN.lives<=0){if(!RUN.g){RUN.g=1;gameEv('run',{score:RUN.score})}const rec=RUN.score>best;if(rec){store.set('ars-run-best',RUN.score);celebrate()}
  box.innerHTML=`<div class="runlobby"><div class="big-emoji">${rec?'🏆':RUN.score>=5?'💪':'🙂'}</div><h3>${rec?'Новый рекорд!':'Забег окончен'}</h3><p class="muted">Решено подряд: <b>${RUN.score}</b>. Рекорд: <b>${Math.max(best,RUN.score)}</b>. Ошибки из забега попали в статистику по номерам — подтяни слабые темы.</p>
   <div class="ctas" style="justify-content:center" id="runActs"><button class="btn red" type="button" id="runAgain">Ещё раз</button><button class="btn ghost" type="button" id="runOut">Выйти</button></div></div>`;
  const sc=RUN.score;$('runActs').appendChild(shareBtn('📸 Поделиться',{kicker:'Марафон ЕГЭ',emoji:rec?'🏆':'🔥',big:String(sc),sub:`${sc} ${plural(sc,'задача','задачи','задач')} ЕГЭ подряд без трёх ошибок. Сможешь больше?`,text:`Решил ${sc} задач ЕГЭ подряд в марафоне Arsinus. Сможешь больше?`,url:HOME+'?utm_source=run#trainer'}));
  $('runAgain').onclick=()=>{RUN=newRun();runNext()};$('runOut').onclick=()=>{RUN=null;renderRun()};return}}
function runNext(){const box=$('tab-run');const n=1+Math.floor(Math.random()*12);const g=G[n]();const t={id:'r'+Date.now(),n,gen:1,type:g.type,q:g.q,a:g.a,sol:g.s,svg:g.svg};
 box.innerHTML=`<div class="runbar"><div><span class="eyebrow">Счёт</span><b id="runScore">${RUN.score}</b></div><div class="hearts" id="runHearts" aria-label="Жизни: ${RUN.lives}">${'❤️'.repeat(RUN.lives)}${'🖤'.repeat(Math.max(0,(RUN.max||3)-RUN.lives))}</div><div><span class="eyebrow">Рекорд</span><b>${store.get('ars-run-best',0)}</b></div><button class="btn sm ghost" type="button" id="runStop">Сдаться</button></div><div class="tasks" id="runTask"></div>`;
 const c=taskCard(t,{onCheck:ok=>{if(ok){RUN.score++;if(RUN.score%5===0){celebrate();toast(`${RUN.score} подряд! 🔥`)}}else RUN.lives--;
  $('runScore').textContent=RUN.score;$('runHearts').textContent='❤️'.repeat(Math.max(0,RUN.lives))+'🖤'.repeat(Math.max(0,(RUN.max||3)-Math.max(0,RUN.lives)));
  const nb=document.createElement('button');nb.type='button';nb.className='btn red';nb.textContent=RUN.lives>0?'Дальше →':'Итоги';nb.onclick=()=>RUN.lives>0?runNext():renderRun();
  c.querySelector('.tools').prepend(nb);setTimeout(()=>nb.focus({preventScroll:true}),50)}});
 $('runTask').appendChild(c);$('runStop').onclick=()=>{RUN.lives=0;renderRun()};const inp=c.querySelector('input');if(inp)setTimeout(()=>inp.focus({preventScroll:true}),60)}

/* ---------- напоминание о задаче дня ---------- */
function renderPushRow(){const box=$('dpush');if(!box)return;const on=PUSH.on(),cur=(store.get('ars-push',null)||{}).hour||19;
 const sel=`<select id="pushHour" aria-label="Время напоминания">${Array.from({length:16},(_,k)=>k+7).map(h=>`<option value="${h}"${h===cur?' selected':''}>${h}:00</option>`).join('')}</select>`;
 box.innerHTML=on?`<span>🔔 Напомню в ${sel}, если задача дня не решена</span><button class="linkbtn" type="button" id="pushOff">выключить</button>`
  :`<span>🔔 Напоминать о задаче дня в ${sel}</span><button class="btn sm" type="button" id="pushOn">Включить</button>`;
 $('pushHour').onchange=async e=>{if(PUSH.on()){if(await PUSH.enable(+e.target.value))toast(`Напоминание перенесено на ${e.target.value}:00`);renderPushRow()}};
 if($('pushOn'))$('pushOn').onclick=async()=>{const b=$('pushOn');b.disabled=true;const h=+$('pushHour').value;if(await PUSH.enable(h)){toast(PUSH.native?`Готово! Напомню в ${h}:00, если задача дня не будет решена`:'Готово! Сейчас придёт тестовое уведомление');celebrate(60)}renderPushRow()};
 if($('pushOff'))$('pushOff').onclick=async()=>{await PUSH.disable();toast('Напоминания выключены');renderPushRow()};
 if(ONLINE&&CONF.tg)box.insertAdjacentHTML('beforeend',`<a class="linkbtn tglink" href="https://t.me/${encodeURIComponent(CONF.tg)}?start=site" target="_blank" rel="noopener">✈️ Задача дня в Telegram</a>`)}

/* ссылки «Пройти пробник»: прокрутить к тренажёру и открыть вкладку */
document.querySelectorAll('[data-tab-go]').forEach(a=>a.addEventListener('click',()=>setTab(a.dataset.tabGo)));

// кнопка «−»: на телефонах цифровая клавиатура часто без минуса
document.addEventListener('click',e=>{const b=e.target.closest('.pm');if(!b)return;const inp=b.parentElement.querySelector('input.ans');if(!inp||inp.disabled)return;
 const v=inp.value.trim();inp.value=v.startsWith('-')||v.startsWith('−')?v.slice(1):'-'+v;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.focus()});

/* Облако обновляет данные и счётчики, не пересоздавая открытую задачу и её поле ответа. */
window.ARS_APPLY_PROGRESS=()=>{
 stats=store.get('ars-stats',{})||{};p2s=store.get('ars-p2',{})||{};errs=store.get('ars-errs',[])||[];exams=store.get('ars-exams',{})||{};
 const previous=known;
 known=store.get('ars-known',[])||[];
 if(known.length!==previous.length||known.some((v,i)=>v!==previous[i])){
  if(window.ARS_CUR?.()==='formulas')flash.refreshCount();else rebuild();
 }
 document.querySelectorAll('#numTask .task[data-track],#daily .task[data-track]').forEach(card=>card.restoreAnswer?.());
 if(BANK){renderNumPicker();renderProgress();renderPlan();updStat()}
 if(typeof gLoad==='function'&&typeof GS!=='undefined'&&GS){gLoad();chipUpd();renderGame();gNotices()}
};
function openAssignedTask(){
 const match=/^([1-9]|1\d)-([1-3])$/.exec(new URLSearchParams(location.search).get('arsTask')||'');
 if(!match||!BY[match[1]]?.[+match[2]-1])return false;
 setTab('num');openNum(+match[1],+match[2]-1);
 window.ARS_PAGE?.('trainer');requestAnimationFrame(()=>$('numHead').scrollIntoView({block:'start'}));return true;
}
function restoreDraft(){const v=store.get('ars-draft-view',null);if(!v||!v.task||!DRAFTS.get(v.task)||!Number.isInteger(v.n)||v.n<1||v.n>12)return;
 if(location.hash.startsWith('#duel=')||location.hash==='#quiz'||new URLSearchParams(location.search).has('hw')||duelRun()||(typeof DISC!=='undefined'&&DISC.hasEntry()))return;
 const t=v.task,list=BY[v.n]||[];
 if(!t.gen&&doneGet(t.id)){DRAFTS.drop(t);return}
 // Positions can change after a bank update. Never restore an unrelated question.
 const position=DRAFTS.position(v,list);
 if(position<0||(!t.gen&&locked(list[position])))return;
 setTab('num');openNum(v.n,position);
 if(t.gen){$('numTask').innerHTML='';$('numTask').appendChild(taskCard(t));$('numHead').querySelectorAll('.dot').forEach(b=>b.setAttribute('aria-pressed','false'))}
 if(typeof window.ARS_PAGE==='function')window.ARS_PAGE('trainer');toast('Черновик ответа восстановлен');
}
