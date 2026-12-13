/* =================== TELEGRAM MINI APP · СТАТИЧЕСКАЯ ВЕРСИЯ =================== */
/* Сборка docs/ (python3 build.py) кладёт в страницу window.ARS_TG={bot:'имя_бота'}.
   Тогда сайт работает без сервера: всё бесплатно, без входа, оплаты и пушей,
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
if(TGM){const html=document.documentElement;html.classList.add('static'); // PRO здесь покупается за сигмы в «Наградах»
 {const g=document.getElementById('pwGo');if(g){g.href='#game';g.textContent='PRO за сигмы Σ'}}
 {const f=document.querySelector('footer .wrap>span');if(f)f.firstChild.textContent='© 2026 Arsinus · тренажёр ЕГЭ по профильной математике'}
 // параметр запуска из ссылки t.me/бот?startapp=… превращаем в обычный адрес сайта до старта тренажёра
 let sp=new URLSearchParams(location.search).get('tgWebAppStartParam');
 try{if(!sp&&TGW&&TGW.initDataUnsafe)sp=TGW.initDataUnsafe.start_param}catch(e){}
 window.ARS_START=sp||'';
 if(sp){let h='';if(sp[0]==='d'&&sp.length>1){try{h='#duel='+unb64u(sp.slice(1)).replace(/^(\d+\.\d\.\d+\.?)(.*)$/,(a,b,c)=>b+encodeURIComponent(c))}catch(e){}}
  else if(sp==='quiz')h='#quiz';else if(sp==='trainer')h='#trainer';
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
  // на компьютере — кнопка «во весь экран» (Bot API 8.0)
  if(/tdesktop|macos|weba|webk|unigram/.test(TGW.platform)&&TGW.requestFullscreen&&TGW.isVersionAtLeast('8.0')){
   const fb=document.createElement('button');fb.type='button';fb.className='themebtn';fb.id='fsBtn';fb.setAttribute('aria-label','Во весь экран');fb.title='Во весь экран';
   const ico=()=>{fb.textContent=TGW.isFullscreen?'🗗':'⛶';fb.title=TGW.isFullscreen?'Выйти из полного экрана':'Во весь экран'};ico();
   fb.onclick=()=>{try{TGW.isFullscreen?TGW.exitFullscreen():TGW.requestFullscreen()}catch(e){}};
   $('theme').before(fb);TGW.onEvent('fullscreenChanged',ico);
   TGW.onEvent('fullscreenFailed',e=>toast(e&&e.error==='UNSUPPORTED'?'Обнови Telegram, чтобы открыть во весь экран':'Не получилось открыть во весь экран'))}
  // «Назад» — один обработчик на всё приложение (B19, B20): открытое окно → закрыть; другой раздел → на главную; главная → наверх
  const BB=TGW.BackButton;const open=()=>document.querySelector('.shm,.modal:not([hidden])');
  const page=()=>typeof window.ARS_CUR==='function'?window.ARS_CUR():null;
  const upd=window.ARS_BBUPD=()=>{try{const pg=page();(open()||(pg&&pg!=='home')||scrollY>500)?BB.show():BB.hide()}catch(e){}};
  BB.onClick(()=>{const m=open(),pg=page();if(m){if(m.classList.contains('shm'))m.parentNode.removeChild(m);else m.hidden=true}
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
/* ---- прогресс на всех устройствах: облачное хранилище Telegram (бесплатно, без сервера) ----
   Все ключи ars-* собираются в один снимок, режутся на куски по 4000 символов и кладутся в CloudStorage бота.
   При запуске: в облаке свежее — забираем и перезагружаемся; у нас свежее — отправляем. */
const CLOUD=(function(){const CS=TGW&&TGW.isVersionAtLeast&&TGW.isVersionAtLeast('6.9')&&TGW.CloudStorage;if(!CS)return null;
 const SKIP=['ars-sync-t','ars-install-hide'],CH=4000;
 const call=(m,...a)=>new Promise((res,rej)=>{try{CS[m](...a,(e,v)=>e?rej(e):res(v))}catch(e){rej(e)}});
 const snap=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('ars-')&&!SKIP.includes(k))o[k]=localStorage.getItem(k)}return JSON.stringify(o)};
 const lt=()=>+(localStorage.getItem('ars-sync-t')||0);
 let busy=false,dirty=false,timer=null,ready=false; // ready — облако уже ответило
 async function push(){if(busy||!ready){dirty=true;return}busy=true;
  try{const t=Date.now(),s=snap(),n=Math.ceil(s.length/CH)||1;
   for(let i=0;i<n;i++)await call('setItem','b'+i,s.slice(i*CH,(i+1)*CH));
   await call('setItem','bn',String(n));await call('setItem','bt',String(t));localStorage.setItem('ars-sync-t',t)}
  catch(e){}busy=false;if(dirty){dirty=false;later()}}
 function later(){if(!ready)return;clearTimeout(timer);timer=setTimeout(push,2500)}
 async function pull(){try{const m=await call('getItems',['bn','bt']);const n=+(m.bn||0),t=+(m.bt||0);
   if(n&&t>lt()){const keys=Array.from({length:n},(_,i)=>'b'+i);const parts=await call('getItems',keys);const o=JSON.parse(keys.map(k=>parts[k]||'').join(''));
    // в облаке свежее: заменяем локальный прогресс и перезапускаем страницу
    const old=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('ars-')&&!SKIP.includes(k))old.push(k)}old.forEach(k=>localStorage.removeItem(k));
    Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));localStorage.setItem('ars-sync-t',t);sessionStorage.setItem('ars-synced','1');location.reload();return}
   ready=true;if(!n||lt()>t||dirty){dirty=false;push()}}catch(e){ready=true}}
 // любое сохранение прогресса → отправка в облако через 2,5 секунды
 const set0=store.set;store.set=(k,v)=>{set0(k,v);if(ready&&k.startsWith('ars-')&&!SKIP.includes(k)){localStorage.setItem('ars-sync-t',Date.now());later()}else if(!ready)dirty=true};
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&timer){clearTimeout(timer);push()}});
 pull();if(sessionStorage.getItem('ars-synced')){sessionStorage.removeItem('ars-synced');setTimeout(()=>toast('☁️ Прогресс загружен из Telegram'),1200)}
 return{push}})();
