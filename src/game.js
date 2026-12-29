/* =================== ИГРА: АРСИКИ, УРОВНИ, КВЕСТЫ, МАГАЗИН, ДРУЗЬЯ =================== */
/* Работает в статической версии (Telegram Mini App / GitHub Pages, window.ARS_TG).
   Всё хранится у ученика в браузере: сервер не нужен. Валюта ничего не стоит в реальности,
   поэтому «накрутка» вредит только самому накрутчику — защита от неё лёгкая (контрольная сумма в ссылках). */
function arsiks(n){return n+' '+plural(n,'арсик','арсика','арсиков')}
function arsCoin(){return '<span class="ars-coin" aria-hidden="true"></span>'}
function arsikAmount(n,prefix=''){return `<span class="ars-amount" role="img" aria-label="${prefix}${arsiks(n)}"><span aria-hidden="true">${prefix}${n}</span>${arsCoin()}</span>`}
function arsikToast(n,before='',after='',prefix=''){const body=document.createElement('span');body.className='ars-toast';body.append(document.createTextNode(before));body.insertAdjacentHTML('beforeend',arsikAmount(n,prefix));body.append(document.createTextNode(after));toast(body)}
const GAME_CFG={
 author:'snmbound',authorName:'Арсений', // перезаписываются из author.json при сборке
 channel:TGM&&TGM.channel||'',               // канал (без @) — из tg-channel.txt или TG_CHANNEL при сборке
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
 ['pro1','💎','PRO на сутки','24 часа весь банк задач, все пробники и аналоги без лимита.',300],
 ['pro7','💎','PRO на неделю','7 дней всего PRO: банк, пробники, аналоги без лимита.',1500],
 ['var','📝','Открыть пробник','Следующий закрытый пробник откроется навсегда.',400],
 ['ana5','🔁','+5 аналогов сегодня','Ещё 5 задач-аналогов с новыми числами до конца дня.',30],
 ['freeze','❄️','Заморозка серии','Пропустил день — серия задачи дня не сгорит. Срабатывает сама.',60],
 ['life','❤️','Доп. жизнь','Следующий марафон начнёшь с 4 жизнями вместо 3.',25],
 ['time','⏱️','+30 секунд к блицу','Следующий блиц будет длиться 2:30.',20],
 ['hour','60′','Час практики','Весь банк, пробники и аналоги на 60 минут.',55]];
let GS=null,gPrevious=null;
const gameStamp=()=>{try{const m=JSON.parse(localStorage.getItem('ars-sync-m')||'{}');return m['ars-game']??(localStorage.getItem('ars-game')?1:-1)}catch(e){return 1}};
function gLoad(){GS=store.get('ars-game',null);const fresh=!GS;
 GS=Object.assign({bal:0,xp:0,day:null,inv:null,refs:[],thanked:0,ch:0,au:0,items:{},skins:[],skin:'def'},GS||{});
 if(!GS.id)GS.id=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('');
 GS=ARS_STATE.wallet.materialize(ARS_STATE.wallet.ensure(GS,gameStamp()));gPrevious=ARS_STATE.clone(GS);return fresh}
function gSave(bootstrap=false){if(!GS)return;const stamp=ARS_STATE.clock(),stored=store.get('ars-game',null);
 let next=ARS_STATE.wallet.capture(GS,gPrevious||{},stamp,ARS_STATE.actor(),bootstrap);
 if(stored)next=ARS_STATE.wallet.merge(next,stored,stamp,gameStamp());GS=ARS_STATE.wallet.settle(next);
 store.set('ars-game',GS,bootstrap?{bootstrap:true}:undefined);gPrevious=ARS_STATE.clone(GS)}
function gNotices(){if(!GS)return;const seen=store.get('ars-wallet-notices',[])||[],fresh=(GS._walletRejected||[]).filter(id=>!seen.includes(id));if(!fresh.length)return;
 gSave();store.set('ars-wallet-notices',[...seen,...fresh]);toast('Покупка или использование предмета отменены после синхронизации: не хватило общего остатка либо покупка повторилась. Арсики за отменённую покупку возвращены.')}
