/* №8: задачи по рисунку, как на ЕГЭ. График f'(x) или f(x) строится гладким сплайном
   по узлам в целых точках; ответы считаются по тем же узлам. Подключается перед gens2.js. */
function spl(N){const n=N.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((N[i+1][1]-N[i][1])/(N[i+1][0]-N[i][0]));
 m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);
 return x=>{let i=0;while(i<n-2&&x>N[i+1][0])i++;const[x0,y0]=N[i],[x1,y1]=N[i+1],h=x1-x0,t=(x-x0)/h,t2=t*t,t3=t2*t;
  return(2*t3-3*t2+1)*y0+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*y1+(t3-t2)*h*m[i+1]}}
/* клетчатое поле под область [a;b] */
function plot8(f,a,b,o={}){let lo=0,hi=0;for(let i=0;i<=400;i++){const y=f(a+(b-a)*i/400);lo=Math.min(lo,y);hi=Math.max(hi,y)}
 const x0=Math.min(a,0)-1,x1=Math.max(b,0)+1,y0=Math.floor(lo)-1,y1=Math.ceil(hi)+1,u=Math.min(17,300/(x1-x0)),W=(x1-x0)*u+8,H=(y1-y0)*u+8;
 const X=x=>4+(x-x0)*u,Y=y=>4+(y1-y)*u;let g='';
 for(let i=Math.ceil(x0);i<=x1;i++)g+=`<line class="g-grid" x1="${X(i)}" y1="${Y(y1)}" x2="${X(i)}" y2="${Y(y0)}"/>`;
 for(let j=Math.ceil(y0);j<=y1;j++)g+=`<line class="g-grid" x1="${X(x0)}" y1="${Y(j)}" x2="${X(x1)}" y2="${Y(j)}"/>`;
 let d='';for(let i=0;i<=500;i++){const x=a+(b-a)*(.004+.992*i/500);d+=(i?'L':'M')+X(x).toFixed(1)+' '+Y(f(x)).toFixed(1)}
 const ends=[a+(b-a)*.004,a+(b-a)*.996].map(x=>`<circle cx="${X(x)}" cy="${Y(f(x))}" r="3" fill="var(--card)" stroke="currentColor" stroke-width="1.4"/>`).join('');
 const mk=(o.marks||[]).map(([x,l],i)=>`<line x1="${X(x)}" y1="${Y(0)-4}" x2="${X(x)}" y2="${Y(0)+4}" stroke="currentColor" stroke-width="1.6"/><text x="${X(x)}" y="${Y(0)+(f(x)>0?15:-7)}" text-anchor="middle" font-size="11" font-style="italic" fill="currentColor">x<tspan font-size="8" dy="2">${i+1}</tspan></text>`).join('');
 const nm=o.name||'y=f(x)';
 return`<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.min(W,330)}px;width:100%" role="img" aria-label="График ${nm}">${g}
 <line class="g-axis" x1="${X(x0)}" y1="${Y(0)}" x2="${X(x1)}" y2="${Y(0)}"/><line class="g-axis" x1="${X(0)}" y1="${Y(y0)}" x2="${X(0)}" y2="${Y(y1)}"/>
 <path d="M${X(x1)-6} ${Y(0)-3}L${X(x1)} ${Y(0)}L${X(x1)-6} ${Y(0)+3}M${X(0)-3} ${Y(y1)+6}L${X(0)} ${Y(y1)}L${X(0)+3} ${Y(y1)+6}" fill="none" stroke="currentColor"/>
 <g class="glab"><text x="${X(1)-3}" y="${Y(0)+12}">1</text><text x="${X(0)-9}" y="${Y(1)+4}">1</text><text x="${X(0)-9}" y="${Y(0)+12}">0</text><text x="${X(x1)-5}" y="${Y(0)-6}">x</text><text x="${X(0)+6}" y="${Y(y1)+9}">y</text></g>
 <path class="g-line" d="${d}"/>${ends}${mk}<text x="${X(b)-4}" y="${Y(y1)+12}" text-anchor="end" font-size="12" font-style="italic" fill="currentColor">${nm}</text></svg>`}
