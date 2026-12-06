/* =================== ИГРА: СИГМЫ Σ, УРОВНИ, КВЕСТЫ, МАГАЗИН, ДРУЗЬЯ =================== */
/* Работает в статической версии (Telegram Mini App / GitHub Pages, window.ARS_TG).
   Всё хранится у ученика в браузере: сервер не нужен. Валюта ничего не стоит в реальности,
   поэтому «накрутка» вредит только самому накрутчику — защита от неё лёгкая (контрольная сумма в ссылках). */
const GAME_CFG={
 author:'snmbound',authorName:'Арсений', // перезаписываются из author.json при сборке
 channel:TGM&&TGM.channel||'',               // канал (без @) — из tg-channel.txt или TG_CHANNEL при сборке
 coupon:{cost:600,title:'Пробный урок + подарок: все формулы ЕГЭ по стереометрии'},
 reward:{ok:2,okCap:120,daily:15,dailyStep:5,run:1,blitz:2,duel:10,duelWin:15,exam:30,quiz:20,srs:3,ach:50,chest:50,invited:50,inviter:150,thanks:50,channel:30,author:20}};
/* об авторе: author.json → window.ARS_TG.author при сборке */
const AUTH=Object.assign({name:'Арсений',handle:'snmbound',role:'Репетитор профильной математики, автор Arsinus',photo:'',results:[],about:'',offer:[],bio:'',promise:'',trial:null,cta:'Записаться на пробное',message:'Привет! Увидел тебя в Arsinus. Хочу записаться на пробное занятие по профильной математике.'},TGM&&TGM.author||{});
GAME_CFG.author=AUTH.handle;GAME_CFG.authorName=AUTH.name;
const GLVL=['Новичок','Ученик','Решала','Знаток','Хорошист','Отличник','Мастер','Профи','Гуру','Легенда ЕГЭ'];
const QPOOL=[ // [id, текст, цель, награда]
 ['ok10','Реши 10 задач верно',10,30],['ok20','Реши 20 задач верно',20,50],['num','Реши 3 задачи задания №{n}',3,30],
 ['daily','Реши задачу дня',1,20],['run5','Набери 5+ в марафоне',5,30],['blitz6','Блиц: 6+ верных за 2 минуты',6,35],
 ['duel','Сыграй дуэль с другом',1,25],['srs3','Повтори 3 старые ошибки',3,30],['exam','Напиши пробник целиком',1,60],['invite','Отправь другу приглашение',1,20]];
const SHOP=[ // [id, эмодзи, название, описание, цена]
 ['freeze','❄️','Заморозка серии','Пропустил день — серия задачи дня не сгорит. Срабатывает сама.',60],
 ['life','❤️','Доп. жизнь','Следующий марафон начнёшь с 4 жизнями вместо 3.',25],
 ['time','⏱️','+30 секунд к блицу','Следующий блиц будет длиться 2:30.',20],
 ['skin_sun','🌅','Карточки «Закат»','Тёплые цвета для карточек в сторис.',120],
 ['skin_neon','💚','Карточки «Неон»','Зелёный неон для карточек в сторис.',120],
 ['skin_gold','👑','Карточки «Золото»','Золотые карточки для тех, кто дошёл до 5 уровня.',250]];
const SKINS={def:['#0b1020','124,92,255','0,194,255','#7c5cff','#00c2ff','#9b85ff','#22d3ff'],
 sun:['#1a0b14','255,94,98','255,170,60','#ff5e62','#ffaa3c','#ff8a7a','#ffc46b'],
 neon:['#06140f','0,230,140','160,255,60','#00e68c','#a0ff3c','#3dffb0','#c8ff6b'],
 gold:['#141008','255,196,60','255,140,0','#ffc43c','#ff8c00','#ffd977','#ffb347']};
