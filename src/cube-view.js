/* Parallel transport preserves the angle between directions. */
const cubeView=(()=>{
 const V=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const names=['A','B','C','D','A₁','B₁','C₁','D₁'];
 const pairs={'3-1':[[0,6]],'3-2':[[0,2],[1,5]],'3-3':[[1,4],[7,6]],'3-4':[[4,3],[5,7]],'3-5':[[2,7],[0,3]]};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const unit=a=>a.map(v=>v/Math.hypot(...a));
 const dir=([a,b])=>unit(sub(V[b],V[a]));
 function frame(pair){
  const u=dir(pair[0]),w=dir(pair[1]),d=dot(u,w),v=unit(w.map((x,i)=>(x-u[i]*d)*(d<0?-1:1)));
  return {u,v,cos:Math.abs(d)};
 }
 function attach(card,t){
  const pair=pairs[t.id],fig=card.querySelector(':scope > svg');
  if(!pair||!fig)return;
  const panel=document.createElement('div');panel.className='cube-panel';
  panel.innerHTML='<button type="button" class="cube-open" aria-expanded="false">Повернуть куб в 3D</button>';
  fig.after(panel);
  const trigger=panel.firstChild;
  let yaw=.56,tilt=.43,drag=null,mode=false;
  trigger.onclick=()=>{
   // SVG elements do not implement HTMLElement.hidden.
   if(panel.querySelector('.cube-stage')){
    panel.querySelector('.cube-stage').remove();fig.style.removeProperty('display');
    trigger.textContent='Повернуть куб в 3D';trigger.setAttribute('aria-expanded','false');return;
   }
   fig.style.display='none';mode=false;drag=null;
   trigger.textContent='Вернуть чертёж';trigger.setAttribute('aria-expanded','true');
   const stage=document.createElement('div');stage.className='cube-stage';panel.append(stage);
   stage.innerHTML='<svg viewBox="0 0 320 256" role="img" aria-label="Объёмная модель куба"></svg><div class="cube-key">'+pair.map(([a,b],i)=>'<b class="dir'+i+'">'+names[a]+names[b]+'</b>').join('')+'</div><div class="cube-controls"><button type="button" aria-label="Повернуть влево">←</button><button type="button" aria-label="Повернуть вправо">→</button><button type="button">Сброс</button></div><p></p>';
   const svg=stage.firstChild,bar=stage.querySelector('.cube-controls'),info=stage.querySelector('p');
   const [left,right,reset]=bar.children;
   const compare=document.createElement('button');compare.type='button';
   if(pair.length===2)bar.append(compare);
   const line=(a,b,cls)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" class="'+cls+'"/>';
   function draw(){
    const c=Math.cos(yaw),s=Math.sin(yaw),h=Math.cos(tilt),k=Math.sin(tilt);
    const {u,v,cos}=mode?frame(pair):{u:[c,s,0],v:[-k*s,k*c,h]};
    const pts=V.map(p=>{const a=sub(p,[.5,.5,.5]);return [160+111*dot(a,u),124-111*dot(a,v)]});
    const eye=[s*h,-c*h,k];
    const front=[eye[0]>0?1:0,eye[1]>0?1:0,eye[2]>0?1:0];
    const faces=[[0,3,7,4],[1,2,6,5],[0,1,5,4],[3,2,6,7],[0,1,2,3],[4,5,6,7]];
    let mesh=mode?'':front.map((side,i)=>'<polygon points="'+faces[2*i+side].map(j=>pts[j].join(',')).join(' ')+'" fill="var(--pen)" opacity="'+[.15,.08,.23][i]+'"/>').join('');
    const order=[0,1,3,2,4,5,7,6];
    for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit)){
     const a=order[i],b=order[i^bit];
     const visible=V[a].some((x,j)=>x===V[b][j]&&x===front[j]);
     mesh+=line(pts[a],pts[b],visible?'edge':'edge rear');
    }
    let body='<g opacity="'+(mode ? .16 : 1)+'">'+mesh+'</g>';
    if(mode){
     const o=[100,187],a=[232,187],b=[100+132*cos,187-132*Math.sqrt(1-cos*cos)];
     body+=line(o,a,'dir0')+line(o,b,'dir1')+'<circle cx="100" cy="187" r="5" fill="currentColor"/>';
    }else{
     body+=pair.map(([a,b],i)=>line(pts[a],pts[b],'dir'+i)).join('');
     body+=pts.map(([x,y],i)=>'<text x="'+(x+(x<160?-10:10))+'" y="'+(y+(y<124?-8:16))+'">'+names[i]+'</text>').join('');
    }
    svg.innerHTML=body;
    svg.setAttribute('aria-label',mode?'Угол между направлениями в плоскости экрана':'Объёмная модель куба');
    left.disabled=right.disabled=mode;
    compare.textContent=mode?'К кубу':'Совместить прямые';
    info.textContent=mode?'Перенесли прямые параллельно до пересечения. Теперь смотрим перпендикулярно их плоскости и видим угол без искажения.':'Поверни куб пальцем или стрелками. Цветом выделены '+(pair.length===2?'прямые из условия.':'пространственная диагональ.');
   }
   left.onclick=()=>{yaw-=.35;draw()};right.onclick=()=>{yaw+=.35;draw()};
   reset.onclick=()=>{yaw=.56;tilt=.43;mode=false;draw()};
   compare.onclick=()=>{mode=!mode;drag=null;draw()};
   svg.onpointerdown=e=>{if(mode)return;drag=[e.clientX,e.clientY,yaw,tilt];svg.setPointerCapture(e.pointerId)};
   svg.onpointermove=e=>{if(!drag)return;yaw=drag[2]+(e.clientX-drag[0])*.012;tilt=Math.max(-1.35,Math.min(1.35,drag[3]+(e.clientY-drag[1])*.012));draw()};
   svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=()=>{drag=null};
   draw();
  };
 }
 return {attach,frame,pairs};
})();