const gLevel=xp=>Math.floor(Math.sqrt((xp||0)/40))+1;
const gNeed=l=>40*l*l; // xp до следующего уровня
/* ссылка-приглашение: в Телеграме i<id>z<подпись воркера>; без подписи бот не напишет пригласившему */
const invSig=()=>{const u=window.TG_UID,c=store.get('ars-sig-i',null);return u&&c&&c.u===u?c.t:''};
async function invLink(){const u=window.TG_UID;if(!u)return gLink('i'+GS.id);let t=invSig();
 if(!t&&typeof tgSign==='function'){t=await tgSign('i');if(t)store.set('ars-sig-i',{u,t})}return gLink('i'+u+(t?'z'+t:''))}
function gLink(p){return TGM&&TGM.bot?'https://t.me/'+TGM.bot+'?start='+p:HOME+'?s='+p}
function gSeed(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296}}
function canInvite(){return !['guest','owner'].includes(globalThis.ARS_ROLE)}
function gDay(){const d=dayStr();if(GS.day&&GS.day.d===d){
 if(!canInvite()){
  const unavailable=GS.day.q.find(q=>q.id==='invite'&&!q.c&&!q.p);
  if(unavailable){unavailable.id=['ok10','daily','run5'].find(id=>!GS.day.q.some(q=>q.id===id));gSave(true)}
 }
 return GS.day;
}
 const r=gSeed(d+GS.id),pool=QPOOL.filter(q=>q[0]!=='invite'||canInvite()),q=[];while(q.length<3){const it=pool.splice(Math.floor(r()*pool.length),1)[0];q.push({id:it[0],n:it[0]==='num'?1+Math.floor(r()*12):0})}
 GS.day={d,ans:0,q:q.map(x=>({...x,p:0,c:0})),chest:0};gSave(true);return GS.day}
function gAdd(sum,why,quiet,key){if(!TGM||!sum||!GS)return;gSave();const l0=gLevel(GS.xp),r=ARS_STATE.wallet.grant(GS,sum,ARS_STATE.actor(),key||{});GS=r.game;sum=r.added;if(!sum)return;gSave();chipUpd(sum);
 const l1=gLevel(GS.xp);if(l1>l0){celebrate(90);toast(`🎉 Новый уровень ${l1}: «${GLVL[Math.min(l1-1,GLVL.length-1)]}»!`)}
 else if(!quiet)arsikToast(sum,'',' · '+why,'+');renderGame()}
function gQuest(id,inc,val){const D=gDay();let ch=false;
 D.q.forEach(q=>{if(q.id!==id||q.c)return;const goal=QPOOL.find(x=>x[0]===id)[2];const np=val!=null?Math.max(q.p,val):q.p+inc;if(np!==q.p){q.p=Math.min(goal,np);ch=true}});
 if(ch){gSave();renderGame()}}
