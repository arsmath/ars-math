/* =================== КОНСПЕКТЫ И СПРАВОЧНИКИ PDF =================== */
/* Списки собирают theory/make.js (конспекты, index.json) и theory/restyle.py (справочные, spravka.json),
   build.py кладёт оба в window.ARS_THEORY. Кнопки у номера появляются, только если для него есть файл. */
const TH_L=()=>window.ARS_THEORY||[];
const theoryOf=(n,kind)=>TH_L().find(t=>t.n===n&&(t.kind||'konspekt')===kind)||null;
const TH_ICO='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>';
function theoryBtn(n){const k=theoryOf(n,'konspekt'),f=theoryOf(n,'full'),s=theoryOf(n,'spravka');if(!k&&!f&&!s)return'';
 return`<div class="thbtns">${f?`<button class="btn ghost sm thbtn" type="button" data-theory="${esc(f.file)}">${TH_ICO}Полная теория</button>`:''}${k?`<button class="btn ghost sm thbtn" type="button" data-theory="${esc(k.file)}">${TH_ICO}${f?'Кратко':'Конспект'}</button>`:''}${s?`<button class="btn ghost sm thbtn" type="button" data-theory="${esc(s.file)}">${TH_ICO}Справочник</button>`:''}</div>`}
function theoryGet(file){if(!/^[a-z0-9-]+\.pdf$/.test(file))return;const entry=window.ARS_THEORY.find(item=>item.file===file);
 if(!entry)return;
 const target=new URL('theory/'+file,location.href);
 if(entry.version)target.searchParams.set('v',entry.version);
 const url=target.href;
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
 const K=group('konspekt'),F=group('full'),S=group('spravka');if(!K.length&&!F.length&&!S.length){box.hidden=true;return}
 box.innerHTML=(F.length?`<div class="thhead"><h3>Полная теория</h3><span class="muted">Подробно: все правила с примерами, разборы всех типов задач.</span></div><div class="thgrid">${F.map(t=>card(t,false)).join('')}</div><div style="height:22px"></div>`:'')+(K.length?`<div class="thhead"><h3>Краткие конспекты</h3><span class="muted">Главное по номеру, разборы и задачи для самопроверки. Можно распечатать.</span></div><div class="thgrid">${K.map(t=>card(t,false)).join('')}</div>`:'')
  +(S.length?`<div class="thhead"${K.length?' style="margin-top:22px"':''}><h3>Справочные материалы</h3><span class="muted">Все формулы и чертежи к номеру. Удобно держать под рукой.</span></div><div class="thgrid sm">${S.map(t=>card(t,1)).join('')}</div>`:'')})();
