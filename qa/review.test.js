const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const queue=Array.from({length:17},(_,i)=>({k:String(i),n:2,type:'Векторы',step:i%3,due:'2020-01-01'}));
const nodes={srs:{},reviewJump:{},srsGo:{},srsAll:{},smartPractice:{}};
const rows=JSON.parse(fs.readFileSync('bank/bank.json','utf8')).tasks.filter(t=>t.extension==='practice');
const ctx={$:id=>nodes[id],store:{get:(k,d)=>k==='ars-srs'?queue:d},dayStr:()=> '2026-01-01',
 arsIcon:()=>'',esc:s=>s,plural:()=>'',BANK:{tasks:rows},stats:{2:{ok:1,all:5},6:{ok:0,all:10}},
 locked:t=>!t.free, doneAll:()=>({[rows.find(t=>t.n===6).id]:[1]}),BY:{2:rows.filter(t=>t.n===2),6:rows.filter(t=>t.n===6)},
 openNum:(n,i)=>ctx.selected=[n,i],num:null};
nodes.numTask={scrollIntoView(){}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/srs.js','utf8')+';srsNext=()=>{this.keys=SRS.q};renderSrs()',ctx);
assert.equal(nodes.srs.innerHTML.match(/<li>/g).length,17);
nodes.srsGo.onclick();assert.equal(ctx.keys.length,3);
nodes.srsAll.onclick();assert.equal(ctx.keys.length,17);
assert.equal(queue.length,17);
vm.runInContext('SRS=null;this.task=srsGen({...srsList()[0],practice:BY[2][0].id})',ctx);
assert.equal(ctx.task.type,'Векторы');assert.notEqual(ctx.task.q,ctx.BY[2][0].q);
const code=fs.readFileSync('src/trainer.js','utf8');
vm.runInContext(code.slice(code.indexOf('function suggestPractice'),code.indexOf('function renderNumPicker'))+';suggestPractice()',ctx);
nodes.smartPractice.onclick();assert.deepEqual(ctx.selected,[6,1]);
console.log('PASS review queue, short and full sessions, same-topic exercise and weak-topic suggestion');
