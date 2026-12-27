// Regression: the white lab cards must never inherit the pale section foreground.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const css=fs.readFileSync('src/tide.css','utf8'),page=fs.readFileSync('src/page.html','utf8');
const built=fs.readFileSync('docs/index.html','utf8');
function luminance(hex){
 const c=hex.length===3?hex.replace(/./g,'$&$&'):hex;
 return c.match(/../g).reduce((sum,pair,i)=>{
  const v=parseInt(pair,16)/255;
  return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 },0);
}
const themes=[...css.matchAll(/:root[^{]*\{([^}]+)\}/g)].map(m=>Object.fromEntries([...m[1].matchAll(/--([\w-]+):#([0-9a-f]+);/gi)].map(x=>[x[1],x[2]])));
assert.equal(themes.length,3);
for(const theme of themes){
 for(const [ink,paper] of [['ink','card'],['muted','card'],['muted','paper'],['pen','card'],['muted','sky-top'],['on-action','action'],['sine','paper'],['cosine','paper']]){
  const a=luminance(theme[ink]),b=luminance(theme[paper]);
  assert((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,ink+' on '+paper);
 }
}
assert.match(css,/#lab \.labnote,#lab \.circle\{[^}]*background:var\(--card\);color:var\(--ink\)/);
assert(!built.includes('#lab .labnote b{color:var(--on-forest)'));
assert(built.includes('id="pose-fly"')&&built.includes('id="pose-dive"')&&built.includes('id="pose-rise"')&&!built.includes('%%RAY_PARTS%%'));
console.log('PASS both lab palettes, readable control pairs, mascot parts in release');
const angles=[...page.matchAll(/data-degree="(\d+)"/g)].map(m=>+m[1]);
const node=()=>({setAttribute(k,v){this[k]=v},addEventListener(){},scrollIntoView(){}});
const presets=angles.map(degree=>({...node(),dataset:{degree}}));
const nodes={ucAngles:{querySelectorAll:()=>presets}};
const $=id=>nodes[id]||(nodes[id]=node());
const start=page.indexOf("(function(){const svg=$('uc'),Rr=100;");
assert(start>0);
const end='set(60)})();';
vm.runInNewContext(page.slice(start,page.indexOf(end,start)+end.length),{$});
assert.equal(nodes.ucDeg.textContent,'60°');
presets[1].onclick();
assert.equal(nodes.ucSin.textContent,'1/2');assert.equal(nodes.ucCos.textContent,'√3/2');
nodes.ucCompare.onclick();
assert.equal(nodes.ucSin.textContent,'1/2');assert.equal(nodes.ucCos.textContent,'−√3/2');
assert.equal(nodes.ucPair.visibility,'visible');
for(const [i,d] of angles.entries()){
 presets[i].onclick();
 assert.equal(nodes.ucDeg.textContent,d+'°');
 assert.equal(nodes.ucPair.visibility,[30,150].includes(d)?'visible':'hidden');
 assert.equal(presets.filter(p=>p['aria-pressed']==='true').length,1);
 if(d===90||d===270)assert.equal(nodes.ucTan.textContent,'—');
}
console.log('PASS circle shortcuts, symmetry and exact trigonometric values');
