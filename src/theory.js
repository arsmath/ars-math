/* =================== КОНСПЕКТЫ PDF =================== */
/* Список собирает theory/make.js (public/theory/index.json), build.py кладёт его в window.ARS_THEORY.
   Кнопка «Теория, PDF» появляется у номера, только если для него есть конспект. */
function theoryOf(n){return(window.ARS_THEORY||[]).find(t=>t.n===n)||null}
const TH_ICO='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>';
function theoryBtn(n){return theoryOf(n)?`<button class="btn ghost sm thbtn" type="button" data-theory="${n}">${TH_ICO}Теория, PDF</button>`:''}
function theoryGet(n){const t=theoryOf(n);if(!t)return;const url=new URL('theory/'+t.file,location.href).href;
 if(TGW){ // в Телеграме: родное окно «Сохранить файл» (Telegram 8.0+), иначе открываем PDF в браузере
  let done=false;try{if(TGW.isVersionAtLeast('8.0')&&TGW.downloadFile){TGW.downloadFile({url,file_name:t.file});done=true}}catch(e){}
  if(!done)TGW.openLink(url);return}
 const a=document.createElement('a');a.href=url;a.download=t.file;document.body.appendChild(a);a.click();a.remove();toast('Конспект скачивается')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-theory]');if(b){e.preventDefault();theoryGet(+b.dataset.theory)}});
// раздел «Конспекты по заданиям» над формулами
(function(){const box=$('theoryList'),L=(window.ARS_THEORY||[]).slice().sort((a,b)=>a.n-b.n);if(!box)return;if(!L.length){box.hidden=true;return}
 const pg=k=>k+' '+(k%10===1&&k%100!==11?'страница':k%10>=2&&k%10<=4&&(k%100<10||k%100>=20)?'страницы':'страниц');
 box.innerHTML=`<div class="thhead"><h3>Конспекты по заданиям</h3><span class="muted">Теория, разборы и задачи для самопроверки. Можно распечатать.</span></div>
 <div class="thgrid">${L.map(t=>`<button type="button" class="thcard" data-theory="${t.n}"><span class="thn">${t.n}</span><span class="tht"><b>${esc(t.title)}</b><small>${pg(t.pages)} · PDF</small></span>${TH_ICO}</button>`).join('')}</div>
 ${L.length<20?'<p class="muted thsoon">Конспекты к остальным номерам скоро появятся.</p>':''}`})();
