const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const extras=fs.readFileSync('src/extras.js','utf8');
const goals=extras.slice(extras.indexOf('const P1A='),extras.indexOf('function plural'));
let day='2026-12-31',counts={},memory={},due=[];
const ctx={insights:{current:()=>({longScores:ctx.p2s})},TOP:Object.fromEntries(Array.from({length:19},(_,i)=>[i+1,'topic'])),
 dayStr:()=>day,store:{get:(k,d)=>memory[k]??d,set:(k,v)=>memory[k]=v},
 errs:[],BANK:{tasks:[{id:'a',n:3}]},stats:{},p2s:{},srsDue:()=>due,todayCnt:n=>counts[n]||0};
const api=vm.runInNewContext(goals+fs.readFileSync('src/prep.js','utf8')+';prep',ctx);
assert.equal(api.settings({goal:70}).minutes,25);
assert.equal(api.settings({focus:20}).focus,0);
for(const goal of [40,70,80,90])for(const minutes of [10,25,45])for(let focus=0;focus<=19;focus++){
 const p=api.settings({goal,minutes,focus});
 const lesson=api.snapshot(p);
 for(let i=0;i<7;i++){
  const items=lesson.pick(i);
  if(focus)assert.equal(items[0].n,focus);
  assert.equal(new Set(items.map(x=>x.n)).size,items.length);
  assert(items.every(x=>ctx.TOP[x.n]&&x.cnt>=1&&(x.n<=12||x.cnt===1)));
 }
}
const p=api.settings({minutes:10});
ctx.stats[7]={ok:0,all:5};
assert.equal(api.snapshot(p).next.n,7);
ctx.errs=['a'];
assert.equal(api.snapshot(p).next.n,7);
const preview=api.snapshot(p).pick(1);
day='2027-01-01';
assert.deepEqual(api.snapshot(p).items,preview);
assert.equal(api.snapshot(p).next.n,3);
due=[{n:5}];
day='2027-01-02';
assert.equal(api.snapshot(p).next.n,5);
memory['ars-route-day'].items=[null];
assert.equal(api.snapshot(p).next.n,5);
const long=api.settings({minutes:10,focus:18});
assert.equal(api.snapshot(long).completed,0);
counts[18]=1;
assert.equal(api.snapshot(long).next,undefined);
console.log('prep: goals, budgets, all priorities, daily rollover and progress OK');
