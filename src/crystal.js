/* Convex hull of small regular solids, in model coordinates. */
const crystal=(()=>{
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const unit=a=>a.map(v=>v/Math.hypot(...a));
 const phi=(1+Math.sqrt(5))/2;
 function solids(){
  const cube=[],ico=[],dod=[],oct=[];
  for(const a of [-1,1]){
   oct.push([a,0,0],[0,a,0],[0,0,a]);
   for(const b of [-1,1]){
    for(const c of [-1,1])cube.push([a,b,c]);
    ico.push([0,a,b*phi],[b*phi,0,a],[a,b*phi,0]);
    dod.push([0,a/phi,b*phi],[b*phi,0,a/phi],[a/phi,b*phi,0]);
   }
  }
  return [['Икосаэдр',ico],['Додекаэдр',cube.concat(dod)],['Куб',cube],['Октаэдр',oct],['Тетраэдр',cube.filter(([a,b,c])=>a*b*c>0)]];
 }
 function hull(points){
  const v=points.map(unit),faces=new Map(),edges=new Set();
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)for(let k=j+1;k<v.length;k++){
   let n=unit(cross(sub(v[j],v[i]),sub(v[k],v[i])));
   if(dot(n,v[i])<0)n=n.map(x=>-x);
   const d=v.map(p=>dot(n,sub(p,v[i])));
   if(Math.max(...d)>1e-6)continue;
   const ids=d.flatMap((x,l)=>Math.abs(x)<1e-6?[l]:[]),key=ids.join(',');
   if(faces.has(key))continue;
   const a=unit(sub(v[j],v[i])),b=cross(n,a);
   const angle=l=>Math.atan2(dot(v[l],b),dot(v[l],a));
   ids.sort((l,m)=>angle(l)-angle(m));
   ids.forEach((l,f)=>edges.add([l,ids[(f+1)%ids.length]].sort((x,y)=>x-y).join(',')));
   faces.set(key,{ids,n});
  }
  return {v,faces:[...faces.values()],edges:edges.size};
 }
 function mount(host){
  const list=solids(),svg=host.querySelector('svg'),title=host.querySelector('output');
  let i=0,model,yaw=.4,pitch=.29,wire=false,drag,frame;
  const motion=()=>document.documentElement.dataset.effects==='on'&&!navigator.connection?.saveData;
  function paint(){
   const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.sin(pitch),w=Math.cos(pitch);
   const rot=([x,y,z])=>[x*c+z*s,y*w-(z*c-x*s)*u,y*u+(z*c-x*s)*w];
   const p=model.v.map(rot),xy=([x,y,z])=>[240+x*139/(1-z*.12),162+y*139/(1-z*.12)];
   let out='';
   const visible=new Set();
   const fs=model.faces.map(({ids,n})=>({ids,n:rot(n)})).sort((a,b)=>a.n[2]-b.n[2]);
   for(const {ids,n} of fs){
    const rear=n[2]<.12*dot(n,p[ids[0]]);
    if(rear&&!wire)continue;
    const light=Math.max(0,dot(n,[-.42,-.75,.51]));
    if(!rear)ids.forEach(j=>visible.add(j));
    const color=wire?'none':`hsl(${201-41*light} 78% ${27+light*48}%)`;
    out+=`<polygon points="${ids.map(j=>xy(p[j]).join(',')).join(' ')}" fill="${color}" stroke="${wire?'currentColor':'#c3fff4'}" stroke-width="${wire?2:1.3}" opacity="${rear ? .2 : 1}" stroke-linejoin="round"/>`;
   }
   for(const [j,a] of p.entries())if(visible.has(j)||wire){
    const [x,y]=xy(a);out+=`<circle cx="${x}" cy="${y}" r="3.5" fill="#ffe29a" stroke="#15415b" opacity="${visible.has(j) ? 1 : .35}"/>`;
   }
   svg.innerHTML=out;
  }
  function turn(delta){
   cancelAnimationFrame(frame);
   if(!motion()){yaw+=delta;paint();return}
   const start=performance.now(),from=yaw;
   function tick(now){
    const t=Math.max(0,Math.min(1,(now-start)/650));
    yaw=from+delta*(1-(1-t)**3);paint();
    if(t<1&&motion()&&host.offsetWidth)frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
  }
  function load(){
   const [name,points]=list[i];model=hull(points);
   title.innerHTML=`<b>${name}</b><span>${model.v.length} − ${model.edges} + ${model.faces.length} = 2</span>`;
   svg.setAttribute('aria-label',name+'. Вершин '+points.length+', рёбер '+model.edges+', граней '+model.faces.length);
   paint();if(motion())turn(.85);
  }
  const [prev,next,left,right,glass]=host.querySelectorAll('button');
  prev.onclick=()=>{i=(i+list.length-1)%list.length;load()};
  next.onclick=()=>{i=(i+1)%list.length;load()};
  left.onclick=()=>turn(-.65);right.onclick=()=>turn(.65);
  glass.onclick=()=>{wire=!wire;glass.setAttribute('aria-pressed',String(wire));paint()};
  svg.onpointerdown=e=>{if(!e.isPrimary)return;cancelAnimationFrame(frame);drag=[e.clientX,e.clientY,yaw,pitch,e.clientX,e.timeStamp,0];svg.setPointerCapture(e.pointerId)};
  svg.onpointermove=e=>{if(!drag||!e.isPrimary)return;
   const dt=Math.max(8,e.timeStamp-drag[5]);
   drag[6]=.6*drag[6]+.4*(e.clientX-drag[4])/dt;
   drag[4]=e.clientX;drag[5]=e.timeStamp;
   yaw=drag[2]+(e.clientX-drag[0])*.014;pitch=drag[3]-(e.clientY-drag[1])*.014;paint()};
  svg.onpointerup=e=>{
   if(drag&&e.isPrimary&&motion()&&e.timeStamp-drag[5]<80&&Math.abs(drag[6])>.06)
    turn(Math.max(-1.65,Math.min(1.65,drag[6]*1.3)));
   drag=null;
  };
  svg.onpointercancel=svg.onlostpointercapture=()=>{drag=null};
  load();
 }
 return {solids,hull,mount};
})();
crystal.mount(document.getElementById('crystal'));
