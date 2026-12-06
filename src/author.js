/* =================== ОБ АВТОРЕ: раздел-реклама занятий (данные — author.json) =================== */
function renderAuthor(){const box=$('authorBox');if(!box||!TGM)return;const A=AUTH,R=(A.results||[]).filter(r=>r&&r.big),S=A.stories||[],T=A.trial||{};
 const hl=esc(A.headline||'').replace(/(ЕГЭ.*)$/,'<mark>$1</mark>');
 const pm=/^(.*?)(\d[\d–\-+ ]*\+?)\s*(баллов)?$/.exec(A.promise||'');
 box.innerHTML=`<div class="au">
 <div class="au-hero"><div class="au-txt"><div class="eyebrow">Автор тренажёра</div><h2>${hl}</h2>
  ${pm?`<div class="au-hand">${esc(pm[1].trim())} ↘</div><div class="au-big">${esc(pm[2].trim())}</div><div class="au-bigs">${esc(pm[3]||'')}</div>`:A.promise?`<p class="au-promise">${esc(A.promise)}</p>`:''}
  <p class="au-bio"><b>${esc(A.name)}</b> — ${esc((A.bio||A.role).replace(/^./,c=>c.toLowerCase()))}</p>
  <div class="au-cta"><button class="btn red" type="button" data-author>${esc(A.cta)}</button>${GAME_CFG.channel?`<button class="btn ghost" type="button" data-chan>Канал @${esc(GAME_CFG.channel)}</button>`:''}</div></div>
  ${A.photo?`<div class="au-photo"><img src="${esc(A.photo)}" alt="${esc(A.name)}" loading="lazy"><span class="au-free">Пробный урок<b>бесплатно</b></span></div>`:''}</div>
 ${R.length?`<div class="au-stats">${R.map((r,i)=>`<div class="${i===2?'y':''}"><b>${esc(r.big)}</b><span>${esc(r.text)}</span></div>`).join('')}</div>`:''}
 ${S.length?`<h3 class="au-h">Результаты <mark>моих учеников</mark></h3><div class="au-stories">${S.map(s=>`<article class="au-st"><div class="au-hand sm">${esc(s.name)}</div>
  <div class="au-ft">${s.from!==''&&s.from!=null?`<s>${esc(s.from)}</s><i>→</i>`:''}<b>${esc(s.to)}</b><em>баллов</em></div><div class="au-time">${esc(s.time||'')}</div>
  ${s.quote?`<blockquote>${esc(s.quote)}${s.by?`<cite>— ${esc(s.by)}</cite>`:''}</blockquote>`:''}${s.note?`<p>${esc(s.note)}</p>`:''}</article>`).join('')}</div>`:''}
 <div class="au-cols">${(A.week||[]).length?`<div class="au-card"><h3>Как проходят <mark>занятия</mark></h3><ol>${A.week.map(w=>`<li>${esc(w)}</li>`).join('')}</ol></div>`:''}
  ${T.title?`<div class="au-card au-trial"><h3>${esc(T.title)}</h3><div class="au-hand sm">На пробном занятии мы:</div><ol>${(T.points||[]).map(w=>`<li>${esc(w)}</li>`).join('')}</ol>${T.gift?`<p class="au-gift">🎁 ${esc(T.gift)}</p>`:''}
   <button class="au-start" type="button" data-author>Напиши в лс <b>«${esc(A.message.length<20?A.message:'СТАРТ')}»</b></button></div>`:''}</div>
 ${(A.formats||[]).length?`<h3 class="au-h">Форматы занятий</h3><div class="au-formats">${A.formats.map(f=>`<div class="au-fm${f.best?' best':''}">${f.best?'<span class="au-rec">РЕКОМЕНДУЮ</span>':''}<b>${esc(f.name)}</b><span>${esc(f.who||'')}</span><div class="au-price">${esc(f.price||'')}</div><small>${esc(f.month||'')}</small>${f.plus?`<small>${esc(f.plus)}</small>`:''}</div>`).join('')}</div>`:''}
 ${A.friend?`<p class="au-friend">🤝 ${esc(A.friend)}</p>`:''}</div>`;
 bindAuthor(box)}
if(TGM)renderAuthor();
