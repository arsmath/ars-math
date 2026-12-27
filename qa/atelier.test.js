const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const crystal=vm.runInNewContext(fs.readFileSync('src/crystal.js','utf8').split('crystal.mount(')[0]+';crystal');
const expected=[[12,30,20],[20,30,12],[8,12,6],[6,12,8],[4,6,4]];
crystal.solids().forEach(([name,pts],i)=>{
 const h=crystal.hull(pts);
 assert.deepEqual([h.v.length,h.edges,h.faces.length],expected[i],name);
 assert.equal(h.v.length-h.edges+h.faces.length,2);
 for(const face of h.faces)assert(face.n.every(Number.isFinite));
});
const atelier=vm.runInNewContext(fs.readFileSync('src/atelier.js','utf8')+';atelier');
assert.equal(atelier.branches.flatMap(b=>b.slice(1)).sort((a,b)=>a-b).join(','),Array.from({length:19},(_,i)=>i+1).join(','));
assert.equal(atelier.papers.length,6);
assert(atelier.papers.some(p=>p[2]===-1));
for(const [title,lines,bad,why] of atelier.papers)assert(title&&lines.length&&bad>=-1&&bad<lines.length&&why);
for(const [name,q,steps] of atelier.lessons)assert(name&&q&&steps.length===4&&steps.every(([text,picture])=>text&&picture));
console.log('PASS 5 convex solids, 19 topic routes, 6 examiner papers, 3 construction sequences');
