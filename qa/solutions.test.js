/* Содержательное условие: разметка не теряет и не меняет математические формулы. */
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync('src/solutions.js','utf8'),ctx);
const bank=JSON.parse(fs.readFileSync('bank/bank.json','utf8'));
const math=s=>Array.from(s.matchAll(/\$\$([\s\S]*?)\$\$|\$([^$]*)\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g),m=>(m[1]??m[2]??m[3]??m[4]).replace(/\s/g,''));
let n=0;
for(const t of bank.tasks.filter(t=>t.n>12)){
 const h=ctx.examSolution(t);
 assert.deepStrictEqual(math(h),math(t.sol),'Formula changed: '+t.id);
 assert(!/[\uE000\uE001]/.test(h),'Unrestored formula: '+t.id);
 assert(!/<p[^>]*>\s*<\/(?:p|section)>/.test(h),'Empty paragraph: '+t.id);
 assert.strictEqual((h.match(/<section\b/g)||[]).length,(h.match(/<\/section>/g)||[]).length,'Sections: '+t.id);
 n++;
}
const tricky={sol:'а) $x=1{,}5,\\quad \\text{б) внутри формулы}$; б) Выбираем корни. $x=2$.'};
const formatted=ctx.examSolution(tricky);
assert.deepStrictEqual(math(formatted),math(tricky.sol));
assert(formatted.includes('Пункт а)')&&formatted.includes('Пункт б)'));
console.log('PASS solutions: '+n+' tasks preserve formulas; TeX punctuation and part labels preserved');
