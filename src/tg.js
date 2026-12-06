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
  if(m)p='d'+b64u(decodeURIComponent(m[1]));else if(u.searchParams.has('quiz'))p='quiz';else if(/#trainer/.test(u.hash))p='trainer'}catch(e){}
 return'https://t.me/'+TGM.bot+'?startapp='+p}
/* отправить ссылку в чат Телеграма; false — если мы не в Телеграме */
function tgShare(text,url){if(!TGW)return false;
 TGW.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(shareUrl(url))+'&text='+encodeURIComponent(text));return true}
if(TGM){const html=document.documentElement;html.classList.add('static');DEMO_PRO=true; // в этой версии всё открыто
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
  // «Назад»: закрыть открытое окно, иначе вернуться наверх
  const BB=TGW.BackButton;const open=()=>document.querySelector('.shm,.modal:not([hidden])');
  const upd=()=>{try{(open()||scrollY>500)?BB.show():BB.hide()}catch(e){}};
  BB.onClick(()=>{const m=open();if(m){if(m.classList.contains('shm'))m.remove();else m.hidden=true}else scrollTo({top:0,behavior:reduce?'auto':'smooth'});setTimeout(upd,350)});
  addEventListener('scroll',()=>{clearTimeout(upd.t);upd.t=setTimeout(upd,120)},{passive:true});
  new MutationObserver(upd).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  // внешние ссылки — через Телеграм, а не внутри мини-приложения
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="http"]');if(!a||a.hasAttribute('download'))return;
   const u=a.href;if(new URL(u).origin===location.origin)return;e.preventDefault();
   if(/^https:\/\/t\.me\//.test(u))TGW.openTelegramLink(u);else TGW.openLink(u)},true);
  // лёгкая вибрация на верный/неверный ответ
  window.ARS_HAPTIC=ok=>{try{TGW.HapticFeedback.notificationOccurred(ok?'success':'error')}catch(e){}}}}
