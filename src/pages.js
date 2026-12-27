/* ---------- Страницы в Telegram: каждый пункт нижнего меню — отдельный экран ---------- */
(function(){const H=document.documentElement;if(!H.classList.contains('static'))return;
 const main=document.getElementById('top');if(!main)return;
 // какие блоки на какой странице; всё, что не перечислено, попадает на «Главную»
 const GROUPS={home:['intro','sections','features','ege','lab','world-faq','world-start'],trainer:['trainer'],formulas:['cards','formulas'],game:['game'],author:['author','signup']};
 const secs=[...main.children].filter(e=>e.tagName==='SECTION');
 secs.forEach(s=>{s.dataset.page=Object.keys(GROUPS).find(k=>GROUPS[k].includes(s.id))||'home'});
 const st=document.createElement('style');st.textContent='.static main>section.pg-off{display:none!important}.static .tabbar{justify-content:stretch;padding-left:2px;padding-right:2px}.static .tabbar a{flex:1 1 0;min-width:0;padding:4px 1px;font-size:10px;white-space:nowrap}.static #trainer .sec-head,.static #trainer>.wrap>h2{margin-top:0}';document.head.appendChild(st);
 const tb=document.querySelector('.tabbar');
 const home=tb&&tb.querySelector('a[href="#intro"]');if(home)home.innerHTML=arsIcon('home')+'Главная';
 const pageOf=el=>{const s=el&&el.closest&&el.closest('main>section');return s?s.dataset.page:null};
 const BB=window.Telegram&&Telegram.WebApp&&Telegram.WebApp.BackButton;
 let cur=null;
 function mark(a){if(!tb)return;tb.querySelectorAll('a').forEach(x=>x.classList.toggle('on',x===a))}
 function show(p,a){if(p!==cur){cur=p;document.documentElement.dataset.arsPage=p;window.dispatchEvent(new Event('ars-page'));secs.forEach(s=>s.classList.toggle('pg-off',s.dataset.page!==p));window.scrollTo(0,0);
   try{window.dispatchEvent(new Event('resize'))}catch(e){}
   if(typeof window.ARS_BBUPD==='function')window.ARS_BBUPD();else if(BB){try{p==='home'?BB.hide():BB.show()}catch(e){}}}
  if(tb)mark(a||[...tb.querySelectorAll('a')].find(x=>{const t=document.getElementById(x.getAttribute('href').slice(1));const ex=['tab-exam','tab-prog'].some(i=>{const e=document.getElementById(i);return e&&!e.hidden});return t&&pageOf(t)===p&&(!x.dataset.tabGo||x.dataset.tabGo==='num'&&!ex||x.dataset.tabGo==='exam'&&ex)&&getComputedStyle(x).display!=='none'})||null)}
 window.ARS_PAGE=show;window.ARS_MARK=()=>{if(cur)mark([...tb.querySelectorAll('a')].find(x=>{const t=document.getElementById(x.getAttribute('href').slice(1));const ex=['tab-exam','tab-prog'].some(i=>{const e=document.getElementById(i);return e&&!e.hidden});return t&&pageOf(t)===cur&&(!x.dataset.tabGo||x.dataset.tabGo==='num'&&!ex||x.dataset.tabGo==='exam'&&ex)&&getComputedStyle(x).display!=='none'})||null)};
 // любой переход к блоку из кода (scrollIntoView) сначала открывает его страницу
 const orig=Element.prototype.scrollIntoView;
 Element.prototype.scrollIntoView=function(o){const p=pageOf(this);if(p&&p!==cur){show(p);if(this.matches('main>section'))return}
  return orig.call(this,o)};
 document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
  const id=a.getAttribute('href').slice(1);
  if(id==='top'||id===''){e.preventDefault();show('home');window.scrollTo(0,0);return}
  const el=document.getElementById(id),p=pageOf(el);if(!p)return;
  e.preventDefault();const was=cur;show(p,tb&&tb.contains(a)?a:null);
  if(was===p||!el.matches('main>section')||id==='lab'||id==='sections'||id==='ege')orig.call(el,{block:'start'})});
 window.ARS_CUR=()=>cur; // «Назад» обрабатывает tg.js (один обработчик)
 if(BB&&typeof window.ARS_BBUPD!=='function'){try{BB.onClick(()=>show('home'))}catch(e){}}
 const t0=location.hash&&document.getElementById(location.hash.slice(1));
 show(pageOf(t0)||'home');
})();
