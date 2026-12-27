const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=file=>fs.readFileSync('src/'+file,'utf8');
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext(source('state.js'),ctx);
const w=ctx.window.ARS_STATE.wallet,g=w.ensure({bal:650,xp:650,items:{},skins:[],vars:[]},1);
const a=w.buy(g,'topic_12',220,{},'a',2),b=w.buy(g,'topic_12',220,{},'b',3);
assert(a.ok&&b.ok);
assert.equal(w.merge(a.game,b.game).bal,430);
assert.equal(w.merge(a.game,b.game).items.topic_12,1);
assert.equal(w.buy(a.game,'hour',55,{},'h',5).game.proUntil,3600005);
const p=vm.runInNewContext(source('practice.js')+';practice');
assert.deepEqual([...p.weakest({1:{all:10,ok:9},3:{all:5,ok:2},5:{all:8,ok:4}},{14:{sum:2,max:6}})],[14,3,5]);
const sides=new Set();
for(let k=10;k<=260;k+=5)for(let pos=5;pos<=95;pos++){
 const d=(2+k/100)*pos/100,cut=p.section(k/100,d);
 sides.add(cut.length);
 for(const [x,y,z] of cut){
  assert(Math.abs(x+y+k/100*z-d)<1e-8);
  assert([x,y,z].filter(a=>a===0||a===1).length>=2);
 }
}
assert.deepEqual([...sides].sort(),[3,4,5,6]);
const html=source('page.html'),nodes={};
const mock={T:String.raw,$:id=>nodes[id]??={style:{},classList:{contains:()=>false,remove(){}}},store:{get:()=>[],set(){}},sync(){},tex(){},setTimeout:f=>f(),clearTimeout(){}};
vm.runInNewContext(html.slice(html.indexOf("const C=[['Тригонометрия'"),html.indexOf('/* =================== АККАУНТ'))+';this.cards=C',mock);
assert.equal(mock.cards.length,127);
for(let i=0;i<320;i++){nodes.cKnow.onclick();assert.equal(nodes.cKnow.disabled,false);assert.equal(nodes.cDone.textContent,Math.min(i+1,127))}
console.log('PASS 320 flashcards, permanent unlock deduplication, 1h access, weak topics and 4641 cube cuts');