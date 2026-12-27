const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('frontend/src/glass.js','utf8').replace(/^import .*?;\s*/,''),flush=()=>new Promise(r=>setImmediate(r));
async function boot({paused=false,reduced=false,saveData=false,mobile=false}={}){
 const events={},media={matches:reduced,addEventListener(k,f){this.change=f}},stats={created:0,destroyed:0};
 const button={matches:()=>true},root={dataset:{},children:[button],isConnected:true,getBoundingClientRect:()=>({width:200,height:60,top:10,bottom:70})};
 const document={documentElement:{dataset:{effects:paused?'off':'on'}},hidden:false,fonts:{ready:Promise.resolve()},querySelectorAll:()=>[root],querySelector:()=>({}),addEventListener:(k,f)=>events[k]=f};
 const ctx={document,navigator:{connection:{saveData}},innerHeight:800,matchMedia:q=>q.includes("max-width")?{matches:mobile}:media,requestAnimationFrame:f=>{f();return 1},setTimeout:f=>f(),addEventListener:(k,f)=>events[k]=f,MutationObserver:class{observe(){}disconnect(){}},LiquidGlass:{async init(){stats.created++;return{destroy(){stats.destroyed++},markChanged(){}}}}};ctx.window=ctx;
 vm.runInNewContext(code,ctx);await flush();return{events,media,stats,document,root};
}
(async()=>{
 for(const opts of [{paused:true},{reduced:true},{saveData:true},{mobile:true}]){const x=await boot(opts);assert.equal(x.stats.created,0)}
 console.log('PASS pause, reduced-motion and saveData keep native buttons without WebGL glass');
 const x=await boot();assert.equal(x.stats.created,1);assert.equal(x.root.dataset.glassLive,'true');x.document.documentElement.dataset.effects='off';x.events['ars-effects']();await flush();assert.equal(x.stats.destroyed,1);assert.equal(x.root.dataset.glassLive,undefined);x.document.documentElement.dataset.effects='on';x.events['ars-effects']();await flush();assert.equal(x.stats.created,2);
 console.log('PASS pausing destroys the glass render loop and resuming enhances the same native group');
 x.document.hidden=true;x.events.visibilitychange();await flush();assert.equal(x.stats.destroyed,2);x.document.hidden=false;x.events.visibilitychange();await flush();assert.equal(x.stats.created,3);x.media.matches=true;x.media.change();await flush();assert.equal(x.stats.destroyed,3);
 console.log('PASS hidden document and changed system motion preference release active glass');
 console.log('ИТОГО 3 PASS, 0 FAIL');
})().catch(e=>{console.error(e);process.exitCode=1});
