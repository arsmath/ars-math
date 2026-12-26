/* Motion is bundled locally; study content remains visible without animation. */
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let running=null;
 document.addEventListener('click',event=>{
  const control=event.target.closest('a[href^="#"],#ttabs button,#labTabs button');
  if(!control||reduced.matches||navigator.connection?.saveData||!window.Motion)return;
  requestAnimationFrame(()=>{
   const page=typeof window.ARS_CUR==='function'?window.ARS_CUR():null;
   const target=control.closest('#ttabs')?document.querySelector('#trainer .thead h2'):page?document.querySelector('main>section[data-page="'+page+'"] h2,main>section[data-page="'+page+'"] h1'):null;
   if(!target||target.getBoundingClientRect().height===0)return;
   if(running)running.stop();
   running=Motion.animate(target,{opacity:[.88,1],y:[7,0]},{duration:.24,ease:[.22,1,.36,1]});
  });
 });
 reduced.addEventListener('change',()=>{if(reduced.matches&&running)running.stop()});
})();
