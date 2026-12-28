const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const lab=vm.runInNewContext(fs.readFileSync('src/detail.js','utf8')+';detailLab');
let checked=0;
for(let i=0;i<8;i++){
 const a=i+2,b=i+3,d=20+3*i,k=i+1,p=k/10;
 const answers=[[d,180-d-d],[a+1,a-1],[a**3,8*a**3],[a/20,1-a/20],[p*p,1-(1-p)**2],
  [20-a,20+a],[2**a*4,2**a/4],[a,-a],[6*a/6,6*a/3],[100*a-10*a,100*a+10*a],[a,-a],[k,b*b+k]];
 answers.forEach(([x,y],j)=>{
  for(const reversed of [true,false]){
   const q=lab.pair(j+1,i,reversed);
   assert(Math.abs(q.was-(reversed?y:x))<1e-8);
   assert(Math.abs(q.answer-(reversed?x:y))<1e-8);
   assert.equal(new Set([q.was,q.answer,q.trap].map(v=>v.toFixed(6))).size,3);
   assert(q.why&&q.prompt&&q.from!==q.to);
   checked++;
  }
 });
}
const t={id:'a',n:1,grp:'triangle',q:'a'},next={...t,id:'b',q:'b'};
const pool=[t,{...next,id:'c',grp:'circle'},{...next,id:'d',blocked:true},{...next,id:'e'},next];
const blocked=x=>x.blocked;
assert.equal(lab.similar(t,pool,{e:true},blocked),next);
assert.equal(lab.similar(t,pool,{b:true,e:true},blocked),null);
console.log('PASS',checked,'paired exercises and same-topic selection');
