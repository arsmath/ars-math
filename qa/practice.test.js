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
const memory={};
const mock={window:{},T:String.raw,$:id=>nodes[id]??={style:{},classList:{contains:()=>false,toggle(){}},setAttribute(){},getAttribute(){},replaceChildren(){}},
 TOP:Object.fromEntries(Array.from({length:19},(_,i)=>[i+1,'topic'])),Option:class{},reduce:true,
 store:{get:(k,d)=>memory[k]||d,set(k,v){memory[k]=v}},sync(){},tex(){},setTimeout:f=>f(),clearTimeout(){}};
vm.runInNewContext(html.slice(html.indexOf("const C=[['Тригонометрия'"),html.indexOf('%%FORMULA_SESSIONS%%')).replace('%%RECALL%%',()=>source('recall.js'))+';this.cards=C;this.targets=cardTargets',mock);
const count=mock.cards.length;
assert(count>180);
for(let i=0;i<320;i++){nodes.cKnow.onclick();assert.equal(nodes.cKnow.disabled,false);assert.equal(nodes.cDone.textContent,Math.min(i+1,count))}
assert.equal(new Set(memory['ars-known']).size,count);
nodes['cm-number'].onclick();
for(let n=1;n<=19;n++){
 nodes.cFilter.value=String(n);nodes.cFilter.onchange();
 const valid=mock.cards.filter((card,i)=>mock.targets(i).includes(n));
 assert(valid.length>=4,'number '+n);
 assert.equal(nodes.cTotal.textContent,valid.length);
 for(let i=0;i<valid.length+2;i++){assert(valid.some(c=>c[1]===nodes.cFront.innerHTML));nodes.cKnow.onclick()}
}
nodes['cm-topic'].onclick();
for(const topic of new Set(mock.cards.map(c=>c[0]))){
 nodes.cFilter.value=topic;nodes.cFilter.onchange();assert.equal(nodes.cTopic.textContent,topic);
}
assert.equal(memory['ars-known'].length,count);
nodes.cAgain.onclick();nodes['cm-hard'].onclick();assert.equal(nodes.cTotal.textContent,1);
nodes.cKnow.onclick();assert(nodes.cEmpty.hidden===false);nodes.cAllBack.onclick();assert.equal(nodes.cDone.textContent,count);
console.log('PASS',count,'flashcards, 320 answers, every topic and exam number, difficult cards, wallet and 4641 cube cuts');

const drills=source('formula-sessions.js');
const {traps,plan,shortAnswer}=vm.runInNewContext(drills.slice(0,drills.indexOf('function mountFormulaSessions'))+';recallDrills',{T:String.raw,cardTargets:mock.targets});
const ids=mock.cards.map((_,i)=>i);
for(const [id,[a,b,why]] of Object.entries(traps)){
 const opts=[mock.cards[id][2],a,b].map(shortAnswer);
 assert.equal(new Set(opts).size,3);
 assert(why.length>25);
 assert(opts.every(x=>!x.includes('=')),'Unbalanced answer format '+id);
}
const before=plan(ids,new Set([180]),new Set([2]),x=>x);
assert.equal(before[0].id,180);
assert(mock.targets(before[1].id).includes(2));
assert.equal(new Set(before.map(x=>x.id)).size,12);
const fresh=plan(ids,new Set(),new Set(),x=>x);
assert.equal(fresh.filter(q=>q.choice).length,6);
assert(fresh.every(q=>!q.choice||traps[q.id]));
let now=1000,callback,ended=false;
const fake={...mock,C:mock.cards,cardTargets:mock.targets,Date:{now:()=>now},document:{documentElement:{dataset:{}}},errs:[],BANK:{tasks:[]},
 setInterval(fn){callback=fn;return 1},clearInterval(){ended=true}};
const elm={};
fake.$=id=>elm[id]??={setAttribute(){},querySelector(){return {}},querySelectorAll(){return []}};
fake.flash={selected:()=>ids,hard:()=>[],reset(){}};
vm.runInNewContext(drills,fake);
elm.drillMenu.onclick({target:{closest:()=>({dataset:{drill:'exam'}})}});
assert.equal(elm.drillTime.textContent,'10:00');
now+=599000;callback();assert.equal(elm.drillTime.textContent,'0:01');
ended=false;now+=1000;callback();assert(ended&&elm.drillPanel.innerHTML.includes('Время вышло'));
console.log('PASS',Object.keys(traps).length,'trap sets, hard and weak priorities, no repeats, 10-minute deadline');
