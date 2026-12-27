// Separate from the application bundle so a parse failure leaves a recovery action.
(function(){
 const launch=location.href;
 window.addEventListener('DOMContentLoaded',function(){
  setTimeout(function(){
   if(window.arsStarted)return;
   const box=document.createElement('div'),button=document.createElement('button');
   box.style.cssText='position:fixed;inset:auto 12px 14vh;z-index:2147483646;background:#0c3043;color:white;padding:16px;border-radius:16px;text-align:center';
   box.setAttribute('role','alert');
   box.textContent='Тренажёр не загрузился. ';
   button.type='button';button.textContent='Обновить приложение';
   button.style.cssText='background:#99f5da;color:#092332;padding:12px;border:0;border-radius:10px;font:inherit';
   button.onclick=function(){
    const next=new URL(launch);
    next.searchParams.set('refresh',Date.now().toString());
    location.replace(next.href);
   };
   box.appendChild(button);document.body.appendChild(box);
  },4500);
 });
})();
