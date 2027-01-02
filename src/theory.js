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
 const groups=[['full','Полная теория'],['konspekt','Краткие конспекты'],['spravka','Справочники']];
 const files=groups.map(([kind,name])=>({name,items:group(kind)})).filter(g=>g.items.length);
 if(!files.length){box.hidden=true;return}
 const card=t=>`<button type="button" class="thcard" data-theory="${esc(t.file)}"><span class="thn${t.n?'':' all'}">${t.n?t.ns.join('·'):'Все'}</span><span class="tht"><b>${esc(t.title)}</b><small>${pg(t.pages)} · PDF</small></span>${TH_ICO}</button>`;
 box.innerHTML=`<details class="library" id="pdfLibrary"><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h6"/></svg><span><b>Теория и шпаргалки</b><small id="pdfCount" aria-live="polite"></small></span><i aria-hidden="true"></i></summary>${files.map(g=>`<div class="thsection"><h3>${g.name}</h3><div class="thgrid">${g.items.map(card).join('')}</div></div>`).join('')}<button type="button" class="linkbtn" id="pdfClose">Свернуть материалы ↑</button></details>`;
 const search=$('fsearch'),panel=$('pdfLibrary'),count=$('pdfCount'),all=files.flatMap(g=>g.items);
 const rows=Array.from(panel.querySelectorAll('.thcard'),(el,i)=>{
  const t=all[i],label=el.querySelector('small');
  return {el,t,label,defaultLabel:label.textContent,topics:(t.topics||[]).flatMap((page,index)=>page.map(name=>({name,index,hay:fNorm(name)})))};
 });
 function filter(){
  const raw=fNorm(search.value.trim());
  const num=/^(?:(?:задание|номер)\s*)?№?\s*(\d{1,2})(?:\s+|$)/.exec(raw);
  const words=num?raw.slice(num[0].length).trim():raw;
  const stems=words.split(/[^а-яa-z0-9]+/).filter(Boolean).map(fStem);
  const matches=hay=>stems.length&&stems.every(stem=>hay.split(/[^а-яa-z0-9]+/).some(w=>w.startsWith(stem)));
  let found=0,exact=false;
  for(const {el,t,label,defaultLabel,topics} of rows){
   const match=words&&(topics.find(h=>h.hay===words)||topics.find(h=>matches(h.hay)));
   const visible=(!num||t.ns.includes(Number(num[1])))&&(!words||match||matches(fNorm(t.title)));
   el.hidden=!visible;
   if(!visible)continue;
   found++;
   if(match&&match.hay===words)exact=true;
   label.textContent=match?`${match.name} · стр. ${match.index+1}`:defaultLabel;
   el.classList.toggle('has-page',!!match);
  }
  for(const group of panel.querySelectorAll('.thsection'))group.hidden=!group.querySelector('.thcard:not([hidden])');
  box.hidden=!found;
  count.textContent=raw?`Найдено PDF · ${found}`:`${found} PDF · по номерам и темам`;
  if(raw)panel.open=!!num||exact||(found>0&&found<=6);
  else panel.open=false;
  $('fgroups').hidden=!!num&&found>0;
 }
 search.addEventListener('input',filter);
 $('pdfClose').addEventListener('click',()=>{
  panel.open=false;panel.querySelector('summary').focus({preventScroll:true});
  search.scrollIntoView({block:'center'});
 });
 filter();
})();
