const vm=require('vm'),fs=require('fs');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const ctx={console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../../public/gens.js'),'utf8')+';this.GT=GT;this.figFor=figFor;',ctx);
const ty=ctx.GT[3].find(x=>/[Пп]одоби/.test(x[0]));ok(!!ty,'тип «Подобие тел» есть: '+(ty&&ty[0]));
const out={bad:[],good:0,fig:0,vol:0,math:[]};
for(let i=0;i<1000;i++){const t=ty[1]();if(/увеличился площадь|увеличилась объём/.test(t.q))out.bad.push(t.q);
 const km=/в \$(\d+(?:\{,\}\d+)?)\$ раза/.exec(t.q);const k=km?+km[1].replace('{,}','.'):NaN;
 if(/увеличилась площадь поверхности тела\?/.test(t.q)){out.good++;if(ctx.figFor(3,t.q))out.fig++;if(Math.abs(t.a-k*k)>1e-9)out.math.push(t.q+' → '+t.a)}
 else if(/увеличился объём тела\?/.test(t.q)){out.vol++;if(ctx.figFor(3,t.q))out.fig2=(out.fig2||0)+1;if(Math.abs(t.a-k**3)>1e-9)out.math.push(t.q+' → '+t.a)}
 else out.bad.push('?? '+t.q)}
ok(!out.bad.length,'1000 задач: нет «увеличился площадь» и неожиданных формулировок '+out.bad.slice(0,2));
ok(out.good>0&&out.vol>0,'оба варианта: площадь '+out.good+', объём '+out.vol);
ok(out.fig===out.good,'чертёж у каждой задачи про площадь: '+out.fig+'/'+out.good+' (у объёма '+(out.fig2||0)+'/'+out.vol+')');
ok(!out.math.length,'ответы: площадь = k², объём = k³ '+out.math.slice(0,2));
console.log(fails?`ИТОГ: ${fails} FAIL`:'ИТОГ: всё PASS');