/* события из тренажёра */
function gameEv(type,d){if(!TGM||!GS)return;d=d||{};const R=GAME_CFG.reward,D=gDay();
 if(type==='ok'){D.okN=(D.okN||0)+1;if(D.okN===12)setTimeout(authorPopup,900);if(D.ans<R.okCap){const s=Math.min(R.ok,R.okCap-D.ans);D.ans+=s;gAdd(s,'верный ответ',true,{group:'ok:'+dayStr()})}gQuest('ok10',1);gQuest('ok20',1);D.q.forEach(q=>{if(q.id==='num'&&q.n===d.n)gQuest('num',1)})}
 else if(type==='daily'){gAdd(R.daily+R.dailyStep*Math.min(d.streak||1,7),'задача дня',false,{once:'daily:'+dayStr()});gQuest('daily',1)}
 else if(type==='run'){if(d.score)gAdd(d.score*R.run,'марафон');gQuest('run5',0,d.score)}
 else if(type==='blitz'){if(d.score)gAdd(d.score*R.blitz,'блиц');gQuest('blitz6',0,d.score)}
 else if(type==='duel'){gAdd(R.duel,'дуэль');gQuest('duel',1)}
 else if(type==='duelwin')gAdd(R.duelWin,'победа в дуэли');
 else if(type==='exam'){gAdd(R.exam+(d.p1||0),'пробник');gQuest('exam',1)}
 else if(type==='quiz'){gAdd(R.quiz,'тест «Мой балл»');setTimeout(()=>{const a=$('qzActs');if(a&&!a.parentNode.querySelector('.acard')){const w=document.createElement('div');w.innerHTML=authorAd();a.after(w);bindAuthor(w)}},50)}
 else if(type==='srs'){gAdd(R.srs,'повторение',true);gQuest('srs3',1)}
 else if(type==='ach'){for(const id of d.ids||[])gAdd(R.ach,'ачивка',false,{once:'ach:'+id})}
 else if(type==='invite')gQuest('invite',1)}
/* предметы из магазина: взять один, если есть */
function gameUse(id){if(!TGM||!GS)return 0;gSave();const r=ARS_STATE.wallet.use(GS,id);if(!r.ok)return 0;GS=r.game;gSave();renderGame();return 1}
/* заморозка серии: срабатывает при запуске, если пропущены дни */
function gFreeze(){const st=store.get('ars-daily',{})||{};if(!st.last||!(st.streak>0)||!(GS.items.freeze>0))return;
 const y=new Date();y.setDate(y.getDate()-1);const today=dayStr(),yd=dayStr(y);if(st.last===today||st.last===yd)return;
 const miss=Math.round((new Date(yd)-new Date(st.last))/864e5);if(miss<1||miss>GS.items.freeze)return;
 const r=ARS_STATE.wallet.use(GS,'freeze',miss,'freeze:'+st.last+':'+yd);if(!r.ok)return;GS=r.game;st.last=yd;store.set('ars-daily',st);gSave();setTimeout(()=>toast(`❄️ Заморозка спасла серию ${st.streak} ${plural(st.streak,'день','дня','дней')}!`),1500)}
function gOpen(u){if(TGW)TGW.openTelegramLink(u);else window.open(u,'_blank','noopener')}
const authorUrl=t=>'https://t.me/'+GAME_CFG.author+(t?'?text='+encodeURIComponent(t):'');
/* реклама автора */
function authorAva(){if(AUTH.ava)return`<img src="${esc(AUTH.ava)}" alt="" loading="lazy" style="transform:none;object-position:50% 50%">`;return AUTH.photo?`<img src="${esc(AUTH.photo)}" alt="" loading="lazy" style="object-position:${esc(AUTH.photoFocus||'50% 30%')};transform-origin:${esc(AUTH.photoFocus||'50% 30%')}">`:`<span>${esc(AUTH.name[0]||'А')}</span>`}
/* карточка автора: короткая (под тренажёром, в наградах, на экране подписки) и окно-приглашение */
function authorAd(){return`<div class="acard"><div class="ac-ph">${authorAva()}</div><div class="ac-tx"><b>${esc(AUTH.name)}, автор тренажёра</b><span>${esc(AUTH.card||AUTH.role)}</span></div>
 <div class="ac-acts"><button class="btn sm" type="button" data-author>${esc(AUTH.cta)}</button>${$('authorBox')?'<a href="#author" data-more>Подробнее</a>':''}</div></div>`}
function bindAuthor(root){root.querySelectorAll('[data-author]').forEach(b=>b.onclick=()=>{gOpen(authorUrl(AUTH.message));
  if(GS&&!GS.au){GS.au=1;gSave();gAdd(GAME_CFG.reward.author,'за интерес к занятиям',false,{once:'author'})}});
 root.querySelectorAll('[data-chan]').forEach(b=>b.onclick=()=>gOpen('https://t.me/'+GAME_CFG.channel));
 root.querySelectorAll('[data-more]').forEach(a=>a.addEventListener('click',()=>{const m=a.closest('.shm');if(m)m.remove()}))}
