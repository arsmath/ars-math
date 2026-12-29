// B15: номера в плане совпадают с блоком «Цели»
const {chromium,open,ok,done}=require('./h.js');
const fs=require('fs');const html=fs.readFileSync(require('path').join(__dirname,'../../.release/app.html'),'utf8');
const P1=[1,2,3,4,5,6,7,8,9,10,11,12];
// из блока «Цели»: G2[g].on, для 70/80/90 плюс вся первая часть
const g2=html.slice(html.indexOf('const G2={'));const goalSet=g=>{const m=new RegExp((g==='40'?'\\{':'\\s')+g+':\\{on:\\{([^}]*)\\}').exec(g2);const on=m[1].split(',').map(x=>+x.split(':')[0]);return g==='40'?on:[...P1,...on]};
(async()=>{const b=await chromium.launch();
 for(const g of ['40','70','80','90']){const want=goalSet(g).sort((a,b)=>a-b);
  const p2want=want.filter(n=>n>12);const seen1=new Set(),seen2=new Set();let errs=[];
  // каждый номер части 2 по очереди делаем самым слабым и смотрим, что план предлагает; первую часть — через статистику
  const cases=p2want.length?p2want:[0];
  for(const weak of cases)for(const day of ['2026-12-13','2026-12-14','2026-12-15','2026-12-16','2026-12-17','2026-12-18']){
   const p2={};for(const n of p2want)p2[n]={sum:n===weak?0:9,max:10};
   const p=await open(b,{noTG:true,wait:900,time:new Date(day+'T12:00:00+03:00').getTime(),init:`localStorage.setItem('ars-fmt','19');localStorage.setItem('ars-plan',JSON.stringify({goal:${g},date:'2027-06-01'}));localStorage.setItem('ars-p2',${JSON.stringify(JSON.stringify(p2))})`});
   const ns=await p.$$eval('#plan .plit',a=>a.map(x=>({n:+x.dataset.n,p2:x.classList.contains('p2')})));
   ns.forEach(x=>(x.p2?seen2:seen1).add(x.n));errs.push(...p.errs);await p.context().close()}
  const bad1=[...seen1].filter(n=>!want.includes(n)),bad2=[...seen2].filter(n=>!want.includes(n));
  ok(!bad1.length&&!bad2.length,`цель ${g}+: план предлагает только номера из «Целей» (${want.join(',')}); видели ч1 ${[...seen1].sort((a,b)=>a-b)} ч2 ${[...seen2].sort((a,b)=>a-b)}`);
  ok(p2want.every(n=>seen2.has(n))&&(p2want.length||!seen2.size),`цель ${g}+: каждая задача второй части из «Целей» попадает в план`);
  ok(!errs.length,`цель ${g}+: нет ошибок JS ${errs.join('; ')}`)}
 await b.close();process.exit(done()?1:0)})();
