/* =================== КОНСПЕКТЫ И СПРАВОЧНИКИ PDF =================== */
/* Списки собирают theory/make.js (конспекты, index.json) и theory/restyle.py (справочные, spravka.json),
   build.py кладёт оба в window.ARS_THEORY. Кнопки у номера появляются, только если для него есть файл. */
const TH_L=()=>window.ARS_THEORY||[];
const theoryOf=(n,kind)=>TH_L().find(t=>t.n===n&&(t.kind||'konspekt')===kind)||null;
const TH_ICO='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>';
function theoryBtn(n){const k=theoryOf(n,'konspekt'),s=theoryOf(n,'spravka');if(!k&&!s)return'';
 return`<div class="thbtns">${k?`<button class="btn ghost sm thbtn" type="button" data-theory="${esc(k.file)}">${TH_ICO}Конспект</button>`:''}${s?`<button class="btn ghost sm thbtn" type="button" data-theory="${esc(s.file)}">${TH_ICO}Справочник</button>`:''}</div>`}
function theoryGet(file){if(!/^[a-z0-9-]+\.pdf$/.test(file))return;const url=new URL('theory/'+file,location.href).href;
 if(TGW){ // в Телеграме: родное окно «Сохранить файл» (Telegram 8.0+), иначе открываем PDF в браузере
  let done=false;try{if(TGW.isVersionAtLeast('8.0')&&TGW.downloadFile){TGW.downloadFile({url,file_name:file});done=true}}catch(e){}
  if(!done)TGW.openLink(url);return}
 const a=document.createElement('a');a.href=url;a.download=file;document.body.appendChild(a);a.click();a.remove();toast('Файл скачивается')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-theory]');if(b){e.preventDefault();theoryGet(b.dataset.theory)}});
// раздел над формулами: конспекты и справочные материалы
(function(){const box=$('theoryList');if(!box)return;
 const pg=k=>k+' '+(k%10===1&&k%100!==11?'страница':k%10>=2&&k%10<=4&&(k%100<10||k%100>=20)?'страницы':'страниц');
 const group=kind=>{const seen={},L=[];TH_L().filter(t=>(t.kind||'konspekt')===kind).sort((a,b)=>(a.n||99)-(b.n||99)).forEach(t=>{if(seen[t.file])seen[t.file].ns.push(t.n);else L.push(seen[t.file]=Object.assign({ns:[t.n]},t))});return L};
 const card=(t,sm)=>`<button type="button" class="thcard${sm?' sm':''}" data-theory="${esc(t.file)}"><span class="thn${t.n?'':' all'}">${t.n?t.ns.join('·'):'Все'}</span><span class="tht"><b>${esc(t.title)}</b><small>${pg(t.pages)} · PDF</small></span>${TH_ICO}</button>`;
 const K=group('konspekt'),S=group('spravka');if(!K.length&&!S.length){box.hidden=true;return}
 box.innerHTML=(K.length?`<div class="thhead"><h3>Конспекты</h3><span class="muted">Теория, разборы и задачи для самопроверки. Можно распечатать.</span></div><div class="thgrid">${K.map(card).join('')}</div>`:'')
  +(S.length?`<div class="thhead"${K.length?' style="margin-top:22px"':''}><h3>Справочные материалы</h3><span class="muted">Все формулы и чертежи к номеру. Удобно держать под рукой.</span></div><div class="thgrid sm">${S.map(t=>card(t,1)).join('')}</div>`:'')})();
