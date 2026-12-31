/* =================== TELEGRAM MINI APP · СТАТИЧЕСКАЯ ВЕРСИЯ =================== */
/* Сборка docs/ (python3 build.py) кладёт в страницу window.ARS_TG={bot:'имя_бота'}.
   Тогда сайт работает без сервера: базовый доступ бесплатный, PRO за арсики, без входа, денежной оплаты и пушей,
   а внутри Телеграма подстраивается под его тему, кнопку «Назад» и делится ссылками через бота.
   На обычном сайте (arsmath.ru) ARS_TG нет и этот блок ничего не меняет. */
const TGM=window.ARS_TG||null;
const TGW=TGM&&window.Telegram&&Telegram.WebApp&&Telegram.WebApp.platform&&Telegram.WebApp.platform!=='unknown'?Telegram.WebApp:null;
const CARD_SITE=TGM&&TGM.bot?'@'+TGM.bot+' · тренажёр ЕГЭ в Telegram':'arsmath.ru · тренажёр ЕГЭ по профилю';
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
/* ссылка сайта → ссылка, которая открывает мини-приложение в Телеграме с тем же местом (дуэль, тест) */
function shareUrl(url){if(!TGM||!TGM.bot||/^https:\/\/t\.me\//.test(url))return url;
 let p='go';try{const u=new URL(url,location.href);const m=/^#duel=(.+)$/.exec(u.hash);
  if(m){let raw=decodeURIComponent(m[1]);p='d'+b64u(raw);while(p.length>64&&/\.[^.]*$/.test(raw)){raw=raw.slice(0,-1);p='d'+b64u(raw)}}
  else if(u.searchParams.has('quiz'))p='quiz';else if(/#trainer/.test(u.hash))p='trainer'}catch(e){}
 return tgLink(p)}
/* ссылка через /start: бот отвечает кнопкой, которая открывает тренажёр с этим параметром (работает без «основного» мини-приложения) */
function tgLink(p){return'https://t.me/'+TGM.bot+'?start='+p}
/* подпись своих ссылок воркером (B4, B6): бот пишет пригласившему и автору дуэли только по подписанной ссылке */
function tgPost(path,data){const W=window.Telegram&&Telegram.WebApp;if(!W||!W.initData||!TGM||!TGM.check)return Promise.resolve(null);
 const ctl=new AbortController();setTimeout(()=>ctl.abort(),6000);
 return fetch(new URL(path,TGM.check.replace(/\/?$/,'/')).href,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:W.initData,...data})}).then(r=>r.ok?r.json():null).catch(()=>null)}
function tgSign(kind,seed){return tgPost('sign',{kind,seed}).then(j=>j&&/^[0-9a-f]{10}$/.test(j.tag)&&String(j.uid)===window.TG_UID?j.tag:null)}
window.TG_UID=(()=>{try{const u=TGW&&TGW.initDataUnsafe&&TGW.initDataUnsafe.user;return u&&u.id?String(u.id):''}catch(e){return''}})();
/* отправить ссылку в чат Телеграма; false — если мы не в Телеграме */
function tgShare(text,url){if(!TGW)return false;
 TGW.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(shareUrl(url))+'&text='+encodeURIComponent(text));return true}