/* окно об авторе: когда за день решено 12 задач, не чаще раза в 3 дня */
function authorPopup(){const k='ars-adpop',last=store.get(k,0)||0;if(Date.now()-last<3*864e5||document.querySelector('.shm'))return;store.set(k,Date.now());
 const R=(AUTH.results||[]).filter(r=>r&&r.big).slice(0,3);
 const m=document.createElement('div');m.className='shm';m.setAttribute('role','dialog');m.setAttribute('aria-label','Занятия с автором');
 m.innerHTML=`<div class="apop">${AUTH.photo?`<div class="apop-ph">${authorAva()}</div>`:''}<div class="apop-b"><p class="au-eye">12 задач за сегодня</p><h3>Хороший темп. Хочешь так же решать вторую часть?</h3>
  <p>Приходи ко мне на пробное занятие: посмотрим, где ты теряешь баллы. ${esc(AUTH.card||'')}</p>
  ${R.length?`<dl class="au-stats sm">${R.map(r=>`<div><dt>${esc(r.big)}</dt><dd>${esc(r.text)}</dd></div>`).join('')}</dl>`:''}
  <div class="apop-acts"><button class="au-btn" type="button" data-author>${esc(AUTH.cta)}<span aria-hidden="true">→</span></button><button class="au-link" type="button" data-x>Не сейчас</button></div></div></div>`;
 document.body.appendChild(m);bindAuthor(m);m.querySelector('[data-x]').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()}}
