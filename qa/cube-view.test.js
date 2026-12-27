const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
function element(){
 return {children:[],append(x){this.children.push(x);x.parent=this},setAttribute(k,v){this[k]=v},
  remove(){this.parent.children.pop()},setPointerCapture(){},
  querySelector(sel){return sel==='.cube-stage'?this.children[1]:sel==='p'?this.info:this.bar},
  set innerHTML(html){
   this.html=html;
   if(html.startsWith('<button'))this.append(element());
   if(html.startsWith('<svg')){this.append(element());this.bar=element();this.info=element();for(let i=0;i<3;i++)this.bar.append(element())}
  },get firstChild(){return this.children[0]}};
}
const cube=vm.runInNewContext(fs.readFileSync('src/cube-view.js','utf8')+';cubeView',{document:{createElement:element}});
const bank=JSON.parse(fs.readFileSync('bank/bank.json')).tasks;
for(const [id,pair] of Object.entries(cube.pairs)){
 const t=bank.find(x=>x.id===id);
 assert(t.svg&&t.q.includes('куб'));
 if(pair.length===2){
  const {cos,u,v}=cube.frame(pair);
  assert(Math.abs(Math.acos(cos)*180/Math.PI-t.a)<1e-8);
  assert(Math.abs(u.reduce((s,x,i)=>s+x*v[i],0))<1e-8);
 }
}
console.log('PASS cube models and projected angles');

for(const id in cube.pairs){
 let panel;
 const fig={style:{removeProperty(k){delete this[k]}},after:el=>panel=el};
 cube.attach({querySelector:()=>fig},{id});
 panel.firstChild.onclick();
 const stage=panel.children[1], svg=stage.firstChild,initial=svg.html;
 assert.equal(fig.style.display,'none');assert.equal(initial.match(/<polygon/g).length,3);
 svg.onpointerdown({clientX:0,clientY:0});svg.onpointermove({clientX:42,clientY:15});svg.onpointerup();
 assert.notEqual(svg.html,initial);
 stage.bar.children[2].onclick();assert.equal(svg.html,initial);
 const compare=stage.bar.children[3];
 if(compare){compare.onclick();assert(!svg.html.includes('NaN'));assert(!svg.html.includes('polygon'));compare.onclick();assert.equal(svg.html,initial)}
 panel.firstChild.onclick();assert.equal(fig.style.display,undefined);
}
console.log('PASS cube toggle, drag, reset, parallel transfer and restore');