if(TGM){const html=document.documentElement;html.classList.add('static'); // PRO здесь покупается за арсики в «Наградах»
 {const g=document.getElementById('pwGo');if(g){g.href='#game';g.textContent='PRO за арсики'}}
 {const f=document.querySelector('footer .wrap>span');if(f)f.firstChild.textContent='© 2026 Arsinus · тренажёр ЕГЭ по профильной математике'}
 // параметр запуска из ссылки t.me/бот?startapp=… превращаем в обычный адрес сайта до старта тренажёра
 let sp=new URLSearchParams(location.search).get('tgWebAppStartParam');
 try{if(!sp&&TGW&&TGW.initDataUnsafe)sp=TGW.initDataUnsafe.start_param}catch(e){}
 window.ARS_START=sp||'';
 if(sp){let h='';if(sp[0]==='d'&&sp.length>1){try{h='#duel='+unb64u(sp.slice(1)).replace(/^(\d+\.\d\.\d+\.?)(.*)$/,(a,b,c)=>b+encodeURIComponent(c))}catch(e){}}
  else if(sp==='quiz')h='#quiz';else if(sp==='trainer'||/^repair_[a-z0-9]+$/.test(sp))h='#trainer';else if(/^clip_[A-Za-z0-9]{1,12}$/.test(sp))h=DISC_CORE.telegramHash(location.search,sp);
  if(h)history.replaceState(null,'',location.pathname+h)}
 if(TGW){html.classList.add('tgapp');
  try{TGW.ready();TGW.expand()}catch(e){}
  // свайп вниз не закрывает приложение — иначе нельзя крутить 3D-сечения пальцем
  try{if(TGW.isVersionAtLeast('7.7'))TGW.disableVerticalSwipes()}catch(e){}
  const hex=c=>{const m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);return m?'#'+[m[1],m[2],m[3]].map(x=>(+x).toString(16).padStart(2,'0')).join(''):null};
  const paint=()=>{const bg=hex(getComputedStyle(document.body).backgroundColor);if(!bg)return;
   try{if(TGW.isVersionAtLeast('6.1')){TGW.setHeaderColor(bg);TGW.setBackgroundColor(bg)}if(TGW.isVersionAtLeast('7.10'))TGW.setBottomBarColor(bg)}catch(e){}};
  // тема как в Телеграме, пока ученик сам не выбрал её кнопкой
  const theme=()=>{if(!store.get('ars-theme',null))html.dataset.theme=TGW.colorScheme==='dark'?'dark':'light';requestAnimationFrame(paint)};
  theme();TGW.onEvent('themeChanged',()=>{theme();if(typeof SEC!=='undefined')SEC.draw()});
  $('theme').addEventListener('click',()=>requestAnimationFrame(paint));
  // Telegram 8.0+ on desktop and mobile.
  if(typeof TGW.requestFullscreen==='function'&&typeof TGW.exitFullscreen==='function'&&TGW.isVersionAtLeast?.('8.0')){
   const fb=document.createElement('button');fb.type='button';fb.className='themebtn';fb.id='fsBtn';fb.setAttribute('aria-label','Во весь экран');fb.title='Во весь экран';
   html.classList.add('can-full');
   const ico=()=>{
    const full=!!TGW.isFullscreen;
    html.classList.toggle('tg-full',full);
    fb.title=full?'Выйти из полного экрана':'Во весь экран';
    fb.setAttribute('aria-label',fb.title);
    fb.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(full?'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5':'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5')+'"/></svg>';
   };ico();
   fb.onclick=()=>{try{TGW.isFullscreen?TGW.exitFullscreen():TGW.requestFullscreen()}catch(e){toast('Этот клиент не поддерживает полный экран')}};
   $('theme').before(fb);TGW.onEvent('fullscreenChanged',ico);
   TGW.onEvent('fullscreenFailed',e=>toast(e&&e.error==='UNSUPPORTED'?'Обнови Telegram, чтобы открыть во весь экран':'Не получилось открыть во весь экран'))}
  // «Назад» — один обработчик на всё приложение (B19, B20): открытое окно → закрыть; другой раздел → на главную; главная → наверх
  const BB=TGW.BackButton;const open=()=>document.querySelector('.shm,.modal:not([hidden])');
  const page=()=>typeof window.ARS_CUR==='function'?window.ARS_CUR():null;
  const upd=window.ARS_BBUPD=()=>{try{const pg=page();(open()||(pg&&pg!=='home')||scrollY>500)?BB.show():BB.hide()}catch(e){}};
  BB?.onClick?.(()=>{const m=document.querySelector('.ars-dialog')||open(),pg=page();if(m){if(!m.dispatchEvent(new Event('ars:close',{cancelable:true})))return;if(m.classList.contains('shm'))m.parentNode.removeChild(m);else m.hidden=true}
   else if(pg&&pg!=='home'&&typeof window.ARS_PAGE==='function')window.ARS_PAGE('home');
   else scrollTo({top:0,behavior:reduce?'auto':'smooth'});setTimeout(upd,350)});
  addEventListener('scroll',()=>{clearTimeout(upd.t);upd.t=setTimeout(upd,120)},{passive:true});
  new MutationObserver(()=>{clearTimeout(upd.m);upd.m=setTimeout(upd,60)}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  new MutationObserver(upd).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  // внешние ссылки — через Телеграм, а не внутри мини-приложения
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="http"]');if(!a||a.hasAttribute('download'))return;
   const u=a.href;if(new URL(u).origin===location.origin)return;e.preventDefault();
   if(/^https:\/\/t\.me\//.test(u))TGW.openTelegramLink(u);else TGW.openLink(u)},true);
  // лёгкая вибрация на верный/неверный ответ
  window.ARS_HAPTIC=ok=>{try{TGW.HapticFeedback.notificationOccurred(ok?'success':'error')}catch(e){}}}}
