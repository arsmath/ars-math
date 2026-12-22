/* Окна внутри страницы: работают и там, где Telegram не показывает confirm/prompt. */
function arsDialog(message, text, accept='Продолжить'){
 return new Promise(resolve=>{
  const prev=document.activeElement,m=document.createElement('div'),box=document.createElement('div');
  m.className='shm ars-dialog';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label',text==null?'Подтверждение':'Копирование ссылки');
  box.className='shbox';const p=document.createElement('p');p.textContent=message;box.appendChild(p);
  let input;if(text!=null){input=document.createElement('textarea');input.value=text;input.readOnly=true;input.rows=5;input.setAttribute('aria-label','Текст для копирования');box.appendChild(input)}
  const actions=document.createElement('div');actions.className='ctas';box.appendChild(actions);
  const cancel=document.createElement('button');cancel.type='button';cancel.className='btn ghost';cancel.textContent=text==null?'Продолжить решать':'Закрыть';actions.appendChild(cancel);
  const yes=text==null?document.createElement('button'):null;
  if(yes){yes.type='button';yes.className='btn red';yes.textContent=accept;actions.appendChild(yes)}
  let closed=false;
  const finish=value=>{if(closed)return;closed=true;document.removeEventListener('keydown',key,true);m.remove();if(prev&&prev.isConnected)prev.focus({preventScroll:true});resolve(value)};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(false)}
   else if(e.key==='Tab'){const items=input?[input,cancel]:[cancel,yes],i=items.indexOf(document.activeElement);e.preventDefault();items[(i+(e.shiftKey?-1:1)+items.length)%items.length].focus()}};
  cancel.onclick=()=>finish(false);if(yes)yes.onclick=()=>finish(true);
  m.onclick=e=>{if(e.target===m)finish(false)};
  m.addEventListener('ars:close',e=>{e.preventDefault();finish(false)});
  m.appendChild(box);document.body.appendChild(m);document.addEventListener('keydown',key,true);
  if(input){input.focus();input.select()}else cancel.focus();
 })}
const arsConfirm=(message,accept)=>arsDialog(message,null,accept);
const arsCopyFallback=(message,text)=>arsDialog(message,text);