const cardSkin=()=>SKINS[(TGM&&(store.get('ars-game',{})||{}).skin)||'def']||SKINS.def;
const gchk=s=>{let h=2166136261;for(const c of 'arsΣ'+s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(36).slice(0,4)};
let GS=null;
function gLoad(){GS=store.get('ars-game',null);const fresh=!GS;
 GS=Object.assign({bal:0,xp:0,day:null,inv:null,refs:[],thanked:0,ch:0,au:0,items:{},skins:[],skin:'def'},GS||{});
 if(!GS.id)GS.id=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('');
 return fresh}
const gSave=()=>store.set('ars-game',GS);
const gLevel=xp=>Math.floor(Math.sqrt((xp||0)/40))+1;
const gNeed=l=>40*l*l; // xp до следующего уровня
function gLink(p){return TGM&&TGM.bot?'https://t.me/'+TGM.bot+'?startapp='+p:HOME+'?s='+p}
function gSeed(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296}}
function gDay(){const d=dayStr();if(GS.day&&GS.day.d===d)return GS.day;
 const r=gSeed(d+GS.id),pool=QPOOL.slice(),q=[];while(q.length<3){const it=pool.splice(Math.floor(r()*pool.length),1)[0];q.push({id:it[0],n:it[0]==='num'?1+Math.floor(r()*12):0})}
 GS.day={d,ans:0,q:q.map(x=>({...x,p:0,c:0})),chest:0};gSave();return GS.day}
function gAdd(sum,why,quiet){if(!TGM||!sum)return;const l0=gLevel(GS.xp);GS.bal+=sum;GS.xp+=sum;gSave();chipUpd(sum);
 const l1=gLevel(GS.xp);if(l1>l0){celebrate(90);toast(`🎉 Новый уровень ${l1}: «${GLVL[Math.min(l1-1,GLVL.length-1)]}»!`)}
 else if(!quiet)toast(`+${sum} Σ · ${why}`);renderGame()}
function gQuest(id,inc,val){const D=gDay();let ch=false;
 D.q.forEach(q=>{if(q.id!==id||q.c)return;const goal=QPOOL.find(x=>x[0]===id)[2];const np=val!=null?Math.max(q.p,val):q.p+inc;if(np!==q.p){q.p=Math.min(goal,np);ch=true}});
 if(ch){gSave();renderGame()}}
/* события из тренажёра */
function gameEv(type,d){if(!TGM||!GS)return;d=d||{};const R=GAME_CFG.reward,D=gDay();
 if(type==='ok'){D.okN=(D.okN||0)+1;if(D.okN===12)setTimeout(authorPopup,900);if(D.ans<R.okCap){const s=Math.min(R.ok,R.okCap-D.ans);D.ans+=s;gAdd(s,'верный ответ',true)}gQuest('ok10',1);gQuest('ok20',1);D.q.forEach(q=>{if(q.id==='num'&&q.n===d.n)gQuest('num',1)})}
 else if(type==='daily'){gAdd(R.daily+R.dailyStep*Math.min(d.streak||1,7),'задача дня');gQuest('daily',1)}
 else if(type==='run'){if(d.score)gAdd(d.score*R.run,'марафон');gQuest('run5',0,d.score)}
 else if(type==='blitz'){if(d.score)gAdd(d.score*R.blitz,'блиц');gQuest('blitz6',0,d.score)}
 else if(type==='duel'){gAdd(R.duel,'дуэль');gQuest('duel',1)}
 else if(type==='duelwin')gAdd(R.duelWin,'победа в дуэли');
 else if(type==='exam'){gAdd(R.exam+(d.p1||0),'пробник');gQuest('exam',1)}
 else if(type==='quiz'){gAdd(R.quiz,'тест «Мой балл»');setTimeout(()=>{const a=$('qzActs');if(a&&!a.parentNode.querySelector('.acard')){const w=document.createElement('div');w.innerHTML=authorAd();a.after(w);bindAuthor(w)}},50)}
 else if(type==='srs'){gAdd(R.srs,'повторение',true);gQuest('srs3',1)}
 else if(type==='ach')gAdd(R.ach*(d.n||1),'ачивка');
 else if(type==='invite')gQuest('invite',1)}