/* ---- прогресс на всех устройствах: облачное хранилище Telegram (C14) ----
   Снимок = {d: ключ → значение, m: ключ → время правки}. Слияние по ключам, а не «последний затирает всё»:
   у каждого ключа побеждает более свежая правка, а счётчики задач (ars-stats, ars-p2), пробники, опыт и
   приглашения сливаются без потерь. Время правки — «гибридные часы»: не меньше любого уже виденного времени + 1,
   поэтому правка, сделанная после синхронизации, новее пришедшей, даже если часы устройств расходятся.
   Запись атомарна: каждое устройство пишет куски в свой свободный слот, потом одним setItem переключает указатель sp.
   Синхронизация: при запуске, при возвращении в приложение, через 2,5 с после правки, при сворачивании и когда
   возвращается связь. Полученный прогресс применяется без перезагрузки и замены открытого поля ответа. */
const SYNC=(function(){
 const SKIP=['ars-sync-t','ars-sync-m','ars-sync-c','ars-sync-dev','ars-sync-slot','ars-install-hide','ars-drafts','ars-draft-view','ars-wallet-notices','ars-discovery-local','ars-history-local','ars-hard-local','ars-route-day'];
 const own=k=>!!k&&k.startsWith('ars-')&&!SKIP.includes(k);
 const P=v=>{try{return JSON.parse(v)}catch(e){return undefined}};
 const isO=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 // Счётчики: общий старый остаток + независимые прибавления каждого устройства.
 // Компоненты растут, поэтому повторная доставка объединяется через max и не удваивает попытки.
 const FIELDS={'ars-stats':['ok','all'],'ars-p2':['sum','max']};
 const num=v=>Number.isFinite(v)&&v>0?v:0;
 function rowMerge(a,b,fields,aNew=true){a=isO(a)?a:{};b=isO(b)?b:{};
  const extra=Object.assign({},aNew?b:a,aNew?a:b),out=Object.fromEntries(fields.map(f=>[f,0])),am=isO(a._sync)?a._sync:null,bm=isO(b._sync)?b._sync:null;
  for(const k of Object.keys(extra).sort())if(k!=='_sync'&&!fields.includes(k))out[k]=extra[k];
  if(!am&&!bm){for(const f of fields)out[f]=Math.max(num(a[f]),num(b[f]));return out}
  const base={},dev={};
  for(const f of fields)base[f]=Math.max(num(am&&am.base&&am.base[f]),num(bm&&bm.base&&bm.base[f]));
  for(const id of [...new Set([...Object.keys(am&&am.dev||{}),...Object.keys(bm&&bm.dev||{})])].sort()){dev[id]={};
   for(const f of fields)dev[id][f]=Math.max(num(am&&am.dev&&am.dev[id]&&am.dev[id][f]),num(bm&&bm.dev&&bm.dev[id]&&bm.dev[id][f]))}
  for(const f of fields){const delta=Object.values(dev).reduce((s,c)=>s+c[f],0);
   // История старого формата становится общим остатком; новые компоненты добавляются поверх неё.
   if(!am)base[f]=Math.max(base[f],num(a[f]));if(!bm)base[f]=Math.max(base[f],num(b[f]));
   out[f]=base[f]+delta}
  out._sync={base,dev};return out}
 function counters(a,b,fields,aNew){if(!isO(a)||!isO(b))return aNew?a:b;const out={};
  for(const n of [...new Set([...Object.keys(a),...Object.keys(b)])].sort())out[n]=rowMerge(a[n],b[n],fields,aNew);return out}
 function countWrite(key,value,previous,persisted,id){const fields=FIELDS[key];if(!fields||!isO(value))return;
  previous=isO(previous)?previous:{};persisted=isO(persisted)?persisted:{};
  for(const n of new Set([...Object.keys(value),...Object.keys(persisted)])){
   const v=value[n]||{},p=previous[n]||{},start=Object.assign({},isO(v._sync)?v:p);
   const prior=isO(v._sync)?rowMerge(v,{},fields):p;
   if(!isO(start._sync))start._sync={base:Object.fromEntries(fields.map(f=>[f,num(p[f])])),dev:{}};
   const row=rowMerge(start,persisted[n],fields),part=row._sync.dev[id]||(row._sync.dev[id]={});
   for(const f of fields){const delta=Math.max(0,num(v[f])-num(prior[f]));part[f]=num(part[f])+delta;row[f]+=delta}
   value[n]=row}
 }
 const newer=(a,b,aNew,fix)=>{if(!isO(a)||!isO(b))return aNew?a:b;const n=aNew?a:b,o=aNew?b:a;return Object.assign({},n,fix(n,o))};
 const MERGE={
  'ars-stats':(a,b,aNew)=>counters(a,b,FIELDS['ars-stats'],aNew),
  'ars-p2':(a,b,aNew)=>counters(a,b,FIELDS['ars-p2'],aNew),
  'ars-exams':(a,b,aNew)=>isO(a)&&isO(b)?Object.assign({},aNew?b:a,aNew?a:b):(aNew?a:b),
  'ars-game':(a,b,aNew,ta,tb)=>ARS_STATE.wallet.merge(a,b,ta,tb),
  'ars-daily':(a,b,aNew)=>newer(a,b,aNew,(n,o)=>({best:Math.max(n.best||0,o.best||0)}))};
 // a — снимок устройства, b — облака. Возвращает общий снимок и ключи, которые на устройстве надо заменить
 function merge(a,b){const d={},m={},loc=[];
  const collections=ARS_STATE.collections,entries=collections.merge(collections.read(a),collections.read(b));
  for(const k of new Set([...Object.keys(a.d),...Object.keys(b.d)])){
   const ia=k in a.d,ib=k in b.d,ta=a.m[k]||0,tb=b.m[k]||0,aNew=ta>=tb;let v;
   if(!ib)v=a.d[k];else if(!ia)v=b.d[k];else if(a.d[k]===b.d[k])v=a.d[k];
   else if(k==='ars-entries')v=JSON.stringify(entries);
   else if(k in collections.kinds)v=JSON.stringify(collections.unpack(k,entries[k]));
   else if(MERGE[k]){const x=P(a.d[k]),y=P(b.d[k]);
    if(x===undefined||y===undefined)v=aNew?a.d[k]:b.d[k];
    else{const r=JSON.stringify(MERGE[k](x,y,aNew,ta,tb));v=r===JSON.stringify(x)?a.d[k]:r===JSON.stringify(y)?b.d[k]:r}}
   else v=aNew?a.d[k]:b.d[k];
   d[k]=v;m[k]=Math.max(ta,tb);if(v!==a.d[k])loc.push(k)}
  for(const k of Object.keys(entries)){
   d[k]=JSON.stringify(collections.unpack(k,entries[k]));m[k]=Math.max(a.m[k]||0,b.m[k]||0);if(d[k]!==a.d[k]&&!loc.includes(k))loc.push(k)}
  if(Object.keys(entries).length){d['ars-entries']=JSON.stringify(entries);m['ars-entries']=Math.max(a.m['ars-entries']||0,b.m['ars-entries']||0);if(d['ars-entries']!==a.d['ars-entries']&&!loc.includes('ars-entries'))loc.push('ars-entries')}
  return{d,m,loc}}
 const same=(x,y)=>{if(!y)return false;const ks=Object.keys(x.d);return ks.length===Object.keys(y.d).length&&ks.every(k=>x.d[k]===y.d[k]&&x.m[k]===y.m[k])};
 return{merge,same,own,P,countWrite}})();
