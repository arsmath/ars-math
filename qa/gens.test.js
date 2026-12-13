// Генераторы: C2 (10.3 «Смеси и сплавы» больше не выдаёт №11) и общая проверка всех типов. Запуск: node qa/gens.test.js
const vm=require('vm'),fs=require('fs'),path=require('path');
const ctx={console,Math};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/gens.js'),'utf8')+';this.GT=GT;this.G=G;',ctx);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const plain=s=>String(s||'').replace(/<[^>]+>/g,'');
const graph=/^На рисунке изображён график функции/;
// 1. №10 никогда не даёт задачу с графиком (это №11)
let bad=0,mix=0;for(let i=0;i<30000;i++){const t=ctx.G[10]();if(graph.test(plain(t.q))||t.svg)bad++;if(t.type==='Смеси и сплавы')mix++}
ok(bad===0,`C2: G[10]() 30000 раз — задач №11 среди них ${bad}`);
ok(mix>0,`C2: тип «Смеси и сплавы» встречается (${mix} раз)`);
// 2. сам тип 10.3: всегда концентрация, ответ — смесь двух растворов, десятые доли
const f=ctx.GT[10].find(x=>x[0]==='Смеси и сплавы')[1];let wrong=0;
for(let i=0;i<20000;i++){const t=f(),q=plain(t.q);const m=/Смешали \$(\d+)\$ кг раствора с концентрацией кислоты \$(\d+)\\%\$ и \$(\d+)\$ кг раствора с концентрацией \$(\d+)\\%\$/.exec(q);
 if(!m){wrong++;continue}const[m1,p1,m2,p2]=m.slice(1).map(Number);const c=(m1*p1+m2*p2)/(m1+m2);
 if(Math.abs(c-t.a)>1e-9||!Number.isInteger(Math.round(c*10*1e6)/1e6))wrong++}
ok(wrong===0,`C2: 10.3 — 20000 задач, независимый пересчёт концентрации: ошибок ${wrong}`);
// 3. все номера 1–12, все типы: ответ — конечное число, текст есть, нет NaN/undefined в условии и решении
let types=0,errs=[];for(const n in ctx.GT)for(const[name,fn]of ctx.GT[n]){types++;
 for(let i=0;i<400;i++){let t;try{t=fn()}catch(e){errs.push(`${n} ${name}: ${e.message}`);break}
  const a=+String(t.a).replace(',','.');const txt=plain(t.q)+' '+plain(t.s);
  if(!isFinite(a)||!t.q||/NaN|undefined|Infinity/.test(txt)){errs.push(`${n} ${name}: a=${t.a}`);break}}}
ok(errs.length===0,`все ${types} типов генераторов × 400: ${errs.length?errs.slice(0,5).join('; '):'без NaN, бесконечностей и исключений'}`);
// 4. G[n] для каждого номера выдаёт тип из своего списка
let foreign=0;for(const n in ctx.GT){const names=new Set(ctx.GT[n].map(x=>x[0]));for(let i=0;i<500;i++)if(!names.has(ctx.G[n]().type))foreign++}
ok(foreign===0,'G[n] выдаёт только типы своего номера');
console.log(`ИТОГО ${pass} PASS, ${fail} FAIL`);process.exit(fail?1:0);
