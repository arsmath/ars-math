/* =================== ЛАБОРАТОРИЯ: параметр, касательная, кредит, вероятность =================== */
(function(){
 const tabs=$('labTabs');if(!tabs)return;
 const nf=(x,d=2)=>(Math.abs(x)<1e-9?0:x).toLocaleString('ru-RU',{maximumFractionDigits:d}).replace('-','−');
 const inited={};
 function show(k){tabs.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lab===k));
  document.querySelectorAll('.labp').forEach(p=>p.hidden=p.dataset.labp!==k);if(!inited[k]&&INIT[k]){inited[k]=1;INIT[k]();const l=store.get('ars-labs',[])||[];if(!l.includes(k)){l.push(k);store.set('ars-labs',l);checkAch()}}}
 tabs.querySelectorAll('.chip').forEach(b=>b.onclick=()=>show(b.dataset.lab));
 // общая «миллиметровка»: перевод координат в SVG 320×H
 function plane(v,W=320,H=240){const sx=x=>(x-v.x0)/(v.x1-v.x0)*W,sy=y=>H-(y-v.y0)/(v.y1-v.y0)*H;
  let g='';const st=(a,b)=>Math.max(1,Math.round((b-a)/10));
  for(let x=Math.ceil(v.x0);x<=v.x1;x+=st(v.x0,v.x1))g+=`<line x1="${sx(x)}" y1="0" x2="${sx(x)}" y2="${H}" class="lg"/>`;
  for(let y=Math.ceil(v.y0);y<=v.y1;y+=st(v.y0,v.y1))g+=`<line x1="0" y1="${sy(y)}" x2="${W}" y2="${sy(y)}" class="lg"/>`;
  if(v.x0<0&&v.x1>0)g+=`<line x1="${sx(0)}" y1="0" x2="${sx(0)}" y2="${H}" class="la"/>`;
  if(v.y0<0&&v.y1>0)g+=`<line x1="0" y1="${sy(0)}" x2="${W}" y2="${sy(0)}" class="la"/>`;
  const curve=(f,cls,a=v.x0,b=v.x1)=>{let d='',pen=false;const N=400;for(let i=0;i<=N;i++){const x=a+(b-a)*i/N,y=f(x);
    if(!isFinite(y)||y<v.y0-50||y>v.y1+50){pen=false;continue}d+=(pen?'L':'M')+sx(x).toFixed(1)+' '+sy(y).toFixed(1);pen=true}return`<path d="${d}" class="${cls}"/>`};
  return{sx,sy,grid:g,curve}}
 const dedupe=a=>a.filter(x=>isFinite(x)).sort((p,q)=>p-q).filter((x,i,arr)=>i===0||Math.abs(x-arr[i-1])>1e-7);

 /* ---------- параметр ---------- */
 const PAR=[
  {name:'|x²−4x| = a',tex:'$|x^2-4x|=a$',v:{x0:-2,x1:6,y0:-2,y1:8},amin:-2,amax:7,f:x=>Math.abs(x*x-4*x),crit:[0,4],critL:['0','4'],
   roots:a=>a<0?[]:dedupe([2+Math.sqrt(4+a),2-Math.sqrt(4+a),...(a<=4?[2+Math.sqrt(4-a),2-Math.sqrt(4-a)]:[])]),hint:'Нижнюю часть параболы отражаем вверх. Горизонтальная прямая y = a касается «горба» при a = 4.'},
  {name:'x³ − 3x = a',tex:'$x^3-3x=a$',v:{x0:-3,x1:3,y0:-5,y1:5},amin:-5,amax:5,f:x=>x*x*x-3*x,crit:[-2,2],critL:['−2','2'],
   roots:a=>{if(Math.abs(a)<=2){const t=Math.acos(Math.max(-1,Math.min(1,a/2)));return dedupe([0,1,2].map(k=>2*Math.cos((t+2*Math.PI*k)/3)))}const s=Math.sqrt(a*a-4);return[Math.cbrt((a+s)/2)+Math.cbrt((a-s)/2)]},
   hint:'Число решений меняется, когда прямая y = a проходит через максимум (2) или минимум (−2) функции — их находят через производную.'},
  {name:'x² − 2|x| = a',tex:'$x^2-2|x|=a$',v:{x0:-3.2,x1:3.2,y0:-2,y1:4},amin:-2,amax:4,f:x=>x*x-2*Math.abs(x),crit:[-1,0],critL:['−1','0'],
   roots:a=>a<-1?[]:dedupe([1+Math.sqrt(1+a),1-Math.sqrt(1+a)].filter(x=>x>=0).concat([-1+Math.sqrt(1+a),-1-Math.sqrt(1+a)].filter(x=>x<0))),hint:'График — «W»: два минимума −1 и локальный максимум 0. Ровно 3 решения только при a = 0.'},
  {name:'|x+1| + |x−3| = a',tex:'$|x+1|+|x-3|=a$',v:{x0:-4,x1:7,y0:-1,y1:10},amin:0,amax:10,f:x=>Math.abs(x+1)+Math.abs(x-3),crit:[4],critL:['4'],
   roots:a=>a<4-1e-9?[]:Math.abs(a-4)<1e-9?Infinity:[(2-a)/2,(a+2)/2],hint:'Сумма расстояний от x до −1 и до 3 не меньше 4. При a = 4 подходит весь отрезок [−1; 3] — бесконечно много решений.'},
  {name:'x²+y² = 4, y = x + a',tex:'$\\begin{cases}x^2+y^2=4\\\\ y=x+a\\end{cases}$',v:{x0:-4.5,x1:4.5,y0:-3.375,y1:3.375},amin:-5,amax:5,circle:2,crit:[-2*Math.SQRT2,2*Math.SQRT2],critL:['−2√2','2√2'],
   roots:a=>{const D=32-4*a*a;if(D<-1e-9)return[];if(Math.abs(D)<1e-9)return[-a/2];return[(-2*a-Math.sqrt(D))/4,(-2*a+Math.sqrt(D))/4]},hint:'Прямая касается окружности, когда расстояние от центра до неё равно радиусу: |a|/√2 = 2, то есть a = ±2√2.'}];
 const cntOf=r=>r===Infinity?Infinity:r.length;
 const word=c=>c===Infinity?'бесконечно много решений':c===0?'нет решений':c===1?'1 решение':c<5?c+' решения':c+' решений';
 const CC=['#e5384f','#e08a00','#12a150','#0091c7','#6d4dff'];const col=c=>c===Infinity?'var(--ink)':CC[Math.min(c,4)];
 let pp=PAR[0];
 function parAns(p){const c=p.crit,parts=[];const add=(cond,cnt)=>{const L=parts[parts.length-1];if(L&&L.cnt===cnt&&L.pt===undefined&&cond.pt===undefined){L.hi=cond.hi;L.hiL=cond.hiL;return}parts.push({...cond,cnt})};
  add({lo:-Infinity,hi:c[0],hiL:p.critL[0]},cntOf(p.roots(c[0]-1)));
  c.forEach((x,i)=>{add({pt:x,L:p.critL[i]},cntOf(p.roots(x)));const nx=c[i+1];add({lo:x,loL:p.critL[i],hi:nx===undefined?Infinity:nx,hiL:p.critL[i+1]},cntOf(p.roots(nx===undefined?x+1:(x+nx)/2)))});
  return parts}
 function parDraw(){let a=+$('parA').value;{const c=pp.crit.find(x=>Math.abs(x-a)<1e-4);if(c!==undefined)a=c}const p=pp,v=p.v,P=plane(v);let s=P.grid;
  if(p.circle){s+=`<circle cx="${P.sx(0)}" cy="${P.sy(0)}" r="${P.sx(p.circle)-P.sx(0)}" class="lf"/>`;s+=P.curve(x=>x+a,'lp')}
  else{s+=P.curve(p.f,'lf');s+=`<line x1="0" x2="320" y1="${P.sy(a)}" y2="${P.sy(a)}" class="lp"/>`}
  const r=p.roots(a);
  if(r===Infinity)s+=`<line x1="${P.sx(-1)}" x2="${P.sx(3)}" y1="${P.sy(4)}" y2="${P.sy(4)}" class="lhl"/>`;
  else r.forEach(x=>{const y=p.circle?x+a:p.f(x);s+=`<circle cx="${P.sx(x)}" cy="${P.sy(y)}" r="5" class="lpt"/>`});
  $('parSvg').innerHTML=s;$('parAv').textContent=nf(a);const c=cntOf(r);
  $('parCnt').innerHTML=`<span style="color:${col(c)}">${c===Infinity?'∞':c}</span> ${word(c).replace(/^\d+ /,'')}`;
  const thumb=(a-p.amin)/(p.amax-p.amin)*100;$('parStrip').querySelector('.pmark').style.left=thumb+'%';
  document.querySelectorAll('#parCrit [data-c]').forEach(b=>b.setAttribute('aria-pressed',Math.abs(p.crit[+b.dataset.c]-a)<1e-4));$('parAns').querySelectorAll('[data-i]').forEach(e=>e.classList.toggle('on',e.dataset.i==String(parAns(p).findIndex(x=>x.pt!==undefined?Math.abs(a-x.pt)<1e-9:a>x.lo&&a<x.hi))))}
 function parSet(p){pp=p;const sl=$('parA');sl.min=p.amin;sl.max=p.amax;sl.value=Math.min(p.amax,Math.max(p.amin,1));
  $('parPick').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',PAR[i]===p));$('parEq').innerHTML=p.tex;tex($('parEq'));
  const parts=parAns(p),pc=x=>(Math.min(p.amax,Math.max(p.amin,x))-p.amin)/(p.amax-p.amin)*100;
  let st='';parts.forEach(q=>{if(q.pt===undefined){const l=pc(q.lo),r=pc(q.hi);if(r>l)st+=`<i style="left:${l}%;width:${r-l}%;background:${col(q.cnt)}"></i>`}});
  parts.forEach(q=>{if(q.pt!==undefined)st+=`<b data-pt="${q.pt}" style=""left:${pc(q.pt)}%;background:${col(q.cnt)}" title="a = ${q.L}"></b>`});
  $('parStrip').innerHTML=st+'<span class="pmark"></span>';
  let cb=$('parCrit');if(!cb){cb=document.createElement('div');cb.id='parCrit';cb.className='parcrit';$('parStrip').after(cb)}
  cb.innerHTML='<span>Граничные точки:</span>'+p.crit.map((x,i)=>`<button type="button" class="chip" data-c="${i}">a = ${p.critL[i]}</button>`).join('');
  cb.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{$('parA').value=p.crit[+b.dataset.c];$('parA').dispatchEvent(new Event('input'))});
  $('parAns').innerHTML='<b>Ответ по полосе:</b>'+parts.map((q,i)=>`<div data-i="${i}"><span class="dotc" style="background:${col(q.cnt)}"></span>${q.pt!==undefined?`a = ${q.L}`:q.lo===-Infinity?`a < ${q.hiL}`:q.hi===Infinity?`a > ${q.loL}`:`${q.loL} < a < ${q.hiL}`} — ${word(q.cnt)}</div>`).join('')+`<p class="muted" style="margin:8px 0 0">${p.hint}</p>`;
  parDraw()}
 function parInit(){$('parPick').innerHTML=PAR.map((p,i)=>`<button type="button" class="chip" data-i="${i}">${p.name}</button>`).join('');
  $('parPick').querySelectorAll('.chip').forEach(b=>b.onclick=()=>parSet(PAR[+b.dataset.i]));
  $('parA').oninput=()=>{const sl=$('parA');const a=+sl.value;const c=pp.crit.find(x=>Math.abs(x-a)<(pp.amax-pp.amin)*.025);sl.value=c!==undefined?c:Math.round(a*10)/10;parDraw()};
  $('parA').addEventListener('input',()=>{const a=+$('parA').value,c=pp.crit.find(x=>Math.abs(x-a)<1e-9);if(c!==undefined)$('parAv').textContent=pp.critL[pp.crit.indexOf(c)]});
  parSet(PAR[0])}

 /* ---------- касательная ---------- */
 const TF=[
  {name:'x³ − 3x',tex:'f(x)=x^3-3x',f:x=>x**3-3*x,d:x=>3*x*x-3,v:{x0:-2.6,x1:2.6,y0:-4,y1:4},r:[-2.4,2.4],x:1.5},
  {name:'x² − 4x + 3',tex:'f(x)=x^2-4x+3',f:x=>x*x-4*x+3,d:x=>2*x-4,v:{x0:-1,x1:5,y0:-2,y1:4.5},r:[-.8,4.8],x:3},
  {name:'sin x',tex:'f(x)=\\sin x',f:Math.sin,d:Math.cos,v:{x0:-6.5,x1:6.5,y0:-2.4375,y1:2.4375},r:[-6.2,6.2],x:1},
  {name:'eˣ',tex:'f(x)=e^x',f:Math.exp,d:Math.exp,v:{x0:-3,x1:2.2,y0:-1,y1:6},r:[-2.8,1.7],x:0},
  {name:'ln x',tex:'f(x)=\\ln x',f:Math.log,d:x=>1/x,v:{x0:-.5,x1:6,y0:-3,y1:2.5},r:[.15,5.8],x:1}];
 let tf=TF[0];
 function tanDraw(){const x0=+$('tanX').value,v=tf.v,P=plane(v),y0=tf.f(x0),k=tf.d(x0),b=y0-k*x0;let s=P.grid;
  if($('tanD').checked)s+=P.curve(tf.d,'ld',tf===TF[4]?.02:v.x0);
  s+=P.curve(tf.f,'lf',tf===TF[4]?.01:v.x0);s+=P.curve(x=>k*x+b,'lp');
  if($('tanD').checked)s+=`<circle cx="${P.sx(x0)}" cy="${P.sy(k)}" r="4" class="ldp"/>`;
  s+=`<line x1="${P.sx(x0)}" y1="${P.sy(0)}" x2="${P.sx(x0)}" y2="${P.sy(y0)}" class="lg2"/><circle cx="${P.sx(x0)}" cy="${P.sy(y0)}" r="7" class="lpt drag"/>`;
  $('tanSvg').innerHTML=s;$('tanXv').textContent=nf(x0);$('tanY').textContent=nf(y0);$('tanK').textContent=nf(k);
  $('tanAng').textContent=nf(Math.atan(k)*180/Math.PI,1)+'°';
  $('tanLine').textContent='Касательная: y = '+(Math.abs(k)<5e-3?nf(y0):nf(k)+'x'+(Math.abs(b)<5e-3?'':(b>0?' + ':' − ')+nf(Math.abs(b))));
  $('tanTip').textContent=Math.abs(k)<.03?'f′(x₀) = 0: касательная горизонтальна. Это точка экстремума (или перегиба) — именно такие точки ищут в заданиях 8 и 12 (экстремумы, наибольшее и наименьшее значение).'
   :k>0?'f′(x₀) > 0: функция возрастает, касательная идёт вверх, угол наклона острый. Производная = тангенс угла наклона касательной (задание 8).'
   :'f′(x₀) < 0: функция убывает, касательная идёт вниз, угол наклона тупой (тангенс отрицательный).'}
 function tanSet(f){tf=f;const sl=$('tanX');sl.min=f.r[0];sl.max=f.r[1];sl.value=f.x;
  $('tanPick').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',TF[i]===f));$('tanEq').innerHTML=`$${f.tex}$`;tex($('tanEq'));tanDraw()}
 function tanInit(){$('tanPick').innerHTML=TF.map((f,i)=>`<button type="button" class="chip" data-i="${i}">${f.name}</button>`).join('');
  $('tanPick').querySelectorAll('.chip').forEach(b=>b.onclick=()=>tanSet(TF[+b.dataset.i]));
  $('tanX').oninput=tanDraw;$('tanD').onchange=tanDraw;
  const svg=$('tanSvg');let drag=false;const mv=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());
   const x=tf.v.x0+q.x/320*(tf.v.x1-tf.v.x0);$('tanX').value=Math.max(tf.r[0],Math.min(tf.r[1],x));tanDraw()};
  svg.addEventListener('pointerdown',e=>{drag=true;svg.setPointerCapture(e.pointerId);mv(e)});svg.addEventListener('pointermove',e=>{if(drag)mv(e)});
  svg.addEventListener('pointerup',()=>drag=false);svg.addEventListener('pointercancel',()=>drag=false);tanSet(TF[0])}

 /* ---------- кредит ---------- */
 let crM='d';
 function crCalc(){const S=Math.max(0,+$('crS').value||0),r=Math.max(0,+$('crR').value||0)/100,n=Math.min(30,Math.max(1,Math.round(+$('crN').value||1)));
  const q=1+r,rows=[];let D=S;const X=r?S*q**n*(q-1)/(q**n-1):S/n;
  for(let i=1;i<=n;i++){const acc=D*q,after=crM==='d'?S*(n-i)/n:Math.max(0,acc-X),pay=acc-after;rows.push({i,D,acc,pay,after});D=after}
  const tot=rows.reduce((s,x)=>s+x.pay,0),mx=Math.max(...rows.map(x=>x.pay));
  $('crSum').innerHTML=`<div><small>всего выплатишь</small><b>${nf(tot)}</b></div><div><small>переплата</small><b>${nf(tot-S)}</b></div><div><small>${crM==='d'?'макс. платёж':'платёж в год'}</small><b>${nf(mx)}</b></div>`;
  $('crTable').innerHTML=`<table><tr><th>Год</th><th>Долг</th><th>+${nf(r*100,1)}%</th><th>Платёж</th><th>Остаток</th></tr>${rows.map(x=>`<tr><td>${x.i}</td><td>${nf(x.D)}</td><td>${nf(x.acc)}</td><td><b>${nf(x.pay)}</b></td><td>${nf(x.after)}</td></tr>`).join('')}</table>`;
  $('crTip').innerHTML=crM==='d'?`Долг каждый год уменьшается на одну и ту же сумму S/n = ${nf(S/n)}. Платёж = проценты на текущий долг + S/n, поэтому платежи убывают. Переплата = S·r·(n+1)/2 = ${nf(S*r*(n+1)/2)}. Суммы в тыс. ₽.`
   :`Платёж X одинаковый: X = S·qⁿ(q−1)/(qⁿ−1), где q = 1 + r/100 = ${nf(q,4)}. Получается из условия, что долг после n платежей равен нулю. Суммы в тыс. ₽.`;
  const W=320,H=120,bw=W/n;let g='';const top=Math.max(S*q,mx)||1;
  rows.forEach((x,k)=>{const h1=x.acc/top*(H-14),h2=x.pay/top*(H-14);g+=`<rect x="${k*bw+bw*.12}" y="${H-h1}" width="${bw*.36}" height="${h1}" class="cb1"/><rect x="${k*bw+bw*.52}" y="${H-h2}" width="${bw*.36}" height="${h2}" class="cb2"/>`});
  $('crChart').innerHTML=g+`<text x="4" y="11" class="ct">■ долг после начисления</text><text x="170" y="11" class="ct c2">■ платёж</text>`}
 function crInit(){['crS','crR','crN'].forEach(id=>$(id).oninput=crCalc);
  $('crMode').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{crM=b.dataset.m;$('crMode').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));crCalc()});crCalc()}

 /* ---------- вероятность ---------- */
 const D6='⚀⚁⚂⚃⚄⚅',R=k=>Math.floor(Math.random()*k);
 const PR=[
  {name:'Монета ×3',q:'Монету бросают 3 раза. Найдите вероятность того, что орёл выпадет ровно 2 раза.',p:3/8,pl:'3/8 = 0,375',
   run:()=>{const f=[R(2),R(2),R(2)];return{ok:f.filter(x=>x).length===2,show:f.map(x=>x?'О':'Р').join(' ')}},sol:'Всего 2³ = 8 равновозможных исходов, благоприятных 3: ООР, ОРО, РОО. P = 3/8.'},
  {name:'Сумма кубиков',q:'Бросают два игральных кубика. Найдите вероятность того, что сумма очков равна 8.',p:5/36,pl:'5/36 ≈ 0,139',
   run:()=>{const a=R(6),b=R(6);return{ok:a+b+2===8,show:D6[a]+' '+D6[b]}},sol:'Всего 6·6 = 36 исходов. Сумма 8: (2;6), (3;5), (4;4), (5;3), (6;2) — 5 исходов. P = 5/36.'},
  {name:'Стрелок',q:'Стрелок попадает в мишень с вероятностью 0,7. Он стреляет 3 раза. Найдите вероятность хотя бы одного попадания.',p:1-.3**3,pl:'0,973',
   run:()=>{const s=[0,0,0].map(()=>Math.random()<.7);return{ok:s.some(Boolean),show:s.map(x=>x?'🎯':'✕').join(' ')}},sol:'Через противоположное событие «все три промаха»: P = 1 − 0,3³ = 1 − 0,027 = 0,973.'},
  {name:'Билеты',q:'Из 10 билетов 3 выигрышных. Наугад берут 2 билета. Найдите вероятность того, что оба выигрышные.',p:1/15,pl:'1/15 ≈ 0,067',
   run:()=>{const a=R(10);let b=R(9);if(b>=a)b++;return{ok:a<3&&b<3,show:[a,b].map(x=>x<3?'🎟️✓':'🎟️').join(' ')}},sol:'Первый выигрышный — 3/10, затем второй — 2/9 (осталось 9 билетов, из них 2 выигрышных). P = 3/10 · 2/9 = 1/15.'},
  {name:'Больше на первом',q:'Игральный кубик бросают дважды. Найдите вероятность того, что в первый раз выпало больше очков, чем во второй.',p:15/36,pl:'15/36 ≈ 0,417',
   run:()=>{const a=R(6),b=R(6);return{ok:a>b,show:D6[a]+' '+D6[b]}},sol:'Из 36 исходов 6 — «поровну», остальные 30 делятся пополам: 15 «больше на первом». P = 15/36.'}];
 let pr=PR[0],N=0,K=0,hist=[];
 function prDraw(){const W=320,H=150,L=Math.max(4,Math.ceil(Math.log10(Math.max(N,1)))),sx=n=>Math.log10(n)/L*W,sy=f=>H-8-f*(H-16);
  let g=`<line x1="0" x2="${W}" y1="${sy(pr.p)}" y2="${sy(pr.p)}" class="lth"/>`;for(let e=1;e<=L;e++)g+=`<line x1="${sx(10**e)}" x2="${sx(10**e)}" y1="0" y2="${H}" class="lg"/><text x="${sx(10**e)-3}" y="${H-1}" class="ct" text-anchor="end">10${'⁰¹²³⁴⁵⁶⁷'[e]}</text>`;
  if(hist.length)g+=`<path d="${hist.map((h,i)=>(i?'L':'M')+sx(h[0]).toFixed(1)+' '+sy(h[1]).toFixed(1)).join('')}" class="lfreq"/>`;
  g+=`<text x="4" y="${sy(pr.p)-5}" class="ct">теория ${pr.pl}</text>`;$('prChart').innerHTML=g;
  $('prN').textContent=N.toLocaleString('ru-RU');$('prF').textContent=N?nf(K/N,3):'—'}
 function prRun(k){if(!k){N=0;K=0;hist=[];$('prLast').textContent='';prDraw();return}
  let last;for(let i=0;i<k;i++){last=pr.run();N++;if(last.ok)K++;if(N<20||N%Math.ceil(N/40)===0)hist.push([N,K/N])}
  hist.push([N,K/N]);if(hist.length>800)hist=hist.filter((_,i)=>i%2===0);
  $('prLast').innerHTML=`<span class="${last.ok?'ok':''}">${last.show}</span><small>${last.ok?'событие произошло':'не произошло'}${k>1?` · последний из ${k.toLocaleString('ru-RU')}`:''}</small>`;prDraw()}
 function prSet(p){pr=p;$('prPick').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',PR[i]===p));$('prQ').textContent=p.q;$('prT').textContent=p.pl;$('prSol').textContent='Решение: '+p.sol;prRun(0)}
 function prInit(){$('prPick').innerHTML=PR.map((p,i)=>`<button type="button" class="chip" data-i="${i}">${p.name}</button>`).join('');
  $('prPick').querySelectorAll('.chip').forEach(b=>b.onclick=()=>prSet(PR[+b.dataset.i]));
  document.querySelectorAll('[data-labp="pr"] [data-k]').forEach(b=>b.onclick=()=>prRun(+b.dataset.k));prSet(PR[0])}


 /* ---------- стереометрия (15): расстояния и углы в кубе ---------- */
 const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>a.map(x=>x*k),dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(...a)};
 const footLine=(P,A,B)=>{const d=V3.sub(B,A);return V3.add(A,V3.mul(d,V3.dot(V3.sub(P,A),d)/V3.dot(d,d)))};
 const footPlane=(P,A,B,C)=>{const n=V3.cross(V3.sub(B,A),V3.sub(C,A));return V3.sub(P,V3.mul(n,V3.dot(V3.sub(P,A),n)/V3.dot(n,n)))};
 const angV=(u,v)=>Math.acos(Math.min(1,Math.abs(V3.dot(u,v))/V3.len(u)/V3.len(v)))*180/Math.PI;
 const CUBE=a=>({A:[0,0,0],B:[a,0,0],C:[a,a,0],D:[0,a,0],A1:[0,0,a],B1:[a,0,a],C1:[a,a,a],D1:[0,a,a]});
 const STP=[
  {name:'Точка — прямая',q:'Расстояние от точки $B$ до прямой $A_1C_1$',build:K=>{const H=footLine(K.B,K.A1,K.C1);return{pts:{H},seg:[['B','H','m']],line:[['A1','C1','h']],tri:[['A1','B','C1']],ra:[['H','B','C1']],val:V3.len(V3.sub(K.B,H))}},
   exact:'\\frac{a\\sqrt6}{2}',k:Math.sqrt(6)/2,sol:['Треугольник $A_1BC_1$ равносторонний: все стороны — диагонали граней, $a\\sqrt2$.','Искомое расстояние — его высота $BH$, где $H$ — середина $A_1C_1$.','$BH=a\\sqrt2\\cdot\\frac{\\sqrt3}{2}=\\frac{a\\sqrt6}{2}$.']},
  {name:'Точка — плоскость',q:'Расстояние от точки $A$ до плоскости $A_1BD$',build:K=>{const H=footPlane(K.A,K.A1,K.B,K.D);return{pts:{H},seg:[['A','H','m']],line:[['A','C1','h']],tri:[['A1','B','D']],val:V3.len(V3.sub(K.A,H))}},
   exact:'\\frac{a\\sqrt3}{3}',k:1/Math.sqrt(3),sol:['Диагональ $AC_1$ перпендикулярна плоскости $A_1BD$ и пересекает её в точке $H$ — центре треугольника $A_1BD$.','$AH=\\frac13AC_1=\\frac{a\\sqrt3}{3}$.','Другой способ — метод объёмов: $V_{AA_1BD}=\\frac{a^3}{6}$, $S_{A_1BD}=\\frac{\\sqrt3}{4}(a\\sqrt2)^2$, $h=\\frac{3V}{S}$.']},
  {name:'Прямая и плоскость',q:'Угол между прямой $AC_1$ и плоскостью $ABCD$',build:K=>({pts:{},seg:[['A','C1','m'],['A','C','h'],['C','C1','h']],tri:[['A','B','C','D']],ra:[['C','A','C1']],arc:['A','C','C1'],val:angV(V3.sub(K.C1,K.A),V3.sub(K.C,K.A)),deg:1}),
   exact:'\\operatorname{arctg}\\frac{\\sqrt2}{2}',sol:['Проекция $AC_1$ на плоскость основания — диагональ $AC$ (ведь $C_1C\\perp ABCD$).','Искомый угол — $\\angle C_1AC$ в прямоугольном треугольнике $ACC_1$.','$\\operatorname{tg}\\angle C_1AC=\\frac{CC_1}{AC}=\\frac{a}{a\\sqrt2}=\\frac{\\sqrt2}{2}$.']},
  {name:'Угол между плоскостями',q:'Угол между плоскостями $A_1BD$ и $ABCD$',build:K=>{const O=V3.mul(V3.add(K.B,K.D),.5);return{pts:{O},seg:[['A1','O','m'],['A','O','m']],tri:[['A1','B','D'],['A','B','C','D']],ra:[['O','A','B'],['A','O','A1']],arc:['O','A','A1'],val:angV(V3.sub(K.A1,O),V3.sub(K.A,O)),deg:1}},
   exact:'\\operatorname{arctg}\\sqrt2',sol:['Общая прямая плоскостей — $BD$. Возьмём $O$ — середину $BD$.','$AO\\perp BD$ (диагонали квадрата), $A_1O\\perp BD$ (медиана равнобедренного треугольника $A_1BD$).','Угол между плоскостями — $\\angle A_1OA$: $\\operatorname{tg}=\\frac{AA_1}{AO}=\\frac{a}{a\\sqrt2/2}=\\sqrt2$.']},
  {name:'Скрещивающиеся: расстояние',q:'Расстояние между прямыми $AA_1$ и $BD$',build:K=>{const O=V3.mul(V3.add(K.B,K.D),.5);return{pts:{O},seg:[['A','O','m']],line:[['A','A1','h'],['B','D','h']],ra:[['O','A','B'],['A','O','A1']],val:V3.len(V3.sub(K.A,O))}},
   exact:'\\frac{a\\sqrt2}{2}',k:Math.SQRT2/2,sol:['Ищем общий перпендикуляр. $AO\\perp BD$ (диагонали квадрата пересекаются под прямым углом).','$AO\\perp AA_1$, потому что $AA_1$ перпендикулярна всей плоскости основания.','Значит, $AO$ — общий перпендикуляр: $AO=\\frac{AC}{2}=\\frac{a\\sqrt2}{2}$.']},
  {name:'Скрещивающиеся: угол',q:'Угол между прямыми $AB_1$ и $BC_1$',build:K=>({pts:{},seg:[['A','B1','m'],['B','C1','h'],['A','D1','m'],['B1','D1','h']],arc:['A','B1','D1'],val:angV(V3.sub(K.B1,K.A),V3.sub(K.C1,K.B)),deg:1}),
   exact:'60^\\circ',sol:['Перенесём $BC_1$ параллельно: $BC_1\\parallel AD_1$ (противоположные стороны прямоугольника $ABC_1D_1$).','Искомый угол — $\\angle B_1AD_1$.','Треугольник $AB_1D_1$ равносторонний (стороны — диагонали граней), угол $60^\\circ$.']}];
 let sp=STP[0],yaw=2.75,pitch=0.36;
 function stDraw(){const a=+$('stA').value,K=CUBE(a),R=sp.build(K),P={...K,...R.pts},sc=150/(a*1.75);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),spp=Math.sin(pitch),c=[a/2,a/2,a/2];
  const view=p=>{const x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2];const X=x*cy-y*sy,Y=x*sy+y*cy;return{x:-X*sc,y:-(z*cp-Y*spp)*sc,d:Y*cp+z*spp}};
  const pr=n=>view(typeof n==='string'?P[n]:n);
  const FACES=[['A','B','C','D',[0,0,-1]],['A1','B1','C1','D1',[0,0,1]],['A','B','B1','A1',[0,-1,0]],['D','C','C1','D1',[0,1,0]],['A','D','D1','A1',[-1,0,0]],['B','C','C1','B1',[1,0,0]]];
  // направление на зрителя в координатах куба
  const vis=FACES.map(f=>V3.dot(f[4],[sy*cp,cy*cp,spp])>0);
  const E=[['A','B'],['B','C'],['C','D'],['D','A'],['A1','B1'],['B1','C1'],['C1','D1'],['D1','A1'],['A','A1'],['B','B1'],['C','C1'],['D','D1']];
  let g='';
  (R.tri||[]).forEach(t=>{g+=`<polygon points="${t.map(n=>{const q=pr(n);return q.x.toFixed(1)+','+q.y.toFixed(1)}).join(' ')}" class="s3pl"/>`});
  E.forEach(([u,w])=>{const hid=FACES.every((f,i)=>!(f.includes(u)&&f.includes(w))||!vis[i]);const p1=pr(u),p2=pr(w);g+=`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="s3e${hid?' hid':''}"/>`});
  const ln=(u,w,cls)=>{const p1=pr(u),p2=pr(w);return`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="${cls}"/>`};
  (R.line||[]).forEach(([u,w,c])=>g+=ln(u,w,'s3'+c));(R.seg||[]).forEach(([u,w,c])=>g+=ln(u,w,'s3'+c));
  (R.ra||[]).forEach(([o,u,w])=>{const O=P[o],k=a*.09;const e1=V3.sub(P[u],O),e2=V3.sub(P[w],O);const d1=V3.mul(e1,k/V3.len(e1)),d2=V3.mul(e2,k/V3.len(e2));
   const q=[V3.add(O,d1),V3.add(V3.add(O,d1),d2),V3.add(O,d2)].map(pr);g+=`<polyline points="${q.map(z=>z.x.toFixed(1)+','+z.y.toFixed(1)).join(' ')}" class="s3ra"/>`});
  if(R.arc){const [o,u,w]=R.arc,O=pr(o),U=pr(u),W=pr(w);const ang=t=>Math.atan2(t.y-O.y,t.x-O.x);let a1=ang(U),a2=ang(W);let da=a2-a1;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
   const r=22;g+=`<path d="M${O.x+r*Math.cos(a1)} ${O.y+r*Math.sin(a1)} A${r} ${r} 0 0 ${da>0?1:0} ${O.x+r*Math.cos(a1+da)} ${O.y+r*Math.sin(a1+da)}" class="s3arc"/>`}
  const lbl=n=>n.replace(/1$/,'₁');
  Object.keys(P).forEach(n=>{const q=pr(n),isX=!K[n];const m=pr([a/2,a/2,a/2]);let dx=q.x-m.x,dy=q.y-m.y;const L=Math.hypot(dx,dy)||1;if(isX){dx=0;dy=1}const o={x:q.x+dx/(isX?1:L)*15,y:q.y+(isX?17:dy/L*15)};
   g+=`<circle cx="${q.x}" cy="${q.y}" r="${isX?4.5:2.5}" class="${isX?'s3x':'s3p'}"/><text x="${o.x}" y="${o.y}" class="s3t${isX?' x':''}" text-anchor="middle" dominant-baseline="middle">${lbl(n)}</text>`});
  $('stSvg').innerHTML=g;$('stAv').textContent=a;
  $('stVal').innerHTML=R.deg?`≈ ${nf(R.val,2)}°`:`≈ ${nf(R.val,3)}`;}
 function stSet(p){sp=p;$('stPick').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',STP[i]===p));$('stQ').innerHTML=p.q+(p.deg?'':' в кубе с ребром $a$');
  $('stSol').innerHTML=`<div><b>Ответ:</b> $${p.exact}$${p.k?' (при выбранном $a$ — ниже)':''}</div>${p.sol.map((x,i)=>`<div><b>${i+1}.</b> ${x}</div>`).join('')}`;tex($('stQ'));tex($('stSol'));stDraw()}
 function stInit(){$('stPick').innerHTML=STP.map((p,i)=>`<button type="button" class="chip" data-i="${i}">${p.name}</button>`).join('');
  $('stPick').querySelectorAll('.chip').forEach(b=>b.onclick=()=>stSet(STP[+b.dataset.i]));$('stA').oninput=stDraw;
  const svg=$('stSvg');let drag=null;svg.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch};svg.setPointerCapture(e.pointerId)});
  svg.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag.yaw-(e.clientX-drag.x)*.01;pitch=Math.max(-1.2,Math.min(1.2,drag.pitch+(e.clientY-drag.y)*.01));stDraw()});
  ['pointerup','pointercancel'].forEach(t=>svg.addEventListener(t,()=>drag=null));stSet(STP[0])}
 const INIT={par:parInit,tan:tanInit,cr:crInit,pr:prInit,st:stInit};
})();