window.ARS_SYNC=SYNC;
const CLOUD=(function(){const CS=TGW&&TGW.isVersionAtLeast&&TGW.isVersionAtLeast('6.9')&&TGW.CloudStorage;if(!CS)return null;
 const CH=4000,LS=localStorage;
 // Потерянный callback не должен навсегда оставлять синхронизацию в состоянии busy.
 const call=(m,...a)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('CloudStorage timeout')),10000);
  try{CS[m](...a,(e,v)=>{clearTimeout(t);e?rej(e):res(v)})}catch(e){clearTimeout(t);rej(e)}});
 const getM=()=>SYNC.P(LS.getItem('ars-sync-m')||'{}')||{};
 let clock=+(LS.getItem('ars-sync-c')||0);
 const tick=()=>{clock=Math.max(Date.now(),clock+1,+(LS.getItem('ars-sync-c')||0)+1);LS.setItem('ars-sync-c',clock);return clock};
 const seenT=t=>{if(t>clock){clock=t;LS.setItem('ars-sync-c',clock)}};
 // снимок устройства; ключи без времени (прогресс до этой версии) получают время прошлой синхронизации
 const local=()=>{const d={},m0=getM(),m={},base=+(LS.getItem('ars-sync-t')||0)||1;
  for(let i=0;i<LS.length;i++){const k=LS.key(i);if(SYNC.own(k)){d[k]=LS.getItem(k);m[k]=Object.prototype.hasOwnProperty.call(m0,k)?m0[k]:base}}return{d,m}};
 // у каждого устройства свои ячейки (x<устройство><a|b><номер>), общий только указатель sp — он пишется одним setItem
 const DEV=LS.getItem('ars-sync-dev')||(()=>{const d=Math.random().toString(36).slice(2,8);LS.setItem('ars-sync-dev',d);return d})();
 // Снимок значений в памяти страницы; облако может обновить localStorage раньше перезагрузки интерфейса.
 const counted=Object.fromEntries(['ars-stats','ars-p2'].map(k=>[k,SYNC.P(LS.getItem(k)||'{}')]));
 const collectionBefore=Object.fromEntries(Object.keys(ARS_STATE.collections.kinds).map(k=>[k,SYNC.P(LS.getItem(k)||'null')]));
 const slotRead=async p=>{const keys=Array.from({length:p.n},(_,i)=>p.k+i);const parts=await call('getItems',keys);
  const o=JSON.parse(keys.map(k=>parts[k]||'').join(''));if(!o||!o.d||!o.m)throw new Error('bad slot');return{d:o.d,m:o.m}};
 async function read(){const h=await call('getItems',['sp','sp0','bn','bt']);
  if(h.sp){for(const raw of [h.sp,h.sp0]){const p=SYNC.P(raw||'');if(p&&p.k)try{return Object.assign(await slotRead(p),{raw,head:h.sp,fallback:h.sp0||''})}catch(e){}}
   throw new Error('CloudStorage snapshots unreadable')} // не затираем повреждённое облако пустым состоянием
  const n=+(h.bn||0),t=+(h.bt||0);if(!n)return null; // старый формат: один снимок со временем bt
  const keys=Array.from({length:n},(_,i)=>'b'+i);const parts=await call('getItems',keys);
  const d=JSON.parse(keys.map(k=>parts[k]||'').join('')),m={};for(const k in d)m[k]=t;return{d,m,raw:''}}
 // ASCII-куски по 4000 укладываются и в лимит символов, и в более строгий лимит байтов клиентов.
 async function write(x,r){const s=JSON.stringify({d:x.d,m:x.m}).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')),n=Math.ceil(s.length/CH)||1;
  const h=await call('getItems',['sp','sp0']);if((h.sp||'')!==(r&&r.head||r&&r.raw||''))return false;
  const pointers=[h.sp,h.sp0,r&&r.raw].map(v=>SYNC.P(v||'')).filter(p=>p&&p.k),prefix='x'+DEV;
  // Третий слот оставляет основную и запасную версии нетронутыми при обрыве записи.
  const ns=['a','b','c'].find(v=>!pointers.some(p=>p.k===prefix+v));if(!ns)return false;const k=prefix+ns;
  if(CS.getKeys&&CS.removeItems){let keys=await call('getKeys');const obsolete=keys.filter(key=>key.startsWith(prefix)&&/^[abc]\d+$/.test(key.slice(prefix.length))&&!pointers.some(p=>key.startsWith(p.k)&&/^\d+$/.test(key.slice(p.k.length))&&+key.slice(p.k.length)<p.n));
   if(obsolete.length){await call('removeItems',obsolete);keys=keys.filter(key=>!obsolete.includes(key))}
   const wanted=Array.from({length:n},(_,i)=>k+i).concat('sp','sp0');if(new Set([...keys,...wanted]).size>1024)throw new Error('CloudStorage quota exceeded')}
  const ptr=JSON.stringify({k,n,t:Date.now(),w:DEV+Math.random().toString(36).slice(2,6)});
  for(let i=0;i<n;i++)await call('setItem',k+i,s.slice(i*CH,(i+1)*CH));
  if(r&&r.raw)await call('setItem','sp0',r.raw);await call('setItem','sp',ptr);LS.setItem('ars-sync-slot',ns);
  // другое устройство могло переключить указатель почти одновременно: проверяем и при необходимости сливаем ещё раз
  await new Promise(res=>setTimeout(res,800+Math.random()*1200));const check=await call('getItems',['sp']);return check.sp===ptr}
 let busy=false,again=false,againShow=false,timer=null,failed=false,warned='',race=0,retries=0;const touched=new Set();
 async function sync(show){if(busy){again=true;againShow=againShow||!!show;return}busy=true;again=false;show=show||againShow;againShow=false;touched.clear();let loc=[];
  try{const r=await read(),l=local(),x=SYNC.merge(l,r||{d:{},m:{}});
   // чужие правки — на устройство, кроме ключей, которые поменялись прямо сейчас (их отправим следующим заходом)
   loc=x.loc.filter(k=>!touched.has(k));loc.forEach(k=>LS.setItem(k,x.d[k]));
   const m=Object.assign({},x.m),mNow=getM();touched.forEach(k=>{m[k]=mNow[k]||m[k]});LS.setItem('ars-sync-m',JSON.stringify(m));
   Object.values(x.m).forEach(seenT);
   if(!SYNC.same(x,r)&&!(await write(x,r))&&race++<3)again=true;else race=0;
   LS.setItem('ars-sync-t',Date.now());failed=false;retries=0;warned=''}
  catch(e){failed=true;const error=String(e&&e.message||e),kind=/quota|too many|storage.*full/i.test(error)?'quota':/snapshots unreadable/.test(error)?'corrupt':'';
   if(kind&&warned!==kind){warned=kind;toast(kind==='quota'?'Облако Telegram заполнено. Новый прогресс сохранён на этом устройстве, обмен временно остановлен.':'Не удалось прочитать облачный прогресс. Данные этого устройства сохранены; облако не перезаписано.')}}
  busy=false;if(touched.size)again=true;
  if(loc.length){if(typeof window.ARS_APPLY_PROGRESS==='function'){
    // The trainer reloads its absolute totals here. Count subsequent edits from these totals.
    for(const k of loc){
     if(k in collectionBefore)collectionBefore[k]=SYNC.P(LS.getItem(k)||'null');
     if(k in counted)counted[k]=SYNC.P(LS.getItem(k)||'{}');
    }
    window.ARS_APPLY_PROGRESS()}
   if(show)toast('☁️ Прогресс загружен из Telegram')}
  if(again){if(race){busy=true;setTimeout(()=>{busy=false;sync(show)},200)}else later()}
  else if(failed)later(Math.min(60000,5000*2**Math.min(retries++,4)))}
 function later(delay=2500){clearTimeout(timer);timer=setTimeout(()=>{timer=null;sync(false)},delay)}
 // любое сохранение прогресса: время правки + отправка в облако через 2,5 секунды
 const set0=store.set;store.set=(k,v,opt)=>{const prev=LS.getItem(k),bootstrap=!!(opt&&opt.bootstrap);
  if(k in collectionBefore){const all=ARS_STATE.collections.read(local()),t=tick();
   const next=ARS_STATE.collections.edit(k,v,collectionBefore[k],all,t,DEV);collectionBefore[k]=SYNC.P(JSON.stringify(next));
   if(Array.isArray(v)){v.splice(0,v.length,...next)}else if(v&&typeof v==='object'){for(const name of Object.keys(v))delete v[name];Object.assign(v,next)}else v=next;
   LS.setItem('ars-entries',JSON.stringify(all));const times=getM();times['ars-entries']=t;LS.setItem('ars-sync-m',JSON.stringify(times));if(busy)touched.add('ars-entries')}
  if(k in counted){SYNC.countWrite(k,v,counted[k],SYNC.P(prev),DEV);counted[k]=SYNC.P(JSON.stringify(v))}
  set0(k,v);if(SYNC.own(k)&&LS.getItem(k)!==prev){/* то же значение — не правка */const m=getM();
   // Создание начальных квестов на чистом устройстве — не новая покупка/награда.
   // Его метка ниже даже старого прогресса без времени, чтобы нулевой баланс не побеждал облако.
   if(bootstrap){if(!Object.prototype.hasOwnProperty.call(m,k))m[k]=prev===null?-1:(+(LS.getItem('ars-sync-t')||0)||1)}else m[k]=tick();
   LS.setItem('ars-sync-m',JSON.stringify(m));if(busy&&!bootstrap)touched.add(k);later()}};
 const flush=()=>{if(timer||again||failed){clearTimeout(timer);timer=null;sync(false)}};
 const onShow=()=>sync(true);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else onShow()});
 try{TGW.onEvent('activated',onShow);TGW.onEvent('deactivated',flush)}catch(e){}
 addEventListener('online',()=>sync(false));
 SYNC.store=store; // для автотестов синхронизации
 sync(true);
 return{push:()=>sync(false),sync}})();
