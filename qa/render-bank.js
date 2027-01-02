// Exercise production renderers in a local Telegram mock. Run after build.py.
const fs=require('node:fs'),path=require('node:path');
const {chromium,open}=require('./e2e/h');
(async()=>{
 const b=await chromium.launch();
 try{
 const p=await open(b,{vp:{width:320,height:740},plat:'ios',init:"localStorage.setItem('ars-game',JSON.stringify({proUntil:Date.now()+86400000,bal:0,xp:0}))",
 transform:html=>html.replace('function taskCard(t,o={})','window.testCards={taskCard,showDone,revealP2};function taskCard(t,o={})')});
 await p.evaluate(()=>ARS_PAGE('trainer'));
 await p.waitForFunction(()=>window.MathJax?.typesetPromise&&window.BANK_EMBED&&window.testCards);
 const count=await p.evaluate(()=>BANK_EMBED.tasks.length);
 const issues=[],summary={};let formulas=0;
 for(let i=0;i<count;i+=16){
  const res=await p.evaluate(async i=>{
   const box=document.querySelector('#numTask');
   MathJax.typesetClear([box]);box.replaceChildren();
   const tasks=BANK_EMBED.tasks.slice(i,i+16);
   for(const t of tasks){
    const c=testCards.taskCard(t);c.dataset.audit=t.id;box.appendChild(c);
    if(t.n>12)testCards.revealP2(c,t,false);else testCards.showDone(c,t,[true,String(t.a)]);
   }
   await Promise.resolve();await MathJax.typesetPromise([box]);await document.fonts.ready;
   const bad=[];
   for(const c of box.children){
    const warn=(k,x)=>bad.push([c.dataset.audit,k,String(x).slice(0,95)]);
    const err=c.querySelector('mjx-merror,[data-mjx-error]');
    if(err)warn('math',err.getAttribute('data-mjx-error')||err.textContent);
    if(!c.querySelector('.sol')?.offsetHeight)warn('solution','empty');
    for(const t of c.querySelectorAll('.q,.sol,.topic,.exam-work,.exam-sheet,.tools,.answer,.selfscore')){
     if(t.scrollWidth>t.clientWidth+3 && t.clientWidth>0)warn('width:'+t.className,t.scrollWidth-t.clientWidth);
     if(/\$[^$]{1,60}\$/.test(t.innerText))warn('dollars',t.innerText);
    }
    const parent=c.getBoundingClientRect();
    for(const e of c.querySelectorAll('button,input,svg:not(mjx-container svg)')){
     const r=e.getBoundingClientRect();
     if(r.width&&(r.right>parent.right+2||r.left<parent.left-2))warn('bounds',e.tagName+' '+e.className+' '+Math.round(r.right-parent.right));
    }
   }
   return {bad,m:box.querySelectorAll('mjx-container').length};
  },i);
  issues.push(...res.bad);formulas+=res.m;
  if(i%160===0)console.log(i,res.m);
 }
 for(const v of issues)summary[v[1]]=(summary[v[1]]||0)+1;
 const result={count,formulas,summary,errors:p.errs,issues};
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
 console.log(JSON.stringify({count,formulas,summary,errors:p.errs.slice(0,3)}));
 if(p.errs.length||issues.length||!formulas)process.exitCode=1;
 }finally{await b.close()}
})();