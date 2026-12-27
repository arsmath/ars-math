// Arsinus. The same geometry is used on the interactive mark and exported posters.
function drawArsinus(ctx,x,y,size,angle=0,light=false){
 ctx.save();ctx.translate(x,y);ctx.scale(size/320,size/320);
 const sine=Math.sin(angle),cos=Math.cos(angle);
 const a=new Path2D('M-110 104 L-19 -100 Q0 -139 19 -100 L110 104');
 const wave=new Path2D('M-140 48 C-70 -79 -34 150 84 1');
 ctx.lineCap='round';ctx.lineJoin='round';
 function layer(path,width,offset,palette){
  ctx.lineWidth=width;
  const g=ctx.createLinearGradient(-115,102,93,-96);
  palette.forEach((v,i)=>g.addColorStop(i/(palette.length-1),v));
  for(let i=18;i>=0;i--){
   ctx.save();ctx.translate((offset+9-i)*sine, i*.38);ctx.scale(cos,1);
   ctx.strokeStyle=i===0?g:i<3?'#a2ffe4':i<10?'#117e85':'#0a445e';ctx.stroke(path);ctx.restore();
  }
 }
 const arch=()=>layer(a,46,0,['#04a49b','#8cf9cc','#e2ffbc','#25c5bd','#00718a']);
 const bar=()=>layer(wave,28,30,light?['#102d48','#186184','#072d48']:['#8dbde9','#ffffff','#b0e8ff']);
 if(cos<0){bar();arch()}else{arch();bar()}
 const dx=124*cos+36*sine;
 const gold=ctx.createRadialGradient(dx-7,-62,1,dx,-54,23);
 gold.addColorStop(0,'#fff9da');gold.addColorStop(.55,'#ffcb60');gold.addColorStop(1,'#d78417');
 ctx.fillStyle=gold;ctx.beginPath();ctx.arc(dx,-54,19,0,Math.PI*2);ctx.fill();ctx.restore();
}
(()=>{
 const c=$('signet'),ctx=c.getContext('2d');
 let angle=-.23,drag,frame;
 const paint=()=>{
  ctx.clearRect(0,0,c.width,c.height);
  drawArsinus(ctx,400,310,610,angle,document.documentElement.dataset.theme==='light');
 };
 function spin(by){
  cancelAnimationFrame(frame);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.effects!=='on'){angle+=by;paint();return}
  const start=performance.now(),from=angle;
  function tick(now){
   const t=Math.max(0,Math.min(1,(now-start)/910));
   angle=from+by*(1-(1-t)**3);paint();
   if(t<1)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 c.onpointerdown=e=>{if(!e.isPrimary)return;cancelAnimationFrame(frame);drag=[e.clientX,angle];c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!drag||!e.isPrimary)return;angle=drag[1]+(e.clientX-drag[0])*.023;paint()};
 c.onpointerup=e=>{
  if(!drag)return;
  const diff=e.clientX-drag[0];drag=null;
  spin(Math.abs(diff)<5?Math.PI*2:Math.round((angle+Math.sign(diff)*.6)/(Math.PI*2))*Math.PI*2-angle);
 };
 c.onpointercancel=c.onlostpointercapture=()=>{if(drag){drag=null;spin(-angle%(Math.PI*2))}};
 c.onkeydown=e=>{if(['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();spin((e.key==='ArrowLeft'?-1:1)*2*Math.PI)}};
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 paint();spin(.23);
})();