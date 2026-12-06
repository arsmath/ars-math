/* =================== ОБ АВТОРЕ: раздел о занятиях (данные — author.json, только публичная информация) =================== */
function renderAuthor(){const box=$('authorBox');if(!box||!TGM)return;const A=AUTH,R=(A.results||[]).filter(r=>r&&r.big),S=A.stories||[],T=A.trial||{};
 box.innerHTML=`<div class="au">
 <div class="au-top">
  <div class="au-intro"><p class="au-eye">Автор тренажёра</p><h2 class="au-title">${esc(A.title||A.name)}</h2>${A.lead?`<p class="au-lead">${esc(A.lead)}</p>`:''}
   ${R.length?`<dl class="au-stats">${R.map(r=>`<div><dt>${esc(r.big)}</dt><dd>${esc(r.text)}</dd></div>`).join('')}</dl>`:''}</div>
  ${A.photo?`<figure class="au-photo"><img src="${esc(A.photo)}" alt="${esc(A.name)}" loading="lazy" style="object-position:${esc(A.photoFocus||'50% 30%')}"><figcaption><b>${esc(A.name)}</b><span>${esc(A.role)}</span></figcaption></figure>`:''}
 </div>
 ${S.length?`<section class="au-sec"><p class="au-eye">Результаты учеников</p><ul class="au-res">${S.map(s=>`<li><div class="au-score">${s.from!=null&&s.from!==''?`<span>${esc(s.from)}</span><i aria-hidden="true">→</i>`:''}<b>${esc(s.to)}</b></div>
  <div class="au-who"><b>${esc(s.name)}</b>${s.time?`<small>${esc(s.time)} подготовки</small>`:''}<p>${esc(s.text||'')}</p></div></li>`).join('')}</ul></section>`:''}
 ${A.how?`<section class="au-sec au-how"><p class="au-eye">Как занимаемся</p><p>${esc(A.how)}</p>${A.price?`<p class="au-price">${esc(A.price)}</p>`:''}</section>`:''}
 <section class="au-cta"><p class="au-eye">Пробное занятие</p>${T.title?`<h3>${esc(T.title)}</h3>`:''}${T.text?`<p>${esc(T.text)}</p>`:''}
  <div class="au-acts"><button class="au-btn" type="button" data-author>${esc(A.cta)}<span aria-hidden="true">→</span></button></div>
  ${A.friend?`<p class="au-small">${esc(A.friend)}</p>`:''}${GAME_CFG.channel?`<p class="au-small">Канал <button class="au-link" type="button" data-chan>@${esc(GAME_CFG.channel)}</button>${A.channelNote?': '+esc(A.channelNote.replace(/^./,c=>c.toLowerCase()))+'.':''}</p>`:''}
 </section></div>`;
 bindAuthor(box)}
if(TGM)renderAuthor();