/* f'(x): корни (целые) и «горбы» между ними. touch — корень без смены знака */
function dGraph(o={}){for(;;){const a=-R(5,8),b=R(5,8);const rs=[];let x=a+R(1,3);while(x<b-1){rs.push(x);x+=R(2,4)}
  if(rs.length<3||rs.length>6)continue;let s=P([1,-1]);const N=[[a,s*R(2,4)]],sg=[s],tch=[];
  rs.forEach((r,i)=>{const t=o.touch&&i===1;N.push([r,0]);tch.push(t);if(!t)s=-s;const nx=i<rs.length-1?rs[i+1]:b;
   if(i<rs.length-1)N.push([(r+nx)/2,s*(1.5+Math.random()*2.5)]);sg.push(s)});
  N.push([b,s*R(2,4)]);
  // сводка: [корень, знак слева, знак справа]
  const roots=rs.map((r,i)=>[r,sg[i],sg[i+1]]);return{a,b,f:spl(N),roots}}}
const sumR=(a,b)=>{let s=0;for(let i=a;i<=b;i++)s+=i;return s};
const GX8=[
['Производная по графику: число точек смены знака',()=>{const D=dGraph({touch:Math.random()<.5}),ex=D.roots.filter(r=>r[1]!==r[2]);
 return{svg:plot8(D.f,D.a,D.b,{name:"y=f'(x)"}),q:T`На рисунке изображён график $y=f'(x)$ — производной функции $f(x)$, определённой на интервале $(${D.a};\,${D.b})$. Найдите количество точек экстремума функции $f(x)$ на этом интервале.`,a:ex.length,
  s:T`Экстремум там, где производная меняет знак: $x=${ex.map(r=>r[0]).join(',\\ ')}$. ${D.roots.length>ex.length?'Точка, где график $f\'$ касается оси, не считается: знак не меняется. ':''}Ответ: $${ex.length}$.`}}],
['Производная по графику: точка смены знака с плюса на минус',()=>{for(;;){const want=P([1,-1]),D=dGraph({touch:Math.random()<.4});const c=D.roots.filter(r=>r[1]===want&&r[2]===-want);if(c.length!==1)continue;
 const mx=want===1;return{svg:plot8(D.f,D.a,D.b,{name:"y=f'(x)"}),q:T`На рисунке изображён график $y=f'(x)$ — производной функции $f(x)$, определённой на интервале $(${D.a};\,${D.b})$. Найдите точку ${mx?'максимума':'минимума'} функции $f(x)$.`,a:c[0][0],
  s:T`В точке ${mx?'максимума':'минимума'} производная меняет знак с «${mx?'+':'−'}» на «${mx?'−':'+'}». По графику это $x=${c[0][0]}$.`}}}],
['Производная по графику: промежутки возрастания',()=>{const D=dGraph();const cut=[D.a,...D.roots.map(r=>r[0]),D.b];const inc=[];for(let i=0;i<cut.length-1;i++)if(D.f((cut[i]+cut[i+1])/2)>0)inc.push([cut[i],cut[i+1]]);
 if(Math.random()<.5){const L=Math.max(...inc.map(([p,q])=>q-p));return{svg:plot8(D.f,D.a,D.b,{name:"y=f'(x)"}),q:T`На рисунке изображён график $y=f'(x)$ — производной функции $f(x)$, определённой на интервале $(${D.a};\,${D.b})$. Найдите промежутки возрастания функции $f(x)$. В ответе укажите длину наибольшего из них.`,a:L,
  s:T`$f$ возрастает, где $f'(x)>0$ (график выше оси): ${inc.map(([p,q])=>`$[${p};\\,${q}]$`).join(', ')}. Наибольшая длина $${L}$.`}}
 let s=0;const pts=[];inc.forEach(([p,q])=>{for(let i=Math.max(p,D.a+1);i<=Math.min(q,D.b-1);i++){s+=i;pts.push(i)}});
 return{svg:plot8(D.f,D.a,D.b,{name:"y=f'(x)"}),q:T`На рисунке изображён график $y=f'(x)$ — производной функции $f(x)$, определённой на интервале $(${D.a};\,${D.b})$. Найдите промежутки возрастания функции $f(x)$. В ответе укажите сумму целых точек, входящих в эти промежутки.`,a:s,
  s:T`$f'(x)\\ge0$ на ${inc.map(([p,q])=>`$[${p};\\,${q}]$`).join(', ')} (концы интервала $(${D.a};\,${D.b})$ не входят). Целые точки: $${pts.join(',\\ ')}$, сумма $${s}$.`}}],
['Производная по графику: где функция больше всего на отрезке',()=>{for(;;){const D=dGraph();const cut=[D.a,...D.roots.map(r=>r[0]),D.b];const i=R(0,cut.length-2);let c=cut[i],d=cut[i+1];
 if(c===D.a)c++;if(d===D.b)d--;if(d-c<2)continue;const big=Math.random()<.5,up=D.f((c+d)/2)>0;const r=big===up?d:c;
 return{svg:plot8(D.f,D.a,D.b,{name:"y=f'(x)"}),q:T`На рисунке изображён график $y=f'(x)$ — производной функции $f(x)$, определённой на интервале $(${D.a};\,${D.b})$. В какой точке отрезка $[${c};\,${d}]$ функция $f(x)$ принимает ${big?'наибольшее':'наименьшее'} значение?`,a:r,
  s:T`На $[${c};\,${d}]$ производная ${up?'положительна, $f$ возрастает':'отрицательна, $f$ убывает'}, поэтому ${big?'наибольшее':'наименьшее'} значение в точке $x=${r}$.`}}}],
['Производная по графику: касательная параллельна прямой',()=>{for(;;){const D=dGraph();const k=P([0,1,-1,2,-2]);let lo=1e9,hi=-1e9;const xs=[];let prev=D.f(D.a+.01)-k,cnt=0,bad=false;
 for(let i=1;i<=2000;i++){const x=D.a+.01+(D.b-D.a-.02)*i/2000,v=D.f(x)-k;if(Math.abs(v)<.25&&Math.abs(D.f(x+.05)-D.f(x-.05))<.05)bad=true;if(v*prev<0)cnt++;prev=v}
 if(bad||!cnt)continue;const m=R(-9,9);const line=k===0?`y=${m}`:`y=${k===1?'':k===-1?'-':k}x${m<0?m:'+'+m}`;
 return{svg:plot8(D.f,D.a,D.b,{name:"y=f'(x)"}),q:T`На рисунке изображён график $y=f'(x)$ — производной функции $f(x)$, определённой на интервале $(${D.a};\,${D.b})$. Найдите количество точек, в которых касательная к графику функции $f(x)$ параллельна прямой $${line}$ или совпадает с ней.`,a:cnt,
  s:T`Угловой коэффициент касательной равен $f'(x_0)$, у прямой он равен $${k}$. Считаем точки, где график $f'$ пересекает горизонталь $y=${k}$: их $${cnt}$.`}}}],
['График функции: нули производной',()=>{const a=-R(5,8),b=R(5,8);let x=a+R(1,3);const N=[[a,R(-3,3)]];let s=P([1,-1]),y=N[0][1];while(x<b-1){y=s>0?R(y+1,Math.max(y+1,Math.min(y+4,5))):R(Math.min(y-1,Math.max(y-4,-5)),y-1);N.push([x,y]);s=-s;x+=R(2,3)}
 if(N.length<3)return GX8[5][1]();y=s>0?Math.min(y+R(1,3),6):Math.max(y-R(1,3),-6);N.push([b,y]);const f=spl(N),k=N.length-2;
 return{svg:plot8(f,a,b),q:T`На рисунке изображён график функции $y=f(x)$, определённой на интервале $(${a};\,${b})$. Найдите количество точек, в которых производная функции $f(x)$ равна $0$.`,a:k,
  s:T`$f'(x)=0$ в вершинах «горбов» и «впадин», где касательная горизонтальна: $x=${N.slice(1,-1).map(p=>p[0]).join(',\\ ')}$. Их $${k}$.`}}],
['График функции: знак производной в отмеченных точках',()=>{const a=-R(5,7),b=R(5,7);let x=a+R(1,2);const N=[[a,R(-2,2)]];let s=P([1,-1]),y=N[0][1];while(x<b-1){y=s>0?R(y+1,Math.max(y+1,Math.min(y+4,5))):R(Math.min(y-1,Math.max(y-4,-5)),y-1);N.push([x,y]);s=-s;x+=R(2,3)}
 y=s>0?Math.min(y+R(1,3),6):Math.max(y-R(1,3),-6);N.push([b,y]);const f=spl(N);const ms=[];for(let i=0;i<N.length-1;i++){const p=N[i][0],q=N[i+1][0];if(q-p>=2&&Math.random()<.8)ms.push(p+(q-p)*(.3+Math.random()*.4))}
 if(ms.length<4)return GX8[6][1]();const neg=Math.random()<.5;const r=ms.filter(x=>(f(x+.01)-f(x-.01))*(neg?-1:1)>0).length;
 return{svg:plot8(f,a,b,{marks:ms.map(x=>[x])}),q:T`На рисунке изображён график функции $y=f(x)$ и отмечены точки $x_1,\ldots,x_{${ms.length}}$ на оси абсцисс. В скольких из этих точек производная функции $f(x)$ ${neg?'отрицательна':'положительна'}?`,a:r,
  s:T`Производная ${neg?'отрицательна там, где функция убывает':'положительна там, где функция возрастает'}. По графику таких отмеченных точек $${r}$.`}}],
];
