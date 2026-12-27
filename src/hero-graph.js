/* A small, deterministic learning example. No animation loop, storage or scoring. */
(function(){
 function model(value){
  const a=Math.max(-1,Math.min(1,Math.round(Number(value)||0)));
  const point=x=>({x,y:(x-a)**2-1,px:200+x*53.3333333333,py:170-((x-a)**2-1)*26});
  const points=Array.from({length:121},(_,i)=>point(-3+i/20));
  return{a,vertex:point(a),zeros:[a-1,a+1],path:points.map((p,i)=>(i?'L':'M')+p.px.toFixed(2)+','+p.py.toFixed(2)).join(' '),formula:a===0?'y = x² − 1':`y = (x ${a<0?'+':'−'} 1)² − 1`};
 }
 if(typeof module==='object'&&module.exports){module.exports={model};return}
 const host=document.getElementById('heroGraph');if(!host)return;
 const curve=host.querySelector('[data-curve]'),vertex=host.querySelector('[data-vertex]'),caption=document.getElementById('heroGraphCaption'),formula=document.getElementById('heroFormula'),value=document.getElementById('heroShift');
 const minus=host.querySelector('[data-shift="-1"]'),plus=host.querySelector('[data-shift="1"]'),reset=host.querySelector('[data-reset]');let a=0;
 function render(next){const m=model(next);a=m.a;curve.setAttribute('d',m.path);vertex.setAttribute('cx',m.vertex.px);vertex.setAttribute('cy',m.vertex.py);host.querySelectorAll('[data-root]').forEach((el,i)=>el.setAttribute('cx',200+m.zeros[i]*53.3333333333));formula.textContent=m.formula;value.textContent=String(a).replace('-','−');caption.textContent=`Вершина (${a}; −1). Нули: ${m.zeros.join(' и ')}.`;minus.disabled=a===-1;plus.disabled=a===1;reset.disabled=a===0;host.dataset.shift=String(a)}
 minus.onclick=()=>render(a-1);plus.onclick=()=>render(a+1);reset.onclick=()=>render(0);render(0);
})();
