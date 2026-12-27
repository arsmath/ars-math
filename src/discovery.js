/* Живые решения, поиск первой ошибки и задача дня. Без внешнего ИИ/API. */
const DISC=(()=>{
 const KEY='ars-discovery-local';let saved=DISC_CORE.checkpoint(store.get(KEY,null)),view='hub',timer=null,notice='';
 const current=()=>saved.active&&DISC_DATA.cases.find(c=>c.code===saved.active.code);
 const box=()=>$('tab-discovery');
 const persist=()=>{const disk=DISC_CORE.checkpoint(store.get(KEY,null));saved.done=DISC_CORE.mergeDone(saved.done,disk.done);saved.days=DISC_CORE.days([...saved.days,...disk.days]);store.set(KEY,saved)};
 const pause=()=>{clearInterval(timer);timer=null};
 function rememberCode(c){const url=new URL(location.href);url.searchParams.set('clip',c.code);url.searchParams.delete('view');url.hash='trainer';history.replaceState(null,'',url.pathname+url.search+url.hash)}
 function leaveRoute(){const url=new URL(location.href);if(!hasEntry()&&!url.searchParams.has('clip'))return;url.searchParams.delete('clip');url.searchParams.delete('tgWebAppStartParam');url.searchParams.set('view','trainer');url.hash='trainer';history.replaceState(null,'',url.pathname+url.search+url.hash)}
 function fresh(c){return{code:c.code,view:'case',step:0,guesses:[],found:false,shown:false,started:Date.now(),drill:{at:0,answers:c.drills.map(q=>q.choices?null:''),checked:c.drills.map(()=>false)}}}
 function activate(c){if(!saved.active||saved.active.code!==c.code)saved.active=fresh(c);return saved.active}
 function enter(){setTab('discovery');if(window.ARS_PAGE)window.ARS_PAGE('trainer');$('trainer').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
 function openCase(k,reset=false){const c=DISC_DATA.cases.find(x=>x.code===DISC_CORE.code(k));if(!c){notice='Этот разбор недоступен. Выбери другую задачу.';view='hub';enter();return}
  if(reset)saved.active=fresh(c);const a=activate(c);a.view='case';view='case';notice='';leaveRoute();persist();enter()}
 function openLive(key){const l=DISC_DATA.lessons[key];if(!l)return;const c=DISC_DATA.cases.find(x=>x.code===l.code),a=activate(c);view=a.view='live';notice='';leaveRoute();persist();enter()}
 function practice(){const c=current();if(!c)return;view=saved.active.view='practice';persist();render()}
 function button(text,action,cls='btn sm ghost'){return '<button type="button" class="'+cls+'" data-disc="'+action+'"'+(cls.includes('disc-disabled')?' disabled':'')+'>'+text+'</button>'}
 function openDaily(){const today=DISC_CORE.dayKey(),c=DISC_DATA.cases.find(x=>x.code===DISC_CORE.dailyCase());if(!saved.active||saved.active.dailyDate!==today||saved.active.code!==c.code||saved.active.found||saved.active.shown){saved.active=fresh(c);saved.active.dailyDate=today}view=saved.active.view;leaveRoute();persist();enter()}
 function dailyPanel(){const today=DISC_CORE.dayKey(),date=new Date(),c=DISC_DATA.cases.find(x=>x.code===DISC_CORE.dailyCase()),complete=saved.days.includes(today),first=new Date(date.getFullYear(),date.getMonth(),1),count=new Date(date.getFullYear(),date.getMonth()+1,0).getDate(),offset=(first.getDay()+6)%7;
 return `<section class="disc-daily-panel"><div class="eyebrow">Небольшое открытие каждый день</div><h3>Задача дня с подвохом</h3><p>${esc(c.title)} · задание ${c.n}</p><p class="muted">Найди первый неверный шаг. Без таймера и штрафов — объяснение поможет разобраться.</p>${button(complete?'Решено сегодня · повторить':'Разобраться с задачей дня','daily','btn sm red')}<h4>${esc(date.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}))}</h4><div class="disc-calendar" aria-label="Календарь решённых дней"><div class="disc-calendar-week">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>`<span>${x}</span>`).join('')}</div><div class="disc-calendar-days">${'<span aria-hidden="true"></span>'.repeat(offset)}${Array.from({length:count},(_,i)=>{const key=DISC_CORE.dayKey(new Date(date.getFullYear(),date.getMonth(),i+1)),done=saved.days.includes(key);return `<span class="${done?'is-done ':''}${key===today?'is-today':''}" aria-label="${i+1}: ${done?'решено':key===today?'сегодня':'не отмечено'}" ${key===today?'aria-current="date"':''}>${i+1}${done?'<i aria-hidden="true">✓</i>':''}</span>`}).join('')}</div></div><small>День отмечается, когда ты сам находишь ошибку. Календарь хранится на этом устройстве. Сейчас в подборке пять ловушек: темы повторяются, чтобы закрепить идею.</small></section>`}
 function hub(){
  const a=saved.active,c=current();
  return `<div class="disc-intro"><div><div class="eyebrow">Понять · найти ошибку · закрепить</div><h3>Математика становится понятной по шагам</h3><p>Построй доказательство, проверь чужое решение и закрепи идею на новых заданиях. Все разборы здесь доступны бесплатно.</p></div><span class="disc-emblem" aria-hidden="true">${arsIcon('spark')}</span></div>
  ${notice?`<p class="disc-feedback bad" role="alert">${esc(notice)}</p>`:''}
  ${a&&c?`<div class="disc-resume"><div><b>Продолжить: ${esc(c.title)}</b><small>Этап сохранён на этом устройстве.</small></div>${button('Продолжить','resume','btn sm red')}</div>`:''}
  ${dailyPanel()}
  <div class="disc-section-head"><h3>Живые решения</h3><span>Нажимай на шаг — следи за построением</span></div>
  <div class="disc-lesson-grid">${Object.entries(DISC_DATA.lessons).map(([id,l])=>`<article class="disc-lesson"><div class="disc-thumb">${diagram(l.diagram,l.diagram==='circle'?4:3)}</div><div class="eyebrow">Задание ${l.n} · ${l.steps.length} шагов</div><h4>${esc(l.title)}</h4><p>${l.diagram==='circle'?'Ветви уравнения, окружность и отбор корней.':'Высота, средняя линия и угол между прямыми.'}</p>${button('Открыть живое решение','live:'+id,'btn sm red')}</article>`).join('')}</div>
  <div class="disc-section-head"><h3>Поймай первую ошибку</h3><span>Без таймера · с понятным объяснением</span></div>
  <div class="disc-case-grid">${DISC_DATA.cases.map(c=>`<article class="disc-case-card"><div class="disc-case-number">${String(c.n).padStart(2,'0')}</div><div><span class="eyebrow">${esc(c.tag)}</span><h4>${esc(c.title)}</h4>${saved.done[c.code]?`<small>Лучшее закрепление: ${saved.done[c.code].score} из 3</small>`:'<small>Найди неверный переход и потренируйся</small>'}</div>${button('Найти ошибку','case:'+c.code,'btn sm ghost')}</article>`).join('')}</div>
  `;
 }
 function live(c,a){const l=DISC_DATA.lessons[c.lesson];if(!l){view=a.view='case';return challenge(c,a)}const s=l.steps[a.step];
  return `<div class="disc-toolbar">${button('← Все открытия','hub','linkbtn')}<span>Живое решение · №${l.n}</span></div><h3 class="disc-title">${esc(l.title)}</h3><div class="disc-question">${l.q}</div>
  <div class="disc-live-grid"><div class="disc-figure"><div class="disc-figure-stage">${diagram(l.diagram,s.stage)}</div><p>${esc(s.title)}</p><span>Шаг ${a.step+1} из ${l.steps.length}</span></div>
  <div class="disc-live-work"><nav class="disc-step-pick" aria-label="Шаги живого решения">${l.steps.map((x,i)=>`<button type="button" data-disc="step:${i}" aria-label="Шаг ${i+1}: ${esc(x.title)}" aria-pressed="${i===a.step}">${i+1}</button>`).join('')}</nav><div class="eyebrow">Шаг ${a.step+1}</div><h4>${esc(s.title)}</h4><div class="disc-explanation">${s.body}</div><details class="disc-why"><summary>Почему этот переход верен?</summary><div>${s.why}</div></details><div class="disc-step-actions">${button('← Назад','step:'+(a.step-1),'btn sm ghost'+(a.step===0?' disc-disabled':''))}${a.step<l.steps.length-1?button('Дальше →','step:'+(a.step+1),'btn sm red'):button('Закрепить на новых заданиях','practice','btn sm red')}</div></div></div>
  <div class="disc-footer-actions">${button('Найти ошибку в этом решении','case:'+c.code)}${button('К задаче в банке','bank')}</div>`;
 }
 function challenge(c,a){const done=a.found||a.shown,last=a.guesses[a.guesses.length-1];
  return `<div class="disc-toolbar">${button('← Все открытия','hub','linkbtn')}<span>${a.dailyDate===DISC_CORE.dayKey()?'Задача дня · ':''}Задание ${c.n}</span></div><div class="disc-challenge-heading"><div><div class="eyebrow">В этом решении есть ошибка</div><h3>${esc(c.title)}</h3></div><span class="disc-timer" id="discTimer" aria-label="${done?'Разбор завершён':'Решай в своём темпе'}">${done?'Разобрано':'В своём темпе'}</span></div><div class="disc-question">${c.q}</div><p class="muted">Нажми на строку, в которой впервые нарушена логика решения.</p>
  <div class="disc-lines">${c.lines.map((s,i)=>`<button type="button" class="disc-line${done&&i===c.bad?' disc-wrong-line':''}${done&&i>c.bad?' disc-after-error':''}" data-disc="guess:${i}" ${done?'disabled':''}><span class="disc-line-num">${i+1}</span><span>${s}${done&&i===c.bad?'<b class="disc-error-label">Здесь первая ошибка</b>':''}</span></button>`).join('')}</div>
  ${!done&&a.guesses.length?`<div class="disc-feedback" role="status">${last<c.bad?'Этот переход верен. Проверь следующую строку.':'Ошибка появилась раньше. Найди первый неверный переход.'}</div>`:''}
  ${done?`<div class="disc-feedback ${a.found?'good':''}" role="status"><b>${a.found?'Нашёл! Разбираемся, почему.':'Разберём ошибку вместе.'}</b><div>${c.fix}</div></div><div class="disc-footer-actions">${button('Закрепить · 3 задания','practice','btn sm red')}${c.lesson?button('Посмотреть живое решение','live:'+c.lesson):''}${button('Пройти вызов заново','retry')}</div>`:a.guesses.length>=2?button('Показать и объяснить ошибку','reveal','btn sm ghost'):''}
`;
 }
 function drills(c,a){const d=a.drill,i=d.at;
  if(i>=c.drills.length){const score=c.drills.filter((q,k)=>DISC_CORE.judge(q,d.answers[k])).length;
   return `<div class="disc-toolbar">${button('← Все открытия','hub','linkbtn')}<span>Закрепление завершено</span></div><div class="disc-finish"><span class="disc-emblem">${arsIcon(score===3?'check':'cards')}</span><h3>${score} из 3 — разобрано</h3><p>${score===3?'Ты применил идею к новым заданиям.':'Посмотри объяснения к вопросам, которые вызвали затруднения.'}</p><div class="disc-review">${c.drills.map((q,k)=>`<details><summary>${DISC_CORE.judge(q,d.answers[k])?'Верно':'Нужно повторить'} · задание ${k+1}</summary><div>${q.q}<p>${q.why}</p></div></details>`).join('')}</div><div class="disc-footer-actions">${c.lesson?button('Вернуться к живому решению','live:'+c.lesson,'btn sm red'):''}${button('Повторить закрепление','practice-retry')}${button('Другие открытия','hub')}</div></div>`;
  }
  const q=c.drills[i],checked=d.checked[i],correct=DISC_CORE.judge(q,d.answers[i]);
  return `<div class="disc-toolbar">${button('← К разбору ошибки','case:'+c.code,'linkbtn')}<span>Закрепление · ${i+1} из 3</span></div><div class="disc-practice"><div class="eyebrow">Применяем ту же идею</div><h3>${esc(c.tag)}</h3><div class="disc-question">${q.q}</div>
  ${q.choices?`<div class="disc-choices" role="group" aria-label="Варианты ответа">${q.choices.map((s,k)=>`<button type="button" class="disc-choice${checked&&k===q.answer?' disc-correct-choice':''}" data-disc="choice:${k}" aria-pressed="${d.answers[i]===k}" ${checked?'disabled':''}>${s}</button>`).join('')}</div>`:`<form id="discAnswerForm"><label for="discAnswer">Ответ числом</label><input id="discAnswer" inputmode="decimal" maxlength="12" autocomplete="off" value="${esc(d.answers[i]||'')}" ${checked?'disabled':''}><button class="btn sm red" type="submit" ${checked?'disabled':''}>Проверить</button></form>`}
  ${checked?`<div class="disc-feedback ${correct?'good':''}" role="status"><b>${correct?'Верно.':'Разберём этот момент.'}</b><div>${q.why}</div></div>${button(i===2?'Итоги':'Следующее задание →','drill-next','btn sm red')}`:q.choices?'<p class="muted disc-small">Выбери один ответ.</p>':''}</div>`;
 }
 function render(){const el=box();if(!el)return;pause();saved.done=DISC_CORE.mergeDone(saved.done,DISC_CORE.checkpoint(store.get(KEY,null)).done);saved.days=DISC_CORE.days([...saved.days,...DISC_CORE.checkpoint(store.get(KEY,null)).days]);try{if(window.MathJax&&MathJax.typesetClear)MathJax.typesetClear([el])}catch(e){}
  const c=current(),a=saved.active;if(!c)view='hub';
  el.innerHTML='<div class="discovery">'+(view==='hub'?hub():view==='live'?live(c,a):view==='practice'?drills(c,a):challenge(c,a))+'</div>';
  el.querySelectorAll('[data-disc]').forEach(b=>b.onclick=()=>action(b.dataset.disc));
  if(view==='hub')atelier.mount(el.firstChild);
  if(view==='live'&&c&&c.lesson){
   const lesson=DISC_DATA.lessons[c.lesson],figure=el.querySelector('.disc-figure');
   if(figure&&lesson){
    const seek=document.createElement('input');seek.type='range';seek.min=0;seek.max=lesson.steps.length-1;seek.value=a.step;
    seek.setAttribute('aria-label','Перемотка решения');figure.append(seek);
    seek.oninput=()=>{const step=lesson.steps[+seek.value];figure.querySelector('.disc-figure-stage').innerHTML=diagram(lesson.diagram,step.stage);figure.querySelector('p').textContent=step.title;figure.querySelector('span').textContent='Шаг '+(+seek.value+1)+' из '+lesson.steps.length};
    seek.onchange=()=>{action('step:'+seek.value);el.querySelector('.disc-figure input')?.focus({preventScroll:true})};
   }
  }
  const answer=$('discAnswer');if(answer)answer.oninput=()=>{saved.active.drill.answers[saved.active.drill.at]=answer.value.slice(0,12);persist()};
  const af=$('discAnswerForm');if(af)af.onsubmit=e=>{e.preventDefault();checkDrill()};
  tex(el);
 }
 function checkDrill(){const c=current(),a=saved.active;if(!c||!a||a.drill.at>=3)return;const i=a.drill.at,q=c.drills[i];if(a.drill.checked[i])return;
  if(q.choices&&!Number.isInteger(a.drill.answers[i]))return;
  if(!q.choices&&!/^-?\d+(?:[.,]\d+)?$/.test(String(a.drill.answers[i]).trim().replace(/[−–—]/g,'-'))){toast('Впиши ответ числом, например 5,5');return}
  a.drill.checked[i]=true;persist();render();
 }
 async function action(raw){const [kind,arg]=raw.split(':');const a=saved.active,c=current();
  if(kind==='hub'){view='hub';notice='';render();return}
  if(kind==='resume'){view=a&&a.view!=='links'?a.view:'hub';render();return}
  if(kind==='case'){openCase(arg);return}
  if(kind==='live'){openLive(arg);return}
  if(kind==='daily'){openDaily();return}
  if(!a||!c)return;
  if(kind==='step'){const l=DISC_DATA.lessons[c.lesson],i=Number(arg);if(!l||!Number.isInteger(i)||i<0||i>=l.steps.length)return;a.step=i;if(i===l.steps.length-1)saved.done[c.code]=Object.assign({score:0},saved.done[c.code],{lesson:true});persist();render();return}
  if(kind==='guess'){if(a.found||a.shown)return;const i=Number(arg);if(!Number.isInteger(i)||i<0||i>=c.lines.length)return;if(!a.guesses.includes(i))a.guesses.push(i);if(i===c.bad){a.found=true;if(a.dailyDate===DISC_CORE.dayKey()&&c.code===DISC_CORE.dailyCase())saved.days=DISC_CORE.days([...saved.days,a.dailyDate])}persist();render();return}
  if(kind==='reveal'){a.shown=true;persist();render();return}
  if(kind==='retry'){const day=a.dailyDate;saved.active=fresh(c);saved.active.dailyDate=day;view='case';persist();render();return}
  if(kind==='practice'){practice();return}
  if(kind==='practice-retry'){a.drill=fresh(c).drill;practice();return}
  if(kind==='choice'){const i=a.drill.at,q=c.drills[i],k=Number(arg);if(!q||!q.choices||a.drill.checked[i]||!Number.isInteger(k)||k<0||k>=q.choices.length)return;a.drill.answers[i]=k;checkDrill();return}
  if(kind==='drill-next'){if(a.drill.at>=3||!a.drill.checked[a.drill.at])return;a.drill.at++;if(a.drill.at===3){const score=c.drills.filter((q,i)=>DISC_CORE.judge(q,a.drill.answers[i])).length;const old=saved.done[c.code]||{};saved.done[c.code]={score:Math.max(old.score||0,score),lesson:!!old.lesson}}persist();render();return}
  if(kind==='bank'&&c.lesson){const l=DISC_DATA.lessons[c.lesson],t=BANK&&BANK.tasks.find(x=>x.id===l.task);if(t){pause();leaveRoute();setTab('num');openNum(t.n,t.idx);$('numHead').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}}
 }
 function hasEntry(){return DISC_CORE.route(location.search,location.hash,window.ARS_START||'').requested}
 function entry(){const r=DISC_CORE.route(location.search,location.hash,window.ARS_START||'');if(!r.requested)return false;
  if(!r.code){notice='Этот разбор недоступен. Выбери другую задачу.';view='hub';enter();return true}
  const c=DISC_DATA.cases.find(x=>x.code===r.code),a=activate(c);view=a.view==='links'?'hub':a.view;leaveRoute();persist();enter();return true;
 }
 addEventListener('hashchange',()=>{if(location.hash.startsWith('#clip='))entry()});
 function forTask(id){return Object.entries(DISC_DATA.lessons).find(([,l])=>l.task===id)?.[0]||null}
 function diagram(kind,stage){return kind==='circle'?circle(stage):pyramid(stage)}
 function circle(stage){
  const roots=stage>=3,selected=stage>=4;
  return `<svg viewBox="0 0 340 280" role="img" aria-label="${selected?'Левая полуокружность и три корня на заданном отрезке':'Тригонометрическая окружность: две ветви решения'}"><g class="disc-svg-grid"><path d="M40 140h260M170 25v230"/></g><circle class="disc-svg-circle" cx="170" cy="140" r="82"/>
   ${selected?'<path class="disc-svg-shade" d="M170 58A82 82 0 0 0 170 222Z"/><path class="disc-svg-emphasis" d="M170 58A82 82 0 0 0 170 222"/>':''}
   <path class="disc-svg-axis" d="M48 140h250m-6-4 6 4-6 4M170 247V31m-4 6 4-6 4 6"/><g class="disc-svg-label"><text x="282" y="160">cos x</text><text x="182" y="33">sin x</text><text x="177" y="156">0</text><text x="258" y="135">1</text><text x="61" y="135">−1</text></g>
   ${stage===2?'<g class="disc-svg-label"><text x="170" y="268" text-anchor="middle">Две ветви: sin x = 0 или cos x = −√3/2</text></g>':''}
   ${roots?`<g class="disc-svg-roots"><circle cx="88" cy="140" r="5"/><circle cx="99" cy="99" r="5"/><circle cx="99" cy="181" r="5"/>${!selected?'<circle cx="252" cy="140" r="5"/>':''}</g><g class="disc-svg-label disc-svg-root-label"><text x="48" y="89">${stage===5?'17π/6':'5π/6'}</text><text x="52" y="149">${stage===5?'3π':'π'}</text><text x="48" y="208">${stage===5?'19π/6':'7π/6'}</text></g>`:''}</svg>`;
 }
 function pyramid(stage){
  const pts={A:[62,213],B:[242,213],C:[322,151],D:[142,151],S:[62,35],O:[192,182],M:[62,124]};
  const line=(a,b,cls='disc-svg-edge',dash=false)=>`<path class="${cls}" ${dash?'stroke-dasharray="5 5"':''} d="M${pts[a].join(' ')}L${pts[b].join(' ')}"/>`;
  let g=stage===1?'<path class="disc-svg-shade" d="M62 35 62 213 242 213Z"/>':stage===2?'<path class="disc-svg-shade" d="M62 213 242 213 322 151 142 151Z"/>':stage>=4?'<path class="disc-svg-shade" d="M242 213 192 182 62 124Z"/>':stage>=3?'<path class="disc-svg-shade" d="M62 35 62 213 322 151Z"/>':'';
  for(const [a,b,d]of [['A','B',false],['B','C',false],['C','D',true],['D','A',true],['S','A',false],['S','B',false],['S','C',false],['S','D',true]])g+=line(a,b,'disc-svg-edge',d);
  if(stage===1||stage===2)g+=line('S','A','disc-svg-emphasis')+line('A','B','disc-svg-emphasis')+(stage===2?line('A','D','disc-svg-emphasis'):'' );
  if(stage>=3)g+=line('A','C','disc-svg-guide',true)+line('B','D','disc-svg-guide',true)+line('O','M','disc-svg-emphasis')+line('S','C','disc-svg-emphasis');
  if(stage>=4)g+=line('B','M','disc-svg-emphasis')+line('O','B','disc-svg-emphasis');
  for(const [name,[x,y]]of Object.entries(pts)){if((name==='O'||name==='M')&&stage<3)continue;g+=`<circle class="disc-svg-point" cx="${x}" cy="${y}" r="3"/><text class="disc-svg-vertex" x="${x+(name==='S'?-14:name==='A'||name==='M'?-20:8)}" y="${y+(name==='O'?16:name==='S'?-6:6)}">${name}</text>`}
  return `<svg viewBox="0 0 370 280" role="img" aria-label="Пирамида SABCD. ${stage>=3?'Добавлены середины O и M и средняя линия OM, параллельная SC.':'По длинам доказываем перпендикулярность SA основанию.'}">${g}<g class="disc-svg-label"><text x="146" y="238">8</text><text x="289" y="201">6</text>${stage<3?'<text x="20" y="173">√21</text><text x="136" y="115">√85</text><text x="91" y="73">√57</text>':''}${stage===5?'<text x="185" y="267" text-anchor="middle">Ищем острый угол между OM и BD</text>':''}</g></svg>`;
 }
 document.querySelectorAll('[data-station]').forEach(link=>link.addEventListener('click',()=>{
  view='hub';render();
  const target=box().querySelector('[data-mode="'+link.dataset.station+'"]');
  if(target)target.click();
 }));
 return{render,pause,openLive,entry,hasEntry,forTask,leaveRoute};
})();
