/* Motion is bundled locally; study content remains visible without animation. */
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver' in window&&!navigator.connection?.saveData){
  const arrival=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting){
    e.target.classList.add('is-arriving');
    arrival.unobserve(e.target);
   }
  },{threshold:.1});
  document.querySelectorAll('.feat>a,.ray-finish').forEach(el=>arrival.observe(el));
 }
 let running=null,runningTarget=null;
 document.addEventListener('click',event=>{
  const control=event.target.closest('a[href^="#"],#ttabs button,#labTabs button');
  if(!control||document.documentElement.dataset.effects==='off'||reduced.matches||navigator.connection?.saveData||!window.Motion)return;
  requestAnimationFrame(()=>{
   const page=typeof window.ARS_CUR==='function'?window.ARS_CUR():null;
   const target=control.closest('#ttabs')?document.querySelector('#trainer .thead h2'):page?document.querySelector('main>section[data-page="'+page+'"] h2,main>section[data-page="'+page+'"] h1'):null;
   if(!target||target.getBoundingClientRect().height===0)return;
   if(running)running.stop();
   runningTarget=target;running=Motion.animate(target,{opacity:[.88,1],y:[7,0]},{duration:.24,ease:[.22,1,.36,1]});
  });
 });
 function stop(){if(running)running.stop();if(runningTarget){runningTarget.style.removeProperty('opacity');runningTarget.style.removeProperty('transform')}}
 reduced.addEventListener?.('change',()=>{if(reduced.matches)stop()});addEventListener('ars-effects',()=>{if(document.documentElement.dataset.effects==='off')stop()});
})();