/* монетки в шапке */
function chipUpd(plus){const c=$('coinChip');if(!c||!GS)return;c.hidden=false;c.querySelector('b').textContent=GS.bal;
 if(plus){c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');const f=document.createElement('span');f.className='coinfly';f.textContent='+'+plus;c.appendChild(f);setTimeout(()=>f.remove(),900)}}
const topicPrice=220;
function shopPrice(id,name,cost,sold=false){
 const available=!sold&&GS.bal>=cost;
 const label=sold?'Все пробники открыты':name+' · '+arsiks(cost)+(available?' · Можно купить':' · Не хватает '+arsiks(cost-GS.bal));
 return `<button type="button" class="btn ghost${id==='topic'?'':' sm'}${available?' affordable':''}" data-buy="${id}" aria-label="${esc(label)}"${sold?' disabled':''}>${sold?'Открыто':(id==='topic'?'Открыть за ':'')+arsikAmount(cost)}</button>`;
}
function renderGame(){const box=$('gameHub');if(!box||!GS)return;const D=gDay(),R=GAME_CFG.reward;
 const lv=gLevel(GS.xp),a=gNeed(lv-1),b=gNeed(lv),pct=Math.round((GS.xp-a)/(b-a)*100);
 const qs=D.q.map((q,i)=>{const P=QPOOL.find(x=>x[0]===q.id),goal=P[2],done=q.p>=goal;
  return`<div class="gq${q.c?' got':''}"><div class="gq-t"><b>${P[1].replace('{n}',q.n)}</b><span>${q.c?'получено':`${Math.min(q.p,goal)} / ${goal}`}</span></div><div class="gbar"><i style="width:${Math.min(100,Math.round(q.p/goal*100))}%"></i></div>
   ${q.c?'<span class="gq-r">✓</span>':done?`<button class="btn sm red" type="button" data-q="${i}">${arsikAmount(P[3],'+')}</button>`:`<span class="gq-r">${arsikAmount(P[3],'+')}</span>`}</div>`}).join('');
 const allDone=D.q.every(q=>q.c);
 const unlocked=Object.keys(GS.items).filter(k=>k.startsWith('topic_')&&GS.items[k]>0).map(k=>+k.slice(6));
 const topics=Array.from({length:19},(_,i)=>i+1).filter(n=>!unlocked.includes(n));
 const pupilPro=globalThis.ARS_ROLE==='student-pro',early=globalThis.ARS_ROLE==='student';
 const special=pupilPro?'<p><b>PRO для учеников активен</b><br>Все номера, пробники и аналоги уже открыты.</p>':topics.length?'<div class="topic-buy"><b>Открыть номер навсегда</b><p>Все задачи выбранного номера в тренажёре</p><select aria-label="Выбери номер для открытия">'+topics.map(n=>'<option value="'+n+'">№'+n+' · '+esc(TOP[n])+'</option>').join('')+'</select>'+shopPrice('topic','Открыть номер',topicPrice)+'</div>':'Все номера открыты';
 const shop=SHOP.filter(([id])=>!pupilPro||!['hour','pro1','pro7','var','ana5'].includes(id)).map(([id,e,name,desc,cost])=>{if(id.startsWith('pro')&&(GS.proUntil||0)>Date.now())desc+=` Сейчас активно до ${new Date(GS.proUntil).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}.`;
  const sold=id==='var'&&typeof BANK!=='undefined'&&BANK&&!BANK.variants.some(v=>!varOpen(v));
  if(sold)desc='Все пробники уже открыты.';const cnt=GS.items[id]||0;
  return `<div class="gitem"><div class="gi-t"><b>${name}${cnt?' ×'+cnt:''}</b><span>${desc}</span></div>${shopPrice(id,name,cost,sold)}</div>`}).join('');
 box.innerHTML=`<div class="ghead"><div class="glv"><div class="glv-n">${lv}</div><div><div class="eyebrow">Уровень ${lv}</div><b>${GLVL[Math.min(lv-1,GLVL.length-1)]}</b><div class="gbar xp"><i style="width:${pct}%"></i></div><small>${GS.xp-a} / ${b-a} опыта до ${lv+1} уровня</small></div></div>
  <div class="gbal" aria-label="${arsiks(GS.bal)}">${arsCoin()}<b>${GS.bal}</b><small>Арсики на счету</small></div></div>
 <div class="ggrid">
  <div class="pcard"><h3>Задания на сегодня</h3><p class="muted">Каждый день новые. Выполни все три — получишь бонус.</p>${qs}
   <div class="gchest${allDone?' open':''}">${D.chest?'🎁 Бонус получен':allDone?`<button class="btn red" type="button" id="gChest">Забрать бонус · ${arsikAmount(R.chest,'+')}</button>`:'Бонус за все три задания'}</div></div>
  <div class="pcard"><h3>Магазин</h3><p class="muted">Выбери, на что потратить монеты.</p>${special}<div class="gshop">${shop}</div></div>
  ${canInvite()?`<div class="pcard"><h3>${early?'Пригласи друзей в Арсинус':'Позови друзей — получи бонус'}</h3>
   <p class="muted">${early?'По одной ссылке войдёт сколько угодно друзей. У каждого будет обычный доступ.<br>':''}За первый вход<br><b>Новичку&nbsp;${arsikAmount(R.invited,'+')}</b> · <b>Тебе&nbsp;${arsikAmount(R.inviter,'+')}</b></p>
   <div class="gref"><div><b>${GS.refs.length}</b><span>${GS.refs.length?plural(GS.refs.length,'друг пришёл','друга пришли','друзей пришли'):'друзей пока нет'}</span></div><button class="btn red" type="button" id="gInv">${early?'Ссылка для друзей':'Пригласить друга'}</button></div>
   ${GS.inv?'<div class="gthx"><span>🎁 Ты пришёл по приглашению друга: бонус '+arsikAmount(R.invited,'+')+' уже у тебя.</span></div>':''}</div>`:''}
  ${GAME_CFG.channel?`<div class="pcard gch"><h3>Канал @${esc(GAME_CFG.channel)}</h3><p class="muted">${esc(AUTH.channelNote||'Разборы задач и новости тренажёра')}.</p>${GS.ch===2?'<b class="ok">✓ Ты подписан, '+arsikAmount(R.channel,'+')+' получено</b>':GS.ch===1?`<button class="btn red" type="button" id="gChOk">Я подписался · ${arsikAmount(R.channel,'+')}</button>`:`<button class="btn red" type="button" id="gCh">Подписаться · ${arsikAmount(R.channel,'+')}</button>`}</div>`:''}
 </div><div id="achBoxG"></div>${typeof CLOUD!=='undefined'&&CLOUD?'<p class="gsync">☁️ Прогресс и баланс сохраняются в твоём Telegram: открой бота на телефоне, планшете или компьютере, и всё будет на месте.</p>':'<p class="gsync">💡 Открывай тренажёр через Telegram-бота: тогда прогресс и баланс сохранятся на всех твоих устройствах.</p>'}${authorAd()}`;
 if(typeof renderAch==='function')renderAch();
 box.querySelectorAll('[data-q]').forEach(btn=>btn.onclick=()=>{const q=GS.day.q[+btn.dataset.q];if(q.c)return;q.c=1;const date=GS.day.d;gSave();gAdd(QPOOL.find(x=>x[0]===q.id)[3],'задание выполнено',false,{once:'quest:'+date+':'+q.id})});
 if($('gChest'))$('gChest').onclick=()=>{GS.day.chest=1;const date=GS.day.d;gSave();celebrate(160);gAdd(R.chest,'бонус за задания',false,{once:'chest:'+date})};
 if($('gInv'))$('gInv').onclick=async e=>{
  const btn=e.currentTarget;btn.disabled=true;
  try{
   let l;
   if(early){
    const j=await tgPost('invite',{});
    if(!/^[a-f0-9]{32}$/.test(j?.friend||'')){toast('Не удалось получить ссылку. Открой тренажёр заново.');return}
    l=gLink('f'+j.friend);
   }else l=await invLink();
   await shareCard({kind:'invite',kicker:'Приглашение',big:'Решаем вместе?',sub:'Задачи, пробники и дуэли по профильной математике. Бонус за старт — '+arsiks(R.invited)+'.',text:'Давай готовиться к ЕГЭ вместе в Arsinus',url:l,onShare:()=>gameEv('invite')});
  }finally{btn.disabled=false}
 };
 if($('gCh'))$('gCh').onclick=()=>{gOpen('https://t.me/'+GAME_CFG.channel);GS.ch=1;gSave();setTimeout(renderGame,600)};
 if($('gChOk'))$('gChOk').onclick=()=>{if(SUBGATE){SUBGATE.recheck();return}GS.ch=2;gSave();gAdd(R.channel,'подписка на канал',false,{once:'channel'})};
 box.querySelectorAll('[data-buy]').forEach(btn=>btn.onclick=()=>{const num=Number(box.querySelector('.topic-buy select')?.value);
  const it=btn.dataset.buy==='topic'?['topic_'+num,'','Номер '+num, '',topicPrice]:SHOP.find(x=>x[0]===btn.dataset.buy);gSave();
  if(GS.bal<it[4]){arsikToast(it[4]-GS.bal,'Не хватает ','. Решай задачи и выполняй задания!');return}
  const id=it[0],data={day:dayStr()};
  if(id==='var'){const v=typeof BANK!=='undefined'&&BANK&&BANK.variants.find(v=>!varOpen(v));if(!v){toast('Все пробники уже открыты');return}data.variant=v.id}
  const r=ARS_STATE.wallet.buy(GS,id,it[4],data);if(!r.ok){toast('Не получилось подтвердить покупку. Обнови прогресс и попробуй ещё раз.');return}
  GS=r.game;gSave();chipUpd();toast('Покупка · '+it[2]);renderGame();if(typeof renderExamTab==='function')renderExamTab();if(typeof renderNumPicker==='function')renderNumPicker()
 });
 if(GS.skins.length){
  const sel=document.createElement('select');sel.setAttribute('aria-label','Оформление результата');
  for(const [key,name] of Object.entries({def:'Морской',sun:'Янтарный',neon:'Малахит',gold:'Золотой'}))if(key==='def'||GS.skins.includes(key))sel.add(new Option(name,key,false,GS.skin===key));
  sel.onchange=()=>{GS.skin=sel.value;gSave()};
  box.querySelector('.gshop').after('Оформление результата ',sel);
 }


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
 function ask(msg){const g=box();g.innerHTML=`<div class="sg-box"><p class="au-eye">Тренажёр бесплатный</p><h3>Подпишись на канал @${esc(ch)}, и он откроется</h3>
  <p class="muted">${esc(AUTH.channelNote||'Разборы задач и новости тренажёра')}. За подписку начислю ${arsikAmount(GAME_CFG.reward.channel)}.</p>
  <button class="au-btn" type="button" data-sub>Открыть канал<span aria-hidden="true">→</span></button><button class="btn ghost" type="button" data-re>Я подписался</button>
  <p class="sg-msg">${msg||''}</p>${authorAd()}</div>`;
  g.querySelector('[data-sub]').onclick=()=>{TGW.openTelegramLink('https://t.me/'+ch)};
  g.querySelector('[data-re]').onclick=recheck;bindAuthor(g)}
 function ok(award){store.set(K,Date.now());hide();if(award&&GS&&GS.ch!==2){GS.ch=2;gSave();gAdd(GAME_CFG.reward.channel,'подписка на канал',false,{once:'channel'})}}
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
 // пришёл по приглашению: в Телеграме ссылка подписана, подпись проверяет воркер (B6)
 const iv=/^i(\d{3,15})z[0-9a-f]{10}$/.exec(sp);
 if(iv&&iv[1]!==window.TG_UID&&!GS.inv&&typeof tgPost==='function')tgPost('claim',{p:sp}).then(j=>{if(j&&j.ok&&!GS.inv){GS.inv=iv[1];gSave();gAdd(GAME_CFG.reward.invited,'бонус за приглашение',false,{once:'invited'})}});
 if(!TGW&&/^i[a-z0-9]{6}$/.test(sp)&&sp.slice(1)!==GS.id&&!GS.inv){GS.inv=sp.slice(1);gSave();setTimeout(()=>gAdd(GAME_CFG.reward.invited,'бонус за приглашение',false,{once:'invited'}),1200)}
 // бот прислал «друг пришёл»: r<id друга>z<подпись>; воркер подтверждает, что ссылка выдана именно тебе
 const rr=/^r(\d{3,15})z[0-9a-f]{10}$/.exec(sp);
 if(rr&&rr[1]!==window.TG_UID&&!GS.refs.includes(rr[1])&&typeof tgPost==='function')tgPost('claim',{p:sp}).then(j=>{if(j&&j.ok&&!GS.refs.includes(rr[1])){GS.refs.push(rr[1]);gSave();celebrate(160);gAdd(GAME_CFG.reward.inviter,'друг пришёл по твоей ссылке',false,{once:'ref:'+rr[1]});if(typeof checkAch==='function')checkAch()}});
 if(window.TG_UID&&!invSig()&&typeof tgSign==='function')tgSign('i').then(t=>{if(t)store.set('ars-sig-i',{u:window.TG_UID,t})});
 if(/[?&]s=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);
 chipUpd();
 $('coinChip').onclick=()=>$('game').scrollIntoView({behavior:reduce?'auto':'smooth'});
 // реклама автора под тренажёром
 const tr=$('trainer');if(tr){const ad=document.createElement('div');ad.style.marginTop='18px';ad.innerHTML=authorAd();(tr.querySelector('.wrap')||tr).appendChild(ad);bindAuthor(ad)}
 renderGame()}
