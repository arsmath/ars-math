const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{model}=require('../src/hero-graph.js');
for(const a of [-1,0,1]){const m=model(a);assert.equal(m.vertex.y,-1);assert.equal(m.vertex.x,a);for(const zero of m.zeros)assert.equal((zero-a)**2-1,0);assert(!/NaN|Infinity/.test(m.path))}
console.log('PASS all graph positions have the correct vertex and roots');
for(const x of [undefined,NaN,Infinity,-Infinity,'wrong',100,-100]){const m=model(x);assert([-1,0,1].includes(m.a));assert(!/NaN|Infinity/.test(m.path))}
console.log('PASS invalid and out-of-range values remain within the supported example');
const nodes={};for(const key of ['curve','vertex','caption','formula','value','minus','plus','reset','r0','r1'])nodes[key]={attributes:{},setAttribute(k,v){this.attributes[k]=Number.isNaN(v)?'NaN':v}};
const map={'[data-curve]':'curve','[data-vertex]':'vertex','[data-shift="-1"]':'minus','[data-shift="1"]':'plus','[data-reset]':'reset'};
const host={dataset:{},querySelector:s=>nodes[map[s]],querySelectorAll:()=>[nodes.r0,nodes.r1]},ids={heroGraph:host,heroGraphCaption:nodes.caption,heroFormula:nodes.formula,heroShift:nodes.value};
vm.runInNewContext(fs.readFileSync('src/hero-graph.js','utf8'),{document:{getElementById:id=>ids[id]}});
assert.equal(nodes.reset.disabled,true);nodes.plus.onclick();assert.equal(host.dataset.shift,'1');assert.equal(nodes.plus.disabled,true);assert.match(nodes.formula.textContent,/x − 1/);assert.match(nodes.caption.textContent,/0 и 2/);nodes.reset.onclick();assert.equal(host.dataset.shift,'0');nodes.minus.onclick();assert.equal(nodes.minus.disabled,true);assert.match(nodes.caption.textContent,/-2 и 0/);
console.log('PASS native buttons move the graph, update accessible values and reset without storage');
const html=fs.readFileSync('src/page.html','utf8'),hero=html.slice(html.indexOf('id="heroGraph"'),html.indexOf('class="world-index"'));assert(hero.includes('viewBox="0 0 400 260"'));assert(hero.includes('clip-path="url(#heroPlotClip)"'));assert(hero.includes('aria-live="polite"'));assert(!hero.includes('world-fallback'));assert(!fs.readFileSync('src/world-loader.js','utf8').includes("observe('world-mount','scene')"));
console.log('PASS hero uses a clipped responsive SVG with live text and no decorative 3D loader');
console.log('ИТОГО 4 PASS, 0 FAIL');
