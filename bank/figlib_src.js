// node bank/figlib_src.js > шаблоны условий генератора №1 и №3 (числа -> токены 9001, 9002, ...)
const fs=require('fs'),path=require('path');const D=path.join(__dirname,'..','src');
const src=['gens.js','gens8.js','gens2.js'].map(f=>fs.readFileSync(path.join(D,f),'utf8')).join('\n');
// Одинаковые шаблоны и порядок при каждой сборке; случайные задачи ученика не меняются.
let seed=123456789;const buildMath=Object.create(Math);
buildMath.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {GT}=new Function('Math','function figFor(){return ""}'+src+';return {GT}')(buildMath);
const RE=/(^|[^_\w])(\d+(?:\{,\}\d+)?)/g;
const out={};
for(const n of [1,3])for(const [name,fn] of GT[n])for(let i=0;i<400;i++){let t;try{t=fn()}catch(e){continue}if(t.svg)continue;
 let k=0;const nums=[];const key=t.q.replace(RE,(m,p,d)=>{if(d==='90')return m;nums.push(d);return p+'#'});
 if(out[n+'|'+key])continue;k=0;const tok=t.q.replace(RE,(m,p,d)=>d==='90'?m:p+(6001+k++));out[n+'|'+key]={n,name,tok}}
process.stdout.write(JSON.stringify(out));
