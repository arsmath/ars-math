// C9 (плашка конструктора на 360 px) и C10 (размер целей для пальца) на 360/375/390/430/768. ЭМУЛЯЦИЯ Telegram в Chromium.
const {chromium,open,ok,done}=require('./h.js');
(async()=>{const b=await chromium.launch();
 for(const [w,h] of [[360,800],[375,812],[390,844],[430,932],[768,1024]]){const p=await open(b,{vp:{width:w,height:h}});
  const small=[],over=[];let sx=0;
  const chk=async label=>{const r=await p.evaluate(()=>{
    const small=[...document.querySelectorAll('main button, main a.btn, main input:not([type=checkbox]):not([type=radio]):not([type=range]), main select, .tabbar a')].filter(e=>{if(!e.offsetParent)return false;const r=e.getBoundingClientRect();return r.width>0&&(r.height<40||r.width<40)&&!e.classList.contains('dot')&&!e.classList.contains('nb')}).map(e=>(e.id||e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().width)+'×'+Math.round(e.getBoundingClientRect().height));
    const pill=[...document.querySelectorAll('.cons-h .pill')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect(),c=e.closest('.cons-h').getBoundingClientRect();return r.right>Math.min(innerWidth,c.right)+1||e.scrollWidth>e.clientWidth+1?'плашка торчит '+Math.round(r.right)+'>'+Math.round(Math.min(innerWidth,c.right)):''}).filter(Boolean);
    return{small,pill,sx:document.documentElement.scrollWidth-innerWidth}});
   r.small.forEach(x=>small.push(label+': '+x));r.pill.forEach(x=>over.push(label+': '+x));sx=Math.max(sx,r.sx)};
  for(const pg of ['home','trainer','formulas','game','author']){await p.evaluate(g=>ARS_PAGE(g),pg);await p.waitForTimeout(250);await chk(pg)}
  await p.evaluate(()=>ARS_PAGE('trainer'));
  for(const t of ['cons','run','duel','quiz','exam']){const has=await p.$(`#ttabs button[data-tab="${t}"]`);if(has){await p.$eval(`#ttabs button[data-tab="${t}"]`,x=>x.click());await p.waitForTimeout(250);await chk('тренажёр/'+t)}}
  ok(sx<=0,`${w}px: нет горизонтальной прокрутки`);
  ok(!over.length,`${w}px C9: плашка конструктора целиком в экране ${over.join('; ')}`);
  ok(!small.length,`${w}px C10: целей меньше 40 px нет ${[...new Set(small)].slice(0,6).join('; ')}`);
  ok(!p.errs.length,`${w}px: нет ошибок JS ${p.errs.join('; ')}`);await p.close()}
 await b.close();process.exit(done()?1:0)})();