/* предметы из магазина: взять один, если есть */
function gameUse(id){if(!TGM||!GS||!(GS.items[id]>0))return 0;GS.items[id]--;gSave();renderGame();return 1}
/* заморозка серии: срабатывает при запуске, если пропущены дни */
function gFreeze(){const st=store.get('ars-daily',{})||{};if(!st.last||!(st.streak>0)||!(GS.items.freeze>0))return;
 const y=new Date();y.setDate(y.getDate()-1);const today=dayStr(),yd=dayStr(y);if(st.last===today||st.last===yd)return;
 const miss=Math.round((new Date(yd)-new Date(st.last))/864e5);if(miss<1||miss>GS.items.freeze)return;
 GS.items.freeze-=miss;st.last=yd;store.set('ars-daily',st);gSave();setTimeout(()=>toast(`❄️ Заморозка спасла серию ${st.streak} ${plural(st.streak,'день','дня','дней')}!`),1500)}
/* поделиться ссылкой: в Телеграме — выбор чата, иначе — системное меню или копирование */
async function gShare(text,url){if(TGW){TGW.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text));return}
 if(navigator.share){try{await navigator.share({text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+' '+url);toast('Ссылка скопирована — отправь её другу')}catch(e){prompt('Скопируй и отправь другу',text+' '+url)}}
function gOpen(u){if(TGW)TGW.openTelegramLink(u);else window.open(u,'_blank','noopener')}
const authorUrl=t=>'https://t.me/'+GAME_CFG.author+(t?'?text='+encodeURIComponent(t):'');
/* реклама автора */
function authorAva(){return AUTH.photo?`<img src="${esc(AUTH.photo)}" alt="" loading="lazy">`:`<span>${esc(AUTH.name[0]||'А')}</span>`}
function authorAd(compact){const R=(AUTH.results||[]).filter(r=>r&&r.big),T=AUTH.trial||{};
 const stats=R.slice(0,3).map(r=>`<em>${esc(r.big)}</em> ${esc(r.text)}`).join(' · ');
 if(compact)return`<div class="acard sm"><div class="ac-ava">${authorAva()}</div><div class="ac-tx"><b>${esc(AUTH.name)}${T.title?' · '+esc(T.title.toLowerCase()):''}</b><span>${stats||esc(AUTH.role)}</span></div><div class="ac-btns"><button class="btn sm red" type="button" data-author>${esc(AUTH.cta)}</button>${$('authorBox')?'<a class="linkbtn" href="#author">Подробнее</a>':''}</div></div>`;
 return`<div class="acard"><div class="ac-top"><div class="ac-ava big">${authorAva()}</div><div class="ac-tx"><div class="eyebrow">Автор тренажёра</div><b>${esc(AUTH.name)}</b><span>${esc(AUTH.bio||AUTH.role)}</span></div></div>
  ${R.length?`<div class="ac-res">${R.slice(0,4).map(r=>`<div><b>${esc(r.big)}</b><span>${esc(r.text||'')}</span></div>`).join('')}</div>`:''}
  ${T.title?`<p class="ac-about"><b>${esc(T.title)}:</b> ${esc((T.points||[]).join(', ').toLowerCase())}.</p>`:AUTH.about?`<p class="ac-about">${esc(AUTH.about)}</p>`:''}
  ${!T.title&&AUTH.offer.length?`<ul class="ac-off">${AUTH.offer.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  <div class="ac-cta"><button class="btn red" type="button" data-author>${esc(AUTH.cta)}</button>${$('authorBox')?'<a class="btn ghost" href="#author" data-more>Подробнее об авторе</a>':GAME_CFG.channel?'<button class="btn ghost" type="button" data-chan>Канал в Telegram</button>':''}</div></div>`}
function bindAuthor(root){root.querySelectorAll('[data-author]').forEach(b=>b.onclick=()=>{gOpen(authorUrl(AUTH.message));
  if(GS&&!GS.au){GS.au=1;gSave();gAdd(GAME_CFG.reward.author,'за интерес к занятиям')}});
 root.querySelectorAll('[data-chan]').forEach(b=>b.onclick=()=>gOpen('https://t.me/'+GAME_CFG.channel));
 root.querySelectorAll('[data-more]').forEach(a=>a.addEventListener('click',()=>{const m=a.closest('.shm');if(m)m.remove()}))}
/* окно об авторе: когда за день решено 12 задач, не чаще раза в 3 дня */
function authorPopup(){const k='ars-adpop',last=store.get(k,0)||0;if(Date.now()-last<3*864e5||document.querySelector('.shm'))return;store.set(k,Date.now());
 const m=document.createElement('div');m.className='shm';m.setAttribute('role','dialog');m.setAttribute('aria-label','Об авторе');
 m.innerHTML=`<div class="shbox apop"><div class="apop-k">🔥 Ты сегодня в ударе</div><p class="muted">Хочешь так же уверенно решать вторую часть? Приходи в мини-группу.</p>${authorAd()}<button class="linkbtn" type="button" data-x>Позже</button></div>`;
 document.body.appendChild(m);bindAuthor(m);m.querySelector('[data-x]').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()}}
/* монетки в шапке */
function chipUpd(plus){const c=$('coinChip');if(!c||!GS)return;c.hidden=false;c.querySelector('b').textContent=GS.bal;
 if(plus){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');const f=document.createElement('span');f.className='coinfly';f.textContent='+'+plus;c.appendChild(f);setTimeout(()=>f.remove(),900)}}
function renderGame(){const box=$('gameHub');if(!box||!GS)return;const D=gDay(),R=GAME_CFG.reward;
 const lv=gLevel(GS.xp),a=gNeed(lv-1),b=gNeed(lv),pct=Math.round((GS.xp-a)/(b-a)*100);
 const qs=D.q.map((q,i)=>{const P=QPOOL.find(x=>x[0]===q.id),goal=P[2],done=q.p>=goal;
  return`<div class="gq${q.c?' got':''}"><div class="gq-t"><b>${P[1].replace('{n}',q.n)}</b><span>${q.c?'получено':`${q.p} / ${goal}`}</span></div><div class="gbar"><i style="width:${Math.round(q.p/goal*100)}%"></i></div>
   ${q.c?'<span class="gq-r">✓</span>':done?`<button class="btn sm red" type="button" data-q="${i}">+${P[3]} Σ</button>`:`<span class="gq-r">+${P[3]} Σ</span>`}</div>`}).join('');
 const allDone=D.q.every(q=>q.c);
 const shop=SHOP.map(([id,e,name,desc,cost])=>{const skin=id.startsWith('skin_'),sk=id.slice(5),own=skin&&GS.skins.includes(sk),on=skin&&GS.skin===sk,cnt=!skin&&GS.items[id]||0,lock=id==='skin_gold'&&lv<5&&!own;
  return`<div class="gitem"><div class="gi-e">${e}</div><div class="gi-t"><b>${name}${cnt?` <em>×${cnt}</em>`:''}</b><span>${desc}</span></div>${own?`<button class="btn sm ${on?'':'ghost'}" type="button" data-skin="${on?'def':sk}">${on?'Снять':'Надеть'}</button>`:`<button class="btn sm${GS.bal>=cost&&!lock?' red':' ghost'}" type="button" data-buy="${id}" ${lock?'disabled':''}>${lock?'с 5 ур.':cost+' Σ'}</button>`}</div>`}).join('');
 const cp=GAME_CFG.coupon,code=GS.coupon;
 box.innerHTML=`<div class="ghead"><div class="glv"><div class="glv-n">${lv}</div><div><div class="eyebrow">Уровень ${lv}</div><b>${GLVL[Math.min(lv-1,GLVL.length-1)]}</b><div class="gbar xp"><i style="width:${pct}%"></i></div><small>${GS.xp-a} / ${b-a} опыта до ${lv+1} уровня</small></div></div>
  <div class="gbal"><span>Σ</span><b>${GS.bal}</b><small>сигм на счету</small></div></div>
 <div class="ggrid">
  <div class="pcard"><h3>Задания на сегодня</h3><p class="muted">Каждый день новые. Выполни все три — откроешь сундук.</p>${qs}
   <div class="gchest${allDone?' open':''}">${D.chest?'🎁 Сундук открыт — приходи завтра за новыми заданиями':allDone?`<button class="btn red" type="button" id="gChest">🎁 Открыть сундук · +${R.chest} Σ</button>`:'🔒 Сундук: выполни все 3 задания'}</div></div>
  <div class="pcard"><h3>Позови друзей — получи Σ</h3><p class="muted">Друг заходит по твоей ссылке и сразу получает <b>+${R.invited} Σ</b>. Когда он решит 5 задач и нажмёт «Поблагодарить», тебе придёт <b>+${R.inviter} Σ</b>.</p>
   <div class="gref"><div><b>${GS.refs.length}</b><span>${plural(GS.refs.length,'друг','друга','друзей')} пришло</span></div><button class="btn red" type="button" id="gInv">Пригласить друга</button></div>
   ${GS.inv&&!GS.thanked?(GS.ok5?`<div class="gthx"><span>Тебя пригласил друг. Поблагодари его — вам обоим по сигмам!</span><button class="btn sm red" type="button" id="gThx">Поблагодарить · +${R.thanks} Σ</button></div>`:`<div class="gthx"><span>Тебя пригласил друг. Реши ещё ${5-(GS.okN||0)} ${plural(5-(GS.okN||0),'задачу','задачи','задач')} — и сможешь его поблагодарить (+${R.thanks} Σ тебе и +${R.inviter} Σ ему).</span></div>`):''}</div>
  ${GAME_CFG.channel?`<div class="pcard gch"><h3>📣 Канал Arsinus</h3><p class="muted">Разборы задач, лайфхаки к ЕГЭ и новые фишки тренажёра.</p>${GS.ch===2?'<b class="ok">✓ Ты подписан, +'+R.channel+' Σ получено</b>':GS.ch===1?`<button class="btn red" type="button" id="gChOk">Я подписался · +${R.channel} Σ</button>`:`<button class="btn red" type="button" id="gCh">Подписаться · +${R.channel} Σ</button>`}</div>`:''}
  <div class="pcard"><h3>Магазин</h3><p class="muted">Трать сигмы на то, что помогает готовиться.</p><div class="gshop">${shop}</div>
   <div class="gitem gcoupon"><div class="gi-e">🎓</div><div class="gi-t"><b>${cp.title}</b><span>${code?`Твой код: <code>${code}</code>. Напиши ${GAME_CFG.authorName} и назови его.`:`Купон от ${GAME_CFG.authorName}: напиши ему в Telegram с кодом.`}</span></div>${code?'<button class="btn sm red" type="button" id="gCpGo">Написать</button>':`<button class="btn sm${GS.bal>=cp.cost?' red':' ghost'}" type="button" id="gCp">${cp.cost} Σ</button>`}</div></div>
 </div>${typeof CLOUD!=='undefined'&&CLOUD?'<p class="gsync">☁️ Прогресс и сигмы сохраняются в твоём Telegram: открой бота на телефоне, планшете или компьютере, и всё будет на месте.</p>':'<p class="gsync">💡 Открывай тренажёр через Telegram-бота: тогда прогресс и сигмы сохранятся на всех твоих устройствах.</p>'}${authorAd(true)}`;
 box.querySelectorAll('[data-q]').forEach(btn=>btn.onclick=()=>{const q=D.q[+btn.dataset.q];if(q.c)return;q.c=1;gSave();gAdd(QPOOL.find(x=>x[0]===q.id)[3],'задание выполнено')});
 if($('gChest'))$('gChest').onclick=()=>{D.chest=1;gSave();celebrate(160);gAdd(R.chest,'сундук открыт')};
 $('gInv').onclick=()=>{gameEv('invite');gShare('Готовлюсь к ЕГЭ по профильной математике в Arsinus: задачи, дуэли и 3D. Заходи — получишь бонус 🎁',gLink('i'+GS.id))};
 if($('gThx'))$('gThx').onclick=()=>{GS.thanked=1;gSave();gAdd(R.thanks,'спасибо другу');gShare('Спасибо, что позвал в Arsinus! Нажми — тебе придут сигмы 🎁',gLink('t'+GS.inv+'_'+GS.id+'_'+gchk(GS.inv+GS.id)))};
 if($('gCh'))$('gCh').onclick=()=>{gOpen('https://t.me/'+GAME_CFG.channel);GS.ch=1;gSave();setTimeout(renderGame,600)};
 if($('gChOk'))$('gChOk').onclick=()=>{if(SUBGATE){SUBGATE.recheck();return}GS.ch=2;gSave();gAdd(R.channel,'подписка на канал')};
 box.querySelectorAll('[data-buy]').forEach(btn=>btn.onclick=()=>{const it=SHOP.find(x=>x[0]===btn.dataset.buy);if(GS.bal<it[4]){toast(`Не хватает ${it[4]-GS.bal} Σ. Решай задачи и выполняй задания!`);return}
  GS.bal-=it[4];if(it[0].startsWith('skin_')){const sk=it[0].slice(5);GS.skins.push(sk);GS.skin=sk}else GS.items[it[0]]=(GS.items[it[0]]||0)+1;gSave();chipUpd();toast(`${it[1]} Куплено: ${it[2]}`);renderGame()});
 box.querySelectorAll('[data-skin]').forEach(btn=>btn.onclick=()=>{GS.skin=btn.dataset.skin;gSave();renderGame();if(GS.skin!=='def')shareCard({kicker:'Новый стиль карточек',emoji:'🎨',big:'Ур. '+lv,sub:'Так теперь выглядят мои карточки в Arsinus',text:'Мой уровень в Arsinus — '+lv,url:gLink('i'+GS.id)})});
 if($('gCp'))$('gCp').onclick=()=>{if(GS.bal<cp.cost){toast(`Не хватает ${cp.cost-GS.bal} Σ`);return}GS.bal-=cp.cost;GS.coupon='ARS-'+GS.id.toUpperCase()+'-'+gchk('c'+GS.id).toUpperCase();gSave();chipUpd();celebrate();renderGame()};
 if($('gCpGo'))$('gCpGo').onclick=()=>gOpen(authorUrl(`СТАРТ. Мой купон из Arsinus: ${GS.coupon}`));
 bindAuthor(box)}
/* обязательная подписка на канал. Проверка — через Cloudflare Worker (cloudflare/worker.js):
   он проверяет подпись initData токеном бота и спрашивает у Telegram getChatMember.
   Если проверить не получилось (нет сети, воркер недоступен) — пускаем, чтобы не запереть ученика. */
const SUBGATE=(function(){const url=TGM&&TGM.check,ch=GAME_CFG.channel;if(!TGW||!url||!ch||!TGW.initData)return null;const K='ars-sub';
 async function check(){try{const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),8000);
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:TGW.initData}),signal:ctl.signal});clearTimeout(tm);
  const d=await r.json();return typeof d.member==='boolean'?d.member:null}catch(e){return null}}
 function box(){let g=$('subgate');if(!g){g=document.createElement('div');g.id='subgate';g.className='subgate';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');document.body.appendChild(g);document.documentElement.classList.add('gated')}return g}
 function hide(){const g=$('subgate');if(g)g.remove();document.documentElement.classList.remove('gated')}
 function loading(){box().innerHTML='<div class="sg-box"><div class="sg-ic">⏳</div><p class="muted">Проверяю подписку…</p></div>'}
 function ask(msg){const g=box();g.innerHTML=`<div class="sg-box"><div class="sg-ic">📣</div><h3>Подпишись на канал, чтобы пользоваться тренажёром</h3>
  <p class="muted">Это бесплатно. В канале разборы задач, лайфхаки к ЕГЭ и новые фишки Arsinus. За подписку сразу +${GAME_CFG.reward.channel} Σ.</p>
  <button class="btn red" type="button" data-sub>Подписаться на @${esc(ch)}</button><button class="btn ghost" type="button" data-re>Я подписался — проверить</button>
  <p class="sg-msg">${msg||''}</p>${authorAd(true)}</div>`;
  g.querySelector('[data-sub]').onclick=()=>{TGW.openTelegramLink('https://t.me/'+ch)};
  g.querySelector('[data-re]').onclick=recheck;bindAuthor(g)}
 function ok(award){store.set(K,Date.now());hide();if(award&&GS&&GS.ch!==2){GS.ch=2;gSave();gAdd(GAME_CFG.reward.channel,'подписка на канал')}}
 async function recheck(){const b=document.querySelector('#subgate [data-re]');if(b){b.disabled=true;b.textContent='Проверяю…'}
  const m=await check();if(m===false){ask('Пока не вижу подписки. Подпишись и нажми «проверить» ещё раз.');return false}ok(m===true);if(m===true)celebrate(90);return true}
 // вернулся из канала в приложение — проверяем сами
 TGW.onEvent('activated',()=>{if($('subgate'))recheck()});
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&$('subgate'))recheck()});
 (async()=>{const fresh=Date.now()-(store.get(K,0)||0)<864e5;if(!fresh)loading();
  const m=await check();if(m===false)ask();else if(m===true)ok(true);else hide()})();
 return{recheck}})();

/* запуск */
if(TGM){const fresh=gLoad();gFreeze();
 const sp=window.ARS_START||new URLSearchParams(location.search).get('s')||'';
 // пришёл по приглашению
 if(/^i[a-z0-9]{6}$/.test(sp)&&sp.slice(1)!==GS.id&&!GS.inv&&fresh){GS.inv=sp.slice(1);gSave();setTimeout(()=>gAdd(GAME_CFG.reward.invited,'бонус за приглашение'),1200)}
 // друг поблагодарил
 const m=/^t([a-z0-9]{6})_([a-z0-9]{6})_([a-z0-9]{1,4})$/.exec(sp);
 if(m&&m[1]===GS.id&&m[2]!==GS.id&&gchk(m[1]+m[2])===m[3]&&!GS.refs.includes(m[2])){GS.refs.push(m[2]);gSave();setTimeout(()=>{celebrate(160);gAdd(GAME_CFG.reward.inviter,'друг пришёл по твоей ссылке')},1200)}
 if(/[?&]s=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);
 // счётчик для «поблагодарить»: 5 верных ответов
 addEventListener('ars-engaged',()=>{if(GS.inv&&!GS.ok5){const n=Object.values(stats).reduce((s,x)=>s+(x.ok||0),0);GS.okN=Math.min(5,n);if(n>=5)GS.ok5=1;gSave();renderGame()}});
 chipUpd();
 $('coinChip').onclick=()=>$('game').scrollIntoView({behavior:reduce?'auto':'smooth'});
 // реклама автора под тренажёром
 const tr=$('trainer');if(tr){const ad=document.createElement('div');ad.className='wrap';ad.innerHTML=authorAd(true);tr.after(ad);bindAuthor(ad)}
 renderGame()}
