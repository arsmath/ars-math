import {LiquidGlass} from '@ybouane/liquidglass';
const active=new Map(),pending=new Set();let scheduled=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 760px), (pointer: coarse)');
const visible=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight};
async function update(){
 scheduled=false;
 const disabled=mobile.matches||reduced.matches||document.documentElement.dataset.effects==='off'||!!navigator.connection?.saveData;
 const candidates=disabled?[]:[...document.querySelectorAll('.launch-actions,.glass-dock,.task .tools,.tfoot')].filter(visible).slice(0,4);
 for(const [el,instance] of active)if(!candidates.includes(el)||!el.isConnected||document.hidden){instance.destroy();active.delete(el);delete el.dataset.glassLive;}
 if(document.hidden)return;
 for(const root of candidates){
  if(active.has(root)||pending.has(root))continue;
  const buttons=[...root.children].filter(x=>x.matches('.btn,nav.tabbar'));if(!buttons.length)continue;
  pending.add(root);
  try{
   const instance=await LiquidGlass.init({root,glassElements:buttons,defaults:{button:true,floating:false,cornerRadius:18,zRadius:14,blurAmount:.15,refraction:.12,chromAberration:.01,edgeHighlight:.08,specular:.025,shadowOpacity:.06,fresnel:.12}});
   if(!root.isConnected||!visible(root)||document.hidden||mobile.matches||reduced.matches||document.documentElement.dataset.effects==='off'||navigator.connection?.saveData)instance.destroy();else{active.set(root,instance);root.dataset.glassLive='true'}
  }catch{root.dataset.glassFallback='true'}finally{pending.delete(root)}
 }
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);addEventListener('ars-page',schedule);addEventListener('ars-effects',schedule);document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',schedule);
document.addEventListener('click',()=>setTimeout(schedule,80));
const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='childList'&&[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('.task,.tools')||n.querySelector?.('.task')))))schedule()});observer.observe(document.querySelector('main'),{childList:true,subtree:true});
addEventListener('ars-glass-refresh',()=>{for(const instance of active.values())instance.markChanged();schedule()});document.fonts.ready.then(schedule);
window.addEventListener('pageshow',schedule);
window.addEventListener('pagehide',event=>{if(!event.persisted)observer.disconnect();for(const [root,instance] of active){instance.destroy();delete root.dataset.glassLive}active.clear()});
