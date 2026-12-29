const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const page=read('.release/app.html');
assert(!page.includes('user-scalable=no'));
assert(page.includes('window.ARS_TG=')&&page.includes('window.arsStarted=true'));
assert(!page.includes('/sdk.js')&&!page.includes('__cloud'));
const files=new Set();
for(const name of ['index','spravka']){
 const list=JSON.parse(read('docs/theory/'+name+'.json'));
 for(const item of list){
  const pdf=fs.readFileSync('docs/theory/'+item.file);
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-',item.file);
  assert(pdf.subarray(-2048).includes('%%EOF'),item.file);
  files.add(item.file);
 }
}
for(const file of ['mathjax/tex-svg.js','world/glass.js','world/logo.js'])
 assert(fs.statSync('docs/vendor/'+file).size>500,file);
console.log('PASS static release, bundled dependencies and',files.size,'PDF headers and trailers');

const src=read('src/trainer.js'),calls=[],input={value:''},document={activeElement:null};
const restore=vm.runInNewContext(src.slice(src.indexOf('function restoreAnswer'),src.indexOf('function showDone'))+';restoreAnswer',
 {document,doneGet:()=>[1,'106'],showDone:(card,t,r)=>calls.push(r),detailLab:{}});
const card={querySelector:()=>input,dataset:{}},task={id:'1-1'};
restore(card,task);assert.equal(calls.length,1);
for(const prop of ['retry','checking','done']){
 card.dataset={[prop]:'1'};restore(card,task);
}
card.dataset={};document.activeElement=input;restore(card,task);
document.activeElement=null;input.value='2890';restore(card,task);
assert.equal(calls.length,1);assert.equal(input.value,'2890');
console.log('PASS idle answer restored, busy and typed inputs preserved');

for(const failed of [null,{},'throw']){
 const host={innerHTML:''};
 const canvas={parentElement:host,addEventListener(){},getContext(){if(failed==='throw')throw Error('disabled');return failed}};
 vm.runInNewContext(read('src/signet.js'),{$:()=>canvas});
 assert(host.innerHTML.includes('<svg id="signet"'));
}
console.log('PASS signet fallback without canvas or Path2D');

const answer=vm.runInNewContext(src.slice(src.indexOf('function checkCard('),src.indexOf('function revealP2('))+';checkCard',{
 parse:Number,DRAFTS:{drop(){}},doneGet:()=>[1,'106'],toast(){},tex(){},countToday(){},save(){},renderProgress(){},renderPlan(){},prep:{after(){}},
 doneSet(){throw Error('must not overwrite the remote attempt')},errs:[],gameEv(){throw Error('must not award twice')}
});
const typed={value:'106'},remote={dataset:{track:'1'},classList:{add(){}},querySelector:k=>k==='input'?typed:{}};
assert.equal(answer(remote,{a:106,id:'1-1',n:1,sol:'ok'}),true);
assert.equal(typed.value,'106');
console.log('PASS concurrent local answer checked without overwriting cloud attempt or double reward');
